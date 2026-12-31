import React, { useRef, useState } from 'react';
import {
  getR8ActiveParamValue,
  getR8ActivePattern,
  R8_PRESETS,
  R8_VOICE_META,
  R8EditMode,
  R8MainMode,
  R8ParamName,
  R8State,
  R8VoiceId,
} from '../core/r8Logic';

interface VerticalFaderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  unitLabel?: string;
  onChange: (value: number) => void;
}

const VerticalFader: React.FC<VerticalFaderProps> = ({
  label,
  value,
  min = 0,
  max = 100,
  unitLabel = '',
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [dragging, setDragging] = useState(false);

  const norm = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));

  const updateFromClientY = (clientY: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.height <= 0) return;
    const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    onChange(Math.round(min + ratio * (max - min)));
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <span className="font-mono text-[8.5px] font-bold tracking-[0.12em] text-[#d6d8da]">
        {label}
      </span>

      <div className="flex items-stretch gap-1.5">
        {/* Tick marks scale */}
        <div className="flex h-[96px] flex-col justify-between py-1" aria-hidden="true">
          {Array.from({ length: 9 }).map((_, idx) => (
            <span
              key={idx}
              className={`h-[1px] bg-[#9ea2a6]/65 ${idx % 4 === 0 ? 'w-[7px]' : 'w-[4px]'}`}
            />
          ))}
        </div>

        {/* Slotted vertical fader track */}
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={`R-8 ${label} slider`}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={Math.round(value)}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            draggingRef.current = true;
            setDragging(true);
            updateFromClientY(e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateFromClientY(e.clientY);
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
          onWheel={(e) => {
            e.preventDefault();
            const step = max - min <= 24 ? 1 : 3;
            onChange(Math.max(min, Math.min(max, value + (e.deltaY < 0 ? step : -step))));
          }}
          onKeyDown={(e) => {
            const step = max - min <= 24 ? 1 : 2;
            if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
              e.preventDefault();
              onChange(Math.min(max, value + step));
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
              e.preventDefault();
              onChange(Math.max(min, value - step));
            }
          }}
          className="r8-fader-track relative flex h-[96px] w-[26px] cursor-ns-resize justify-center rounded-[2px] py-2"
        >
          <span className="h-full w-[3px] rounded-full bg-black/90" aria-hidden="true" />
          <div
            className={`r8-fader-cap absolute left-[-4px] right-[-4px] flex h-[22px] items-center justify-center rounded-[2px] ${
              dragging ? 'ring-1 ring-[#9ba58a]' : ''
            }`}
            style={{ bottom: `calc(${norm * 100}% * 0.77)` }}
          >
            <span className="h-[2px] w-[72%] rounded-full bg-[#e6e8ea]" />
          </div>
        </div>

        {/* Right tick marks scale */}
        <div className="flex h-[96px] flex-col justify-between py-1" aria-hidden="true">
          {Array.from({ length: 9 }).map((_, idx) => (
            <span
              key={idx}
              className={`h-[1px] bg-[#9ea2a6]/65 ${idx % 4 === 0 ? 'w-[7px]' : 'w-[4px]'}`}
            />
          ))}
        </div>
      </div>

      <span className="font-mono text-[8.5px] font-bold tabular-nums text-[#b8bcc0]">
        {value}
        {unitLabel}
      </span>
    </div>
  );
};

interface R8ShellProps {
  state: R8State;
  bpm: number;
  isPlaying: boolean;
  playheadStep: number;
  currentBar: number;
  onChangeBpm: (bpm: number) => void;
  onTogglePlay: () => void;
  onSelectVoice: (voiceId: R8VoiceId) => void;
  onAuditionVoice: (voiceId: R8VoiceId) => void;
  onToggleStep: (voiceId: R8VoiceId, stepIdx: number) => void;
  onSetActiveParamValue: (value: number) => void;
  onSelectParam: (param: R8ParamName) => void;
  onSelectEditMode: (mode: R8EditMode) => void;
  onSelectMainMode: (mode: R8MainMode) => void;
  onSelectPattern: (index: number) => void;
  onChangeMaster: (value: number) => void;
  onToggleFlam: () => void;
  onToggleRoll: () => void;
  onToggleErase: () => void;
  onClearVoice: () => void;
  onClearPattern: () => void;
  onLoadPreset: (presetId: string) => void;
}

