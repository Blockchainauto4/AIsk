import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearTr909Pattern,
  createInitialTr909State,
  getTr909AccentScale,
  getTr909ShuffleOffsetSec,
  loadTr909Preset,
  parseStoredTr909State,
  toggleTr909Step,
  updateTr909VoiceParam,
} from './tr909Logic.ts';

test('toggleTr909Step toggles immutably on target voice row', () => {
  const initial = createInitialTr909State();
  const prev = initial.patterns[0].steps.sd[2];
  const next = toggleTr909Step(initial, 'sd', 2);
  assert.equal(initial.patterns[0].steps.sd[2], prev);
  assert.equal(next.patterns[0].steps.sd[2], !prev);
});

test('updateTr909VoiceParam clamps parameters to [0, 100]', () => {
  const initial = createInitialTr909State();
  const high = updateTr909VoiceParam(initial, 'bd', 'attack', 140);
  const low = updateTr909VoiceParam(initial, 'sd', 'snappy', -20);
  assert.equal(high.voices.bd.attack, 100);
  assert.equal(low.voices.sd.snappy, 0);
});

test('loadTr909Preset and clearTr909Pattern update active pattern cleanly', () => {
  const initial = createInitialTr909State();
  const loaded = loadTr909Preset(initial, 'hardtech');
  assert.equal(loaded.presetName, 'HARDTECH');
  assert.equal(loaded.patterns[0].steps.ch.every(Boolean), true);

  const cleared = clearTr909Pattern(loaded);
  assert.equal(cleared.patterns[0].steps.bd.some(Boolean), false);
});

test('accent scale and shuffle offsets compute cleanly', () => {
  const initial = createInitialTr909State();
  assert.ok(getTr909AccentScale(initial, 0) > 1.0); // step 0 accented in DETROIT
  assert.equal(getTr909AccentScale(initial, 1), 1.0);

  assert.equal(getTr909ShuffleOffsetSec(4, 0), 0);
  assert.ok(getTr909ShuffleOffsetSec(4, 1) > 0);
  assert.ok(getTr909ShuffleOffsetSec(6, 1) <= 0.036);
});

test('parseStoredTr909State falls back safely on malformed JSON', () => {
  const fallback = parseStoredTr909State('{nope');
  assert.equal(fallback.presetName, 'DETROIT');
  assert.equal(fallback.patterns.length, 4);
});
