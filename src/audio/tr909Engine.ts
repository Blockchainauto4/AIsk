import {
  getTr909AccentScale,
  getTr909ActiveSteps,
  getTr909ShuffleOffsetSec,
  Tr909State,
  Tr909VoiceId,
  Tr909VoiceParams,
} from '../core/tr909Logic';
import { synthEngine } from './synthEngine';

const TR909_HAT_RATIOS = [1, 1.34, 1.23, 1.65, 1.95, 2.41];

function trigger909Metal(
  ctx: BaseAudioContext,
  time: number,
  baseFreq: number,
  hpFreq: number,
  decay: number,
  gainVal: number,
  dest: AudioNode,
) {
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(hpFreq, time);

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.001, time);
  amp.gain.linearRampToValueAtTime(gainVal, time + 0.0015);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + decay);

  hp.connect(amp);
  amp.connect(dest);

  TR909_HAT_RATIOS.forEach((ratio) => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(baseFreq * ratio, time);
    const g = ctx.createGain();
    g.gain.value = 0.095;
    osc.connect(g);
    g.connect(hp);
    osc.start(time);
    osc.stop(time + decay + 0.03);
  });
}

function trigger909Single(
  ctx: BaseAudioContext,
  time: number,
  voiceId: Tr909VoiceId,
  params: Tr909VoiceParams,
  scale: number,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const gain = Math.max(0.001, (params.level / 100) * scale * 0.78);
  const tuneRatio = 0.72 + (params.tune / 100) * 0.62;
  const decRatio = 0.4 + (params.decay / 100) * 1.25;

  if (voiceId === 'bd') {
    // Classic TR-909 punchy kick with dedicated ATTACK click + pitch sweep
    const osc = ctx.createOscillator();
    const click = ctx.createBufferSource();
    click.buffer = noiseBuffer;
    const clickBp = ctx.createBiquadFilter();
    const clickGain = ctx.createGain();
    const amp = ctx.createGain();
    const decay = 0.28 * decRatio;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(210 * tuneRatio, time);
    osc.frequency.exponentialRampToValueAtTime(62 * tuneRatio, time + 0.038);
    osc.frequency.exponentialRampToValueAtTime(42 * tuneRatio, time + decay);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(gain * 1.45, time + 0.0025);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);

    const attackAmt = 0.14 + (params.attack / 100) * 0.75;
    clickBp.type = 'bandpass';
    clickBp.frequency.value = 2600;
    clickBp.Q.value = 1.2;
    clickGain.gain.setValueAtTime(gain * attackAmt, time);
    clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.012);

    osc.connect(amp);
    click.connect(clickBp);
    clickBp.connect(clickGain);
    clickGain.connect(amp);
    amp.connect(dest);

    osc.start(time);
    osc.stop(time + decay + 0.03);
    click.start(time);
    click.stop(time + 0.02);
    return;
  }

  if (voiceId === 'sd') {
    // Iconic TR-909 snappy dual-oscillator snare + bright white noise
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const bGain = ctx.createGain();
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    const nGain = ctx.createGain();
    const out = ctx.createGain();

    o1.type = 'triangle';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(192 * tuneRatio, time);
    o1.frequency.exponentialRampToValueAtTime(124 * tuneRatio, time + 0.08);
    o2.frequency.setValueAtTime(342 * tuneRatio, time);
    o2.frequency.exponentialRampToValueAtTime(188 * tuneRatio, time + 0.07);

    bGain.gain.setValueAtTime(gain * 0.56, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    const nDecay = 0.14 + (params.tone / 100) * 0.16;
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1100 + (params.tone / 100) * 2600, time);
    nGain.gain.setValueAtTime(gain * (0.35 + (params.snappy / 100) * 0.85), time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + nDecay);

    o1.connect(bGain);
    o2.connect(bGain);
    bGain.connect(out);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(out);
    out.connect(dest);

    o1.start(time);
    o2.start(time);
    o1.stop(time + 0.14);
    o2.stop(time + 0.14);
    noise.start(time);
    noise.stop(time + nDecay + 0.03);
    return;
  }

  if (voiceId === 'lt' || voiceId === 'mt' || voiceId === 'ht') {
    const map = { lt: 105, mt: 150, ht: 212 };
    const f = map[voiceId] * tuneRatio;
    const decay = 0.22 * decRatio;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 1.55, time);
    osc.frequency.exponentialRampToValueAtTime(f, time + 0.06);
    osc.frequency.exponentialRampToValueAtTime(f * 0.82, time + decay);
    amp.gain.setValueAtTime(gain * 0.96, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);
    osc.connect(amp);
    amp.connect(dest);
    osc.start(time);
    osc.stop(time + decay + 0.03);
    return;
  }

  if (voiceId === 'rs') {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    o1.type = 'square';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(480, time);
    o2.frequency.setValueAtTime(1690, time);
    bp.type = 'bandpass';
    bp.frequency.value = 1480;
    bp.Q.value = 3.4;
    amp.gain.setValueAtTime(gain * 0.9, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.042);
    o1.connect(bp);
    o2.connect(bp);
    bp.connect(amp);
    amp.connect(dest);
    o1.start(time);
    o2.start(time);
    o1.stop(time + 0.06);
    o2.stop(time + 0.06);
    return;
  }

  if (voiceId === 'cp') {
    const offsets = [0, 0.009, 0.019, 0.029];
    offsets.forEach((off, i) => {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1320;
      bp.Q.value = 1.5;
      const amp = ctx.createGain();
      const d = i === offsets.length - 1 ? 0.17 : 0.017;
      amp.gain.setValueAtTime(gain * (i === offsets.length - 1 ? 0.85 : 0.62), time + off);
      amp.gain.exponentialRampToValueAtTime(0.001, time + off + d);
      n.connect(bp);
      bp.connect(amp);
      amp.connect(dest);
      n.start(time + off);
      n.stop(time + off + d + 0.02);
    });
    return;
  }

  if (voiceId === 'ch' || voiceId === 'oh') {
    const isOpen = voiceId === 'oh';
    const decay = isOpen ? 0.24 + (params.decay / 100) * 0.48 : 0.032 + (params.decay / 100) * 0.095;
    trigger909Metal(ctx, time, 326, isOpen ? 6800 : 8200, decay, gain * (isOpen ? 0.56 : 0.52), dest);
    return;
  }

  if (voiceId === 'cr' || voiceId === 'rd') {
    const isCrash = voiceId === 'cr';
    const baseFreq = (isCrash ? 302 : 418) * tuneRatio;
    const decay = isCrash ? 0.92 : 0.58;
    trigger909Metal(ctx, time, baseFreq, isCrash ? 4600 : 5800, decay, gain * 0.46, dest);
  }
}

