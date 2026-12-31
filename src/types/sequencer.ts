export type TopTab = 'LIVE' | 'MIX' | 'SET';

export type ScreenView = 'MIX' | 'SEQ' | 'LIVE' | 'SET';

export type TrackId =
  | 'kick'
  | 'bass'
  | 'hat'
  | 'open'
  | 'snare'
  | 'clap'
  | 'perc'
  | 'stab'
  | 'chord'
  | 'pluck'
  | 'lead'
  | 'fx';

export type FxSend = 'DRY' | 'REV' | 'DLY' | 'DRV';

export type SeqParam = 'VELOCITY' | 'PROB' | 'NOTE';

export type KitName = 'TECHNO' | 'HOUSE' | 'ACID' | 'LO-FI';

export interface StepData {
  active: boolean;
  /** Velocity 1..127 */
  velocity: number;
  /** Probability 0..100 */
  prob: number;
  /** Semitone offset relative to track base note (-12..+24) */
  note: number;
}

export interface TrackData {
  id: TrackId;
  index: number; // 1..12
  name: string;
  channelLabel: string; // CH01..CH12
  toneCode: string; // T01..T12
  fx: FxSend;
  level: number; // 0..100
  muted: boolean;
  solo: boolean;
  baseNote: number; // MIDI note number
  steps: StepData[]; // length 16
}

export interface PatternBank {
  id: number; // 0..3
  label: string; // P1..P4
  tracks: TrackData[];
}

export interface SequencerState {
  version: number;
  bpm: number; // 60..200
  swing: number; // 50..75
  bars: number; // 1, 2, or 4
  kit: KitName;
  masterVolume: number; // 0..100
  filterCutoff: number; // 0..100 (mapped logarithmically 120Hz..18kHz)
  activePatternIndex: number; // 0..3
  patterns: PatternBank[];
  selectedTrackIndex: number; // 0..11
  selectedStepIndex: number; // 0..15
  activeSeqParam: SeqParam;
  activeTab: TopTab;
  view: ScreenView;
  presetName: string;
  delayOn: boolean;
  reverbOn: boolean;
  rollActive: boolean;
}

export interface PresetDefinition {
  id: string;
  name: string;
  bpm: number;
  swing: number;
  kit: KitName;
  tracks: Array<{
    id: TrackId;
    fx?: FxSend;
    level?: number;
    toneCode?: string;
    muted?: boolean;
    steps: Array<{ step: number; velocity?: number; prob?: number; note?: number }>;
  }>;
}

export const STEPS_PER_PATTERN = 16;
export const TRACK_COUNT = 12;
export const MIN_BPM = 60;
export const MAX_BPM = 200;
export const MIN_SWING = 50;
export const MAX_SWING = 75;
export const STORAGE_KEY = 'sequentia_groovebox_v1';
