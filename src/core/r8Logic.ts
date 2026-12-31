export type R8VoiceId =
  | 'crash1'
  | 'crash2'
  | 'bell'
  | 'ride'
  | 'tom1'
  | 'tom2'
  | 'tom3'
  | 'tom4'
  | 'sideStick'
  | 'rimShot'
  | 'openHh'
  | 'closedHh'
  | 'kick'
  | 'snare'
  | 'pedalHh'
  | 'clap';

export type R8EditMode = 'SOUND' | 'PERFORM' | 'FEEL';
export type R8MainMode = 'PATTERN' | 'SONG' | 'MIDI';
export type R8ParamName = 'pitch' | 'decay' | 'nuance' | 'level';

export interface R8VoiceMeta {
  id: R8VoiceId;
  padNumber: number; // 1..16 matching real R-8 4x4 grid
  shortLabel: string;
  label: string;
  group: 'CYM' | 'TOM' | 'PERC' | 'DRUM';
}

/** Exact Roland R-8 4x4 pad layout from photo */
export const R8_VOICE_META: R8VoiceMeta[] = [
  { id: 'crash1', padNumber: 1, shortLabel: 'CRASH 1', label: 'Crash Cymbal 1', group: 'CYM' },
  { id: 'crash2', padNumber: 2, shortLabel: 'CRASH 2', label: 'Crash Cymbal 2', group: 'CYM' },
  { id: 'bell', padNumber: 3, shortLabel: 'BELL', label: 'Ride Bell', group: 'CYM' },
  { id: 'ride', padNumber: 4, shortLabel: 'RIDE', label: 'Ride Cymbal', group: 'CYM' },
  { id: 'tom1', padNumber: 5, shortLabel: 'TOM 1', label: 'High Tom', group: 'TOM' },
  { id: 'tom2', padNumber: 6, shortLabel: 'TOM 2', label: 'Mid-High Tom', group: 'TOM' },
  { id: 'tom3', padNumber: 7, shortLabel: 'TOM 3', label: 'Mid-Low Tom', group: 'TOM' },
  { id: 'tom4', padNumber: 8, shortLabel: 'TOM 4', label: 'Floor Tom', group: 'TOM' },
  { id: 'sideStick', padNumber: 9, shortLabel: 'SIDE STICK', label: 'Side Stick', group: 'PERC' },
  { id: 'rimShot', padNumber: 10, shortLabel: 'RIM SHOT', label: 'Rim Shot', group: 'PERC' },
  { id: 'openHh', padNumber: 11, shortLabel: 'OPEN HH', label: 'Open Hi-Hat', group: 'CYM' },
  { id: 'closedHh', padNumber: 12, shortLabel: 'CLOSED HH', label: 'Closed Hi-Hat', group: 'CYM' },
  { id: 'kick', padNumber: 13, shortLabel: 'KICK', label: 'R-8 Kick Drum', group: 'DRUM' },
  { id: 'snare', padNumber: 14, shortLabel: 'SNARE', label: 'R-8 Snare Drum', group: 'DRUM' },
  { id: 'pedalHh', padNumber: 15, shortLabel: 'PEDAL HH', label: 'Pedal Hi-Hat', group: 'CYM' },
  { id: 'clap', padNumber: 16, shortLabel: 'CLAP', label: 'Hand Clap', group: 'PERC' },
];

export interface R8VoiceParams {
  pitch: number; // -12..+12 semitones
  decay: number; // 0..100
  nuance: number; // 0..100 (R-8 signature attack/tone articulation)
  level: number; // 0..100
}

export interface R8Pattern {
  id: string;
  label: string;
  steps: Record<R8VoiceId, boolean[]>;
  flams: Record<R8VoiceId, boolean[]>;
}

export interface R8FeelSettings {
  humanize: number; // 0..100
  nuanceDepth: number; // 0..100
  timingShift: number; // 0..100
}

