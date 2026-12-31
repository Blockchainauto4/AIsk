export type MpcBankId = 'A' | 'B' | 'C' | 'D';

export interface MpcPadMeta {
  padIndex: number; // 0..15 (0 = Pad 1 bottom-left, 15 = Pad 16 top-right)
  padNumber: number; // 1..16
  label: string;
  voiceType:
    | 'kick'
    | 'snare'
    | 'altSnare'
    | 'sideStick'
    | 'closedHh'
    | 'openHh'
    | 'pedalHh'
    | 'clap'
    | 'tomLow'
    | 'tomMid'
    | 'tomHigh'
    | 'tomFloor'
    | 'crash1'
    | 'crash2'
    | 'ride1'
    | 'ride2';
}

/** Authentic MPC3000 Pad 1..16 bottom-up mapping matching the photo */
export const MPC_PAD_META: MpcPadMeta[] = [
  { padIndex: 0, padNumber: 1, label: 'SIDE STICK', voiceType: 'sideStick' },
  { padIndex: 1, padNumber: 2, label: 'BASS', voiceType: 'kick' },
  { padIndex: 2, padNumber: 3, label: 'HIHAT CLSD', voiceType: 'closedHh' },
  { padIndex: 3, padNumber: 4, label: 'CLAP', voiceType: 'clap' },
  { padIndex: 4, padNumber: 5, label: 'ALT SNARE', voiceType: 'altSnare' },
  { padIndex: 5, padNumber: 6, label: 'SNARE', voiceType: 'snare' },
  { padIndex: 6, padNumber: 7, label: 'HIHAT OPEN', voiceType: 'openHh' },
  { padIndex: 7, padNumber: 8, label: 'HIHAT PDL', voiceType: 'pedalHh' },
  { padIndex: 8, padNumber: 9, label: 'HIGH TOM', voiceType: 'tomHigh' },
  { padIndex: 9, padNumber: 10, label: 'MID TOM', voiceType: 'tomMid' },
  { padIndex: 10, padNumber: 11, label: 'LOW TOM', voiceType: 'tomLow' },
  { padIndex: 11, padNumber: 12, label: 'FLOOR TOM', voiceType: 'tomFloor' },
  { padIndex: 12, padNumber: 13, label: 'CRASH 1', voiceType: 'crash1' },
  { padIndex: 13, padNumber: 14, label: 'CRASH 2', voiceType: 'crash2' },
  { padIndex: 14, padNumber: 15, label: 'RIDE 1', voiceType: 'ride1' },
  { padIndex: 15, padNumber: 16, label: 'RIDE 2', voiceType: 'ride2' },
];

/** Display order for CSS 4x4 grid (top row = pads 13..16, bottom row = pads 1..4) */
export const MPC_PAD_DISPLAY_ORDER: number[] = [
  12, 13, 14, 15,
  8, 9, 10, 11,
  4, 5, 6, 7,
  0, 1, 2, 3,
];

export interface MpcPadParams {
  tune: number; // -12..+12 semitones
  decay: number; // 0..100
  level: number; // 0..100
  filter: number; // 0..100
}

export interface MpcPreset {
  id: string;
  name: string;
  bpm: number;
  swing: number; // 50..75 (classic MPC swing!)
  steps: Partial<Record<number, number[]>>;
}

export const MPC_PRESETS: MpcPreset[] = [
  {
    id: 'boom-bap',
    name: 'BOOM BAP 94',
    bpm: 92,
    swing: 62,
    steps: {
      1: [0, 7, 10], // BASS kick
      5: [4, 12], // SNARE
      2: [0, 2, 4, 6, 8, 10, 12, 14], // HIHAT CLSD
      6: [14], // HIHAT OPEN
      0: [3, 11], // SIDE STICK
      4: [15], // ALT SNARE ghost
      12: [0], // CRASH 1
    },
  },
  {
    id: 'dilla-pocket',
    name: 'SOUL POCKET',
    bpm: 88,
    swing: 68,
    steps: {
      1: [0, 3, 9, 13],
      5: [4, 12],
      3: [12],
      2: [0, 2, 4, 6, 8, 10, 12, 14],
      7: [6],
      0: [1, 7],
      14: [0, 4, 8, 12],
    },
  },
  {
    id: 'west-coast',
    name: 'WEST COAST',
    bpm: 98,
    swing: 58,
    steps: {
      1: [0, 6, 8, 14],
      5: [4, 12],
      3: [4, 12],
      2: [0, 1, 2, 4, 6, 8, 10, 12, 13, 14],
      6: [10],
      9: [15],
      10: [14],
    },
  },
  {
    id: 'ny-garage',
    name: 'NY GARAGE',
    bpm: 122,
    swing: 60,
    steps: {
      1: [0, 4, 8, 12],
      3: [4, 12],
      2: [0, 3, 5, 8, 11, 13],
      6: [2, 6, 10, 14],
      7: [4, 12],
      15: [2, 10],
    },
  },
];

export interface Mpc3000State {
  presetName: string;
  activeBank: MpcBankId;
  selectedPad: number; // 0..15
  fullLevel: boolean;
  sixteenLevels: boolean;
  overdub: boolean;
  recordArmed: boolean;
  eraseMode: boolean;
  swing: number; // 50..75
  noteVariation: number; // -10..+10 vertical slider
  masterVolume: number; // 0..100
  recordGain: number; // 0..100 (warmth / saturation drive)
  contrast: number; // 0..100
  screenTitle: string;
  pads: MpcPadParams[];
  steps: Record<MpcBankId, boolean[][]>; // 16 pads x 16 steps per bank
}

export const MPC_STORAGE_KEY = 'sequentia_mpc3000_v1';

