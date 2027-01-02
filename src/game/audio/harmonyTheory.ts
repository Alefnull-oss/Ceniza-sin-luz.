import { getPattern } from 'euclidean-rhythms';
import { createNoise2D } from 'simplex-noise';
import { Chord, Note, Scale } from 'tonal';
import type { MusicMood } from '../types';

export interface BarHarmony {
  chordSymbol: string;
  bassNote: string;
  padVoicing: string[];
  arpNotes: string[];
  scaleNotes: string[];
}

export interface MoodScoreProfile {
  bpm: number;
  bpmPhase2?: number;
  stepsPerBar: number;
  subdivision: '8n' | '8t' | '16n';
  scaleName: string;
  droneMidis: number[];
  windLevel: number;
  droneLevel: number;
  reverbWet: number;
  delayWet: number;
  progressionA: string[];
  progressionB: string[];
  /** Melodic contour degrees (0-indexed into scale, null = rest) */
  melodyA: (number | null)[];
  melodyB: (number | null)[];
  /** Eerie music-box / celesta counter-melody degrees */
  chimePattern: (number | null)[];
  /** Euclidean pulse masks for harp, tomb drum, brushed metal, and sand */
  harpPulse: number[];
  drumPulse: number[];
  drumPulsePhase2?: number[];
  metalPulse: number[];
}

const noise2D = createNoise2D();

/**
 * Smoothly voice-leads a chord symbol around a target MIDI center using Tonal's chord theory.
 */
export function buildVoicedChord(
  chordSymbol: string,
  centerMidi = 60,
  prevVoicing?: string[]
): string[] {
  const chord = Chord.get(chordSymbol);
  const pitchClasses = chord.notes.length > 0 ? chord.notes : ['D', 'F', 'A'];
  const prevMidis = (prevVoicing ?? [])
    .map((n) => Note.midi(n))
    .filter((m): m is number => m !== null);

  const voicedMidis: number[] = [];
  for (let i = 0; i < pitchClasses.length; i++) {
    const pc = pitchClasses[i];
    const baseMidi = Note.midi(`${pc}4`) ?? centerMidi;
    const anchor = prevMidis[i] ?? centerMidi + (i - 1) * 4;

    let bestMidi = baseMidi;
    let bestDist = Infinity;
    for (let oct = 2; oct <= 6; oct++) {
      const candidate = Note.midi(`${pc}${oct}`);
      if (candidate === null) continue;
      if (candidate < centerMidi - 14 || candidate > centerMidi + 14) continue;
      const dist = Math.abs(candidate - anchor);
      if (dist < bestDist) {
        bestDist = dist;
        bestMidi = candidate;
      }
    }
    voicedMidis.push(bestMidi);
  }

  // Sort low-to-high and prevent unison collisions
  voicedMidis.sort((a, b) => a - b);
  for (let i = 1; i < voicedMidis.length; i++) {
    if (voicedMidis[i] - voicedMidis[i - 1] < 2) {
      voicedMidis[i] += 12;
    }
  }
  voicedMidis.sort((a, b) => a - b);

  return voicedMidis.map((m) => Note.fromMidi(m)).filter(Boolean);
}

/**
 * Resolves the root bass note for a chord symbol (handles slash chords like Gm/D or A7/C#).
 */
export function resolveBassNote(chordSymbol: string, octave = 2): string {
  const chord = Chord.get(chordSymbol);
  const bassPc = chord.bass || chord.tonic || 'D';
  const candidate = `${bassPc}${octave}`;
  const midi = Note.midi(candidate);
  if (midi !== null && midi < 36) {
    return `${bassPc}${octave + 1}`;
  }
  if (midi !== null && midi > 52) {
    return `${bassPc}${octave - 1}`;
  }
  return candidate;
}

/**
 * Computes a two-octave scale note pool using Tonal's modal system.
 */
export function buildScalePool(scaleName: string, lowOctave = 4, octaves = 2): string[] {
  const scale = Scale.get(scaleName);
  const pcs = scale.notes.length > 0 ? scale.notes : ['D', 'E', 'F', 'G', 'A', 'B', 'C'];
  const pool: string[] = [];
  for (let o = 0; o < octaves; o++) {
    for (const pc of pcs) {
      pool.push(`${pc}${lowOctave + o}`);
    }
  }
  return pool;
}

