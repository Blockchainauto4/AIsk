import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearTr808Pattern,
  createInitialTr808State,
  getTr808ActiveSteps,
  getTr808StepAccentMultiplier,
  loadTr808Preset,
  parseStoredTr808State,
  toggleTr808Step,
  updateTr808VoiceParam,
} from './tr808Logic';

test('toggleTr808Step toggles step immutably on selected row', () => {
  const s0 = createInitialTr808State();
  const before = getTr808ActiveSteps(s0).bd[1];
  assert.equal(before, false);

  const s1 = toggleTr808Step(s0, 'bd', 1);
  assert.equal(getTr808ActiveSteps(s1).bd[1], true);
  assert.equal(getTr808ActiveSteps(s0).bd[1], false);
});

test('updateTr808VoiceParam clamps numeric knobs and toggles alt mode', () => {
  const s0 = createInitialTr808State();
  const s1 = updateTr808VoiceParam(s0, 'bd', 'decay', 180);
  assert.equal(s1.voices.bd.decay, 100);

  const s2 = updateTr808VoiceParam(s1, 'bd', 'tone', -15);
  assert.equal(s2.voices.bd.tone, 0);

  const s3 = updateTr808VoiceParam(s2, 'rs', 'alt', true);
  assert.equal(s3.voices.rs.alt, true);
});

test('loadTr808Preset and clearTr808Pattern update active pattern', () => {
  const s0 = createInitialTr808State();
  const trap = loadTr808Preset(s0, 'trap');
  assert.equal(trap.presetName, 'TRAP 808');
  assert.equal(getTr808ActiveSteps(trap).sd[8], true);

  const cleared = clearTr808Pattern(trap);
  assert.equal(cleared.presetName, 'EMPTY');
  assert.equal(getTr808ActiveSteps(cleared).bd.some(Boolean), false);
});

test('accent multiplier scales properly', () => {
  assert.equal(getTr808StepAccentMultiplier(false, 100), 1);
  assert.ok(getTr808StepAccentMultiplier(true, 100) > 1.5);
  assert.equal(getTr808StepAccentMultiplier(true, 0), 1);
});

test('parseStoredTr808State handles malformed JSON safely', () => {
  const fallback = parseStoredTr808State('{broken');
  assert.equal(fallback.presetName, 'ELECTRO');
  assert.equal(fallback.patterns.length, 4);
});
