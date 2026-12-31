import React, { useRef, useState } from 'react';
import {
  MPC_PAD_DISPLAY_ORDER,
  MPC_PAD_META,
  MPC_PRESETS,
  Mpc3000State,
  MpcBankId,
  MpcPadParams,
} from '../core/mpc3000Logic';

interface MiniKnobProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  capColor?: 'gray' | 'orange';
  onChange: (value: number) => void;
}

const MiniKnob: React.FC<MiniKnobProps> = ({
  label,
  value,
  min = 0,
  max = 100,
  capColor = 'gray',
  onChange,
}) => {
  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const startValRef = useRef(value);
  const norm = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const angle = -135 + norm * 270;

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
          draggingRef.current = true;
          startYRef.current = e.clientY;
          startValRef.current = value;
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const dy = startYRef.current - e.clientY;
          const next = Math.max(min, Math.min(max, startValRef.current + (dy / 100) * (max - min)));
          onChange(Math.round(next));
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }}
        onWheel={(e) => {
          e.preventDefault();
          onChange(Math.max(min, Math.min(max, value + (e.deltaY < 0 ? 4 : -4))));
        }}
        className="relative flex h-[28px] w-[28px] cursor-ns-resize items-center justify-center rounded-full bg-gradient-to-b from-[#696b69] to-[#454745] shadow-[0_2px_4px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.28)]"
      >
        <div
          className="relative flex h-full w-full items-center justify-center rounded-full"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span
            className={`absolute top-[2px] h-[30%] w-[2px] rounded-full ${
              capColor === 'orange' ? 'bg-[#e35b32]' : 'bg-[#f4f2ec]'
            }`}
          />
          <span
            className={`h-[13px] w-[13px] rounded-full ${
              capColor === 'orange' ? 'bg-[#d9613a]' : 'bg-[#949693]'
            } shadow-inner`}
          />
        </div>
      </div>
      <span className="text-center font-sans text-[6.5px] font-bold leading-[1.05] text-[#4d4a43]">
        {label}
      </span>
    </div>
  );
};

interface Mpc3000ShellProps {
  state: Mpc3000State;
  bpm: number;
  isPlaying: boolean;
  playheadStep: number;
  currentBar: number;
  onChangeBpm: (bpm: number) => void;
  onTogglePlay: () => void;
  onSelectBank: (bank: MpcBankId) => void;
  onSelectPad: (padIndex: number) => void;
  onAuditionPad: (padIndex: number) => void;
  onToggleStep: (padIndex: number, stepIndex: number) => void;
  onToggleFullLevel: () => void;
  onToggle16Levels: () => void;
  onToggleOverdub: () => void;
  onToggleRecordArm: () => void;
  onToggleErase: () => void;
  onCycleSwing: () => void;
  onChangeNoteVariation: (val: number) => void;
  onChangeMaster: (val: number) => void;
  onChangeRecordGain: (val: number) => void;
  onChangeContrast: (val: number) => void;
  onUpdatePadParam: (padIndex: number, key: keyof MpcPadParams, val: number) => void;
  onLoadPreset: (presetId: string) => void;
  onClearPad: () => void;
  onClearBank: () => void;
}

