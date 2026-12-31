export type RytmPageId = 'SRC' | 'FLTR' | 'AMP' | 'LFO' | 'FX';
export type RytmPadMode = 'PLAY' | 'MUTE' | 'PERF';

export type RytmVoiceId =
  | 'bd'
  | 'sd'
  | 'rs'
  | 'cp'
  | 'bt'
  | 'lt'
  | 'mt'
  | 'ht'
  | 'ch'
  | 'oh'
  | 'cy'
  | 'cb';

export interface RytmEncoderDef {
  key: string;
  label: string;
  min: number;
  max: number;
  defaultVal: number;
  unit?: string;
}

export const RYTM_PAGES: RytmPageId[] = ['SRC', 'FLTR', 'AMP', 'LFO', 'FX'];

export const RYTM_PAGE_ENCODERS: Record<RytmPageId, RytmEncoderDef[]> = {
  SRC: [
    { key: 'tun', label: 'TUN', min: -24, max: 24, defaultVal: 0, unit: 'st' },
    { key: 'swt', label: 'SWT', min: 0, max: 100, defaultVal: 46 },
    { key: 'swd', label: 'SWD', min: 0, max: 100, defaultVal: 58 },
    { key: 'dec', label: 'DEC', min: 5, max: 100, defaultVal: 54 },
    { key: 'wav', label: 'WAV', min: 0, max: 100, defaultVal: 28 },
    { key: 'hld', label: 'HLD', min: 0, max: 100, defaultVal: 22 },
    { key: 'tra', label: 'TRA', min: 0, max: 100, defaultVal: 48 },
    { key: 'lev', label: 'LEV', min: 0, max: 100, defaultVal: 84 },
  ],
  FLTR: [
    { key: 'cut', label: 'CUT', min: 0, max: 100, defaultVal: 78 },
    { key: 'res', label: 'RES', min: 0, max: 100, defaultVal: 24 },
    { key: 'env', label: 'ENV', min: -50, max: 50, defaultVal: 18 },
    { key: 'atk', label: 'ATK', min: 0, max: 100, defaultVal: 4 },
    { key: 'fdec', label: 'DEC', min: 5, max: 100, defaultVal: 42 },
    { key: 'typ', label: 'TYP', min: 0, max: 2, defaultVal: 0 },
    { key: 'drv', label: 'DRV', min: 0, max: 100, defaultVal: 20 },
    { key: 'mix', label: 'MIX', min: 0, max: 100, defaultVal: 100 },
  ],
  AMP: [
    { key: 'aatk', label: 'ATK', min: 0, max: 100, defaultVal: 2 },
    { key: 'ahld', label: 'HLD', min: 0, max: 100, defaultVal: 30 },
    { key: 'adec', label: 'DEC', min: 5, max: 100, defaultVal: 58 },
    { key: 'ovr', label: 'OVR', min: 0, max: 100, defaultVal: 16 },
    { key: 'del', label: 'DEL', min: 0, max: 100, defaultVal: 14 },
    { key: 'rev', label: 'REV', min: 0, max: 100, defaultVal: 18 },
    { key: 'pan', label: 'PAN', min: -50, max: 50, defaultVal: 0 },
    { key: 'vol', label: 'VOL', min: 0, max: 100, defaultVal: 86 },
  ],
  LFO: [
    { key: 'spd', label: 'SPD', min: 0, max: 100, defaultVal: 36 },
    { key: 'mul', label: 'MUL', min: 1, max: 8, defaultVal: 2, unit: 'x' },
    { key: 'dep', label: 'DEP', min: 0, max: 100, defaultVal: 18 },
    { key: 'lwav', label: 'WAV', min: 0, max: 3, defaultVal: 0 },
    { key: 'dst', label: 'DST', min: 0, max: 2, defaultVal: 1 },
    { key: 'mod', label: 'MOD', min: 0, max: 2, defaultVal: 0 },
    { key: 'fad', label: 'FAD', min: 0, max: 100, defaultVal: 0 },
    { key: 'phs', label: 'PHS', min: 0, max: 100, defaultVal: 0 },
  ],
  FX: [
    { key: 'dtim', label: 'DTIM', min: 10, max: 100, defaultVal: 42 },
    { key: 'dfbk', label: 'DFBK', min: 0, max: 80, defaultVal: 34 },
    { key: 'dvol', label: 'DVOL', min: 0, max: 100, defaultVal: 32 },
    { key: 'rtim', label: 'RTIM', min: 10, max: 100, defaultVal: 48 },
    { key: 'rcol', label: 'RCOL', min: 0, max: 100, defaultVal: 60 },
    { key: 'rvol', label: 'RVOL', min: 0, max: 100, defaultVal: 38 },
    { key: 'comp', label: 'COMP', min: 0, max: 100, defaultVal: 42 },
    { key: 'dist', label: 'DIST', min: 0, max: 100, defaultVal: 24 },
  ],
};

