const NOTE_OFFSETS = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const NOTE_RE = /^([A-G])([#b]?)(-?\d)$/;

export const SYNTH_VOICES = Object.freeze({
  nes: Object.freeze({
    id: 'nes',
    label: '8-BIT NES',
    leadType: 'square',
    bassType: 'triangle',
    leadGain: 0.14,
    bassGain: 0.18,
    bellGain: 0.045,
    detune: 0,
  }),
  fm: Object.freeze({
    id: 'fm',
    label: 'FM ADLIB',
    leadType: 'sawtooth',
    bassType: 'square',
    leadGain: 0.11,
    bassGain: 0.09,
    bellGain: 0.05,
    detune: 6,
  }),
  musicbox: Object.freeze({
    id: 'musicbox',
    label: 'MUSIC BOX',
    leadType: 'sine',
    bassType: 'sine',
    leadGain: 0.18,
    bassGain: 0.12,
    bellGain: 0.035,
    detune: 0,
  }),
});

export function noteToFreq(note) {
  if (typeof note !== 'string' || note === 'REST') return 0;
  const match = note.match(NOTE_RE);
  if (!match) return 0;
  const [, letter, accidental, octaveStr] = match;
  let semitone = NOTE_OFFSETS[letter];
  if (accidental === '#') semitone += 1;
  if (accidental === 'b') semitone -= 1;
  const octave = Number.parseInt(octaveStr, 10);
  const midi = (octave + 1) * 12 + semitone;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  return Math.round(freq * 100) / 100;
}

export function clampBpm(bpm) {
  const value = Number(bpm);
  if (!Number.isFinite(value)) return 132;
  return Math.min(180, Math.max(90, Math.round(value)));
}

// Public domain: "Jingle Bells" (James Lord Pierpont, 1857) — 32 bars, 128 beats in C major.
export const JINGLE_MELODY = Object.freeze([
  // Chorus (Bars 1-16 = 64 beats)
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
  ['E4', 4],
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
  ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1],
  ['D4', 2], ['G4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
  ['E4', 4],
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
  ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
  ['C4', 3], ['REST', 1],

  // Verse: "Dashing through the snow..." (Bars 17-32 = 64 beats)
  ['G3', 1], ['E4', 1], ['D4', 1], ['C4', 1],
  ['G3', 3], ['G3', 0.5], ['G3', 0.5],
  ['G3', 1], ['E4', 1], ['D4', 1], ['C4', 1],
  ['A3', 3], ['A3', 1],
  ['A3', 1], ['F4', 1], ['E4', 1], ['D4', 1],
  ['B3', 3], ['B3', 1],
  ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
  ['E4', 3], ['REST', 1],
  ['G3', 1], ['E4', 1], ['D4', 1], ['C4', 1],
  ['G3', 3], ['REST', 1],
  ['G3', 1], ['E4', 1], ['D4', 1], ['C4', 1],
  ['A3', 3], ['A3', 1],
  ['A3', 1], ['F4', 1], ['E4', 1], ['D4', 1],
  ['G4', 1], ['G4', 1], ['G4', 1], ['G4', 1],
  ['A4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
  ['C4', 2], ['G4', 2],
]);

// Matching oom-pah bassline (32 bars = 128 beats).
export const JINGLE_BASS = Object.freeze([
  // Chorus (Bars 1-16)
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['F2', 2], ['C3', 2],
  ['C3', 2], ['G2', 2],
  ['D3', 2], ['G2', 2],
  ['G2', 2], ['B2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['F2', 2], ['C3', 2],
  ['C3', 2], ['G2', 2],
  ['G2', 2], ['D3', 2],
  ['C3', 2], ['G2', 2],

  // Verse (Bars 17-32)
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['F2', 2], ['C3', 2],
  ['F2', 2], ['C3', 2],
  ['G2', 2], ['D3', 2],
  ['G2', 2], ['D3', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['C3', 2], ['G2', 2],
  ['F2', 2], ['C3', 2],
  ['F2', 2], ['C3', 2],
  ['G2', 2], ['D3', 2],
  ['G2', 2], ['D3', 2],
  ['C3', 2], ['G2', 2],
]);

export function getScoreDurationBeats(track) {
  return track.reduce((sum, [, beats]) => sum + beats, 0);
}
