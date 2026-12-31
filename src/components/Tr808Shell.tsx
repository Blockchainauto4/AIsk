import React, { useRef, useState } from 'react';
import {
  getTr808ActiveSteps,
  TR808_PRESETS,
  TR808_VOICE_META,
  Tr808RowId,
  Tr808State,
  Tr808VoiceId,
  Tr808VoiceParams,
} from '../core/tr808Logic';

interface RotaryKnobProps {
  value: number; // 0..100
  min?: number;
  max?: number;
  label: string;
  capColor?: 'orange' | 'silver' | 'white' | 'red';
  size?: 'sm' | 'md' | 'lg';
  defaultValue?: number;
  onChange: (value: number) => void;
}

const RotaryKnob: React.FC<RotaryKnobProps> = ({
  value,
  min = 0,
  max = 100,
  label,
  capColor = 'orange',
  size = 'sm',
  defaultValue,
  onChange,
}) => {
  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const startValRef = useRef(value);
  const [dragging, setDragging] = useState(false);

  const norm = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const angle = -135 + norm * 270;

  const capClass =
    capColor === 'orange'
      ? 'bg-[#e35c1e]'
      : capColor === 'red'
      ? 'bg-[#c92d20]'
      : capColor === 'white'
      ? 'bg-[#ece9dc]'
      : 'bg-[#a4a7aa]';

  const dim =
    size === 'lg'
      ? 'h-[56px] w-[56px]'
      : size === 'md'
      ? 'h-[36px] w-[36px]'
      : 'h-[26px] w-[26px]';

  const innerDim =
    size === 'lg'
      ? 'h-[36px] w-[36px]'
      : size === 'md'
      ? 'h-[20px] w-[20px]'
      : 'h-[12px] w-[12px]';

  return (
    <div className="flex flex-col items-center gap-0.5 select-none">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Math.round(value)}
        title={`${label}: ${Math.round(value)} (drag vertically or scroll)`}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          setDragging(true);
          startYRef.current = e.clientY;
          startValRef.current = value;
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const dy = startYRef.current - e.clientY;
          const range = max - min;
          const next = Math.max(min, Math.min(max, startValRef.current + (dy / 120) * range));
          onChange(Math.round(next));
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          setDragging(false);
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
          const dir = e.deltaY < 0 ? 1 : -1;
          onChange(Math.max(min, Math.min(max, value + dir * step)));
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(max, value + (size === 'lg' ? 1 : 4)));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(min, value - (size === 'lg' ? 1 : 4)));
          }
        }}
        className={`tr808-knob relative flex items-center justify-center rounded-full cursor-ns-resize ${dim} ${
          dragging ? 'ring-1 ring-[#e8c626]/70' : ''
        }`}
      >
        <div
          className="relative flex h-full w-full items-center justify-center rounded-full"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span
            className={`absolute top-[2px] h-[28%] w-[2px] rounded-full ${
              capColor === 'white' ? 'bg-[#181a1d]' : 'bg-[#f4f2e8]'
            }`}
          />
          <span className={`rounded-full ${innerDim} ${capClass} shadow-inner`} />
        </div>
      </div>
    </div>
  );
};

interface Tr808ShellProps {
  state: Tr808State;
  bpm: number;
  isPlaying: boolean;
  playheadStep: number;
  onChangeBpm: (bpm: number) => void;
  onTogglePlay: () => void;
  onSelectVoice: (row: Tr808RowId) => void;
  onAuditionVoice: (voiceId: Tr808VoiceId) => void;
  onToggleStep: (stepIndex: number) => void;
  onUpdateVoiceParam: (
    voiceId: Tr808VoiceId,
    param: keyof Tr808VoiceParams,
    value: number | boolean,
  ) => void;
  onChangeAccent: (val: number) => void;
  onChangeMaster: (val: number) => void;
  onSelectPattern: (idx: number) => void;
  onLoadPreset: (presetId: string) => void;
  onClearPattern: () => void;
}

