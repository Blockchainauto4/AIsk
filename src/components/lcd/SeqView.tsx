import React, { useRef } from 'react';
import { midiNoteToName } from '../../core/sequencerLogic';
import { SeqParam, TrackData } from '../../types/sequencer';
import { ButtonBadgeGlyph, RotaryDialIcon } from '../LcdIcons';

interface SeqViewProps {
  track: TrackData;
  selectedStepIndex: number;
  playheadStep: number;
  currentBar: number;
  totalBars: number;
  swing: number;
  activeParam: SeqParam;
  isPlaying: boolean;
  crankAngleDeg: number;
  onSelectStep: (stepIndex: number) => void;
  onToggleStep: (stepIndex: number) => void;
  onSetStepValue: (stepIndex: number, ratio: number) => void;
  onCycleParam: (dir: 1 | -1) => void;
  onCycleTrack: (dir: 1 | -1) => void;
  onBackToMix: () => void;
  onTogglePlay: () => void;
  onJumpToLive: () => void;
}

const MAX_BARS_STACK = 9;

export const SeqView: React.FC<SeqViewProps> = ({
  track,
  selectedStepIndex,
  playheadStep,
  currentBar,
  totalBars,
  swing,
  activeParam,
  isPlaying,
  crankAngleDeg,
  onSelectStep,
  onToggleStep,
  onSetStepValue,
  onCycleParam,
  onCycleTrack,
  onBackToMix,
  onTogglePlay,
  onJumpToLive,
}) => {
  const isPaintingRef = useRef(false);
  const selectedStep = track.steps[selectedStepIndex] ?? track.steps[0];

  const paramDisplay =
    activeParam === 'VELOCITY'
      ? String(selectedStep.velocity)
      : activeParam === 'PROB'
      ? `${selectedStep.prob}%`
      : midiNoteToName(track.baseNote + selectedStep.note);

  const paramRatio =
    activeParam === 'VELOCITY'
      ? selectedStep.velocity / 127
      : activeParam === 'PROB'
      ? selectedStep.prob / 100
      : (selectedStep.note + 12) / 36;

  const nextParamLabel =
    activeParam === 'VELOCITY' ? 'PROB' : activeParam === 'PROB' ? 'NOTE' : 'VEL';

  const handleColumnPointerDown = (e: React.PointerEvent<HTMLButtonElement>, stepIdx: number) => {
    isPaintingRef.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = 1 - Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    onSelectStep(stepIdx);
    if (stepIdx === selectedStepIndex && track.steps[stepIdx].active && e.detail === 1) {
      // If clicking directly on an already-selected active step's middle/bottom, toggle off unless dragging
      onToggleStep(stepIdx);
      return;
    }
    if (!track.steps[stepIdx].active) {
      onToggleStep(stepIdx);
    } else if (relY > 0.15) {
      onSetStepValue(stepIdx, relY);
    }
  };

  const handleColumnPointerMove = (e: React.PointerEvent<HTMLButtonElement>, stepIdx: number) => {
    if (!isPaintingRef.current || e.buttons !== 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = 1 - Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    onSelectStep(stepIdx);
    onSetStepValue(stepIdx, Math.max(0.15, relY));
  };

  return (
    <div
      className="flex h-full flex-col justify-between select-none"
      data-testid="lcd-seq-view"
      onPointerUp={() => {
        isPaintingRef.current = false;
      }}
      onPointerLeave={() => {
        isPaintingRef.current = false;
      }}
    >
      {/* Top Track Title + Rotary Dial + Monospace Parameter Grid matching Screenshot 1 */}
      <div className="flex items-stretch border-b border-[#151916]/45 px-2.5 py-1">
        <div className="flex w-[44%] items-center justify-between border-r border-[#151916]/35 pr-2">
          <button
            type="button"
            onClick={() => onCycleTrack(1)}
            className="text-left cursor-pointer hover:opacity-75 min-w-0"
            title="Click to cycle track sound"
            aria-label={`Current track ${track.name}, click to switch track`}
          >
            <div className="font-display text-[22px] font-extrabold leading-[0.88] tracking-[0.02em] truncate sm:text-[32px]">
              {track.name}
            </div>
          </button>
          <RotaryDialIcon
            angleDeg={crankAngleDeg}
            className="h-[20px] w-[20px] shrink-0 text-[#151916] sm:h-[26px] sm:w-[26px]"
          />
        </div>

        <div className="grid flex-1 grid-cols-[auto_1fr_auto_1fr] items-center gap-x-1.5 gap-y-0.5 pl-2 font-mono text-[8px] leading-tight sm:gap-x-2 sm:pl-2.5 sm:text-[10px]">
          <span className="opacity-70 font-medium">VEL</span>
          <span className="font-bold text-right">{selectedStep.velocity}</span>
          <span className="opacity-70 font-medium">BAR</span>
          <span className="font-bold text-right">
            {String(currentBar + 1).padStart(3, '0')}/{String(totalBars).padStart(3, '0')}
          </span>
          <span className="opacity-70 font-medium">PROB</span>
          <span className="font-bold text-right">{selectedStep.prob}%</span>
          <span className="opacity-70 font-medium">SWING</span>
          <span className="font-bold text-right">{swing}%</span>
        </div>
      </div>

      {/* 16-Step Sequencer Grid with Vertical Dot Guides & Stacked Velocity Bars */}
      <div
        className="relative flex flex-1 flex-col justify-end px-1 pt-1 pb-0.5 sm:px-1.5 sm:pt-1.5 sm:pb-1"
        role="group"
        aria-label="16-step sequencer"
      >
        <div className="grid flex-1 grid-cols-16 gap-[1px]">
          {track.steps.map((step, idx) => {
            const isSelected = idx === selectedStepIndex;
            const isPlayhead = isPlaying && idx === playheadStep;
            const isDownbeat = idx % 4 === 0;
            const metricRatio =
              activeParam === 'VELOCITY'
                ? step.velocity / 127
                : activeParam === 'PROB'
                ? step.prob / 100
                : Math.max(0.1, (step.note + 12) / 36);
            const barCount = step.active
              ? Math.max(1, Math.min(MAX_BARS_STACK, Math.round(metricRatio * MAX_BARS_STACK)))
              : 0;

            return (
              <button
                key={idx}
                type="button"
                onPointerDown={(e) => handleColumnPointerDown(e, idx)}
                onPointerMove={(e) => handleColumnPointerMove(e, idx)}
                aria-label={`Step ${idx + 1}, ${step.active ? `active, velocity ${step.velocity}` : 'empty'}`}
                aria-pressed={step.active}
                className={`relative flex flex-col items-center justify-end cursor-pointer px-[1px] pt-0.5 pb-0.5 transition-colors sm:pt-1 ${
                  isSelected
                    ? 'bg-[#151916] text-[#c2c8c0]'
                    : isPlayhead
                    ? 'bg-[#151916]/25 text-[#151916]'
                    : 'text-[#151916] hover:bg-[#151916]/10'
                }`}
              >
                {/* Playhead top chevron/pip */}
                {isPlayhead && (
                  <span
                    className={`absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-[10px] ${
                      isSelected ? 'bg-[#c2c8c0]' : 'bg-[#151916]'
                    }`}
                    aria-hidden="true"
                  />
                )}

                {/* Vertical stacked velocity bars OR dotted vertical guide */}
                <div className="flex flex-1 w-full flex-col-reverse items-center justify-start gap-[1.5px] pb-0.5 sm:gap-[2.5px] sm:pb-1">
                  {Array.from({ length: MAX_BARS_STACK }).map((_, b) => {
                    const filled = b < barCount;
                    if (filled) {
                      return (
                        <span
                          key={b}
                          className={`block h-[2.5px] w-[82%] sm:h-[4px] ${
                            isSelected ? 'bg-[#c2c8c0]' : 'bg-[#151916]'
                          }`}
                        />
                      );
                    }
                    // Subtle dotted guide matrix for empty slots
                    return (
                      <span
                        key={b}
                        className={`block h-[1.5px] w-[1.5px] rounded-full sm:h-[2px] sm:w-[2px] ${
                          isSelected
                            ? 'bg-[#c2c8c0]/28'
                            : isDownbeat
                            ? 'bg-[#151916]/35'
                            : 'bg-[#151916]/22'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Step number 01..16 */}
                <span
                  className={`font-mono text-[6.5px] leading-none tracking-tight sm:text-[8.5px] ${
                    isSelected
                      ? 'font-bold text-[#c2c8c0] underline decoration-[#c2c8c0] underline-offset-2'
                      : isDownbeat
                      ? 'font-bold opacity-95'
                      : 'font-medium opacity-75'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Parameter Bar matching Screenshot 1: SOUND ▲ [VELOCITY   115] ▼ PROB */}
      <div className="flex items-center gap-1.5 border-t border-[#151916]/45 px-2.5 py-1 font-mono text-[10px] font-bold">
        <button
          type="button"
          onClick={() => onCycleTrack(-1)}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label="Previous track sound"
        >
          <span>SOUND</span>
          <span aria-hidden="true" className="text-[8px]">
            ▲
          </span>
        </button>

        {/* Center inverted black parameter value bar */}
        <button
          type="button"
          onClick={() => onCycleParam(1)}
          className="relative flex flex-1 items-center justify-between overflow-hidden bg-[#151916] px-2 py-[3px] text-[#c2c8c0] cursor-pointer hover:opacity-90"
          aria-label={`Active parameter ${activeParam}, value ${paramDisplay}. Click to cycle parameter.`}
        >
          <span className="z-10 tracking-wide">{activeParam}</span>
          <span className="z-10 text-[11px]">{paramDisplay}</span>
          <span
            className="absolute bottom-0 left-0 h-[2px] bg-[#c2c8c0]/65 transition-all duration-75"
            style={{ width: `${Math.max(4, Math.min(100, paramRatio * 100))}%` }}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() => onCycleParam(1)}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label={`Switch parameter to ${nextParamLabel}`}
        >
          <span aria-hidden="true" className="text-[8px]">
            ▼
          </span>
          <span>{nextParamLabel}</span>
        </button>
      </div>

      {/* Bottom Legend Bar matching Screenshot 1 */}
      <div className="flex items-center justify-between border-t border-[#151916]/30 px-2.5 py-1 text-[8.5px] font-mono font-bold tracking-tight">
        <button
          type="button"
          onClick={() => onToggleStep(selectedStepIndex)}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label={selectedStep.active ? 'Remove selected step' : 'Add selected step'}
        >
          <ButtonBadgeGlyph letter="A" />
          <span>{selectedStep.active ? 'DEL' : 'ADD'}</span>
        </button>

        <button
          type="button"
          onClick={onBackToMix}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label="Return to mixer view"
        >
          <ButtonBadgeGlyph letter="B" />
          <span>MIX</span>
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label={isPlaying ? 'Stop playback' : 'Start playback'}
        >
          <span>HOLD</span>
          <ButtonBadgeGlyph letter="A" />
          <span>{isPlaying ? 'STOP' : 'PLAY'}</span>
        </button>

        <button
          type="button"
          onClick={onJumpToLive}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label="Jump to Live view"
        >
          <span>HOLD</span>
          <ButtonBadgeGlyph letter="B" />
          <span>JUMP</span>
        </button>
      </div>
    </div>
  );
};
