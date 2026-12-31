import {
  cutoffPercentToHz,
  getActiveTracks,
  getStepDurationSeconds,
  isTrackAudible,
  shouldTriggerStep,
} from '../core/sequencerLogic';
import {
  KitName,
  SequencerState,
  STEPS_PER_PATTERN,
  TrackData,
  TrackId,
} from '../types/sequencer';
import { encodeStereoWavBlob, mergeFloat32Chunks } from './wavEncoder';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createNoiseBuffer(ctx: BaseAudioContext, duration = 1.5): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createReverbImpulse(ctx: BaseAudioContext, duration = 1.8, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      channelData[i] = (Math.random() * 2 - 1) * env;
    }
  }
  return impulse;
}

function createDriveCurve(amount = 28): Float32Array<ArrayBuffer> {
  const samples = 256;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

interface BusNodes {
  dry: GainNode;
  reverbSend: GainNode;
  delaySend: GainNode;
  driveSend: GainNode;
  noiseBuffer: AudioBuffer;
}

function kitParams(kit: KitName) {
  switch (kit) {
    case 'HOUSE':
      return { kickPitch: 138, kickEnd: 46, kickDecay: 0.34, bassQ: 5.5, bassCut: 680, hatFreq: 8600, drive: 0.16 };
    case 'ACID':
      return { kickPitch: 155, kickEnd: 40, kickDecay: 0.3, bassQ: 13.5, bassCut: 1150, hatFreq: 9600, drive: 0.42 };
    case 'LO-FI':
      return { kickPitch: 120, kickEnd: 48, kickDecay: 0.28, bassQ: 3.8, bassCut: 520, hatFreq: 5400, drive: 0.32 };
    case 'TECHNO':
    default:
      return { kickPitch: 162, kickEnd: 38, kickDecay: 0.38, bassQ: 8.5, bassCut: 860, hatFreq: 8200, drive: 0.28 };
  }
}

function routeTrackOutput(
  ctx: BaseAudioContext,
  node: AudioNode,
  track: TrackData,
  velocityNorm: number,
  bus: BusNodes,
) {
  const levelGain = (track.level / 100) * (0.28 + 0.72 * velocityNorm);
  const g = ctx.createGain();
  g.gain.value = Math.max(0.0001, levelGain);
  node.connect(g);

  if (track.fx === 'DRV') {
    g.connect(bus.driveSend);
    const dryTap = ctx.createGain();
    dryTap.gain.value = 0.55;
    g.connect(dryTap);
    dryTap.connect(bus.dry);
  } else {
    g.connect(bus.dry);
    if (track.fx === 'REV') {
      const s = ctx.createGain();
      s.gain.value = 0.45;
      g.connect(s);
      s.connect(bus.reverbSend);
    } else if (track.fx === 'DLY') {
      const s = ctx.createGain();
      s.gain.value = 0.4;
      g.connect(s);
      s.connect(bus.delaySend);
    }
  }
}

function triggerVoiceOnContext(
  ctx: BaseAudioContext,
  time: number,
  track: TrackData,
  velocity: number,
  noteOffset: number,
  kit: KitName,
  bus: BusNodes,
) {
  const kp = kitParams(kit);
  const vel = Math.max(0.05, Math.min(1, velocity / 127));
  const id: TrackId = track.id;
  const freq = midiToFreq(track.baseNote + noteOffset);

  if (id === 'kick') {
    const osc = ctx.createOscillator();
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    const amp = ctx.createGain();
    osc.type = kit === 'LO-FI' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(kp.kickPitch, time);
    osc.frequency.exponentialRampToValueAtTime(kp.kickEnd, time + 0.065);
    osc.frequency.exponentialRampToValueAtTime(30, time + kp.kickDecay);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(1.15, time + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.001, time + kp.kickDecay);

    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(900, time);
    clickOsc.frequency.exponentialRampToValueAtTime(120, time + 0.018);
    clickGain.gain.setValueAtTime(0.38 * vel, time);
    clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);

    osc.connect(amp);
    clickOsc.connect(clickGain);
    clickGain.connect(amp);
    routeTrackOutput(ctx, amp, track, vel, bus);

    osc.start(time);
    osc.stop(time + kp.kickDecay + 0.04);
    clickOsc.start(time);
    clickOsc.stop(time + 0.03);
    return;
  }

  if (id === 'bass') {
    const osc1 = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    const subGain = ctx.createGain();

    osc1.type = kit === 'ACID' ? 'sawtooth' : kit === 'HOUSE' ? 'triangle' : 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, time);
    subGain.gain.value = kit === 'ACID' ? 0.25 : 0.45;

    filter.type = 'lowpass';
    filter.Q.value = kp.bassQ;
    filter.frequency.setValueAtTime(Math.min(12000, kp.bassCut * (1.2 + vel * 2.2)), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(95, freq * 2.1), time + 0.19);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(0.7, time + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc1.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(amp);
    routeTrackOutput(ctx, amp, track, vel, bus);

    osc1.start(time);
    sub.start(time);
    osc1.stop(time + 0.26);
    sub.stop(time + 0.26);
    return;
  }

  if (id === 'hat' || id === 'open') {
    const isOpen = id === 'open';
    const decay = isOpen ? (kit === 'HOUSE' ? 0.34 : 0.28) : kit === 'LO-FI' ? 0.065 : 0.048;
    const noise = ctx.createBufferSource();
    noise.buffer = bus.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = kp.hatFreq * (isOpen ? 0.85 : 1.0);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isOpen ? 9200 : 10800;
    bp.Q.value = 1.6;

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(isOpen ? 0.42 : 0.36, time + 0.002);
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);

    noise.connect(hp);
    hp.connect(bp);
    bp.connect(amp);
    routeTrackOutput(ctx, amp, track, vel, bus);

    noise.start(time);
    noise.stop(time + decay + 0.03);
    return;
  }

  if (id === 'snare') {
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const noise = ctx.createBufferSource();
    noise.buffer = bus.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    const out = ctx.createGain();

    body.type = 'triangle';
    body.frequency.setValueAtTime(210, time);
    body.frequency.exponentialRampToValueAtTime(118, time + 0.08);
    bodyGain.gain.setValueAtTime(0.55, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    filter.type = 'bandpass';
    filter.frequency.value = kit === 'LO-FI' ? 1400 : 2400;
    filter.Q.value = 0.85;
    noiseGain.gain.setValueAtTime(0.65, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    body.connect(bodyGain);
    bodyGain.connect(out);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(out);
    routeTrackOutput(ctx, out, track, vel, bus);

    body.start(time);
    body.stop(time + 0.13);
    noise.start(time);
    noise.stop(time + 0.19);
    return;
  }

  if (id === 'clap') {
    const out = ctx.createGain();
    const offsets = [0, 0.011, 0.023, 0.034];
    offsets.forEach((off, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = bus.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450 + idx * 140;
      bp.Q.value = 1.9;
      const g = ctx.createGain();
      const tail = idx === offsets.length - 1 ? 0.19 : 0.028;
      g.gain.setValueAtTime(0.001, time + off);
      g.gain.linearRampToValueAtTime(idx === offsets.length - 1 ? 0.55 : 0.42, time + off + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, time + off + tail);
      noise.connect(bp);
      bp.connect(g);
      g.connect(out);
      noise.start(time + off);
      noise.stop(time + off + tail + 0.02);
    });
    routeTrackOutput(ctx, out, track, vel, bus);
    return;
  }

  if (id === 'perc') {
    const osc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.15, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + 0.09);

    mod.type = 'triangle';
    mod.frequency.setValueAtTime(freq * 2.4, time);
    modGain.gain.setValueAtTime(140, time);
    modGain.gain.exponentialRampToValueAtTime(2, time + 0.055);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(0.55, time + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    mod.connect(modGain);
    modGain.connect(osc.frequency);
    osc.connect(amp);
    routeTrackOutput(ctx, amp, track, vel, bus);

    osc.start(time);
    mod.start(time);
    osc.stop(time + 0.16);
    mod.stop(time + 0.16);
    return;
  }

  if (id === 'stab' || id === 'chord') {
    const isChord = id === 'chord';
    const intervals = isChord ? [0, 3, 7, 10] : [0, 3, 7];
    const decay = isChord ? 0.56 : 0.2;
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    filter.type = 'lowpass';
    filter.Q.value = isChord ? 3.2 : 5.5;
    filter.frequency.setValueAtTime(isChord ? 1800 : 3200, time);
    filter.frequency.exponentialRampToValueAtTime(isChord ? 420 : 380, time + decay * 0.85);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(isChord ? 0.24 : 0.34, time + (isChord ? 0.014 : 0.005));
    amp.gain.exponentialRampToValueAtTime(0.001, time + decay);

    intervals.forEach((semi, idx) => {
      const osc = ctx.createOscillator();
      osc.type = isChord ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(midiToFreq(track.baseNote + noteOffset + semi), time);
      osc.detune.value = (idx - 1) * 7;
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + decay + 0.04);
    });

    filter.connect(amp);
    routeTrackOutput(ctx, amp, track, vel, bus);
    return;
  }

  if (id === 'pluck') {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.Q.value = 4.5;
    filter.frequency.setValueAtTime(freq * 6.5, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, time + 0.14);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(0.36, time + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(filter);
    filter.connect(amp);
    routeTrackOutput(ctx, amp, track, vel, bus);

    osc.start(time);
    osc.stop(time + 0.25);
    return;
  }

  if (id === 'lead') {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.006, time);

    filter.type = 'lowpass';
    filter.Q.value = 6.0;
    filter.frequency.setValueAtTime(freq * 5.2, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.9, time + 0.22);

    amp.gain.setValueAtTime(0.001, time);
    amp.gain.linearRampToValueAtTime(0.24, time + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(amp);
    routeTrackOutput(ctx, amp, track, vel, bus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.34);
    osc2.stop(time + 0.34);
    return;
  }

  // FX riser / zap texture
  const noise = ctx.createBufferSource();
  noise.buffer = bus.noiseBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 4.2;
  bp.frequency.setValueAtTime(420, time);
  bp.frequency.exponentialRampToValueAtTime(4600, time + 0.45);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.001, time);
  amp.gain.linearRampToValueAtTime(0.32, time + 0.08);
  amp.gain.exponentialRampToValueAtTime(0.001, time + 0.65);

  noise.connect(bp);
  bp.connect(amp);
  routeTrackOutput(ctx, amp, track, vel, bus);
  noise.start(time);
  noise.stop(time + 0.7);
}

