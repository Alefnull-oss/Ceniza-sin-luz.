import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AtmosphericMusicDirector,
  SOVEREIGN_FIGURE,
  tickAtmosphericMusic,
} from './audio/musicEngine';
import { FUNGAL_QUOTE, CHOIR_LULLABY } from './audio/musicEngine';
import { getMoodScoreProfile } from './audio/harmonyTheory';
import { createMusicInstrumentRack } from './audio/instruments';

type Call = { note?: string; notes?: string[]; vowel?: string; vel: number; step: number; bar: number };

// Minimal Web Audio stand-in (the engine tests' rig): params accept ramps, sources fire onended on stop
const makeParam = () => ({
  value: 0,
  setValueAtTime() {},
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
  cancelScheduledValues() {},
  setTargetAtTime() {},
  cancelAndHoldAtTime() {},
});
const makeSource = () => ({
  connect() {
    return this;
  },
  disconnect() {},
  start() {},
  stop() {
    if (typeof this.onended === 'function') this.onended();
  },
  onended: null as (() => void) | null,
});
const node = () => ({ connect() { return this; }, disconnect() {}, gain: makeParam(), frequency: makeParam(), Q: makeParam(), pan: makeParam(), delayTime: makeParam(), type: '' });
let started = 0;
let stopped = 0;
const mockCtx = {
  sampleRate: 44100,
  currentTime: 0,
  state: 'running',
  createGain: node,
  createBiquadFilter: node,
  createStereoPanner: node,
  createDelay: node,
  createConvolver: () => node(),
  createOscillator: () => ({
    ...makeSource(),
    type: 'sine',
    frequency: makeParam(),
    detune: makeParam(),
    start() {
      started++;
    },
    stop() {
      stopped++;
      if (typeof this.onended === 'function') this.onended();
    },
  }),
  createBufferSource: () => ({ ...makeSource(), buffer: null, loop: false }),
  createBuffer: () => ({ duration: 2, length: 88200, numberOfChannels: 1, getChannelData: () => new Float32Array(88200) }),
  createDynamicsCompressor: () => ({ ...node(), threshold: makeParam(), knee: makeParam(), ratio: makeParam(), attack: makeParam(), release: makeParam() }),
  createWaveShaper: () => ({ ...node(), curve: null, oversample: 'none' }),
} as unknown as BaseAudioContext;

interface Rig {
  director: InstanceType<typeof AtmosphericMusicDirector>;
  calls: Record<string, Call[]>;
  bars: Set<number>;
  /** the tempo the director had settled on by the end of the window */
  bpm: number;
}
const NAMES = ['playReedPulse', 'playChantVoice', 'playChoirChord', 'playTombDrum', 'playSubBass', 'playStringsChord', 'playShimmerBell', 'playMusicBox', 'playTranscendentLead', 'playKickDrum', 'playSandBrush', 'playPiano', 'playHarp'];
const rig = (phase2: boolean, seconds: number): Rig => {
  const director = new AtmosphericMusicDirector(mockCtx, mockCtx.createGain(), () => false);
  const d = director as unknown as Record<string, (...a: unknown[]) => void> & { rack: Record<string, (...a: unknown[]) => void> };
  let step = 0;
  let bar = 0;
  const calls: Record<string, Call[]> = {};
  const bars = new Set<number>();
  const trigger = d.triggerStepInstruments.bind(director);
  d.triggerStepInstruments = ((...a: unknown[]) => {
    step = a[3] as number;
    bar = a[4] as number;
    bars.add(bar);
    trigger(...a);
  }) as (...a: unknown[]) => void;
  for (const name of NAMES) {
    const orig = d.rack[name].bind(d.rack);
    d.rack[name] = (...a: unknown[]) => {
      const n = a[0];
      const vowel = name === 'playChantVoice' ? (a[4] as string | undefined) : undefined;
      (calls[name] ??= []).push({
        note: Array.isArray(n) ? undefined : (n as string | undefined),
        notes: Array.isArray(n) ? (n as string[]) : undefined,
        vowel,
        vel: (a[3] as number | undefined) ?? 0,
        step,
        bar,
      });
      orig(...a);
    };
  }
  director.setMood('sovereignBoss' as never, true);
  director.setBossPhase(phase2 ? 2 : 1);
  director.setMood('sovereignBoss' as never, true);
  director.renderOfflineWindow(0.05, seconds);
  const bpm = (director as unknown as { currentBpm: number }).currentBpm;
  return { director, calls, bars, bpm };
};

