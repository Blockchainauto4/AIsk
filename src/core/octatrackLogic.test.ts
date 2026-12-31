import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearOctatrackPattern,
  clearOctatrackTrack,
  computeOctatrackMorphedParams,
  createInitialOctatrackState,
  loadOctatrackPreset,
  parseStoredOctatrackState,
  toggleOctatrackMute,
  toggleOctatrackStep,
  updateOctatrackEncoder,
} from './octatrackLogic.ts';

test('toggleOctatrackStep toggles immutably on target track', () => {
  const s0 = createInitialOctatrackState();
  const s1 = toggleOctatrackStep(s0, 't1', 2);
  assert.equal(s0.patterns[0].steps.t1[2], false);
  assert.equal(s1.patterns[0].steps.t1[2], true);
  const s2 = toggleOctatrackStep(s1, 't1', 2);
  assert.equal(s2.patterns[0].steps.t1[2], false);
});

test('updateOctatrackEncoder clamps bounds accurately', () => {
  const s0 = createInitialOctatrackState();
  const s1 = updateOctatrackEncoder(s0, 't3', 'ptch', 99);
  assert.equal(s1.tracks.t3.params.ptch, 12);
  const s2 = updateOctatrackEncoder(s1, 't3', 'ptch', -99);
  assert.equal(s2.tracks.t3.params.ptch, -12);
  const s3 = updateOctatrackEncoder(s2, 't3', 'rtrg', 10);
  assert.equal(s3.tracks.t3.params.rtrg, 4);
  const s4 = updateOctatrackEncoder(s3, 't3', 'cut', -15);
  assert.equal(s4.tracks.t3.params.cut, 0);
});

test('toggleOctatrackMute flips mute flag cleanly', () => {
  const s0 = createInitialOctatrackState();
  const s1 = toggleOctatrackMute(s0, 't5');
  assert.equal(s0.tracks.t5.muted, false);
  assert.equal(s1.tracks.t5.muted, true);
});

test('computeOctatrackMorphedParams morphs Scene A to Scene B', () => {
  const base = createInitialOctatrackState().tracks.t3.params;
  const a = computeOctatrackMorphedParams(base, 0, 'TAPE DROP');
  const b = computeOctatrackMorphedParams(base, 100, 'TAPE DROP');
  assert.ok(b.pitchOffset < a.pitchOffset, 'TAPE DROP should pitch down toward Scene B');
  assert.ok(b.cutoff < a.cutoff, 'TAPE DROP should darken filter cutoff');
  const st = computeOctatrackMorphedParams(base, 100, 'STUTTER');
  assert.ok(st.retrigger >= 3, 'STUTTER should raise retrigger count');
});

test('loadOctatrackPreset, clearOctatrackTrack, clearOctatrackPattern work cleanly', () => {
  const s0 = createInitialOctatrackState();
  const s1 = loadOctatrackPreset(s0, 'idm-glitch');
  assert.equal(s1.presetName, 'IDM GLITCH');
  assert.equal(s1.sceneMode, 'STUTTER');
  const s2 = clearOctatrackTrack(s1, 't1');
  assert.equal(s2.patterns[0].steps.t1.some(Boolean), false);
  assert.equal(s2.patterns[0].steps.t5.some(Boolean), true);
  const s3 = clearOctatrackPattern(s2);
  assert.equal(
    Object.values(s3.patterns[0].steps).some((row) => row.some(Boolean)),
    false,
  );
});

test('parseStoredOctatrackState handles malformed JSON safely', () => {
  const fallback = parseStoredOctatrackState('{not valid json');
  assert.equal(fallback.patterns.length, 4);
  assert.equal(fallback.selectedTrack, 0);
  const valid = parseStoredOctatrackState(
    JSON.stringify({ ...fallback, crossfader: 140, sceneMode: 'STUTTER' }),
  );
  assert.equal(valid.crossfader, 100);
  assert.equal(valid.sceneMode, 'STUTTER');
});
