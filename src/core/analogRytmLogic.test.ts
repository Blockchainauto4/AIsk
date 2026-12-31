import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearRytmVoice,
  computeRytmPerfParams,
  createInitialAnalogRytmState,
  loadRytmPreset,
  parseStoredAnalogRytmState,
  toggleRytmMute,
  toggleRytmStep,
  updateRytmEncoder,
} from './analogRytmLogic.ts';

test('toggleRytmStep toggles immutably on target drum voice', () => {
  const s0 = createInitialAnalogRytmState();
  const s1 = toggleRytmStep(s0, 'bd', 2);
  assert.equal(s0.patterns[0].steps.bd[2], false);
  assert.equal(s1.patterns[0].steps.bd[2], true);
  const s2 = toggleRytmStep(s1, 'bd', 2);
  assert.equal(s2.patterns[0].steps.bd[2], false);
});

test('updateRytmEncoder clamps TUN and numeric bounds', () => {
  const s0 = createInitialAnalogRytmState();
  const s1 = updateRytmEncoder(s0, 'bd', 'tun', 99);
  assert.equal(s1.voices.bd.params.tun, 24);
  const s2 = updateRytmEncoder(s1, 'bd', 'tun', -99);
  assert.equal(s2.voices.bd.params.tun, -24);
  const s3 = updateRytmEncoder(s2, 'bd', 'dec', 2);
  assert.equal(s3.voices.bd.params.dec, 5);
});

test('toggleRytmMute toggles mute state cleanly', () => {
  const s0 = createInitialAnalogRytmState();
  const s1 = toggleRytmMute(s0, 'sd');
  assert.equal(s0.voices.sd.muted, false);
  assert.equal(s1.voices.sd.muted, true);
});

test('computeRytmPerfParams boosts drive and accent accurately', () => {
  const base = createInitialAnalogRytmState().voices.bd.params;
  const dry = computeRytmPerfParams(base, 0, false);
  const hot = computeRytmPerfParams(base, 100, true);
  assert.ok(hot.driveBoost > dry.driveBoost);
  assert.ok(hot.accentGain > dry.accentGain);
  assert.ok(hot.decayScale > dry.decayScale);
});

test('loadRytmPreset and clearRytmVoice update active pattern cleanly', () => {
  const s0 = createInitialAnalogRytmState();
  const s1 = loadRytmPreset(s0, 'electro-volt');
  assert.equal(s1.kitName, 'K308:VOLT');
  const s2 = clearRytmVoice(s1, 'bd');
  assert.equal(s2.patterns[0].steps.bd.some(Boolean), false);
  assert.equal(s2.patterns[0].steps.sd.some(Boolean), true);
});

test('parseStoredAnalogRytmState handles malformed JSON safely', () => {
  const fallback = parseStoredAnalogRytmState('invalid{json');
  assert.equal(fallback.patterns.length, 4);
  assert.equal(fallback.selectedVoice, 'bd');
  const parsed = parseStoredAnalogRytmState(JSON.stringify({ ...fallback, qperAmount: 150 }));
  assert.equal(parsed.qperAmount, 100);
});
