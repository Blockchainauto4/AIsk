import {
  FxSend,
  KitName,
  MAX_BPM,
  MAX_SWING,
  MIN_BPM,
  MIN_SWING,
  SeqParam,
  SequencerState,
  StepData,
  STEPS_PER_PATTERN,
  TopTab,
  TRACK_COUNT,
  TrackData,
} from '../types/sequencer';
import { buildTracksFromPreset, createEmptyTracks, createInitialState, KITS, PRESETS } from './defaults';

export const FX_ORDER: FxSend[] = ['DRY', 'REV', 'DLY', 'DRV'];
export const SEQ_PARAM_ORDER: SeqParam[] = ['VELOCITY', 'PROB', 'NOTE'];
export const TAB_ORDER: TopTab[] = ['LIVE', 'MIX', 'SET'];

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function getActiveTracks(state: SequencerState): TrackData[] {
  return state.patterns[state.activePatternIndex]?.tracks ?? state.patterns[0].tracks;
}

export function getSelectedTrack(state: SequencerState): TrackData {
  const tracks = getActiveTracks(state);
  return tracks[clamp(state.selectedTrackIndex, 0, tracks.length - 1)];
}

export function updateActiveTracks(
  state: SequencerState,
  updater: (tracks: TrackData[]) => TrackData[],
): SequencerState {
  const patterns = state.patterns.map((p, idx) =>
    idx === state.activePatternIndex ? { ...p, tracks: updater(p.tracks) } : p,
  );
  return { ...state, patterns };
}

export function toggleStep(
  state: SequencerState,
  trackIndex: number,
  stepIndex: number,
): SequencerState {
  const tIdx = clamp(trackIndex, 0, TRACK_COUNT - 1);
  const sIdx = clamp(stepIndex, 0, STEPS_PER_PATTERN - 1);
  return updateActiveTracks(state, (tracks) =>
    tracks.map((track, i) => {
      if (i !== tIdx) return track;
      const steps = track.steps.map((step, j) => {
        if (j !== sIdx) return step;
        return {
          ...step,
          active: !step.active,
          velocity: step.active ? step.velocity : Math.max(96, step.velocity || 115),
        };
      });
      return { ...track, steps };
    }),
  );
}

export function setStepState(
  state: SequencerState,
  trackIndex: number,
  stepIndex: number,
  patch: Partial<StepData>,
): SequencerState {
  const tIdx = clamp(trackIndex, 0, TRACK_COUNT - 1);
  const sIdx = clamp(stepIndex, 0, STEPS_PER_PATTERN - 1);
  return updateActiveTracks(state, (tracks) =>
    tracks.map((track, i) => {
      if (i !== tIdx) return track;
      const steps = track.steps.map((step, j) => {
        if (j !== sIdx) return step;
        return {
          active: patch.active ?? step.active,
          velocity: clamp(Math.round(patch.velocity ?? step.velocity), 1, 127),
          prob: clamp(Math.round(patch.prob ?? step.prob), 0, 100),
          note: clamp(Math.round(patch.note ?? step.note), -12, 24),
        };
      });
      return { ...track, steps };
    }),
  );
}

export function adjustStepParam(
  state: SequencerState,
  trackIndex: number,
  stepIndex: number,
  param: SeqParam,
  delta: number,
): SequencerState {
  const track = getActiveTracks(state)[clamp(trackIndex, 0, TRACK_COUNT - 1)];
  const step = track.steps[clamp(stepIndex, 0, STEPS_PER_PATTERN - 1)];
  if (param === 'VELOCITY') {
    return setStepState(state, trackIndex, stepIndex, {
      active: true,
      velocity: step.velocity + delta,
    });
  }
  if (param === 'PROB') {
    return setStepState(state, trackIndex, stepIndex, {
      prob: step.prob + delta,
    });
  }
  return setStepState(state, trackIndex, stepIndex, {
    note: step.note + delta,
  });
}

