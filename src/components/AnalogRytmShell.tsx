import React, { useRef } from 'react';
import {
  AnalogRytmState,
  RYTM_PAD_ROWS,
  RYTM_PAGE_ENCODERS,
  RYTM_PAGES,
  RYTM_PRESETS,
  RYTM_VOICE_META,
  RytmPadMode,
  RytmPageId,
  RytmVoiceId,
} from '../core/analogRytmLogic';

interface RytmKnobProps {
  label: string;
  subLabel?: string;
  value: number;
  min: number;
  max: number;
  defaultVal: number;
  size?: 'sm' | 'md';
  onChange: (value: number) => void;
}

const RytmKnob: React.FC<RytmKnobProps> = ({
  label,
  subLabel,
  value,
  min,
  max,
  defaultVal,
  size = 'md',
  onChange,
}) => {
  const dragRef = useRef<{ active: boolean; y: number; start: number }>({
    active: false,
    y: 0,
    start: value,
  });

  const norm = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const angle = -135 + norm * 270;
  const dim = size === 'sm' ? 'h-[26px] w-[26px]' : 'h-[32px] w-[32px]';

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
        onDoubleClick={() => onChange(defaultVal)}
        onWheel={(e) => {
          e.preventDefault();
          const step = max - min <= 10 ? 1 : 3;
          onChange(Math.max(min, Math.min(max, value + (e.deltaY < 0 ? step : -step))));
        }}
        onKeyDown={(e) => {
          const step = max - min <= 10 ? 1 : 2;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(max, value + step));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(min, value - step));
          }
        }}
        className={`ot-knob relative flex cursor-ns-resize items-center justify-center rounded-full ${dim}`}
      >
        <div
          className="relative flex h-full w-full items-center justify-center rounded-full"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span className="absolute top-[2px] h-[28%] w-[2px] rounded-full bg-[#e8ecf0]" />
        </div>
      </div>
      {subLabel && (
        <span className="font-mono text-[6px] font-bold tracking-[0.06em] text-[#aeb4be]">
          {subLabel}
        </span>
      )}
    </div>
  );
};

interface AnalogRytmShellProps {
  state: AnalogRytmState;
  bpm: number;
  isPlaying: boolean;
  playheadStep: number;
  onChangeBpm: (bpm: number) => void;
  onTogglePlay: () => void;
  onSelectVoice: (voiceId: RytmVoiceId) => void;
  onAuditionVoice: (voiceId: RytmVoiceId) => void;
  onToggleMute: (voiceId: RytmVoiceId) => void;
  onSelectPage: (page: RytmPageId) => void;
  onSelectPadMode: (mode: RytmPadMode) => void;
  onUpdateEncoder: (voiceId: RytmVoiceId, key: string, value: number) => void;
  onToggleStep: (stepIdx: number) => void;
  onChangeQper: (value: number) => void;
  onChangeMainVolume: (value: number) => void;
  onToggleFill: () => void;
  onToggleRetrig: () => void;
  onToggleAccent: () => void;
  onToggleRecordArm: () => void;
  onSelectPattern: (idx: number) => void;
  onLoadPreset: (presetId: string) => void;
  onClearVoice: () => void;
}

