export type OctatrackPageId = 'SRC' | 'AMP' | 'LFO' | 'FX1' | 'FX2';

export type OctatrackSceneMode = 'DUB WASH' | 'FILTER SWEEP' | 'STUTTER' | 'TAPE DROP';

export type OctatrackTrackId = 't1' | 't2' | 't3' | 't4' | 't5' | 't6' | 't7' | 't8';

export interface OctatrackEncoderDef {
  key: string;
  label: string;
  min: number;
  max: number;
  defaultVal: number;
  unit?: string;
}

export const OCTATRACK_PAGES: OctatrackPageId[] = ['SRC', 'AMP', 'LFO', 'FX1', 'FX2'];

export const OCTATRACK_SCENE_MODES: OctatrackSceneMode[] = [
  'DUB WASH',
  'FILTER SWEEP',
  'STUTTER',
  'TAPE DROP',
];

export const OCTATRACK_PAGE_ENCODERS: Record<OctatrackPageId, OctatrackEncoderDef[]> = {
  SRC: [
    { key: 'ptch', label: 'PTCH', min: -12, max: 12, defaultVal: 0, unit: 'st' },
    { key: 'strt', label: 'STRT', min: 0, max: 100, defaultVal: 0 },
    { key: 'len', label: 'LEN', min: 10, max: 100, defaultVal: 68 },
    { key: 'rate', label: 'RATE', min: 25, max: 100, defaultVal: 100 },
    { key: 'rtrg', label: 'RTRG', min: 1, max: 4, defaultVal: 1, unit: 'x' },
    { key: 'rtim', label: 'RTIM', min: 10, max: 100, defaultVal: 45 },
  ],
  AMP: [
    { key: 'atk', label: 'ATK', min: 0, max: 100, defaultVal: 4 },
    { key: 'hold', label: 'HOLD', min: 0, max: 100, defaultVal: 26 },
    { key: 'rel', label: 'REL', min: 5, max: 100, defaultVal: 56 },
    { key: 'vol', label: 'VOL', min: 0, max: 100, defaultVal: 82 },
    { key: 'bal', label: 'BAL', min: -50, max: 50, defaultVal: 0 },
    { key: 'drv', label: 'DRV', min: 0, max: 100, defaultVal: 18 },
  ],
  LFO: [
    { key: 'spd', label: 'SPD', min: 0, max: 100, defaultVal: 32 },
    { key: 'mult', label: 'MULT', min: 1, max: 8, defaultVal: 2, unit: 'x' },
    { key: 'dep', label: 'DEP', min: 0, max: 100, defaultVal: 24 },
    { key: 'wave', label: 'WAVE', min: 0, max: 3, defaultVal: 0 },
    { key: 'dest', label: 'DEST', min: 0, max: 2, defaultVal: 1 },
    { key: 'trig', label: 'TRIG', min: 0, max: 1, defaultVal: 0 },
  ],
  FX1: [
    { key: 'cut', label: 'CUT', min: 0, max: 100, defaultVal: 78 },
    { key: 'res', label: 'RES', min: 0, max: 100, defaultVal: 28 },
    { key: 'base', label: 'BASE', min: 0, max: 100, defaultVal: 12 },
    { key: 'wdth', label: 'WDTH', min: 0, max: 100, defaultVal: 88 },
    { key: 'dist', label: 'DIST', min: 0, max: 100, defaultVal: 10 },
    { key: 'mix', label: 'MIX', min: 0, max: 100, defaultVal: 100 },
  ],
  FX2: [
    { key: 'time', label: 'TIME', min: 10, max: 100, defaultVal: 46 },
    { key: 'fdbk', label: 'FDBK', min: 0, max: 90, defaultVal: 42 },
    { key: 'rev', label: 'REV', min: 0, max: 100, defaultVal: 34 },
    { key: 'lo', label: 'LO', min: 0, max: 100, defaultVal: 14 },
    { key: 'hi', label: 'HI', min: 0, max: 100, defaultVal: 84 },
    { key: 'send', label: 'SEND', min: 0, max: 100, defaultVal: 28 },
  ],
};

