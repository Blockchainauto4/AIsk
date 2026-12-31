import React from 'react';
import { TrackData } from '../../types/sequencer';
import { ButtonBadgeGlyph, CrankNoteGlyph, TrackIcon } from '../LcdIcons';

interface MixViewProps {
  tracks: TrackData[];
  selectedTrackIndex: number;
  isPlaying: boolean;
  peaks: Float32Array;
  onSelectTrack: (index: number) => void;
  onOpenSeq: (index: number) => void;
  onToggleMute: (index: number) => void;
  onCycleFx: (index: number) => void;
  onFocusTabs: () => void;
  onAdjustLevel: (delta: number) => void;
}

const SEGMENTS = 8;

export const MixView: React.FC<MixViewProps> = ({
  tracks,
  selectedTrackIndex,
  isPlaying,
  peaks,
  onSelectTrack,
  onOpenSeq,
  onToggleMute,
  onCycleFx,
  onFocusTabs,
  onAdjustLevel,
}) => {
  const selected = tracks[selectedTrackIndex] ?? tracks[0];
  const anySolo = tracks.some((t) => t.solo);

  return (
    <div className="flex h-full min-h-0 flex-col justify-between select-none" data-testid="lcd-mix-view">
      {/* Upper selected-track readout strip matching Screenshot 2 */}
      <div className="flex shrink-0 items-baseline justify-between border-b border-[#151916]/30 px-2 pt-0.5 pb-[2px] font-mono sm:px-2.5 sm:pt-1 sm:pb-0.5">
        <div className="flex items-baseline gap-1 min-w-0 sm:gap-1.5">
          <span className="text-[9px] font-medium tracking-tight opacity-80 sm:text-[11px]">
            {String(selected.index).padStart(2, '0')}
          </span>
          <span className="font-display text-[15px] font-extrabold leading-none tracking-[0.02em] truncate sm:text-[22px]">
            {selected.name}
          </span>
        </div>

        <div className="flex items-baseline gap-2 text-[8.5px] font-semibold tracking-tight shrink-0 sm:gap-2.5 sm:text-[10.5px]">
          <span title="Tone patch">{selected.toneCode}</span>
          <button
            type="button"
            onClick={() => onCycleFx(selectedTrackIndex)}
            className="cursor-pointer underline-offset-2 hover:underline px-0.5"
            title="Cycle FX send (DRY / REV / DLY / DRV)"
            aria-label={`Cycle FX send, currently ${selected.fx}`}
          >
            {selected.fx}
          </button>
          <span title="Mixer channel">{selected.channelLabel}</span>
          <button
            type="button"
            onClick={() => onAdjustLevel(selected.level >= 100 ? -10 : 10)}
            className="cursor-pointer hover:underline underline-offset-2 min-w-[28px] text-right sm:min-w-[34px]"
            title="Track level"
            aria-label={`Track level ${selected.level} percent`}
          >
            {selected.muted ? 'MUTE' : `${selected.level}%`}
          </button>
        </div>
      </div>

      {/* 6 × 2 Grid of 12 instrument tiles */}
      <div
        className="grid min-h-0 flex-1 grid-cols-6 grid-rows-2 gap-x-0.5 gap-y-0 px-1.5 py-0.5 sm:gap-x-1 sm:gap-y-0.5 sm:px-2 sm:py-1"
        role="grid"
        aria-label="Mixer tracks"
      >
        {tracks.map((track, idx) => {
          const isSelected = idx === selectedTrackIndex;
          const isAudible = !track.muted && (!anySolo || track.solo);
          const peak = isPlaying && isAudible ? peaks[idx] ?? 0 : 0;
          const activeSegs = track.muted
            ? 0
            : Math.round((track.level / 100) * SEGMENTS);
          const peakSegs = Math.min(SEGMENTS, Math.round(peak * SEGMENTS * 1.15));

          return (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectTrack(idx)}
              onDoubleClick={() => onOpenSeq(idx)}
              aria-label={`${track.name}, track ${track.index}, ${track.muted ? 'muted' : `level ${track.level}%`}`}
              aria-pressed={isSelected}
              className={`group relative flex min-h-0 flex-col items-center justify-center rounded-[1px] px-0.5 py-0 cursor-pointer transition-colors sm:py-0.5 ${
                isSelected
                  ? 'bg-[#151916] text-[#c2c8c0]'
                  : 'text-[#151916] hover:bg-[#151916]/10'
              } ${track.muted && !isSelected ? 'opacity-45' : ''}`}
            >
              {/* Tiny solo/mute markers */}
              {track.muted && (
                <span
                  className={`absolute top-0.5 right-0.5 text-[7px] font-mono font-bold leading-none px-0.5 ${
                    isSelected ? 'bg-[#c2c8c0] text-[#151916]' : 'bg-[#151916] text-[#c2c8c0]'
                  }`}
                >
                  M
                </span>
              )}
              {track.solo && !track.muted && (
                <span
                  className={`absolute top-0.5 right-0.5 text-[7px] font-mono font-bold leading-none px-0.5 ${
                    isSelected ? 'bg-[#c2c8c0] text-[#151916]' : 'bg-[#151916] text-[#c2c8c0]'
                  }`}
                >
                  S
                </span>
              )}

              <TrackIcon
                id={track.id}
                className={`h-[17px] w-[17px] transition-transform duration-75 sm:h-[28px] sm:w-[28px] ${
                  peak > 0.35 ? 'scale-105' : ''
                }`}
              />

              <span className="mt-[1px] font-display text-[7.5px] font-extrabold leading-none tracking-[0.02em] sm:mt-0.5 sm:text-[10.5px] sm:tracking-[0.04em]">
                {track.name}
              </span>

              {/* 8-segment level meter matching Screenshot 2 */}
              <div className="mt-0.5 flex items-center gap-[1px] sm:mt-1 sm:gap-[1.5px]" aria-hidden="true">
                {Array.from({ length: SEGMENTS }).map((_, s) => {
                  const lit = s < Math.max(activeSegs, peakSegs);
                  const pulsing = isPlaying && isAudible && s < peakSegs;
                  return (
                    <span
                      key={s}
                      className={`block h-[2.5px] w-[2.5px] sm:h-[3.5px] sm:w-[3.5px] ${
                        lit
                          ? isSelected
                            ? pulsing
                              ? 'bg-[#dde2db]'
                              : 'bg-[#c2c8c0]'
                            : 'bg-[#151916]'
                          : isSelected
                          ? 'bg-[#c2c8c0]/25'
                          : 'bg-[#151916]/22'
                      }`}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom LCD hardware legend bar matching Screenshot 2 */}
      <div className="flex items-center justify-between border-t border-[#151916]/45 px-2 py-0.5 text-[8.5px] font-mono font-bold tracking-tight sm:px-2.5 sm:py-1 sm:text-[9.5px]">
        <button
          type="button"
          onClick={() => onOpenSeq(selectedTrackIndex)}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label="Open step sequencer for selected track"
        >
          <ButtonBadgeGlyph letter="A" />
          <span>SEQ</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleMute(selectedTrackIndex)}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label={`Toggle mute for ${selected.name}`}
        >
          <ButtonBadgeGlyph letter="B" />
          <span>{selected.muted ? 'UNMUTE' : 'MUTE'}</span>
        </button>

        <button
          type="button"
          onClick={() => onAdjustLevel(selected.level >= 95 ? -10 : 5)}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          title="Turn crank to adjust track level"
        >
          <CrankNoteGlyph className="w-2.5 h-2.5" />
          <span>LEVEL</span>
        </button>

        <button
          type="button"
          onClick={onFocusTabs}
          className="flex items-center gap-1 cursor-pointer hover:opacity-70 whitespace-nowrap"
          aria-label="Switch tabs"
        >
          <span aria-hidden="true">↑</span>
          <span>TABS</span>
        </button>
      </div>
    </div>
  );
};
