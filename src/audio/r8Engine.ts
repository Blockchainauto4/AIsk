import {
  computeR8FeelOffsets,
  getR8ActivePattern,
  R8State,
  R8VoiceId,
  R8VoiceParams,
} from '../core/r8Logic';
import { synthEngine } from './synthEngine';

function pitchMult(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

const R8_CYMBAL_RATIOS = [1.0, 1.342, 1.231, 1.653, 1.952, 2.411];

function createMetallicBurst(
  ctx: BaseAudioContext,
  time: number,
  baseFreq: number,
  hpFreq: number,
  decay: number,
  level: number,
  nuance: number,
  dest: AudioNode,
) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, time);
  out.gain.linearRampToValueAtTime(level, time + 0.0015);
  out.gain.exponentialRampToValueAtTime(0.0001, time + decay);

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(hpFreq, time);

  const shelf = ctx.createBiquadFilter();
  shelf.type = 'highshelf';
  shelf.frequency.setValueAtTime(5500, time);
  shelf.gain.setValueAtTime((nuance / 100) * 6 - 2, time);

  hp.connect(shelf);
  shelf.connect(out);
  out.connect(dest);

  R8_CYMBAL_RATIOS.forEach((ratio) => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(baseFreq * ratio, time);
    const g = ctx.createGain();
    g.gain.value = 0.095;
    osc.connect(g);
    g.connect(hp);
    osc.start(time);
    osc.stop(time + decay + 0.04);
  });
}

function triggerR8SingleVoice(
  ctx: BaseAudioContext,
  time: number,
  voiceId: R8VoiceId,
  params: R8VoiceParams,
  velocityScale: number,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const gainLevel = Math.max(0.001, (params.level / 100) * velocityScale * 0.72);
  const pm = pitchMult(params.pitch);
  const decNorm = 0.4 + (params.decay / 100) * 1.15;
  const nuance = params.nuance;

  if (voiceId === 'kick') {
    const osc = ctx.createOscillator();
    const click = ctx.createOscillator();
    const clickEnv = ctx.createGain();
    const amp = ctx.createGain();
    const decay = 0.24 * decNorm;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(175 * pm, time);
    osc.frequency.exponentialRampToValueAtTime(62 * pm, time + 0.042);
    osc.frequency.exponentialRampToValueAtTime(38 * pm, time + decay);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(gainLevel * 1.35, time + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);

    // Signature R-8 punchy beater click driven by Nuance
    click.type = 'triangle';
    click.frequency.setValueAtTime(1900 * pm, time);
    click.frequency.exponentialRampToValueAtTime(280 * pm, time + 0.015);
    clickEnv.gain.setValueAtTime(gainLevel * (0.18 + (nuance / 100) * 0.52), time);
    clickEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.018);

    osc.connect(amp);
    click.connect(clickEnv);
    clickEnv.connect(amp);
    amp.connect(dest);

    osc.start(time);
    osc.stop(time + decay + 0.03);
    click.start(time);
    click.stop(time + 0.025);
    return;
  }

  if (voiceId === 'snare') {
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    const nGain = ctx.createGain();
    const out = ctx.createGain();
    const decay = 0.19 * decNorm;

    body.type = 'triangle';
    body.frequency.setValueAtTime(248 * pm, time);
    body.frequency.exponentialRampToValueAtTime(142 * pm, time + 0.065);
    bodyGain.gain.setValueAtTime(gainLevel * 0.65, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((1800 + nuance * 24) * pm, time);
    bp.Q.value = 0.72;
    nGain.gain.setValueAtTime(gainLevel * (0.55 + (nuance / 100) * 0.35), time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    body.connect(bodyGain);
    bodyGain.connect(out);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    out.connect(dest);

    body.start(time);
    body.stop(time + 0.14);
    noise.start(time);
    noise.stop(time + decay + 0.03);
    return;
  }

  if (voiceId === 'tom1' || voiceId === 'tom2' || voiceId === 'tom3' || voiceId === 'tom4') {
    const baseMap: Record<'tom1' | 'tom2' | 'tom3' | 'tom4', number> = {
      tom1: 245,
      tom2: 185,
      tom3: 138,
      tom4: 98,
    };
    const base = baseMap[voiceId] * pm;
    const decay = 0.25 * decNorm;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const attack = ctx.createBufferSource();
    attack.buffer = noiseBuffer;
    const aFilter = ctx.createBiquadFilter();
    const aGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 1.48, time);
    osc.frequency.exponentialRampToValueAtTime(base, time + 0.085);
    osc.frequency.exponentialRampToValueAtTime(base * 0.78, time + decay);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(gainLevel * 0.95, time + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);

    aFilter.type = 'bandpass';
    aFilter.frequency.setValueAtTime(base * 4.5, time);
    aGain.gain.setValueAtTime(gainLevel * (nuance / 100) * 0.28, time);
    aGain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    osc.connect(amp);
    attack.connect(aFilter);
    aFilter.connect(aGain);
    aGain.connect(amp);
    amp.connect(dest);

    osc.start(time);
    osc.stop(time + decay + 0.03);
    attack.start(time);
    attack.stop(time + 0.04);
    return;
  }

  if (voiceId === 'sideStick') {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1620 * pm, time);
    osc.frequency.exponentialRampToValueAtTime(640 * pm, time + 0.016);
    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(gainLevel * 0.85, time + 0.001);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.032 * decNorm);
    osc.connect(amp);
    amp.connect(dest);
    osc.start(time);
    osc.stop(time + 0.06);
    return;
  }

  if (voiceId === 'rimShot') {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    o1.type = 'square';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(510 * pm, time);
    o2.frequency.setValueAtTime(1890 * pm, time);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((1400 + nuance * 16) * pm, time);
    bp.Q.value = 3.2;
    amp.gain.setValueAtTime(gainLevel * 0.9, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.055 * decNorm);
    o1.connect(bp);
    o2.connect(bp);
    bp.connect(amp);
    amp.connect(dest);
    o1.start(time);
    o2.start(time);
    o1.stop(time + 0.08);
    o2.stop(time + 0.08);
    return;
  }

  if (voiceId === 'clap') {
    const offsets = [0, 0.01, 0.02, 0.032];
    const tailDecay = 0.17 * decNorm;
    offsets.forEach((off, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((1250 + nuance * 14) * pm, time + off);
      bp.Q.value = 1.6;
      const amp = ctx.createGain();
      const d = idx === offsets.length - 1 ? tailDecay : 0.019;
      amp.gain.setValueAtTime(gainLevel * (idx === offsets.length - 1 ? 0.8 : 0.6), time + off);
      amp.gain.exponentialRampToValueAtTime(0.001, time + off + d);
      noise.connect(bp);
      bp.connect(amp);
      amp.connect(dest);
      noise.start(time + off);
      noise.stop(time + off + d + 0.02);
    });
    return;
  }

  if (voiceId === 'closedHh' || voiceId === 'pedalHh') {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime((voiceId === 'pedalHh' ? 5600 : 7800) * pm, time);
    const amp = ctx.createGain();
    const decay = (voiceId === 'pedalHh' ? 0.085 : 0.055) * decNorm;
    amp.gain.setValueAtTime(gainLevel * 0.56, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);
    noise.connect(hp);
    hp.connect(amp);
    amp.connect(dest);
    noise.start(time);
    noise.stop(time + decay + 0.02);
    return;
  }

  if (voiceId === 'openHh') {
    createMetallicBurst(ctx, time, 345 * pm, 6400 * pm, 0.34 * decNorm, gainLevel * 0.52, nuance, dest);
    return;
  }

  if (voiceId === 'bell') {
    const f1 = 840 * pm;
    const f2 = 1265 * pm;
    const f3 = 2040 * pm;
    const amp = ctx.createGain();
    const decay = 0.42 * decNorm;
    amp.gain.setValueAtTime(gainLevel * 0.45, time);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);
    [f1, f2, f3].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, time);
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.5 : 0.28;
      osc.connect(g);
      g.connect(amp);
      osc.start(time);
      osc.stop(time + decay + 0.03);
    });
    amp.connect(dest);
    return;
  }

  if (voiceId === 'ride') {
    createMetallicBurst(ctx, time, 412 * pm, 5800 * pm, 0.52 * decNorm, gainLevel * 0.42, nuance, dest);
    return;
  }

  if (voiceId === 'crash1' || voiceId === 'crash2') {
    const base = (voiceId === 'crash1' ? 310 : 378) * pm;
    createMetallicBurst(ctx, time, base, 4800 * pm, 0.85 * decNorm, gainLevel * 0.46, nuance, dest);
  }
}