export interface OctatrackTrackMeta {
  id: OctatrackTrackId;
  shortLabel: string;
  sampleName: string;
  machine: string;
}

export const OCTATRACK_TRACK_META: OctatrackTrackMeta[] = [
  { id: 't1', shortLabel: 'T1', sampleName: 'KICK', machine: 'FLEX' },
  { id: 't2', shortLabel: 'T2', sampleName: 'SUB BASS', machine: 'FLEX' },
  { id: 't3', shortLabel: 'T3', sampleName: 'DUB CHRD', machine: 'STATIC' },
  { id: 't4', shortLabel: 'T4', sampleName: 'BRK SNR', machine: 'FLEX' },
  { id: 't5', shortLabel: 'T5', sampleName: 'HAT LOOP', machine: 'FLEX' },
  { id: 't6', shortLabel: 'T6', sampleName: 'FM PERC', machine: 'THRU' },
  { id: 't7', shortLabel: 'T7', sampleName: 'TEX PAD', machine: 'STATIC' },
  { id: 't8', shortLabel: 'T8', sampleName: 'VOX CHOP', machine: 'FLEX' },
];

export type OctatrackParams = Record<string, number>;

export interface OctatrackTrackState {
  params: OctatrackParams;
  muted: boolean;
}

export interface OctatrackPattern {
  id: string;
  label: string;
  steps: Record<OctatrackTrackId, boolean[]>;
}

export interface OctatrackPreset {
  id: string;
  name: string;
  bpm: number;
  sceneMode: OctatrackSceneMode;
  steps: Record<OctatrackTrackId, number[]>;
}

export interface OctatrackState {
  presetName: string;
  selectedTrack: number; // 0..7
  activePage: OctatrackPageId;
  activePatternIndex: number; // 0..3
  crossfader: number; // 0 (Scene A) .. 100 (Scene B)
  sceneMode: OctatrackSceneMode;
  recordArmed: boolean;
  headphonesVol: number; // 0..100
  masterVolume: number; // 0..100
  tracks: Record<OctatrackTrackId, OctatrackTrackState>;
  patterns: OctatrackPattern[];
}

export const OCTATRACK_STORAGE_KEY = 'sequentia_octatrack_v1';

export const OCTATRACK_PRESETS: OctatrackPreset[] = [
  {
    id: 'dub-techno',
    name: 'DUB TECHNO',
    bpm: 124,
    sceneMode: 'DUB WASH',
    steps: {
      t1: [0, 4, 8, 12],
      t2: [2, 6, 10, 14],
      t3: [0, 7, 11],
      t4: [4, 12, 15],
      t5: [2, 6, 9, 10, 14],
      t6: [3, 5, 11, 13],
      t7: [0, 8],
      t8: [6, 14],
    },
  },
  {
    id: 'idm-glitch',
    name: 'IDM GLITCH',
    bpm: 142,
    sceneMode: 'STUTTER',
    steps: {
      t1: [0, 3, 6, 10, 13],
      t2: [0, 6, 12],
      t3: [2, 9, 14],
      t4: [4, 7, 11, 15],
      t5: [0, 1, 2, 4, 5, 8, 10, 11, 12, 14, 15],
      t6: [1, 3, 6, 8, 9, 13, 14],
      t7: [4, 12],
      t8: [2, 7, 11, 15],
    },
  },
  {
    id: 'ambient-loop',
    name: 'AMBIENT',
    bpm: 96,
    sceneMode: 'FILTER SWEEP',
    steps: {
      t1: [0, 10],
      t2: [0, 8],
      t3: [0, 6, 12],
      t4: [12],
      t5: [4, 8, 14],
      t6: [3, 7, 11, 15],
      t7: [0, 4, 8, 12],
      t8: [2, 10],
    },
  },
  {
    id: 'breakbeat',
    name: 'BREAKBEAT',
    bpm: 132,
    sceneMode: 'TAPE DROP',
    steps: {
      t1: [0, 6, 10],
      t2: [0, 3, 6, 10, 14],
      t3: [0, 12],
      t4: [4, 7, 9, 12, 15],
      t5: [0, 2, 4, 6, 8, 10, 12, 14],
      t6: [2, 5, 11, 13],
      t7: [0],
      t8: [4, 11, 14],
    },
  },
];

