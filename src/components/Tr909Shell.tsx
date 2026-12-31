import React, { useRef } from 'react';
import {
  getTr909ActiveSteps,
  TR909_PRESETS,
  TR909_VOICE_META,
  Tr909RowId,
  Tr909State,
  Tr909VoiceId,
  Tr909VoiceParams,
} from '../core/tr909Logic';

interface Knob909Props {
  label: string;
  value: number;
  min?: number;
  max?: number;
  size?: 'sm' | 'lg';
  defaultValue?: number;
  onChange: (value: number) => void;
}

const Knob909: React.FC<Knob909Props> = ({
  label,
  value,
  min = 0,
  max = 100,
  size = 'sm',
  defaultValue,
  onChange,
}) => {
  const dragRef = useRef<{ active: boolean; y: number; start: number }>({
    active: false,
    y: 0,
    start: value,
  });

  const norm = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const angle = -135 + norm * 270;
  const dim = size === 'lg' ? 'h-[44px] w-[44px]' : 'h-[25px] w-[25px]';

  return (
    <div className="flex flex-col items-center gap-0.5 select-none">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Math.round(value)}
        title={`${label}: ${Math.round(value)}`}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { active: true, y: e.clientY, start: value };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dy = dragRef.current.y - e.clientY;
          const next = Math.max(
            min,
            Math.min(max, dragRef.current.start + (dy / 110) * (max - min)),
          );
          onChange(Math.round(next));
        }}
        onPointerUp={(e) => {
          dragRef.current.active = false;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }}
        onDoubleClick={() => {
          if (typeof defaultValue === 'number') onChange(defaultValue);
        }}
        onWheel={(e) => {
          e.preventDefault();
          const step = size === 'lg' ? 2 : 4;
          onChange(Math.max(min, Math.min(max, value + (e.deltaY < 0 ? step : -step))));
        }}
        onKeyDown={(e) => {
          const step = size === 'lg' ? 1 : 4;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(max, value + step));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(min, value - step));
          }
        }}
        className={`tr909-knob relative flex cursor-ns-resize items-center justify-center rounded-full ${dim}`}
      >
        <div
          className="relative flex h-full w-full items-center justify-center rounded-full"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span className="absolute top-[2px] h-[30%] w-[2px] rounded-full bg-[#f4f6f8]" />
        </div>
      </div>
    </div>
  );
};

interface Tr909ShellProps {
  state: Tr909State;
  bpm: number;
  isPlaying: boolean;
  playheadStep: number;
  onChangeBpm: (bpm: number) => void;
  onTogglePlay: () => void;
  onSelectVoice: (row: Tr909RowId) => void;
  onAuditionVoice: (voiceId: Tr909VoiceId) => void;
  onToggleStep: (stepIndex: number) => void;
  onUpdateVoiceParam: (
    voiceId: Tr909VoiceId,
    param: keyof Tr909VoiceParams,
    value: number,
  ) => void;
  onChangeTotalAccent: (value: number) => void;
  onChangeMaster: (value: number) => void;
  onCycleShuffle: () => void;
  onToggleFlam: () => void;
  onSelectPattern: (index: number) => void;
  onLoadPreset: (presetId: string) => void;
  onClearPattern: () => void;
}

const STEP_VOICE_MAP: Array<{ step: number; row: Tr909RowId; label: string }> = [
  { step: 0, row: 'bd', label: 'BD' },
  { step: 1, row: 'sd', label: 'SD' },
  { step: 2, row: 'lt', label: 'LT' },
  { step: 3, row: 'mt', label: 'MT' },
  { step: 4, row: 'ht', label: 'HT' },
  { step: 5, row: 'rs', label: 'RS' },
  { step: 6, row: 'cp', label: 'CP' },
  { step: 7, row: 'ch', label: 'CH' },
  { step: 8, row: 'oh', label: 'OH' },
  { step: 9, row: 'cr', label: 'CR' },
  { step: 10, row: 'rd', label: 'RD' },
  { step: 11, row: 'ac', label: 'AC' },
];

