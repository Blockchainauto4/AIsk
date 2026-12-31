export type Tr909VoiceId =
  | 'bd'
  | 'sd'
  | 'lt'
  | 'mt'
  | 'ht'
  | 'rs'
  | 'cp'
  | 'ch'
  | 'oh'
  | 'cr'
  | 'rd';

export type Tr909RowId = 'ac' | Tr909VoiceId;

export interface Tr909VoiceMeta {
  id: Tr909VoiceId;
  shortLabel: string;
  label: string;
  group: string;
  hasTune?: boolean;
  hasAttack?: boolean;
  hasTone?: boolean;
  hasSnappy?: boolean;
  hasDecay?: boolean;
}

export const TR909_VOICE_META: Tr909VoiceMeta[] = [
  { id: 'bd', shortLabel: 'BD', label: 'Bass Drum', group: 'BASS DRUM', hasTune: true, hasAttack: true, hasDecay: true },
  { id: 'sd', shortLabel: 'SD', label: 'Snare Drum', group: 'SNARE DRUM', hasTune: true, hasTone: true, hasSnappy: true },
  { id: 'lt', shortLabel: 'LT', label: 'Low Tom', group: 'LOW TOM', hasTune: true, hasDecay: true },
  { id: 'mt', shortLabel: 'MT', label: 'Mid Tom', group: 'MID TOM', hasTune: true, hasDecay: true },
  { id: 'ht', shortLabel: 'HT', label: 'Hi Tom', group: 'HI TOM', hasTune: true, hasDecay: true },
  { id: 'rs', shortLabel: 'RS', label: 'Rim Shot', group: 'RIM SHOT' },
  { id: 'cp', shortLabel: 'CP', label: 'Hand Clap', group: 'HAND CLAP' },
  { id: 'ch', shortLabel: 'CH', label: 'Closed Hi-Hat', group: 'HI HAT', hasDecay: true },
  { id: 'oh', shortLabel: 'OH', label: 'Open Hi-Hat', group: 'HI HAT', hasDecay: true },
  { id: 'cr', shortLabel: 'CR', label: 'Crash Cymbal', group: 'CYMBAL', hasTune: true },
  { id: 'rd', shortLabel: 'RD', label: 'Ride Cymbal', group: 'CYMBAL', hasTune: true },
];

export interface Tr909VoiceParams {
  level: number; // 0..100
  tune: number; // 0..100
  attack: number; // 0..100 (BD)
  tone: number; // 0..100 (SD)
  snappy: number; // 0..100 (SD)
  decay: number; // 0..100
}

export interface Tr909Pattern {
  id: string;
  label: string;
  steps: Record<Tr909RowId, boolean[]>;
}

export interface Tr909Preset {
  id: string;
  name: string;
  bpm: number;
  shuffle: number; // 0..6 (TR-909 classic shuffle level)
  steps: Partial<Record<Tr909RowId, number[]>>;
}

export const TR909_PRESETS: Tr909Preset[] = [
  {
    id: 'detroit-909',
    name: 'DETROIT',
    bpm: 128,
    shuffle: 1,
    steps: {
      ac: [0, 4, 8, 12, 14],
      bd: [0, 4, 8, 12],
      sd: [4, 12],
      cp: [4, 12],
      ch: [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15],
      oh: [2, 6, 10, 14],
      rd: [0, 2, 4, 6, 8, 10, 12, 14],
      rs: [11],
      cr: [0],
    },
  },
  {
    id: 'chicago-house',
    name: 'CHICAGO',
    bpm: 124,
    shuffle: 3,
    steps: {
      ac: [0, 4, 8, 12],
      bd: [0, 4, 8, 12, 14],
      sd: [4, 12],
      cp: [4, 12],
      ch: [0, 4, 8, 12],
      oh: [2, 6, 10, 14],
      lt: [11],
      mt: [13],
      ht: [15],
    },
  },
  {
    id: 'acid-909',
    name: 'ACID 909',
    bpm: 136,
    shuffle: 0,
    steps: {
      ac: [0, 2, 4, 8, 10, 12, 14],
      bd: [0, 4, 8, 12, 15],
      sd: [4, 12],
      cp: [12, 14],
      ch: [1, 3, 5, 7, 9, 11, 13, 15],
      oh: [2, 6, 10, 14],
      rs: [3, 6, 9],
      rd: [2, 6, 10, 14],
    },
  },
  {
    id: 'hardtech',
    name: 'HARDTECH',
    bpm: 142,
    shuffle: 0,
    steps: {
      ac: [0, 4, 8, 12, 15],
      bd: [0, 4, 8, 12],
      sd: [4, 12, 15],
      cp: [4, 12],
      ch: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      oh: [2, 6, 10, 14],
      rd: [2, 6, 10, 14],
      cr: [0],
    },
  },
];

export interface Tr909State {
  presetName: string;
  selectedVoice: Tr909RowId;
  instrumentSelectMode: boolean;
  activePatternIndex: number;
  totalAccent: number; // 0..100
  masterVolume: number; // 0..100
  shuffle: number; // 0..6
  flamOn: boolean;
  voices: Record<Tr909VoiceId, Tr909VoiceParams>;
  patterns: Tr909Pattern[];
}

export const TR909_STORAGE_KEY = 'sequentia_tr909_v1';

function emptyRow(): boolean[] {
  return Array.from({ length: 16 }, () => false);
}

function emptyMatrix(): Record<Tr909RowId, boolean[]> {
  const rows: Partial<Record<Tr909RowId, boolean[]>> = { ac: emptyRow() };
  for (const m of TR909_VOICE_META) {
    rows[m.id] = emptyRow();
  }
  return rows as Record<Tr909RowId, boolean[]>;
}

