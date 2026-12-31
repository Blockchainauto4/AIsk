import React, { useRef } from 'react';
import {
  OCTATRACK_PAGE_ENCODERS,
  OCTATRACK_PAGES,
  OCTATRACK_PRESETS,
  OCTATRACK_SCENE_MODES,
  OCTATRACK_TRACK_META,
  OctatrackPageId,
  OctatrackState,
  OctatrackTrackId,
} from '../core/octatrackLogic';

interface OtEncoderProps {
  label: string;
  subLabel?: string;
  value: number;
  min: number;
  max: number;
  defaultVal: number;
  size?: 'sm' | 'md';
  onChange: (value: number) => void;
}

const OtEncoder: React.FC<OtEncoderProps> = ({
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
  const dim = size === 'sm' ? 'h-[28px] w-[28px]' : 'h-[34px] w-[34px]';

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
        <span className="font-mono text-[6px] font-bold tracking-[0.06em] text-[#b4b9c2]">
          {subLabel}
        </span>
      )}
    </div>
  );
};

interface OctatrackShellProps {
  state: OctatrackState;
  bpm: number;
  isPlaying: boolean;
  playheadStep: number;
  onChangeBpm: (bpm: number) => void;
  onTogglePlay: () => void;
  onSelectTrack: (trackIdx: number) => void;
  onAuditionTrack: (trackId: OctatrackTrackId) => void;
  onToggleMute: (trackId: OctatrackTrackId) => void;
  onSelectPage: (page: OctatrackPageId) => void;
  onUpdateEncoder: (trackId: OctatrackTrackId, key: string, value: number) => void;
  onToggleStep: (stepIdx: number) => void;
  onChangeCrossfader: (value: number) => void;
  onCycleSceneMode: () => void;
  onToggleRecordArm: () => void;
  onChangeMaster: (value: number) => void;
  onChangeHeadphones: (value: number) => void;
  onSelectPattern: (index: number) => void;
  onLoadPreset: (presetId: string) => void;
  onClearTrack: () => void;
}