class SequentiaAudioEngine {
  private ctx: AudioContext | null = null;
  private bus: BusNodes | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private reverbReturn: GainNode | null = null;
  private delayReturn: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;
  private timerId: number | null = null;
  private isPlaying = false;
  private nextNoteTime = 0;
  private currentStep = 0;
  private currentBar = 0;
  private stateGetter: (() => SequencerState) | null = null;
  private onStepCallback: ((step: number, bar: number) => void) | null = null;
  private trackPeaks = new Float32Array(12);
  private waveformData = new Uint8Array(256);
  private spectrumData = new Uint8Array(256);
  private scopeFloatData = new Float32Array(512);
  private leftFloatData = new Float32Array(256);
  private rightFloatData = new Float32Array(256);
  private recorderNode: ScriptProcessorNode | null = null;
  private recorderSink: GainNode | null = null;
  private isRecording = false;
  private recordLeftChunks: Float32Array[] = [];
  private recordRightChunks: Float32Array[] = [];
  private recordStartMs = 0;
  private lastRecording: { blob: Blob; duration: number } | null = null;
  private externalStepHooks = new Map<string, (ctx: AudioContext, time: number, stepIndex: number) => void>();
  private sequentiaMuted = false;

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const noiseBuffer = createNoiseBuffer(ctx, 1.5);
    const dry = ctx.createGain();
    const reverbSend = ctx.createGain();
    const delaySend = ctx.createGain();
    const driveSend = ctx.createGain();

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = 18000;
    masterFilter.Q.value = 1.6;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 14;
    compressor.ratio.value = 4.5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.14;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.82;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.76;

