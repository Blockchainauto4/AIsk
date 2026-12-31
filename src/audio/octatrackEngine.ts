import {
  computeOctatrackMorphedParams,
  OCTATRACK_TRACK_META,
  OctatrackState,
  OctatrackTrackId,
} from '../core/octatrackLogic';
import { synthEngine } from './synthEngine';

function semiToRatio(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

function cutoffPctToHz(pct: number): number {
  const clamped = Math.max(0, Math.min(100, pct));
  return 90 * Math.pow(190, clamped / 100);
}

function createDistCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 128;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const k = Math.max(1, amount * 0.45);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

// Per-context simple stereo dub delay bus (lazy initialized)
const delayCache = new WeakMap<
  AudioContext,
  { input: GainNode; delay: DelayNode; feedback: GainNode; wet: GainNode }
>();

function getDelayBus(ctx: AudioContext, destination: AudioNode) {
  const existing = delayCache.get(ctx);
  if (existing) return existing;

  const input = ctx.createGain();
  input.gain.value = 1;

  const delay = ctx.createDelay(1.2);
  delay.delayTime.value = 0.28;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2600;

  const feedback = ctx.createGain();
  feedback.gain.value = 0.42;

  const wet = ctx.createGain();
  wet.gain.value = 0.46;

  input.connect(delay);
  delay.connect(filter);
  filter.connect(feedback);
  feedback.connect(delay);
  filter.connect(wet);
  wet.connect(destination);

  const bus = { input, delay, feedback, wet };
  delayCache.set(ctx, bus);
  return bus;
}

function triggerSingleSlice(
  ctx: AudioContext,
  time: number,
  trackId: OctatrackTrackId,
  state: OctatrackState,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
  gainScale = 1,
) {
  const track = state.tracks[trackId];
  if (!track) return;

  const base = track.params;
  const morphed = computeOctatrackMorphedParams(base, state.crossfader, state.sceneMode);
  const ratio = semiToRatio(morphed.pitchOffset);
  const rateNorm = Math.max(0.25, (base.rate ?? 100) / 100);
  const lenScale = Math.max(0.25, ((base.len ?? 65) / 65) * morphed.decayScale);
  const atkSec = Math.max(0.002, ((base.atk ?? 4) / 100) * 0.14);
  const masterGainVal =
    (state.masterVolume / 100) * ((base.vol ?? 80) / 100) * 0.52 * gainScale;

  if (masterGainVal <= 0.001) return;

  // Per-voice output chain: source -> FX1 Filter -> optional Drive -> Amp Gain -> Pan -> Dest + Delay Send
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(18000, cutoffPctToHz(morphed.cutoff)), time);
  filter.Q.setValueAtTime(0.6 + (morphed.resonance / 100) * 14, time);

  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(masterGainVal, time);

  let tailNode: AudioNode = filter;
  if (morphed.drive > 18) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = createDistCurve(morphed.drive);
    filter.connect(shaper);
    tailNode = shaper;
  }

  tailNode.connect(outGain);

  if (typeof ctx.createStereoPanner === 'function') {
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(Math.max(-1, Math.min(1, (base.bal ?? 0) / 50)), time);
    outGain.connect(pan);
    pan.connect(destination);
  } else {
    outGain.connect(destination);
  }

  // Dub delay send
  const delayAmount = (morphed.delaySend + morphed.reverbSend * 0.5) / 150;
  if (delayAmount > 0.05) {
    const bus = getDelayBus(ctx, destination);
    const delaySec = 0.12 + ((base.time ?? 46) / 100) * 0.42;
    bus.delay.delayTime.setTargetAtTime(delaySec, time, 0.03);
    bus.feedback.gain.setTargetAtTime(
      Math.min(0.84, 0.18 + (base.fdbk ?? 40) / 145 + (state.crossfader / 100) * 0.25),
      time,
      0.03,
    );
    const send = ctx.createGain();
    send.gain.setValueAtTime(Math.min(0.9, delayAmount), time);
    outGain.connect(send);
    send.connect(bus.input);
  }

  switch (trackId) {
    case 't1': {
      // Punchy Flex Kick
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const dur = 0.28 * lenScale;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165 * ratio * rateNorm, time);
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, 46 * ratio), time + 0.09);
      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(1.15, time + 0.004);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
      break;
    }
    case 't2': {
      // Dub Sub Bass slice
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const dur = 0.36 * lenScale;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(55 * ratio, time);
      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(0.85, time + atkSec);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.04);
      break;
    }
    case 't3': {
      // Classic Minor 7th Dub Chord Stab
      const dur = 0.42 * lenScale;
      const root = 196 * ratio; // G3 minor 7
      const intervals = [1, 1.1892, 1.4983, 1.7818];
      for (const iv of intervals) {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(root * iv, time);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 14, time);
        env.gain.setValueAtTime(0.001, time);
        env.gain.linearRampToValueAtTime(0.24, time + atkSec);
        env.gain.exponentialRampToValueAtTime(0.001, time + dur);
        osc.connect(env);
        env.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.05);
      }
      break;
    }
    case 't4': {
      // Sliced Break Snare
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900 * ratio * rateNorm, time);
      bp.Q.setValueAtTime(1.4, time);
      const env = ctx.createGain();
      const dur = 0.16 * lenScale;
      env.gain.setValueAtTime(0.85, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(bp);
      bp.connect(env);
      env.connect(filter);
      src.start(time);
      src.stop(time + dur + 0.02);

      const body = ctx.createOscillator();
      const bodyEnv = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210 * ratio, time);
      body.frequency.exponentialRampToValueAtTime(115 * ratio, time + 0.05);
      bodyEnv.gain.setValueAtTime(0.55, time);
      bodyEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      body.connect(bodyEnv);
      bodyEnv.connect(filter);
      body.start(time);
      body.stop(time + 0.11);
      break;
    }
    case 't5': {
      // Crisp Hat Loop Transient
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800 * ratio * rateNorm, time);
      const env = ctx.createGain();
      const dur = 0.065 * lenScale;
      env.gain.setValueAtTime(0.55, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(hp);
      hp.connect(env);
      env.connect(filter);
      src.start(time);
      src.stop(time + dur + 0.02);
      break;
    }
    case 't6': {
      // FM Glitch Percussion
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const env = ctx.createGain();
      const dur = 0.14 * lenScale;
      const baseFreq = (420 + (base.strt ?? 0) * 4) * ratio;
      carrier.type = 'sine';
      mod.type = 'square';
      carrier.frequency.setValueAtTime(baseFreq, time);
      mod.frequency.setValueAtTime(baseFreq * 2.41, time);
      modGain.gain.setValueAtTime(320, time);
      modGain.gain.exponentialRampToValueAtTime(10, time + dur);
      env.gain.setValueAtTime(0.45, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(env);
      env.connect(filter);
      carrier.start(time);
      mod.start(time);
      carrier.stop(time + dur + 0.02);
      mod.stop(time + dur + 0.02);
      break;
    }
    case 't7': {
      // Granular Texture Pad Slice
      const dur = 0.65 * lenScale;
      for (const f of [261.63, 392.0]) {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * ratio, time);
        osc.detune.setValueAtTime(f === 261.63 ? -8 : 8, time);
        env.gain.setValueAtTime(0.001, time);
        env.gain.linearRampToValueAtTime(0.28, time + Math.max(0.04, atkSec * 1.4));
        env.gain.exponentialRampToValueAtTime(0.001, time + dur);
        osc.connect(env);
        env.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.04);
      }
      break;
    }
    case 't8': {
      // Formant Vocal Chop Slice
      const osc = ctx.createOscillator();
      const formant = ctx.createBiquadFilter();
      const env = ctx.createGain();
      const dur = 0.24 * lenScale;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220 * ratio * rateNorm, time);
      osc.frequency.linearRampToValueAtTime(246 * ratio * rateNorm, time + dur);
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(860 + (base.strt ?? 0) * 14, time);
      formant.Q.setValueAtTime(5.2, time);
      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(0.55, time + Math.max(0.012, atkSec * 0.6));
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(formant);
      formant.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
      break;
    }
  }
}