const ENCODER_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export const AnalogRytmShell: React.FC<AnalogRytmShellProps> = ({
  state,
  bpm,
  isPlaying,
  playheadStep,
  onTogglePlay,
  onSelectVoice,
  onAuditionVoice,
  onToggleMute,
  onSelectPage,
  onSelectPadMode,
  onUpdateEncoder,
  onToggleStep,
  onChangeQper,
  onChangeMainVolume,
  onToggleFill,
  onToggleRetrig,
  onToggleAccent,
  onToggleRecordArm,
  onSelectPattern,
  onLoadPreset,
  onClearVoice,
}) => {
  const activePattern = state.patterns[state.activePatternIndex];
  const activeVoiceMeta =
    RYTM_VOICE_META.find((m) => m.id === state.selectedVoice) ?? RYTM_VOICE_META[0];
  const activeVoice = state.voices[state.selectedVoice];
  const activeSteps = activePattern?.steps[state.selectedVoice] ?? Array(16).fill(false);
  const encoders = RYTM_PAGE_ENCODERS[state.activePage];

  const handlePadPress = (voiceId: RytmVoiceId) => {
    if (state.padMode === 'MUTE') {
      onToggleMute(voiceId);
      return;
    }
    onSelectVoice(voiceId);
    onAuditionVoice(voiceId);
    if (isPlaying && state.recordArmed) {
      onToggleStep(playheadStep);
    }
  };

  return (
    <section
      className="rytm-chassis relative flex w-full max-w-[1000px] flex-col overflow-hidden rounded-[8px] border border-[#303238] text-[#dce0e6]"
      aria-label="Elektron Analog Rytm MKII simulator"
      data-testid="analog-rytm-shell"
    >
      {/* Top Rear-Jack Legend Strip + Elektron Monogram */}
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 sm:px-4">
        <div className="hidden items-center gap-3 font-mono text-[6px] tracking-[0.06em] text-[#8d939d] md:flex">
          <span>Main Out</span>
          <span>Ext In</span>
          <span>BD/SD</span>
          <span>RS/CP</span>
          <span>LT/MT/HT</span>
          <span>CH/OH</span>
          <span>MIDI In</span>
          <span>MIDI Out</span>
          <span>MIDI Thru</span>
          <span>USB</span>
        </div>
        <span className="font-mono text-[7px] font-bold tracking-[0.14em] text-[#dce0e6] md:hidden">
          ANALOG RYTM MKII
        </span>
        <svg
          width="16"
          height="14"
          viewBox="0 0 16 14"
          fill="none"
          className="text-[#eef1f5]"
          aria-hidden="true"
        >
          <path d="M1 1H15L12.5 13H1V1Z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4.5 9.5L11.5 4.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </div>

      {/* Main Deck */}
      <div className="flex flex-col gap-3 px-3 pt-2.5 pb-3 sm:px-4">
        {/* Top Row: Left Knobs + Mode | Center OLED | Right 8 Encoders (A-H) */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[270px_1fr_290px] lg:items-start">
          {/* LEFT: Main Volume + QPER Macro + Mode Strip + Kit Presets */}
          <div className="order-2 flex flex-col gap-2.5 lg:order-1">
            <div className="flex items-center justify-between gap-2">
              <RytmKnob
                label="Analog Rytm Main Volume"
                subLabel="MAIN VOL"
                value={state.mainVolume}
                min={0}
                max={100}
                defaultVal={86}
                size="sm"
                onChange={onChangeMainVolume}
              />
              <RytmKnob
                label="Analog Rytm Quick Perf Amount"
                subLabel="QPER"
                value={state.qperAmount}
                min={0}
                max={100}
                defaultVal={22}
                size="sm"
                onChange={onChangeQper}
              />
              <div className="flex items-center gap-1">
                {(['PLAY', 'MUTE', 'PERF'] as RytmPadMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onSelectPadMode(m)}
                    aria-pressed={state.padMode === m}
                    className={`ot-key cursor-pointer rounded-[2px] border px-2 py-1 font-mono text-[6.5px] font-bold ${
                      state.padMode === m
                        ? m === 'MUTE'
                          ? 'border-[#e9b93b] text-[#e9b93b]'
                          : 'border-[#ff6b57] text-[#ff8675]'
                        : 'border-black/80 text-[#b6bcc6]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Kit Presets */}
            <div className="grid grid-cols-2 gap-1">
              {RYTM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onLoadPreset(p.id)}
                  className={`ot-key cursor-pointer truncate rounded-[2px] border px-1.5 py-1 font-mono text-[6.5px] font-bold ${
                    state.kitName === p.kitName
                      ? 'border-[#ff6b57] text-white'
                      : 'border-black/80 text-[#a9b0ba] hover:text-white'
                  }`}
                >
                  {p.kitName}
                </button>
              ))}
            </div>
          </div>

          {/* CENTER: Iconic Analog Rytm OLED Display */}
          <div className="order-1 flex flex-col gap-1.5 lg:order-2">
            <div className="ot-oled flex flex-col justify-between rounded-[3px] px-2.5 py-2 font-mono">
              <div className="flex items-center justify-between border-b border-white/15 pb-1 text-[8px]">
                <span className="font-bold text-white">{state.kitName}</span>
                <span className="text-[#cbd2dc]">BPM:{bpm.toFixed(1)}</span>
              </div>

              {/* 2x4 Parameter Readout matching A-H Encoders */}
              <div className="my-1.5 grid grid-cols-4 gap-x-2 gap-y-2 py-0.5">
                {encoders.map((enc) => {
                  const val = activeVoice.params[enc.key] ?? enc.defaultVal;
                  const pct = Math.max(
                    0,
                    Math.min(100, ((val - enc.min) / (enc.max - enc.min || 1)) * 100),
                  );
                  return (
                    <div key={enc.key} className="flex flex-col items-center">
                      <span className="text-[6px] tracking-[0.05em] text-[#aeb6c2]">
                        {enc.label}
                      </span>
                      <div className="my-0.5 h-[3px] w-full overflow-hidden rounded-full bg-white/15">
                        <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[6.5px] font-bold leading-none text-white tabular-nums">
                        {val}
                        {enc.unit ?? ''}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-1 text-[6.5px]">
                <span className="font-bold text-white">
                  {activeVoiceMeta.shortLabel} {state.activePage}
                </span>
                <div className="flex flex-1 items-center gap-1">
                  <span className="text-[#9fa7b2]">QPER</span>
                  <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-[#ff7461]"
                      style={{ width: `${state.qperAmount}%` }}
                    />
                  </div>
                </div>
                <span className="rounded-[1px] bg-white px-1 font-extrabold text-black">
                  {activePattern?.label ?? 'A'}0{state.activePatternIndex + 1}
                </span>
              </div>
            </div>
            <div className="text-center font-sans text-[10px] font-bold tracking-[0.06em] text-[#e2e6ec] select-none">
              Analog Rytm <span className="font-normal text-[#9da3ad]">MKII</span>
            </div>
          </div>

          {/* RIGHT: 2x4 Data Encoders (A-H) + Page Select Keys */}
          <div className="order-3 flex flex-col gap-2">
            <div className="grid grid-cols-4 gap-x-2 gap-y-2 rounded-[4px] border border-white/8 bg-black/20 p-2">
              {encoders.map((enc, idx) => (
                <RytmKnob
                  key={enc.key}
                  label={`${activeVoiceMeta.shortLabel} ${enc.label}`}
                  subLabel={`${ENCODER_LETTERS[idx]} · ${enc.label}`}
                  value={activeVoice.params[enc.key] ?? enc.defaultVal}
                  min={enc.min}
                  max={enc.max}
                  defaultVal={enc.defaultVal}
                  size="sm"
                  onChange={(v) => onUpdateEncoder(state.selectedVoice, enc.key, v)}
                />
              ))}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {RYTM_PAGES.map((page) => {
                const active = state.activePage === page;
                return (
                  <button
                    key={page}
                    type="button"
                    onClick={() => onSelectPage(page)}
                    aria-pressed={active}
                    className={`ot-key cursor-pointer rounded-[2px] border py-1 font-mono text-[7px] font-extrabold ${
                      active
                        ? 'border-[#ff6b57] text-[#ff8472]'
                        : 'border-black/85 text-[#bfc5cf] hover:text-white'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Middle Performance Zone: 4x3 Backlit Velocity Pads + Pattern/Perf/Transport */}
        <div className="grid grid-cols-1 gap-3 border-y border-white/10 py-3 lg:grid-cols-[1.08fr_1fr] lg:items-center">
          {/* 12 Signature Glowing Velocity Pads (4x3 Matrix) */}
          <div className="flex flex-col gap-2">
            {RYTM_PAD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-4 gap-2 sm:gap-3">
                {row.map((voiceId) => {
                  const meta = RYTM_VOICE_META.find((m) => m.id === voiceId)!;
                  const isSel = state.selectedVoice === voiceId;
                  const muted = state.voices[voiceId].muted;
                  const isHit =
                    isPlaying && Boolean(activePattern?.steps[voiceId]?.[playheadStep]) && !muted;

                  return (
                    <div key={voiceId} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handlePadPress(voiceId)}
                        aria-pressed={isSel}
                        aria-label={`Analog Rytm pad ${meta.padNum} ${meta.label}${
                          muted ? ' muted' : ''
                        }`}
                        className={`flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[5px] sm:h-[60px] ${
                          muted
                            ? 'rytm-pad-muted'
                            : isSel
                            ? 'rytm-pad-selected'
                            : isHit
                            ? 'rytm-pad-lit'
                            : 'rytm-pad'
                        }`}
                      />
                      <span
                        className={`font-mono text-[6.5px] font-bold leading-none ${
                          muted
                            ? 'text-[#e9b93b]'
                            : isSel
                            ? 'text-[#ff8a78]'
                            : 'text-[#b5bcc6]'
                        }`}
                      >
                        {meta.padNum} {meta.shortLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Right Performance Bank: FUNC | Patterns A-D | Macros | Transport */}
          <div className="flex flex-col justify-between gap-2.5 lg:pl-3">
            {/* A-D Pattern Bank + FUNC */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between px-0.5 font-mono text-[6.5px] font-bold tracking-[0.12em] text-[#7c838f]">
                <span>FUNCTION</span>
                <span>PATTERN BANK</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleFill}
                  aria-pressed={state.fillActive}
                  className={`ot-key-func h-[34px] shrink-0 cursor-pointer rounded-[2px] border border-black/80 px-4 font-mono text-[7.5px] font-extrabold text-[#15171b] ${
                    state.fillActive ? 'ring-2 ring-[#e9b93b]' : ''
                  }`}
                >
                  FUNC
                </button>
                <div className="grid flex-1 grid-cols-4 gap-1.5">
                  {state.patterns.map((pat, idx) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => onSelectPattern(idx)}
                      aria-pressed={idx === state.activePatternIndex}
                      className={`ot-key flex h-[34px] w-full cursor-pointer flex-col items-center justify-center rounded-[2px] border font-mono text-[8px] font-extrabold ${
                        idx === state.activePatternIndex
                          ? 'border-[#ff6b57] text-[#ff8675]'
                          : 'border-black/85 text-[#cfd4dc]'
                      }`}
                    >
                      <span
                        className={`mb-0.5 h-[3px] w-[3px] rounded-full ${
                          idx === state.activePatternIndex ? 'bg-[#ff6b57]' : 'bg-[#464a52]'
                        }`}
                      />
                      {pat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* E-H Performance Toggle Row: RTRG | ACC | FILL | CLR */}
            <div className="flex flex-col gap-1">
              <span className="px-0.5 font-mono text-[6.5px] font-bold tracking-[0.12em] text-[#7c838f]">
                PERFORMANCE
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleRetrig}
                  aria-pressed={state.retrigOn}
                  className={`ot-key h-[30px] cursor-pointer rounded-[2px] border font-mono text-[7px] font-bold ${
                    state.retrigOn ? 'border-[#ff6b57] text-[#ff8675]' : 'border-black/85 text-[#c4cad3]'
                  }`}
                >
                  RTRG
                </button>
                <button
                  type="button"
                  onClick={onToggleAccent}
                  aria-pressed={state.accentOn}
                  className={`ot-key h-[30px] cursor-pointer rounded-[2px] border font-mono text-[7px] font-bold ${
                    state.accentOn ? 'border-[#e9b93b] text-[#e9b93b]' : 'border-black/85 text-[#c4cad3]'
                  }`}
                >
                  ACC
                </button>
                <button
                  type="button"
                  onClick={onToggleFill}
                  aria-pressed={state.fillActive}
                  className={`ot-key h-[30px] cursor-pointer rounded-[2px] border font-mono text-[7px] font-bold ${
                    state.fillActive ? 'border-[#49f076] text-[#66f58c]' : 'border-black/85 text-[#c4cad3]'
                  }`}
                >
                  FILL
                </button>
                <button
                  type="button"
                  onClick={onClearVoice}
                  className="ot-key h-[30px] cursor-pointer rounded-[2px] border border-black/85 font-mono text-[7px] font-bold text-[#c4cad3] hover:text-[#ff6b57]"
                >
                  CLR {activeVoiceMeta.shortLabel}
                </button>
              </div>
            </div>

            {/* Elektron Transport: ● REC | ▶ PLAY | ■ STOP */}
            <div className="flex flex-col items-center gap-1 pt-0.5">
              <span className="font-mono text-[6.5px] font-bold tracking-[0.12em] text-[#7c838f]">
                TRANSPORT
              </span>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onToggleRecordArm}
                  aria-pressed={state.recordArmed}
                  aria-label="Arm Analog Rytm live step recording"
                  className={`ot-key flex h-[38px] w-[52px] cursor-pointer items-center justify-center rounded-[3px] border ${
                    state.recordArmed ? 'border-[#ff4c3d]' : 'border-black/85'
                  }`}
                >
                  <span
                    className={`h-[12px] w-[12px] rounded-full border-2 ${
                    state.recordArmed ? 'border-[#ff5142] bg-[#ff5142]/40' : 'border-[#d64a3e]'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-pressed={isPlaying}
                aria-label={isPlaying ? 'Stop Analog Rytm' : 'Play Analog Rytm'}
                className={`ot-key flex h-[38px] w-[52px] cursor-pointer items-center justify-center rounded-[3px] border ${
                  isPlaying ? 'border-[#49f076]' : 'border-black/85'
                }`}
              >
                <span
                  className="ml-0.5 inline-block h-0 w-0 border-y-[6px] border-l-[10px] border-y-transparent"
                  style={{ borderLeftColor: isPlaying ? '#49f076' : '#8ed99f' }}
                />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) onTogglePlay();
                }}
                aria-label="Stop Analog Rytm playback"
                className="ot-key flex h-[38px] w-[52px] cursor-pointer items-center justify-center rounded-[3px] border border-black/85"
              >
                <span className="h-[10px] w-[10px] bg-[#d4d8df]" />
              </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 16 Backlit Step Trig Keys (1-16 with BD-CB legends) */}
        <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-16 sm:gap-[6px]">
          {Array.from({ length: 16 }).map((_, idx) => {
            const active = Boolean(activeSteps[idx]);
            const isHead = isPlaying && playheadStep === idx;
            const voiceLegend = RYTM_VOICE_META[idx];

            return (
              <div key={idx} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => onToggleStep(idx)}
                  aria-pressed={active}
                  aria-label={`Analog Rytm ${activeVoiceMeta.shortLabel} step ${idx + 1}, ${
                    active ? 'on' : 'off'
                  }`}
                  className={`ot-trig-key flex h-[40px] w-full cursor-pointer flex-col items-center justify-center rounded-[3px] border ${
                    isHead
                      ? 'border-[#49f076]'
                      : active
                      ? 'border-[#ff6b57]'
                      : 'border-[#16181c]'
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] font-bold leading-none ${
                      isHead
                        ? 'text-[#6cff91]'
                        : active
                        ? 'text-[#ff8a78]'
                        : 'text-[#9aa1ab]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span
                    className={`mt-1 h-[2px] w-[10px] rounded-full ${
                      active ? 'bg-[#ff7461]' : 'bg-[#3d4148]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <span
                  className={`font-mono text-[6px] font-bold leading-none ${
                    voiceLegend && state.selectedVoice === voiceLegend.id
                      ? 'text-[#ff8675]'
                      : 'text-[#7c828c]'
                  }`}
                >
                  {voiceLegend ? voiceLegend.shortLabel : '·'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
