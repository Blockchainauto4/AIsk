import { useCallback, useEffect, useRef, useState } from 'react';
import { auditionAnalogRytmVoice, triggerAnalogRytmStep } from './audio/analogRytmEngine';
import {
  ANALOG_RYTM_STORAGE_KEY,
  AnalogRytmState,
  clearRytmVoice,
  createInitialAnalogRytmState,
  loadRytmPreset,
  parseStoredAnalogRytmState,
  RYTM_PRESETS,
  toggleRytmMute,
  toggleRytmStep,
  updateRytmEncoder,
} from './core/analogRytmLogic';
import { auditionOctatrackTrack, triggerOctatrackStep } from './audio/octatrackEngine';
import {
  clearOctatrackTrack,
  createInitialOctatrackState,
  loadOctatrackPreset,
  OCTATRACK_PRESETS,
  OCTATRACK_SCENE_MODES,
  OCTATRACK_STORAGE_KEY,
  OCTATRACK_TRACK_META,
  OctatrackState,
  parseStoredOctatrackState,
  toggleOctatrackMute,
  toggleOctatrackStep,
  updateOctatrackEncoder,
} from './core/octatrackLogic';
import { synthEngine } from './audio/synthEngine';
import { auditionTr909Voice, triggerTr909Step } from './audio/tr909Engine';
import {
  clearTr909Pattern,
  createInitialTr909State,
  loadTr909Preset,
  parseStoredTr909State,
  TR909_PRESETS,
  TR909_STORAGE_KEY,
  toggleTr909Step,
  Tr909State,
  updateTr909VoiceParam,
} from './core/tr909Logic';
import { auditionTr808Voice, triggerTr808Step } from './audio/tr808Engine';
import { formatDuration } from './audio/wavEncoder';
import { auditionMpcPad, triggerMpcStep } from './audio/mpc3000Engine';
import {
  clearMpcBank,
  clearMpcPad,
  createInitialMpcState,
  cycleMpcSwing,
  loadMpcPreset,
  MPC_PRESETS,
  MPC_STORAGE_KEY,
  Mpc3000State,
  parseStoredMpcState,
  toggleMpcStep,
  updateMpcPadParam,
} from './core/mpc3000Logic';
import { auditionR8Voice, triggerR8Step } from './audio/r8Engine';
import {
  clearR8Pattern,
  clearR8VoiceSteps,
  createInitialR8State,
  loadR8Preset,
  parseStoredR8State,
  R8_PRESETS,
  R8_STORAGE_KEY,
  R8State,
  setR8ActiveParamValue,
  toggleR8Step,
} from './core/r8Logic';
import {
  clearTr808Pattern,
  createInitialTr808State,
  loadTr808Preset,
  parseStoredTr808State,
  TR808_PRESETS,
  TR808_STORAGE_KEY,
  toggleTr808Step,
  Tr808State,
  updateTr808VoiceParam,
} from './core/tr808Logic';
import {
  applyCrankDelta,
  clearActivePattern,
  cycleTrackFx,
  getActiveTracks,
  getSelectedTrack,
  loadPresetIntoActivePattern,
  moveMixCursor,
  parseStoredState,
  SEQ_PARAM_ORDER,
  serializeState,
  setStepState,
  TAB_ORDER,
  toggleStep,
  toggleTrackMute,
  adjustTrackLevel,
} from './core/sequencerLogic';
import { AnalogRytmShell } from './components/AnalogRytmShell';
import { Mpc3000Shell } from './components/Mpc3000Shell';
import { OctatrackShell } from './components/OctatrackShell';
import { PlaydateShell } from './components/PlaydateShell';
import { R8Shell } from './components/R8Shell';
import { Tr808Shell } from './components/Tr808Shell';
import { Tr909Shell } from './components/Tr909Shell';
import { LiveView } from './components/lcd/LiveView';
import { MixView } from './components/lcd/MixView';
import { SeqView } from './components/lcd/SeqView';
import { SetView } from './components/lcd/SetView';
import {
  KitName,
  MAX_BPM,
  MIN_BPM,
  SequencerState,
  STEPS_PER_PATTERN,
  STORAGE_KEY,
  TopTab,
  TRACK_COUNT,
} from './types/sequencer';
import { Circle, Download, Pause, Play, RotateCcw, SlidersHorizontal, Square, Volume2 } from 'lucide-react';

function loadInitialState(): SequencerState {
  const stored = parseStoredState(
    typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null,
  );
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view')?.toUpperCase();
    if (v === 'SEQ') {
      return { ...stored, view: 'SEQ', activeTab: 'MIX', selectedTrackIndex: 0, selectedStepIndex: 8 };
    }
    if (v === 'LIVE') return { ...stored, view: 'LIVE', activeTab: 'LIVE' };
    if (v === 'SET') return { ...stored, view: 'SET', activeTab: 'SET' };
    if (v === 'MIX') return { ...stored, view: 'MIX', activeTab: 'MIX' };
  }
  return stored;
}

type UnitMode = 'SEQUENTIA' | 'TR808' | 'R8' | 'MPC3000' | 'TR909' | 'OCTATRACK' | 'RYTM' | 'ALL';

function loadInitialUnitMode(): UnitMode {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const u = params.get('unit')?.toLowerCase();
    if (u === '808' || u === 'tr808' || u === 'tr-808') return 'TR808';
    if (u === 'r8' || u === 'r-8') return 'R8';
    if (u === 'mpc' || u === 'mpc3000' || u === 'mpc-3000') return 'MPC3000';
    if (u === '909' || u === 'tr909' || u === 'tr-909') return 'TR909';
    if (u === 'ot' || u === 'octa' || u === 'octatrack') return 'OCTATRACK';
    if (u === 'rytm' || u === 'analog-rytm' || u === 'analogrytm' || u === 'ar') return 'RYTM';
    if (u === 'all' || u === 'dual' || u === 'both' || u === 'rack') return 'ALL';
    if (u === 'sequentia') return 'SEQUENTIA';
  }
  return 'SEQUENTIA';
}

function loadInitialTr808State(): Tr808State {
  if (typeof window === 'undefined') return createInitialTr808State();
  return parseStoredTr808State(window.localStorage.getItem(TR808_STORAGE_KEY));
}

function loadInitialR8State(): R8State {
  if (typeof window === 'undefined') return createInitialR8State();
  return parseStoredR8State(window.localStorage.getItem(R8_STORAGE_KEY));
}

function loadInitialMpcState(): Mpc3000State {
  if (typeof window === 'undefined') return createInitialMpcState();
  return parseStoredMpcState(window.localStorage.getItem(MPC_STORAGE_KEY));
}

function loadInitialTr909State(): Tr909State {
  if (typeof window === 'undefined') return createInitialTr909State();
  return parseStoredTr909State(window.localStorage.getItem(TR909_STORAGE_KEY));
}

function loadInitialOctatrackState(): OctatrackState {
  if (typeof window === 'undefined') return createInitialOctatrackState();
  return parseStoredOctatrackState(window.localStorage.getItem(OCTATRACK_STORAGE_KEY));
}

function loadInitialRytmState(): AnalogRytmState {
  if (typeof window === 'undefined') return createInitialAnalogRytmState();
  return parseStoredAnalogRytmState(window.localStorage.getItem(ANALOG_RYTM_STORAGE_KEY));
}