function createDefaultTrackParams(trackId: OctatrackTrackId): OctatrackParams {
  const params: OctatrackParams = {};
  for (const page of OCTATRACK_PAGES) {
    for (const def of OCTATRACK_PAGE_ENCODERS[page]) {
      params[def.key] = def.defaultVal;
    }
  }
  switch (trackId) {
    case 't1':
      params.vol = 90;
      params.len = 52;
      params.cut = 86;
      params.send = 8;
      break;
    case 't2':
      params.vol = 80;
      params.len = 74;
      params.cut = 54;
      params.ptch = -2;
      params.send = 14;
      break;
    case 't3':
      params.vol = 74;
      params.len = 82;
      params.cut = 64;
      params.res = 42;
      params.send = 58;
      params.rev = 64;
      break;
    case 't4':
      params.vol = 78;
      params.len = 44;
      params.cut = 92;
      params.send = 22;
      break;
    case 't5':
      params.vol = 64;
      params.len = 28;
      params.cut = 94;
      params.send = 24;
      break;
    case 't6':
      params.vol = 66;
      params.len = 36;
      params.cut = 76;
      params.res = 46;
      params.send = 38;
      break;
    case 't7':
      params.vol = 62;
      params.atk = 36;
      params.rel = 88;
      params.len = 96;
      params.cut = 58;
      params.rev = 74;
      params.send = 62;
      break;
    case 't8':
      params.vol = 70;
      params.len = 56;
      params.cut = 74;
      params.res = 34;
      params.send = 52;
      break;
  }
  return params;
}

function buildStepsFromPreset(preset: OctatrackPreset): Record<OctatrackTrackId, boolean[]> {
  const steps = {} as Record<OctatrackTrackId, boolean[]>;
  for (const meta of OCTATRACK_TRACK_META) {
    const arr = Array(16).fill(false);
    for (const idx of preset.steps[meta.id] ?? []) {
      if (idx >= 0 && idx < 16) arr[idx] = true;
    }
    steps[meta.id] = arr;
  }
  return steps;
}

export function createInitialOctatrackState(): OctatrackState {
  const tracks = {} as Record<OctatrackTrackId, OctatrackTrackState>;
  for (const meta of OCTATRACK_TRACK_META) {
    tracks[meta.id] = {
      params: createDefaultTrackParams(meta.id),
      muted: false,
    };
  }

  return {
    presetName: OCTATRACK_PRESETS[0].name,
    selectedTrack: 0,
    activePage: 'SRC',
    activePatternIndex: 0,
    crossfader: 18,
    sceneMode: OCTATRACK_PRESETS[0].sceneMode,
    recordArmed: false,
    headphonesVol: 82,
    masterVolume: 84,
    tracks,
    patterns: OCTATRACK_PRESETS.map((p, i) => ({
      id: `pat-${i + 1}`,
      label: `A0${i + 1}`,
      steps: buildStepsFromPreset(p),
    })),
  };
}

export function getOctatrackEncoderDef(key: string): OctatrackEncoderDef | undefined {
  for (const page of OCTATRACK_PAGES) {
    const found = OCTATRACK_PAGE_ENCODERS[page].find((d) => d.key === key);
    if (found) return found;
  }
  return undefined;
}

