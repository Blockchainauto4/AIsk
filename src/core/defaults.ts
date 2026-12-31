import {
  KitName,
  PatternBank,
  PresetDefinition,
  SequencerState,
  StepData,
  STEPS_PER_PATTERN,
  TrackData,
  TrackId,
} from '../types/sequencer';

export const TRACK_META: Array<{
  id: TrackId;
  name: string;
  toneCode: string;
  baseNote: number;
  defaultFx: TrackData['fx'];
  defaultLevel: number;
}> = [
  { id: 'kick', name: 'KICK', toneCode: 'T01', baseNote: 36, defaultFx: 'DRY', defaultLevel: 92 },
  { id: 'bass', name: 'BASS', toneCode: 'T06', baseNote: 33, defaultFx: 'DRY', defaultLevel: 100 },
  { id: 'hat', name: 'HAT', toneCode: 'T03', baseNote: 42, defaultFx: 'DRY', defaultLevel: 82 },
  { id: 'open', name: 'OPEN', toneCode: 'T04', baseNote: 46, defaultFx: 'DLY', defaultLevel: 76 },
  { id: 'snare', name: 'SNARE', toneCode: 'T02', baseNote: 38, defaultFx: 'REV', defaultLevel: 84 },
  { id: 'clap', name: 'CLAP', toneCode: 'T05', baseNote: 39, defaultFx: 'REV', defaultLevel: 78 },
  { id: 'perc', name: 'PERC', toneCode: 'T08', baseNote: 48, defaultFx: 'DLY', defaultLevel: 74 },
  { id: 'stab', name: 'STAB', toneCode: 'T11', baseNote: 45, defaultFx: 'REV', defaultLevel: 68 },
  { id: 'chord', name: 'CHORD', toneCode: 'T09', baseNote: 45, defaultFx: 'REV', defaultLevel: 64 },
  { id: 'pluck', name: 'PLUCK', toneCode: 'T07', baseNote: 57, defaultFx: 'DLY', defaultLevel: 72 },
  { id: 'lead', name: 'LEAD', toneCode: 'T10', baseNote: 57, defaultFx: 'DLY', defaultLevel: 62 },
  { id: 'fx', name: 'FX', toneCode: 'T12', baseNote: 69, defaultFx: 'REV', defaultLevel: 58 },
];

export const KITS: KitName[] = ['TECHNO', 'HOUSE', 'ACID', 'LO-FI'];

export function createEmptyStep(velocity = 100, prob = 100, note = 0): StepData {
  return { active: false, velocity, prob, note };
}

export function createEmptyTracks(): TrackData[] {
  return TRACK_META.map((meta, idx) => ({
    id: meta.id,
    index: idx + 1,
    name: meta.name,
    channelLabel: `CH${String(idx + 1).padStart(2, '0')}`,
    toneCode: meta.toneCode,
    fx: meta.defaultFx,
    level: meta.defaultLevel,
    muted: false,
    solo: false,
    baseNote: meta.baseNote,
    steps: Array.from({ length: STEPS_PER_PATTERN }, () => createEmptyStep(100, 100, 0)),
  }));
}