export function triggerR8Step(
  ctx: AudioContext,
  time: number,
  stepIndex: number,
  state: R8State,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const pat = getR8ActivePattern(state);
  const master = Math.max(0, Math.min(1, state.masterVolume / 100));
  if (master <= 0.001) return;

  for (const voiceId of Object.keys(pat.steps) as R8VoiceId[]) {
    if (!pat.steps[voiceId]?.[stepIndex]) continue;
    const feel = computeR8FeelOffsets(state.feel, stepIndex, Math.random());
    const t = time + feel.timingOffsetSec;
    const scaledVel = feel.velocityScale * master;
    const params = state.voices[voiceId];

    // Authentic R-8 Flam grace-note (28ms quiet lead-in hit)
    if (pat.flams[voiceId]?.[stepIndex] || (state.flamActive && voiceId === state.selectedVoice)) {
      triggerR8SingleVoice(ctx, t, voiceId, params, scaledVel * 0.42, destination, noiseBuffer);
      triggerR8SingleVoice(ctx, t + 0.028, voiceId, params, scaledVel, destination, noiseBuffer);
    } else if (state.rollActive && voiceId === state.selectedVoice) {
      triggerR8SingleVoice(ctx, t, voiceId, params, scaledVel, destination, noiseBuffer);
      triggerR8SingleVoice(ctx, t + 0.062, voiceId, params, scaledVel * 0.72, destination, noiseBuffer);
    } else {
      triggerR8SingleVoice(ctx, t, voiceId, params, scaledVel, destination, noiseBuffer);
    }
  }
}

export function auditionR8Voice(voiceId: R8VoiceId, state: R8State) {
  const master = synthEngine.getMasterContext();
  if (!master) return;
  const params = state.voices[voiceId];
  const level = Math.max(0, Math.min(1, state.masterVolume / 100));
  const now = master.ctx.currentTime + 0.004;
  if (state.flamActive) {
    triggerR8SingleVoice(master.ctx, now, voiceId, params, level * 0.45, master.destination, master.noiseBuffer);
    triggerR8SingleVoice(master.ctx, now + 0.028, voiceId, params, level, master.destination, master.noiseBuffer);
  } else {
    triggerR8SingleVoice(master.ctx, now, voiceId, params, level, master.destination, master.noiseBuffer);
  }
}