export function toggleOctatrackStep(
  state: OctatrackState,
  trackId: OctatrackTrackId,
  stepIndex: number,
): OctatrackState {
  if (stepIndex < 0 || stepIndex >= 16) return state;
  const pat = state.patterns[state.activePatternIndex];
  if (!pat) return state;
  const row = [...(pat.steps[trackId] ?? Array(16).fill(false))];
  row[stepIndex] = !row[stepIndex];
  const patterns = state.patterns.map((p, idx) =>
    idx === state.activePatternIndex ? { ...p, steps: { ...p.steps, [trackId]: row } } : p,
  );
  return { ...state, patterns };
}

export function toggleOctatrackMute(
  state: OctatrackState,
  trackId: OctatrackTrackId,
): OctatrackState {
  const cur = state.tracks[trackId];
  if (!cur) return state;
  return {
    ...state,
    tracks: {
      ...state.tracks,
      [trackId]: { ...cur, muted: !cur.muted },
    },
  };
}

export function updateOctatrackEncoder(
  state: OctatrackState,
  trackId: OctatrackTrackId,
  key: string,
  value: number,
): OctatrackState {
  const def = getOctatrackEncoderDef(key);
  const track = state.tracks[trackId];
  if (!def || !track) return state;
  const clamped = Math.max(def.min, Math.min(def.max, Math.round(value)));
  return {
    ...state,
    tracks: {
      ...state.tracks,
      [trackId]: {
        ...track,
        params: { ...track.params, [key]: clamped },
      },
    },
  };
}

export interface MorphedOctatrackParams {
  pitchOffset: number;
  cutoff: number; // 0..100
  resonance: number; // 0..100
  retrigger: number; // 1..4
  drive: number; // 0..100
  delaySend: number; // 0..100
  reverbSend: number; // 0..100
  decayScale: number; // 0.35..1.85
}

export function computeOctatrackMorphedParams(
  base: OctatrackParams,
  crossfader: number,
  sceneMode: OctatrackSceneMode,
): MorphedOctatrackParams {
  const t = Math.max(0, Math.min(1, crossfader / 100));
  const cut = base.cut ?? 75;
  const res = base.res ?? 25;
  const rtrg = base.rtrg ?? 1;
  const drv = base.drv ?? 16;
  const send = base.send ?? 28;
  const rev = base.rev ?? 32;
  const ptch = base.ptch ?? 0;

  switch (sceneMode) {
    case 'FILTER SWEEP':
      return {
        pitchOffset: ptch,
        cutoff: Math.max(8, Math.min(100, cut * (1 - 0.72 * t) + 12 * t)),
        resonance: Math.min(95, res + 55 * t),
        retrigger: Math.max(1, Math.round(rtrg)),
        drive: Math.min(100, drv + 28 * t),
        delaySend: Math.min(100, send + 22 * t),
        reverbSend: Math.min(100, rev + 34 * t),
        decayScale: 1 + 0.15 * t,
      };
    case 'STUTTER':
      return {
        pitchOffset: ptch + Math.round(t * 2),
        cutoff: Math.max(18, Math.min(100, cut + (90 - cut) * 0.4 * t)),
        resonance: Math.min(92, res + 24 * t),
        retrigger: Math.max(1, Math.min(4, Math.round(rtrg + t * 3))),
        drive: Math.min(100, drv + 36 * t),
        delaySend: Math.min(100, send + 42 * t),
        reverbSend: Math.min(100, rev + 18 * t),
        decayScale: Math.max(0.38, 1 - 0.45 * t),
      };
    case 'TAPE DROP':
      return {
        pitchOffset: ptch - t * 9,
        cutoff: Math.max(10, Math.min(100, cut * (1 - 0.62 * t))),
        resonance: Math.min(90, res + 18 * t),
        retrigger: Math.max(1, Math.round(rtrg)),
        drive: Math.min(100, drv + 45 * t),
        delaySend: Math.min(100, send + 30 * t),
        reverbSend: Math.min(100, rev + 48 * t),
        decayScale: 1 + 0.65 * t,
      };
    case 'DUB WASH':
    default:
      return {
        pitchOffset: ptch,
        cutoff: Math.max(16, Math.min(100, cut * (1 - 0.42 * t))),
        resonance: Math.min(94, res + 38 * t),
        retrigger: Math.max(1, Math.min(3, Math.round(rtrg + t * 1.4))),
        drive: Math.min(100, drv + 20 * t),
        delaySend: Math.min(100, send + 64 * t),
        reverbSend: Math.min(100, rev + 62 * t),
        decayScale: 1 + 0.55 * t,
      };
  }
}

