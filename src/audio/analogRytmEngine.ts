import {
  AnalogRytmState,
  computeRytmPerfParams,
  RYTM_VOICE_META,
  RytmVoiceId,
} from '../core/analogRytmLogic';
import { synthEngine } from './synthEngine';

function semiToRatio(st: number): number {
  return Math.pow(2, st / 12);
}

function cutoffPctToHz(pct: number): number {
  const c = Math.max(0, Math.min(100, pct));
  return 110 * Math.pow(160, c / 100);
}

function buildDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 128;
  const buf = new ArrayBuffer(n * 4);
  const out = new Float32Array(buf);
  const k = Math.max(1, amount * 0.42);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    out[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return out;
}

const SOFT_OVR = buildDriveCurve(24);
const MED_OVR = buildDriveCurve(52);
const HARD_OVR = buildDriveCurve(84);

function pickOvrCurve(amount: number): Float32Array<ArrayBuffer> {
  if (amount > 65) return HARD_OVR;
  if (amount > 35) return MED_OVR;
  return SOFT_OVR;
}

function scheduleDisconnect(nodes: AudioNode[], delayMs: number) {
  window.setTimeout(() => {
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        // already disconnected
      }
    }
  }, Math.max(40, delayMs));
}

function triggerSingleVoice(
  ctx: AudioContext,
  time: number,
  voiceId: RytmVoiceId,
  state: AnalogRytmState,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
  gainScale = 1,
) {
  if (time < ctx.currentTime - 0.06) return;
  const vState = state.voices[voiceId];
  if (!vState || vState.muted) return;

  const base = vState.params;
  const perf = computeRytmPerfParams(base, state.qperAmount, state.accentOn);
  const ratio = semiToRatio(perf.pitchShift);
  const decScale = Math.max(0.3, Math.min(1.8, ((base.dec ?? 50) / 50) * perf.decayScale));
  const outLevel =
    (state.mainVolume / 100) * ((base.lev ?? 80) / 100) * 0.56 * perf.accentGain * gainScale;

  if (outLevel <= 0.001) return;

  const cleanup: AudioNode[] = [];

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(
    Math.min(17000, cutoffPctToHz((base.cut ?? 80) * perf.cutoffScale)),
    time,
  );
  filter.Q.setValueAtTime(Math.min(12, 0.7 + ((base.res ?? 24) / 100) * 9), time);
  cleanup.push(filter);

  let tail: AudioNode = filter;
  if (perf.driveBoost > 22) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = pickOvrCurve(perf.driveBoost);
    filter.connect(shaper);
    cleanup.push(shaper);
    tail = shaper;
  }

  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(outLevel, time);
  tail.connect(outGain);
  outGain.connect(destination);
  cleanup.push(outGain);

  let endSec = 0.25;

  switch (voiceId) {
    case 'bd': {
      // Analog Rytm punchy FM/sine kick with sweep time (SWT) & depth (SWD)
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const dur = 0.34 * decScale;
      const startFreq = (135 + (base.swd ?? 58) * 1.45) * ratio;
      const sweepTime = 0.025 + ((base.swt ?? 46) / 100) * 0.095;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, 44 * ratio), time + sweepTime);
      env.gain.setValueAtTime(0.001, time);
      env.gain.linearRampToValueAtTime(1.2, time + 0.003);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
      cleanup.push(osc, env);
      endSec = dur + 0.05;
      break;
    }
    case 'sd': {
      // Analog Dual-body Snare + crisp noise transient
      const body = ctx.createOscillator();
      const bEnv = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(220 * ratio, time);
      body.frequency.exponentialRampToValueAtTime(125 * ratio, time + 0.045);
      bEnv.gain.setValueAtTime(0.75, time);
      bEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.1 * decScale);
      body.connect(bEnv);
      bEnv.connect(filter);
      body.start(time);
      body.stop(time + 0.11 * decScale + 0.02);

      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1400 * ratio, time);
      const nEnv = ctx.createGain();
      const nDur = 0.19 * decScale;
      nEnv.gain.setValueAtTime(0.7, time);
      nEnv.gain.exponentialRampToValueAtTime(0.001, time + nDur);
      src.connect(hp);
      hp.connect(nEnv);
      nEnv.connect(filter);
      src.start(time);
      src.stop(time + nDur + 0.02);
      cleanup.push(body, bEnv, src, hp, nEnv);
      endSec = nDur + 0.05;
      break;
    }
    case 'rs': {
      // Analog Rim Shot
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(480 * ratio, time);
      osc.frequency.exponentialRampToValueAtTime(290 * ratio, time + 0.025);
      env.gain.setValueAtTime(0.45, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + 0.045 * decScale);
      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + 0.06 * decScale + 0.02);
      cleanup.push(osc, env);
      endSec = 0.08 * decScale + 0.04;
      break;
    }
    case 'cp': {
      // 3-burst Analog Hand Clap
      const dur = 0.22 * decScale;
      for (const offset of [0, 0.011, 0.023]) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1250 * ratio, time + offset);
        bp.Q.setValueAtTime(1.8, time + offset);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.001, time + offset);
        env.gain.linearRampToValueAtTime(0.68, time + offset + 0.002);
        env.gain.exponentialRampToValueAtTime(0.001, time + offset + (offset === 0.023 ? dur : 0.018));
        src.connect(bp);
        bp.connect(env);
        env.connect(filter);
        src.start(time + offset);
        src.stop(time + offset + (offset === 0.023 ? dur : 0.025));
        cleanup.push(src, bp, env);
      }
      endSec = dur + 0.06;
      break;
    }
    case 'bt':
    case 'lt':
    case 'mt':
    case 'ht': {
      const pitchMap: Record<'bt' | 'lt' | 'mt' | 'ht', number> = {
        bt: 92,
        lt: 126,
        mt: 168,
        ht: 224,
      };
      const baseF = pitchMap[voiceId] * ratio;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const dur = 0.26 * decScale;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseF * 1.45, time);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.72, time + 0.08);
      env.gain.setValueAtTime(0.9, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(env);
      env.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
      cleanup.push(osc, env);
      endSec = dur + 0.05;
      break;
    }
    case 'ch':
    case 'oh': {
      const isOpen = voiceId === 'oh';
      const dur = (isOpen ? 0.28 : 0.055) * decScale;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime((isOpen ? 6800 : 7600) * ratio, time);
      const env = ctx.createGain();
      env.gain.setValueAtTime(isOpen ? 0.42 : 0.48, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(hp);
      hp.connect(env);
      env.connect(filter);
      src.start(time);
      src.stop(time + dur + 0.02);
      cleanup.push(src, hp, env);
      endSec = dur + 0.04;
      break;
    }
    case 'cy': {
      const dur = 0.56 * decScale;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(5200 * ratio, time);
      bp.Q.setValueAtTime(1.1, time);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.38, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(bp);
      bp.connect(env);
      env.connect(filter);
      src.start(time);
      src.stop(time + dur + 0.02);
      cleanup.push(src, bp, env);
      endSec = dur + 0.05;
      break;
    }
    case 'cb': {
      const dur = 0.2 * decScale;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(780 * ratio, time);
      bp.Q.setValueAtTime(3.2, time);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.45, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + dur);
      bp.connect(env);
      env.connect(filter);
      for (const f of [540, 800]) {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f * ratio, time);
        osc.connect(bp);
        osc.start(time);
        osc.stop(time + dur + 0.02);
        cleanup.push(osc);
      }
      cleanup.push(bp, env);
      endSec = dur + 0.05;
      break;
    }
  }

  scheduleDisconnect(cleanup, Math.max(0, (time - ctx.currentTime) * 1000) + endSec * 1000 + 80);
}