export const PRESETS: PresetDefinition[] = [
  {
    id: 'berlin-138',
    name: 'BERLIN 138',
    bpm: 138,
    swing: 50,
    kit: 'TECHNO',
    tracks: [
      {
        id: 'kick',
        fx: 'DRV',
        level: 94,
        steps: [
          { step: 0, velocity: 92 },
          { step: 4, velocity: 112 },
          { step: 8, velocity: 115 },
          { step: 12, velocity: 108 },
        ],
      },
      {
        id: 'bass',
        fx: 'DRY',
        level: 100,
        toneCode: 'T06',
        steps: [
          { step: 2, velocity: 110, note: 0 },
          { step: 5, velocity: 88, note: 0 },
          { step: 6, velocity: 116, note: 3 },
          { step: 10, velocity: 108, note: 0 },
          { step: 13, velocity: 94, note: 7 },
          { step: 14, velocity: 112, note: 5 },
          { step: 15, velocity: 82, note: 3 },
        ],
      },
      {
        id: 'hat',
        fx: 'DRY',
        level: 80,
        steps: [
          { step: 0, velocity: 62 },
          { step: 1, velocity: 46 },
          { step: 2, velocity: 114 },
          { step: 3, velocity: 54 },
          { step: 4, velocity: 68 },
          { step: 5, velocity: 42 },
          { step: 6, velocity: 118 },
          { step: 7, velocity: 58 },
          { step: 8, velocity: 64 },
          { step: 9, velocity: 48 },
          { step: 10, velocity: 116 },
          { step: 11, velocity: 56 },
          { step: 12, velocity: 66 },
          { step: 13, velocity: 44 },
          { step: 14, velocity: 120 },
          { step: 15, velocity: 72, prob: 75 },
        ],
      },
      {
        id: 'open',
        fx: 'DLY',
        level: 72,
        steps: [
          { step: 2, velocity: 98 },
          { step: 6, velocity: 104 },
          { step: 10, velocity: 96 },
          { step: 14, velocity: 108, prob: 85 },
        ],
      },
      {
        id: 'snare',
        fx: 'REV',
        level: 78,
        steps: [
          { step: 4, velocity: 94 },
          { step: 12, velocity: 102 },
          { step: 15, velocity: 62, prob: 45 },
        ],
      },
      {
        id: 'clap',
        fx: 'REV',
        level: 84,
        steps: [
          { step: 4, velocity: 114 },
          { step: 12, velocity: 118 },
        ],
      },
      {
        id: 'perc',
        fx: 'DLY',
        level: 76,
        steps: [
          { step: 1, velocity: 82, note: 0 },
          { step: 3, velocity: 96, note: 5 },
          { step: 7, velocity: 88, note: 3 },
          { step: 11, velocity: 104, note: 7 },
          { step: 14, velocity: 76, note: 0, prob: 70 },
        ],
      },
      {
        id: 'stab',
        fx: 'REV',
        level: 68,
        steps: [
          { step: 0, velocity: 96, note: 0 },
          { step: 6, velocity: 84, note: 3, prob: 80 },
          { step: 11, velocity: 92, note: 5, prob: 65 },
        ],
      },
      {
        id: 'chord',
        fx: 'REV',
        level: 62,
        steps: [
          { step: 0, velocity: 90, note: 0 },
          { step: 10, velocity: 78, note: 7, prob: 60 },
        ],
      },
      {
        id: 'pluck',
        fx: 'DLY',
        level: 70,
        steps: [
          { step: 3, velocity: 92, note: 0 },
          { step: 6, velocity: 86, note: 3 },
          { step: 9, velocity: 98, note: 7 },
          { step: 14, velocity: 88, note: 12, prob: 75 },
        ],
      },
      {
        id: 'lead',
        fx: 'DLY',
        level: 58,
        steps: [
          { step: 7, velocity: 78, note: 10, prob: 55 },
          { step: 15, velocity: 86, note: 12, prob: 65 },
        ],
      },
      {
        id: 'fx',
        fx: 'REV',
        level: 56,
        steps: [{ step: 0, velocity: 74, prob: 40 }],
      },
    ],
  },
  {
    id: 'house-126',
    name: 'ROOFTOP 126',
    bpm: 126,
    swing: 58,
    kit: 'HOUSE',
    tracks: [
      {
        id: 'kick',
        level: 92,
        steps: [
          { step: 0, velocity: 118 },
          { step: 4, velocity: 112 },
          { step: 8, velocity: 118 },
          { step: 12, velocity: 114 },
        ],
      },
      {
        id: 'bass',
        level: 96,
        steps: [
          { step: 2, velocity: 106, note: 0 },
          { step: 6, velocity: 110, note: 5 },
          { step: 7, velocity: 80, note: 7 },
          { step: 10, velocity: 112, note: 3 },
          { step: 14, velocity: 104, note: 0 },
        ],
      },
      {
        id: 'hat',
        level: 84,
        steps: [
          { step: 1, velocity: 64 },
          { step: 3, velocity: 72 },
          { step: 5, velocity: 64 },
          { step: 7, velocity: 78 },
          { step: 9, velocity: 64 },
          { step: 11, velocity: 72 },
          { step: 13, velocity: 68 },
          { step: 15, velocity: 86 },
        ],
      },
      {
        id: 'open',
        level: 82,
        steps: [
          { step: 2, velocity: 108 },
          { step: 6, velocity: 104 },
          { step: 10, velocity: 108 },
          { step: 14, velocity: 102 },
        ],
      },
      {
        id: 'clap',
        level: 88,
        steps: [
          { step: 4, velocity: 116 },
          { step: 12, velocity: 120 },
        ],
      },
      {
        id: 'perc',
        level: 72,
        steps: [
          { step: 3, velocity: 88, note: 3 },
          { step: 6, velocity: 78, note: 0 },
          { step: 9, velocity: 92, note: 5 },
          { step: 13, velocity: 84, note: 7 },
        ],
      },
      {
        id: 'chord',
        fx: 'REV',
        level: 76,
        steps: [
          { step: 0, velocity: 102, note: 0 },
          { step: 3, velocity: 88, note: 0 },
          { step: 6, velocity: 96, note: 5 },
          { step: 10, velocity: 92, note: 3 },
        ],
      },
      {
        id: 'pluck',
        fx: 'DLY',
        level: 68,
        steps: [
          { step: 2, velocity: 76, note: 7 },
          { step: 11, velocity: 88, note: 12 },
        ],
      },
    ],
  },
  {
    id: 'acid-132',
    name: 'ACID 132',
    bpm: 132,
    swing: 54,
    kit: 'ACID',
    tracks: [
      {
        id: 'kick',
        fx: 'DRV',
        level: 95,
        steps: [
          { step: 0, velocity: 122 },
          { step: 4, velocity: 116 },
          { step: 8, velocity: 122 },
          { step: 12, velocity: 114 },
          { step: 15, velocity: 76, prob: 50 },
        ],
      },
      {
        id: 'bass',
        fx: 'DRV',
        level: 100,
        steps: [
          { step: 0, velocity: 118, note: 0 },
          { step: 2, velocity: 104, note: 12 },
          { step: 3, velocity: 120, note: 3 },
          { step: 5, velocity: 92, note: 0 },
          { step: 6, velocity: 116, note: 7 },
          { step: 8, velocity: 110, note: 0 },
          { step: 10, velocity: 122, note: 10 },
          { step: 11, velocity: 88, note: 7 },
          { step: 13, velocity: 114, note: 3 },
          { step: 14, velocity: 120, note: 12 },
          { step: 15, velocity: 96, note: 5 },
        ],
      },
      {
        id: 'hat',
        level: 80,
        steps: [
          { step: 0, velocity: 78 },
          { step: 2, velocity: 112 },
          { step: 4, velocity: 82 },
          { step: 6, velocity: 116 },
          { step: 8, velocity: 78 },
          { step: 10, velocity: 112 },
          { step: 12, velocity: 82 },
          { step: 14, velocity: 118 },
        ],
      },
      {
        id: 'snare',
        level: 86,
        steps: [
          { step: 4, velocity: 112 },
          { step: 12, velocity: 116 },
        ],
      },
      {
        id: 'stab',
        fx: 'DLY',
        level: 72,
        steps: [
          { step: 4, velocity: 88, note: 0, prob: 70 },
          { step: 14, velocity: 96, note: 7, prob: 85 },
        ],
      },
      {
        id: 'fx',
        fx: 'REV',
        level: 66,
        steps: [{ step: 12, velocity: 84, prob: 60 }],
      },
    ],
  },
  {
    id: 'break-142',
    name: 'BREAK 142',
    bpm: 142,
    swing: 56,
    kit: 'LO-FI',
    tracks: [
      {
        id: 'kick',
        level: 94,
        steps: [
          { step: 0, velocity: 120 },
          { step: 3, velocity: 92 },
          { step: 10, velocity: 116 },
        ],
      },
      {
        id: 'snare',
        fx: 'REV',
        level: 92,
        steps: [
          { step: 4, velocity: 120 },
          { step: 7, velocity: 68 },
          { step: 9, velocity: 72 },
          { step: 12, velocity: 118 },
          { step: 15, velocity: 84 },
        ],
      },
      {
        id: 'hat',
        level: 82,
        steps: Array.from({ length: 16 }, (_, i) => ({
          step: i,
          velocity: i % 2 === 0 ? 102 : 58,
        })),
      },
      {
        id: 'open',
        level: 70,
        steps: [{ step: 6, velocity: 96 }, { step: 14, velocity: 88 }],
      },
      {
        id: 'bass',
        level: 94,
        steps: [
          { step: 0, velocity: 118, note: 0 },
          { step: 6, velocity: 98, note: 3 },
          { step: 10, velocity: 112, note: -2 },
          { step: 13, velocity: 90, note: 0 },
        ],
      },
      {
        id: 'chord',
        fx: 'REV',
        level: 74,
        steps: [
          { step: 0, velocity: 94, note: 0 },
          { step: 8, velocity: 86, note: 5 },
        ],
      },
      {
        id: 'lead',
        fx: 'DLY',
        level: 66,
        steps: [
          { step: 2, velocity: 78, note: 7 },
          { step: 6, velocity: 84, note: 10 },
          { step: 11, velocity: 92, note: 12, prob: 75 },
        ],
      },
    ],
  },
];

