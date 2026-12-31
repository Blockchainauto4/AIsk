import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearMpcBank,
  clearMpcPad,
  createInitialMpcState,
  cycleMpcSwing,
  getMpc16LevelSemitoneOffset,
  loadMpcPreset,
  parseStoredMpcState,
  toggleMpcStep,
  updateMpcPadParam,
} from './mpc3000Logic.ts';

test('toggleMpcStep toggles immutably and honors eraseMode', () => {
  const initial = createInitialMpcState();
  const prev = initial.steps.A[1][2];
  const toggled = toggleMpcStep(initial, 1, 2);
  assert.equal(initial.steps.A[1][2], prev);
  assert.equal(toggled.steps.A[1][2], !prev);

  const erased = toggleMpcStep({ ...toggled, eraseMode: true }, 1, 2);
  assert.equal(erased.steps.A[1][2], false);
});

test('clearMpcPad and clearMpcBank clear only target scope', () => {
  const initial = createInitialMpcState();
  const padCleared = clearMpcPad(initial, 1);
  assert.equal(padCleared.steps.A[1].some(Boolean), false);
  assert.equal(padCleared.steps.A[5].some(Boolean), true);

  const bankCleared = clearMpcBank(initial);
  assert.equal(bankCleared.steps.A[5].some(Boolean), false);
  assert.equal(bankCleared.steps.B[1].some(Boolean), true);
});

test('updateMpcPadParam clamps tune and level bounds', () => {
  const initial = createInitialMpcState();
  const highTune = updateMpcPadParam(initial, 1, 'tune', 30);
  const lowTune = updateMpcPadParam(initial, 1, 'tune', -30);
  const highLvl = updateMpcPadParam(initial, 1, 'level', 180);
  assert.equal(highTune.pads[1].tune, 12);
  assert.equal(lowTune.pads[1].tune, -12);
  assert.equal(highLvl.pads[1].level, 100);
});

test('16 levels pitch spread and swing cycling behave accurately', () => {
  assert.equal(getMpc16LevelSemitoneOffset(0), -7);
  assert.equal(getMpc16LevelSemitoneOffset(7), 0);
  assert.equal(getMpc16LevelSemitoneOffset(15), 8);

  assert.equal(cycleMpcSwing(50), 54);
  assert.equal(cycleMpcSwing(62), 66);
  assert.equal(cycleMpcSwing(70), 50);
});

test('loadMpcPreset and parseStoredMpcState work safely', () => {
  const initial = createInitialMpcState();
  const loaded = loadMpcPreset(initial, 'ny-garage');
  assert.equal(loaded.presetName, 'NY GARAGE');
  assert.equal(loaded.swing, 60);
  assert.equal(loaded.steps.A[1][4], true);

  const fallback = parseStoredMpcState('not-json');
  assert.equal(fallback.presetName, 'BOOM BAP 94');
  assert.equal(fallback.activeBank, 'A');
});