export interface RytmVoiceMeta {
  id: RytmVoiceId;
  padNum: number; // 1..12
  shortLabel: string;
  label: string;
  chokeGroup?: 'hat' | 'tom' | 'cp';
}

// Ordered in exact 1..12 pad numbering from the Analog Rytm MKII hardware
export const RYTM_VOICE_META: RytmVoiceMeta[] = [
  { id: 'bd', padNum: 1, shortLabel: 'BD', label: 'Bass Drum' },
  { id: 'sd', padNum: 2, shortLabel: 'SD', label: 'Snare Drum' },
  { id: 'rs', padNum: 3, shortLabel: 'RS', label: 'Rim Shot', chokeGroup: 'cp' },
  { id: 'cp', padNum: 4, shortLabel: 'CP', label: 'Hand Clap', chokeGroup: 'cp' },
  { id: 'bt', padNum: 5, shortLabel: 'BT', label: 'Bass Tom' },
  { id: 'lt', padNum: 6, shortLabel: 'LT', label: 'Low Tom' },
  { id: 'mt', padNum: 7, shortLabel: 'MT', label: 'Mid Tom', chokeGroup: 'tom' },
  { id: 'ht', padNum: 8, shortLabel: 'HT', label: 'Hi Tom', chokeGroup: 'tom' },
  { id: 'ch', padNum: 9, shortLabel: 'CH', label: 'Closed Hat', chokeGroup: 'hat' },
  { id: 'oh', padNum: 10, shortLabel: 'OH', label: 'Open Hat', chokeGroup: 'hat' },
  { id: 'cy', padNum: 11, shortLabel: 'CY', label: 'Cymbal' },
  { id: 'cb', padNum: 12, shortLabel: 'CB', label: 'Cowbell' },
];

// Hardware 4x3 pad grid row order (top row 9-12, middle 5-8, bottom 1-4)
export const RYTM_PAD_ROWS: RytmVoiceId[][] = [
  ['ch', 'oh', 'cy', 'cb'],
  ['bt', 'lt', 'mt', 'ht'],
  ['bd', 'sd', 'rs', 'cp'],
];

export type RytmVoiceParams = Record<string, number>;

export interface RytmVoiceState {
  params: RytmVoiceParams;
  muted: boolean;
}

export interface RytmPattern {
  id: string;
  label: string;
  steps: Record<RytmVoiceId, boolean[]>;
}

export interface RytmKitPreset {
  id: string;
  kitName: string;
  bpm: number;
  steps: Partial<Record<RytmVoiceId, number[]>>;
}

export interface AnalogRytmState {
  kitName: string;
  selectedVoice: RytmVoiceId;
  activePage: RytmPageId;
  padMode: RytmPadMode;
  activePatternIndex: number; // 0..3
  qperAmount: number; // 0..100 (Quick Perf macro!)
  fillActive: boolean;
  retrigOn: boolean;
  accentOn: boolean;
  recordArmed: boolean;
  mainVolume: number; // 0..100
  voices: Record<RytmVoiceId, RytmVoiceState>;
  patterns: RytmPattern[];
}

export const ANALOG_RYTM_STORAGE_KEY = 'sequentia_analog_rytm_v1';

export const RYTM_PRESETS: RytmKitPreset[] = [
  {
    id: 'cinder',
    kitName: 'K109:CINDER',
    bpm: 132,
    steps: {
      bd: [0, 4, 8, 12],
      sd: [4, 12],
      rs: [2, 10, 14],
      cp: [4, 12],
      bt: [6, 15],
      mt: [11],
      ch: [0, 2, 4, 6, 8, 10, 12, 14],
      oh: [2, 6, 10, 14],
      cy: [0],
      cb: [7, 15],
    },
  },
  {
    id: 'berlin-rytm',
    kitName: 'K204:BERLIN',
    bpm: 138,
    steps: {
      bd: [0, 4, 8, 12, 14],
      sd: [4, 12],
      cp: [4, 12, 15],
      bt: [3, 11],
      ht: [6, 13],
      ch: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      oh: [2, 10],
      cb: [1, 9],
    },
  },
  {
    id: 'electro-volt',
    kitName: 'K308:VOLT',
    bpm: 126,
    steps: {
      bd: [0, 6, 10],
      sd: [4, 12],
      rs: [3, 14],
      cp: [4, 12],
      lt: [11],
      mt: [13],
      ht: [15],
      ch: [0, 2, 4, 6, 8, 10, 12, 14],
      oh: [6, 14],
      cb: [2, 5, 9, 12],
    },
  },
  {
    id: 'broken-iron',
    kitName: 'K412:IRON',
    bpm: 118,
    steps: {
      bd: [0, 3, 8, 11],
      sd: [4, 12, 15],
      rs: [7, 14],
      bt: [2, 10],
      lt: [6],
      ch: [0, 2, 4, 5, 8, 10, 12, 13],
      oh: [7, 15],
      cy: [0, 8],
    },
  },
];