    const splitter = ctx.createChannelSplitter(2);
    const analyserL = ctx.createAnalyser();
    analyserL.fftSize = 256;
    analyserL.smoothingTimeConstant = 0.5;
    const analyserR = ctx.createAnalyser();
    analyserR.fftSize = 256;
    analyserR.smoothingTimeConstant = 0.5;

    // Reverb chain
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 1.7, 2.5);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.42;
    reverbSend.connect(convolver);
    convolver.connect(reverbReturn);
    reverbReturn.connect(masterFilter);

    // Delay chain (dotted 8th feel)
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.326;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.38;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2800;
    const delayReturn = ctx.createGain();
    delayReturn.gain.value = 0.45;

    delaySend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(delayReturn);
    delayReturn.connect(masterFilter);

    // Drive waveshaper chain
    const shaper = ctx.createWaveShaper();
    shaper.curve = createDriveCurve(32);
    shaper.oversample = '2x';
    const driveGain = ctx.createGain();
    driveGain.gain.value = 0.58;
    driveSend.connect(shaper);
    shaper.connect(driveGain);
    driveGain.connect(masterFilter);

    dry.connect(masterFilter);
    masterFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);
    masterGain.connect(splitter);
    splitter.connect(analyserL, 0);
    splitter.connect(analyserR, 1);

    // Real-time stereo PCM recording tap (silent sink prevents double playback)
    const recorderNode = ctx.createScriptProcessor(4096, 2, 2);
    const recorderSink = ctx.createGain();
    recorderSink.gain.value = 0;
    recorderNode.onaudioprocess = (event: AudioProcessingEvent) => {
      if (!this.isRecording) return;
      const inL = event.inputBuffer.getChannelData(0);
      const inR =
        event.inputBuffer.numberOfChannels > 1
          ? event.inputBuffer.getChannelData(1)
          : inL;
      this.recordLeftChunks.push(new Float32Array(inL));
      this.recordRightChunks.push(new Float32Array(inR));
    };
    // Keep the real-time recording tap disconnected until recording starts so normal playback stays lightweight

    this.bus = { dry, reverbSend, delaySend, driveSend, noiseBuffer };
    this.masterFilter = masterFilter;
    this.masterGain = masterGain;
    this.reverbReturn = reverbReturn;
    this.delayReturn = delayReturn;
    this.analyser = analyser;
    this.analyserL = analyserL;
    this.analyserR = analyserR;
    this.recorderNode = recorderNode;
    this.recorderSink = recorderSink;
    this.waveformData = new Uint8Array(analyser.frequencyBinCount);
    this.spectrumData = new Uint8Array(analyser.frequencyBinCount);
    this.scopeFloatData = new Float32Array(analyser.fftSize);
    this.leftFloatData = new Float32Array(analyserL.fftSize);
    this.rightFloatData = new Float32Array(analyserR.fftSize);
  }

  public syncParams(state: SequencerState) {
    if (!this.ctx || !this.masterGain || !this.masterFilter) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime((state.masterVolume / 100) * 0.9, now, 0.02);
    this.masterFilter.frequency.setTargetAtTime(cutoffPercentToHz(state.filterCutoff), now, 0.025);
    this.masterFilter.Q.setTargetAtTime(state.filterCutoff < 80 ? 3.8 : 1.0, now, 0.03);
    if (this.reverbReturn) {
      this.reverbReturn.gain.setTargetAtTime(state.reverbOn ? 0.42 : 0.0, now, 0.03);
    }
    if (this.delayReturn) {
      this.delayReturn.gain.setTargetAtTime(state.delayOn ? 0.45 : 0.0, now, 0.03);
    }
  }

  public triggerSingle(state: SequencerState, trackIndex: number, velocity = 110, noteOffset = 0) {
    this.init();
    if (!this.ctx || !this.bus) return;
    const tracks = getActiveTracks(state);
    const track = tracks[trackIndex];
    if (!track) return;
    this.syncParams(state);
    triggerVoiceOnContext(this.ctx, this.ctx.currentTime + 0.004, track, velocity, noteOffset, state.kit, this.bus);
    this.trackPeaks[trackIndex] = Math.max(this.trackPeaks[trackIndex], velocity / 127);
  }

  /** Subtle tactile mechanical button click for hardware feel */
  public playClick(pitch = 680) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.015);
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  public getMasterContext(): { ctx: AudioContext; destination: AudioNode; noiseBuffer: AudioBuffer } | null {
    this.init();
    if (!this.ctx || !this.masterGain || !this.bus) return null;
    return { ctx: this.ctx, destination: this.masterGain, noiseBuffer: this.bus.noiseBuffer };
  }

  public registerExternalStepHook(
    id: string,
    hook: ((ctx: AudioContext, time: number, stepIndex: number) => void) | null,
  ) {
    if (hook) {
      this.externalStepHooks.set(id, hook);
    } else {
      this.externalStepHooks.delete(id);
    }
  }

  public setExternalStepHook(hook: ((ctx: AudioContext, time: number, stepIndex: number) => void) | null) {
    this.registerExternalStepHook('default', hook);
  }

  public setSequentiaMuted(muted: boolean) {
    this.sequentiaMuted = muted;
  }

  public start(
    getState: () => SequencerState,
    onStep: (step: number, bar: number) => void,
  ) {
    this.init();
    if (!this.ctx) return;
    this.stateGetter = getState;
    this.onStepCallback = onStep;
    this.isPlaying = true;
    this.currentStep = 0;
    this.currentBar = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.04;
    if (this.timerId !== null) window.clearInterval(this.timerId);
    this.timerId = window.setInterval(() => this.scheduler(), 22);
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public getIsPlaying() {
    return this.isPlaying;
  }

  public startRecording(): boolean {
    this.init();
    if (!this.ctx || !this.masterGain || !this.recorderNode || !this.recorderSink) return false;
    this.recordLeftChunks = [];
    this.recordRightChunks = [];
    this.recordStartMs = performance.now();
    this.masterGain.connect(this.recorderNode);
    this.recorderNode.connect(this.recorderSink);
    this.recorderSink.connect(this.ctx.destination);
    this.isRecording = true;
    return true;
  }

  public stopRecording(): { blob: Blob; duration: number } | null {
    if (!this.isRecording) return this.lastRecording;
    this.isRecording = false;
    try {
      this.masterGain?.disconnect(this.recorderNode!);
    } catch {
      // ignore if already disconnected
    }
    try {
      this.recorderNode?.disconnect();
    } catch {
      // ignore if already disconnected
    }
    try {
      this.recorderSink?.disconnect();
    } catch {
      // ignore if already disconnected
    }
    const sampleRate = this.ctx?.sampleRate ?? 44100;
    const left = mergeFloat32Chunks(this.recordLeftChunks);
    const right = mergeFloat32Chunks(this.recordRightChunks);
    this.recordLeftChunks = [];
    this.recordRightChunks = [];
    if (left.length === 0) {
      return null;
    }
    const duration = left.length / sampleRate;
    const blob = encodeStereoWavBlob(left, right, sampleRate);
    this.lastRecording = { blob, duration };
    return this.lastRecording;
  }

  public getIsRecording() {
    return this.isRecording;
  }

  public getRecordingDuration(): number {
    if (!this.isRecording) return this.lastRecording?.duration ?? 0;
    return (performance.now() - this.recordStartMs) / 1000;
  }

  public getLastRecording() {
    return this.lastRecording;
  }

  public clearRecording() {
    this.lastRecording = null;
    this.recordLeftChunks = [];
    this.recordRightChunks = [];
  }

  public getTrackPeaks(): Float32Array {
    for (let i = 0; i < this.trackPeaks.length; i++) {
      this.trackPeaks[i] = Math.max(0, this.trackPeaks[i] * 0.86);
    }
    return this.trackPeaks;
  }

  public getWaveform(): Uint8Array {
    if (this.analyser) {
      this.analyser.getByteTimeDomainData(this.waveformData as Uint8Array<ArrayBuffer>);
    } else {
      this.waveformData.fill(128);
    }
    return this.waveformData;
  }

  public getAnalyzerSnapshot(): {
    spectrum: Uint8Array;
    scope: Float32Array;
    left: Float32Array;
    right: Float32Array;
    active: boolean;
  } {
    if (this.analyser && this.analyserL && this.analyserR && this.ctx && this.ctx.state === 'running') {
      this.analyser.getByteFrequencyData(this.spectrumData as Uint8Array<ArrayBuffer>);
      this.analyser.getFloatTimeDomainData(this.scopeFloatData as Float32Array<ArrayBuffer>);
      this.analyserL.getFloatTimeDomainData(this.leftFloatData as Float32Array<ArrayBuffer>);
      this.analyserR.getFloatTimeDomainData(this.rightFloatData as Float32Array<ArrayBuffer>);
      return {
        spectrum: this.spectrumData,
        scope: this.scopeFloatData,
        left: this.leftFloatData,
        right: this.rightFloatData,
        active: true,
      };
    }
    this.spectrumData.fill(0);
    this.scopeFloatData.fill(0);
    this.leftFloatData.fill(0);
    this.rightFloatData.fill(0);
    return {
      spectrum: this.spectrumData,
      scope: this.scopeFloatData,
      left: this.leftFloatData,
      right: this.rightFloatData,
      active: false,
    };
  }

  private scheduler() {
    if (!this.isPlaying || !this.ctx || !this.bus || !this.stateGetter) return;
    const state = this.stateGetter();
    this.syncParams(state);
    const scheduleAheadTime = 0.09;

    // Prevent runaway catch-up bursts after tab suspension or brief UI stalls
    if (this.nextNoteTime < this.ctx.currentTime - 0.12) {
      this.nextNoteTime = this.ctx.currentTime + 0.02;
    }

    while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
      const stepToPlay = state.rollActive ? Math.floor(this.currentStep / 4) * 4 + (this.currentStep % 2) : this.currentStep;
      const tracks = getActiveTracks(state);
      const t = this.nextNoteTime;

      if (!this.sequentiaMuted) {
        tracks.forEach((track, idx) => {
          if (!isTrackAudible(tracks, idx)) return;
          const step = track.steps[stepToPlay % STEPS_PER_PATTERN];
          if (!step) return;
          if (shouldTriggerStep(step)) {
            triggerVoiceOnContext(this.ctx!, t, track, step.velocity, step.note, state.kit, this.bus!);
            const peakVal = (step.velocity / 127) * (track.level / 100);
            window.setTimeout(() => {
              this.trackPeaks[idx] = Math.max(this.trackPeaks[idx], peakVal);
            }, Math.max(0, (t - this.ctx!.currentTime) * 1000));
          }
        });
      }

      this.externalStepHooks.forEach((hook) => {
        hook(this.ctx!, t, stepToPlay % STEPS_PER_PATTERN);
      });

      const uiStep = stepToPlay % STEPS_PER_PATTERN;
      const uiBar = this.currentBar;
      const delayMs = Math.max(0, (t - this.ctx.currentTime) * 1000);
      window.setTimeout(() => {
        if (this.isPlaying && this.onStepCallback) {
          this.onStepCallback(uiStep, uiBar);
        }
      }, delayMs);

      const dur = getStepDurationSeconds(state.bpm, state.swing, this.currentStep);
      this.nextNoteTime += dur;
      this.currentStep = (this.currentStep + 1) % STEPS_PER_PATTERN;
      if (this.currentStep === 0) {
        this.currentBar = (this.currentBar + 1) % Math.max(1, state.bars);
      }
    }
  }

  /** Renders a real 2-bar downloadable WAV file using OfflineAudioContext */
  public async exportWav(state: SequencerState): Promise<Blob> {
    const sampleRate = 44100;
    const loops = 2;
    let totalSeconds = 0;
    for (let l = 0; l < loops; l++) {
      for (let s = 0; s < STEPS_PER_PATTERN; s++) {
        totalSeconds += getStepDurationSeconds(state.bpm, state.swing, s);
      }
    }
    totalSeconds += 1.0; // reverb tail

    const offline = new OfflineAudioContext(2, Math.ceil(totalSeconds * sampleRate), sampleRate);
    const noiseBuffer = createNoiseBuffer(offline, 1.5);
    const dry = offline.createGain();
    const reverbSend = offline.createGain();
    const delaySend = offline.createGain();
    const driveSend = offline.createGain();

    const masterFilter = offline.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = cutoffPercentToHz(state.filterCutoff);
    masterFilter.Q.value = state.filterCutoff < 80 ? 3.5 : 1.0;

    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    const masterGain = offline.createGain();
    masterGain.gain.value = (state.masterVolume / 100) * 0.85;

    const conv = offline.createConvolver();
    conv.buffer = createReverbImpulse(offline, 1.5, 2.5);
    const revRet = offline.createGain();
    revRet.gain.value = state.reverbOn ? 0.4 : 0;
    reverbSend.connect(conv);
    conv.connect(revRet);
    revRet.connect(masterFilter);

    const delay = offline.createDelay(1.0);
    delay.delayTime.value = (60 / state.bpm) * 0.75;
    const delayRet = offline.createGain();
    delayRet.gain.value = state.delayOn ? 0.35 : 0;
    delaySend.connect(delay);
    delay.connect(delayRet);
    delayRet.connect(masterFilter);

    const shaper = offline.createWaveShaper();
    shaper.curve = createDriveCurve(32);
    driveSend.connect(shaper);
    shaper.connect(masterFilter);

    dry.connect(masterFilter);
    masterFilter.connect(comp);
    comp.connect(masterGain);
    masterGain.connect(offline.destination);

    const bus: BusNodes = { dry, reverbSend, delaySend, driveSend, noiseBuffer };
    const tracks = getActiveTracks(state);
    let t = 0.02;
    for (let l = 0; l < loops; l++) {
      for (let s = 0; s < STEPS_PER_PATTERN; s++) {
        tracks.forEach((track, idx) => {
          if (!isTrackAudible(tracks, idx)) return;
          const step = track.steps[s];
          if (step && step.active) {
            triggerVoiceOnContext(offline, t, track, step.velocity, step.note, state.kit, bus);
          }
        });
        t += getStepDurationSeconds(state.bpm, state.swing, s);
      }
    }

    const rendered = await offline.startRendering();
    return audioBufferToWavBlob(rendered);
  }
}

function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  return encodeStereoWavBlob(left, right, buffer.sampleRate);
}

export const synthEngine = new SequentiaAudioEngine();