export function triggerAnalogRytmStep(
  ctx: AudioContext,
  time: number,
  stepIdx: number,
  state: AnalogRytmState,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
) {
  if (time < ctx.currentTime - 0.06) return;
  const pattern = state.patterns[state.activePatternIndex];
  if (!pattern) return;

  for (const meta of RYTM_VOICE_META) {
    const active = Boolean(pattern.steps[meta.id]?.[stepIdx]);
    const isFillHit =
      state.fillActive &&
      ((meta.id === 'sd' && stepIdx % 2 === 1 && stepIdx >= 8) ||
        (meta.id === 'ch' && stepIdx % 2 === 1));
    if (!active && !isFillHit) continue;

    triggerSingleVoice(ctx, time, meta.id, state, destination, noiseBuffer, isFillHit && !active ? 0.65 : 1);

    if (state.retrigOn && (meta.id === 'bd' || meta.id === 'sd') && active) {
      triggerSingleVoice(ctx, time + 0.048, meta.id, state, destination, noiseBuffer, 0.58);
    }
  }
}

export function auditionAnalogRytmVoice(voiceId: RytmVoiceId, state: AnalogRytmState) {
  const master = synthEngine.getMasterContext();
  if (!master) return;
  if (master.ctx.state === 'suspended') {
    void master.ctx.resume();
  }
  triggerSingleVoice(
    master.ctx,
    master.ctx.currentTime + 0.004,
    voiceId,
    state,
    master.destination,
    master.noiseBuffer,
    1,
  );
}