/**
 * Builds rich harmonic context for a given bar inside a mood's A/B phrase cycle.
 */
export function buildBarHarmony(
  profile: MoodScoreProfile,
  barIndex: number,
  prevVoicing?: string[]
): BarHarmony {
  const totalCycle = profile.progressionA.length + profile.progressionB.length;
  const cyclePos = barIndex % totalCycle;
  const chordSymbol =
    cyclePos < profile.progressionA.length
      ? profile.progressionA[cyclePos]
      : profile.progressionB[cyclePos - profile.progressionA.length];

  const padVoicing = buildVoicedChord(chordSymbol, 60, prevVoicing);
  const bassNote = resolveBassNote(chordSymbol, 2);
  const scaleNotes = buildScalePool(profile.scaleName, 4, 2);

  // Build expressive arpeggio notes from chord tones + upper color extensions
  const chordTones = Chord.get(chordSymbol).notes;
  const arpBase = chordTones.length > 0 ? chordTones : ['D', 'F', 'A'];
  const arpNotes = [
    `${arpBase[0]}4`,
    `${arpBase[1 % arpBase.length]}4`,
    `${arpBase[2 % arpBase.length]}4`,
    `${arpBase[0]}5`,
    `${arpBase[3 % arpBase.length]}5`,
    `${arpBase[2 % arpBase.length]}5`,
  ];

  return {
    chordSymbol,
    bassNote,
    padVoicing,
    arpNotes,
    scaleNotes,
  };
}

/**
 * Smooth organic velocity humanization using 2D simplex noise so phrases breathe naturally.
 */
export function humanizeVelocity(base: number, step: number, bar: number, spread = 0.14): number {
  const n = noise2D(step * 0.23, bar * 0.41);
  const val = base + n * spread;
  return Math.max(0.08, Math.min(0.98, val));
}

