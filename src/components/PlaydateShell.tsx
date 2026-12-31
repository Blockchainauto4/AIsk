import React, { useRef, useState } from 'react';
import { TopTab } from '../types/sequencer';
import { WaveformLogo } from './LcdIcons';

interface PlaydateShellProps {
  activeTab: TopTab;
  bpm: number;
  isPlaying: boolean;
  isRecording?: boolean;
  recordTimeLabel?: string;
  crankAngleDeg: number;
  crankTargetLabel: string;
  onSelectTab: (tab: TopTab) => void;
  onTogglePlay: () => void;
  onAdjustBpm: (delta: number) => void;
  onDpad: (dir: 'up' | 'down' | 'left' | 'right') => void;
  onPressA: () => void;
  onHoldA: () => void;
  onPressB: () => void;
  onHoldB: () => void;
  onPressMenu: () => void;
  onCrankStep: (deltaSteps: number, newAngleDeg: number) => void;
  children: React.ReactNode;
}

const TABS: TopTab[] = ['LIVE', 'MIX', 'SET'];

export const PlaydateShell: React.FC<PlaydateShellProps> = ({
  activeTab,
  bpm,
  isPlaying,
  isRecording = false,
  recordTimeLabel = '00:00',
  crankAngleDeg,
  crankTargetLabel,
  onSelectTab,
  onTogglePlay,
  onAdjustBpm,
  onDpad,
  onPressA,
  onHoldA,
  onPressB,
  onHoldB,
  onPressMenu,
  onCrankStep,
  children,
}) => {
  const [pressedBtn, setPressedBtn] = useState<string | null>(null);
  const [isDraggingCrank, setIsDraggingCrank] = useState(false);

  const holdTimerA = useRef<number | null>(null);
  const holdTriggeredA = useRef(false);
  const holdTimerB = useRef<number | null>(null);
  const holdTriggeredB = useRef(false);

  const crankPivotRef = useRef<HTMLDivElement | null>(null);
  const lastAngleRef = useRef<number | null>(null);
  const accumDegRef = useRef(0);
  const angleStateRef = useRef(crankAngleDeg);
  angleStateRef.current = crankAngleDeg;

  const handleADown = () => {
    setPressedBtn('A');
    holdTriggeredA.current = false;
    holdTimerA.current = window.setTimeout(() => {
      holdTriggeredA.current = true;
      onHoldA();
    }, 420);
  };

  const handleAUp = () => {
    setPressedBtn(null);
    if (holdTimerA.current !== null) {
      window.clearTimeout(holdTimerA.current);
      holdTimerA.current = null;
    }
    if (!holdTriggeredA.current) {
      onPressA();
    }
  };

  const handleBDown = () => {
    setPressedBtn('B');
    holdTriggeredB.current = false;
    holdTimerB.current = window.setTimeout(() => {
      holdTriggeredB.current = true;
      onHoldB();
    }, 420);
  };

  const handleBUp = () => {
    setPressedBtn(null);
    if (holdTimerB.current !== null) {
      window.clearTimeout(holdTimerB.current);
      holdTimerB.current = null;
    }
    if (!holdTriggeredB.current) {
      onPressB();
    }
  };

  const startCrankDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingCrank(true);
    const pivot = crankPivotRef.current?.getBoundingClientRect();
    if (pivot) {
      const cx = pivot.left + pivot.width / 2;
      const cy = pivot.top + pivot.height / 2;
      lastAngleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    }
    accumDegRef.current = 0;
  };

  const moveCrankDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingCrank || lastAngleRef.current === null) return;
    const pivot = crankPivotRef.current?.getBoundingClientRect();
    if (!pivot) return;
    const cx = pivot.left + pivot.width / 2;
    const cy = pivot.top + pivot.height / 2;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    let delta = angle - lastAngleRef.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastAngleRef.current = angle;

    const nextAngle = angleStateRef.current + delta;
    accumDegRef.current += delta;
    const stepDeg = 18;
    if (Math.abs(accumDegRef.current) >= stepDeg) {
      const steps = Math.trunc(accumDegRef.current / stepDeg);
      accumDegRef.current -= steps * stepDeg;
      onCrankStep(steps, nextAngle);
    } else {
      onCrankStep(0, nextAngle);
    }
  };

  const endCrankDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingCrank) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore release error
      }
    }
    setIsDraggingCrank(false);
    lastAngleRef.current = null;
  };

  const handleCrankWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onCrankStep(dir, angleStateRef.current + dir * 22);
  };

  // Visual 3D-like crank extension height matching vertical oscillation of real crank
  const rad = (crankAngleDeg * Math.PI) / 180;
  const crankHandleY = Math.sin(rad) * 48;
  const crankDepthScale = 0.72 + Math.cos(rad) * 0.28;

  const dpadTilt =
    pressedBtn === 'up'
      ? 'rotateX(10deg)'
      : pressedBtn === 'down'
      ? 'rotateX(-10deg)'
      : pressedBtn === 'left'
      ? 'rotateY(-10deg)'
      : pressedBtn === 'right'
      ? 'rotateY(10deg)'
      : 'none';

  return (
    <div className="relative flex flex-col items-center">
      {/* Main yellow handheld body */}
      <div className="relative playdate-body w-full max-w-[530px] rounded-[28px] px-4 pt-5 pb-6 sm:px-7 sm:pt-5 sm:pb-7">
        {/* Corner Machined Metallic Bolts (Top-Left and Top-Right) */}
        <div
          className="metal-bolt absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full sm:top-2.5 sm:left-2.5 sm:h-7 sm:w-7"
          aria-hidden="true"
        >
          <div className="metal-bolt-hole h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3" />
        </div>

        <div
          className="metal-bolt absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full sm:top-2.5 sm:right-2.5 sm:h-7 sm:w-7"
          aria-hidden="true"
        >
          <div className="metal-bolt-hole h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3" />
        </div>

        {/* Top Row: Screen Area + Right Edge Controls (Menu + Speaker) */}
        <div className="relative mt-5 flex items-stretch gap-2.5 sm:mt-6 sm:gap-4">
          {/* Recessed 1-bit Sharp Memory LCD */}
          <div className="lcd-bezel relative flex-1 overflow-hidden rounded-[8px] p-[5px] sm:p-[6px]">
            <div className="memory-lcd relative flex aspect-[5/3] w-full flex-col overflow-hidden rounded-[3px]">
              {/* Shared SEQUENTIA Top Bar matching both screenshots */}
              <div className="flex items-center justify-between border-b border-[#151916]/65 px-2 py-[3px] font-mono text-[9px] font-bold leading-none select-none sm:px-2.5 sm:py-[4px] sm:text-[10px]">
                <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0">
                  <div className="flex items-center gap-1 shrink-0">
                    <WaveformLogo className="h-[9px] w-[12px] sm:h-[11px] sm:w-[15px]" />
                    <span className="font-display text-[11px] font-extrabold tracking-[0.04em] sm:text-[13px]">
                      SEQUENTIA
                    </span>
                  </div>

                  <nav className="flex items-center gap-1 sm:gap-2" aria-label="Device tabs">
                    {TABS.map((tab) => {
                      const active = activeTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => onSelectTab(tab)}
                          aria-pressed={active}
                          className={`cursor-pointer px-1 py-[1px] font-display text-[10.5px] font-extrabold tracking-[0.04em] whitespace-nowrap transition-colors sm:px-1.5 sm:py-[2px] sm:text-[12px] ${
                            active
                              ? 'bg-[#151916] text-[#c2c8c0]'
                              : 'text-[#151916] hover:bg-[#151916]/15'
                          }`}
                        >
                          {tab}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Transport & BPM indicator */}
                <div className="flex items-center gap-1 shrink-0">
                  {isRecording && (
                    <span
                      className="flex items-center gap-0.5 bg-[#151916] px-1 py-[1px] font-mono text-[8px] font-bold text-[#c2c8c0] sm:text-[9px]"
                      aria-label={`Recording ${recordTimeLabel}`}
                    >
                      <span aria-hidden="true">●</span>
                      <span>{recordTimeLabel}</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Stop playback' : 'Play sequence'}
                    className="flex items-center gap-1 cursor-pointer hover:opacity-75 px-0.5 py-[1px] sm:px-1"
                    title="Play / Stop (Space)"
                  >
                    <span className="text-[8.5px] sm:text-[9px]" aria-hidden="true">
                      {isPlaying ? '▶' : '■'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustBpm(bpm >= 160 ? -22 : 2)}
                    className="cursor-pointer font-mono text-[9px] font-bold tracking-tight hover:underline whitespace-nowrap sm:text-[10.5px]"
                    title="Click to nudge BPM (or adjust in SET)"
                    aria-label={`Tempo ${bpm} BPM`}
                  >
                    {bpm} BPM
                  </button>
                </div>
              </div>

              {/* Screen content slot */}
              <div className="relative flex-1 min-h-0 overflow-hidden">{children}</div>
            </div>
          </div>

          {/* Right Hardware Column: Menu button + Machined Speaker Grille */}
          <div className="flex w-[30px] shrink-0 flex-col items-center justify-start gap-4 pt-1 sm:w-[36px] sm:gap-5">
            {/* Circular recessed Menu button */}
            <button
              type="button"
              onClick={onPressMenu}
              onPointerDown={() => setPressedBtn('menu')}
              onPointerUp={() => setPressedBtn(null)}
              onPointerLeave={() => setPressedBtn(null)}
              data-pressed={pressedBtn === 'menu'}
              aria-label="Menu button (cycle tabs)"
              title="Menu — cycle tabs"
              className="hw-button-ring flex h-7 w-7 cursor-pointer items-center justify-center rounded-full sm:h-9 sm:w-9"
            >
              <span className="h-[14px] w-[14px] rounded-full bg-[#fff5da] shadow-inner sm:h-[17px] sm:w-[17px]" />
            </button>

            {/* Oblong machined perforated speaker grille */}
            <div
              className="speaker-slot relative flex h-[86px] w-[19px] items-center justify-center overflow-hidden rounded-full sm:h-[112px] sm:w-[22px]"
              aria-hidden="true"
            >
              <div className="speaker-grille-pattern h-[88%] w-[78%] rounded-full" />
            </div>
          </div>
        </div>

        {/* Lower Tactile Controls Row: D-Pad (Left) + B & A Buttons (Right) */}
        <div className="relative mt-5 flex items-center justify-between px-3 sm:mt-7 sm:px-8">
          {/* Tactile Cross D-Pad */}
          <div
            className="relative h-[96px] w-[96px] sm:h-[120px] sm:w-[120px]"
            style={{ perspective: '420px' }}
          >
            {/* D-pad recessed dark perimeter seam */}
            <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <div className="h-[32px] w-[94px] rounded-[7px] bg-[#b58100]/45 sm:h-[40px] sm:w-[116px]" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <div className="h-[94px] w-[32px] rounded-[7px] bg-[#b58100]/45 sm:h-[116px] sm:w-[40px]" />
            </div>

            {/* Tilting yellow cross surface */}
            <div
              className="relative h-full w-full"
              style={{ transform: dpadTilt, transition: 'transform 65ms ease' }}
            >
              <div className="hw-dpad-surface absolute top-1/2 left-1/2 h-[30px] w-[90px] -translate-x-1/2 -translate-y-1/2 rounded-[6px] sm:h-[38px] sm:w-[112px]" />
              <div className="hw-dpad-surface absolute top-1/2 left-1/2 h-[90px] w-[30px] -translate-x-1/2 -translate-y-1/2 rounded-[6px] sm:h-[112px] sm:w-[38px]" />
              {/* Center subtle concave dimple */}
              <div
                className="pointer-events-none absolute top-1/2 left-1/2 h-[20px] w-[20px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e6aa00]/50 shadow-inner sm:h-[22px] sm:w-[22px]"
                aria-hidden="true"
              />

              {/* 4 accessible directional hit targets */}
              <button
                type="button"
                onClick={() => onDpad('up')}
                onPointerDown={() => setPressedBtn('up')}
                onPointerUp={() => setPressedBtn(null)}
                onPointerLeave={() => setPressedBtn(null)}
                aria-label="D-pad Up"
                className="absolute top-0 left-1/2 flex h-[34px] w-[34px] -translate-x-1/2 cursor-pointer items-center justify-center rounded-t-[6px] text-[#9b6c00]/65 hover:text-[#7a5200] sm:h-[38px] sm:w-[38px]"
              >
                <span className="text-[10px]" aria-hidden="true">▲</span>
              </button>
              <button
                type="button"
                onClick={() => onDpad('down')}
                onPointerDown={() => setPressedBtn('down')}
                onPointerUp={() => setPressedBtn(null)}
                onPointerLeave={() => setPressedBtn(null)}
                aria-label="D-pad Down"
                className="absolute bottom-0 left-1/2 flex h-[34px] w-[34px] -translate-x-1/2 cursor-pointer items-center justify-center rounded-b-[6px] text-[#9b6c00]/65 hover:text-[#7a5200] sm:h-[38px] sm:w-[38px]"
              >
                <span className="text-[10px]" aria-hidden="true">▼</span>
              </button>
              <button
                type="button"
                onClick={() => onDpad('left')}
                onPointerDown={() => setPressedBtn('left')}
                onPointerUp={() => setPressedBtn(null)}
                onPointerLeave={() => setPressedBtn(null)}
                aria-label="D-pad Left"
                className="absolute top-1/2 left-0 flex h-[34px] w-[34px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-[6px] text-[#9b6c00]/65 hover:text-[#7a5200] sm:h-[38px] sm:w-[38px]"
              >
                <span className="text-[10px]" aria-hidden="true">◀</span>
              </button>
              <button
                type="button"
                onClick={() => onDpad('right')}
                onPointerDown={() => setPressedBtn('right')}
                onPointerUp={() => setPressedBtn(null)}
                onPointerLeave={() => setPressedBtn(null)}
                aria-label="D-pad Right"
                className="absolute top-1/2 right-0 flex h-[34px] w-[34px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-[6px] text-[#9b6c00]/65 hover:text-[#7a5200] sm:h-[38px] sm:w-[38px]"
              >
                <span className="text-[10px]" aria-hidden="true">▶</span>
              </button>
            </div>
          </div>

          {/* Iconic Yellow B & A Buttons (staggered upward-right like Playdate) */}
          <div className="flex items-end gap-4 pr-1 sm:gap-7 sm:pr-4">
            <button
              type="button"
              onPointerDown={handleBDown}
              onPointerUp={handleBUp}
              onPointerLeave={() => {
                setPressedBtn(null);
                if (holdTimerB.current !== null) {
                  window.clearTimeout(holdTimerB.current);
                  holdTimerB.current = null;
                }
              }}
              data-pressed={pressedBtn === 'B'}
              aria-label="B button (Back or Mute, hold to jump)"
              title="B — Back / Mute (hold: jump to Live)"
              className="hw-button-ring mt-5 flex h-[50px] w-[50px] cursor-pointer items-center justify-center rounded-full sm:h-[62px] sm:w-[62px]"
            >
              <span className="flex h-[35px] w-[35px] items-center justify-center rounded-full border-[2.5px] border-[#fff7dc]/90 font-sans text-[17px] font-bold text-[#fff7dc] shadow-inner sm:h-[44px] sm:w-[44px] sm:text-[22px]">
                B
              </span>
            </button>

            <button
              type="button"
              onPointerDown={handleADown}
              onPointerUp={handleAUp}
              onPointerLeave={() => {
                setPressedBtn(null);
                if (holdTimerA.current !== null) {
                  window.clearTimeout(holdTimerA.current);
                  holdTimerA.current = null;
                }
              }}
              data-pressed={pressedBtn === 'A'}
              aria-label="A button (Select or Toggle step, hold to Play/Stop)"
              title="A — Enter / Toggle step (hold: Play/Stop)"
              className="hw-button-ring -mt-5 mb-5 flex h-[50px] w-[50px] cursor-pointer items-center justify-center rounded-full sm:h-[62px] sm:w-[62px]"
            >
              <span className="flex h-[35px] w-[35px] items-center justify-center rounded-full border-[2.5px] border-[#fff7dc]/90 font-sans text-[17px] font-bold text-[#fff7dc] shadow-inner sm:h-[44px] sm:w-[44px] sm:text-[22px]">
                A
              </span>
            </button>
          </div>
        </div>

        {/* Fold-out Interactive Silver/Yellow Crank mounted to Right Side */}
        <div
          ref={crankPivotRef}
          onWheel={handleCrankWheel}
          className="absolute top-[52%] -right-[35px] hidden h-[140px] w-[42px] -translate-y-1/2 items-center sm:flex"
          title={`Drag or scroll crank to adjust ${crankTargetLabel}`}
        >
          {/* Metallic hinge housing */}
          <div className="crank-metal h-[34px] w-[10px] rounded-r-[4px]" />

          {/* Rotating arm + yellow crank handle */}
          <div
            role="slider"
            tabIndex={0}
            aria-label={`Hardware crank (${crankTargetLabel})`}
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(((crankAngleDeg % 360) + 360) % 360)}
            onPointerDown={startCrankDrag}
            onPointerMove={moveCrankDrag}
            onPointerUp={endCrankDrag}
            onPointerCancel={endCrankDrag}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                e.preventDefault();
                onCrankStep(1, angleStateRef.current + 20);
              } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                e.preventDefault();
                onCrankStep(-1, angleStateRef.current - 20);
              }
            }}
            data-testid="hardware-crank"
            className={`group relative -ml-1 flex items-center cursor-grab select-none ${
              isDraggingCrank ? 'cursor-grabbing' : ''
            }`}
            style={{
              transform: `translateY(${crankHandleY}px) scaleY(${crankDepthScale})`,
            }}
          >
            {/* Silver arm shaft */}
            <div className="crank-metal h-[14px] w-[14px] rounded-r-[2px]" />
            {/* Iconic yellow ribbed cylindrical crank handle */}
            <div className="crank-handle-yellow -ml-[2px] flex h-[60px] w-[20px] flex-col items-center justify-center rounded-[10px] transition-transform group-hover:scale-105">
              <div className="h-[1px] w-[10px] bg-[#9b6c00]/35" />
              <div className="mt-1.5 h-[1px] w-[10px] bg-[#9b6c00]/35" />
              <div className="mt-1.5 h-[1px] w-[10px] bg-[#9b6c00]/35" />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle 3.5mm white audio cable plug sticking out bottom right like the reference photo */}
      <div className="pointer-events-none -mt-[1px] flex w-full max-w-[530px] justify-end pr-[72px] sm:pr-[88px]" aria-hidden="true">
        <div className="flex flex-col items-center">
          <div className="h-[5px] w-[16px] bg-gradient-to-r from-[#5a6067] via-[#cfd4d8] to-[#4c5259] shadow-sm" />
          <div className="audio-plug flex h-[34px] w-[18px] items-center justify-center rounded-b-[4px] sm:h-[40px] sm:w-[20px]">
            <span className="-rotate-90 font-mono text-[6px] font-semibold tracking-[0.18em] text-[#5c6268]/70">
              AUDIO
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
