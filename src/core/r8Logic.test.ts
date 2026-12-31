import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearR8Pattern,
  clearR8VoiceSteps,
  computeR8FeelOffsets,
  createInitialR8State,
  loadR8Preset,
  parseStoredR8State,
  toggleR8Step,
  updateR8VoiceParam,
} from './r8Logic.ts';

test('toggleR8Step toggles immutably and respects eraseActive', () => {
  const initial = createInitialR8State();
  const prevVal = initial.patterns[0].steps.clap[2];
  const toggled = toggleR8Step(initial, 'clap', 2);
  assert.equal(initial.patterns[0].steps.clap[2], prevVal);
  assert.equal(toggled.patterns[0].steps.clap[2], !prevVal);

  const erased = toggleR8Step({ ...toggled, eraseActive: true }, 'clap', 2);
  assert.equal(erased.patterns[0].steps.clap[2], false);
});

test('updateR8VoiceParam clamps pitch to [-12, 12] and others to [0, 100]', () => {
  const initial = createInitialR8State();
  const pitchedHigh = updateR8VoiceParam(initial, 'kick', 'pitch', 99);
  const pitchedLow = updateR8VoiceParam(initial, 'kick', 'pitch', -40);
  const decayed = updateR8VoiceParam(initial, 'snare', 'decay', 150);
  assert.equal(pitchedHigh.voices.kick.pitch, 12);
  assert.equal(pitchedLow.voices.kick.pitch, -12);
  assert.equal(decayed.voices.snare.decay, 100);
});

test('loadR8Preset, clearR8VoiceSteps, and clearR8Pattern update active pattern cleanly', () => {
  const initial = createInitialR8State();
  const loaded = loadR8Preset(initial, 'techno-90');
  assert.equal(loaded.presetName, 'TECHNO 90');
  assert.equal(loaded.patterns[0].steps.kick[0], true);
  assert.equal(loaded.patterns[0].steps.kick[4], true);

  const voiceCleared = clearR8VoiceSteps(loaded, 'kick');
  assert.equal(voiceCleared.patterns[0].steps.kick.some(Boolean), false);
  assert.equal(voiceCleared.patterns[0].steps.snare.some(Boolean), true);

  const cleared = clearR8Pattern(loaded);
  assert.equal(cleared.patterns[0].steps.snare.some(Boolean), false);
});

test('computeR8FeelOffsets stays within safe velocity and timing bounds', () => {
  const resultHigh = computeR8FeelOffsets({ humanize: 100, nuanceDepth: 100, timingShift: 100 }, 1, 1);
  assert.ok(resultHigh.velocityScale >= 0.45 && resultHigh.velocityScale <= 1.18);
  assert.ok(resultHigh.timingOffsetSec >= 0 && resultHigh.timingOffsetSec <= 0.022);

  const resultZero = computeR8FeelOffsets({ humanize: 0, nuanceDepth: 0, timingShift: 0 }, 0, 0.5);
  assert.equal(resultZero.velocityScale, 1);
  assert.equal(resultZero.timingOffsetSec, 0);
});

test('parseStoredR8State falls back safely on malformed JSON', () => {
  const fallback = parseStoredR8State('{broken-json');
  assert.equal(fallback.presetName, 'HUMAN GROOVE');
  assert.equal(fallback.patterns.length, 4);
});