function stepButtonColor(index: number): string {
  if (index < 4) return 'bg-[#d63d24] hover:bg-[#e14930]'; // Red
  if (index < 8) return 'bg-[#e67623] hover:bg-[#ef8230]'; // Orange
  if (index < 12) return 'bg-[#e8c626] hover:bg-[#f0cf35]'; // Yellow
  return 'bg-[#ece8d5] hover:bg-[#f5f2e4]'; // Cream-White
}

export const Tr808Shell: React.FC<Tr808ShellProps> = ({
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
  onChangeAccent,
  onChangeMaster,
  onSelectPattern,
  onLoadPreset,
  onClearPattern,
}) => {
  const activeSteps = getTr808ActiveSteps(state);
  const selectedRowSteps = activeSteps[state.selectedVoice] ?? [];

  return (
    <section
      className="tr808-chassis relative flex w-full max-w-[1000px] overflow-hidden rounded-[10px]"
      aria-label="TR-808 Rhythm Composer simulator"
      data-testid="tr808-shell"
    >
      {/* Left Matte Black End-Cheek */}
      <div className="tr808-cheek hidden w-[18px] shrink-0 sm:block" aria-hidden="true" />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Orange Accent Hairline */}
        <div className="h-[2px] w-full bg-gradient-to-r from-[#d9521b] via-[#e87228] to-[#b53e12]" />

        {/* Brand Title & Preset Row (always visible on mobile & desktop) */}
        <div className="flex flex-col gap-2 border-b border-white/15 px-3 pt-3 pb-2 sm:flex-row sm:items-end sm:justify-between sm:px-4">
          <div className="flex items-baseline justify-between gap-2 select-none sm:order-2 sm:justify-end sm:gap-2.5">
            <div className="flex items-baseline gap-2">
              <span className="font-sans text-[17px] font-semibold italic tracking-tight text-[#e05a22] leading-none sm:text-[19px]">
                Rhythm Composer
              </span>
              <span className="font-display text-[20px] font-extrabold tracking-[0.06em] text-[#efece2] leading-none sm:text-[22px]">
                TR-808
              </span>
            </div>
            <span className="hidden font-mono text-[8px] tracking-wider text-[#b7b6af] md:inline">
              Computer Controlled
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px] font-bold tracking-[0.08em] text-[#d6d4cc] sm:order-1 sm:gap-2">
            <span>PRESET</span>
            <div className="flex flex-wrap items-center gap-1">
              {TR808_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onLoadPreset(p.id)}
                  className={`cursor-pointer border px-1.5 py-[2px] text-[8.5px] font-bold transition-colors ${
                    state.presetName === p.name
                      ? 'border-[#e67623] bg-[#e67623] text-[#141517]'
                      : 'border-white/25 text-[#d6d4cc] hover:border-white/60'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Upper Dark Anodized Instrument Control Deck */}
        <div className="px-3 pt-2 pb-2.5 sm:px-4">
          <div className="mb-1 flex items-center justify-between font-mono text-[8px] font-bold tracking-wider text-[#9c9b93] sm:hidden">
            <span>VOICES &amp; KNOBS</span>
            <span>Swipe →</span>
          </div>
          <div className="overflow-x-auto pb-1">
            <div className="flex min-w-[780px] flex-col">
              {/* Main Knob Strips Row: TEMPO (left) + AC + 11 Voices + MASTER (right) */}
              <div className="flex items-stretch gap-1.5 pt-1">
                {/* Left Block: Big Vintage TEMPO Dial + Pattern Bank */}
                <div className="flex w-[98px] shrink-0 flex-col items-center justify-between border-r border-white/15 pr-2">
                  <div className="flex flex-col items-center gap-1">
                    <span className="font-mono text-[8px] font-bold tracking-widest text-[#d6d4cc]">
                      TEMPO
                    </span>
                    <RotaryKnob
                      value={bpm}
                      min={60}
                      max={200}
                      defaultValue={126}
                      label="TR-808 Tempo BPM"
                      capColor="silver"
                      size="lg"
                      onChange={onChangeBpm}
                    />
                    <span className="font-mono text-[11px] font-bold tabular-nums text-[#ece8d5]">
                      {bpm} BPM
                    </span>
                  </div>

                  {/* Pattern Bank Selector 1-4 */}
                  <div className="mt-1 flex w-full flex-col items-center gap-1">
                    <span className="font-mono text-[7px] font-bold tracking-wider text-[#a6a59e]">
                      RHYTHM
                    </span>
                    <div className="grid w-full grid-cols-4 gap-0.5">
                      {state.patterns.map((pat, idx) => (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => onSelectPattern(idx)}
                          aria-pressed={idx === state.activePatternIndex}
                          className={`cursor-pointer border py-[2px] font-mono text-[8.5px] font-bold ${
                            idx === state.activePatternIndex
                              ? 'border-[#e8c626] bg-[#e8c626] text-[#141517]'
                              : 'border-white/25 text-[#d6d4cc] hover:border-white/50'
                          }`}
                        >
                          {pat.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Accent Strip */}
                <div className="flex w-[44px] shrink-0 flex-col items-center justify-between border-r border-white/10 px-0.5">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="font-mono text-[6.5px] font-bold text-[#c4c3bb]">LEVEL</span>
                    <RotaryKnob
                      value={state.accentLevel}
                      defaultValue={65}
                      label="Accent level"
                      capColor="red"
                      onChange={onChangeAccent}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectVoice('ac')}
                    aria-pressed={state.selectedVoice === 'ac'}
                    className={`mt-1 w-full cursor-pointer border px-0.5 py-1 font-mono text-[9px] font-extrabold transition-colors ${
                      state.selectedVoice === 'ac'
                        ? 'border-[#e8c626] bg-[#e8c626] text-[#141517]'
                        : 'border-white/30 bg-[#ece8d5] text-[#18191b] hover:bg-white'
                    }`}
                  >
                    AC
                  </button>
                </div>

                {/* 11 Iconic TR-808 Instrument Strips */}
                <div className="grid flex-1 grid-cols-11 gap-1">
                  {TR808_VOICE_META.map((meta) => {
                    const vp = state.voices[meta.id];
                    const isSelected = state.selectedVoice === meta.id;
                    const activeLabel = vp.alt && meta.altLabel ? meta.altLabel : meta.shortLabel;
                    const hasActiveSteps = Boolean(activeSteps[meta.id]?.some(Boolean));

                    return (
                      <div
                        key={meta.id}
                        className="flex flex-col items-center justify-between border-r border-white/10 px-0.5 last:border-r-0"
                      >
                        {/* Top LEVEL knob (iconic orange cap) */}
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="font-mono text-[6.5px] font-bold text-[#c4c3bb]">
                            LEVEL
                          </span>
                          <RotaryKnob
                            value={vp.level}
                            defaultValue={76}
                            label={`${meta.label} level`}
                            capColor="orange"
                            onChange={(v) => onUpdateVoiceParam(meta.id, 'level', v)}
                          />
                        </div>

                        {/* Middle Tone / Tuning knob (consistent vertical slot) */}
                        <div className="flex h-[44px] flex-col items-center justify-center">
                          {meta.hasTone && (
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="font-mono text-[6px] font-bold text-[#a9a8a0]">
                                TONE
                              </span>
                              <RotaryKnob
                                value={vp.tone}
                                defaultValue={54}
                                label={`${meta.label} tone`}
                                capColor="white"
                                onChange={(v) => onUpdateVoiceParam(meta.id, 'tone', v)}
                              />
                            </div>
                          )}
                          {!meta.hasTone && meta.hasTuning && (
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="font-mono text-[6px] font-bold text-[#a9a8a0]">
                                TUNE
                              </span>
                              <RotaryKnob
                                value={vp.tuning}
                                defaultValue={50}
                                label={`${meta.label} tuning`}
                                capColor="white"
                                onChange={(v) => onUpdateVoiceParam(meta.id, 'tuning', v)}
                              />
                            </div>
                          )}
                        </div>

                        {/* Dedicated Alt Voice Selector Switch Row (LT/LC, MT/MC, HT/HC, RS/CL, CP/MA) */}
                        <div className="flex h-[18px] items-center justify-center">
                          {meta.altLabel && (
                            <button
                              type="button"
                              onClick={() => onUpdateVoiceParam(meta.id, 'alt', !vp.alt)}
                              className="cursor-pointer rounded-[2px] border border-white/25 bg-[#111214] px-1 py-[1px] font-mono text-[6.5px] font-bold text-[#e8c626] hover:border-white/60"
                              title={`Switch between ${meta.shortLabel} and ${meta.altLabel}`}
                            >
                              {meta.shortLabel}/{meta.altLabel}
                            </button>
                          )}
                        </div>

                        {/* Bottom Decay / Snappy knob */}
                        <div className="flex h-[42px] flex-col items-center justify-center">
                          {meta.hasDecay && (
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="font-mono text-[6px] font-bold text-[#a9a8a0]">
                                DECAY
                              </span>
                              <RotaryKnob
                                value={vp.decay}
                                defaultValue={62}
                                label={`${meta.label} decay`}
                                capColor="silver"
                                onChange={(v) => onUpdateVoiceParam(meta.id, 'decay', v)}
                              />
                            </div>
                          )}
                          {meta.hasSnappy && (
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="font-mono text-[6px] font-bold text-[#a9a8a0]">
                                SNAP
                              </span>
                              <RotaryKnob
                                value={vp.snappy}
                                defaultValue={62}
                                label={`${meta.label} snappy`}
                                capColor="silver"
                                onChange={(v) => onUpdateVoiceParam(meta.id, 'snappy', v)}
                              />
                            </div>
                          )}
                        </div>

                        {/* Iconic Cream Label Selector Strip */}
                        <button
                          type="button"
                          onClick={() => {
                            onSelectVoice(meta.id);
                            onAuditionVoice(meta.id);
                          }}
                          aria-pressed={isSelected}
                          aria-label={`Select ${meta.label} (${activeLabel})`}
                          className={`relative mt-1 w-full cursor-pointer border px-0.5 py-1 font-mono text-[9px] font-extrabold transition-colors ${
                            isSelected
                              ? 'border-[#e67623] bg-[#e67623] text-[#141517]'
                              : 'border-white/25 bg-[#ece8d5] text-[#18191b] hover:bg-white'
                          }`}
                        >
                          {activeLabel}
                          {hasActiveSteps && !isSelected && (
                            <span
                              className="absolute top-[2px] right-[2px] h-[3px] w-[3px] rounded-full bg-[#d63d24]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Right Master Volume Knob */}
                <div className="flex w-[64px] shrink-0 flex-col items-center justify-end border-l border-white/15 pl-2 pb-1">
                  <span className="mb-1 text-center font-mono text-[7px] font-bold leading-tight text-[#d6d4cc]">
                    MASTER
                    <br />
                    VOLUME
                  </span>
                  <RotaryKnob
                    value={state.masterVolume}
                    defaultValue={84}
                    label="TR-808 Master Volume"
                    capColor="silver"
                    size="md"
                    onChange={onChangeMaster}
                  />
                  <span className="mt-1 font-mono text-[9.5px] font-bold tabular-nums text-[#ece8d5]">
                    {state.masterVolume}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Brushed Aluminum Step Sequencer Sub-panel */}
        <div className="tr808-subpanel border-t border-black/50 px-3 pt-2 pb-3 sm:px-4">
          {/* Thin rhythm indicator strip */}
          <div className="mb-1.5 flex items-center justify-between px-1 font-mono text-[8.5px] font-bold text-[#1d1f21]">
            <span>
              STEP EDIT:{' '}
              <span className="rounded-[2px] bg-[#1d1f21] px-1.5 py-[1px] text-[#ece8d5]">
                {state.selectedVoice.toUpperCase()}
              </span>
            </span>
            <div className="hidden items-center gap-3 sm:flex">
              <span>1–4</span>
              <span>5–8</span>
              <span>9–12</span>
              <span>13–16</span>
            </div>
            <button
              type="button"
              onClick={onClearPattern}
              className="cursor-pointer rounded-[2px] border border-[#1d1f21]/50 px-1.5 py-[1px] text-[8px] font-bold text-[#1d1f21] hover:bg-[#1d1f21] hover:text-[#ece8d5]"
            >
              CLEAR
            </button>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch sm:gap-3">
            {/* Iconic Cream START / STOP Button (desktop left column) */}
            <button
              type="button"
              onClick={onTogglePlay}
              aria-pressed={isPlaying}
              className="tr808-cream-btn hidden w-[82px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-[3px] border border-[#5f5a46] px-1.5 py-2 text-[#1b1c1d] sm:flex"
            >
              <span
                className={`mb-1 h-[6px] w-[14px] rounded-[2px] ${
                  isPlaying ? 'tr808-led-on' : 'tr808-led-off'
                }`}
                aria-hidden="true"
              />
              <span className="font-mono text-[9px] font-extrabold leading-tight">
                START /
                <br />
                STOP
              </span>
            </button>

            {/* 16 Legendary Color-Coded Step Sequencer Keys (8x2 on mobile, 16x1 on sm+) */}
            <div
              className="grid flex-1 grid-cols-8 gap-[5px] sm:grid-cols-16 sm:gap-[6px]"
              role="group"
              aria-label={`TR-808 16-step sequence for ${state.selectedVoice.toUpperCase()}`}
            >
              {Array.from({ length: 16 }).map((_, idx) => {
                const active = Boolean(selectedRowSteps[idx]);
                const isHead = isPlaying && playheadStep === idx;

                return (
                  <div key={idx} className="flex flex-col items-center gap-0.5">
                    <span
                      className={`rounded-[2px] px-1 font-mono text-[8px] font-bold leading-none ${
                        isHead ? 'bg-[#181a1d] text-[#f5d061]' : 'text-[#1c1e20]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleStep(idx)}
                      aria-pressed={active}
                      aria-label={`${state.selectedVoice.toUpperCase()} step ${idx + 1}, ${
                        active ? 'on' : 'off'
                      }`}
                      className={`tr808-step-key relative flex h-[48px] w-full cursor-pointer flex-col items-center justify-between rounded-[3px] border border-black/35 pt-1.5 pb-1.5 sm:h-[56px] sm:pt-2 ${stepButtonColor(
                        idx,
                      )} ${isHead ? 'brightness-110 ring-2 ring-[#181a1d] ring-offset-1 ring-offset-[#a6a9aa]' : ''}`}
                    >
                      <span
                        className={`h-[7px] w-[7px] rounded-full border border-black/40 ${
                          active || isHead ? 'tr808-led-on' : 'tr808-led-off'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`h-[2px] w-[55%] rounded-full ${
                          active ? 'bg-black/50' : 'bg-black/15'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Iconic Cream TAP Button (desktop right column) */}
            <button
              type="button"
              onClick={() => {
                if (state.selectedVoice !== 'ac') {
                  onAuditionVoice(state.selectedVoice);
                }
              }}
              className="tr808-cream-btn hidden w-[66px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-[3px] border border-[#5f5a46] px-1.5 py-2 text-[#1b1c1d] sm:flex"
              title={`Tap to audition ${state.selectedVoice.toUpperCase()}`}
            >
              <span className="font-mono text-[10px] font-extrabold">TAP</span>
            </button>

            {/* Mobile Transport Row: START / STOP + TAP side-by-side */}
            <div className="grid grid-cols-2 gap-2 sm:hidden">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-pressed={isPlaying}
                className="tr808-cream-btn flex h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[3px] border border-[#5f5a46] px-3 text-[#1b1c1d]"
              >
                <span
                  className={`h-[6px] w-[14px] rounded-[2px] ${
                    isPlaying ? 'tr808-led-on' : 'tr808-led-off'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[10px] font-extrabold">START / STOP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (state.selectedVoice !== 'ac') {
                    onAuditionVoice(state.selectedVoice);
                  }
                }}
                className="tr808-cream-btn flex h-[44px] cursor-pointer items-center justify-center rounded-[3px] border border-[#5f5a46] px-3 font-mono text-[10px] font-extrabold text-[#1b1c1d]"
              >
                TAP ({state.selectedVoice.toUpperCase()})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Matte Black End-Cheek */}
      <div className="tr808-cheek hidden w-[18px] shrink-0 sm:block" aria-hidden="true" />
    </section>
  );
};
