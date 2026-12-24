import test from 'node:test';
import assert from 'node:assert/strict';
import {
  noteToFreq,
  clampBpm,
  SYNTH_VOICES,
  JINGLE_MELODY,
  JINGLE_BASS,
  getScoreDurationBeats,
} from '../src/jingle-data.js';

test('noteToFreq maps standard pitches accurately and returns 0 for REST', () => {
  assert.equal(noteToFreq('A4'), 440);
  assert.ok(Math.abs(noteToFreq('C4') - 261.63) < 0.05);
  assert.ok(Math.abs(noteToFreq('F#4') - 369.99) < 0.05);
  assert.ok(Math.abs(noteToFreq('Bb3') - 233.08) < 0.05);
  assert.equal(noteToFreq('REST'), 0);
  assert.equal(noteToFreq('INVALID'), 0);
});

test('clampBpm enforces safe tempo range', () => {
  assert.equal(clampBpm(40), 90);
  assert.equal(clampBpm(300), 180);
  assert.equal(clampBpm(140), 140);
  assert.equal(clampBpm(Number.NaN), 132);
});

test('SYNTH_VOICES includes 8-bit NES, FM AdLib, and Music Box', () => {
  assert.ok(SYNTH_VOICES.nes);
  assert.ok(SYNTH_VOICES.fm);
  assert.ok(SYNTH_VOICES.musicbox);
});

test('Jingle Bells melody and bass share matching total beat length', () => {
  const melodyBeats = getScoreDurationBeats(JINGLE_MELODY);
  const bassBeats = getScoreDurationBeats(JINGLE_BASS);
  assert.ok(melodyBeats >= 64, `expected full multi-phrase score, got ${melodyBeats}`);
  assert.equal(melodyBeats, bassBeats);
});

test('Jingle Bells opens with the iconic E4-E4-E4 motif', () => {
  assert.equal(JINGLE_MELODY[0][0], 'E4');
  assert.equal(JINGLE_MELODY[1][0], 'E4');
  assert.equal(JINGLE_MELODY[2][0], 'E4');
  assert.equal(JINGLE_MELODY[2][1], 2);
});
