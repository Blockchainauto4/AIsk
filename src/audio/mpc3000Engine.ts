import {
  getMpc16LevelSemitoneOffset,
  MPC_PAD_META,
  Mpc3000State,
  MpcPadMeta,
  MpcPadParams,
} from '../core/mpc3000Logic';
import { synthEngine } from './synthEngine';

function pitchFactor(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

/** Subtle warm 16-bit sampler saturation curve scaled by RECORD GAIN */
function createWarmSaturationCurve(driveNorm: number): Float32Array<ArrayBuffer> {
  const samples = 128;
  const buf = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buf);
  const k = 0.8 + driveNorm * 4.5;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * k) / Math.tanh(k);
  }
  return curve;
}

const saturationCache = new Map<number, Float32Array<ArrayBuffer>>();

function getSaturationCurve(recordGain: number): Float32Array<ArrayBuffer> {
  const bucket = Math.round(recordGain / 10) * 10;
  let curve = saturationCache.get(bucket);
  if (!curve) {
    curve = createWarmSaturationCurve(bucket / 100);
    saturationCache.set(bucket, curve);
  }
  return curve;
}

function triggerMpcVoice(
  ctx: BaseAudioContext,
  time: number,
  meta: MpcPadMeta,
  params: MpcPadParams,
  extraSemitones: number,
  velocityNorm: number,
  recordGain: number,
  masterGainNorm: number,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const out = ctx.createGain();
  out.gain.value = Math.max(0.0001, (params.level / 100) * velocityNorm * masterGainNorm * 0.82);

  // Classic MPC3000 subtle warm input/converter filter + gentle saturation
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1400 + (params.filter / 100) * 15500, time);
  lp.Q.value = 0.85;

  const shaper = ctx.createWaveShaper();
  shaper.curve = getSaturationCurve(recordGain);

  shaper.connect(lp);
  lp.connect(out);
  out.connect(dest);

  const pm = pitchFactor(params.tune + extraSemitones);
  const decNorm = 0.42 + (params.decay / 100) * 1.15;
  const vt = meta.voiceType;

  if (vt === 'kick') {
    const osc = ctx.createOscillator();
    const click = ctx.createBufferSource();
    click.buffer = noiseBuffer;
    const clickBp = ctx.createBiquadFilter();
    const clickEnv = ctx.createGain();
    const amp = ctx.createGain();
    const decay = 0.28 * decNorm;

    // Warm punchy MPC3000 boom-bap thump
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142 * pm, time);
    osc.frequency.exponentialRampToValueAtTime(56 * pm, time + 0.055);
    osc.frequency.exponentialRampToValueAtTime(36 * pm, time + decay);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(1.22, time + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);

    clickBp.type = 'bandpass';
    clickBp.frequency.value = 1850 * pm;
    clickBp.Q.value = 1.4;
    clickEnv.gain.setValueAtTime(0.32, time);
    clickEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.014);

    osc.connect(amp);
    click.connect(clickBp);
    clickBp.connect(clickEnv);
    clickEnv.connect(amp);
    amp.connect(shaper);

    osc.start(time);
    osc.stop(time + decay + 0.03);
    click.start(time);
    click.stop(time + 0.025);
    return;
  }

  if (vt === 'snare' || vt === 'altSnare') {
    const isAlt = vt === 'altSnare';
    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    const nGain = ctx.createGain();
    const decay = (isAlt ? 0.14 : 0.21) * decNorm;

    body.type = 'triangle';
    body.frequency.setValueAtTime((isAlt ? 280 : 210) * pm, time);
    body.frequency.exponentialRampToValueAtTime((isAlt ? 165 : 132) * pm, time + 0.06);
    bGain.gain.setValueAtTime(isAlt ? 0.45 : 0.68, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((isAlt ? 2900 : 2000) * pm, time);
    bp.Q.value = 0.78;
    nGain.gain.setValueAtTime(isAlt ? 0.56 : 0.78, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    body.connect(bGain);
    bGain.connect(shaper);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(shaper);

    body.start(time);
    body.stop(time + 0.13);
    noise.start(time);
    noise.stop(time + decay + 0.03);
    return;
  }

  if (vt === 'sideStick') {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480 * pm, time);
    osc.frequency.exponentialRampToValueAtTime(580 * pm, time + 0.015);
    amp.gain.setValueAtTime(0.85, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.035 * decNorm);
    osc.connect(amp);
    amp.connect(shaper);
    osc.start(time);
    osc.stop(time + 0.06);
    return;
  }

  if (vt === 'clap') {
    const offsets = [0, 0.011, 0.022];
    const tail = 0.18 * decNorm;
    offsets.forEach((off, i) => {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1180 * pm;
      bp.Q.value = 1.45;
      const g = ctx.createGain();
      const d = i === offsets.length - 1 ? tail : 0.018;
      g.gain.setValueAtTime(i === offsets.length - 1 ? 0.85 : 0.55, time + off);
      g.gain.exponentialRampToValueAtTime(0.001, time + off + d);
      n.connect(bp);
      bp.connect(g);
      g.connect(shaper);
      n.start(time + off);
      n.stop(time + off + d + 0.02);
    });
    return;
  }

  if (vt === 'closedHh' || vt === 'pedalHh' || vt === 'openHh') {
    const isOpen = vt === 'openHh';
    const isPedal = vt === 'pedalHh';
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = (isPedal ? 5400 : isOpen ? 6800 : 8200) * pm;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 9800 * pm;
    bp.Q.value = 0.9;
    const amp = ctx.createGain();
    const decay = (isOpen ? 0.34 : isPedal ? 0.08 : 0.048) * decNorm;
    amp.gain.setValueAtTime(isOpen ? 0.44 : 0.48, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);
    noise.connect(hp);
    hp.connect(bp);
    bp.connect(amp);
    amp.connect(shaper);
    noise.start(time);
    noise.stop(time + decay + 0.02);
    return;
  }

  if (vt === 'tomLow' || vt === 'tomMid' || vt === 'tomHigh' || vt === 'tomFloor') {
    const map = { tomFloor: 88, tomLow: 118, tomMid: 158, tomHigh: 215 };
    const f = map[vt] * pm;
    const decay = 0.27 * decNorm;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 1.42, time);
    osc.frequency.exponentialRampToValueAtTime(f, time + 0.07);
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, time + decay);
    amp.gain.setValueAtTime(0.92, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);
    osc.connect(amp);
    amp.connect(shaper);
    osc.start(time);
    osc.stop(time + decay + 0.03);
    return;
  }

  // Crashes & Rides (warm filtered vintage metallic wash)
  const isRide = vt === 'ride1' || vt === 'ride2';
  const baseFreq = (vt === 'crash1' ? 295 : vt === 'crash2' ? 352 : vt === 'ride1' ? 420 : 495) * pm;
  const decay = (isRide ? 0.56 : 0.85) * decNorm;
  const ratios = [1, 1.34, 1.56, 1.98, 2.41];
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = (isRide ? 5200 : 4200) * pm;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.4, time);
  amp.gain.exponentialRampToValueAtTime(0.001, time + decay);
  hp.connect(amp);
  amp.connect(shaper);
  ratios.forEach((r) => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(baseFreq * r, time);
    const g = ctx.createGain();
    g.gain.value = 0.08;
    osc.connect(g);
    g.connect(hp);
    osc.start(time);
    osc.stop(time + decay + 0.03);
  });
}