export function triggerOctatrackTrack(
  ctx: AudioContext,
  time: number,
  trackId: OctatrackTrackId,
  state: OctatrackState,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const track = state.tracks[trackId];
  if (!track || track.muted) return;
  const morphed = computeOctatrackMorphedParams(track.params, state.crossfader, state.sceneMode);
  const count = Math.max(1, Math.min(4, morphed.retrigger));
  const rtimSec = 0.032 + ((track.params.rtim ?? 45) / 100) * 0.055;
  for (let i = 0; i < count; i++) {
    triggerSingleSlice(
      ctx,
      time + i * rtimSec,
      trackId,
      state,
      destination,
      noiseBuffer,
      i === 0 ? 1 : Math.pow(0.72, i),
    );
  }
}

export function triggerOctatrackStep(
  ctx: AudioContext,
  time: number,
  stepIdx: number,
  state: OctatrackState,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const pattern = state.patterns[state.activePatternIndex];
  if (!pattern) return;
  for (const meta of OCTATRACK_TRACK_META) {
    if (pattern.steps[meta.id]?.[stepIdx]) {
      triggerOctatrackTrack(ctx, time, meta.id, state, destination, noiseBuffer);
    }
  }
}

export function auditionOctatrackTrack(trackId: OctatrackTrackId, state: OctatrackState) {
  const master = synthEngine.getMasterContext();
  if (!master) return;
  if (master.ctx.state === 'suspended') {
    void master.ctx.resume();
  }
  triggerSingleSlice(
    master.ctx,
    master.ctx.currentTime + 0.004,
    trackId,
    state,
    master.destination,
    master.noiseBuffer,
    1,
  );
}