export const Tr909Shell: React.FC<Tr909ShellProps> = ({
  state,
  bpm,
  isPlaying,
  playheadStep,
  onChangeBpm,
  onTogglePlay,
  onSelectVoice,
  onAuditionVoice,
  onToggleStep,
  onUpdateVoiceParam,
  onChangeTotalAccent,
  onChangeMaster,
  onCycleShuffle,
  onToggleFlam,
  onSelectPattern,
  onLoadPreset,
  onClearPattern,
}) => {
  const steps = getTr909ActiveSteps(state);
  const selectedRowSteps = steps[state.selectedVoice] ?? [];

  return (
    <section
      className="tr909-chassis relative flex w-full max-w-[1000px] overflow-hidden rounded-[8px] border border-[#b4b9bc]"
      aria-label="Roland TR-909 Rhythm Composer simulator"
      data-testid="tr909-shell"
    >
      {/* Left Matte Gray End-Cheek */}
      <div className="tr909-cheek hidden w-[18px] shrink-0 sm:block" aria-hidden="true" />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Branding Row */}
        <div className="flex flex-col gap-1 border-b border-[#3a5c7e]/35 px-3 pt-3 pb-2 sm:flex-row sm:items-end sm:justify-between sm:px-4">
          <div className="flex flex-col select-none">
            <span className="font-sans text-[11px] font-bold tracking-[0.06em] text-[#db7c32]">
              Roland
            </span>
            <span className="font-display text-[26px] font-black leading-none tracking-[0.04em] text-[#1d2b3b]">
              TR-909
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end sm:gap-1">
            <span className="font-sans text-[11px] font-extrabold tracking-[0.14em] text-[#283c52] select-none sm:text-[13px]">
              RHYTHM COMPOSER
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {TR909_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onLoadPreset(p.id)}
                  className={`cursor-pointer border px-1.5 py-[2px] font-mono text-[8px] font-bold transition-colors ${
                    state.presetName === p.name
                      ? 'border-[#335a82] bg-[#335a82] text-white'
                      : 'border-[#335a82]/40 bg-white/60 text-[#1d2e40] hover:bg-white'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Upper Knob Deck (Steel-blue TR-909 Instrument Group Bars) */}
        <div className="px-3 pt-2 pb-1.5 sm:px-4">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[8px] font-bold tracking-wider text-[#4f6275] sm:hidden">
            <span>VOICE KNOBS</span>
            <span>Swipe →</span>
          </div>
          <div className="overflow-x-auto pb-1">
            <div className="flex min-w-[780px] items-stretch gap-1.5">
              {/* Total Accent Strip */}
              <div className="flex w-[52px] shrink-0 flex-col justify-between border-r border-[#8d969d]/40 pr-1.5">
                <div className="bg-[#335a82] px-0.5 py-[2px] text-center font-mono text-[6px] font-bold text-white">
                  ACCENT
                </div>
                <div className="flex flex-1 flex-col items-center justify-center py-2">
                  <span className="mb-0.5 font-mono text-[6px] font-bold text-[#3b4752]">LEVEL</span>
                  <Knob909
                    value={state.totalAccent}
                    defaultValue={68}
                    label="TR-909 Total Accent"
                    onChange={onChangeTotalAccent}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onSelectVoice('ac')}
                  aria-pressed={state.selectedVoice === 'ac'}
                  className={`cursor-pointer border py-[3px] font-mono text-[8px] font-extrabold ${
                    state.selectedVoice === 'ac'
                      ? 'border-[#d66d20] bg-[#d66d20] text-white'
                      : 'border-[#5c6670]/50 bg-white/75 text-[#222a32] hover:bg-white'
                  }`}
                >
                  AC
                </button>
              </div>

              {/* 11 Iconic TR-909 Voice Strips */}
              <div className="grid flex-1 grid-cols-11 gap-1">
                {TR909_VOICE_META.map((meta) => {
                  const vp = state.voices[meta.id];
                  const isSel = state.selectedVoice === meta.id;
                  const hasSteps = Boolean(steps[meta.id]?.some(Boolean));

                  return (
                    <div
                      key={meta.id}
                      className="flex flex-col justify-between border-r border-[#8d969d]/35 pr-1 last:border-r-0"
                    >
                      <div className="truncate bg-[#335a82] px-0.5 py-[2px] text-center font-mono text-[6px] font-bold text-white">
                        {meta.shortLabel}
                      </div>

                      {/* Top row: TUNE or spacer */}
                      <div className="flex h-[38px] flex-col items-center justify-center">
                        {meta.hasTune && (
                          <>
                            <span className="font-mono text-[5.5px] font-bold text-[#3b4752]">
                              TUNE
                            </span>
                            <Knob909
                              value={vp.tune}
                              defaultValue={52}
                              label={`${meta.label} tune`}
                              onChange={(v) => onUpdateVoiceParam(meta.id, 'tune', v)}
                            />
                          </>
                        )}
                      </div>

                      {/* Middle row: LEVEL */}
                      <div className="flex h-[38px] flex-col items-center justify-center">
                        <span className="font-mono text-[5.5px] font-bold text-[#3b4752]">
                          LEVEL
                        </span>
                        <Knob909
                          value={vp.level}
                          defaultValue={74}
                          label={`${meta.label} level`}
                          onChange={(v) => onUpdateVoiceParam(meta.id, 'level', v)}
                        />
                      </div>

                      {/* Bottom row: ATTACK / TONE / SNAPPY / DECAY */}
                      <div className="flex h-[38px] flex-col items-center justify-center">
                        {meta.hasAttack && (
                          <>
                            <span className="font-mono text-[5.5px] font-bold text-[#3b4752]">
                              ATTACK
                            </span>
                            <Knob909
                              value={vp.attack}
                              defaultValue={66}
                              label={`${meta.label} attack`}
                              onChange={(v) => onUpdateVoiceParam(meta.id, 'attack', v)}
                            />
                          </>
                        )}
                        {meta.hasSnappy && (
                          <>
                            <span className="font-mono text-[5.5px] font-bold text-[#3b4752]">
                              SNAPPY
                            </span>
                            <Knob909
                              value={vp.snappy}
                              defaultValue={72}
                              label={`${meta.label} snappy`}
                              onChange={(v) => onUpdateVoiceParam(meta.id, 'snappy', v)}
                            />
                          </>
                        )}
                        {!meta.hasAttack && !meta.hasSnappy && meta.hasDecay && (
                          <>
                            <span className="font-mono text-[5.5px] font-bold text-[#3b4752]">
                              DECAY
                            </span>
                            <Knob909
                              value={vp.decay}
                              defaultValue={54}
                              label={`${meta.label} decay`}
                              onChange={(v) => onUpdateVoiceParam(meta.id, 'decay', v)}
                            />
                          </>
                        )}
                      </div>

                      {/* Voice Select Strip */}
                      <button
                        type="button"
                        onClick={() => {
                          onSelectVoice(meta.id);
                          onAuditionVoice(meta.id);
                        }}
                        aria-pressed={isSel}
                        aria-label={`Select TR-909 ${meta.label}`}
                        className={`relative mt-1 cursor-pointer border py-[3px] font-mono text-[8px] font-extrabold transition-colors ${
                          isSel
                            ? 'border-[#d66d20] bg-[#d66d20] text-white'
                            : 'border-[#5c6670]/50 bg-white/75 text-[#222a32] hover:bg-white'
                        }`}
                      >
                        {meta.shortLabel}
                        {hasSteps && !isSel && (
                          <span
                            className="absolute top-[2px] right-[2px] h-[3px] w-[3px] rounded-full bg-[#e02418]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Middle Transport, Red 7-Segment Tempo Display, Big Tempo Dial, Pattern Bank, Shuffle & Master Volume */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-y border-[#3a5c7e]/30 bg-[#d5d8d8]/65 px-3 py-2.5 sm:px-4">
          {/* START + STOP/CONT */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-pressed={isPlaying}
              className="tr909-step-key flex h-[38px] w-[54px] cursor-pointer flex-col items-center justify-center rounded-[2px] border border-[#80868b]"
            >
              <span
                className={`mb-1 h-[4px] w-[14px] rounded-[1px] ${
                  isPlaying ? 'tr909-led-bar-on' : 'tr909-led-bar-off'
                }`}
              />
              <span className="font-mono text-[7px] font-extrabold text-[#1e262e]">START</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isPlaying) onTogglePlay();
              }}
              className="tr909-step-key flex h-[38px] w-[54px] cursor-pointer flex-col items-center justify-center rounded-[2px] border border-[#80868b]"
            >
              <span className="font-mono text-[6.5px] font-extrabold leading-tight text-[#1e262e]">
                STOP /
                <br />
                CONT
              </span>
            </button>
          </div>

          {/* 3-Digit Red LED Display + Large Fluted TEMPO Dial */}
          <div className="flex items-center gap-2.5">
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-mono text-[6px] font-bold leading-none text-[#334456]">
                MEAS / TEMPO
              </span>
              <div className="tr909-led-display flex h-[34px] w-[68px] items-center justify-center rounded-[2px] font-mono text-[19px] font-bold tracking-[0.12em]">
                {String(bpm).padStart(3, '0')}
              </div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Knob909
                value={bpm}
                min={60}
                max={200}
                size="lg"
                defaultValue={128}
                label="TR-909 Tempo BPM"
                onChange={onChangeBpm}
              />
              <span className="font-mono text-[6px] font-bold leading-none text-[#334456]">
                TEMPO
              </span>
            </div>
          </div>

          {/* Pattern Play / Write Bank 1-4 + Shuffle/Flam + Clear */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 border-b-2 border-[#d66d20] pb-0.5">
              {state.patterns.map((pat, idx) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => onSelectPattern(idx)}
                  aria-pressed={idx === state.activePatternIndex}
                  className={`h-[26px] w-[26px] cursor-pointer border font-mono text-[9px] font-bold ${
                    idx === state.activePatternIndex
                      ? 'border-[#d66d20] bg-[#d66d20] text-white'
                      : 'border-[#7c8388] bg-white/75 text-[#222a32] hover:bg-white'
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onCycleShuffle}
              className="cursor-pointer border border-[#5f6b75] bg-white/75 px-2 py-1 font-mono text-[8px] font-bold text-[#1e2d3b] hover:bg-white"
            >
              SHFL {state.shuffle}
            </button>

            <button
              type="button"
              onClick={onToggleFlam}
              aria-pressed={state.flamOn}
              className={`cursor-pointer border px-2 py-1 font-mono text-[8px] font-bold ${
                state.flamOn
                  ? 'border-[#d66d20] bg-[#d66d20] text-white'
                  : 'border-[#5f6b75] bg-white/75 text-[#1e2d3b] hover:bg-white'
              }`}
            >
              FLAM
            </button>

            <button
              type="button"
              onClick={onClearPattern}
              className="cursor-pointer border border-[#963226]/60 bg-white/75 px-2 py-1 font-mono text-[8px] font-bold text-[#963226] hover:bg-[#963226] hover:text-white"
            >
              CLEAR
            </button>
          </div>

          {/* Large Master Volume Dial */}
          <div className="flex flex-col items-center gap-1">
            <Knob909
              value={state.masterVolume}
              size="lg"
              defaultValue={86}
              label="TR-909 Master Volume"
              onChange={onChangeMaster}
            />
            <span className="font-mono text-[6px] font-bold leading-none text-[#334456]">
              VOL {state.masterVolume}%
            </span>
          </div>
        </div>

        {/* Lower Signature 16-Step Sequencer Deck */}
        <div className="px-3 pt-2 pb-3 sm:px-4">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[8px] font-bold text-[#2b3f54]">
            <span>
              EDITING:{' '}
              <span className="rounded-[2px] bg-[#335a82] px-1.5 py-[1px] text-white">
                {state.selectedVoice.toUpperCase()}
              </span>
            </span>
            <span className="text-[#d66d20]">SHUFFLE {state.shuffle}/6</span>
          </div>

          <div
            className="mb-1 hidden grid-cols-16 gap-[5px] font-mono text-[6.5px] font-bold text-[#335a82] sm:grid"
            aria-hidden="true"
          >
            {['1–4', '5–8', '9–12', '13–16'].map((label) => (
              <div
                key={label}
                className="col-span-4 border-b border-[#335a82]/45 pb-[2px] text-center tracking-[0.1em]"
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-8 gap-x-1.5 gap-y-2 sm:grid-cols-16 sm:gap-x-[5px]">
            {Array.from({ length: 16 }).map((_, idx) => {
              const active = Boolean(selectedRowSteps[idx]);
              const isHead = isPlaying && playheadStep === idx;
              const selectLegend = STEP_VOICE_MAP.find((s) => s.step === idx);

              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleStep(idx)}
                    aria-pressed={active}
                    aria-label={`TR-909 ${state.selectedVoice.toUpperCase()} step ${idx + 1}, ${
                      active ? 'on' : 'off'
                    }`}
                    className={`tr909-step-key flex h-[48px] w-full cursor-pointer flex-col items-center justify-between rounded-[2px] border border-[#8e928f] pt-1.5 pb-1 sm:h-[54px] ${
                      isHead ? 'ring-2 ring-[#d66d20]' : ''
                    }`}
                  >
                    <span
                      className={`h-[5px] w-[14px] rounded-[1px] sm:w-[18px] ${
                        active || isHead ? 'tr909-led-bar-on' : 'tr909-led-bar-off'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[7.5px] font-bold text-[#2b343d]">
                      {idx + 1}
                    </span>
                  </button>
                  <span
                    className={`font-mono text-[6.5px] font-bold leading-none ${
                      selectLegend && state.selectedVoice === selectLegend.row
                        ? 'text-[#d66d20]'
                        : 'text-[#445464]'
                    }`}
                  >
                    {selectLegend ? selectLegend.label : '·'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Matte Gray End-Cheek */}
      <div className="tr909-cheek hidden w-[18px] shrink-0 sm:block" aria-hidden="true" />
    </section>
  );
};
