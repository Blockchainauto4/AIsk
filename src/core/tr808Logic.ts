export type Tr808VoiceId =
  | 'bd'
  | 'sd'
  | 'lt'
  | 'mt'
  | 'ht'
  | 'rs'
  | 'cp'
  | 'cb'
  | 'cy'
  | 'oh'
  | 'ch';

export type Tr808RowId = 'ac' | Tr808VoiceId;

export interface Tr808VoiceParams {
  level: number; // 0..100
  tone: number; // 0..100 (for bd, sd, cy)
  decay: number; // 0..100 (for bd, cy, oh)
  snappy: number; // 0..100 (for sd)
  tuning: number; // 0..100 (for lt, mt, ht)
  alt: boolean; // conga/claves/maracas toggle on lt/mt/ht/rs/cp
}

export interface Tr808Pattern {
  id: number;
  label: string;
  steps: Record<Tr808RowId, boolean[]>; // 16 steps per row
}

export interface Tr808State {
  selectedVoice: Tr808RowId;
  activePatternIndex: number; // 0..3
  masterVolume: number; // 0..100
  accentLevel: number; // 0..100
  presetName: string;
  voices: Record<Tr808VoiceId, Tr808VoiceParams>;
  patterns: Tr808Pattern[];
}

export interface Tr808VoiceMeta {
  id: Tr808VoiceId;
  shortLabel: string;
  label: string;
  altLabel?: string;
  hasTone?: boolean;
  hasDecay?: boolean;
  hasSnappy?: boolean;
  hasTuning?: boolean;
}

export const TR808_STORAGE_KEY = 'sequentia_tr808_v1';

export const TR808_VOICE_META: Tr808VoiceMeta[] = [
  { id: 'bd', shortLabel: 'BD', label: 'Bass Drum', hasTone: true, hasDecay: true },
  { id: 'sd', shortLabel: 'SD', label: 'Snare Drum', hasTone: true, hasSnappy: true },
  { id: 'lt', shortLabel: 'LT', label: 'Low Tom', altLabel: 'LC', hasTuning: true },
  { id: 'mt', shortLabel: 'MT', label: 'Mid Tom', altLabel: 'MC', hasTuning: true },
  { id: 'ht', shortLabel: 'HT', label: 'Hi Tom', altLabel: 'HC', hasTuning: true },
  { id: 'rs', shortLabel: 'RS', label: 'Rim Shot', altLabel: 'CL' },
  { id: 'cp', shortLabel: 'CP', label: 'Hand Clap', altLabel: 'MA' },
  { id: 'cb', shortLabel: 'CB', label: 'Cowbell' },
  { id: 'cy', shortLabel: 'CY', label: 'Cymbal', hasTone: true, hasDecay: true },
  { id: 'oh', shortLabel: 'OH', label: 'Open Hat', hasDecay: true },
  { id: 'ch', shortLabel: 'CH', label: 'Closed Hat' },
];

export const TR808_ALL_ROWS: Tr808RowId[] = [
  'ac',
  'bd',
  'sd',
  'lt',
  'mt',
  'ht',
  'rs',
  'cp',
  'cb',
  'cy',
  'oh',
  'ch',
];