export function triggerTr909Step(
  ctx: AudioContext,
  time: number,
  stepIndex: number,
  state: Tr909State,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const steps = getTr909ActiveSteps(state);
  const master = Math.max(0, Math.min(1, state.masterVolume / 100));
  if (master <= 0.001) return;

  const accent = getTr909AccentScale(state, stepIndex);
  const shuffleOffset = getTr909ShuffleOffsetSec(state.shuffle, stepIndex);
  const t = time + shuffleOffset;

  for (const key of Object.keys(state.voices) as Tr909VoiceId[]) {
    if (!steps[key]?.[stepIndex]) continue;
    const params = state.voices[key];
    const scale = master * accent;
    if (state.flamOn && (key === 'sd' || key === 'bd')) {
      trigger909Single(ctx, t, key, params, scale * 0.42, destination, noiseBuffer);
      trigger909Single(ctx, t + 0.025, key, params, scale, destination, noiseBuffer);
    } else {
      trigger909Single(ctx, t, key, params, scale, destination, noiseBuffer);
    }
  }
}

export function auditionTr909Voice(voiceId: Tr909VoiceId, state: Tr909State) {
  const master = synthEngine.getMasterContext();
  if (!master) return;
  const params = state.voices[voiceId];
  const masterScale = Math.max(0, Math.min(1, state.masterVolume / 100));
  trigger909Single(
    master.ctx,
    master.ctx.currentTime + 0.004,
    voiceId,
    params,
    masterScale,
    master.destination,
    master.noiseBuffer,
  );
}