export function loadOctatrackPreset(state: OctatrackState, presetId: string): OctatrackState {
  const preset = OCTATRACK_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  const steps = buildStepsFromPreset(preset);
  const patterns = state.patterns.map((p, idx) =>
    idx === state.activePatternIndex ? { ...p, steps } : p,
  );
  return {
    ...state,
    presetName: preset.name,
    sceneMode: preset.sceneMode,
    patterns,
  };
}

export function clearOctatrackTrack(
  state: OctatrackState,
  trackId: OctatrackTrackId,
): OctatrackState {
  const patterns = state.patterns.map((p, idx) =>
    idx === state.activePatternIndex
      ? { ...p, steps: { ...p.steps, [trackId]: Array(16).fill(false) } }
      : p,
  );
  return { ...state, patterns };
}

export function clearOctatrackPattern(state: OctatrackState): OctatrackState {
  const emptySteps = {} as Record<OctatrackTrackId, boolean[]>;
  for (const meta of OCTATRACK_TRACK_META) {
    emptySteps[meta.id] = Array(16).fill(false);
  }
  const patterns = state.patterns.map((p, idx) =>
    idx === state.activePatternIndex ? { ...p, steps: emptySteps } : p,
  );
  return { ...state, patterns };
}

export function parseStoredOctatrackState(raw: string | null): OctatrackState {
  if (!raw) return createInitialOctatrackState();
  try {
    const parsed = JSON.parse(raw) as Partial<OctatrackState>;
    const fallback = createInitialOctatrackState();
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.patterns) || !parsed.tracks) {
      return fallback;
    }
    const mergedTracks = { ...fallback.tracks };
    for (const meta of OCTATRACK_TRACK_META) {
      const candidate = parsed.tracks[meta.id];
      if (candidate && typeof candidate === 'object' && candidate.params) {
        mergedTracks[meta.id] = {
          muted: Boolean(candidate.muted),
          params: { ...fallback.tracks[meta.id].params, ...candidate.params },
        };
      }
    }
    const validPage = OCTATRACK_PAGES.includes(parsed.activePage as OctatrackPageId)
      ? (parsed.activePage as OctatrackPageId)
      : fallback.activePage;
    const validScene = OCTATRACK_SCENE_MODES.includes(parsed.sceneMode as OctatrackSceneMode)
      ? (parsed.sceneMode as OctatrackSceneMode)
      : fallback.sceneMode;

    return {
      ...fallback,
      presetName: typeof parsed.presetName === 'string' ? parsed.presetName : fallback.presetName,
      selectedTrack:
        typeof parsed.selectedTrack === 'number' && parsed.selectedTrack >= 0 && parsed.selectedTrack < 8
          ? parsed.selectedTrack
          : fallback.selectedTrack,
      activePage: validPage,
      activePatternIndex:
        typeof parsed.activePatternIndex === 'number' &&
        parsed.activePatternIndex >= 0 &&
        parsed.activePatternIndex < fallback.patterns.length
          ? parsed.activePatternIndex
          : fallback.activePatternIndex,
      crossfader:
        typeof parsed.crossfader === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.crossfader)))
          : fallback.crossfader,
      sceneMode: validScene,
      recordArmed: Boolean(parsed.recordArmed),
      headphonesVol:
        typeof parsed.headphonesVol === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.headphonesVol)))
          : fallback.headphonesVol,
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.masterVolume)))
          : fallback.masterVolume,
      tracks: mergedTracks,
      patterns: parsed.patterns.length === 4 ? parsed.patterns : fallback.patterns,
    };
  } catch {
    return createInitialOctatrackState();
  }
}
