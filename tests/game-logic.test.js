import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTreeState,
  placeOrnament,
  undoOrnament,
  clearOrnaments,
  cycleLightMode,
  randomizeOrnaments,
  createGiftState,
  openGift,
  resetGifts,
  getGiftProgress,
  createArcadeState,
  startArcade,
  spawnTarget,
  hitSlot,
  tickArcade,
} from '../src/game-logic.js';

test('tree decorator places, clamps, undoes, clears, and cycles light mode', () => {
  let s = createTreeState();
  s = placeOrnament(s, { ornamentId: 'star-gold', x: 50, y: 12 });
  assert.equal(s.ornaments.length, 1);

  s = placeOrnament(s, { ornamentId: 'unknown', x: -10, y: 140 });
  assert.equal(s.ornaments.length, 2);
  assert.equal(s.ornaments[1].ornamentId, 'bauble-red');
  assert.equal(s.ornaments[1].x, 5);
  assert.equal(s.ornaments[1].y, 95);

  s = undoOrnament(s);
  assert.equal(s.ornaments.length, 1);

  s = cycleLightMode(s);
  assert.equal(s.lightMode, 'disco');

  s = clearOrnaments(s);
  assert.equal(s.ornaments.length, 0);

  const randomState = randomizeOrnaments(() => 0.5);
  assert.ok(randomState.ornaments.length >= 10);
});

test('gift unwrapper tracks 0..9 progress, idempotency, completion, and re-wrap', () => {
  let s = createGiftState();
  assert.deepEqual(getGiftProgress(s), { opened: 0, total: 9, complete: false });

  const first = openGift(s, 1);
  assert.equal(first.newlyOpened, true);
  s = first.state;

  const dup = openGift(s, 1);
  assert.equal(dup.newlyOpened, false);
  assert.equal(getGiftProgress(dup.state).opened, 1);

  for (let id = 2; id <= 9; id++) {
    s = openGift(s, id).state;
  }
  assert.deepEqual(getGiftProgress(s), { opened: 9, total: 9, complete: true });

  s = resetGifts();
  assert.equal(getGiftProgress(s).opened, 0);
});

test('snowball arcade handles scoring, combos, coal penalty, game-over lock, and high score', () => {
  let s = createArcadeState(25);
  s = startArcade(s, 1000, 30000);
  assert.equal(s.active, true);
  assert.equal(s.timeLeftMs, 30000);

  s = spawnTarget(s, 0, 'snowman');
  let res = hitSlot(s, 0);
  s = res.state;
  assert.equal(res.delta, 10);
  assert.equal(s.combo, 1);

  s = spawnTarget(s, 4, 'star');
  res = hitSlot(s, 4);
  s = res.state;
  assert.ok(res.delta > 30, 'combo multiplier boosts bonus star');
  assert.equal(s.combo, 2);

  s = spawnTarget(s, 2, 'coal');
  res = hitSlot(s, 2);
  s = res.state;
  assert.equal(res.delta, -5);
  assert.equal(s.combo, 0);

  const peakScore = s.highScore;
  s = tickArcade(s, 31000);
  assert.equal(s.active, false);
  assert.equal(s.timeLeftMs, 0);
  assert.equal(s.highScore, Math.max(25, peakScore));
  assert.equal(s.highScore, 48);

  s = spawnTarget(s, 1, 'snowman');
  assert.equal(s.slots[1], null);
  const afterEnd = hitSlot(s, 1);
  assert.equal(afterEnd.delta, 0);
});