export interface R8State {
  presetName: string;
  mainMode: R8MainMode;
  editMode: R8EditMode;
  activeParam: R8ParamName;
  selectedVoice: R8VoiceId;
  activePatternIndex: number;
  masterVolume: number; // 0..100
  flamActive: boolean;
  rollActive: boolean;
  eraseActive: boolean;
  feel: R8FeelSettings;
  voices: Record<R8VoiceId, R8VoiceParams>;
  patterns: R8Pattern[];
}

export const R8_STORAGE_KEY = 'sequentia_r8_v1';

function emptyStepRow(): boolean[] {
  return Array.from({ length: 16 }, () => false);
}

function emptyMatrix(): Record<R8VoiceId, boolean[]> {
  return R8_VOICE_META.reduce(
    (acc, meta) => {
      acc[meta.id] = emptyStepRow();
      return acc;
    },
    {} as Record<R8VoiceId, boolean[]>,
  );
}

function fromActiveIndices(indices: number[]): boolean[] {
  const row = emptyStepRow();
  for (const idx of indices) {
    if (idx >= 0 && idx < 16) row[idx] = true;
  }
  return row;
}

export function createDefaultR8Voices(): Record<R8VoiceId, R8VoiceParams> {
  return {
    crash1: { pitch: 0, decay: 72, nuance: 55, level: 58 },
    crash2: { pitch: 3, decay: 68, nuance: 50, level: 54 },
    bell: { pitch: 0, decay: 58, nuance: 66, level: 60 },
    ride: { pitch: 0, decay: 64, nuance: 58, level: 56 },
    tom1: { pitch: 2, decay: 52, nuance: 62, level: 74 },
    tom2: { pitch: 0, decay: 56, nuance: 60, level: 76 },
    tom3: { pitch: -2, decay: 60, nuance: 58, level: 78 },
    tom4: { pitch: -4, decay: 66, nuance: 54, level: 82 },
    sideStick: { pitch: 0, decay: 38, nuance: 70, level: 68 },
    rimShot: { pitch: 0, decay: 46, nuance: 74, level: 72 },
    openHh: { pitch: 0, decay: 62, nuance: 64, level: 62 },
    closedHh: { pitch: 0, decay: 36, nuance: 68, level: 66 },
    kick: { pitch: 0, decay: 62, nuance: 72, level: 92 },
    snare: { pitch: 0, decay: 54, nuance: 70, level: 86 },
    pedalHh: { pitch: 0, decay: 30, nuance: 55, level: 58 },
    clap: { pitch: 0, decay: 56, nuance: 66, level: 74 },
  };
}

export interface R8Preset {
  id: string;
  name: string;
  bpm: number;
  feel: R8FeelSettings;
  steps: Partial<Record<R8VoiceId, number[]>>;
  flams?: Partial<Record<R8VoiceId, number[]>>;
}

export const R8_PRESETS: R8Preset[] = [
  {
    id: 'human-groove',
    name: 'HUMAN GROOVE',
    bpm: 112,
    feel: { humanize: 44, nuanceDepth: 62, timingShift: 28 },
    steps: {
      kick: [0, 6, 8, 13],
      snare: [4, 12],
      closedHh: [0, 2, 4, 6, 8, 10, 14],
      openHh: [12],
      pedalHh: [2, 10],
      rimShot: [7, 15],
      sideStick: [3],
      tom1: [14],
      tom4: [15],
      crash1: [0],
    },
    flams: { snare: [12] },
  },
  {
    id: 'new-jack',
    name: 'NEW JACK',
    bpm: 108,
    feel: { humanize: 56, nuanceDepth: 70, timingShift: 42 },
    steps: {
      kick: [0, 3, 7, 10, 14],
      snare: [4, 12],
      clap: [4, 12],
      closedHh: [0, 2, 3, 6, 8, 10, 11, 14],
      openHh: [6, 15],
      rimShot: [1, 9],
      tom2: [13],
      tom3: [15],
    },
    flams: { snare: [4] },
  },
  {
    id: 'techno-90',
    name: 'TECHNO 90',
    bpm: 132,
    feel: { humanize: 18, nuanceDepth: 40, timingShift: 12 },
    steps: {
      kick: [0, 4, 8, 12],
      snare: [4, 12],
      clap: [4, 12],
      closedHh: [0, 2, 4, 6, 8, 10, 12, 14],
      openHh: [2, 6, 10, 14],
      bell: [3, 7, 11, 15],
      ride: [1, 5, 9, 13],
      tom4: [14, 15],
    },
  },
  {
    id: 'jazz-fusion',
    name: 'JAZZ FUSION',
    bpm: 124,
    feel: { humanize: 68, nuanceDepth: 78, timingShift: 52 },
    steps: {
      kick: [0, 7, 10],
      snare: [4, 11, 15],
      ride: [0, 3, 4, 7, 8, 11, 12, 15],
      bell: [0, 8],
      pedalHh: [4, 12],
      sideStick: [2, 6],
      tom1: [13],
      tom2: [14],
      crash2: [0],
    },
    flams: { snare: [15] },
  },
];