const stepsOf = (rows: Call[] | undefined, bar: number): number[] => (rows ?? []).filter((c) => c.bar === bar).map((c) => c.step).sort((a, b) => a - b);
const section = (bar: number): 'A' | 'B' => (Math.floor(bar / 4) % 2 === 1 ? 'B' : 'A');

test('The court\'s score: Reborn-voiced in C#, the Distant Star\'s figure under a choir chanting in threes', () => {
  const p = getMoodScoreProfile('sovereignBoss');
  assert.equal(p.bpm, 96);
  assert.equal(p.bpmPhase2, 108, 'the sentence is read quicker');
  assert.equal(p.stepsPerBar, 16);
  assert.equal(p.scaleName, 'C# phrygian', 'C# with the second above it grinding');
  assert.equal(p.progressionB[1], 'Dmaj7/C#', 'section B sets the second over the root: the dome\'s friction');
  assert.ok(p.progressionA.every((c) => c.includes('C#') || c.startsWith('C#m')), 'every chord stands on the C# pedal');
  assert.deepEqual(p.droneMidis.slice(0, 2), [37, 37], 'the pedal is C#');
  // The Star's own figure: the fungal zones' "coronation" offsets (0, 3, 7, 12, 7, 4, 0, 7, 0, 4, 7, 12, 15, 12, 7, 4), an octave down
  assert.deepEqual(SOVEREIGN_FIGURE.map((m) => m - 37), FUNGAL_QUOTE.tower.map((m) => m - 52), 'the same offsets as the fungal zones\' figure, quoted in the tower');
  assert.equal(SOVEREIGN_FIGURE[0], 37, 'C#2: where a bow can grind it');
  assert.equal(SOVEREIGN_FIGURE[12], 52, 'and where it rises to: the third octave');
});