function createDefaultVoiceParams(voiceId: RytmVoiceId): RytmVoiceParams {
  const params: RytmVoiceParams = {};
  for (const page of RYTM_PAGES) {
    for (const def of RYTM_PAGE_ENCODERS[page]) {
      params[def.key] = def.defaultVal;
    }
  }
  switch (voiceId) {
    case 'bd':
      params.tun = -4;
      params.dec = 68;
      params.lev = 94;
      params.ovr = 28;
      params.cut = 82;
      break;
    case 'sd':
      params.tun = 2;
      params.dec = 46;
      params.lev = 84;
      params.ovr = 22;
      params.rev = 26;
      break;
    case 'rs':
      params.lev = 72;
      params.dec = 24;
      params.del = 32;
      break;
    case 'cp':
      params.lev = 78;
      params.dec = 52;
      params.rev = 34;
      break;
    case 'bt':
      params.tun = -8;
      params.dec = 62;
      params.lev = 78;
      break;
    case 'lt':
      params.tun = -3;
      params.dec = 54;
      params.lev = 76;
      break;
    case 'mt':
      params.tun = 2;
      params.dec = 48;
      params.lev = 74;
      break;
    case 'ht':
      params.tun = 7;
      params.dec = 42;
      params.lev = 72;
      break;
    case 'ch':
      params.dec = 22;
      params.lev = 68;
      params.cut = 94;
      break;
    case 'oh':
      params.dec = 58;
      params.lev = 70;
      params.cut = 92;
      params.rev = 22;
      break;
    case 'cy':
      params.dec = 86;
      params.lev = 62;
      params.rev = 38;
      break;
    case 'cb':
      params.dec = 38;
      params.lev = 64;
      params.del = 28;
      break;
  }
  return params;
}

function buildStepsFromPreset(preset: RytmKitPreset): Record<RytmVoiceId, boolean[]> {
  const steps = {} as Record<RytmVoiceId, boolean[]>;
  for (const meta of RYTM_VOICE_META) {
    const arr = Array(16).fill(false);
    for (const idx of preset.steps[meta.id] ?? []) {
      if (idx >= 0 && idx < 16) arr[idx] = true;
    }
    steps[meta.id] = arr;
  }
  return steps;
}

export function createInitialAnalogRytmState(): AnalogRytmState {
  const voices = {} as Record<RytmVoiceId, RytmVoiceState>;
  for (const meta of RYTM_VOICE_META) {
    voices[meta.id] = {
      params: createDefaultVoiceParams(meta.id),
      muted: false,
    };
  }
  return {
    kitName: RYTM_PRESETS[0].kitName,
    selectedVoice: 'bd',
    activePage: 'SRC',
    padMode: 'PLAY',
    activePatternIndex: 0,
    qperAmount: 22,
    fillActive: false,
    retrigOn: false,
    accentOn: false,
    recordArmed: false,
    mainVolume: 86,
    voices,
    patterns: RYTM_PRESETS.map((p, i) => ({
      id: `pat-${i + 1}`,
      label: ['A', 'B', 'C', 'D'][i] ?? `P${i + 1}`,
      steps: buildStepsFromPreset(p),
    })),
  };
}

export function getRytmEncoderDef(key: string): RytmEncoderDef | undefined {
  for (const page of RYTM_PAGES) {
    const found = RYTM_PAGE_ENCODERS[page].find((d) => d.key === key);
    if (found) return found;
  }
  return undefined;
}

export function toggleRytmStep(
  state: AnalogRytmState,
  voiceId: RytmVoiceId,
  stepIndex: number,
): AnalogRytmState {
  if (stepIndex < 0 || stepIndex >= 16) return state;
  const pat = state.patterns[state.activePatternIndex];
  if (!pat) return state;
  const row = [...(pat.steps[voiceId] ?? Array(16).fill(false))];
  row[stepIndex] = !row[stepIndex];
  return {
    ...state,
    patterns: state.patterns.map((p, idx) =>
      idx === state.activePatternIndex ? { ...p, steps: { ...p.steps, [voiceId]: row } } : p,
    ),
  };
}