export function toggleTrackMute(state: SequencerState, trackIndex: number): SequencerState {
  const tIdx = clamp(trackIndex, 0, TRACK_COUNT - 1);
  return updateActiveTracks(state, (tracks) =>
    tracks.map((t, i) => (i === tIdx ? { ...t, muted: !t.muted } : t)),
  );
}

export function toggleTrackSolo(state: SequencerState, trackIndex: number): SequencerState {
  const tIdx = clamp(trackIndex, 0, TRACK_COUNT - 1);
  return updateActiveTracks(state, (tracks) =>
    tracks.map((t, i) => (i === tIdx ? { ...t, solo: !t.solo } : t)),
  );
}

export function adjustTrackLevel(
  state: SequencerState,
  trackIndex: number,
  delta: number,
): SequencerState {
  const tIdx = clamp(trackIndex, 0, TRACK_COUNT - 1);
  return updateActiveTracks(state, (tracks) =>
    tracks.map((t, i) => (i === tIdx ? { ...t, level: clamp(Math.round(t.level + delta), 0, 100) } : t)),
  );
}

export function cycleTrackFx(state: SequencerState, trackIndex: number): SequencerState {
  const tIdx = clamp(trackIndex, 0, TRACK_COUNT - 1);
  return updateActiveTracks(state, (tracks) =>
    tracks.map((t, i) => {
      if (i !== tIdx) return t;
      const next = FX_ORDER[(FX_ORDER.indexOf(t.fx) + 1) % FX_ORDER.length];
      return { ...t, fx: next };
    }),
  );
}

export function isTrackAudible(tracks: TrackData[], trackIndex: number): boolean {
  const track = tracks[trackIndex];
  if (!track || track.muted) return false;
  const anySolo = tracks.some((t) => t.solo);
  if (anySolo && !track.solo) return false;
  return true;
}

/** Calculates 16th-note step duration in seconds including classic MPC-style swing on odd steps (1, 3, 5...). */
export function getStepDurationSeconds(bpm: number, swingPercent: number, stepIndex: number): number {
  const safeBpm = clamp(bpm, MIN_BPM, MAX_BPM);
  const safeSwing = clamp(swingPercent, MIN_SWING, MAX_SWING);
  const baseSixteenth = 60 / safeBpm / 4;
  // Swing 50% -> 1.0 / 1.0; Swing 75% -> 1.5 / 0.5
  const ratio = (safeSwing - 50) / 50; // 0 .. 0.5
  const isEvenStep = stepIndex % 2 === 0;
  return baseSixteenth * (isEvenStep ? 1 + ratio : 1 - ratio);
}

/** Logarithmic filter cutoff mapping from 0..100 slider to Hz (140Hz .. 18000Hz). */
export function cutoffPercentToHz(percent: number): number {
  const p = clamp(percent, 0, 100) / 100;
  const minHz = 140;
  const maxHz = 18000;
  return minHz * Math.pow(maxHz / minHz, p);
}

export function cycleKit(current: KitName, dir: 1 | -1 = 1): KitName {
  const idx = KITS.indexOf(current);
  const next = (idx + dir + KITS.length) % KITS.length;
  return KITS[next];
}

export function loadPresetIntoActivePattern(
  state: SequencerState,
  presetId: string,
): SequencerState {
  const preset = PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  return {
    ...updateActiveTracks(state, () => buildTracksFromPreset(preset)),
    bpm: preset.bpm,
    swing: preset.swing,
    kit: preset.kit,
    presetName: preset.name,
  };
}

export function clearActivePattern(state: SequencerState): SequencerState {
  return {
    ...updateActiveTracks(state, () => createEmptyTracks()),
    presetName: 'EMPTY',
  };
}

