import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { synthEngine } from '../audio/synthEngine';
import {
  aggregateSpectrumBars,
  computeIntegratedLufs,
  computeMomentaryLufs,
  computePeak,
  computeRms,
  formatMeterDb,
  linearToDbfs,
} from '../core/analyzerMath';

interface SpectrumRackProps {
  isPlaying: boolean;
  wideLayout: boolean;
}

const SPECTRUM_BARS = 38;
const HISTORY_LEN = 96;
const RACK_INK = '#181a1d';
const RACK_BLUE = '#2f66c8';
const RACK_GRID = 'rgba(24, 26, 29, 0.08)';
const RACK_AXIS = 'rgba(24, 26, 29, 0.2)';
const RACK_TRAIL = 'rgba(24, 26, 29, 0.26)';
const RACK_BG = '#e7e9ec';

function drawGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cols: number,
  rows: number,
  centerH = true,
) {
  ctx.strokeStyle = RACK_GRID;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < cols; c++) {
    const x = Math.round((w * c) / cols) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let r = 1; r < rows; r++) {
    const y = Math.round((h * r) / rows) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  if (centerH) {
    ctx.strokeStyle = RACK_AXIS;
    ctx.beginPath();
    const midY = Math.round(h / 2) + 0.5;
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();
  }
}

function sizeCanvas(canvas: HTMLCanvasElement): { w: number; h: number; ctx: CanvasRenderingContext2D } | null {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: rect.width, h: rect.height, ctx };
}

function findRisingZeroCrossing(samples: Float32Array): number {
  const limit = Math.min(samples.length - 64, 220);
  for (let i = 1; i < limit; i++) {
    if (samples[i - 1] <= 0 && samples[i] > 0) return i;
  }
  return 0;
}