function buildPatternFromPreset(id: string, label: string, preset?: Tr909Preset): Tr909Pattern {
  const steps = emptyMatrix();
  if (preset) {
    for (const [k, indices] of Object.entries(preset.steps) as Array<[Tr909RowId, number[]]>) {
      const row = emptyRow();
      for (const s of indices) {
        if (s >= 0 && s < 16) row[s] = true;
      }
      steps[k] = row;
    }
  }
  return { id, label, steps };
}

export function createDefaultTr909Voices(): Record<Tr909VoiceId, Tr909VoiceParams> {
  return {
    bd: { level: 92, tune: 52, attack: 66, tone: 50, snappy: 50, decay: 62 },
    sd: { level: 82, tune: 54, attack: 50, tone: 62, snappy: 72, decay: 52 },
    lt: { level: 74, tune: 44, attack: 50, tone: 50, snappy: 50, decay: 56 },
    mt: { level: 74, tune: 54, attack: 50, tone: 50, snappy: 50, decay: 52 },
    ht: { level: 74, tune: 66, attack: 50, tone: 50, snappy: 50, decay: 48 },
    rs: { level: 70, tune: 50, attack: 50, tone: 50, snappy: 50, decay: 42 },
    cp: { level: 76, tune: 50, attack: 50, tone: 50, snappy: 50, decay: 56 },
    ch: { level: 68, tune: 50, attack: 50, tone: 50, snappy: 50, decay: 34 },
    oh: { level: 66, tune: 50, attack: 50, tone: 50, snappy: 50, decay: 58 },
    cr: { level: 56, tune: 52, attack: 50, tone: 50, snappy: 50, decay: 72 },
    rd: { level: 58, tune: 54, attack: 50, tone: 50, snappy: 50, decay: 66 },
  };
}

export function createInitialTr909State(): Tr909State {
  return {
    presetName: TR909_PRESETS[0].name,
    selectedVoice: 'bd',
    instrumentSelectMode: false,
    activePatternIndex: 0,
    totalAccent: 68,
    masterVolume: 86,
    shuffle: TR909_PRESETS[0].shuffle,
    flamOn: false,
    voices: createDefaultTr909Voices(),
    patterns: [
      buildPatternFromPreset('p1', '1', TR909_PRESETS[0]),
      buildPatternFromPreset('p2', '2', TR909_PRESETS[1]),
      buildPatternFromPreset('p3', '3', TR909_PRESETS[2]),
      buildPatternFromPreset('p4', '4', TR909_PRESETS[3]),
    ],
  };
}

export function getTr909ActiveSteps(state: Tr909State): Record<Tr909RowId, boolean[]> {
  return (state.patterns[state.activePatternIndex] ?? state.patterns[0]).steps;
}

export function toggleTr909Step(state: Tr909State, rowId: Tr909RowId, stepIndex: number): Tr909State {
  if (stepIndex < 0 || stepIndex >= 16) return state;
  const patterns = state.patterns.map((pat, pIdx) => {
    if (pIdx !== state.activePatternIndex) return pat;
    const nextRow = pat.steps[rowId].map((val, idx) => (idx === stepIndex ? !val : val));
    return { ...pat, steps: { ...pat.steps, [rowId]: nextRow } };
  });
  return { ...state, patterns };
}

export function updateTr909VoiceParam(
  state: Tr909State,
  voiceId: Tr909VoiceId,
  param: keyof Tr909VoiceParams,
  value: number,
): Tr909State {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return {
    ...state,
    voices: {
      ...state.voices,
      [voiceId]: { ...state.voices[voiceId], [param]: clamped },
    },
  };
}

export function loadTr909Preset(state: Tr909State, presetId: string): Tr909State {
  const preset = TR909_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  const cur = state.patterns[state.activePatternIndex] ?? state.patterns[0];
  const nextPat = buildPatternFromPreset(cur.id, cur.label, preset);
  const patterns = state.patterns.map((p, idx) => (idx === state.activePatternIndex ? nextPat : p));
  return {
    ...state,
    presetName: preset.name,
    shuffle: preset.shuffle,
    patterns,
  };
}

export function clearTr909Pattern(state: Tr909State): Tr909State {
  const patterns = state.patterns.map((pat, pIdx) =>
    pIdx === state.activePatternIndex ? { ...pat, steps: emptyMatrix() } : pat,
  );
  return { ...state, patterns };
}

export function getTr909AccentScale(state: Tr909State, stepIndex: number): number {
  const steps = getTr909ActiveSteps(state);
  if (!steps.ac?.[stepIndex]) return 1.0;
  return 1.0 + (state.totalAccent / 100) * 0.48;
}

export function getTr909ShuffleOffsetSec(shuffle: number, stepIndex: number): number {
  if (stepIndex % 2 === 0 || shuffle <= 0) return 0;
  return Math.min(0.036, Math.max(0, shuffle) * 0.0056);
}

export function parseStoredTr909State(raw: string | null): Tr909State {
  if (!raw) return createInitialTr909State();
  try {
    const parsed = JSON.parse(raw) as Partial<Tr909State>;
    if (!parsed || !Array.isArray(parsed.patterns) || parsed.patterns.length === 0 || !parsed.voices) {
      return createInitialTr909State();
    }
    const base = createInitialTr909State();
    return {
      ...base,
      ...parsed,
      voices: { ...base.voices, ...parsed.voices },
      shuffle: Math.max(0, Math.min(6, Number(parsed.shuffle ?? base.shuffle))),
      totalAccent: Math.max(0, Math.min(100, Number(parsed.totalAccent ?? base.totalAccent))),
      masterVolume: Math.max(0, Math.min(100, Number(parsed.masterVolume ?? base.masterVolume))),
    };
  } catch {
    return createInitialTr909State();
  }
}