function buildPatternFromPreset(id: string, label: string, preset?: R8Preset): R8Pattern {
  const steps = emptyMatrix();
  const flams = emptyMatrix();
  if (preset) {
    for (const [voiceId, indices] of Object.entries(preset.steps) as Array<[R8VoiceId, number[]]>) {
      steps[voiceId] = fromActiveIndices(indices);
    }
    if (preset.flams) {
      for (const [voiceId, indices] of Object.entries(preset.flams) as Array<[R8VoiceId, number[]]>) {
        flams[voiceId] = fromActiveIndices(indices);
      }
    }
  }
  return { id, label, steps, flams };
}

export function createInitialR8State(): R8State {
  return {
    presetName: R8_PRESETS[0].name,
    mainMode: 'PATTERN',
    editMode: 'SOUND',
    activeParam: 'pitch',
    selectedVoice: 'kick',
    activePatternIndex: 0,
    masterVolume: 86,
    flamActive: false,
    rollActive: false,
    eraseActive: false,
    feel: { ...R8_PRESETS[0].feel },
    voices: createDefaultR8Voices(),
    patterns: [
      buildPatternFromPreset('p1', 'A-01', R8_PRESETS[0]),
      buildPatternFromPreset('p2', 'A-02', R8_PRESETS[1]),
      buildPatternFromPreset('p3', 'A-03', R8_PRESETS[2]),
      buildPatternFromPreset('p4', 'A-04', R8_PRESETS[3]),
    ],
  };
}

export function getR8ActivePattern(state: R8State): R8Pattern {
  return state.patterns[state.activePatternIndex] ?? state.patterns[0];
}

export function toggleR8Step(state: R8State, voiceId: R8VoiceId, stepIndex: number): R8State {
  if (stepIndex < 0 || stepIndex >= 16) return state;
  const patterns = state.patterns.map((pat, pIdx) => {
    if (pIdx !== state.activePatternIndex) return pat;
    const nextRow = pat.steps[voiceId].map((val, sIdx) =>
      sIdx === stepIndex ? (state.eraseActive ? false : !val) : val,
    );
    const nextFlamRow = pat.flams[voiceId].map((val, sIdx) =>
      sIdx === stepIndex ? (state.eraseActive ? false : nextRow[stepIndex] ? state.flamActive || val : false) : val,
    );
    return {
      ...pat,
      steps: { ...pat.steps, [voiceId]: nextRow },
      flams: { ...pat.flams, [voiceId]: nextFlamRow },
    };
  });
  return { ...state, patterns };
}

export function clearR8VoiceSteps(state: R8State, voiceId: R8VoiceId): R8State {
  const patterns = state.patterns.map((pat, pIdx) => {
    if (pIdx !== state.activePatternIndex) return pat;
    return {
      ...pat,
      steps: { ...pat.steps, [voiceId]: emptyStepRow() },
      flams: { ...pat.flams, [voiceId]: emptyStepRow() },
    };
  });
  return { ...state, patterns };
}

export function clearR8Pattern(state: R8State): R8State {
  const patterns = state.patterns.map((pat, pIdx) => {
    if (pIdx !== state.activePatternIndex) return pat;
    return { ...pat, steps: emptyMatrix(), flams: emptyMatrix() };
  });
  return { ...state, patterns };
}