export function buildTracksFromPreset(preset: PresetDefinition): TrackData[] {
  const tracks = createEmptyTracks();
  for (const pt of preset.tracks) {
    const target = tracks.find((t) => t.id === pt.id);
    if (!target) continue;
    if (pt.fx) target.fx = pt.fx;
    if (typeof pt.level === 'number') target.level = pt.level;
    if (pt.toneCode) target.toneCode = pt.toneCode;
    if (typeof pt.muted === 'boolean') target.muted = pt.muted;
    for (const s of pt.steps) {
      if (s.step >= 0 && s.step < STEPS_PER_PATTERN) {
        target.steps[s.step] = {
          active: true,
          velocity: s.velocity ?? 108,
          prob: s.prob ?? 100,
          note: s.note ?? 0,
        };
      }
    }
  }
  return tracks;
}

export function createInitialPatterns(): PatternBank[] {
  return [
    { id: 0, label: 'P1', tracks: buildTracksFromPreset(PRESETS[0]) },
    { id: 1, label: 'P2', tracks: buildTracksFromPreset(PRESETS[1]) },
    { id: 2, label: 'P3', tracks: buildTracksFromPreset(PRESETS[2]) },
    { id: 3, label: 'P4', tracks: buildTracksFromPreset(PRESETS[3]) },
  ];
}

export function createInitialState(): SequencerState {
  return {
    version: 1,
    bpm: 138,
    swing: 50,
    bars: 1,
    kit: 'TECHNO',
    masterVolume: 82,
    filterCutoff: 96,
    activePatternIndex: 0,
    patterns: createInitialPatterns(),
    selectedTrackIndex: 1, // 02 BASS selected initially (matches Screenshot 2)
    selectedStepIndex: 8, // Step 09 selected initially (matches Screenshot 1)
    activeSeqParam: 'VELOCITY',
    activeTab: 'MIX',
    view: 'MIX',
    presetName: 'BERLIN 138',
    delayOn: true,
    reverbOn: true,
    rollActive: false,
  };
}
