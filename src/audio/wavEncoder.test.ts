import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeStereoWavBuffer,
  formatDuration,
  mergeFloat32Chunks,
} from './wavEncoder';

test('mergeFloat32Chunks concatenates chunks in order', () => {
  const a = new Float32Array([0.1, 0.2]);
  const b = new Float32Array([0.3, 0.4, 0.5]);
  const merged = mergeFloat32Chunks([a, b]);
  assert.equal(merged.length, 5);
  assert.ok(Math.abs(merged[0] - 0.1) < 1e-6);
  assert.ok(Math.abs(merged[4] - 0.5) < 1e-6);
});

test('encodeStereoWavBuffer writes valid RIFF/WAVE header and clamps samples', () => {
  const left = new Float32Array([0, 1.5, -1.5, 0.5]);
  const right = new Float32Array([0, -1, 1, -0.5]);
  const buf = encodeStereoWavBuffer(left, right, 44100);
  const view = new DataView(buf);

  assert.equal(buf.byteLength, 44 + 4 * 4);
  const riff = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  const wave = String.fromCharCode(
    view.getUint8(8),
    view.getUint8(9),
    view.getUint8(10),
    view.getUint8(11),
  );
  assert.equal(riff, 'RIFF');
  assert.equal(wave, 'WAVE');
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 2); // stereo
  assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getUint16(34, true), 16); // 16-bit

  // Sample 1 left clamped +1.0 -> 32767
  assert.equal(view.getInt16(44 + 4, true), 32767);
  // Sample 2 left clamped -1.0 -> -32768
  assert.equal(view.getInt16(44 + 8, true), -32768);
});

test('formatDuration formats MM:SS cleanly', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(8.9), '00:08');
  assert.equal(formatDuration(75), '01:15');
  assert.equal(formatDuration(-5), '00:00');
});