export function toggleRytmMute(state: AnalogRytmState, voiceId: RytmVoiceId): AnalogRytmState {
  const cur = state.voices[voiceId];
  if (!cur) return state;
  return {
    ...state,
    voices: { ...state.voices, [voiceId]: { ...cur, muted: !cur.muted } },
  };
}

export function updateRytmEncoder(
  state: AnalogRytmState,
  voiceId: RytmVoiceId,
  key: string,
  value: number,
): AnalogRytmState {
  const def = getRytmEncoderDef(key);
  const voice = state.voices[voiceId];
  if (!def || !voice) return state;
  const clamped = Math.max(def.min, Math.min(def.max, Math.round(value)));
  return {
    ...state,
    voices: {
      ...state.voices,
      [voiceId]: { ...voice, params: { ...voice.params, [key]: clamped } },
    },
  };
}

export function computeRytmPerfParams(base: RytmVoiceParams, qperAmount: number, accentOn: boolean) {
  const q = Math.max(0, Math.min(1, qperAmount / 100));
  return {
    driveBoost: Math.min(100, (base.ovr ?? 16) + q * 62),
    cutoffScale: Math.max(0.35, 1 - q * 0.35 + (accentOn ? 0.14 : 0)),
    decayScale: 0.9 + q * 0.55,
    pitchShift: (base.tun ?? 0) + (q > 0.6 ? (q - 0.6) * 4 : 0),
    accentGain: accentOn ? 1.24 : 1.0,
  };
}

export function loadRytmPreset(state: AnalogRytmState, presetId: string): AnalogRytmState {
  const preset = RYTM_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  return {
    ...state,
    kitName: preset.kitName,
    patterns: state.patterns.map((p, idx) =>
      idx === state.activePatternIndex ? { ...p, steps: buildStepsFromPreset(preset) } : p,
    ),
  };
}

export function clearRytmVoice(state: AnalogRytmState, voiceId: RytmVoiceId): AnalogRytmState {
  return {
    ...state,
    patterns: state.patterns.map((p, idx) =>
      idx === state.activePatternIndex
        ? { ...p, steps: { ...p.steps, [voiceId]: Array(16).fill(false) } }
        : p,
    ),
  };
}

export function parseStoredAnalogRytmState(raw: string | null): AnalogRytmState {
  if (!raw) return createInitialAnalogRytmState();
  try {
    const parsed = JSON.parse(raw) as Partial<AnalogRytmState>;
    const fallback = createInitialAnalogRytmState();
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.patterns) || !parsed.voices) {
      return fallback;
    }
    const mergedVoices = { ...fallback.voices };
    for (const meta of RYTM_VOICE_META) {
      const candidate = parsed.voices[meta.id];
      if (candidate && typeof candidate === 'object' && candidate.params) {
        mergedVoices[meta.id] = {
          muted: Boolean(candidate.muted),
          params: { ...fallback.voices[meta.id].params, ...candidate.params },
        };
      }
    }
    const validVoice = RYTM_VOICE_META.some((m) => m.id === parsed.selectedVoice)
      ? (parsed.selectedVoice as RytmVoiceId)
      : fallback.selectedVoice;
    const validPage = RYTM_PAGES.includes(parsed.activePage as RytmPageId)
      ? (parsed.activePage as RytmPageId)
      : fallback.activePage;
    const validPadMode: RytmPadMode =
      parsed.padMode === 'PLAY' || parsed.padMode === 'MUTE' || parsed.padMode === 'PERF'
        ? parsed.padMode
        : fallback.padMode;

    return {
      ...fallback,
      kitName: typeof parsed.kitName === 'string' ? parsed.kitName : fallback.kitName,
      selectedVoice: validVoice,
      activePage: validPage,
      padMode: validPadMode,
      activePatternIndex:
        typeof parsed.activePatternIndex === 'number' &&
        parsed.activePatternIndex >= 0 &&
        parsed.activePatternIndex < 4
          ? parsed.activePatternIndex
          : fallback.activePatternIndex,
      qperAmount:
        typeof parsed.qperAmount === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.qperAmount)))
          : fallback.qperAmount,
      fillActive: Boolean(parsed.fillActive),
      retrigOn: Boolean(parsed.retrigOn),
      accentOn: Boolean(parsed.accentOn),
      recordArmed: Boolean(parsed.recordArmed),
      mainVolume:
        typeof parsed.mainVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.mainVolume)))
          : fallback.mainVolume,
      voices: mergedVoices,
      patterns: parsed.patterns.length === 4 ? parsed.patterns : fallback.patterns,
    };
  } catch {
    return createInitialAnalogRytmState();
  }
}