export const Mpc3000Shell: React.FC<Mpc3000ShellProps> = ({
  state,
  bpm,
  isPlaying,
  playheadStep,
  currentBar,
  onChangeBpm,
  onTogglePlay,
  onSelectBank,
  onSelectPad,
  onAuditionPad,
  onToggleStep,
  onToggleFullLevel,
  onToggle16Levels,
  onToggleOverdub,
  onToggleRecordArm,
  onToggleErase,
  onCycleSwing,
  onChangeNoteVariation,
  onChangeMaster,
  onChangeRecordGain,
  onChangeContrast,
  onUpdatePadParam,
  onLoadPreset,
  onClearPad,
  onClearBank,
}) => {
  const [hitPad, setHitPad] = useState<number | null>(null);
  const [jogAngle, setJogAngle] = useState(0);
  const [activeSoftKey, setActiveSoftKey] = useState<number>(0);
  const jogDragRef = useRef<{ active: boolean; y: number; startBpm: number }>({
    active: false,
    y: 0,
    startBpm: bpm,
  });

  const bankSteps = state.steps[state.activeBank];
  const selectedMeta = MPC_PAD_META[state.selectedPad] ?? MPC_PAD_META[1];
  const selectedParams = state.pads[state.selectedPad] ?? { tune: 0, decay: 60, level: 85, filter: 85 };
  const selectedRow = bankSteps[state.selectedPad] ?? [];

  const handlePadHit = (padIndex: number) => {
    setHitPad(padIndex);
    window.setTimeout(() => setHitPad((prev) => (prev === padIndex ? null : prev)), 110);
    if (state.eraseMode) {
      onSelectPad(padIndex);
      onClearPad();
      return;
    }
    if (!state.sixteenLevels) {
      onSelectPad(padIndex);
    }
    onAuditionPad(padIndex);
    // Live overdub step recording while playing!
    if ((state.overdub || state.recordArmed) && isPlaying) {
      const target = state.sixteenLevels ? state.selectedPad : padIndex;
      if (!bankSteps[target]?.[playheadStep]) {
        onToggleStep(target, playheadStep);
      }
    }
  };

  // Soft keys control selected pad params or presets
  const handleSoftKey = (idx: number) => {
    setActiveSoftKey(idx);
    if (idx === 0) onUpdatePadParam(state.selectedPad, 'tune', selectedParams.tune === 0 ? 3 : 0);
    if (idx === 1) onUpdatePadParam(state.selectedPad, 'decay', selectedParams.decay > 70 ? 40 : 84);
    if (idx === 2) onCycleSwing();
    if (idx === 3) onClearPad();
  };

  const lcdBrightness = 0.72 + (state.contrast / 100) * 0.42;

  return (
    <section
      className="mpc-chassis relative flex w-full max-w-[1000px] flex-col overflow-hidden rounded-[10px] border border-[#aba698]"
      aria-label="AKAI MPC3000 MIDI Production Center simulator"
      data-testid="mpc3000-shell"
    >
      {/* Top Body Panel */}
      <div className="flex flex-col gap-3 p-3 sm:p-4">
        {/* UPPER ROW: Left Brand + Knobs + Pop-Up Blue LCD | Right Ventilation + Keypad + Jog */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.18fr_0.82fr] lg:gap-4">
          {/* Upper Left: Brand Header + Left Knobs + Iconic Pop-Up Blue LCD */}
          <div className="flex flex-col gap-2">
            {/* Brand Wordmark Row */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-1 select-none">
              <div className="flex items-baseline gap-2.5">
                <div className="flex flex-col leading-none">
                  <span className="font-display text-[22px] font-black tracking-[0.04em] text-[#b9281f]">
                    AKAI
                  </span>
                  <span className="-mt-0.5 font-sans text-[7.5px] font-semibold italic text-[#3a3832]">
                    professional
                  </span>
                </div>
                <span className="font-serif text-[13px] italic text-[#383630]">
                  Roger Linn
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <div className="hidden text-right font-sans text-[6.5px] font-bold leading-tight tracking-wider text-[#55524b] sm:block">
                  <div>INTEGRATED RHYTHM MACHINE</div>
                  <div>MIDI PRODUCTION CENTER</div>
                </div>
                <span className="font-display text-[26px] font-extrabold leading-none tracking-[0.02em] text-[#2c2b28]">
                  MPC3000
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
              {/* Left Vertical Utility Knobs */}
              <div className="flex items-center justify-around gap-2 rounded-[4px] border border-[#b4afa0]/60 bg-[#cecabd]/60 px-2 py-2 sm:w-[68px] sm:shrink-0 sm:flex-col sm:gap-2.5">
                <MiniKnob
                  label="STEREO VOL"
                  value={state.masterVolume}
                  onChange={onChangeMaster}
                />
                <MiniKnob
                  label="REC GAIN"
                  value={state.recordGain}
                  capColor="orange"
                  onChange={onChangeRecordGain}
                />
                <MiniKnob
                  label="CONTRAST"
                  value={state.contrast}
                  onChange={onChangeContrast}
                />
              </div>

              {/* Iconic Raised Cream Pop-Up Blue Backlit LCD + 4 Soft Keys */}
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="mpc-lcd-bezel rounded-[6px] p-2 sm:p-2.5">
                  <div
                    className="mpc-lcd flex flex-col gap-1.5 rounded-[3px] p-2 font-mono text-[9px] sm:p-2.5"
                    style={{ filter: `brightness(${lcdBrightness})` }}
                  >
                    {/* LCD Top Row */}
                    <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-white/25 pb-1 text-[8.5px] font-bold">
                      <span>
                        SQ:01 {state.presetName}
                      </span>
                      <span>
                        NOW {String((currentBar % 4) + 1).padStart(3, '0')}.
                        {String(Math.floor(playheadStep / 4) + 1).padStart(2, '0')}.
                        {String((playheadStep % 4) * 24).padStart(2, '0')}
                      </span>
                      <span>{bpm} BPM</span>
                    </div>

                    {/* LCD Middle Info */}
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[8px]">
                      <span>
                        PAD {String(selectedMeta.padNumber).padStart(2, '0')}:{' '}
                        <strong className="text-white">{selectedMeta.label}</strong>
                      </span>
                      <span>
                        BANK <strong>{state.activeBank}</strong> · SWING{' '}
                        <strong>{state.swing}%</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        {state.fullLevel && (
                          <span className="bg-white px-1 text-[7px] font-bold text-[#1d49a6]">
                            FULL
                          </span>
                        )}
                        {state.sixteenLevels && (
                          <span className="bg-white px-1 text-[7px] font-bold text-[#1d49a6]">
                            16LVL
                          </span>
                        )}
                        {(state.overdub || state.recordArmed) && (
                          <span className="bg-[#ff6a5b] px-1 text-[7px] font-bold text-white">
                            {state.overdub ? 'ODUB' : 'REC'}
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Live Clickable 16-Step Strip inside the Blue LCD */}
                    <div className="grid grid-cols-16 gap-[2px] py-0.5">
                      {Array.from({ length: 16 }).map((_, sIdx) => {
                        const on = Boolean(selectedRow[sIdx]);
                        const isHead = isPlaying && playheadStep === sIdx;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => onToggleStep(state.selectedPad, sIdx)}
                            aria-label={`${selectedMeta.label} step ${sIdx + 1}, ${on ? 'on' : 'off'}`}
                            aria-pressed={on}
                            className={`h-[14px] cursor-pointer rounded-[1px] border border-white/35 ${
                              on
                                ? isHead
                                  ? 'bg-white ring-1 ring-[#ffeb7a]'
                                  : 'bg-white/90'
                                : isHead
                                ? 'bg-white/45'
                                : sIdx % 4 === 0
                                ? 'bg-white/15 hover:bg-white/30'
                                : 'bg-transparent hover:bg-white/25'
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* LCD Bottom Soft-Key Function Labels */}
                    <div className="grid grid-cols-4 gap-1 border-t border-white/25 pt-1 text-center text-[7px] font-bold">
                      <span className={activeSoftKey === 0 ? 'bg-white text-[#1d49a6]' : ''}>
                        TUNE {selectedParams.tune >= 0 ? `+${selectedParams.tune}` : selectedParams.tune}
                      </span>
                      <span className={activeSoftKey === 1 ? 'bg-white text-[#1d49a6]' : ''}>
                        DCY {selectedParams.decay}
                      </span>
                      <span className={activeSoftKey === 2 ? 'bg-white text-[#1d49a6]' : ''}>
                        SWG {state.swing}%
                      </span>
                      <span>CLR PAD</span>
                    </div>
                  </div>
                </div>

                {/* 4 Physical Soft Keys Directly Under the Blue LCD */}
                <div className="grid grid-cols-4 gap-2 px-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <div key={idx} className="flex flex-col items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleSoftKey(idx)}
                        className="mpc-key-cream h-[12px] w-full cursor-pointer rounded-[2px] border border-[#969182]"
                        aria-label={`Soft key ${idx + 1}`}
                      />
                      <span className="font-sans text-[6px] font-bold text-[#4a4842]">
                        SOFT KEY {idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Upper Right: Cooling Louvers + Blue Numeric Keypad + Commands + Jog Wheel */}
          <div className="flex flex-col justify-between gap-2">
            {/* Iconic Vent Louvers */}
            <div className="hidden items-center justify-between gap-2 px-1 sm:flex" aria-hidden="true">
              <div className="grid flex-1 grid-cols-6 gap-1.5">
                {Array.from({ length: 18 }).map((_, i) => (
                  <span key={i} className="h-[3px] rounded-full bg-[#3c3b36]/75" />
                ))}
              </div>
              <span className="font-mono text-[6.5px] font-bold text-[#615d52]">
                MPC3000 • 40kHz 16-BIT
              </span>
            </div>

            {/* Keypad + Commands + Presets */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Teal-Blue Numeric Keypad */}
              <div className="flex flex-col gap-1">
                <span className="font-sans text-[6.5px] font-bold tracking-wider text-[#4d4a43]">
                  DATA ENTRY
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onChangeBpm(Math.max(60, Math.min(200, 80 + num * 8)))}
                      className="mpc-key-blue h-[18px] cursor-pointer rounded-[2px] font-mono text-[8px] font-bold text-white"
                      title={`Jump tempo to ${80 + num * 8} BPM`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onChangeBpm(Math.max(60, bpm - 1))}
                    className="mpc-key-cream h-[18px] cursor-pointer rounded-[2px] font-mono text-[8px] font-bold text-[#33322d]"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeBpm(Math.min(200, bpm + 1))}
                    className="mpc-key-cream h-[18px] cursor-pointer rounded-[2px] font-mono text-[8px] font-bold text-[#33322d]"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePlay()}
                    className="mpc-key-cream h-[18px] cursor-pointer rounded-[2px] font-mono text-[6.5px] font-bold text-[#33322d]"
                  >
                    ENT
                  </button>
                </div>
              </div>

              {/* Preset / Command Keys */}
              <div className="flex flex-col gap-1">
                <span className="font-sans text-[6.5px] font-bold tracking-wider text-[#4d4a43]">
                  PRESET / COMMANDS
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {MPC_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onLoadPreset(p.id)}
                      className={`mpc-key-cream h-[22px] cursor-pointer rounded-[2px] px-1 font-mono text-[6.5px] font-bold ${
                        state.presetName === p.name
                          ? 'ring-1 ring-[#1d49a6] text-[#1d49a6]'
                          : 'text-[#33322d]'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onClearBank}
                    className="mpc-key-cream col-span-2 h-[18px] cursor-pointer rounded-[2px] font-mono text-[6.5px] font-bold text-[#9c2b21]"
                  >
                    CLEAR BANK {state.activeBank}
                  </button>
                </div>
              </div>
            </div>

            {/* Brushed Silver DATA ENTRY Jog Wheel + Cursor Info */}
            <div className="flex items-center justify-between gap-3 rounded-[4px] border border-[#b4afa0]/60 bg-[#cecabd]/55 px-3 py-2">
              <div className="flex flex-col gap-0.5 font-mono text-[7.5px] text-[#45433c]">
                <span className="font-bold">DATA ENTRY</span>
                <span>Drag wheel: BPM</span>
                <span className="font-bold text-[#1d49a6]">{bpm} BPM</span>
              </div>

              <div
                role="slider"
                tabIndex={0}
                aria-label="MPC3000 Data Entry Jog Wheel (BPM)"
                aria-valuemin={60}
                aria-valuemax={200}
                aria-valuenow={bpm}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  jogDragRef.current = { active: true, y: e.clientY, startBpm: bpm };
                }}
                onPointerMove={(e) => {
                  if (!jogDragRef.current.active) return;
                  const dy = jogDragRef.current.y - e.clientY;
                  const delta = Math.round(dy / 4);
                  setJogAngle(delta * 10);
                  onChangeBpm(Math.max(60, Math.min(200, jogDragRef.current.startBpm + delta)));
                }}
                onPointerUp={(e) => {
                  jogDragRef.current.active = false;
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  const dir = e.deltaY < 0 ? 1 : -1;
                  setJogAngle((a) => a + dir * 18);
                  onChangeBpm(Math.max(60, Math.min(200, bpm + dir)));
                }}
                className="mpc-jog-wheel relative flex h-[54px] w-[54px] shrink-0 cursor-ns-resize items-center justify-center rounded-full border border-[#8e8f8c]"
                style={{ transform: `rotate(${jogAngle}deg)` }}
                title="Drag vertically or scroll to adjust BPM"
              >
                <span className="h-[10px] w-[10px] -translate-y-[14px] rounded-full bg-[#a8aaa7] shadow-inner" />
              </div>
            </div>
          </div>
        </div>

        {/* LOWER ROW: Left Bank/Full/16Lvl/NoteVar | Center 4x4 Gray Rubber Pads | Right RealTime + Transport */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[120px_1fr_256px] lg:items-end lg:gap-4">
          {/* Lower Left: PAD BANK (A-D), FULL LEVEL, 16 LEVELS, NOTE VARIATION Fader */}
          <div className="order-2 flex items-center justify-between gap-2 rounded-[4px] border border-[#b4afa0]/65 bg-[#cecabd]/55 p-2 lg:order-none lg:flex-col lg:items-stretch">
            {/* Pad Bank A-D */}
            <div className="flex flex-col gap-1">
              <span className="text-center font-sans text-[6.5px] font-bold tracking-wider text-[#46443e]">
                PAD BANK
              </span>
              <div className="grid grid-cols-4 gap-1 lg:grid-cols-2">
                {(['A', 'B', 'C', 'D'] as const).map((bank) => {
                  const active = state.activeBank === bank;
                  return (
                    <button
                      key={bank}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectBank(bank)}
                      className="mpc-key-cream flex h-[22px] cursor-pointer items-center justify-center gap-1 rounded-[2px] font-mono text-[8px] font-bold text-[#2f2e29]"
                    >
                      <span
                        className={`h-[4px] w-[4px] rounded-full ${
                          active ? 'bg-[#d62c1a] shadow-[0_0_5px_#ff412c]' : 'bg-[#7d796f]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{bank}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* FULL LEVEL & 16 LEVELS */}
            <div className="flex gap-1.5 lg:flex-col">
              <button
                type="button"
                aria-pressed={state.fullLevel}
                onClick={onToggleFullLevel}
                className="mpc-key-cream flex h-[24px] cursor-pointer items-center justify-center gap-1.5 rounded-[2px] px-2 font-sans text-[6.5px] font-extrabold text-[#2f2e29]"
              >
                <span
                  className={`h-[4px] w-[4px] rounded-full ${
                    state.fullLevel ? 'bg-[#d62c1a] shadow-[0_0_5px_#ff412c]' : 'bg-[#7d796f]'
                  }`}
                  aria-hidden="true"
                />
                <span>FULL LVL</span>
              </button>

              <button
                type="button"
                aria-pressed={state.sixteenLevels}
                onClick={onToggle16Levels}
                className="mpc-key-cream flex h-[24px] cursor-pointer items-center justify-center gap-1.5 rounded-[2px] px-2 font-sans text-[6.5px] font-extrabold text-[#2f2e29]"
              >
                <span
                  className={`h-[4px] w-[4px] rounded-full ${
                    state.sixteenLevels ? 'bg-[#d62c1a] shadow-[0_0_5px_#ff412c]' : 'bg-[#7d796f]'
                  }`}
                  aria-hidden="true"
                />
                <span>16 LVLS</span>
              </button>
            </div>

            {/* NOTE VARIATION Vertical Slider */}
            <div className="hidden flex-col items-center gap-1 pt-1 lg:flex">
              <span className="text-center font-sans text-[6px] font-bold leading-tight text-[#46443e]">
                NOTE
                <br />
                VARIATION
              </span>
              <input
                type="range"
                min={-10}
                max={10}
                step={1}
                value={state.noteVariation}
                aria-label="MPC3000 Note Variation slider"
                onChange={(e) => onChangeNoteVariation(Number(e.target.value))}
                className="h-[18px] w-[86px] cursor-pointer accent-[#3b3933]"
              />
              <span className="font-mono text-[8px] font-bold text-[#3a3833]">
                {state.noteVariation >= 0 ? `+${state.noteVariation}` : state.noteVariation}
              </span>
            </div>
          </div>

          {/* Center Iconic 4x4 Gray Rubber Drum Pads (Bottom-up 1..16 inside dark slate well) */}
          <div className="order-1 mpc-pad-well rounded-[6px] p-2.5 sm:p-3 lg:order-none">
            <div
              className="grid grid-cols-4 gap-x-2.5 gap-y-2 sm:gap-x-3 sm:gap-y-2.5"
              role="group"
              aria-label={`MPC3000 16 pads, bank ${state.activeBank}`}
            >
              {MPC_PAD_DISPLAY_ORDER.map((padIdx) => {
                const meta = MPC_PAD_META[padIdx];
                const isSelected = !state.sixteenLevels && state.selectedPad === padIdx;
                const isPlayingHit =
                  isPlaying && Boolean(bankSteps[padIdx]?.[playheadStep]);
                const isHit = hitPad === padIdx || isPlayingHit;

                return (
                  <div key={padIdx} className="flex flex-col gap-[2px]">
                    <div className="flex items-center justify-between px-0.5 font-sans text-[6px] font-bold leading-none text-[#e5e7e6] sm:text-[6.5px]">
                      <span className="truncate">
                        {state.sixteenLevels ? `LVL ${padIdx + 1}` : meta.label}
                      </span>
                      <span className="opacity-75">{meta.padNumber}</span>
                    </div>
                    <button
                      type="button"
                      data-hit={isHit ? 'true' : 'false'}
                      aria-pressed={isSelected}
                      aria-label={`MPC Pad ${meta.padNumber} ${meta.label}`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handlePadHit(padIdx);
                      }}
                      onClick={(e) => {
                        if (e.detail === 0) handlePadHit(padIdx);
                      }}
                      className={`mpc-pad flex h-[48px] w-full cursor-pointer items-end justify-end rounded-[3px] p-1 sm:h-[56px] ${
                        isSelected
                          ? 'ring-2 ring-[#f5d061]/90'
                          : isHit
                          ? 'ring-2 ring-white/80'
                          : ''
                      }`}
                    >
                      {bankSteps[padIdx]?.some(Boolean) && (
                        <span
                          className={`h-[4px] w-[4px] rounded-full ${
                            isPlayingHit ? 'bg-[#ff5e4d] shadow-[0_0_5px_#ff5e4d]' : 'bg-white/45'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lower Right: REAL TIME + Legendary Red REC / OVER DUB / STOP / PLAY / PLAY START Transport */}
          <div className="order-3 flex flex-col gap-3 rounded-[4px] border border-[#b4afa0]/65 bg-[#cecabd]/55 p-2.5 lg:order-none">
            {/* REAL TIME keys */}
            <div className="flex flex-col gap-1">
              <span className="font-sans text-[6.5px] font-bold tracking-wider text-[#46443e]">
                REAL TIME
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  aria-pressed={state.eraseMode}
                  onClick={onToggleErase}
                  className={`mpc-key-cream h-[28px] cursor-pointer rounded-[2px] font-sans text-[6.5px] font-extrabold ${
                    state.eraseMode ? 'ring-1 ring-[#b9281f] text-[#b9281f]' : 'text-[#2f2e29]'
                  }`}
                >
                  ERASE
                </button>
                <button
                  type="button"
                  onClick={onCycleSwing}
                  className="mpc-key-cream h-[28px] cursor-pointer rounded-[2px] px-0.5 font-sans text-[6px] font-extrabold leading-tight text-[#2f2e29]"
                  title="Cycle classic MPC3000 swing percentage"
                >
                  TIMING
                  <br />
                  {state.swing}%
                </button>
                <button
                  type="button"
                  onClick={() => onAuditionPad(state.selectedPad)}
                  className="mpc-key-cream h-[28px] cursor-pointer rounded-[2px] font-sans text-[6px] font-extrabold leading-tight text-[#2f2e29]"
                >
                  TAP
                  <br />
                  TEMPO
                </button>
                <button
                  type="button"
                  onClick={() => onClearPad()}
                  className="mpc-key-cream h-[28px] cursor-pointer rounded-[2px] font-sans text-[6px] font-extrabold leading-tight text-[#2f2e29]"
                >
                  MAIN
                  <br />
                  CLR
                </button>
              </div>
            </div>

            {/* PLAY / REC Transport Row */}
            <div className="flex flex-col gap-1">
              <span className="font-sans text-[6.5px] font-bold tracking-wider text-[#46443e]">
                PLAY / REC
              </span>
              <div className="grid grid-cols-5 gap-1">
                <button
                  type="button"
                  aria-pressed={state.recordArmed}
                  onClick={onToggleRecordArm}
                  className={`mpc-key-red flex h-[34px] cursor-pointer flex-col items-center justify-center rounded-[2px] font-sans text-[6.5px] font-extrabold text-white ${
                    state.recordArmed ? 'ring-2 ring-white/85' : ''
                  }`}
                >
                  <span>REC</span>
                </button>

                <button
                  type="button"
                  aria-pressed={state.overdub}
                  onClick={onToggleOverdub}
                  className={`mpc-key-red flex h-[34px] cursor-pointer flex-col items-center justify-center rounded-[2px] font-sans text-[6px] font-extrabold leading-tight text-white ${
                    state.overdub ? 'ring-2 ring-white/85' : ''
                  }`}
                >
                  <span>OVER</span>
                  <span>DUB</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) onTogglePlay();
                  }}
                  className="mpc-key-cream flex h-[34px] cursor-pointer items-center justify-center rounded-[2px] font-sans text-[6.5px] font-extrabold text-[#2e2d28]"
                >
                  STOP
                </button>

                <button
                  type="button"
                  aria-pressed={isPlaying}
                  onClick={onTogglePlay}
                  className={`mpc-key-cream flex h-[34px] cursor-pointer flex-col items-center justify-center rounded-[2px] font-sans text-[6.5px] font-extrabold text-[#2e2d28] ${
                    isPlaying ? 'ring-2 ring-[#1d49a6]' : ''
                  }`}
                >
                  <span>PLAY</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying) onTogglePlay();
                  }}
                  className="mpc-key-cream flex h-[34px] cursor-pointer flex-col items-center justify-center rounded-[2px] font-sans text-[6px] font-extrabold leading-tight text-[#2e2d28]"
                >
                  <span>PLAY</span>
                  <span>START</span>
                </button>
              </div>
            </div>

            {/* Compact Pad Tune / Decay Quick Controls */}
            <div className="grid grid-cols-2 gap-2 border-t border-[#a5a092]/50 pt-2 font-mono text-[7px] text-[#45433c]">
              <label className="flex flex-col gap-0.5">
                <span className="flex justify-between">
                  <span>TUNE</span>
                  <span className="font-bold">
                    {selectedParams.tune >= 0 ? `+${selectedParams.tune}` : selectedParams.tune}st
                  </span>
                </span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  value={selectedParams.tune}
                  onChange={(e) => onUpdatePadParam(state.selectedPad, 'tune', Number(e.target.value))}
                  className="h-[10px] w-full cursor-pointer accent-[#2457be]"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className="flex justify-between">
                  <span>DECAY</span>
                  <span className="font-bold">{selectedParams.decay}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={selectedParams.decay}
                  onChange={(e) => onUpdatePadParam(state.selectedPad, 'decay', Number(e.target.value))}
                  className="h-[10px] w-full cursor-pointer accent-[#2457be]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Classic Front Wrist-Rest Bolster & Floppy Disk Drive Slot */}
      <div className="mpc-bolster flex h-[18px] items-center justify-start px-8">
        <div
          className="h-[5px] w-[72px] rounded-full bg-[#383630]/80 shadow-inner"
          title="3.5 inch floppy drive slot"
          aria-hidden="true"
        />
      </div>
    </section>
  );
};