function emptyBankSteps(): boolean[][] {
  return Array.from({ length: 16 }, () => Array.from({ length: 16 }, () => false));
}

function buildStepsFromPreset(preset: MpcPreset): boolean[][] {
  const mat = emptyBankSteps();
  for (const [padStr, indices] of Object.entries(preset.steps)) {
    const pIdx = Number(padStr);
    if (pIdx >= 0 && pIdx < 16 && Array.isArray(indices)) {
      for (const s of indices) {
        if (s >= 0 && s < 16) mat[pIdx][s] = true;
      }
    }
  }
  return mat;
}

export function createDefaultMpcPads(): MpcPadParams[] {
  return MPC_PAD_META.map((meta) => {
    if (meta.voiceType === 'kick') return { tune: 0, decay: 68, level: 96, filter: 82 };
    if (meta.voiceType === 'snare') return { tune: 0, decay: 58, level: 90, filter: 88 };
    if (meta.voiceType === 'closedHh') return { tune: 0, decay: 36, level: 74, filter: 92 };
    if (meta.voiceType === 'openHh') return { tune: 0, decay: 66, level: 68, filter: 90 };
    if (meta.voiceType === 'clap') return { tune: 0, decay: 60, level: 82, filter: 86 };
    return { tune: 0, decay: 58, level: 78, filter: 85 };
  });
}

export function createInitialMpcState(): Mpc3000State {
  return {
    presetName: MPC_PRESETS[0].name,
    activeBank: 'A',
    selectedPad: 1, // BASS kick selected by default
    fullLevel: false,
    sixteenLevels: false,
    overdub: false,
    recordArmed: false,
    eraseMode: false,
    swing: MPC_PRESETS[0].swing,
    noteVariation: 0,
    masterVolume: 86,
    recordGain: 58,
    contrast: 64,
    screenTitle: 'MAIN SCREEN',
    pads: createDefaultMpcPads(),
    steps: {
      A: buildStepsFromPreset(MPC_PRESETS[0]),
      B: buildStepsFromPreset(MPC_PRESETS[1]),
      C: buildStepsFromPreset(MPC_PRESETS[2]),
      D: buildStepsFromPreset(MPC_PRESETS[3]),
    },
  };
}

export function toggleMpcStep(
  state: Mpc3000State,
  padIndex: number,
  stepIndex: number,
): Mpc3000State {
  if (padIndex < 0 || padIndex >= 16 || stepIndex < 0 || stepIndex >= 16) return state;
  const bankSteps = state.steps[state.activeBank].map((row, rIdx) => {
    if (rIdx !== padIndex) return row;
    return row.map((val, sIdx) => (sIdx === stepIndex ? (state.eraseMode ? false : !val) : val));
  });
  return {
    ...state,
    steps: { ...state.steps, [state.activeBank]: bankSteps },
  };
}

export function clearMpcPad(state: Mpc3000State, padIndex: number): Mpc3000State {
  if (padIndex < 0 || padIndex >= 16) return state;
  const bankSteps = state.steps[state.activeBank].map((row, rIdx) =>
    rIdx === padIndex ? Array.from({ length: 16 }, () => false) : row,
  );
  return {
    ...state,
    steps: { ...state.steps, [state.activeBank]: bankSteps },
  };
}

export function clearMpcBank(state: Mpc3000State): Mpc3000State {
  return {
    ...state,
    steps: { ...state.steps, [state.activeBank]: emptyBankSteps() },
  };
}

export function loadMpcPreset(state: Mpc3000State, presetId: string): Mpc3000State {
  const preset = MPC_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  return {
    ...state,
    presetName: preset.name,
    swing: preset.swing,
    steps: { ...state.steps, [state.activeBank]: buildStepsFromPreset(preset) },
  };
}

export function updateMpcPadParam(
  state: Mpc3000State,
  padIndex: number,
  key: keyof MpcPadParams,
  value: number,
): Mpc3000State {
  const clamped =
    key === 'tune'
      ? Math.max(-12, Math.min(12, Math.round(value)))
      : Math.max(0, Math.min(100, Math.round(value)));
  const pads = state.pads.map((p, idx) => (idx === padIndex ? { ...p, [key]: clamped } : p));
  return { ...state, pads };
}

/** In 16 LEVELS mode, pad 0..15 shifts pitch from -7 to +8 semitones around base tune */
export function getMpc16LevelSemitoneOffset(pressedPadIndex: number): number {
  return pressedPadIndex - 7;
}

/** Cycle legendary MPC3000 TIMING CORRECT swing percentages */
export function cycleMpcSwing(currentSwing: number): number {
  const options = [50, 54, 58, 62, 66, 70];
  const idx = options.findIndex((o) => o > currentSwing);
  return idx === -1 ? options[0] : options[idx];
}

export function parseStoredMpcState(raw: string | null): Mpc3000State {
  if (!raw) return createInitialMpcState();
  try {
    const parsed = JSON.parse(raw) as Partial<Mpc3000State>;
    if (!parsed || !parsed.steps || !parsed.steps.A || !Array.isArray(parsed.pads)) {
      return createInitialMpcState();
    }
    const base = createInitialMpcState();
    return {
      ...base,
      ...parsed,
      swing: Math.max(50, Math.min(75, Number(parsed.swing ?? base.swing))),
      noteVariation: Math.max(-10, Math.min(10, Number(parsed.noteVariation ?? 0))),
      masterVolume: Math.max(0, Math.min(100, Number(parsed.masterVolume ?? base.masterVolume))),
      recordGain: Math.max(0, Math.min(100, Number(parsed.recordGain ?? base.recordGain))),
    };
  } catch {
    return createInitialMpcState();
  }
}
