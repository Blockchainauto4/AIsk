import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateSpectrumBars,
  computeIntegratedLufs,
  computeMomentaryLufs,
  computePeak,
  computeRms,
  formatMeterDb,
  linearToDbfs,
} from './analyzerMath';

test('computeRms handles silence and unit sine approximations', () => {
  assert.equal(computeRms([]), 0);
  assert.equal(computeRms([0, 0, 0, 0]), 0);
  assert.ok(Math.abs(computeRms([0.5, -0.5, 0.5, -0.5]) - 0.5) < 1e-6);
});

test('computePeak finds absolute maximum amplitude', () => {
  assert.equal(computePeak([0.1, -0.75, 0.4]), 0.75);
  assert.equal(computePeak([]), 0);
});

test('linearToDbfs maps unity to 0 dBFS and silence to -Infinity', () => {
  assert.equal(linearToDbfs(0), -Infinity);
  assert.ok(Math.abs(linearToDbfs(1) - 0) < 1e-6);
  assert.ok(Math.abs(linearToDbfs(0.5) - -6.0206) < 0.01);
});

test('computeMomentaryLufs and computeIntegratedLufs respect silence gating', () => {
  assert.equal(computeMomentaryLufs(0), -Infinity);
  assert.ok(computeMomentaryLufs(0.2) < -10 && computeMomentaryLufs(0.2) > -20);
  assert.equal(computeIntegratedLufs([0, 0, 0]), -Infinity);
  const integrated = computeIntegratedLufs([0, 0.25, 0.25, 0]);
  assert.ok(Math.abs(integrated - computeMomentaryLufs(0.25)) < 1e-4);
});

test('aggregateSpectrumBars preserves normalized range and output length', () => {
  const bins = new Uint8Array(128);
  bins.fill(128);
  bins[1] = 255;
  const bars = aggregateSpectrumBars(bins, 32);
  assert.equal(bars.length, 32);
  assert.ok(bars[0] > 0.5 && bars[0] <= 1);
  assert.ok(bars[16] > 0.4 && bars[16] < 0.6);
});

test('formatMeterDb formats silence and finite values consistently', () => {
  assert.equal(formatMeterDb(-Infinity, 'LUFS'), '-∞ LUFS');
  assert.equal(formatMeterDb(-16.04, 'LUFS'), '-16.0 LUFS');
  assert.equal(formatMeterDb(-4.72, 'dBFS'), '-4.7 dBFS');
});