export function clearTrackSteps(state: SequencerState, trackIndex: number): SequencerState {
  const tIdx = clamp(trackIndex, 0, TRACK_COUNT - 1);
  return updateActiveTracks(state, (tracks) =>
    tracks.map((t, i) =>
      i === tIdx
        ? { ...t, steps: t.steps.map((s) => ({ ...s, active: false })) }
        : t,
    ),
  );
}

export function moveMixCursor(currentIndex: number, dir: 'up' | 'down' | 'left' | 'right'): number {
  const col = currentIndex % 6;
  const row = Math.floor(currentIndex / 6);
  if (dir === 'left') return row * 6 + ((col + 5) % 6);
  if (dir === 'right') return row * 6 + ((col + 1) % 6);
  if (dir === 'up') return ((row + 1) % 2) * 6 + col;
  return ((row + 1) % 2) * 6 + col;
}

export function applyCrankDelta(state: SequencerState, deltaSteps: number): SequencerState {
  if (deltaSteps === 0) return state;
  if (state.view === 'MIX') {
    return adjustTrackLevel(state, state.selectedTrackIndex, deltaSteps * 2);
  }
  if (state.view === 'SEQ') {
    const mult =
      state.activeSeqParam === 'VELOCITY' ? 3 : state.activeSeqParam === 'PROB' ? 5 : 1;
    return adjustStepParam(
      state,
      state.selectedTrackIndex,
      state.selectedStepIndex,
      state.activeSeqParam,
      deltaSteps * mult,
    );
  }
  if (state.view === 'LIVE') {
    return {
      ...state,
      filterCutoff: clamp(Math.round(state.filterCutoff + deltaSteps * 3), 0, 100),
    };
  }
  // In SET view crank changes BPM cleanly
  return {
    ...state,
    bpm: clamp(Math.round(state.bpm + deltaSteps), MIN_BPM, MAX_BPM),
  };
}

export function midiNoteToName(midi: number): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const clamped = clamp(Math.round(midi), 0, 127);
  const note = names[clamped % 12];
  const octave = Math.floor(clamped / 12) - 1;
  return `${note}${octave}`;
}

export function serializeState(state: SequencerState): string {
  return JSON.stringify(state);
}

export function parseStoredState(raw: string | null): SequencerState {
  const fallback = createInitialState();
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<SequencerState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.patterns)) {
      return fallback;
    }
    if (parsed.patterns.length !== 4) return fallback;
    for (const p of parsed.patterns) {
      if (!p || !Array.isArray(p.tracks) || p.tracks.length !== TRACK_COUNT) {
        return fallback;
      }
      for (const t of p.tracks) {
        if (!t || !Array.isArray(t.steps) || t.steps.length !== STEPS_PER_PATTERN) {
          return fallback;
        }
      }
    }
    return {
      ...fallback,
      ...parsed,
      bpm: clamp(Number(parsed.bpm ?? fallback.bpm), MIN_BPM, MAX_BPM),
      swing: clamp(Number(parsed.swing ?? fallback.swing), MIN_SWING, MAX_SWING),
      bars: [1, 2, 4].includes(Number(parsed.bars)) ? Number(parsed.bars) : 1,
      masterVolume: clamp(Number(parsed.masterVolume ?? fallback.masterVolume), 0, 100),
      filterCutoff: clamp(Number(parsed.filterCutoff ?? fallback.filterCutoff), 0, 100),
      activePatternIndex: clamp(Number(parsed.activePatternIndex ?? 0), 0, 3),
      selectedTrackIndex: clamp(Number(parsed.selectedTrackIndex ?? 1), 0, TRACK_COUNT - 1),
      selectedStepIndex: clamp(Number(parsed.selectedStepIndex ?? 8), 0, STEPS_PER_PATTERN - 1),
      rollActive: false,
    };
  } catch {
    return fallback;
  }
}

export function shouldTriggerStep(step: StepData, randomValue = Math.random()): boolean {
  if (!step.active) return false;
  if (step.prob >= 100) return true;
  if (step.prob <= 0) return false;
  return randomValue * 100 < step.prob;
}
