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

function buildDistCurve(amount: number): Float32Array<ArrayBuffer> {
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

// Precomputed reusable saturation curves (avoids allocating Float32Array per hit)
const SOFT_CURVE = buildDistCurve(28);
const MED_CURVE = buildDistCurve(56);
const HARD_CURVE = buildDistCurve(88);

function pickDistCurve(amount: number): Float32Array<ArrayBuffer> {
  if (amount > 68) return HARD_CURVE;
  if (amount > 38) return MED_CURVE;
  return SOFT_CURVE;
}

interface DelayBus {
  input: GainNode;
  delay: DelayNode;
  feedback: GainNode;
  wet: GainNode;
  lastDelaySec: number;
  lastFeedback: number;
}

// Per-context reusable stereo dub delay bus (lazy initialized)
const delayCache = new WeakMap<AudioContext, DelayBus>();

function getDelayBus(ctx: AudioContext, destination: AudioNode): DelayBus {
  const existing = delayCache.get(ctx);
  if (existing) return existing;

  const input = ctx.createGain();
  input.gain.value = 0.85;

  const delay = ctx.createDelay(1.0);
  delay.delayTime.value = 0.28;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2400;

  const feedback = ctx.createGain();
  feedback.gain.value = 0.38;

  const wet = ctx.createGain();
  wet.gain.value = 0.42;

  input.connect(delay);
  delay.connect(filter);
  filter.connect(feedback);
  feedback.connect(delay);
  filter.connect(wet);
  wet.connect(destination);

  const bus: DelayBus = {
    input,
    delay,
    feedback,
    wet,
    lastDelaySec: 0.28,
    lastFeedback: 0.38,
  };
  delayCache.set(ctx, bus);
  return bus;
}

function scheduleDisconnect(nodes: AudioNode[], delayMs: number) {
  window.setTimeout(() => {
    for (const n of nodes) {
      try {
        n.disconnect();
      } catch {
        // already disconnected
      }
    }
  }, Math.max(40, delayMs));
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
  // Never schedule stale hits in the past (prevents audio thread stall spirals)
  if (time < ctx.currentTime - 0.06) return;

  const track = state.tracks[trackId];
  if (!track) return;

  const base = track.params;
  const morphed = computeOctatrackMorphedParams(base, state.crossfader, state.sceneMode);
  const ratio = semiToRatio(morphed.pitchOffset);
  const rateNorm = Math.max(0.25, (base.rate ?? 100) / 100);
  const lenScale = Math.max(0.25, Math.min(1.8, ((base.len ?? 65) / 65) * morphed.decayScale));
  const atkSec = Math.max(0.002, ((base.atk ?? 4) / 100) * 0.14);
  const masterGainVal =
    (state.masterVolume / 100) * ((base.vol ?? 80) / 100) * 0.52 * gainScale;

  if (masterGainVal <= 0.001) return;

  const cleanupNodes: AudioNode[] = [];

  // Per-voice output chain: source -> FX1 Filter -> optional Drive -> Amp Gain -> optional Pan -> Dest
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(16000, cutoffPctToHz(morphed.cutoff)), time);
  filter.Q.setValueAtTime(Math.min(12, 0.6 + (morphed.resonance / 100) * 10), time);
  cleanupNodes.push(filter);

  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(masterGainVal, time);
  cleanupNodes.push(outGain);

  let tailNode: AudioNode = filter;
  if (morphed.drive > 22) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = pickDistCurve(morphed.drive);
    filter.connect(shaper);
    cleanupNodes.push(shaper);
    tailNode = shaper;
  }

  tailNode.connect(outGain);

  const bal = (base.bal ?? 0) / 50;
  if (Math.abs(bal) > 0.04 && typeof ctx.createStereoPanner === 'function') {
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(Math.max(-1, Math.min(1, bal)), time);
    outGain.connect(pan);
    pan.connect(destination);
    cleanupNodes.push(pan);
  } else {
    outGain.connect(destination);
  }

  // Dub delay send (only tweak shared delay params when delta is significant to prevent zipper/CPU spikes)
  const delayAmount = (morphed.delaySend + morphed.reverbSend * 0.45) / 160;
  if (delayAmount > 0.06) {
    const bus = getDelayBus(ctx, destination);
    const delaySec = 0.14 + ((base.time ?? 46) / 100) * 0.36;
    if (Math.abs(delaySec - bus.lastDelaySec) > 0.015) {
      bus.delay.delayTime.setTargetAtTime(delaySec, time, 0.05);
      bus.lastDelaySec = delaySec;
    }
    const nextFeedback = Math.min(
      0.7,
      0.16 + (base.fdbk ?? 40) / 170 + (state.crossfader / 100) * 0.18,
    );
    if (Math.abs(nextFeedback - bus.lastFeedback) > 0.02) {
      bus.feedback.gain.setTargetAtTime(nextFeedback, time, 0.04);
      bus.lastFeedback = nextFeedback;
    }
    const send = ctx.createGain();
    send.gain.setValueAtTime(Math.min(0.75, delayAmount), time);
    outGain.connect(send);
    send.connect(bus.input);
    cleanupNodes.push(send);
  }

  let voiceEndSec = 0.25;

  switch (trackId) {
    case 't1': {
      // Punchy Flex Kick
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const dur = 0.26 * lenScale;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165 * ratio * rateNorm, time);
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, 46 * ratio), time + 0.09);
      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(1.12, time + 0.004);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
      cleanupNodes.push(osc, env);
      voiceEndSec = dur + 0.05;
      break;
    }
    case 't2': {
      // Dub Sub Bass slice
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const dur = 0.34 * lenScale;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(55 * ratio, time);
      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(0.84, time + atkSec);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
      cleanupNodes.push(osc, env);
      voiceEndSec = dur + 0.06;
      break;
    }
    case 't3': {
      // Minor 7th Dub Chord Stab (3 lush voices for clean CPU headroom)
      const dur = 0.38 * lenScale;
      const root = 196 * ratio;
      const intervals = [1, 1.1892, 1.4983];
      for (let idx = 0; idx < intervals.length; idx++) {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(root * intervals[idx], time);
        osc.detune.setValueAtTime((idx - 1) * 6, time);
        env.gain.setValueAtTime(0.001, time);
        env.gain.linearRampToValueAtTime(0.28, time + atkSec);
        env.gain.exponentialRampToValueAtTime(0.001, time + dur);
        osc.connect(env);
        env.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.03);
        cleanupNodes.push(osc, env);
      }
      voiceEndSec = dur + 0.06;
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
      const dur = 0.15 * lenScale;
      env.gain.setValueAtTime(0.82, time);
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
      bodyEnv.gain.setValueAtTime(0.52, time);
      bodyEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.085);
      body.connect(bodyEnv);
      bodyEnv.connect(filter);
      body.start(time);
      body.stop(time + 0.1);
      cleanupNodes.push(src, bp, env, body, bodyEnv);
      voiceEndSec = Math.max(dur, 0.11) + 0.04;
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
      const dur = 0.06 * lenScale;
      env.gain.setValueAtTime(0.52, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(hp);
      hp.connect(env);
      env.connect(filter);
      src.start(time);
      src.stop(time + dur + 0.02);
      cleanupNodes.push(src, hp, env);
      voiceEndSec = dur + 0.04;
      break;
    }
    case 't6': {
      // FM Glitch Percussion
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const env = ctx.createGain();
      const dur = 0.13 * lenScale;
      const baseFreq = (420 + (base.strt ?? 0) * 4) * ratio;
      carrier.type = 'sine';
      mod.type = 'square';
      carrier.frequency.setValueAtTime(baseFreq, time);
      mod.frequency.setValueAtTime(baseFreq * 2.41, time);
      modGain.gain.setValueAtTime(280, time);
      modGain.gain.exponentialRampToValueAtTime(10, time + dur);
      env.gain.setValueAtTime(0.42, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(env);
      env.connect(filter);
      carrier.start(time);
      mod.start(time);
      carrier.stop(time + dur + 0.02);
      mod.stop(time + dur + 0.02);
      cleanupNodes.push(carrier, mod, modGain, env);
      voiceEndSec = dur + 0.04;
      break;
    }
    case 't7': {
      // Granular Texture Pad Slice
      const dur = 0.56 * lenScale;
      const freqs = [261.63, 392.0];
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * ratio, time);
        osc.detune.setValueAtTime(f === 261.63 ? -6 : 6, time);
        env.gain.setValueAtTime(0.001, time);
        env.gain.linearRampToValueAtTime(0.26, time + Math.max(0.04, atkSec * 1.4));
        env.gain.exponentialRampToValueAtTime(0.001, time + dur);
        osc.connect(env);
        env.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.03);
        cleanupNodes.push(osc, env);
      }
      voiceEndSec = dur + 0.06;
      break;
    }
    case 't8': {
      // Formant Vocal Chop Slice
      const osc = ctx.createOscillator();
      const formant = ctx.createBiquadFilter();
      const env = ctx.createGain();
      const dur = 0.22 * lenScale;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220 * ratio * rateNorm, time);
      osc.frequency.linearRampToValueAtTime(246 * ratio * rateNorm, time + dur);
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(860 + (base.strt ?? 0) * 14, time);
      formant.Q.setValueAtTime(4.8, time);
      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(0.52, time + Math.max(0.012, atkSec * 0.6));
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(formant);
      formant.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
      cleanupNodes.push(osc, formant, env);
      voiceEndSec = dur + 0.05;
      break;
    }
  }

  // Disconnect finished nodes so Web Audio graph stays tiny & fast indefinitely
  const futureOffsetMs = Math.max(0, (time - ctx.currentTime) * 1000);
  scheduleDisconnect(cleanupNodes, futureOffsetMs + voiceEndSec * 1000 + 80);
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
  // Cap retrigger gently on multi-osc chord/pad tracks to keep polyphony smooth
  const maxRtrg = trackId === 't3' || trackId === 't7' ? 2 : 3;
  const count = Math.max(1, Math.min(maxRtrg, morphed.retrigger));
  const rtimSec = 0.036 + ((track.params.rtim ?? 45) / 100) * 0.052;
  for (let i = 0; i < count; i++) {
    triggerSingleSlice(
      ctx,
      time + i * rtimSec,
      trackId,
      state,
      destination,
      noiseBuffer,
      i === 0 ? 1 : Math.pow(0.7, i),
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
  if (time < ctx.currentTime - 0.06) return;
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
