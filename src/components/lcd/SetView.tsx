import React from 'react';
import { KITS, PRESETS } from '../../core/defaults';
import { KitName, MAX_BPM, MAX_SWING, MIN_BPM, MIN_SWING } from '../../types/sequencer';

interface SetViewProps {
  bpm: number;
  swing: number;
  bars: number;
  kit: KitName;
  masterVolume: number;
  presetName: string;
  exportStatus: string;
  isRecording: boolean;
  recordedDuration: number | null;
  onChangeBpm: (bpm: number) => void;
  onChangeSwing: (swing: number) => void;
  onChangeBars: (bars: number) => void;
  onChangeKit: (kit: KitName) => void;
  onChangeMaster: (vol: number) => void;
  onLoadPreset: (presetId: string) => void;
  onClearPattern: () => void;
  onExportWav: () => void;
  onToggleRecord: () => void;
  onDownloadTake: () => void;
}

export const SetView: React.FC<SetViewProps> = ({
  bpm,
  swing,
  bars,
  kit,
  masterVolume,
  presetName,
  exportStatus,
  isRecording,
  recordedDuration,
  onChangeBpm,
  onChangeSwing,
  onChangeBars,
  onChangeKit,
  onChangeMaster,
  onLoadPreset,
  onClearPattern,
  onExportWav,
  onToggleRecord,
  onDownloadTake,
}) => {
  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-2 py-1 font-mono text-[8.5px] leading-none select-none sm:px-2.5 sm:py-1.5 sm:text-[9.5px]" data-testid="lcd-set-view">
      {/* Main Settings Rows */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:gap-x-4">
        {/* BPM */}
        <div className="flex items-center justify-between border-b border-[#151916]/25 pb-0.5 sm:pb-1">
          <span className="font-bold">BPM</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeBpm(Math.max(MIN_BPM, bpm - 1))}
              aria-label="Decrease BPM"
              className="border border-[#151916] px-1 py-[1px] font-bold hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer sm:px-1.5"
            >
              −
            </button>
            <span className="w-6 text-center font-bold sm:w-7">{bpm}</span>
            <button
              type="button"
              onClick={() => onChangeBpm(Math.min(MAX_BPM, bpm + 1))}
              aria-label="Increase BPM"
              className="border border-[#151916] px-1 py-[1px] font-bold hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer sm:px-1.5"
            >
              +
            </button>
          </div>
        </div>

        {/* Swing */}
        <div className="flex items-center justify-between border-b border-[#151916]/25 pb-0.5 sm:pb-1">
          <span className="font-bold">SWING</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeSwing(Math.max(MIN_SWING, swing - 1))}
              aria-label="Decrease swing"
              className="border border-[#151916] px-1 py-[1px] font-bold hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer sm:px-1.5"
            >
              −
            </button>
            <span className="w-6 text-center font-bold sm:w-7">{swing}%</span>
            <button
              type="button"
              onClick={() => onChangeSwing(Math.min(MAX_SWING, swing + 1))}
              aria-label="Increase swing"
              className="border border-[#151916] px-1 py-[1px] font-bold hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer sm:px-1.5"
            >
              +
            </button>
          </div>
        </div>

        {/* Master Vol */}
        <div className="flex items-center justify-between border-b border-[#151916]/25 pb-0.5 sm:pb-1">
          <span className="font-bold">MASTER</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeMaster(Math.max(0, masterVolume - 5))}
              aria-label="Decrease master volume"
              className="border border-[#151916] px-1 py-[1px] font-bold hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer sm:px-1.5"
            >
              −
            </button>
            <span className="w-6 text-center font-bold sm:w-7">{masterVolume}%</span>
            <button
              type="button"
              onClick={() => onChangeMaster(Math.min(100, masterVolume + 5))}
              aria-label="Increase master volume"
              className="border border-[#151916] px-1 py-[1px] font-bold hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer sm:px-1.5"
            >
              +
            </button>
          </div>
        </div>

        {/* Bars */}
        <div className="flex items-center justify-between border-b border-[#151916]/25 pb-0.5 sm:pb-1">
          <span className="font-bold">BARS</span>
          <div className="flex items-center gap-1">
            {[1, 2, 4].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => onChangeBars(b)}
                aria-pressed={bars === b}
                className={`border border-[#151916] px-1.5 py-[1px] font-bold cursor-pointer ${
                  bars === b ? 'bg-[#151916] text-[#c2c8c0]' : 'hover:bg-[#151916]/15'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sound Kit Selector */}
      <div className="flex items-center justify-between border-b border-[#151916]/25 py-1">
        <span className="font-bold">KIT</span>
        <div className="flex items-center gap-1">
          {KITS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onChangeKit(k)}
              aria-pressed={kit === k}
              className={`border border-[#151916] px-1.5 py-[2px] text-[8px] font-bold cursor-pointer sm:px-2 sm:text-[8.5px] ${
                kit === k ? 'bg-[#151916] text-[#c2c8c0]' : 'hover:bg-[#151916]/15'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* Factory Groove Presets */}
      <div className="flex flex-col gap-0.5 py-0.5">
        <div className="flex items-center justify-between text-[8px] sm:text-[8.5px]">
          <span className="font-bold">PRESET</span>
          <span className="opacity-75">ACTIVE: {presetName}</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onLoadPreset(p.id)}
              className={`border border-[#151916] px-1 py-[3px] text-[7.5px] font-bold truncate cursor-pointer sm:py-1 sm:text-[8.5px] ${
                presetName === p.name
                  ? 'bg-[#151916] text-[#c2c8c0]'
                  : 'hover:bg-[#151916]/15'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Footer Actions: Record Take / Save Take WAV / Export Loop / Clear */}
      <div className="flex items-center justify-between gap-1 border-t border-[#151916]/45 pt-1">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleRecord}
            aria-pressed={isRecording}
            className={`border border-[#151916] px-1.5 py-[3px] text-[8px] font-bold cursor-pointer sm:px-2 sm:py-1 sm:text-[8.5px] ${
              isRecording ? 'bg-[#151916] text-[#c2c8c0]' : 'hover:bg-[#151916]/15'
            }`}
          >
            {isRecording ? '■ STOP' : '● REC'}
          </button>

          {recordedDuration !== null && !isRecording ? (
            <button
              type="button"
              onClick={onDownloadTake}
              className="border border-[#151916] bg-[#151916] px-1.5 py-[3px] text-[8px] font-bold text-[#c2c8c0] hover:opacity-85 cursor-pointer sm:px-2 sm:py-1 sm:text-[8.5px]"
            >
              {exportStatus || `SAVE WAV (${Math.round(recordedDuration)}s)`}
            </button>
          ) : (
            <button
              type="button"
              onClick={onExportWav}
              className="border border-[#151916] bg-[#151916] px-1.5 py-[3px] text-[8px] font-bold text-[#c2c8c0] hover:opacity-85 cursor-pointer sm:px-2 sm:py-1 sm:text-[8.5px]"
            >
              {exportStatus || 'EXPORT WAV'}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClearPattern}
          className="border border-[#151916] px-1.5 py-[3px] text-[8px] font-bold text-[#151916] hover:bg-[#151916] hover:text-[#c2c8c0] cursor-pointer sm:px-2 sm:py-1 sm:text-[8.5px]"
        >
          CLEAR
        </button>
      </div>
    </div>
  );
};