export function SpectrumRack({ isPlaying, wideLayout }: SpectrumRackProps) {
  const [collapsed, setCollapsed] = useState(false);

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const vecCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const momentaryRef = useRef<HTMLSpanElement | null>(null);
  const integratedRef = useRef<HTMLSpanElement | null>(null);
  const peakRef = useRef<HTMLSpanElement | null>(null);
  const rackRootRef = useRef<HTMLElement | null>(null);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Persistent mutable audio meter buffers (zero React re-renders)
  const wavePeakHistoryRef = useRef(new Float32Array(HISTORY_LEN));
  const waveRmsHistoryRef = useRef(new Float32Array(HISTORY_LEN));
  const historyWriteIdxRef = useRef(0);
  const specBarsRef = useRef(new Float32Array(SPECTRUM_BARS));
  const specPeakHoldRef = useRef(new Float32Array(SPECTRUM_BARS));
  const prevScopeRef = useRef(new Float32Array(128));
  const prevVecLRef = useRef(new Float32Array(128));
  const prevVecRRef = useRef(new Float32Array(128));
  const integratedPoolRef = useRef<number[]>([]);
  const peakHoldDbRef = useRef(-Infinity);
  const wakeUntilMsRef = useRef(0);

  useEffect(() => {
    if (collapsed) return;

    let rafId = 0;
    let running = false;
    let lastDrawMs = 0;
    let lastTextMs = 0;

    const drawAll = (now: number, forceStatic = false) => {
      const snap = synthEngine.getAnalyzerSnapshot();
      const rms = snap.active ? computeRms(snap.scope) : 0;
      const peakL = snap.active ? computePeak(snap.left) : 0;
      const peakR = snap.active ? computePeak(snap.right) : 0;
      const peak = Math.max(peakL, peakR, snap.active ? computePeak(snap.scope) : 0);
      const isAudible = rms > 0.0008 || peak > 0.0015;

      // Update rolling waveform / loudness history only when drawing live frames
      if (!forceStatic && (isPlayingRef.current || isAudible)) {
        const idx = historyWriteIdxRef.current;
        wavePeakHistoryRef.current[idx] = Math.min(1, peak);
        waveRmsHistoryRef.current[idx] = Math.min(1, rms);
        historyWriteIdxRef.current = (idx + 1) % HISTORY_LEN;

        if (rms > 0.0008) {
          const pool = integratedPoolRef.current;
          pool.push(rms);
          if (pool.length > 600) pool.shift();
        }
        const curPeakDb = linearToDbfs(peak);
        if (curPeakDb > peakHoldDbRef.current) {
          peakHoldDbRef.current = curPeakDb;
        } else if (peakHoldDbRef.current > -72) {
          // Gentle slow release on peak readout so live peaks stay readable
          peakHoldDbRef.current -= 0.08;
        }
      }

      if (rackRootRef.current) {
        rackRootRef.current.dataset.signal = isAudible ? 'active' : 'idle';
      }

      // 1. WAVEFORM / LOUDNESS
      const waveCanvas = waveCanvasRef.current;
      if (waveCanvas) {
        const sized = sizeCanvas(waveCanvas);
        if (sized) {
          const { w, h, ctx } = sized;
          ctx.fillStyle = RACK_BG;
          ctx.fillRect(0, 0, w, h);
          drawGrid(ctx, w, h, 8, 4, true);

          const midY = h / 2 + 4;
          const barStep = w / HISTORY_LEN;
          const writeIdx = historyWriteIdxRef.current;

          // Center waveform envelope bars (leave clean headroom for top labels)
          ctx.fillStyle = RACK_INK;
          for (let i = 0; i < HISTORY_LEN; i++) {
            const p = wavePeakHistoryRef.current[(writeIdx + i) % HISTORY_LEN];
            const amp = Math.max(0.7, Math.min(1, p * 1.1) * (h * 0.34));
            const x = i * barStep;
            ctx.fillRect(x, midY - amp, Math.max(1, barStep - 0.8), amp * 2);
          }

          // Cobalt loudness curve overlay (calm at center when silent, rises cleanly on energy)
          ctx.strokeStyle = RACK_BLUE;
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          for (let i = 0; i < HISTORY_LEN; i++) {
            const r = waveRmsHistoryRef.current[(writeIdx + i) % HISTORY_LEN];
            const norm = Math.min(1, r * 2.4);
            const x = i * barStep + barStep * 0.5;
            const y = midY - norm * (h * 0.3);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Live right-edge playhead rule
          const playX = Math.round(w * 0.72) + 0.5;
          ctx.strokeStyle = RACK_BLUE;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(playX, 0);
          ctx.lineTo(playX, h);
          ctx.stroke();
        }
      }

      // 2. SCOPE
      const scopeCanvas = scopeCanvasRef.current;
      if (scopeCanvas) {
        const sized = sizeCanvas(scopeCanvas);
        if (sized) {
          const { w, h, ctx } = sized;
          ctx.fillStyle = RACK_BG;
          ctx.fillRect(0, 0, w, h);
          drawGrid(ctx, w, h, 8, 4, true);

          const midY = h / 2 + 3;
          const maxAmp = h * 0.36;
          const gain = 1.45;
          const prev = prevScopeRef.current;
          const len = prev.length;

          // Subtle trailing shadow trace
          ctx.strokeStyle = RACK_TRAIL;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (let i = 0; i < len; i++) {
            const x = (i / (len - 1)) * w;
            const clamped = Math.max(-1, Math.min(1, prev[i] * gain));
            const y = midY - clamped * maxAmp;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Triggered active cobalt oscilloscope trace
          const start = snap.active ? findRisingZeroCrossing(snap.scope) : 0;
          const span = Math.min(len, Math.max(1, snap.scope.length - start));
          ctx.strokeStyle = RACK_BLUE;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 0; i < len; i++) {
            const sample = snap.active ? snap.scope[start + Math.min(span - 1, i)] : 0;
            prev[i] = prev[i] * 0.55 + sample * 0.45;
            const clamped = Math.max(-1, Math.min(1, sample * gain));
            const x = (i / (len - 1)) * w;
            const y = midY - clamped * maxAmp;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // 3. SPECTRUM
      const specCanvas = specCanvasRef.current;
      if (specCanvas) {
        const sized = sizeCanvas(specCanvas);
        if (sized) {
          const { w, h, ctx } = sized;
          ctx.fillStyle = RACK_BG;
          ctx.fillRect(0, 0, w, h);
          drawGrid(ctx, w, h, 8, 4, false);

          const bars = aggregateSpectrumBars(snap.spectrum, SPECTRUM_BARS, specBarsRef.current);
          const peaks = specPeakHoldRef.current;
          const padX = 5;
          const padTop = 19;
          const padBottom = 4;
          const plotW = w - padX * 2;
          const plotH = Math.max(12, h - padTop - padBottom);
          const step = plotW / SPECTRUM_BARS;
          const barW = Math.max(1.5, step * 0.58);

          // Baseline axis
          ctx.strokeStyle = RACK_AXIS;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padX, h - padBottom + 0.5);
          ctx.lineTo(w - padX, h - padBottom + 0.5);
          ctx.stroke();

          for (let i = 0; i < SPECTRUM_BARS; i++) {
            const val = bars[i];
            if (val >= peaks[i]) peaks[i] = val;
            else peaks[i] = Math.max(0, peaks[i] - 0.015);

            const x = padX + i * step + (step - barW) * 0.5;
            const bh = Math.max(val > 0.01 ? 1.5 : 0.75, val * plotH);
            const y = h - padBottom - bh;

            // Highlight prominent harmonic bands in cobalt blue like the reference rack
            const isPeakAccent = val > 0.52 || (val > 0.2 && i % 7 === 3);
            ctx.fillStyle = isPeakAccent ? RACK_BLUE : RACK_INK;
            ctx.fillRect(x, y, barW, bh);

            // Crisp micro peak cap safely below top label
            if (peaks[i] > 0.04) {
              const py = h - padBottom - peaks[i] * plotH - 2;
              ctx.fillStyle = RACK_BLUE;
              ctx.fillRect(x, Math.max(padTop - 2, py), barW, 1.5);
            }
          }
        }
      }

      // 4. VECTOR (Stereo Lissajous XY)
      const vecCanvas = vecCanvasRef.current;
      if (vecCanvas) {
        const sized = sizeCanvas(vecCanvas);
        if (sized) {
          const { w, h, ctx } = sized;
          ctx.fillStyle = RACK_BG;
          ctx.fillRect(0, 0, w, h);

          const cx = w / 2;
          const cy = h / 2;
          const radius = Math.min(w, h) * 0.42;

          // Crosshair + subtle 45° stereo L/R guides
          ctx.strokeStyle = RACK_GRID;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - radius, cy - radius);
          ctx.lineTo(cx + radius, cy + radius);
          ctx.moveTo(cx + radius, cy - radius);
          ctx.lineTo(cx - radius, cy + radius);
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, h);
          ctx.moveTo(0, cy);
          ctx.lineTo(w, cy);
          ctx.stroke();

          ctx.strokeStyle = RACK_AXIS;
          ctx.beginPath();
          ctx.moveTo(cx - 5, cy);
          ctx.lineTo(cx + 5, cy);
          ctx.moveTo(cx, cy - 5);
          ctx.lineTo(cx, cy + 5);
          ctx.stroke();

          const left = snap.left;
          const right = snap.right;
          const prevL = prevVecLRef.current;
          const prevR = prevVecRRef.current;
          const n = Math.min(left.length, right.length);
          const vecGain = 1.45;

          if (snap.active && isAudible) {
            // Subtle trailing stereo shadow
            ctx.strokeStyle = RACK_TRAIL;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let i = 0; i < prevL.length; i++) {
              const l = prevL[i];
              const r = prevR[i];
              const x = cx + Math.max(-1, Math.min(1, (l - r) * vecGain)) * radius;
              const y = cy - Math.max(-1, Math.min(1, (l + r) * 0.65 * vecGain)) * radius;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Active cobalt stereo XY trace
            ctx.strokeStyle = RACK_BLUE;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            let pIdx = 0;
            for (let i = 0; i < n; i += 2) {
              const l = left[i];
              const r = right[i];
              if (pIdx < prevL.length) {
                prevL[pIdx] = prevL[pIdx] * 0.5 + l * 0.5;
                prevR[pIdx] = prevR[pIdx] * 0.5 + r * 0.5;
                pIdx++;
              }
              const x = cx + Math.max(-1, Math.min(1, (l - r) * vecGain)) * radius;
              const y = cy - Math.max(-1, Math.min(1, (l + r) * 0.65 * vecGain)) * radius;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          } else {
            prevL.fill(0);
            prevR.fill(0);
            // Subtle idle center mark matching screenshot aesthetic
            ctx.fillStyle = RACK_INK;
            ctx.globalAlpha = 0.35;
            ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
            ctx.globalAlpha = 1;
          }
        }
      }

      // Throttled direct-DOM numeric readouts (~6 Hz, zero React re-renders)
      if (forceStatic || now - lastTextMs >= 160) {
        lastTextMs = now;
        const momentaryDb = computeMomentaryLufs(rms);
        const integratedDb = computeIntegratedLufs(integratedPoolRef.current);
        const peakDb = isAudible ? Math.max(peakHoldDbRef.current, linearToDbfs(peak)) : peakHoldDbRef.current;

        if (momentaryRef.current) {
          momentaryRef.current.textContent = formatMeterDb(momentaryDb, 'LUFS');
        }
        if (integratedRef.current) {
          integratedRef.current.textContent = formatMeterDb(integratedDb, 'LUFS');
        }
        if (peakRef.current) {
          peakRef.current.textContent = formatMeterDb(peakDb, 'dBFS');
        }
      }

      return isAudible;
    };

    const tick = (now: number) => {
      if (now - lastDrawMs >= 33) {
        lastDrawMs = now;
        const audible = drawAll(now, false);
        const shouldContinue = isPlayingRef.current || audible || now < wakeUntilMsRef.current;
        if (!shouldContinue) {
          running = false;
          rafId = 0;
          return;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const wake = (holdMs = 1800) => {
      wakeUntilMsRef.current = Math.max(wakeUntilMsRef.current, performance.now() + holdMs);
      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Draw initial crisp static baseline immediately
    drawAll(performance.now(), true);

    if (isPlaying) {
      wake(1800);
    }

    const onUserActivity = () => wake(1800);
    window.addEventListener('pointerdown', onUserActivity, { passive: true });
    window.addEventListener('keydown', onUserActivity, { passive: true });

    const onResize = () => drawAll(performance.now(), true);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', onUserActivity);
      window.removeEventListener('keydown', onUserActivity);
      window.removeEventListener('resize', onResize);
    };
  }, [collapsed, isPlaying]);

  return (
    <section
      ref={rackRootRef}
      data-testid="spectrum-rack"
      data-collapsed={collapsed ? 'true' : 'false'}
      data-signal="idle"
      aria-label="Audio analyzer rack"
      className={`mt-3 w-full rounded-[6px] border border-[#181a1d]/18 bg-[#eaeced]/95 px-2.5 py-2 shadow-[0_6px_18px_-12px_rgba(24,26,29,0.28)] ${
        wideLayout ? 'max-w-[1440px]' : 'max-w-[1040px]'
      }`}
    >
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#2f66c8]">
              03
            </span>
            <span className="font-mono text-[10.5px] font-semibold tracking-[0.16em] text-[#181a1d]">
              RACK
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand analyzer rack' : 'Collapse analyzer rack'}
            className="flex cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[10px] font-medium text-[#3b4046] transition-colors hover:bg-[#181a1d]/8 hover:text-[#181a1d] sm:hidden"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3 w-3" />
                <span>Show</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3 w-3" />
                <span>Hide</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 font-mono text-[9.5px] text-[#555a61] sm:justify-end sm:gap-x-4 sm:text-[10px]">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="tracking-[0.06em] uppercase">Momentary</span>
            <span
              ref={momentaryRef}
              data-testid="meter-momentary"
              className="font-semibold tabular-nums text-[#181a1d]"
            >
              -∞ LUFS
            </span>
          </div>
          <span aria-hidden="true" className="hidden text-[#181a1d]/20 sm:inline">
            ·
          </span>
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="tracking-[0.06em] uppercase">Integrated</span>
            <span
              ref={integratedRef}
              data-testid="meter-integrated"
              className="font-semibold tabular-nums text-[#181a1d]"
            >
              -∞ LUFS
            </span>
          </div>
          <span aria-hidden="true" className="hidden text-[#181a1d]/20 sm:inline">
            ·
          </span>
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="tracking-[0.06em] uppercase">Peak</span>
            <span
              ref={peakRef}
              data-testid="meter-peak"
              className="font-semibold tabular-nums text-[#181a1d]"
            >
              -∞ dBFS
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand analyzer rack' : 'Collapse analyzer rack'}
            className="ml-1 hidden cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[10px] font-medium text-[#3b4046] transition-colors hover:bg-[#181a1d]/8 hover:text-[#181a1d] sm:flex"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3 w-3" />
                <span>Show</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3 w-3" />
                <span>Hide</span>
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <div className="relative h-[70px] overflow-hidden rounded-[2px] border border-[#181a1d]/20 bg-[#e7e9ec] sm:h-[78px]">
            <canvas ref={waveCanvasRef} className="block h-full w-full" aria-label="Waveform and loudness meter" />
            <div className="pointer-events-none absolute top-0 left-0 right-0 flex items-center justify-between bg-[#e7e9ec]/82 px-1.5 py-0.5 font-mono text-[8.5px] font-medium tracking-[0.12em]">
              <span className="text-[#4a5057]">WAVEFORM</span>
              <span className="text-[#2f66c8]">LOUDNESS</span>
            </div>
          </div>

          <div className="relative h-[70px] overflow-hidden rounded-[2px] border border-[#181a1d]/20 bg-[#e7e9ec] sm:h-[78px]">
            <canvas ref={scopeCanvasRef} className="block h-full w-full" aria-label="Oscilloscope trace" />
            <span className="pointer-events-none absolute top-0 left-0 bg-[#e7e9ec]/82 px-1.5 py-0.5 font-mono text-[8.5px] font-medium tracking-[0.12em] text-[#4a5057]">
              SCOPE
            </span>
          </div>

          <div className="relative h-[70px] overflow-hidden rounded-[2px] border border-[#181a1d]/20 bg-[#e7e9ec] sm:h-[78px]">
            <canvas ref={specCanvasRef} className="block h-full w-full" aria-label="Frequency spectrum analyzer" />
            <span className="pointer-events-none absolute top-0 left-0 bg-[#e7e9ec]/82 px-1.5 py-0.5 font-mono text-[8.5px] font-medium tracking-[0.12em] text-[#4a5057]">
              SPECTRUM
            </span>
          </div>

          <div className="relative h-[70px] overflow-hidden rounded-[2px] border border-[#181a1d]/20 bg-[#e7e9ec] sm:h-[78px]">
            <canvas ref={vecCanvasRef} className="block h-full w-full" aria-label="Stereo phase vectorscope" />
            <span className="pointer-events-none absolute top-0 left-0 bg-[#e7e9ec]/82 px-1.5 py-0.5 font-mono text-[8.5px] font-medium tracking-[0.12em] text-[#4a5057]">
              VECTOR
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