export function triggerMpcStep(
  ctx: AudioContext,
  time: number,
  stepIndex: number,
  state: Mpc3000State,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const bankSteps = state.steps[state.activeBank];
  const master = Math.max(0, Math.min(1, state.masterVolume / 100));
  if (!bankSteps || master <= 0.001) return;

  // Classic MPC swing offsets odd 16th steps slightly behind the grid
  const swingRatio = (state.swing - 50) / 25; // 0..1
  const swingOffset = stepIndex % 2 === 1 ? swingRatio * 0.038 : 0;

  for (let p = 0; p < 16; p++) {
    if (!bankSteps[p]?.[stepIndex]) continue;
    const meta = MPC_PAD_META[p];
    const params = state.pads[p];
    const vel = state.fullLevel ? 1.0 : stepIndex % 4 === 0 ? 0.96 : 0.78;
    const extraSemi = p === state.selectedPad ? state.noteVariation * 0.5 : 0;
    triggerMpcVoice(
      ctx,
      time + swingOffset,
      meta,
      params,
      extraSemi,
      vel,
      state.recordGain,
      master,
      destination,
      noiseBuffer,
    );
  }
}

export function auditionMpcPad(pressedPadIndex: number, state: Mpc3000State) {
  const master = synthEngine.getMasterContext();
  if (!master) return;
  const targetIdx = state.sixteenLevels ? state.selectedPad : pressedPadIndex;
  const meta = MPC_PAD_META[targetIdx];
  const params = state.pads[targetIdx];
  if (!meta || !params) return;

  const extraSemi = state.sixteenLevels
    ? getMpc16LevelSemitoneOffset(pressedPadIndex) + state.noteVariation * 0.5
    : state.noteVariation * 0.5;
  const vel = state.fullLevel ? 1.0 : 0.9;
  const masterLevel = Math.max(0, Math.min(1, state.masterVolume / 100));

  triggerMpcVoice(
    master.ctx,
    master.ctx.currentTime + 0.004,
    meta,
    params,
    extraSemi,
    vel,
    state.recordGain,
    masterLevel,
    master.destination,
    master.noiseBuffer,
  );
}
