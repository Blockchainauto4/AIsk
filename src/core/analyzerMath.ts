export const MIN_DB = -72;

export function computeRms(samples: ArrayLike<number>): number {
  const n = samples.length;
  if (n === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const v = samples[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / n);
}

export function computePeak(samples: ArrayLike<number>): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  return peak;
}

export function linearToDbfs(amplitude: number): number {
  if (!Number.isFinite(amplitude) || amplitude <= 0.00025) return -Infinity;
  const db = 20 * Math.log10(amplitude);
  return Math.max(MIN_DB, Math.min(6, db));
}

/**
 * Lightweight K-approximation loudness estimate from instantaneous RMS.
 * Offset matches standard sine-wave calibration (~-0.69 dB) for a realistic LUFS readout.
 */
export function computeMomentaryLufs(rms: number): number {
  if (!Number.isFinite(rms) || rms <= 0.00025) return -Infinity;
  const lufs = -0.691 + 20 * Math.log10(rms);
  return Math.max(MIN_DB, Math.min(6, lufs));
}

/**
 * Computes gated integrated loudness from an array of linear RMS history frames,
 * ignoring silence below the absolute gate (-70 LUFS).
 */
export function computeIntegratedLufs(rmsHistory: ArrayLike<number>): number {
  const gatePower = Math.pow(10, (-70 + 0.691) / 10);
  let sumPower = 0;
  let count = 0;
  for (let i = 0; i < rmsHistory.length; i++) {
    const r = rmsHistory[i];
    if (!Number.isFinite(r)) continue;
    const p = r * r;
    if (p >= gatePower) {
      sumPower += p;
      count++;
    }
  }
  if (count === 0) return -Infinity;
  const meanPower = sumPower / count;
  const lufs = -0.691 + 10 * Math.log10(meanPower);
  return Math.max(MIN_DB, Math.min(6, lufs));
}

/**
 * Aggregates linear FFT frequency bins into perceptually spaced (log-ish) bars
 * normalized in [0, 1] for a clean musical spectrum display.
 */
export function aggregateSpectrumBars(
  freqBins: ArrayLike<number>,
  barCount: number,
  out?: Float32Array,
): Float32Array {
  const result = out && out.length === barCount ? out : new Float32Array(barCount);
  const n = freqBins.length;
  if (n === 0 || barCount <= 0) {
    result.fill(0);
    return result;
  }

  const maxIdx = n - 1;
  for (let b = 0; b < barCount; b++) {
    const t0 = b / barCount;
    const t1 = (b + 1) / barCount;
    // Slight logarithmic skew so bass/midrange have musical detail
    const start = Math.floor(Math.pow(t0, 1.85) * maxIdx);
    const end = Math.max(start + 1, Math.ceil(Math.pow(t1, 1.85) * maxIdx));
    let sum = 0;
    let peak = 0;
    let count = 0;
    for (let i = start; i < end && i < n; i++) {
      const v = freqBins[i] / 255;
      sum += v;
      if (v > peak) peak = v;
      count++;
    }
    const blended = count > 0 ? peak * 0.65 + (sum / count) * 0.35 : 0;
    result[b] = Math.max(0, Math.min(1, blended));
  }
  return result;
}

export function formatMeterDb(value: number, unit: 'LUFS' | 'dBFS'): string {
  if (!Number.isFinite(value) || value <= MIN_DB + 0.05) {
    return `-∞ ${unit}`;
  }
  return `${value.toFixed(1)} ${unit}`;
}