test('First half: the bow on the C# pedal, a choir in open fifths on the three great pulses, drums in threes over four', () => {
  const r = rig(false, 8 * 16 * (60 / 96 / 2) + 0.6);
  r.director.dispose();
  const bars = [...r.bars].filter((b) => b < 8).sort((a, b) => a - b);
  assert.ok(bars.length >= 7, `rendered ${bars.length} bars`);
  assert.ok(Math.abs(r.bpm - 96) < 0.5, `the first half settles at 96 (${r.bpm.toFixed(2)})`);
  for (const b of bars) {
    // The figure: every note is the Star's, on the C# pedal
    const reed = (r.calls.playReedPulse ?? []).filter((c) => c.bar === b);
    assert.ok(reed.length > 0, `bar ${b}: the bow sounds`);
    assert.ok(reed.every((c) => SOVEREIGN_FIGURE.includes(Number(c.note ? noteMidi(c.note) : -1))), `bar ${b}: only the figure's notes`);
    assert.ok(reed.every((c) => c.step % 2 === 0 || c.step % 3 === 0), `bar ${b}: every other eighth, and every third`);
    // The choir chants on 0, 6, 12: three voices, no thirds in section A
    const chant = (r.calls.playChantVoice ?? []).filter((c) => c.bar === b);
    assert.deepEqual([...new Set(chant.map((c) => c.step))].sort((x, y) => x - y), [0, 6, 12], `bar ${b}: three great pulses`);
    for (const s of [0, 6, 12]) {
      const voices = chant.filter((c) => c.step === s).map((c) => c.note!);
      assert.equal(voices.length, 3, `bar ${b} step ${s}: a trio`);
      if (section(b) === 'A') {
        assert.deepEqual(voices, ['C#4', 'G#4', 'C#5'], `bar ${b} step ${s}: fifths and octaves, a vowel`);
        assert.ok(chant.filter((c) => c.step === s).every((c) => c.vowel === 'a'));
      } else {
        assert.ok(voices.some((v) => !/^[CG]#$/.test(v.replace(/-?\d+$/, ''))), `bar ${b} step ${s}: section B sings the chord, third and all (${voices.join(' ')})`);
        assert.ok(chant.filter((c) => c.step === s).every((c) => c.vowel === 'o'), 'rounded');
      }
    }
    assert.equal((r.calls.playChoirChord ?? []).filter((c) => c.bar === b).length, 3, `bar ${b}: the choir pad under the chant`);
    // The procession: tomb drum on every third eighth
    assert.deepEqual(stepsOf(r.calls.playTombDrum, b), [0, 3, 6, 9, 12, 15], `bar ${b}: three over four`);
    // The pedal bass twice a bar; strings only on the B phrase in the first half
    assert.deepEqual(stepsOf(r.calls.playSubBass, b), [0, 8]);
    assert.deepEqual(stepsOf(r.calls.playStringsChord, b), section(b) === 'B' ? [0] : [], `bar ${b}: strings ${section(b)}`);
    // The spire's bell every other bar; the Star's high voice every fourth
    assert.deepEqual(stepsOf(r.calls.playShimmerBell, b), b % 2 === 0 ? [12] : []);
    assert.deepEqual(stepsOf(r.calls.playTranscendentLead, b), b % 4 === 0 ? [0] : []);
  }
  // No lullaby hum: this score does not sing the nana; it judges it
  assert.equal(r.calls.playChantVoice?.some((c) => c.note === 'A4' || c.note === 'E5'), false);
});

test('The sentence: quicker, the bow on every eighth, the choir doubled below and one voice a step above the top, the strings in', () => {
  const r = rig(true, 4 * 16 * (60 / 108 / 2) + 0.6);
  r.director.dispose();
  const bars = [...r.bars].filter((b) => b < 4).sort((a, b) => a - b);
  assert.ok(bars.length >= 3, `rendered ${bars.length} bars`);
  // Quicker: the score hurries to 108
  assert.ok(Math.abs(r.bpm - 108) < 0.5, `the sentence is read at 108 (${r.bpm.toFixed(2)})`);
  for (const b of bars.slice(1)) {
    assert.equal((r.calls.playReedPulse ?? []).filter((c) => c.bar === b).length, 16, `bar ${b}: the bow on every eighth`);
    assert.deepEqual(stepsOf(r.calls.playStringsChord, b), [0], `bar ${b}: the strings have arrived`);
    const chant = (r.calls.playChantVoice ?? []).filter((c) => c.bar === b);
    for (const s of [0, 6, 12]) {
      const voices = chant.filter((c) => c.step === s).map((c) => c.note!);
      assert.equal(voices.length, 5, `bar ${b} step ${s}: the trio doubled below, and the friction above`);
      assert.equal(voices.filter((v) => v === 'D5').length, 1, `bar ${b} step ${s}: one voice a step above the top (D over C#)`);
      const low = voices.filter((v) => /3$/.test(v));
      assert.equal(low.length, 1, `bar ${b} step ${s}: the choir doubles an octave below (${voices.join(' ')})`);
    }
    assert.ok(stepsOf(r.calls.playSandBrush, b).length >= 8, `bar ${b}: valve clicks on every step`);
  }
  // The lullaby is untouched by the court: the Coro's own rows still carry it
  assert.ok(CHOIR_LULLABY.some((n) => n !== null));
});

test('A voice of the choir: a vowel with two formants, a late vibrato, and every oscillator stopped', () => {
  const rack = createMusicInstrumentRack(mockCtx, mockCtx.createGain());
  started = 0;
  stopped = 0;
  rack.playChantVoice('C#4', 0.6, 0, 0.5, 'a', 0.2);
  rack.playChantVoice('G#4', 0.6, 0, 0.5, 'o', -0.3);
  assert.ok(started >= 6, `three oscillators a voice, started (${started})`);
  assert.equal(started, stopped, 'and every one of them stopped: no voice leaks');
  rack.dispose();
});

test('Fallback sequencer: without the director, the court still plays its figure, and leaks no voice', () => {
  const gain = mockCtx.createGain();
  started = 0;
  stopped = 0;
  tickAtmosphericMusic(mockCtx, gain, 'sovereignBoss', 0, 1);
  const onDownbeat = started;
  assert.ok(onDownbeat > 0, 'the felt cello bows the figure');
  tickAtmosphericMusic(mockCtx, gain, 'sovereignBoss', 7, 2);
  tickAtmosphericMusic(mockCtx, gain, 'sovereignBoss', 9, 2);
  assert.ok(started > onDownbeat, 'and keeps bowing it');
  assert.equal(started, stopped, 'every voice stopped');
  // The figure the fallback carries is the same the director schedules
  assert.equal(SOVEREIGN_FIGURE.length, 16, 'one note per eighth of the bar');
});

function noteMidi(note: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(note);
  if (!m) return -1;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C'] ?? 0;
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + base + acc;
}