export function updateR8VoiceParam(
  state: R8State,
  voiceId: R8VoiceId,
  param: R8ParamName,
  value: number,
): R8State {
  const clamped =
    param === 'pitch'
      ? Math.max(-12, Math.min(12, Math.round(value)))
      : Math.max(0, Math.min(100, Math.round(value)));
  return {
    ...state,
    voices: {
      ...state.voices,
      [voiceId]: { ...state.voices[voiceId], [param]: clamped },
    },
  };
}

export function getR8ActiveParamValue(state: R8State): number {
  if (state.editMode === 'FEEL') {
    if (state.activeParam === 'pitch') return state.feel.timingShift;
    if (state.activeParam === 'decay') return state.feel.nuanceDepth;
    return state.feel.humanize;
  }
  return state.voices[state.selectedVoice][state.activeParam];
}

export function setR8ActiveParamValue(state: R8State, rawValue: number): R8State {
  if (state.editMode === 'FEEL') {
    const clamped = Math.max(0, Math.min(100, Math.round(rawValue)));
    if (state.activeParam === 'pitch') {
      return { ...state, feel: { ...state.feel, timingShift: clamped } };
    }
    if (state.activeParam === 'decay') {
      return { ...state, feel: { ...state.feel, nuanceDepth: clamped } };
    }
    return { ...state, feel: { ...state.feel, humanize: clamped } };
  }
  return updateR8VoiceParam(state, state.selectedVoice, state.activeParam, rawValue);
}

export function loadR8Preset(state: R8State, presetId: string): R8State {
  const preset = R8_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  const active = getR8ActivePattern(state);
  const nextPat = buildPatternFromPreset(active.id, active.label, preset);
  const patterns = state.patterns.map((p, idx) => (idx === state.activePatternIndex ? nextPat : p));
  return {
    ...state,
    presetName: preset.name,
    feel: { ...preset.feel },
    patterns,
  };
}

/**
 * Pure R-8 "Human Feel" velocity & micro-timing helper.
 * Returns normalized velocity multiplier [0.45..1.18] and timing offset in seconds [0..0.022].
 */
export function computeR8FeelOffsets(
  feel: R8FeelSettings,
  stepIndex: number,
  seedUnit = 0.5,
): { velocityScale: number; timingOffsetSec: number } {
  const centered = Math.max(-1, Math.min(1, seedUnit * 2 - 1));
  const grooveBias = stepIndex % 4 === 0 ? 0.08 : stepIndex % 2 === 1 ? -0.06 : 0;
  const hum = feel.humanize / 100;
  const velocityScale = Math.max(0.45, Math.min(1.18, 1 + grooveBias * hum + centered * 0.16 * hum));
  const shift = feel.timingShift / 100;
  const offbeatDelay = stepIndex % 2 === 1 ? 0.012 * shift : 0;
  const microJitter = Math.max(0, centered * 0.006 * hum);
  return {
    velocityScale,
    timingOffsetSec: Math.min(0.022, offbeatDelay + microJitter),
  };
}

export function parseStoredR8State(raw: string | null): R8State {
  if (!raw) return createInitialR8State();
  try {
    const parsed = JSON.parse(raw) as Partial<R8State>;
    if (!parsed || !Array.isArray(parsed.patterns) || parsed.patterns.length === 0 || !parsed.voices) {
      return createInitialR8State();
    }
    const base = createInitialR8State();
    return {
      ...base,
      ...parsed,
      feel: { ...base.feel, ...(parsed.feel ?? {}) },
      voices: { ...base.voices, ...parsed.voices },
      activePatternIndex: Math.max(
        0,
        Math.min(parsed.patterns.length - 1, Number(parsed.activePatternIndex) || 0),
      ),
      masterVolume: Math.max(0, Math.min(100, Number(parsed.masterVolume ?? base.masterVolume))),
    };
  } catch {
    return createInitialR8State();
  }
}
