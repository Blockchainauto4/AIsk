import {
  getTr808ActiveSteps,
  getTr808StepAccentMultiplier,
  Tr808State,
  Tr808VoiceId,
} from '../core/tr808Logic';
import { synthEngine } from './synthEngine';

/** Iconic TR-808 6-oscillator metallic cluster frequencies (Hz) */
const METAL_RATIOS = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];

function triggerMetallicBank(
  ctx: AudioContext,
  time: number,
  duration: number,
  filterFreq: number,
  filterType: BiquadFilterType,
  outGain: number,
  destination: AudioNode,
) {
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = filterFreq;
  if (filterType === 'bandpass') filter.Q.value = 1.4;

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(outGain, time + 0.002);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  filter.connect(amp);
  amp.connect(destination);

  for (const f of METAL_RATIOS) {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = f;
    osc.connect(filter);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }
}

export function triggerTr808Voice(
  ctx: AudioContext,
  time: number,
  voiceId: Tr808VoiceId,
  state: Tr808State,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
  accentMultiplier = 1,
) {
  const vp = state.voices[voiceId];
  if (!vp) return;
  const master = state.masterVolume / 100;
  const level = (vp.level / 100) * master * accentMultiplier;
  if (level <= 0.002) return;

  if (voiceId === 'bd') {
    const decay = 0.14 + (vp.decay / 100) * 1.18;
    const toneHz = 110 + (vp.tone / 100) * 650;
    const osc = ctx.createOscillator();
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.055);
    osc.frequency.exponentialRampToValueAtTime(36, time + decay);

    lp.type = 'lowpass';
    lp.frequency.value = toneHz;

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(Math.min(1.4, level * 1.15), time + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0008, time + decay);

    click.type = 'triangle';
    click.frequency.setValueAtTime(620, time);
    click.frequency.exponentialRampToValueAtTime(90, time + 0.015);
    clickGain.gain.setValueAtTime(level * 0.22 * (vp.tone / 100), time);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.02);

    osc.connect(lp);
    click.connect(clickGain);
    clickGain.connect(lp);
    lp.connect(amp);
    amp.connect(destination);

    osc.start(time);
    osc.stop(time + decay + 0.04);
    click.start(time);
    click.stop(time + 0.025);
    return;
  }

  if (voiceId === 'sd') {
    const toneRatio = 0.8 + (vp.tone / 100) * 0.45;
    const snappyLevel = (vp.snappy / 100) * level * 0.72;
    const out = ctx.createGain();
    out.connect(destination);

    // Dual resonant sine bodies characteristic of TR-808 snare
    [180, 330].forEach((baseHz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseHz * toneRatio, time);
      osc.frequency.exponentialRampToValueAtTime(baseHz * toneRatio * 0.78, time + 0.08);
      g.gain.setValueAtTime(level * (i === 0 ? 0.55 : 0.35), time);
      g.gain.exponentialRampToValueAtTime(0.0005, time + 0.13);
      osc.connect(g);
      g.connect(out);
      osc.start(time);
      osc.stop(time + 0.16);
    });

    // High-passed snappy white noise wire burst
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1850;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(Math.max(0.001, snappyLevel), time);
    ng.gain.exponentialRampToValueAtTime(0.0005, time + 0.17);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(out);
    noise.start(time);
    noise.stop(time + 0.2);
    return;
  }

  if (voiceId === 'lt' || voiceId === 'mt' || voiceId === 'ht') {
    const baseMap = { lt: 84, mt: 124, ht: 168 };
    const tuneMult = 0.7 + (vp.tuning / 100) * 0.75;
    const freq = baseMap[voiceId] * tuneMult * (vp.alt ? 1.38 : 1.0);
    const decay = vp.alt ? 0.16 : 0.28;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + (vp.alt ? 0.035 : 0.08));
    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(level * 0.78, time + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0005, time + decay);
    osc.connect(amp);
    amp.connect(destination);
    osc.start(time);
    osc.stop(time + decay + 0.03);
    return;
  }

  if (voiceId === 'rs') {
    if (vp.alt) {
      // Claves (CL): crisp woody high sine ping
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2480, time);
      g.gain.setValueAtTime(level * 0.55, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      osc.connect(g);
      g.connect(destination);
      osc.start(time);
      osc.stop(time + 0.055);
      return;
    }
    // Rim Shot (RS): sharp bridged-T resonant pop
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc1.type = 'triangle';
    osc2.type = 'square';
    osc1.frequency.value = 460;
    osc2.frequency.value = 1660;
    bp.type = 'bandpass';
    bp.frequency.value = 1100;
    bp.Q.value = 2.2;
    g.gain.setValueAtTime(level * 0.72, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.036);
    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(g);
    g.connect(destination);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.045);
    osc2.stop(time + 0.045);
    return;
  }

  if (voiceId === 'cp') {
    if (vp.alt) {
      // Maracas (MA): ultra-tight high-passed noise tick
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(level * 0.42, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);
      noise.connect(hp);
      hp.connect(g);
      g.connect(destination);
      noise.start(time);
      noise.stop(time + 0.04);
      return;
    }
    // Classic TR-808 Hand Clap (3 quick slaps + tail)
    const offsets = [0, 0.011, 0.022, 0.033];
    offsets.forEach((off, i) => {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1280;
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      const tail = i === offsets.length - 1 ? 0.24 : 0.026;
      g.gain.setValueAtTime(0.0001, time + off);
      g.gain.linearRampToValueAtTime(level * 0.56, time + off + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, time + off + tail);
      noise.connect(bp);
      bp.connect(g);
      g.connect(destination);
      noise.start(time + off);
      noise.stop(time + off + tail + 0.02);
    });
    return;
  }

  if (voiceId === 'cb') {
    // Iconic TR-808 Cowbell: twin detuned square waves (540Hz + 800Hz)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc1.type = 'square';
    osc2.type = 'square';
    osc1.frequency.value = 540;
    osc2.frequency.value = 800;
    bp.type = 'bandpass';
    bp.frequency.value = 840;
    bp.Q.value = 3.2;

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(level * 0.48, time + 0.002);
    g.gain.exponentialRampToValueAtTime(level * 0.16, time + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(g);
    g.connect(destination);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.36);
    osc2.stop(time + 0.36);
    return;
  }

  if (voiceId === 'cy') {
    const decay = 0.35 + (vp.decay / 100) * 1.1;
    const toneFreq = 4500 + (vp.tone / 100) * 4500;
    triggerMetallicBank(ctx, time, decay, toneFreq, 'highpass', level * 0.24, destination);
    return;
  }

  if (voiceId === 'oh') {
    const decay = 0.18 + (vp.decay / 100) * 0.56;
    triggerMetallicBank(ctx, time, decay, 7600, 'highpass', level * 0.26, destination);
    return;
  }

  // Closed Hi-Hat (CH)
  triggerMetallicBank(ctx, time, 0.052, 8600, 'highpass', level * 0.26, destination);
}

export function triggerTr808Step(
  ctx: AudioContext,
  time: number,
  stepIndex: number,
  state: Tr808State,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  const steps = getTr808ActiveSteps(state);
  const accented = Boolean(steps.ac?.[stepIndex]);
  const accentMult = getTr808StepAccentMultiplier(accented, state.accentLevel);
  const voiceIds: Tr808VoiceId[] = ['bd', 'sd', 'lt', 'mt', 'ht', 'rs', 'cp', 'cb', 'cy', 'oh', 'ch'];

  for (const id of voiceIds) {
    if (steps[id]?.[stepIndex]) {
      triggerTr808Voice(ctx, time, id, state, destination, noiseBuffer, accentMult);
    }
  }
}

export function auditionTr808Voice(voiceId: Tr808VoiceId, state: Tr808State) {
  const master = synthEngine.getMasterContext();
  if (!master) return;
  triggerTr808Voice(
    master.ctx,
    master.ctx.currentTime + 0.004,
    voiceId,
    state,
    master.destination,
    master.noiseBuffer,
    1,
  );
}