export default function App() {
  const [unitMode, setUnitMode] = useState<UnitMode>(loadInitialUnitMode);
  const [state, setState] = useState<SequencerState>(loadInitialState);
  const [tr808State, setTr808State] = useState<Tr808State>(loadInitialTr808State);
  const [r8State, setR8State] = useState<R8State>(loadInitialR8State);
  const [mpcState, setMpcState] = useState<Mpc3000State>(loadInitialMpcState);
  const [tr909State, setTr909State] = useState<Tr909State>(loadInitialTr909State);
  const [octatrackState, setOctatrackState] = useState<OctatrackState>(loadInitialOctatrackState);
  const [rytmState, setRytmState] = useState<AnalogRytmState>(loadInitialRytmState);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadStep, setPlayheadStep] = useState(0);
  const [currentBar, setCurrentBar] = useState(0);
  const [crankAngleDeg, setCrankAngleDeg] = useState(28);
  const [peaks, setPeaks] = useState<Float32Array>(() => new Float32Array(TRACK_COUNT));
  const [exportStatus, setExportStatus] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsedSec, setRecordElapsedSec] = useState(0);
  const [recordedDuration, setRecordedDuration] = useState<number | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const tr808Ref = useRef(tr808State);
  tr808Ref.current = tr808State;
  const r8Ref = useRef(r8State);
  r8Ref.current = r8State;
  const mpcRef = useRef(mpcState);
  mpcRef.current = mpcState;
  const tr909Ref = useRef(tr909State);
  tr909Ref.current = tr909State;
  const octatrackRef = useRef(octatrackState);
  octatrackRef.current = octatrackState;
  const rytmRef = useRef(rytmState);
  rytmRef.current = rytmState;

  // Keep the active unit tab visible inside the horizontal switcher on narrow mobile viewports
  useEffect(() => {
    const activeTab = document.querySelector('[aria-label="Hardware unit view"] [aria-pressed="true"]');
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
      activeTab.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
    }
  }, [unitMode]);

  // Persist to localStorage whenever state meaningfully changes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeState(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Persist TR-808 state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(TR808_STORAGE_KEY, JSON.stringify(tr808State));
    } catch {
      // ignore storage quota errors
    }
  }, [tr808State]);

  // Persist R-8 state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(R8_STORAGE_KEY, JSON.stringify(r8State));
    } catch {
      // ignore storage quota errors
    }
  }, [r8State]);

  // Persist MPC3000 state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(MPC_STORAGE_KEY, JSON.stringify(mpcState));
    } catch {
      // ignore storage quota errors
    }
  }, [mpcState]);

  // Persist TR-909 state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(TR909_STORAGE_KEY, JSON.stringify(tr909State));
    } catch {
      // ignore storage quota errors
    }
  }, [tr909State]);

  // Persist Octatrack MKII state to localStorage (debounced so crossfader/encoder drags stay smooth)
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(OCTATRACK_STORAGE_KEY, JSON.stringify(octatrackState));
      } catch {
        // ignore storage quota errors
      }
    }, 200);
    return () => window.clearTimeout(id);
  }, [octatrackState]);

  // Persist Analog Rytm MKII state to localStorage (debounced so QPER/encoder drags stay smooth)
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(ANALOG_RYTM_STORAGE_KEY, JSON.stringify(rytmState));
      } catch {
        // ignore storage quota errors
      }
    }, 200);
    return () => window.clearTimeout(id);
  }, [rytmState]);

  // Connect TR-808, R-8, MPC3000, TR-909, Octatrack, and Analog Rytm to shared sample-accurate clock & master bus
  useEffect(() => {
    const useSequentia = unitMode === 'SEQUENTIA' || unitMode === 'ALL';
    const useTr808 = unitMode === 'TR808' || unitMode === 'ALL';
    const useR8 = unitMode === 'R8' || unitMode === 'ALL';
    const useMpc = unitMode === 'MPC3000' || unitMode === 'ALL';
    const useTr909 = unitMode === 'TR909' || unitMode === 'ALL';
    const useOctatrack = unitMode === 'OCTATRACK' || unitMode === 'ALL';
    const useRytm = unitMode === 'RYTM' || unitMode === 'ALL';

    synthEngine.setSequentiaMuted(!useSequentia);

    synthEngine.registerExternalStepHook(
      'tr808',
      useTr808
        ? (ctx, time, stepIdx) => {
            const master = synthEngine.getMasterContext();
            if (!master) return;
            triggerTr808Step(ctx, time, stepIdx, tr808Ref.current, master.destination, master.noiseBuffer);
          }
        : null,
    );

    synthEngine.registerExternalStepHook(
      'r8',
      useR8
        ? (ctx, time, stepIdx) => {
            const master = synthEngine.getMasterContext();
            if (!master) return;
            triggerR8Step(ctx, time, stepIdx, r8Ref.current, master.destination, master.noiseBuffer);
          }
        : null,
    );

    synthEngine.registerExternalStepHook(
      'mpc3000',
      useMpc
        ? (ctx, time, stepIdx) => {
            const master = synthEngine.getMasterContext();
            if (!master) return;
            triggerMpcStep(ctx, time, stepIdx, mpcRef.current, master.destination, master.noiseBuffer);
          }
        : null,
    );

    synthEngine.registerExternalStepHook(
      'tr909',
      useTr909
        ? (ctx, time, stepIdx) => {
            const master = synthEngine.getMasterContext();
            if (!master) return;
            triggerTr909Step(ctx, time, stepIdx, tr909Ref.current, master.destination, master.noiseBuffer);
          }
        : null,
    );

    synthEngine.registerExternalStepHook(
      'octatrack',
      useOctatrack
        ? (ctx, time, stepIdx) => {
            const master = synthEngine.getMasterContext();
            if (!master) return;
            triggerOctatrackStep(ctx, time, stepIdx, octatrackRef.current, master.destination, master.noiseBuffer);
          }
        : null,
    );

    synthEngine.registerExternalStepHook(
      'rytm',
      useRytm
        ? (ctx, time, stepIdx) => {
            const master = synthEngine.getMasterContext();
            if (!master) return;
            triggerAnalogRytmStep(ctx, time, stepIdx, rytmRef.current, master.destination, master.noiseBuffer);
          }
        : null,
    );

    return () => {
      synthEngine.registerExternalStepHook('tr808', null);
      synthEngine.registerExternalStepHook('r8', null);
      synthEngine.registerExternalStepHook('mpc3000', null);
      synthEngine.registerExternalStepHook('tr909', null);
      synthEngine.registerExternalStepHook('octatrack', null);
      synthEngine.registerExternalStepHook('rytm', null);
      synthEngine.setSequentiaMuted(false);
    };
  }, [unitMode]);

  // Live track peak meter updates only when SEQUENTIA MIX view is visible (avoids wasted 60fps re-renders on other units)
  const needsPeaks = isPlaying && (unitMode === 'SEQUENTIA' || unitMode === 'ALL') && state.view === 'MIX';
  useEffect(() => {
    if (!needsPeaks) return;
    let rafId = 0;
    let lastMs = 0;
    const tick = (now: number) => {
      if (now - lastMs >= 40) {
        lastMs = now;
        setPeaks(new Float32Array(synthEngine.getTrackPeaks()));
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [needsPeaks]);

  // Live recording timer
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordElapsedSec(synthEngine.getRecordingDuration());
    }, 200);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      synthEngine.stopRecording();
      synthEngine.stop();
    };
  }, []);

  const togglePlay = useCallback(() => {
    if (synthEngine.getIsPlaying()) {
      synthEngine.stop();
      setIsPlaying(false);
      synthEngine.playClick(420);
    } else {
      synthEngine.start(
        () => stateRef.current,
        (step, bar) => {
          setPlayheadStep(step);
          setCurrentBar(bar);
        },
      );
      setIsPlaying(true);
    }
  }, []);

  const handleSelectTab = useCallback((tab: TopTab) => {
    synthEngine.playClick(620);
    setState((prev) => ({
      ...prev,
      activeTab: tab,
      view: tab === 'MIX' ? 'MIX' : tab === 'LIVE' ? 'LIVE' : 'SET',
    }));
  }, []);

  const handleCrankStep = useCallback((deltaSteps: number, newAngleDeg: number) => {
    setCrankAngleDeg(newAngleDeg);
    if (deltaSteps !== 0) {
      setState((prev) => applyCrankDelta(prev, deltaSteps));
    }
  }, []);

  const handleDpad = useCallback((dir: 'up' | 'down' | 'left' | 'right') => {
    synthEngine.playClick(540);
    setState((prev) => {
      if (prev.view === 'MIX') {
        const nextIdx = moveMixCursor(prev.selectedTrackIndex, dir);
        return { ...prev, selectedTrackIndex: nextIdx };
      }
      if (prev.view === 'SEQ') {
        if (dir === 'left') {
          return {
            ...prev,
            selectedStepIndex: (prev.selectedStepIndex + STEPS_PER_PATTERN - 1) % STEPS_PER_PATTERN,
          };
        }
        if (dir === 'right') {
          return {
            ...prev,
            selectedStepIndex: (prev.selectedStepIndex + 1) % STEPS_PER_PATTERN,
          };
        }
        if (dir === 'up') {
          return applyCrankDelta(prev, 1);
        }
        return applyCrankDelta(prev, -1);
      }
      if (prev.view === 'LIVE') {
        if (dir === 'left' || dir === 'right') {
          const delta = dir === 'right' ? 1 : 3;
          return { ...prev, activePatternIndex: (prev.activePatternIndex + delta) % 4 };
        }
        return applyCrankDelta(prev, dir === 'up' ? 2 : -2);
      }
      // SET view
      if (dir === 'up') return { ...prev, bpm: Math.min(MAX_BPM, prev.bpm + 1) };
      if (dir === 'down') return { ...prev, bpm: Math.max(MIN_BPM, prev.bpm - 1) };
      if (dir === 'left') return { ...prev, swing: Math.max(50, prev.swing - 1) };
      return { ...prev, swing: Math.min(75, prev.swing + 1) };
    });
  }, []);

  const handlePressA = useCallback(() => {
    synthEngine.playClick(760);
    const cur = stateRef.current;
    if (cur.view === 'MIX') {
      synthEngine.triggerSingle(cur, cur.selectedTrackIndex, 108, 0);
      setState((prev) => ({ ...prev, view: 'SEQ', activeTab: 'MIX' }));
      return;
    }
    if (cur.view === 'SEQ') {
      const tracks = getActiveTracks(cur);
      const step = tracks[cur.selectedTrackIndex].steps[cur.selectedStepIndex];
      if (!step.active) {
        synthEngine.triggerSingle(cur, cur.selectedTrackIndex, step.velocity || 110, step.note);
      }
      setState((prev) => toggleStep(prev, prev.selectedTrackIndex, prev.selectedStepIndex));
      return;
    }
    if (cur.view === 'LIVE') {
      synthEngine.triggerSingle(cur, cur.selectedTrackIndex, 114, 0);
      return;
    }
    togglePlay();
  }, [togglePlay]);

  const handlePressB = useCallback(() => {
    synthEngine.playClick(460);
    const cur = stateRef.current;
    if (cur.view === 'SEQ') {
      setState((prev) => ({ ...prev, view: 'MIX', activeTab: 'MIX' }));
      return;
    }
    if (cur.view === 'MIX') {
      setState((prev) => toggleTrackMute(prev, prev.selectedTrackIndex));
      return;
    }
    setState((prev) => ({ ...prev, view: 'MIX', activeTab: 'MIX' }));
  }, []);

  const handleHoldB = useCallback(() => {
    synthEngine.playClick(640);
    setState((prev) => ({
      ...prev,
      activeTab: prev.view === 'LIVE' ? 'MIX' : 'LIVE',
      view: prev.view === 'LIVE' ? 'MIX' : 'LIVE',
    }));
  }, []);

  const handlePressMenu = useCallback(() => {
    synthEngine.playClick(700);
    setState((prev) => {
      const idx = TAB_ORDER.indexOf(prev.activeTab);
      const nextTab = TAB_ORDER[(idx + 1) % TAB_ORDER.length];
      return { ...prev, activeTab: nextTab, view: nextTab };
    });
  }, []);

  const downloadBlob = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, []);

  const handleDownloadTake = useCallback(() => {
    const last = synthEngine.getLastRecording();
    if (!last) return;
    downloadBlob(last.blob, `sequentia-take-${stateRef.current.bpm}bpm.wav`);
    setExportStatus('SAVED!');
    window.setTimeout(() => setExportStatus(''), 2000);
  }, [downloadBlob]);

  const handleToggleRecord = useCallback(() => {
    if (synthEngine.getIsRecording()) {
      const result = synthEngine.stopRecording();
      setIsRecording(false);
      if (result) {
        setRecordedDuration(result.duration);
        setRecordElapsedSec(result.duration);
        setExportStatus('READY');
        window.setTimeout(() => setExportStatus(''), 1800);
      } else {
        setRecordedDuration(null);
      }
      return;
    }

    const started = synthEngine.startRecording();
    if (started) {
      setRecordElapsedSec(0);
      setRecordedDuration(null);
      setIsRecording(true);
      if (!synthEngine.getIsPlaying()) {
        synthEngine.start(
          () => stateRef.current,
          (step, bar) => {
            setPlayheadStep(step);
            setCurrentBar(bar);
          },
        );
        setIsPlaying(true);
      }
    }
  }, []);

  const handleExportWav = useCallback(async () => {
    setExportStatus('RENDER...');
    try {
      const blob = await synthEngine.exportWav(stateRef.current);
      downloadBlob(blob, `sequentia-${stateRef.current.bpm}bpm.wav`);
      setExportStatus('SAVED!');
      window.setTimeout(() => setExportStatus(''), 2000);
    } catch {
      setExportStatus('ERROR');
      window.setTimeout(() => setExportStatus(''), 2000);
    }
  }, [downloadBlob]);

  // Keyboard bindings for authentic hardware feel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleToggleRecord();
      } else if (
        unitMode === 'TR808' ||
        unitMode === 'R8' ||
        unitMode === 'MPC3000' ||
        unitMode === 'TR909' ||
        unitMode === 'OCTATRACK' ||
        unitMode === 'RYTM'
      ) {
        return;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleDpad('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleDpad('down');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleDpad('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleDpad('right');
      } else if (e.key === 'a' || e.key === 'A' || e.key === 'z' || e.key === 'Z' || e.key === 'Enter') {
        if (document.activeElement?.tagName === 'BUTTON' && e.key === 'Enter') return;
        e.preventDefault();
        handlePressA();
      } else if (e.key === 'b' || e.key === 'B' || e.key === 'x' || e.key === 'X' || e.key === 'Escape') {
        e.preventDefault();
        handlePressB();
      } else if (e.key === 'm' || e.key === 'M' || e.key === 'Tab') {
        e.preventDefault();
        handlePressMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDpad, handlePressA, handlePressB, handlePressMenu, handleToggleRecord, togglePlay, unitMode]);

  const activeTracks = getActiveTracks(state);
  const selectedTrack = getSelectedTrack(state);

  const crankTargetLabel =
    state.view === 'MIX'
      ? `${selectedTrack.name} level`
      : state.view === 'SEQ'
      ? `step ${state.selectedStepIndex + 1} ${state.activeSeqParam.toLowerCase()}`
      : state.view === 'LIVE'
      ? 'filter cutoff'
      : 'tempo BPM';

  return (
    <main
      className="studio-surface flex min-h-screen w-full flex-col items-center justify-between px-4 py-5 sm:px-8 sm:py-6"
      data-playing={isPlaying ? 'true' : 'false'}
      data-view={state.view}
    >
      {/* Minimal quiet top title bar (single line, with unit switcher) */}
      <header
        className={`flex w-full flex-wrap items-center justify-between gap-2 ${
          unitMode === 'ALL'
            ? 'max-w-[1440px]'
            : 'max-w-[1040px]'
        }`}
      >
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:gap-2.5">
          <h1 className="font-display text-[22px] font-extrabold tracking-[0.04em] text-[#181a1d] whitespace-nowrap">
            SEQUENTIA
          </h1>

          {/* Compact Unit Switcher */}
          <div
            className="flex max-w-full flex-nowrap items-center overflow-x-auto rounded-md border border-[#181a1d]/15 bg-white/70 p-0.5 text-[10.5px] font-semibold sm:text-[11px]"
            role="group"
            aria-label="Hardware unit view"
          >
            {(
              [
                { id: 'SEQUENTIA', label: 'Sequentia' },
                { id: 'TR808', label: 'TR-808' },
                { id: 'R8', label: 'R-8' },
                { id: 'MPC3000', label: 'MPC3000' },
                { id: 'TR909', label: 'TR-909' },
                { id: 'OCTATRACK', label: 'Octatrack' },
                { id: 'RYTM', label: 'Rytm' },
                { id: 'ALL', label: 'All' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setUnitMode(opt.id)}
                aria-pressed={unitMode === opt.id}
                className={`cursor-pointer rounded-[4px] px-1.5 py-1 transition-colors whitespace-nowrap sm:px-2 ${
                  unitMode === opt.id
                    ? 'bg-[#181a1d] text-white'
                    : 'text-[#3b4046] hover:text-[#181a1d]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="flex cursor-pointer items-center gap-1.5 rounded-md bg-[#181a1d] px-3 py-2 text-[12px] font-semibold text-[#f3f4f6] transition-colors hover:bg-[#2c3036] whitespace-nowrap sm:px-3.5"
            aria-label={isPlaying ? 'Stop playback' : 'Play pattern'}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Stop' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleRecord}
            aria-pressed={isRecording}
            className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold transition-colors whitespace-nowrap ${
              isRecording
                ? 'bg-[#b91c1c] text-white hover:bg-[#991b1b]'
                : 'border border-[#181a1d]/18 bg-white/75 text-[#181a1d] hover:bg-white'
            }`}
            aria-label={isRecording ? 'Stop recording live take' : 'Record live performance to WAV'}
            title="Record live performance (R)"
          >
            {isRecording ? (
              <>
                <Square className="h-3 w-3 fill-current" />
                <span className="font-mono tabular-nums">{formatDuration(recordElapsedSec)}</span>
              </>
            ) : (
              <>
                <Circle className="h-3 w-3 fill-[#b91c1c] text-[#b91c1c]" />
                <span>Rec</span>
              </>
            )}
          </button>

          {recordedDuration !== null && !isRecording && (
            <button
              type="button"
              onClick={handleDownloadTake}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#181a1d]/25 bg-white px-3 py-2 text-[12px] font-semibold text-[#181a1d] transition-colors hover:bg-[#181a1d] hover:text-white whitespace-nowrap"
              aria-label={`Export recorded WAV take (${formatDuration(recordedDuration)})`}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">WAV</span>
              <span className="font-mono text-[11px] opacity-80">
                {formatDuration(recordedDuration)}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (
                unitMode === 'TR808' ||
                unitMode === 'R8' ||
                unitMode === 'MPC3000' ||
                unitMode === 'TR909' ||
                unitMode === 'OCTATRACK' ||
                unitMode === 'RYTM'
              ) {
                setUnitMode('SEQUENTIA');
                handleSelectTab('SET');
              } else {
                handleSelectTab(state.activeTab === 'SET' ? 'MIX' : 'SET');
              }
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#181a1d]/18 bg-white/75 px-3 py-2 text-[12px] font-semibold text-[#181a1d] transition-colors hover:bg-white whitespace-nowrap"
            aria-label="Open kit and tempo settings"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* Center Stage: SEQUENTIA Handheld, TR-808, R-8, or ALL three synced! */}
      <section
        className={`my-4 flex w-full flex-1 flex-col items-center justify-center gap-6 ${
          unitMode === 'ALL' ? 'max-w-[1440px] xl:flex-row xl:flex-wrap xl:items-center xl:justify-center xl:gap-6' : 'sm:pr-6'
        }`}
        aria-label="Hardware synthesizer studio"
      >
        {(unitMode === 'SEQUENTIA' || unitMode === 'ALL') && (
          <div className={unitMode === 'ALL' ? 'w-full max-w-[400px] shrink-0' : 'w-full max-w-[530px]'}>
        <PlaydateShell
          activeTab={state.activeTab}
          bpm={state.bpm}
          isPlaying={isPlaying}
          isRecording={isRecording}
          recordTimeLabel={formatDuration(recordElapsedSec)}
          crankAngleDeg={crankAngleDeg}
          crankTargetLabel={crankTargetLabel}
          onSelectTab={handleSelectTab}
          onTogglePlay={togglePlay}
          onAdjustBpm={(delta) =>
            setState((prev) => ({
              ...prev,
              bpm: Math.max(MIN_BPM, Math.min(MAX_BPM, prev.bpm + delta)),
            }))
          }
          onDpad={handleDpad}
          onPressA={handlePressA}
          onHoldA={togglePlay}
          onPressB={handlePressB}
          onHoldB={handleHoldB}
          onPressMenu={handlePressMenu}
          onCrankStep={handleCrankStep}
        >
          {state.view === 'MIX' && (
            <MixView
              tracks={activeTracks}
              selectedTrackIndex={state.selectedTrackIndex}
              isPlaying={isPlaying}
              peaks={peaks}
              onSelectTrack={(idx) => {
                synthEngine.triggerSingle(stateRef.current, idx, 102, 0);
                setState((prev) => ({ ...prev, selectedTrackIndex: idx }));
              }}
              onOpenSeq={(idx) => {
                setState((prev) => ({
                  ...prev,
                  selectedTrackIndex: idx,
                  view: 'SEQ',
                  activeTab: 'MIX',
                }));
              }}
              onToggleMute={(idx) => {
                synthEngine.playClick(460);
                setState((prev) => toggleTrackMute(prev, idx));
              }}
              onCycleFx={(idx) => {
                synthEngine.playClick(600);
                setState((prev) => cycleTrackFx(prev, idx));
              }}
              onFocusTabs={() => handlePressMenu()}
              onAdjustLevel={(delta) =>
                setState((prev) => adjustTrackLevel(prev, prev.selectedTrackIndex, delta))
              }
            />
          )}

          {state.view === 'SEQ' && (
            <SeqView
              track={selectedTrack}
              selectedStepIndex={state.selectedStepIndex}
              playheadStep={playheadStep}
              currentBar={currentBar}
              totalBars={state.bars}
              swing={state.swing}
              activeParam={state.activeSeqParam}
              isPlaying={isPlaying}
              crankAngleDeg={crankAngleDeg}
              onSelectStep={(stepIdx) =>
                setState((prev) => ({ ...prev, selectedStepIndex: stepIdx }))
              }
              onToggleStep={(stepIdx) => {
                const cur = stateRef.current;
                const st = getActiveTracks(cur)[cur.selectedTrackIndex].steps[stepIdx];
                if (!st.active) {
                  synthEngine.triggerSingle(cur, cur.selectedTrackIndex, st.velocity || 110, st.note);
                }
                setState((prev) => toggleStep(prev, prev.selectedTrackIndex, stepIdx));
              }}
              onSetStepValue={(stepIdx, ratio) => {
                setState((prev) => {
                  if (prev.activeSeqParam === 'VELOCITY') {
                    return setStepState(prev, prev.selectedTrackIndex, stepIdx, {
                      active: true,
                      velocity: Math.round(ratio * 127),
                    });
                  }
                  if (prev.activeSeqParam === 'PROB') {
                    return setStepState(prev, prev.selectedTrackIndex, stepIdx, {
                      active: true,
                      prob: Math.round(ratio * 100),
                    });
                  }
                  return setStepState(prev, prev.selectedTrackIndex, stepIdx, {
                    active: true,
                    note: Math.round(ratio * 36 - 12),
                  });
                });
              }}
              onCycleParam={(dir) => {
                synthEngine.playClick(620);
                setState((prev) => {
                  const idx = SEQ_PARAM_ORDER.indexOf(prev.activeSeqParam);
                  const next = SEQ_PARAM_ORDER[(idx + dir + SEQ_PARAM_ORDER.length) % SEQ_PARAM_ORDER.length];
                  return { ...prev, activeSeqParam: next };
                });
              }}
              onCycleTrack={(dir) => {
                setState((prev) => {
                  const next = (prev.selectedTrackIndex + dir + TRACK_COUNT) % TRACK_COUNT;
                  synthEngine.triggerSingle(prev, next, 100, 0);
                  return { ...prev, selectedTrackIndex: next };
                });
              }}
              onBackToMix={() => handleSelectTab('MIX')}
              onTogglePlay={togglePlay}
              onJumpToLive={() => handleSelectTab('LIVE')}
            />
          )}

          {state.view === 'LIVE' && (
            <LiveView
              patterns={state.patterns}
              activePatternIndex={state.activePatternIndex}
              tracks={activeTracks}
              filterCutoff={state.filterCutoff}
              delayOn={state.delayOn}
              reverbOn={state.reverbOn}
              rollActive={state.rollActive}
              isPlaying={isPlaying}
              isRecording={isRecording}
              crankAngleDeg={crankAngleDeg}
              onSelectPattern={(idx) => {
                synthEngine.playClick(640);
                setState((prev) => ({ ...prev, activePatternIndex: idx }));
              }}
              onToggleMute={(idx) => {
                synthEngine.playClick(460);
                setState((prev) => toggleTrackMute(prev, idx));
              }}
              onTriggerTrack={(idx) => {
                synthEngine.triggerSingle(stateRef.current, idx, 114, 0);
                setState((prev) => ({ ...prev, selectedTrackIndex: idx }));
              }}
              onFilterChange={(cutoff) => {
                setCrankAngleDeg(cutoff * 3.2);
                setState((prev) => ({ ...prev, filterCutoff: cutoff }));
              }}
              onToggleDelay={() => {
                synthEngine.playClick(600);
                setState((prev) => ({ ...prev, delayOn: !prev.delayOn }));
              }}
              onToggleReverb={() => {
                synthEngine.playClick(600);
                setState((prev) => ({ ...prev, reverbOn: !prev.reverbOn }));
              }}
              onSetRoll={(active) => setState((prev) => ({ ...prev, rollActive: active }))}
              onToggleRecord={handleToggleRecord}
            />
          )}

          {state.view === 'SET' && (
            <SetView
              bpm={state.bpm}
              swing={state.swing}
              bars={state.bars}
              kit={state.kit}
              masterVolume={state.masterVolume}
              presetName={state.presetName}
              exportStatus={exportStatus}
              isRecording={isRecording}
              recordedDuration={recordedDuration}
              onChangeBpm={(bpm) => setState((prev) => ({ ...prev, bpm }))}
              onChangeSwing={(swing) => setState((prev) => ({ ...prev, swing }))}
              onChangeBars={(bars) => setState((prev) => ({ ...prev, bars }))}
              onChangeKit={(kit: KitName) => {
                synthEngine.playClick(660);
                setState((prev) => ({ ...prev, kit }));
              }}
              onChangeMaster={(masterVolume) => setState((prev) => ({ ...prev, masterVolume }))}
              onLoadPreset={(presetId) => {
                synthEngine.playClick(700);
                setState((prev) => loadPresetIntoActivePattern(prev, presetId));
              }}
              onClearPattern={() => {
                synthEngine.playClick(380);
                setState((prev) => clearActivePattern(prev));
              }}
              onExportWav={handleExportWav}
              onToggleRecord={handleToggleRecord}
              onDownloadTake={handleDownloadTake}
            />
          )}
        </PlaydateShell>
          </div>
        )}

        {(unitMode === 'TR808' || unitMode === 'ALL') && (
          <Tr808Shell
            state={tr808State}
            bpm={state.bpm}
            isPlaying={isPlaying}
            playheadStep={playheadStep}
            onChangeBpm={(bpm) =>
              setState((prev) => ({
                ...prev,
                bpm: Math.max(MIN_BPM, Math.min(MAX_BPM, bpm)),
              }))
            }
            onTogglePlay={togglePlay}
            onSelectVoice={(row) =>
              setTr808State((prev) => ({ ...prev, selectedVoice: row }))
            }
            onAuditionVoice={(voiceId) => auditionTr808Voice(voiceId, tr808Ref.current)}
            onToggleStep={(stepIdx) =>
              setTr808State((prev) => {
                const next = toggleTr808Step(prev, prev.selectedVoice, stepIdx);
                const turnedOn = next.patterns[next.activePatternIndex].steps[next.selectedVoice][stepIdx];
                if (turnedOn && next.selectedVoice !== 'ac') {
                  auditionTr808Voice(next.selectedVoice, next);
                }
                return next;
              })
            }
            onUpdateVoiceParam={(voiceId, param, value) =>
              setTr808State((prev) => updateTr808VoiceParam(prev, voiceId, param, value))
            }
            onChangeAccent={(accentLevel) =>
              setTr808State((prev) => ({ ...prev, accentLevel }))
            }
            onChangeMaster={(masterVolume) =>
              setTr808State((prev) => ({ ...prev, masterVolume }))
            }
            onSelectPattern={(activePatternIndex) =>
              setTr808State((prev) => ({ ...prev, activePatternIndex }))
            }
            onLoadPreset={(presetId) => {
              const preset = TR808_PRESETS.find((p) => p.id === presetId);
              setTr808State((prev) => loadTr808Preset(prev, presetId));
              if (preset) {
                setState((prev) => ({ ...prev, bpm: preset.bpm }));
              }
            }}
            onClearPattern={() =>
              setTr808State((prev) => clearTr808Pattern(prev))
            }
          />
        )}

        {(unitMode === 'R8' || unitMode === 'ALL') && (
          <R8Shell
            state={r8State}
            bpm={state.bpm}
            isPlaying={isPlaying}
            playheadStep={playheadStep}
            currentBar={currentBar}
            onChangeBpm={(bpm) =>
              setState((prev) => ({
                ...prev,
                bpm: Math.max(MIN_BPM, Math.min(MAX_BPM, bpm)),
              }))
            }
            onTogglePlay={togglePlay}
            onSelectVoice={(selectedVoice) =>
              setR8State((prev) => ({ ...prev, selectedVoice }))
            }
            onAuditionVoice={(voiceId) => auditionR8Voice(voiceId, r8Ref.current)}
            onToggleStep={(voiceId, stepIdx) =>
              setR8State((prev) => {
                const next = toggleR8Step(prev, voiceId, stepIdx);
                const turnedOn = next.patterns[next.activePatternIndex].steps[voiceId][stepIdx];
                if (turnedOn) {
                  auditionR8Voice(voiceId, next);
                }
                return { ...next, selectedVoice: voiceId };
              })
            }
            onSetActiveParamValue={(val) =>
              setR8State((prev) => setR8ActiveParamValue(prev, val))
            }
            onSelectParam={(activeParam) =>
              setR8State((prev) => ({ ...prev, activeParam }))
            }
            onSelectEditMode={(editMode) =>
              setR8State((prev) => ({ ...prev, editMode }))
            }
            onSelectMainMode={(mainMode) =>
              setR8State((prev) => ({ ...prev, mainMode }))
            }
            onSelectPattern={(activePatternIndex) =>
              setR8State((prev) => ({ ...prev, activePatternIndex }))
            }
            onChangeMaster={(masterVolume) =>
              setR8State((prev) => ({ ...prev, masterVolume }))
            }
            onToggleFlam={() =>
              setR8State((prev) => ({ ...prev, flamActive: !prev.flamActive }))
            }
            onToggleRoll={() =>
              setR8State((prev) => ({ ...prev, rollActive: !prev.rollActive }))
            }
            onToggleErase={() =>
              setR8State((prev) => ({ ...prev, eraseActive: !prev.eraseActive }))
            }
            onClearVoice={() =>
              setR8State((prev) => clearR8VoiceSteps(prev, prev.selectedVoice))
            }
            onClearPattern={() =>
              setR8State((prev) => clearR8Pattern(prev))
            }
            onLoadPreset={(presetId) => {
              const preset = R8_PRESETS.find((p) => p.id === presetId);
              setR8State((prev) => loadR8Preset(prev, presetId));
              if (preset) {
                setState((prev) => ({ ...prev, bpm: preset.bpm }));
              }
            }}
          />
        )}
        {(unitMode === 'MPC3000' || unitMode === 'ALL') && (
          <Mpc3000Shell
            state={mpcState}
            bpm={state.bpm}
            isPlaying={isPlaying}
            playheadStep={playheadStep}
            currentBar={currentBar}
            onChangeBpm={(bpm) =>
              setState((prev) => ({
                ...prev,
                bpm: Math.max(MIN_BPM, Math.min(MAX_BPM, bpm)),
              }))
            }
            onTogglePlay={togglePlay}
            onSelectBank={(activeBank) =>
              setMpcState((prev) => ({ ...prev, activeBank }))
            }
            onSelectPad={(selectedPad) =>
              setMpcState((prev) => ({ ...prev, selectedPad }))
            }
            onAuditionPad={(padIdx) => auditionMpcPad(padIdx, mpcRef.current)}
            onToggleStep={(padIdx, stepIdx) =>
              setMpcState((prev) => {
                const next = toggleMpcStep(prev, padIdx, stepIdx);
                const turnedOn = next.steps[next.activeBank][padIdx][stepIdx];
                if (turnedOn) auditionMpcPad(padIdx, next);
                return next;
              })
            }
            onToggleFullLevel={() =>
              setMpcState((prev) => ({ ...prev, fullLevel: !prev.fullLevel }))
            }
            onToggle16Levels={() =>
              setMpcState((prev) => ({ ...prev, sixteenLevels: !prev.sixteenLevels }))
            }
            onToggleOverdub={() =>
              setMpcState((prev) => ({ ...prev, overdub: !prev.overdub }))
            }
            onToggleRecordArm={() =>
              setMpcState((prev) => ({ ...prev, recordArmed: !prev.recordArmed }))
            }
            onToggleErase={() =>
              setMpcState((prev) => ({ ...prev, eraseMode: !prev.eraseMode }))
            }
            onCycleSwing={() =>
              setMpcState((prev) => ({ ...prev, swing: cycleMpcSwing(prev.swing) }))
            }
            onChangeNoteVariation={(noteVariation) =>
              setMpcState((prev) => ({ ...prev, noteVariation }))
            }
            onChangeMaster={(masterVolume) =>
              setMpcState((prev) => ({ ...prev, masterVolume }))
            }
            onChangeRecordGain={(recordGain) =>
              setMpcState((prev) => ({ ...prev, recordGain }))
            }
            onChangeContrast={(contrast) =>
              setMpcState((prev) => ({ ...prev, contrast }))
            }
            onUpdatePadParam={(padIdx, key, val) =>
              setMpcState((prev) => updateMpcPadParam(prev, padIdx, key, val))
            }
            onLoadPreset={(presetId) => {
              const preset = MPC_PRESETS.find((p) => p.id === presetId);
              setMpcState((prev) => loadMpcPreset(prev, presetId));
              if (preset) {
                setState((prev) => ({ ...prev, bpm: preset.bpm }));
              }
            }}
            onClearPad={() =>
              setMpcState((prev) => clearMpcPad(prev, prev.selectedPad))
            }
            onClearBank={() =>
              setMpcState((prev) => clearMpcBank(prev))
            }
          />
        )}
        {(unitMode === 'TR909' || unitMode === 'ALL') && (
          <Tr909Shell
            state={tr909State}
            bpm={state.bpm}
            isPlaying={isPlaying}
            playheadStep={playheadStep}
            onChangeBpm={(bpm) =>
              setState((prev) => ({
                ...prev,
                bpm: Math.max(MIN_BPM, Math.min(MAX_BPM, bpm)),
              }))
            }
            onTogglePlay={togglePlay}
            onSelectVoice={(row) =>
              setTr909State((prev) => ({ ...prev, selectedVoice: row }))
            }
            onAuditionVoice={(voiceId) => auditionTr909Voice(voiceId, tr909Ref.current)}
            onToggleStep={(stepIdx) =>
              setTr909State((prev) => {
                const next = toggleTr909Step(prev, prev.selectedVoice, stepIdx);
                const turnedOn = next.patterns[next.activePatternIndex].steps[next.selectedVoice][stepIdx];
                if (turnedOn && next.selectedVoice !== 'ac') {
                  auditionTr909Voice(next.selectedVoice, next);
                }
                return next;
              })
            }
            onUpdateVoiceParam={(voiceId, param, value) =>
              setTr909State((prev) => updateTr909VoiceParam(prev, voiceId, param, value))
            }
            onChangeTotalAccent={(totalAccent) =>
              setTr909State((prev) => ({ ...prev, totalAccent }))
            }
            onChangeMaster={(masterVolume) =>
              setTr909State((prev) => ({ ...prev, masterVolume }))
            }
            onCycleShuffle={() =>
              setTr909State((prev) => ({ ...prev, shuffle: (prev.shuffle + 1) % 7 }))
            }
            onToggleFlam={() =>
              setTr909State((prev) => ({ ...prev, flamOn: !prev.flamOn }))
            }
            onSelectPattern={(activePatternIndex) =>
              setTr909State((prev) => ({ ...prev, activePatternIndex }))
            }
            onLoadPreset={(presetId) => {
              const preset = TR909_PRESETS.find((p) => p.id === presetId);
              setTr909State((prev) => loadTr909Preset(prev, presetId));
              if (preset) {
                setState((prev) => ({ ...prev, bpm: preset.bpm }));
              }
            }}
            onClearPattern={() =>
              setTr909State((prev) => clearTr909Pattern(prev))
            }
          />
        )}
        {(unitMode === 'OCTATRACK' || unitMode === 'ALL') && (
          <OctatrackShell
            state={octatrackState}
            bpm={state.bpm}
            isPlaying={isPlaying}
            playheadStep={playheadStep}
            onChangeBpm={(bpm) =>
              setState((prev) => ({
                ...prev,
                bpm: Math.max(MIN_BPM, Math.min(MAX_BPM, bpm)),
              }))
            }
            onTogglePlay={togglePlay}
            onSelectTrack={(selectedTrack) =>
              setOctatrackState((prev) => ({ ...prev, selectedTrack }))
            }
            onAuditionTrack={(trackId) => auditionOctatrackTrack(trackId, octatrackRef.current)}
            onToggleMute={(trackId) =>
              setOctatrackState((prev) => toggleOctatrackMute(prev, trackId))
            }
            onSelectPage={(activePage) =>
              setOctatrackState((prev) => ({ ...prev, activePage }))
            }
            onUpdateEncoder={(trackId, key, value) =>
              setOctatrackState((prev) => updateOctatrackEncoder(prev, trackId, key, value))
            }
            onToggleStep={(stepIdx) =>
              setOctatrackState((prev) => {
                const trackMeta = OCTATRACK_TRACK_META[prev.selectedTrack] ?? OCTATRACK_TRACK_META[0];
                const next = toggleOctatrackStep(prev, trackMeta.id, stepIdx);
                const turnedOn = next.patterns[next.activePatternIndex].steps[trackMeta.id][stepIdx];
                if (turnedOn) auditionOctatrackTrack(trackMeta.id, next);
                return next;
              })
            }
            onChangeCrossfader={(crossfader) =>
              setOctatrackState((prev) => ({ ...prev, crossfader }))
            }
            onCycleSceneMode={() =>
              setOctatrackState((prev) => {
                const idx = OCTATRACK_SCENE_MODES.indexOf(prev.sceneMode);
                return {
                  ...prev,
                  sceneMode: OCTATRACK_SCENE_MODES[(idx + 1) % OCTATRACK_SCENE_MODES.length],
                };
              })
            }
            onToggleRecordArm={() =>
              setOctatrackState((prev) => ({ ...prev, recordArmed: !prev.recordArmed }))
            }
            onChangeMaster={(masterVolume) =>
              setOctatrackState((prev) => ({ ...prev, masterVolume }))
            }
            onChangeHeadphones={(headphonesVol) =>
              setOctatrackState((prev) => ({ ...prev, headphonesVol }))
            }
            onSelectPattern={(activePatternIndex) =>
              setOctatrackState((prev) => ({ ...prev, activePatternIndex }))
            }
            onLoadPreset={(presetId) => {
              const preset = OCTATRACK_PRESETS.find((p) => p.id === presetId);
              setOctatrackState((prev) => loadOctatrackPreset(prev, presetId));
              if (preset) {
                setState((prev) => ({ ...prev, bpm: preset.bpm }));
              }
            }}
            onClearTrack={() =>
              setOctatrackState((prev) => {
                const trackMeta = OCTATRACK_TRACK_META[prev.selectedTrack] ?? OCTATRACK_TRACK_META[0];
                return clearOctatrackTrack(prev, trackMeta.id);
              })
            }
          />
        )}
        {(unitMode === 'RYTM' || unitMode === 'ALL') && (
          <AnalogRytmShell
            state={rytmState}
            bpm={state.bpm}
            isPlaying={isPlaying}
            playheadStep={playheadStep}
            onChangeBpm={(bpm) =>
              setState((prev) => ({
                ...prev,
                bpm: Math.max(MIN_BPM, Math.min(MAX_BPM, bpm)),
              }))
            }
            onTogglePlay={togglePlay}
            onSelectVoice={(selectedVoice) =>
              setRytmState((prev) => ({ ...prev, selectedVoice }))
            }
            onAuditionVoice={(voiceId) => auditionAnalogRytmVoice(voiceId, rytmRef.current)}
            onToggleMute={(voiceId) =>
              setRytmState((prev) => toggleRytmMute(prev, voiceId))
            }
            onSelectPage={(activePage) =>
              setRytmState((prev) => ({ ...prev, activePage }))
            }
            onSelectPadMode={(padMode) =>
              setRytmState((prev) => ({ ...prev, padMode }))
            }
            onUpdateEncoder={(voiceId, key, value) =>
              setRytmState((prev) => updateRytmEncoder(prev, voiceId, key, value))
            }
            onToggleStep={(stepIdx) =>
              setRytmState((prev) => {
                const next = toggleRytmStep(prev, prev.selectedVoice, stepIdx);
                const turnedOn = next.patterns[next.activePatternIndex].steps[prev.selectedVoice][stepIdx];
                if (turnedOn) auditionAnalogRytmVoice(prev.selectedVoice, next);
                return next;
              })
            }
            onChangeQper={(qperAmount) =>
              setRytmState((prev) => ({ ...prev, qperAmount }))
            }
            onChangeMainVolume={(mainVolume) =>
              setRytmState((prev) => ({ ...prev, mainVolume }))
            }
            onToggleFill={() =>
              setRytmState((prev) => ({ ...prev, fillActive: !prev.fillActive }))
            }
            onToggleRetrig={() =>
              setRytmState((prev) => ({ ...prev, retrigOn: !prev.retrigOn }))
            }
            onToggleAccent={() =>
              setRytmState((prev) => ({ ...prev, accentOn: !prev.accentOn }))
            }
            onToggleRecordArm={() =>
              setRytmState((prev) => ({ ...prev, recordArmed: !prev.recordArmed }))
            }
            onSelectPattern={(activePatternIndex) =>
              setRytmState((prev) => ({ ...prev, activePatternIndex }))
            }
            onLoadPreset={(presetId) => {
              const preset = RYTM_PRESETS.find((p) => p.id === presetId);
              setRytmState((prev) => loadRytmPreset(prev, presetId));
              if (preset) {
                setState((prev) => ({ ...prev, bpm: preset.bpm }));
              }
            }}
            onClearVoice={() =>
              setRytmState((prev) => clearRytmVoice(prev, prev.selectedVoice))
            }
          />
        )}
      </section>

      {/* Quiet studio footer with mobile crank fallback & compact shortcut guide */}
      <footer
        className={`flex w-full flex-wrap items-center justify-between gap-3 border-t border-[#181a1d]/10 pt-3 text-[12px] text-[#555a61] ${
          unitMode === 'ALL'
            ? 'max-w-[1440px]'
            : unitMode === 'TR808' ||
              unitMode === 'R8' ||
              unitMode === 'MPC3000' ||
              unitMode === 'TR909' ||
              unitMode === 'OCTATRACK' ||
              unitMode === 'RYTM'
            ? 'max-w-[1040px]'
            : 'max-w-[900px]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px]">
          <span>Space: Play/Stop</span>
          <span aria-hidden="true">·</span>
          <span>R: Rec WAV</span>
          <span aria-hidden="true">·</span>
          {unitMode === 'TR808' || unitMode === 'TR909' ? (
            <>
              <span>Keys: Toggle steps</span>
              <span aria-hidden="true">·</span>
              <span>Knobs: Drag vertically or scroll</span>
            </>
          ) : unitMode === 'OCTATRACK' ? (
            <>
              <span>T1–T8: Select / Dub</span>
              <span aria-hidden="true">·</span>
              <span>Crossfader: Morph Scene A↔B</span>
              <span aria-hidden="true">·</span>
              <span>Encoders: Drag vertically</span>
            </>
          ) : unitMode === 'RYTM' ? (
            <>
              <span>Pads 1–12: Play / Mute</span>
              <span aria-hidden="true">·</span>
              <span>QPER: Macro Drive</span>
              <span aria-hidden="true">·</span>
              <span>FILL: Drum Fill</span>
            </>
          ) : unitMode === 'R8' ? (
            <>
              <span>Pads: Trigger drums</span>
              <span aria-hidden="true">·</span>
              <span>LCD Grid: Toggle steps</span>
              <span aria-hidden="true">·</span>
              <span>Faders: Drag vertically</span>
            </>
          ) : unitMode === 'MPC3000' ? (
            <>
              <span>Pads 1–16: Hit or Overdub</span>
              <span aria-hidden="true">·</span>
              <span>Blue LCD: Toggle steps</span>
              <span aria-hidden="true">·</span>
              <span>Jog Wheel: Drag for BPM</span>
            </>
          ) : (
            <>
              <span>Arrows: Navigate</span>
              <span aria-hidden="true">·</span>
              <span>A/Z: Enter or Toggle</span>
              <span aria-hidden="true">·</span>
              <span>Crank: {crankTargetLabel}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Touch/Mobile crank quick step buttons */}
          {unitMode !== 'TR808' &&
            unitMode !== 'R8' &&
            unitMode !== 'MPC3000' &&
            unitMode !== 'TR909' &&
            unitMode !== 'OCTATRACK' &&
            unitMode !== 'RYTM' && (
            <div className="flex items-center gap-1 sm:hidden">
              <button
                type="button"
                onClick={() => handleCrankStep(-1, crankAngleDeg - 24)}
                className="rounded border border-[#181a1d]/25 bg-white/75 px-2 py-1 text-[11px] font-semibold text-[#181a1d]"
                aria-label="Turn crank down"
              >
                Crank −
              </button>
              <button
                type="button"
                onClick={() => handleCrankStep(1, crankAngleDeg + 24)}
                className="rounded border border-[#181a1d]/25 bg-white/75 px-2 py-1 text-[11px] font-semibold text-[#181a1d]"
                aria-label="Turn crank up"
              >
                Crank +
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setState((prev) => ({
                ...prev,
                masterVolume: prev.masterVolume > 0 ? 0 : 82,
              }));
            }}
            className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#3b4046] hover:text-[#181a1d]"
            aria-label={state.masterVolume > 0 ? 'Mute master output' : 'Unmute master output'}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{state.masterVolume}%</span>
          </button>

          <button
            type="button"
            onClick={() => {
              synthEngine.stop();
              setIsPlaying(false);
              if (unitMode === 'TR808') {
                setTr808State((prev) => loadTr808Preset(prev, 'electro'));
              } else if (unitMode === 'R8') {
                setR8State((prev) => loadR8Preset(prev, 'human-groove'));
              } else if (unitMode === 'MPC3000') {
                setMpcState((prev) => loadMpcPreset(prev, 'boom-bap'));
              } else if (unitMode === 'TR909') {
                setTr909State((prev) => loadTr909Preset(prev, 'detroit-909'));
              } else if (unitMode === 'OCTATRACK') {
                setOctatrackState((prev) => loadOctatrackPreset(prev, 'dub-techno'));
              } else if (unitMode === 'RYTM') {
                setRytmState((prev) => loadRytmPreset(prev, 'cinder'));
              } else if (unitMode === 'ALL') {
                setState(loadPresetIntoActivePattern(state, 'berlin-138'));
                setTr808State((prev) => loadTr808Preset(prev, 'electro'));
                setR8State((prev) => loadR8Preset(prev, 'human-groove'));
                setMpcState((prev) => loadMpcPreset(prev, 'boom-bap'));
                setTr909State((prev) => loadTr909Preset(prev, 'detroit-909'));
                setOctatrackState((prev) => loadOctatrackPreset(prev, 'dub-techno'));
                setRytmState((prev) => loadRytmPreset(prev, 'cinder'));
              } else {
                setState(loadPresetIntoActivePattern(state, 'berlin-138'));
              }
            }}
            className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#3b4046] hover:text-[#181a1d]"
            title={
              unitMode === 'TR808'
                ? 'Reload ELECTRO groove'
                : unitMode === 'R8'
                ? 'Reload HUMAN GROOVE preset'
                : unitMode === 'MPC3000'
                ? 'Reload BOOM BAP 94 groove'
                : unitMode === 'TR909'
                ? 'Reload DETROIT groove'
                : unitMode === 'OCTATRACK'
                ? 'Reload DUB TECHNO groove'
                : unitMode === 'RYTM'
                ? 'Reload K109:CINDER kit'
                : 'Reload default groove'
            }
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </footer>
    </main>
  );
}