function clamp(v: number, min: number, max: number): number {
  if (Number.isNaN(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function emptyRow(): boolean[] {
  return Array.from({ length: 16 }, () => false);
}

function rowFromIndices(indices: number[]): boolean[] {
  const row = emptyRow();
  for (const i of indices) {
    if (i >= 0 && i < 16) row[i] = true;
  }
  return row;
}

export function createEmptyTr808Steps(): Record<Tr808RowId, boolean[]> {
  return {
    ac: emptyRow(),
    bd: emptyRow(),
    sd: emptyRow(),
    lt: emptyRow(),
    mt: emptyRow(),
    ht: emptyRow(),
    rs: emptyRow(),
    cp: emptyRow(),
    cb: emptyRow(),
    cy: emptyRow(),
    oh: emptyRow(),
    ch: emptyRow(),
  };
}

export interface Tr808PresetDef {
  id: string;
  name: string;
  bpm: number;
  steps: Partial<Record<Tr808RowId, number[]>>;
}

export const TR808_PRESETS: Tr808PresetDef[] = [
  {
    id: 'electro',
    name: 'ELECTRO',
    bpm: 126,
    steps: {
      ac: [0, 4, 8, 12],
      bd: [0, 3, 6, 10, 14],
      sd: [4, 12],
      cp: [4, 12],
      cb: [0, 2, 3, 6, 8, 10, 12, 14],
      ch: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      oh: [2, 10],
      lt: [15],
    },
  },
  {
    id: 'trap',
    name: 'TRAP 808',
    bpm: 140,
    steps: {
      ac: [0, 8],
      bd: [0, 7, 10, 13],
      sd: [8],
      cp: [8],
      ch: [0, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 14, 15],
      oh: [4, 14],
      rs: [2, 11],
      cb: [6, 14],
    },
  },
  {
    id: 'miami',
    name: 'MIAMI',
    bpm: 132,
    steps: {
      ac: [0, 6, 12],
      bd: [0, 6, 10],
      sd: [4, 12],
      cp: [4, 12, 15],
      cb: [0, 3, 6, 10, 12, 14],
      ch: [0, 2, 4, 6, 8, 10, 12, 14],
      oh: [2, 6, 10, 14],
      cy: [0],
      mt: [11],
      ht: [14],
    },
  },
  {
    id: 'boogie',
    name: 'BOOGIE',
    bpm: 116,
    steps: {
      ac: [0, 4, 8, 12],
      bd: [0, 4, 8, 12],
      sd: [4, 12],
      cp: [4, 12],
      ch: [0, 2, 4, 6, 8, 10, 12, 14],
      oh: [2, 6, 10, 14],
      lt: [14],
      mt: [13],
      ht: [15],
      rs: [1, 9],
    },
  },
];

export function buildTr808StepsFromPreset(preset: Tr808PresetDef): Record<Tr808RowId, boolean[]> {
  const out = createEmptyTr808Steps();
  for (const rowId of TR808_ALL_ROWS) {
    const indices = preset.steps[rowId];
    if (indices) {
      out[rowId] = rowFromIndices(indices);
    }
  }
  return out;
}

export function createDefaultVoices(): Record<Tr808VoiceId, Tr808VoiceParams> {
  return {
    bd: { level: 92, tone: 54, decay: 72, snappy: 50, tuning: 50, alt: false },
    sd: { level: 80, tone: 58, decay: 50, snappy: 66, tuning: 50, alt: false },
    lt: { level: 74, tone: 50, decay: 50, snappy: 50, tuning: 42, alt: false },
    mt: { level: 72, tone: 50, decay: 50, snappy: 50, tuning: 52, alt: false },
    ht: { level: 70, tone: 50, decay: 50, snappy: 50, tuning: 62, alt: false },
    rs: { level: 68, tone: 50, decay: 50, snappy: 50, tuning: 50, alt: false },
    cp: { level: 78, tone: 50, decay: 50, snappy: 50, tuning: 50, alt: false },
    cb: { level: 60, tone: 50, decay: 50, snappy: 50, tuning: 50, alt: false },
    cy: { level: 58, tone: 55, decay: 64, snappy: 50, tuning: 50, alt: false },
    oh: { level: 66, tone: 50, decay: 56, snappy: 50, tuning: 50, alt: false },
    ch: { level: 74, tone: 50, decay: 50, snappy: 50, tuning: 50, alt: false },
  };
}

export function createInitialTr808State(): Tr808State {
  return {
    selectedVoice: 'bd',
    activePatternIndex: 0,
    masterVolume: 84,
    accentLevel: 65,
    presetName: 'ELECTRO',
    voices: createDefaultVoices(),
    patterns: TR808_PRESETS.map((p, idx) => ({
      id: idx,
      label: String(idx + 1),
      steps: buildTr808StepsFromPreset(p),
    })),
  };
}

export function toggleTr808Step(
  state: Tr808State,
  row: Tr808RowId,
  stepIndex: number,
): Tr808State {
  const sIdx = clamp(stepIndex, 0, 15);
  const patterns = state.patterns.map((p, idx) => {
    if (idx !== state.activePatternIndex) return p;
    const prevRow = p.steps[row] ?? emptyRow();
    const nextRow = prevRow.map((val, i) => (i === sIdx ? !val : val));
    return {
      ...p,
      steps: {
        ...p.steps,
        [row]: nextRow,
      },
    };
  });
  return { ...state, patterns };
}

export function updateTr808VoiceParam(
  state: Tr808State,
  voiceId: Tr808VoiceId,
  param: keyof Tr808VoiceParams,
  value: number | boolean,
): Tr808State {
  const prev = state.voices[voiceId];
  if (!prev) return state;
  const next: Tr808VoiceParams = {
    ...prev,
    [param]: typeof value === 'boolean' ? value : clamp(Math.round(value), 0, 100),
  };
  return {
    ...state,
    voices: {
      ...state.voices,
      [voiceId]: next,
    },
  };
}

export function loadTr808Preset(state: Tr808State, presetId: string): Tr808State {
  const preset = TR808_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  const patterns = state.patterns.map((p, idx) =>
    idx === state.activePatternIndex
      ? { ...p, steps: buildTr808StepsFromPreset(preset) }
      : p,
  );
  return {
    ...state,
    presetName: preset.name,
    patterns,
  };
}

export function clearTr808Pattern(state: Tr808State): Tr808State {
  const patterns = state.patterns.map((p, idx) =>
    idx === state.activePatternIndex ? { ...p, steps: createEmptyTr808Steps() } : p,
  );
  return {
    ...state,
    presetName: 'EMPTY',
    patterns,
  };
}

export function getTr808ActiveSteps(state: Tr808State): Record<Tr808RowId, boolean[]> {
  return state.patterns[state.activePatternIndex]?.steps ?? state.patterns[0].steps;
}

export function getTr808StepAccentMultiplier(
  accentActive: boolean,
  accentLevel: number,
): number {
  if (!accentActive) return 1;
  return 1 + (clamp(accentLevel, 0, 100) / 100) * 0.55;
}

export function parseStoredTr808State(raw: string | null): Tr808State {
  const fallback = createInitialTr808State();
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<Tr808State>;
    if (!parsed || !Array.isArray(parsed.patterns) || parsed.patterns.length !== 4) {
      return fallback;
    }
    return {
      ...fallback,
      ...parsed,
      masterVolume: clamp(Number(parsed.masterVolume ?? fallback.masterVolume), 0, 100),
      accentLevel: clamp(Number(parsed.accentLevel ?? fallback.accentLevel), 0, 100),
      activePatternIndex: clamp(Number(parsed.activePatternIndex ?? 0), 0, 3),
      voices: {
        ...fallback.voices,
        ...(parsed.voices ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}