export const OctatrackShell: React.FC<OctatrackShellProps> = ({
  state,
  bpm,
  isPlaying,
  playheadStep,
  onTogglePlay,
  onSelectTrack,
  onAuditionTrack,
  onToggleMute,
  onSelectPage,
  onUpdateEncoder,
  onToggleStep,
  onChangeCrossfader,
  onCycleSceneMode,
  onToggleRecordArm,
  onChangeMaster,
  onChangeHeadphones,
  onSelectPattern,
  onLoadPreset,
  onClearTrack,
}) => {
  const activeMeta = OCTATRACK_TRACK_META[state.selectedTrack] ?? OCTATRACK_TRACK_META[0];
  const activeTrack = state.tracks[activeMeta.id];
  const activePattern = state.patterns[state.activePatternIndex];
  const activeSteps = activePattern?.steps[activeMeta.id] ?? Array(16).fill(false);
  const encoders = OCTATRACK_PAGE_ENCODERS[state.activePage];

  const leftTracks = OCTATRACK_TRACK_META.slice(0, 4);
  const rightTracks = OCTATRACK_TRACK_META.slice(4, 8);

  const handleTrackPress = (idx: number, trackId: OctatrackTrackId) => {
    onSelectTrack(idx);
    onAuditionTrack(trackId);
    if (isPlaying && state.recordArmed) {
      onToggleStep(playheadStep);
    }
  };

  return (
    <section
      className="ot-chassis relative flex w-full max-w-[1000px] flex-col overflow-hidden rounded-[8px] border border-[#2d3036] text-[#d9dde3]"
      aria-label="Elektron Octatrack MKII simulator"
      data-testid="octatrack-shell"
    >
      {/* Top Rear-Jack Silkscreen Legend Strip + Card Status LED + Elektron Logo */}
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 sm:px-4">
        <div className="hidden items-center gap-3 font-mono text-[6px] tracking-[0.06em] text-[#8d939c] md:flex">
          <span>Main Out</span>
          <span>Cue Out</span>
          <span>Input A B</span>
          <span>Input C D</span>
          <span>MIDI In</span>
          <span>MIDI Out</span>
          <span>MIDI Thru</span>
          <span>Compact Flash</span>
          <span>USB</span>
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <span className="font-mono text-[7px] font-bold tracking-[0.14em] text-[#d8dde4]">
            OCTATRACK MKII
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-[5px] w-[5px] rounded-full ${
                isPlaying
                  ? 'bg-[#e9b93b] shadow-[0_0_6px_rgba(233,185,59,0.9)]'
                  : 'bg-[#947625]'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono text-[6px] text-[#9ea4ad]">Card Status</span>
          </div>
          {/* Minimal Elektron-style geometric monogram */}
          <svg
            width="16"
            height="14"
            viewBox="0 0 16 14"
            fill="none"
            className="text-[#e8ecf2]"
            aria-hidden="true"
          >
            <path d="M1 1H15L12.5 13H1V1Z" stroke="currentColor" strokeWidth="1.6" />
            <path d="M4.5 9.5L11.5 4.5" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </div>
      </div>

      {/* Main Faceplate Body */}
      <div className="flex flex-col gap-3 px-3 pt-2.5 pb-3 sm:px-4">
        {/* Upper Zone: Left Utility | Center T1-T4 + OLED + T5-T8 | Right Encoders */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[190px_1fr_250px] lg:items-start">
          {/* LEFT UTILITY SECTION */}
          <div className="order-2 flex flex-col gap-2 lg:order-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col items-center gap-1">
                <OtEncoder
                  label="Octatrack Headphones Volume"
                  subLabel="PHONES"
                  value={state.headphonesVol}
                  min={0}
                  max={100}
                  defaultVal={82}
                  size="sm"
                  onChange={onChangeHeadphones}
                />
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="font-mono text-[6px] tracking-[0.1em] text-[#868c95]">
                  A-B &nbsp; C-D &nbsp; -Int-
                </span>
                <div className="flex items-center gap-1">
                  {(['REC1', 'REC2', 'REC3'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={onToggleRecordArm}
                      className={`ot-key cursor-pointer rounded-[2px] border border-black/80 px-1.5 py-1 font-mono text-[6.5px] font-bold ${
                        state.recordArmed && r === 'REC1'
                          ? 'text-[#ff594d] ring-1 ring-[#ff4d40]/60'
                          : 'text-[#cfd4dc]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Presets row (compact matte keys) */}
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[6px] font-bold tracking-[0.1em] text-[#878d96]">
                PROJECT PRESETS
              </span>
              <div className="grid grid-cols-2 gap-1">
                {OCTATRACK_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLoadPreset(p.id)}
                    className={`ot-key cursor-pointer truncate rounded-[2px] border px-1.5 py-1 font-mono text-[7px] font-bold transition-colors ${
                      state.presetName === p.name
                        ? 'border-[#ff5142] text-white'
                        : 'border-black/80 text-[#b4bac4] hover:text-white'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CENTER: T1-T4 | OLED SCREEN | T5-T8 + SRC/AMP/LFO/FX1/FX2 */}
          <div className="order-1 flex flex-col gap-2 lg:order-2">
            <div className="flex items-stretch gap-2">
              {/* T1-T4 Column */}
              <div className="flex flex-col justify-between gap-1.5">
                {leftTracks.map((meta, idx) => {
                  const isSel = state.selectedTrack === idx;
                  const muted = state.tracks[meta.id].muted;
                  return (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => handleTrackPress(idx, meta.id)}
                      onDoubleClick={() => onToggleMute(meta.id)}
                      aria-pressed={isSel}
                      aria-label={`Select track ${meta.shortLabel} ${meta.sampleName}`}
                      className={`ot-key flex h-[30px] w-[34px] cursor-pointer flex-col items-center justify-center rounded-[2px] border ${
                        isSel
                          ? 'border-[#ff4c3d] text-[#ff6659] shadow-[0_0_8px_rgba(255,76,61,0.35)]'
                          : muted
                          ? 'border-[#e9b93b]/50 text-[#686d75]'
                          : 'border-black/85 text-[#cfd4dc] hover:text-white'
                      }`}
                    >
                      <span className="font-mono text-[8px] font-extrabold leading-none">
                        {meta.shortLabel}
                      </span>
                      <span
                        className={`mt-0.5 h-[2px] w-[10px] rounded-full ${
                          muted
                            ? 'bg-[#e9b93b]'
                            : activePattern?.steps[meta.id]?.[playheadStep] && isPlaying
                            ? 'bg-[#42e66d]'
                            : isSel
                            ? 'bg-[#ff4c3d]'
                            : 'bg-[#42464e]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Iconic Monochrome OLED Display */}
              <div className="ot-oled flex min-w-0 flex-1 flex-col justify-between rounded-[3px] px-2.5 py-2 font-mono">
                <div className="flex items-start justify-between gap-2 border-b border-white/15 pb-1">
                  <div className="flex flex-col">
                    <span className="text-[14px] font-bold leading-none tracking-[0.06em] text-white sm:text-[16px]">
                      {bpm.toFixed(1)}
                    </span>
                    <span className="mt-0.5 text-[7px] text-[#9ea6b2]">
                      {activePattern?.label ?? 'A01'} · {activeMeta.shortLabel} {activeMeta.sampleName}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="rounded-[2px] bg-white px-1 py-[1px] text-[7px] font-extrabold text-black">
                      {state.activePage}
                    </span>
                    <span className="mt-0.5 text-[6.5px] text-[#9ea6b2]">
                      {activeMeta.machine} {activeTrack.muted ? '· MUTED' : ''}
                    </span>
                  </div>
                </div>

                {/* Live 2x3 Parameter Readout Ring Grid */}
                <div className="my-1.5 grid grid-cols-3 gap-x-2.5 gap-y-2.5 py-0.5">
                  {encoders.map((enc) => {
                    const val = activeTrack.params[enc.key] ?? enc.defaultVal;
                    const pct = Math.max(0, Math.min(100, ((val - enc.min) / (enc.max - enc.min || 1)) * 100));
                    return (
                      <div key={enc.key} className="flex flex-col items-center">
                        <span className="text-[6px] tracking-[0.06em] text-[#aeb6c2]">
                          {enc.label}
                        </span>
                        <div className="relative my-0.5 h-[3px] w-full overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full bg-white"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[7px] font-bold leading-none text-white tabular-nums">
                          {val}
                          {enc.unit ?? ''}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Scene A <-> Scene B Crossfader Morph Bar + Micro Step Dots */}
                <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-1 text-[6.5px]">
                  <span className="font-bold text-[#ff7366]">A</span>
                  <div className="relative h-[4px] flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-gradient-to-r from-[#ff5a4c] to-[#e9b93b]"
                      style={{ width: `${state.crossfader}%` }}
                    />
                  </div>
                  <span className="truncate font-bold text-[#e9b93b]">
                    B · {state.sceneMode}
                  </span>
                </div>
              </div>

              {/* T5-T8 Column */}
              <div className="flex flex-col justify-between gap-1.5">
                {rightTracks.map((meta, offset) => {
                  const idx = offset + 4;
                  const isSel = state.selectedTrack === idx;
                  const muted = state.tracks[meta.id].muted;
                  return (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => handleTrackPress(idx, meta.id)}
                      onDoubleClick={() => onToggleMute(meta.id)}
                      aria-pressed={isSel}
                      aria-label={`Select track ${meta.shortLabel} ${meta.sampleName}`}
                      className={`ot-key flex h-[30px] w-[34px] cursor-pointer flex-col items-center justify-center rounded-[2px] border ${
                        isSel
                          ? 'border-[#ff4c3d] text-[#ff6659] shadow-[0_0_8px_rgba(255,76,61,0.35)]'
                          : muted
                          ? 'border-[#e9b93b]/50 text-[#686d75]'
                          : 'border-black/85 text-[#cfd4dc] hover:text-white'
                      }`}
                    >
                      <span className="font-mono text-[8px] font-extrabold leading-none">
                        {meta.shortLabel}
                      </span>
                      <span
                        className={`mt-0.5 h-[2px] w-[10px] rounded-full ${
                          muted
                            ? 'bg-[#e9b93b]'
                            : activePattern?.steps[meta.id]?.[playheadStep] && isPlaying
                            ? 'bg-[#42e66d]'
                            : isSel
                            ? 'bg-[#ff4c3d]'
                            : 'bg-[#42464e]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Octatrack MKII Branding + Parameter Page Keys (SRC / AMP / LFO / FX1 / FX2) */}
            <div className="flex flex-col items-center gap-1.5">
              <span className="font-sans text-[10px] font-bold tracking-[0.06em] text-[#e2e6ec] select-none">
                Octatrack <span className="font-normal text-[#9da3ad]">MKII</span>
              </span>
              <div className="grid w-full grid-cols-5 gap-1.5">
                {OCTATRACK_PAGES.map((page) => {
                  const active = state.activePage === page;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => onSelectPage(page)}
                      aria-pressed={active}
                      className={`ot-key cursor-pointer rounded-[2px] border py-1 font-mono text-[7.5px] font-extrabold tracking-[0.06em] transition-colors ${
                        active
                          ? 'border-[#ff4c3d] text-[#ff6c5f] shadow-[0_0_8px_rgba(255,76,61,0.3)]'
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

          {/* RIGHT DATA ENCODER MATRIX (Level + 2x3 A-F Encoders) */}
          <div className="order-3 flex items-center justify-between gap-2 rounded-[4px] border border-white/8 bg-black/20 p-2.5 lg:justify-start">
            <div className="flex flex-col items-center justify-between gap-3 border-r border-white/10 pr-2.5">
              <OtEncoder
                label="Octatrack Master Level"
                subLabel="LEVEL"
                value={state.masterVolume}
                min={0}
                max={100}
                defaultVal={84}
                onChange={onChangeMaster}
              />
              <button
                type="button"
                onClick={() => onToggleMute(activeMeta.id)}
                aria-pressed={activeTrack.muted}
                className={`ot-key cursor-pointer rounded-[2px] border px-2 py-1 font-mono text-[6.5px] font-bold ${
                  activeTrack.muted
                    ? 'border-[#e9b93b] text-[#e9b93b]'
                    : 'border-black/85 text-[#b8bec8]'
                }`}
              >
                {activeTrack.muted ? 'UNMUTE' : 'MUTE'}
              </button>
            </div>

            <div className="grid flex-1 grid-cols-3 gap-x-2 gap-y-2">
              {encoders.map((enc) => {
                const val = activeTrack.params[enc.key] ?? enc.defaultVal;
                return (
                  <OtEncoder
                    key={enc.key}
                    label={`${activeMeta.shortLabel} ${enc.label}`}
                    subLabel={enc.label}
                    value={val}
                    min={enc.min}
                    max={enc.max}
                    defaultVal={enc.defaultVal}
                    onChange={(v) => onUpdateEncoder(activeMeta.id, enc.key, v)}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Middle Performance Row: FUNC / Pattern / Clear | Transport | Scene A-B Crossfader */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-y border-white/10 py-2.5">
          {/* FUNC / PTN / CLEAR */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onCycleSceneMode}
              title={`Scene B Mode: ${state.sceneMode} (${OCTATRACK_SCENE_MODES.join(', ')})`}
              className="ot-key-func cursor-pointer rounded-[2px] border border-black/80 px-2.5 py-1.5 font-mono text-[7.5px] font-extrabold text-[#16181c]"
            >
              FUNC
            </button>
            <div className="flex items-center gap-0.5 rounded-[2px] border border-white/10 bg-black/30 p-0.5">
              {state.patterns.map((pat, idx) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => onSelectPattern(idx)}
                  aria-pressed={idx === state.activePatternIndex}
                  className={`cursor-pointer rounded-[1px] px-1.5 py-1 font-mono text-[7px] font-bold ${
                    idx === state.activePatternIndex
                      ? 'bg-[#ff4c3d] text-white'
                      : 'text-[#9ea5b0] hover:text-white'
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClearTrack}
              className="ot-key cursor-pointer rounded-[2px] border border-black/85 px-2 py-1.5 font-mono text-[7px] font-bold text-[#d4d8df] hover:text-[#ff6b5f]"
            >
              CLR {activeMeta.shortLabel}
            </button>
          </div>

          {/* Iconic Elektron Transport: ● REC | ▶ PLAY | ■ STOP */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleRecordArm}
              aria-pressed={state.recordArmed}
              aria-label="Arm Octatrack live step recording"
              className={`ot-key flex h-[32px] w-[38px] cursor-pointer items-center justify-center rounded-[2px] border ${
                state.recordArmed
                  ? 'border-[#ff4536] shadow-[0_0_10px_rgba(255,69,54,0.5)]'
                  : 'border-black/85'
              }`}
            >
              <span
                className={`h-[11px] w-[11px] rounded-full border-2 ${
                  state.recordArmed ? 'border-[#ff5142] bg-[#ff5142]/40' : 'border-[#d64a3e]'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-pressed={isPlaying}
              aria-label={isPlaying ? 'Stop Octatrack' : 'Play Octatrack'}
              className={`ot-key flex h-[32px] w-[40px] cursor-pointer items-center justify-center rounded-[2px] border ${
                isPlaying
                  ? 'border-[#44df6e] shadow-[0_0_10px_rgba(68,223,110,0.45)]'
                  : 'border-black/85'
              }`}
            >
              <span
                className="ml-0.5 inline-block h-0 w-0 border-y-[5.5px] border-l-[9px] border-y-transparent"
                style={{ borderLeftColor: isPlaying ? '#49f076' : '#8ed99f' }}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                if (isPlaying) onTogglePlay();
              }}
              aria-label="Stop Octatrack playback"
              className="ot-key flex h-[32px] w-[38px] cursor-pointer items-center justify-center rounded-[2px] border border-black/85"
            >
              <span className="h-[9px] w-[9px] bg-[#d4d8df]" />
            </button>
          </div>

          {/* Signature Performance Crossfader (Scene A ↔ Scene B) */}
          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
            <button
              type="button"
              onClick={() => onChangeCrossfader(0)}
              className={`ot-key cursor-pointer rounded-[2px] border px-2 py-1 font-mono text-[8px] font-extrabold ${
                state.crossfader < 20
                  ? 'border-[#ff5547] text-[#ff7366]'
                  : 'border-black/85 text-[#cfd4dc]'
              }`}
              title="Snap Crossfader to Scene A (Clean)"
            >
              A
            </button>

            <div className="flex flex-col items-center gap-2">
              <div className="ot-crossfader-rail relative flex h-[22px] w-[144px] items-center rounded-[3px] px-2.5 sm:w-[178px]">
                <div className="relative h-full w-full">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={state.crossfader}
                    onChange={(e) => onChangeCrossfader(Number(e.target.value))}
                    aria-label="Octatrack Scene A to B Crossfader"
                    className="absolute inset-0 z-10 h-full w-full cursor-ew-resize opacity-0"
                  />
                  <div
                    className="ot-crossfader-cap pointer-events-none absolute top-1/2 h-[28px] w-[16px] -translate-x-1/2 -translate-y-1/2 rounded-[2px]"
                    style={{ left: `${state.crossfader}%` }}
                  >
                    <span className="absolute inset-y-1 left-1/2 w-[1.5px] -translate-x-1/2 bg-[#23262c]" />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCycleSceneMode}
                className="cursor-pointer font-mono text-[6px] font-bold leading-none tracking-[0.06em] text-[#e9b93b] hover:underline"
              >
                {state.sceneMode} ({state.crossfader}%)
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChangeCrossfader(100)}
              className={`ot-key cursor-pointer rounded-[2px] border px-2 py-1 font-mono text-[8px] font-extrabold ${
                state.crossfader > 80
                  ? 'border-[#e9b93b] text-[#e9b93b]'
                  : 'border-black/85 text-[#cfd4dc]'
              }`}
              title={`Snap Crossfader to Scene B (${state.sceneMode})`}
            >
              B
            </button>
          </div>
        </div>

        {/* Bottom 16 Backlit Trig Keys (Track Trigs 1–8 / Sample Trigs 9–16) */}
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-16 sm:gap-[6px]">
            {Array.from({ length: 16 }).map((_, idx) => {
              const active = Boolean(activeSteps[idx]);
              const isHead = isPlaying && playheadStep === idx;
              const subTrack = `T${(idx % 8) + 1}`;

              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleStep(idx)}
                    aria-pressed={active}
                    aria-label={`Octatrack ${activeMeta.shortLabel} trig ${idx + 1}, ${
                      active ? 'on' : 'off'
                    }`}
                    className={`ot-trig-key flex h-[40px] w-full cursor-pointer flex-col items-center justify-center rounded-[3px] border ${
                      isHead
                        ? 'border-[#49f076] shadow-[0_0_10px_rgba(73,240,118,0.5)]'
                        : active
                        ? 'border-[#ff4c3d] shadow-[0_0_8px_rgba(255,76,61,0.4)]'
                        : 'border-[#16181c]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] font-bold leading-none ${
                        isHead
                          ? 'text-[#6cff91]'
                          : active
                          ? 'text-[#ff786b]'
                          : 'text-[#9aa1ab]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </button>
                  <span className="font-mono text-[6px] font-bold leading-none text-[#787f88]">
                    {subTrack}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="hidden grid-cols-2 gap-3 font-mono text-[6.5px] tracking-[0.12em] text-[#7c828c] sm:grid">
            <div className="border-t border-white/15 pt-0.5 text-center">Track Trigs</div>
            <div className="border-t border-white/15 pt-0.5 text-center">Sample/MIDI Trigs</div>
          </div>
        </div>
      </div>
    </section>
  );
};