export function getMoodScoreProfile(mood: MusicMood): MoodScoreProfile {
  switch (mood) {
    case 'title':
      return {
        bpm: 64,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'D dorian',
        droneMidis: [38, 38, 45],
        windLevel: 0.085,
        droneLevel: 0.075,
        reverbWet: 0.56,
        delayWet: 0.26,
        progressionA: ['Dm9', 'Bbmaj7', 'Gm11', 'A7sus4'],
        progressionB: ['Dm9', 'Fmaj7', 'Em7b5', 'A7'],
        melodyA: [0, null, 4, null, 2, null, 3, 2, 0, null, null, 5, 4, null, 2, null],
        melodyB: [4, null, 6, 5, 4, null, 2, null, 3, null, 2, 1, 0, null, null, null],
        chimePattern: [null, null, null, 7, null, null, 9, null, null, null, 11, null, null, 9, null, null],
        harpPulse: getPattern(5, 16),
        drumPulse: getPattern(2, 16),
        metalPulse: getPattern(3, 16),
      };

    case 'town':
      return {
        bpm: 60,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'G dorian',
        droneMidis: [43, 43, 50],
        windLevel: 0.032,
        droneLevel: 0.042,
        reverbWet: 0.58,
        delayWet: 0.22,
        progressionA: ['Gm9', 'Cmaj7', 'Ebmaj7', 'Dsus4'],
        progressionB: ['Gm9', 'F6', 'Dm7', 'Cm9'],
        // Quiet fragile village lullaby with warm harp arpeggios and sparse pulse
        melodyA: [4, null, 2, 3, null, 4, 6, null, 5, null, 4, 2, 0, null, null, null],
        melodyB: [2, null, 4, null, 5, 4, 2, null, 3, null, 2, 1, 0, null, 2, null],
        chimePattern: [null, null, null, null, 7, null, null, null, null, 9, null, null, 11, null, null, null],
        harpPulse: getPattern(7, 16),
        drumPulse: getPattern(1, 16),
        metalPulse: getPattern(2, 16),
      };

    case 'desert':
      return {
        bpm: 68,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'D aeolian',
        droneMidis: [38, 38, 45],
        windLevel: 0.11,
        droneLevel: 0.065,
        reverbWet: 0.52,
        delayWet: 0.30,
        progressionA: ['Dm9', 'C6', 'Bbmaj7', 'Asus4'],
        progressionB: ['Gm9', 'Fmaj7', 'Em7b5', 'A7sus4'],
        melodyA: [0, null, 4, 3, null, 2, null, 0, -1, null, 4, null, 3, null, 2, null],
        melodyB: [5, null, 4, null, 2, 3, 4, null, 1, null, 2, null, 0, null, null, null],
        chimePattern: [null, null, 9, null, null, null, null, 7, null, null, 11, null, null, 10, null, null],
        harpPulse: getPattern(5, 16),
        drumPulse: getPattern(3, 16),
        metalPulse: getPattern(2, 16),
      };

    case 'depths':
      return {
        bpm: 58,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'A phrygian',
        droneMidis: [33, 33, 40],
        windLevel: 0.045,
        droneLevel: 0.105,
        reverbWet: 0.68,
        delayWet: 0.34,
        progressionA: ['Am7', 'Bbmaj7', 'Gm6', 'E7sus4'],
        progressionB: ['Am7', 'Fmaj7', 'Dm9', 'E7b9'],
        melodyA: [0, null, null, 1, null, null, 4, null, 3, null, null, 1, null, 0, null, null],
        melodyB: [4, null, null, 5, null, 3, null, 1, 2, null, null, 1, 0, null, null, null],
        chimePattern: [null, 8, null, null, null, 10, null, null, null, null, 7, null, null, 11, null, null],
        harpPulse: getPattern(3, 16),
        drumPulse: getPattern(3, 16),
        metalPulse: getPattern(2, 16),
      };

    case 'sanctuary':
      return {
        bpm: 72,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'D lydian',
        droneMidis: [38, 38, 50],
        windLevel: 0.055,
        droneLevel: 0.07,
        reverbWet: 0.62,
        delayWet: 0.28,
        progressionA: ['Dmaj9', 'E6', 'C#m7', 'F#m9'],
        progressionB: ['Bm11', 'Gmaj7#11', 'Em9', 'A13sus4'],
        melodyA: [0, 4, 6, null, 5, 4, 3, null, 2, 4, 6, null, 7, null, 6, null],
        melodyB: [7, null, 6, 4, 3, null, 4, 5, 6, null, 4, 2, 4, null, null, null],
        chimePattern: [7, null, null, null, 9, null, null, null, 11, null, null, null, 9, null, 10, null],
        harpPulse: getPattern(6, 16),
        drumPulse: getPattern(2, 16),
        metalPulse: getPattern(4, 16),
      };

    case 'observatory':
      return {
        bpm: 68,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'F# lydian',
        droneMidis: [42, 42, 49],
        windLevel: 0.042,
        droneLevel: 0.068,
        reverbWet: 0.68,
        delayWet: 0.34,
        // Celestial brass-and-glass harmonic progression
        progressionA: ['F#maj9', 'G#6/F#', 'D#m9', 'C#maj7'],
        progressionB: ['Bmaj7#11', 'A#m7', 'G#m9', 'C#13sus4'],
        melodyA: [0, null, 4, 6, null, 7, 6, null, 4, 3, 2, null, 4, null, 6, null],
        melodyB: [7, 6, null, 4, 5, 6, 7, null, 8, null, 6, 4, 3, null, 2, null],
        chimePattern: [null, 9, null, null, 11, null, null, 10, null, 12, null, null, 11, null, 9, null],
        harpPulse: getPattern(7, 16),
        drumPulse: getPattern(2, 16),
        metalPulse: getPattern(5, 16),
      };

    case 'fungal':
      return {
        bpm: 104,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'C# mixolydian',
        droneMidis: [37, 37, 44],
        windLevel: 0.025,
        droneLevel: 0.11,
        reverbWet: 0.64,
        delayWet: 0.28,
        // Inspired by Colin Stetson's "Reborn" (Hereditary): C# center shifting from brooding
        // stasis into an unsettlingly majestic, triumphant, ascending coronation
        progressionA: ['C#m9', 'Amaj7/C#', 'F#m9', 'C#'],
        progressionB: ['C#', 'F#maj7/C#', 'Amaj7', 'G#sus4'],
        melodyA: [0, null, 2, 4, 7, null, 4, 2, 0, null, 4, 5, 7, null, 8, null],
        melodyB: [4, 5, 7, 8, 7, 5, 4, 2, 0, 2, 4, 7, 9, 8, 7, 4],
        chimePattern: [7, null, null, null, null, null, null, null, 11, null, null, null, 14, null, null, null],
        harpPulse: getPattern(8, 16),
        drumPulse: getPattern(5, 16),
        metalPulse: getPattern(7, 16),
      };

    case 'boss':
      return {
        bpm: 116,
        bpmPhase2: 136,
        stepsPerBar: 12,
        subdivision: '8n',
        scaleName: 'D harmonic minor',
        droneMidis: [38, 38, 46],
        windLevel: 0.03,
        droneLevel: 0.115,
        reverbWet: 0.42,
        delayWet: 0.22,
        progressionA: ['Dm', 'Gm/D', 'A7/C#', 'Dm'],
        progressionB: ['Bbmaj7', 'Edim7', 'A7b9', 'Dm'],
        // Macabre 6/8 & 3/4 waltz of La Araña Cara de Niño
        melodyA: [4, 5, 4, 3, 4, 0, 1, 4, 2, 0, -1, 0],
        melodyB: [7, 6, 5, 4, 5, 6, 4, 3, 2, 1, 0, 4],
        chimePattern: [7, 8, 7, 6, 7, 4, 5, 7, 6, 4, 3, 4],
        harpPulse: getPattern(5, 12),
        drumPulse: getPattern(5, 12),
        drumPulsePhase2: getPattern(7, 12),
        metalPulse: getPattern(4, 12),
      };

    case 'tower':
      return {
        bpm: 78,
        stepsPerBar: 12,
        subdivision: '8n',
        scaleName: 'E phrygian',
        droneMidis: [40, 40, 47],
        windLevel: 0.068,
        droneLevel: 0.092,
        reverbWet: 0.72,
        delayWet: 0.36,
        // Sacred silver-bell cathedral hymn in 6/8 ascending toward the Distant Star.
        // Phrase B is built on the fungal zones' ascending minor-arpeggio figure
        // (degrees 0-2-4-7-… = the white bloom's "coronation" rise) — the Star's melody
        // has entered the spire.
        progressionA: ['Em9', 'Fmaj7#11', 'Dm9/E', 'E7sus4'],
        progressionB: ['Cmaj7#11', 'Fmaj9', 'Bm7b5', 'E7b9'],
        melodyA: [0, null, 4, 7, null, 6, 4, null, 1, 2, 4, null],
        melodyB: [0, 2, 4, 7, 4, 2, 0, 4, 7, 4, 2, null],
        chimePattern: [7, null, null, 11, null, null, 8, null, null, 12, null, null],
        harpPulse: getPattern(5, 12),
        drumPulse: getPattern(2, 12),
        metalPulse: getPattern(6, 12),
      };

    case 'towerBoss':
      return {
        bpm: 132,
        bpmPhase2: 148,
        stepsPerBar: 12,
        subdivision: '8n',
        scaleName: 'C harmonic minor',
        droneMidis: [36, 36, 43],
        windLevel: 0.045,
        droneLevel: 0.135,
        reverbWet: 0.56,
        delayWet: 0.28,
        // Relentless bell-hammer battle carillon — Act 1.5's demanding boss theme.
        // Phrase B quotes the fungal zones' ascending figure; Phase 2 adds the full
        // ostinato beneath the armor as the bloom bursts out of the Campanario.
        progressionA: ['Cm', 'Abmaj7/C', 'G7/B', 'Cm'],
        progressionB: ['Fm9', 'Ddim7', 'G7b9', 'Cm'],
        melodyA: [0, 4, 7, 6, 7, 4, 3, 2, 4, 7, 6, 4],
        melodyB: [0, 2, 4, 7, 4, 2, 0, 4, 7, 4, 2, null],
        chimePattern: [7, null, 11, 12, null, 7, 8, null, 11, 14, 12, 11],
        harpPulse: getPattern(7, 12),
        drumPulse: getPattern(7, 12),
        drumPulsePhase2: getPattern(9, 12),
        metalPulse: getPattern(6, 12),
      };

    case 'dome':
      return {
        bpm: 84,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'C# locrian',
        // Grinding C#1 + D1 minor-second + G1 tritone sub-bass drone
        droneMidis: [37, 38, 43],
        windLevel: 0.036,
        droneLevel: 0.148,
        reverbWet: 0.78,
        delayWet: 0.36,
        // Unsettling Reborn-inspired ritual stasis with minor-second & tritone friction
        progressionA: ['C#m', 'Dmaj7#11/C#', 'Gm/C#', 'C#dim7'],
        progressionB: ['C#dim7', 'G#7b9/C#', 'Dmaj7/C#', 'C#m'],
        melodyA: [0, null, null, 1, null, null, 4, null, null, 3, null, 1, null, null, 0, null],
        melodyB: [0, null, 4, null, 5, null, 4, 1, null, null, 6, null, 4, null, 1, null],
        chimePattern: [null, null, 7, null, null, null, null, 8, null, null, null, null, 10, null, null, 7],
        harpPulse: getPattern(3, 16),
        drumPulse: getPattern(3, 16),
        metalPulse: getPattern(7, 16),
      };

    case 'victory':
      return {
        bpm: 76,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'D major',
        droneMidis: [38, 38, 50],
        windLevel: 0.05,
        droneLevel: 0.06,
        reverbWet: 0.64,
        delayWet: 0.25,
        progressionA: ['Dmaj9', 'A/C#', 'Bm9', 'Gmaj9'],
        progressionB: ['Em9', 'A13sus4', 'Dmaj9', 'Gmaj9'],
        melodyA: [0, 4, 7, null, 6, 4, 2, null, 0, 3, 7, null, 5, 4, 2, null],
        melodyB: [4, 5, 6, null, 7, null, 6, 4, 2, 4, 5, null, 7, null, null, null],
        chimePattern: [7, null, 9, null, 11, null, 9, null, 7, null, 11, null, 14, null, null, null],
        harpPulse: getPattern(6, 16),
        drumPulse: getPattern(2, 16),
        metalPulse: getPattern(4, 16),
      };

    case 'crimsonCaves':
      return {
        bpm: 86,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'D hungarian minor',
        droneMidis: [38, 38, 45],
        windLevel: 0.032,
        droneLevel: 0.125,
        reverbWet: 0.72,
        delayWet: 0.36,
        progressionA: ['Dm', 'A7/C#', 'Bb', 'Em7b5'],
        progressionB: ['Dm9', 'Gm', 'F#dim7', 'A7b9'],
        melodyA: [0, null, 2, 3, null, 4, 6, null, 5, null, 3, 2, 1, null, 0, null],
        melodyB: [4, 6, null, 5, 4, null, 2, 3, 2, null, 0, null, -1, null, 0, null],
        chimePattern: [null, null, 7, null, null, null, 11, null, null, 10, null, null, 7, null, null, null],
        harpPulse: getPattern(6, 16),
        drumPulse: getPattern(5, 16),
        metalPulse: getPattern(4, 16),
      };

    case 'cenote':
      return {
        bpm: 58,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'C lydian',
        droneMidis: [36, 43, 48],
        windLevel: 0.018,
        droneLevel: 0.048,
        reverbWet: 0.82,
        delayWet: 0.44,
        progressionA: ['Cmaj9', 'D/C', 'Am11', 'Gmaj7'],
        progressionB: ['Fmaj7#11', 'Em9', 'Cmaj7', 'Bm7'],
        melodyA: [0, null, null, 4, 6, null, null, 7, null, 6, null, 4, null, 2, null, null],
        melodyB: [7, null, null, 6, 4, null, 3, null, 4, null, 6, null, 7, null, null, null],
        chimePattern: [7, null, null, 9, null, 11, null, 12, null, null, 11, null, 9, null, 7, null],
        harpPulse: getPattern(7, 16),
        drumPulse: getPattern(1, 16),
        metalPulse: getPattern(3, 16),
      };

    case 'antCity':
      return {
        bpm: 102,
        stepsPerBar: 12,
        subdivision: '8n',
        scaleName: 'A dorian',
        droneMidis: [33, 40, 45],
        windLevel: 0.025,
        droneLevel: 0.088,
        reverbWet: 0.56,
        delayWet: 0.24,
        progressionA: ['Am9', 'D9', 'Gmaj7', 'Em7'],
        progressionB: ['Am9', 'C6', 'D7sus4', 'E7sus4'],
        melodyA: [0, 2, 4, null, 6, 4, 2, 0, 4, 5, 4, null],
        melodyB: [7, null, 6, 4, 5, 4, 2, 4, 6, 4, 2, null],
        chimePattern: [7, null, 9, null, 11, null, 9, null, 12, null, 11, null],
        harpPulse: getPattern(7, 12),
        drumPulse: getPattern(5, 12),
        metalPulse: getPattern(5, 12),
      };

    case 'moonCommune':
      // Melchor's lunar nocturne: slow F Lydian, a serene rising "moonrise" figure in the music box
      return {
        bpm: 64,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'F lydian',
        droneMidis: [29, 36, 41],
        windLevel: 0.04,
        droneLevel: 0.08,
        reverbWet: 0.7,
        delayWet: 0.5,
        progressionA: ['Fmaj7#11', 'G6', 'Am9', 'Cmaj7'],
        progressionB: ['D9', 'Em7', 'Fmaj7#11', 'G6'],
        melodyA: [0, null, 4, null, 7, null, 9, null, 12, null, null, 11, 7, null, null, null],
        melodyB: [7, null, 4, 2, 4, null, 7, null, 9, null, 7, 4, null, null, null, null],
        chimePattern: [null, null, 7, null, null, null, 11, null, null, null, 12, null, null, 11, null, null],
        harpPulse: getPattern(5, 16),
        drumPulse: getPattern(1, 16),
        metalPulse: getPattern(3, 16),
      };

    case 'moonStrings':
      // Barrio de las Cuerdas, Taller de Hilos, Escalera de Vigilia & Celda de los Oyentes:
      // Dreamy 90s Chilean rock nocturnal exploration at half the Coro's pulse, in E aeolian — the
      // dominant of the Coro's A minor, so that entering the Ocular the music lands on its tonic.
      // Delayed chorus guitar arpeggios, hypnotic driving bass pulse, and a drone with ground under it.
      return {
        bpm: 118,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'E aeolian',
        droneMidis: [40, 47, 52],
        windLevel: 0.045,
        droneLevel: 0.085,
        reverbWet: 0.62,
        delayWet: 0.44,
        progressionA: ['Em9', 'B7sus4', 'Asus2', 'Em'],
        progressionB: ['Em9', 'D6', 'Gmaj7', 'B7'],
        melodyA: [4, null, 2, null, 0, null, null, 2, 4, null, 5, 4, 2, null, null, null],
        melodyB: [7, null, 6, 4, null, 2, 4, null, 5, null, 4, 2, 1, null, null, null],
        chimePattern: [null, 7, null, null, 11, null, null, 9, null, null, 12, null, null, 9, null, null],
        harpPulse: getPattern(9, 16),
        drumPulse: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        metalPulse: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      };

    case 'moonChoirBoss':
      // El Coro de Plata — original score with the vocabulary of Lucybell's "Viajar" (1996):
      // an A-tonic riff (E–D–A) whose bridge turns minor (Am–F–C–E), ~174 BPM pulse (87 half-time).
      // Phase 1 ("media nana") runs at 148 BPM; the coda opens at the song's full 174 BPM.
      // The lead is CHOIR_LULLABY (musicEngine), not these rows; every bar opens with a rest.
      return {
        bpm: 148,
        bpmPhase2: 174,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'A aeolian',
        droneMidis: [33, 40, 45],
        windLevel: 0.022,
        droneLevel: 0.072,
        reverbWet: 0.62,
        delayWet: 0.36,
        progressionA: ['E5', 'D5', 'A5', 'A5'],
        progressionB: ['Am', 'F', 'C', 'E'],
        melodyA: [null, null, null, null, 0, null, 2, null, 1, null, null, null, null, null, null, null],
        melodyB: [null, null, null, null, 2, null, 1, null, 0, null, null, null, 4, null, null, null],
        chimePattern: [7, null, null, 11, null, null, 12, null, null, 10, null, 11, null, null, 9, null],
        harpPulse: getPattern(11, 16),
        drumPulse: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0],
        drumPulsePhase2: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0],
        metalPulse: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      };

    case 'sovereignBoss':
      // El Oidor de la Cuna — the court's score, with the Distant Star's own voice: Colin Stetson's
      // "Reborn" (Hereditary) heard through the fungal zones' ascending figure. C# with the
      // second above it grinding (D over C#): ritual stasis that becomes a coronation. The choir
      // chants in pulses of three over the four (musicEngine, triggerSovereignStep); phase 2
      // ("the sentence") hurries from 96 to 108 BPM and adds the dome's cluster.
      return {
        bpm: 96,
        bpmPhase2: 108,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'C# phrygian',
        droneMidis: [37, 37, 44],
        windLevel: 0.03,
        droneLevel: 0.13,
        reverbWet: 0.66,
        delayWet: 0.3,
        progressionA: ['C#m', 'C#m', 'Amaj7/C#', 'G#7sus4/C#'],
        progressionB: ['C#m', 'Dmaj7/C#', 'C#m', 'G#7/C#'],
        // the coronation rise (0-2-4-7-8), then the lament with the second above the root
        melodyA: [0, null, null, 2, null, null, 4, null, null, 7, null, 8, null, null, null, null],
        melodyB: [4, null, 3, null, 1, null, 0, null, null, 1, null, 0, null, null, null, null],
        chimePattern: [7, null, null, null, null, null, null, null, 11, null, null, null, null, null, null, null],
        harpPulse: getPattern(8, 16),
        drumPulse: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
        drumPulsePhase2: Array(16).fill(1),
        metalPulse: Array(16).fill(1),
      };

    case 'cenoteParkour':
      // Energetic emerald cascade parkour (120 BPM C Lydian + crystalline koto/suikinkutsu drive)
      return {
        bpm: 120,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'C lydian',
        droneMidis: [36, 43, 48],
        windLevel: 0.028,
        droneLevel: 0.044,
        reverbWet: 0.66,
        delayWet: 0.34,
        progressionA: ['Cmaj9', 'D/C', 'Am11', 'Em7'],
        progressionB: ['Fmaj7#11', 'G6', 'Am9', 'Gmaj7'],
        melodyA: [0, 4, 6, 7, 9, 7, 6, 4, 2, 4, 7, 9, null, 7, 6, 4],
        melodyB: [7, 9, 11, 9, 7, 6, 4, 2, 4, 6, 7, null, 6, 4, 2, null],
        chimePattern: [7, null, null, 11, null, 9, null, 12, null, 11, null, 7, null, null, 9, null],
        harpPulse: getPattern(11, 16),
        drumPulse: getPattern(5, 16),
        metalPulse: getPattern(4, 16),
      };

    case 'bambooForest':
      // Contemplative Japanese Yo pentatonic with authentic Ma silence pauses (D major pentatonic, 72 BPM)
      return {
        bpm: 72,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'D major pentatonic',
        droneMidis: [38, 45, 50],
        windLevel: 0.04,
        droneLevel: 0.04,
        reverbWet: 0.72,
        delayWet: 0.38,
        progressionA: ['Dadd9', 'Bm7', 'Gmaj9', 'Asus4'],
        progressionB: ['Em9', 'G6', 'Dadd9', 'A6'],
        melodyA: [0, null, null, 2, 4, null, null, null, 3, null, 2, null, null, null, 0, null],
        melodyB: [4, null, 5, null, null, 4, 2, null, null, 3, null, null, 2, null, 0, null],
        chimePattern: [null, null, 5, null, null, null, 9, null, null, null, 7, null, null, null, null, null],
        harpPulse: getPattern(5, 16),
        drumPulse: getPattern(2, 16),
        metalPulse: getPattern(2, 16),
      };

    case 'bambooCity':
      // Cheerful, unmistakable Japanese festival town (G Yo pentatonic, 112 BPM)
      return {
        bpm: 112,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'G major pentatonic',
        droneMidis: [43, 50, 55],
        windLevel: 0.018,
        droneLevel: 0.032,
        reverbWet: 0.44,
        delayWet: 0.2,
        progressionA: ['G6', 'Em7', 'Cmaj9', 'D6'],
        progressionB: ['Am9', 'Cmaj7', 'Em7', 'Dsus4'],
        melodyA: [0, 2, 3, null, 4, 5, 4, 2, 3, null, 4, 2, 0, 2, 3, null],
        melodyB: [5, null, 4, 3, 5, 7, 5, null, 4, 3, 2, null, 3, 4, 2, null],
        chimePattern: [5, null, 7, null, 9, null, 7, null, 5, null, null, 9, 7, null, 5, null],
        harpPulse: getPattern(10, 16),
        drumPulse: getPattern(5, 16),
        metalPulse: getPattern(4, 16),
      };

    case 'beetleBoss':
      // Intense kabuki-samurai honor duel (D Phrygian In-Sen feel, 138 -> 154 BPM)
      return {
        bpm: 138,
        bpmPhase2: 154,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'D phrygian',
        droneMidis: [38, 45, 50],
        windLevel: 0.025,
        droneLevel: 0.088,
        reverbWet: 0.46,
        delayWet: 0.22,
        progressionA: ['Dm', 'Eb', 'Dm', 'Csus4'],
        progressionB: ['Gm', 'F', 'Eb', 'Asus4'],
        melodyA: [0, 1, 4, null, 3, 1, 4, 6, 4, 3, 1, 0, 4, 3, 1, null],
        melodyB: [4, 6, 7, 6, 4, null, 3, 1, 4, 6, 7, 4, 3, 1, 0, null],
        chimePattern: [7, null, 8, null, 11, null, 8, null, 7, null, 11, null, 12, null, 8, null],
        harpPulse: getPattern(13, 16),
        drumPulse: getPattern(7, 16),
        drumPulsePhase2: getPattern(11, 16),
        metalPulse: getPattern(6, 16),
      };

    case 'mistFleaBoss':
      // Epic venomous blade duel — relentless C# harmonic minor (144 -> 162 BPM)
      return {
        bpm: 144,
        bpmPhase2: 162,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'C# harmonic minor',
        droneMidis: [37, 44, 49],
        windLevel: 0.032,
        droneLevel: 0.105,
        reverbWet: 0.5,
        delayWet: 0.24,
        progressionA: ['C#m', 'A', 'F#m', 'G#7'],
        progressionB: ['C#m', 'G#7', 'A', 'F#m'],
        melodyA: [0, 4, 6, 4, 7, 6, 4, 3, 4, 6, 7, 9, 7, 6, 4, 6],
        melodyB: [7, 6, 7, 9, 11, 9, 7, 6, 4, 6, 7, 6, 4, 3, 0, null],
        chimePattern: [7, null, 11, 10, 7, null, 9, null, 11, null, 12, 11, 7, null, 6, null],
        harpPulse: getPattern(15, 16),
        drumPulse: getPattern(9, 16),
        drumPulsePhase2: getPattern(13, 16),
        metalPulse: getPattern(9, 16),
      };

    case 'silence':
      return {
        bpm: 44,
        stepsPerBar: 16,
        subdivision: '8n',
        scaleName: 'C# locrian',
        droneMidis: [25, 25, 25],
        windLevel: 0.003,
        droneLevel: 0.006,
        reverbWet: 0.85,
        delayWet: 0.1,
        progressionA: ['C#m', 'C#m', 'C#m', 'C#m'],
        progressionB: ['C#m', 'C#m', 'C#m', 'C#m'],
        melodyA: Array(16).fill(null) as Array<number | null>,
        melodyB: Array(16).fill(null) as Array<number | null>,
        chimePattern: Array(16).fill(null) as Array<number | null>,
        harpPulse: Array(16).fill(0) as number[],
        drumPulse: Array(16).fill(0) as number[],
        metalPulse: Array(16).fill(0) as number[],
      };
  }
}
