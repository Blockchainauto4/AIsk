import React, { useEffect, useRef } from 'react';
import { synthEngine } from '../../audio/synthEngine';
import { cutoffPercentToHz } from '../../core/sequencerLogic';
import { PatternBank, TrackData } from '../../types/sequencer';
import { RotaryDialIcon } from '../LcdIcons';

interface LiveViewProps {
  patterns: PatternBank[];
  activePatternIndex: number;
  tracks: TrackData[];
  filterCutoff: number;
  delayOn: boolean;
  reverbOn: boolean;
  rollActive: boolean;
  isPlaying: boolean;
  isRecording: boolean;
  crankAngleDeg: number;
  onSelectPattern: (index: number) => void;
  onToggleMute: (trackIndex: number) => void;
  onTriggerTrack: (trackIndex: number) => void;
  onFilterChange: (cutoff: number) => void;
  onToggleDelay: () => void;
  onToggleReverb: () => void;
  onSetRoll: (active: boolean) => void;
  onToggleRecord: () => void;
}

export const LiveView: React.FC<LiveViewProps> = ({
  patterns,
  activePatternIndex,
  tracks,
  filterCutoff,
  delayOn,
  reverbOn,
  rollActive,
  isPlaying,
  isRecording,
  crankAngleDeg,
  onSelectPattern,
  onToggleMute,
  onTriggerTrack,
  onFilterChange,
  onToggleDelay,
  onToggleReverb,
  onSetRoll,
  onToggleRecord,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Subtle center dashed baseline
          ctx.fillStyle = 'rgba(21, 25, 22, 0.25)';
          for (let x = 0; x < w; x += 6) {
            ctx.fillRect(x, Math.floor(h / 2), 3, 1);
          }

          const data = synthEngine.getWaveform();
          ctx.fillStyle = '#151916';
          for (let x = 0; x < w; x++) {
            const idx = Math.floor((x / w) * data.length);
            const v = (data[idx] - 128) / 128;
            const y = Math.round(h / 2 + v * (h * 0.44));
            ctx.fillRect(x, Math.max(1, Math.min(h - 3, y)), 2, 2);
          }
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };
    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const hz = Math.round(cutoffPercentToHz(filterCutoff));
  const hzLabel = hz >= 1000 ? `${(hz / 1000).toFixed(1)}kHz` : `${hz}Hz`;

  return (
    <div className="flex h-full flex-col justify-between select-none" data-testid="lcd-live-view">
      {/* Top section: 1-bit Oscilloscope + Crank Filter Cutoff */}
      <div className="flex items-stretch gap-1.5 border-b border-[#151916]/40 px-2 py-1 sm:gap-2 sm:px-2.5 sm:py-1.5">
        <div className="flex flex-1 flex-col overflow-hidden border border-[#151916] bg-[#c2c8c0]">
          <div className="flex items-center justify-between border-b border-[#151916]/25 px-1.5 py-[1px] font-mono text-[7.5px] font-bold">
            <span>SCOPE</span>
            <span>{isPlaying ? 'ACTIVE' : 'IDLE'}</span>
          </div>
          <canvas
            ref={canvasRef}
            width={230}
            height={34}
            className="h-[30px] w-full block sm:h-[36px]"
            aria-label="Audio output waveform oscilloscope"
            data-testid="live-scope-canvas"
          />
        </div>

        {/* Crank-mapped Filter Cutoff */}
        <div className="flex w-[98px] flex-col items-center justify-between border border-[#151916] px-1.5 py-0.5 font-mono sm:w-[112px] sm:py-1">
          <div className="flex w-full items-center justify-between text-[7.5px] font-bold sm:text-[8px]">
            <span>LPF</span>
            <span>{hzLabel}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <RotaryDialIcon angleDeg={crankAngleDeg} className="h-[22px] w-[22px] sm:h-[26px] sm:w-[26px]" />
            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => onFilterChange(Math.min(100, filterCutoff + 10))}
                className="border border-[#151916] px-1.5 text-[8.5px] font-bold leading-tight hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer"
                aria-label="Increase filter cutoff"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => onFilterChange(Math.max(0, filterCutoff - 10))}
                className="border border-[#151916] px-1.5 text-[8.5px] font-bold leading-tight hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer"
                aria-label="Decrease filter cutoff"
              >
                −
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Middle 12 Performance Trigger / Mute Pads */}
      <div className="grid flex-1 grid-cols-6 grid-rows-2 gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5">
        {tracks.map((track, idx) => (
          <button
            key={track.id}
            type="button"
            onClick={() => {
              onTriggerTrack(idx);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              onToggleMute(idx);
            }}
            aria-label={`Trigger ${track.name}${track.muted ? ' (muted)' : ''}`}
            className={`flex flex-col items-center justify-center border border-[#151916] px-0.5 font-mono cursor-pointer transition-colors ${
              track.muted
                ? 'bg-transparent text-[#151916]/45 line-through'
                : 'bg-[#151916] text-[#c2c8c0] hover:bg-[#2a312c] active:bg-[#c2c8c0] active:text-[#151916]'
            }`}
          >
            <span className="font-display text-[9.5px] font-extrabold leading-none tracking-[0.03em] sm:text-[11px]">
              {track.name}
            </span>
            <span className="mt-0.5 hidden text-[7.5px] opacity-80 sm:inline">{track.fx}</span>
          </button>
        ))}
      </div>

      {/* Bottom Pattern Bank + FX toggles */}
      <div className="flex items-center justify-between gap-1.5 border-t border-[#151916]/45 px-2 py-1 font-mono text-[8.5px] font-bold sm:gap-2 sm:px-2.5 sm:text-[9.5px]">
        <div className="flex items-center gap-0.5 sm:gap-1" role="group" aria-label="Pattern banks">
          {patterns.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPattern(idx)}
              aria-pressed={idx === activePatternIndex}
              className={`border border-[#151916] px-1.5 py-[1px] cursor-pointer sm:px-2 sm:py-[2px] ${
                idx === activePatternIndex
                  ? 'bg-[#151916] text-[#c2c8c0]'
                  : 'text-[#151916] hover:bg-[#151916]/15'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={onToggleDelay}
            aria-pressed={delayOn}
            className={`border border-[#151916] px-1.5 py-[1px] cursor-pointer sm:py-[2px] ${
              delayOn ? 'bg-[#151916] text-[#c2c8c0]' : 'text-[#151916]'
            }`}
          >
            DLY
          </button>
          <button
            type="button"
            onClick={onToggleReverb}
            aria-pressed={reverbOn}
            className={`border border-[#151916] px-1.5 py-[1px] cursor-pointer sm:py-[2px] ${
              reverbOn ? 'bg-[#151916] text-[#c2c8c0]' : 'text-[#151916]'
            }`}
          >
            REV
          </button>
          <button
            type="button"
            onPointerDown={() => onSetRoll(true)}
            onPointerUp={() => onSetRoll(false)}
            onPointerLeave={() => onSetRoll(false)}
            aria-pressed={rollActive}
            className={`border border-[#151916] px-1.5 py-[1px] cursor-pointer sm:px-2 sm:py-[2px] ${
              rollActive ? 'bg-[#151916] text-[#c2c8c0]' : 'text-[#151916] hover:bg-[#151916]/15'
            }`}
          >
            ROLL
          </button>
          <button
            type="button"
            onClick={onToggleRecord}
            aria-pressed={isRecording}
            aria-label={isRecording ? 'Stop recording' : 'Start recording take'}
            className={`border border-[#151916] px-1.5 py-[1px] cursor-pointer sm:px-2 sm:py-[2px] ${
              isRecording ? 'bg-[#151916] text-[#c2c8c0]' : 'text-[#151916] hover:bg-[#151916]/15'
            }`}
          >
            {isRecording ? '■ REC' : '● REC'}
          </button>
        </div>
      </div>
    </div>
  );
};