const PARAM_LABELS: Record<R8ParamName, string> = {
  pitch: 'PITCH',
  decay: 'DECAY',
  nuance: 'NUANCE',
  level: 'LEVEL',
};

const FEEL_PARAM_LABELS: Record<R8ParamName, string> = {
  pitch: 'SHIFT',
  decay: 'NUANCE',
  nuance: 'HUMAN',
  level: 'HUMAN',
};

export const R8Shell: React.FC<R8ShellProps> = ({
  state,
  bpm,
  isPlaying,
  playheadStep,
  currentBar,
  onChangeBpm,
  onTogglePlay,
  onSelectVoice,
  onAuditionVoice,
  onToggleStep,
  onSetActiveParamValue,
  onSelectParam,
  onSelectEditMode,
  onSelectMainMode,
  onSelectPattern,
  onChangeMaster,
  onToggleFlam,
  onToggleRoll,
  onToggleErase,
  onClearVoice,
  onClearPattern,
  onLoadPreset,
}) => {
  const [hitPad, setHitPad] = useState<R8VoiceId | null>(null);
  const pattern = getR8ActivePattern(state);
  const selectedMeta = R8_VOICE_META.find((m) => m.id === state.selectedVoice) ?? R8_VOICE_META[12];
  const activeParamVal = getR8ActiveParamValue(state);
  const isPitchParam = state.editMode !== 'FEEL' && state.activeParam === 'pitch';
  const paramLabel =
    state.editMode === 'FEEL' ? FEEL_PARAM_LABELS[state.activeParam] : PARAM_LABELS[state.activeParam];

  // Show selected voice + 3 iconic companion voices on the 4-row LCD step grid
  const companionIds: R8VoiceId[] = ['kick', 'snare', 'closedHh', 'clap'];
  const lcdVoiceIds: R8VoiceId[] = [
    state.selectedVoice,
    ...companionIds.filter((id) => id !== state.selectedVoice),
  ].slice(0, 4);

  const handlePadHit = (voiceId: R8VoiceId) => {
    setHitPad(voiceId);
    window.setTimeout(() => setHitPad((prev) => (prev === voiceId ? null : prev)), 110);
    if (state.eraseActive && state.selectedVoice === voiceId) {
      onClearVoice();
      return;
    }
    onSelectVoice(voiceId);
    onAuditionVoice(voiceId);
  };

  return (
    <section
      className="r8-chassis relative flex w-full max-w-[1000px] flex-col overflow-hidden rounded-[6px] border border-white/10"
      aria-label="Roland R-8 Human Rhythm Composer simulator"
      data-testid="r8-shell"
    >
      {/* Top Rear-Panel Silkscreen Reference Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#232629]/80 px-3 py-1 font-mono text-[6.5px] font-semibold tracking-[0.08em] text-[#a5a9ad] sm:px-4">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <span>PHONES</span>
          <span>L(MONO)</span>
          <span>R</span>
          <span className="hidden sm:inline">MIDI IN</span>
          <span className="hidden sm:inline">MIDI OUT</span>
          <span className="hidden sm:inline">MIDI THRU</span>
          <span className="hidden md:inline">SYNC OUT</span>
          <span className="hidden md:inline">START/STOP</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline">MEMORY CARD 1 (ROM)</span>
          <span className="hidden md:inline">MEMORY CARD 2 (RAM)</span>
          <span className="text-[#c5cbc0]">LCD CONTRAST</span>
        </div>
      </div>

      {/* Main Faceplate Body */}
      <div className="flex flex-col gap-3 p-3 sm:gap-3.5 sm:p-4">
        {/* UPPER SECTION: VALUE + VOLUME Sliders | Roland R-8 Bezel + Backlit LCD + Edit Mode Table */}
        <div className="flex flex-col gap-3 md:flex-row md:items-stretch md:gap-4">
          {/* Tall Vertical VALUE & VOLUME Sliders */}
          <div className="flex items-center justify-center gap-5 border-b border-white/10 pb-3 md:w-[144px] md:shrink-0 md:border-r md:border-b-0 md:pr-3 md:pb-0">
            <VerticalFader
              label="VALUE"
              value={activeParamVal}
              min={isPitchParam ? -12 : 0}
              max={isPitchParam ? 12 : 100}
              unitLabel={isPitchParam ? 'st' : ''}
              onChange={onSetActiveParamValue}
            />
            <VerticalFader
              label="VOLUME"
              value={state.masterVolume}
              min={0}
              max={100}
              unitLabel="%"
              onChange={onChangeMaster}
            />
          </div>

          {/* Dark Recessed Display Bezel */}
          <div className="flex flex-1 flex-col gap-2 rounded-[3px] border border-black/80 bg-[#141618] p-2.5 shadow-inner sm:p-3">
            {/* Bezel Header: Roland / HUMAN RHYTHM COMPOSER / R-8 */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-1.5 select-none">
              <span className="font-sans text-[15px] font-bold tracking-[0.04em] text-[#eaeced] sm:text-[17px]">
                Roland
              </span>
              <div className="flex items-center gap-2">
                <div className="text-right font-sans text-[7.5px] font-semibold leading-[1.05] tracking-[0.12em] text-[#d2d6d8]">
                  <div>HUMAN RHYTHM</div>
                  <div>COMPOSER</div>
                </div>
                <span className="font-display text-[24px] font-extrabold leading-none tracking-[0.04em] text-[#f0f2f2]">
                  R-8
                </span>
              </div>
            </div>

            {/* LCD Screen + Edit Mode Function Reference Card */}
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-stretch">
              {/* Wide Classic Greenish-Gray Monochrome LCD (interactive 4x16 grid!) */}
              <div className="r8-lcd flex flex-1 flex-col justify-between gap-1.5 rounded-[2px] p-2 font-mono text-[#171d14]">
                {/* LCD Top Status Line */}
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-b border-[#171d14]/25 pb-1 text-[8.5px] font-bold">
                  <div className="flex items-center gap-2">
                    <span>{state.mainMode}</span>
                    <span>{pattern.label}</span>
                    <span>
                      MEAS {String((currentBar % 4) + 1).padStart(3, '0')}:
                      {String(playheadStep + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{state.editMode}</span>
                    <span className="bg-[#171d14] px-1 text-[#9ba58a]">
                      {paramLabel}: {isPitchParam && activeParamVal > 0 ? `+${activeParamVal}` : activeParamVal}
                    </span>
                    <span>{bpm} BPM</span>
                  </div>
                </div>

                {/* Live 4-Row × 16-Step Matrix on the LCD */}
                <div className="flex flex-col gap-[3px]">
                  {lcdVoiceIds.map((vid) => {
                    const meta = R8_VOICE_META.find((m) => m.id === vid)!;
                    const row = pattern.steps[vid] ?? [];
                    const flamRow = pattern.flams[vid] ?? [];
                    const isSel = vid === state.selectedVoice;

                    return (
                      <div key={vid} className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectVoice(vid)}
                          className={`w-[58px] shrink-0 cursor-pointer truncate px-1 py-[1px] text-left text-[7.5px] font-extrabold ${
                            isSel ? 'bg-[#171d14] text-[#9ba58a]' : 'text-[#171d14] hover:bg-[#171d14]/15'
                          }`}
                        >
                          {meta.shortLabel}
                        </button>

                        <div className="grid flex-1 grid-cols-16 gap-[2px]">
                          {Array.from({ length: 16 }).map((_, sIdx) => {
                            const on = Boolean(row[sIdx]);
                            const isFlam = Boolean(flamRow[sIdx]);
                            const isHead = isPlaying && playheadStep === sIdx;
                            return (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => onToggleStep(vid, sIdx)}
                                aria-label={`${meta.shortLabel} step ${sIdx + 1}, ${on ? 'on' : 'off'}`}
                                aria-pressed={on}
                                className={`h-[14px] cursor-pointer rounded-[1px] border border-[#171d14]/35 transition-colors ${
                                  on
                                    ? isHead
                                      ? 'bg-[#171d14] ring-1 ring-white/80'
                                      : isFlam
                                      ? 'bg-[#171d14] outline outline-1 outline-[#171d14]/60'
                                      : 'bg-[#171d14]/88'
                                    : isHead
                                    ? 'bg-[#171d14]/45'
                                    : sIdx % 4 === 0
                                    ? 'bg-[#171d14]/14 hover:bg-[#171d14]/28'
                                    : 'bg-transparent hover:bg-[#171d14]/20'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* LCD Bottom Legend Bar */}
                <div className="flex items-center justify-between border-t border-[#171d14]/20 pt-0.5 text-[7.5px] font-bold opacity-85">
                  <span>
                    PAD {String(selectedMeta.padNumber).padStart(2, '0')}: {selectedMeta.shortLabel}
                  </span>
                  <span>
                    FEEL {state.feel.humanize}% · SHF {state.feel.timingShift}%
                    {state.flamActive ? ' · FLAM' : ''}
                    {state.rollActive ? ' · ROLL' : ''}
                    {state.eraseActive ? ' · ERASE' : ''}
                  </span>
                </div>
              </div>

              {/* Right Silkscreen EDIT MODE FUNCTION Table (matches photo) */}
              <div className="hidden w-[184px] shrink-0 flex-col rounded-[2px] border border-white/25 p-1.5 font-mono text-[6.5px] leading-[1.3] text-[#d8dcde] lg:flex">
                <div className="border-b border-white/20 pb-0.5 text-center text-[7px] font-bold tracking-wider">
                  EDIT MODE FUNCTION
                </div>
                <div className="mt-1 grid flex-1 grid-cols-3 gap-1">
                  <div>
                    <div className="font-bold text-white">SOUND</div>
                    <div>1 PITCH</div>
                    <div>2 DECAY</div>
                    <div>3 NUANCE</div>
                    <div>4 OUTPUT</div>
                    <div>5 COPY</div>
                    <div>6 INIT</div>
                  </div>
                  <div className="border-x border-white/15 px-1">
                    <div className="font-bold text-white">PERFORM</div>
                    <div>1 PITCH</div>
                    <div>2 DECAY</div>
                    <div>3 NUANCE</div>
                    <div>4 LEVEL</div>
                    <div>5 ALIGN</div>
                    <div>6 CLEAR</div>
                  </div>
                  <div>
                    <div className="font-bold text-white">FEEL</div>
                    <div>1 PATCH</div>
                    <div>2 HUMAN</div>
                    <div>3 SHIFT</div>
                    <div>4 NUANCE</div>
                    <div>5 COPY</div>
                    <div>6 CLEAR</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LOWER SECTION: Left Membrane Matrix + Center Tempo/Param Controls + Right 4x4 Velocity Pads */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[200px_138px_1fr] lg:items-start lg:gap-4">
          {/* Lower-Left Classic R-8 Membrane Button Bank */}
          <div className="order-2 flex flex-col gap-2.5 border-t border-white/10 pt-2.5 lg:order-none lg:border-t-0 lg:pt-0">
            {/* MODE row */}
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[7px] font-bold tracking-widest text-[#b5b9bd]">
                MODE
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(['SONG', 'PATTERN', 'MIDI'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={state.mainMode === m}
                    onClick={() => onSelectMainMode(m)}
                    className={`r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold ${
                      state.mainMode === m ? 'text-[#c3d9a8]' : 'text-[#d4d7d9] hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* EDIT row */}
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[7px] font-bold tracking-widest text-[#b5b9bd]">
                EDIT
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(['SOUND', 'PERFORM', 'FEEL'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={state.editMode === m}
                    onClick={() => onSelectEditMode(m)}
                    className={`r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold ${
                      state.editMode === m ? 'text-[#c3d9a8]' : 'text-[#d4d7d9] hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* PATTERN A-01 .. A-04 Bank */}
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[7px] font-bold tracking-widest text-[#b5b9bd]">
                PATTERN BANK
              </span>
              <div className="grid grid-cols-4 gap-1">
                {state.patterns.map((pat, idx) => (
                  <button
                    key={pat.id}
                    type="button"
                    aria-pressed={idx === state.activePatternIndex}
                    onClick={() => onSelectPattern(idx)}
                    className={`r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold ${
                      idx === state.activePatternIndex
                        ? 'text-[#c3d9a8]'
                        : 'text-[#d4d7d9] hover:text-white'
                    }`}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* PRESETS row */}
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[7px] font-bold tracking-widest text-[#b5b9bd]">
                PRESET CARD (ROM)
              </span>
              <div className="grid grid-cols-2 gap-1">
                {R8_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={state.presetName === p.name}
                    onClick={() => onLoadPreset(p.id)}
                    className={`r8-mem-btn cursor-pointer rounded-[2px] px-1 py-1.5 font-mono text-[7px] font-bold ${
                      state.presetName === p.name
                        ? 'text-[#c3d9a8]'
                        : 'text-[#cfd3d6] hover:text-white'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Clear Pattern / Voice utility row */}
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <button
                type="button"
                onClick={onClearVoice}
                className="r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold text-[#d4d7d9] hover:text-white"
              >
                CLR PAD
              </button>
              <button
                type="button"
                onClick={onClearPattern}
                className="r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold text-[#e6a49a] hover:text-white"
              >
                CLR PTN
              </button>
            </div>
          </div>

          {/* Center Column: TEMPO / LEVEL + Parameter Selector + Step/Decrement */}
          <div className="order-3 flex flex-col gap-2.5 border-t border-white/10 pt-2.5 lg:order-none lg:border-t-0 lg:pt-0">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[7px] font-bold tracking-widest text-[#b5b9bd]">
                TEMPO / PARAM
              </span>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => onChangeBpm(Math.max(60, bpm - 1))}
                  className="r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold text-[#d4d7d9] hover:text-white"
                >
                  BPM −
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBpm(Math.min(200, bpm + 1))}
                  className="r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold text-[#d4d7d9] hover:text-white"
                >
                  BPM +
                </button>
              </div>
            </div>

            {/* R-8 Parameter Select buttons (maps to VALUE fader!) */}
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[7px] font-bold tracking-widest text-[#b5b9bd]">
                PARAMETER
              </span>
              <div className="grid grid-cols-2 gap-1">
                {(['pitch', 'decay', 'nuance', 'level'] as const).map((param) => (
                  <button
                    key={param}
                    type="button"
                    aria-pressed={state.activeParam === param}
                    onClick={() => onSelectParam(param)}
                    className={`r8-mem-btn cursor-pointer rounded-[2px] py-1.5 font-mono text-[7.5px] font-bold ${
                      state.activeParam === param
                        ? 'text-[#c3d9a8]'
                        : 'text-[#d4d7d9] hover:text-white'
                    }`}
                  >
                    {state.editMode === 'FEEL' ? FEEL_PARAM_LABELS[param] : PARAM_LABELS[param]}
                  </button>
                ))}
              </div>
            </div>

            {/* -1/OFF & +1 Step Buttons */}
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[7px] font-bold tracking-widest text-[#b5b9bd]">
                VALUE STEP
              </span>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onSetActiveParamValue(activeParamVal - (isPitchParam ? 1 : 4))
                  }
                  className="r8-mem-btn cursor-pointer rounded-[2px] py-2 font-mono text-[8px] font-bold text-[#d4d7d9] hover:text-white"
                >
                  −1 / OFF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSetActiveParamValue(activeParamVal + (isPitchParam ? 1 : 4))
                  }
                  className="r8-mem-btn cursor-pointer rounded-[2px] py-2 font-mono text-[8px] font-bold text-[#d4d7d9] hover:text-white"
                >
                  +1
                </button>
              </div>
            </div>

            {/* Mini Feel Readout */}
            <div className="rounded-[2px] border border-white/12 bg-black/25 p-1.5 font-mono text-[7.5px] text-[#bfc4c8]">
              <div className="flex justify-between">
                <span>HUMANIZE</span>
                <span className="font-bold text-[#e6e9ec]">{state.feel.humanize}%</span>
              </div>
              <div className="mt-0.5 flex justify-between">
                <span>SHIFT</span>
                <span className="font-bold text-[#e6e9ec]">{state.feel.timingShift}%</span>
              </div>
              <div className="mt-0.5 flex justify-between">
                <span>SELECTED</span>
                <span className="font-bold text-[#c3d9a8]">{selectedMeta.shortLabel}</span>
              </div>
            </div>
          </div>

          {/* Right Iconic Pad Section: Left 5 Performance Pads + Right 4x4 Drum Velocity Pads */}
          <div className="order-1 flex flex-col gap-2 border-t border-white/10 pt-2.5 sm:flex-row sm:items-stretch sm:gap-3 lg:order-none lg:border-t-0 lg:pt-0">
            {/* Left Vertical Column: START/STOP, ROLL, FLAM, ERASE */}
            <div className="grid grid-cols-4 gap-1.5 sm:flex sm:w-[76px] sm:shrink-0 sm:flex-col sm:gap-2">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-pressed={isPlaying}
                className="r8-pad flex h-[48px] cursor-pointer flex-col items-center justify-center rounded-[3px] px-1 text-center sm:h-[54px]"
              >
                <span
                  className={`mb-1 h-[4px] w-[14px] rounded-full ${
                    isPlaying ? 'bg-[#98f26a] shadow-[0_0_8px_#7fe34d]' : 'bg-white/20'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[7px] font-bold leading-tight text-[#e2e5e8]">
                  START / STOP
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleRoll}
                aria-pressed={state.rollActive}
                className="r8-pad flex h-[48px] cursor-pointer flex-col items-center justify-center rounded-[3px] px-1 sm:h-[54px]"
              >
                <span
                  className={`mb-1 h-[4px] w-[12px] rounded-full ${
                    state.rollActive ? 'bg-[#f5b041] shadow-[0_0_6px_#f5b041]' : 'bg-white/15'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[7.5px] font-bold text-[#e2e5e8]">ROLL</span>
              </button>

              <button
                type="button"
                onClick={onToggleFlam}
                aria-pressed={state.flamActive}
                className="r8-pad flex h-[48px] cursor-pointer flex-col items-center justify-center rounded-[3px] px-1 sm:h-[54px]"
              >
                <span
                  className={`mb-1 h-[4px] w-[12px] rounded-full ${
                    state.flamActive ? 'bg-[#5dade2] shadow-[0_0_6px_#5dade2]' : 'bg-white/15'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[7.5px] font-bold text-[#e2e5e8]">FLAM</span>
              </button>

              <button
                type="button"
                onClick={onToggleErase}
                aria-pressed={state.eraseActive}
                className="r8-pad flex h-[48px] cursor-pointer flex-col items-center justify-center rounded-[3px] px-1 sm:h-[54px]"
              >
                <span
                  className={`mb-1 h-[4px] w-[12px] rounded-full ${
                    state.eraseActive ? 'bg-[#e74c3c] shadow-[0_0_6px_#e74c3c]' : 'bg-white/15'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono text-[7.5px] font-bold text-[#e2e5e8]">ERASE</span>
              </button>
            </div>

            {/* Right 4x4 Velocity Drum Pad Matrix (1..16 matching real R-8 photo) */}
            <div
              className="grid flex-1 grid-cols-4 gap-x-2 gap-y-1.5 sm:gap-x-3 sm:gap-y-2"
              role="group"
              aria-label="Roland R-8 16 velocity drum pads"
            >
              {R8_VOICE_META.map((meta) => {
                const isSelected = state.selectedVoice === meta.id;
                const isHit = hitPad === meta.id || (isPlaying && Boolean(pattern.steps[meta.id]?.[playheadStep]));

                return (
                  <div key={meta.id} className="flex flex-col gap-[2px]">
                    <div className="flex items-center justify-between px-0.5 font-mono text-[6.5px] font-bold leading-none sm:text-[7px]">
                      <span className="text-[#9fa4a9]">{meta.padNumber}</span>
                      <span
                        className={`truncate ${
                          isSelected ? 'text-[#c3d9a8]' : 'text-[#d8dcdf]'
                        }`}
                      >
                        {meta.shortLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-hit={isHit ? 'true' : 'false'}
                      aria-pressed={isSelected}
                      aria-label={`Pad ${meta.padNumber} ${meta.label}`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handlePadHit(meta.id);
                      }}
                      onClick={(e) => {
                        // Keyboard Enter/Space trigger
                        if (e.detail === 0) handlePadHit(meta.id);
                      }}
                      className={`r8-pad relative flex h-[48px] w-full cursor-pointer items-end justify-end rounded-[3px] p-1.5 sm:h-[54px] ${
                        isSelected
                          ? 'ring-1 ring-[#b5cf96]/85'
                          : isHit
                          ? 'ring-1 ring-white/45'
                          : ''
                      }`}
                    >
                      <span
                        className={`h-[4px] w-[4px] rounded-full ${
                          isHit
                            ? 'bg-[#b5f299] shadow-[0_0_6px_#9be67a]'
                            : isSelected
                            ? 'bg-[#9ba58a]'
                            : 'bg-white/10'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
