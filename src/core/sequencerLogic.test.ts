import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from './defaults';
import {
  adjustStepParam,
  adjustTrackLevel,
  applyCrankDelta,
  clearActivePattern,
  cutoffPercentToHz,
  cycleTrackFx,
  getActiveTracks,
  getStepDurationSeconds,
  isTrackAudible,
  loadPresetIntoActivePattern,
  midiNoteToName,
  moveMixCursor,
  parseStoredState,
  serializeState,
  shouldTriggerStep,
  toggleStep,
  toggleTrackMute,
  toggleTrackSolo,
} from './sequencerLogic';

test('toggleStep flips step active state cleanly without mutating original', () => {
  const s0 = createInitialState();
  const initialActive = getActiveTracks(s0)[0].steps[1].active;
  assert.equal(initialActive, false);

  const s1 = toggleStep(s0, 0, 1);
  assert.equal(getActiveTracks(s1)[0].steps[1].active, true);
  assert.equal(getActiveTracks(s0)[0].steps[1].active, false);

  const s2 = toggleStep(s1, 0, 1);
  assert.equal(getActiveTracks(s2)[0].steps[1].active, false);
});

test('adjustStepParam clamps velocity, probability, and note bounds', () => {
  const s0 = createInitialState();
  const highVel = adjustStepParam(s0, 0, 0, 'VELOCITY', 500);
  assert.equal(getActiveTracks(highVel)[0].steps[0].velocity, 127);

  const lowVel = adjustStepParam(s0, 0, 0, 'VELOCITY', -500);
  assert.equal(getActiveTracks(lowVel)[0].steps[0].velocity, 1);

  const lowProb = adjustStepParam(s0, 0, 0, 'PROB', -200);
  assert.equal(getActiveTracks(lowProb)[0].steps[0].prob, 0);

  const highNote = adjustStepParam(s0, 1, 2, 'NOTE', 100);
  assert.equal(getActiveTracks(highNote)[1].steps[2].note, 24);
});

test('mute and solo audibility logic works as expected', () => {
  let state = createInitialState();
  assert.equal(isTrackAudible(getActiveTracks(state), 0), true);
  assert.equal(isTrackAudible(getActiveTracks(state), 1), true);

  state = toggleTrackMute(state, 1);
  assert.equal(isTrackAudible(getActiveTracks(state), 1), false);

  state = toggleTrackSolo(state, 0);
  assert.equal(isTrackAudible(getActiveTracks(state), 0), true);
  assert.equal(isTrackAudible(getActiveTracks(state), 2), false);
});

test('swing timing preserves bar duration while delaying even steps', () => {
  const straight0 = getStepDurationSeconds(120, 50, 0);
  const straight1 = getStepDurationSeconds(120, 50, 1);
  assert.equal(straight0, 0.125);
  assert.equal(straight1, 0.125);

  const swung0 = getStepDurationSeconds(120, 66, 0);
  const swung1 = getStepDurationSeconds(120, 66, 1);
  assert.ok(swung0 > straight0);
  assert.ok(swung1 < straight1);
  assert.ok(Math.abs(swung0 + swung1 - (straight0 + straight1)) < 1e-9);
});

test('applyCrankDelta routes to level, velocity, filter cutoff, or BPM depending on view', () => {
  const base = createInitialState();

  const mixState = { ...base, view: 'MIX' as const, selectedTrackIndex: 0 };
  const afterMix = applyCrankDelta(mixState, -5);
  assert.equal(getActiveTracks(afterMix)[0].level, getActiveTracks(base)[0].level - 10);

  const seqState = { ...base, view: 'SEQ' as const, selectedTrackIndex: 0, selectedStepIndex: 8, activeSeqParam: 'VELOCITY' as const };
  const afterSeq = applyCrankDelta(seqState, 2);
  assert.equal(getActiveTracks(afterSeq)[0].steps[8].velocity, 121);

  const liveState = { ...base, view: 'LIVE' as const, filterCutoff: 50 };
  const afterLive = applyCrankDelta(liveState, 4);
  assert.equal(afterLive.filterCutoff, 62);

  const setState = { ...base, view: 'SET' as const, bpm: 138 };
  const afterSet = applyCrankDelta(setState, 3);
  assert.equal(afterSet.bpm, 141);
});

test('moveMixCursor navigates the 6x2 grid with wrap-around', () => {
  assert.equal(moveMixCursor(0, 'left'), 5);
  assert.equal(moveMixCursor(5, 'right'), 0);
  assert.equal(moveMixCursor(1, 'down'), 7);
  assert.equal(moveMixCursor(7, 'up'), 1);
});

test('cycleTrackFx rotates DRY -> REV -> DLY -> DRV -> DRY', () => {
  let state = createInitialState();
  state = { ...state, patterns: state.patterns.map((p, i) => (i === 0 ? { ...p, tracks: p.tracks.map((t, j) => (j === 1 ? { ...t, fx: 'DRY' } : t)) } : p)) };
  state = cycleTrackFx(state, 1);
  assert.equal(getActiveTracks(state)[1].fx, 'REV');
  state = cycleTrackFx(state, 1);
  assert.equal(getActiveTracks(state)[1].fx, 'DLY');
  state = cycleTrackFx(state, 1);
  assert.equal(getActiveTracks(state)[1].fx, 'DRV');
  state = cycleTrackFx(state, 1);
  assert.equal(getActiveTracks(state)[1].fx, 'DRY');
});

test('shouldTriggerStep respects active flag and probability thresholds', () => {
  assert.equal(shouldTriggerStep({ active: false, velocity: 100, prob: 100, note: 0 }, 0), false);
  assert.equal(shouldTriggerStep({ active: true, velocity: 100, prob: 0, note: 0 }, 0), false);
  assert.equal(shouldTriggerStep({ active: true, velocity: 100, prob: 100, note: 0 }, 0.99), true);
  assert.equal(shouldTriggerStep({ active: true, velocity: 100, prob: 50, note: 0 }, 0.49), true);
  assert.equal(shouldTriggerStep({ active: true, velocity: 100, prob: 50, note: 0 }, 0.51), false);
});

test('storage serialization round-trips and handles malformed data safely', () => {
  const s0 = adjustTrackLevel(createInitialState(), 0, -20);
  const raw = serializeState(s0);
  const restored = parseStoredState(raw);
  assert.equal(getActiveTracks(restored)[0].level, getActiveTracks(s0)[0].level);
  assert.equal(restored.bpm, 138);

  const fallback = parseStoredState('{bad json');
  assert.equal(fallback.bpm, 138);
  assert.equal(fallback.patterns.length, 4);
});

test('presets, clear, cutoff Hz, and midi note formatting work', () => {
  const s0 = createInitialState();
  const acid = loadPresetIntoActivePattern(s0, 'acid-132');
  assert.equal(acid.bpm, 132);
  assert.equal(acid.kit, 'ACID');

  const cleared = clearActivePattern(acid);
  assert.equal(getActiveTracks(cleared)[0].steps.some((st) => st.active), false);

  assert.ok(cutoffPercentToHz(0) < 200);
  assert.ok(cutoffPercentToHz(100) > 17000);
  assert.equal(midiNoteToName(36), 'C2');
  assert.equal(midiNoteToName(69), 'A4');
});
