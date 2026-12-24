import { ORNAMENT_IDS, LIGHT_MODES, GIFTS } from './config.js';

const MAX_ORNAMENTS = 80;

export function createTreeState(ornaments = [], lightMode = 'classic') {
  return {
    ornaments: Array.isArray(ornaments) ? ornaments.slice(0, MAX_ORNAMENTS) : [],
    lightMode: LIGHT_MODES.includes(lightMode) ? lightMode : 'classic',
  };
}

function clampCoord(value, min = 5, max = 95) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 50;
  return Math.min(max, Math.max(min, Math.round(num * 10) / 10));
}

export function placeOrnament(state, { ornamentId, x, y }) {
  const safeId = ORNAMENT_IDS.includes(ornamentId) ? ornamentId : 'bauble-red';
  const next = state.ornaments.slice(-(MAX_ORNAMENTS - 1));
  next.push({
    id: `${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    ornamentId: safeId,
    x: clampCoord(x),
    y: clampCoord(y),
  });
  return { ...state, ornaments: next };
}

export function undoOrnament(state) {
  if (state.ornaments.length === 0) return state;
  return { ...state, ornaments: state.ornaments.slice(0, -1) };
}

export function clearOrnaments(state) {
  return { ...state, ornaments: [] };
}

export function cycleLightMode(state) {
  const idx = LIGHT_MODES.indexOf(state.lightMode);
  const nextMode = LIGHT_MODES[(idx + 1) % LIGHT_MODES.length];
  return { ...state, lightMode: nextMode };
}

export function randomizeOrnaments(rng = Math.random) {
  const rows = [
    { y: 20, spread: 4, count: 1 },
    { y: 34, spread: 10, count: 2 },
    { y: 48, spread: 16, count: 3 },
    { y: 62, spread: 22, count: 4 },
    { y: 74, spread: 28, count: 4 },
  ];
  const ornaments = [];
  rows.forEach((row, rIdx) => {
    for (let i = 0; i < row.count; i += 1) {
      const frac = row.count === 1 ? 0.5 : i / (row.count - 1);
      const jitterX = (rng() - 0.5) * 6;
      const jitterY = (rng() - 0.5) * 4;
      const ornamentId = rIdx === 0
        ? 'star-gold'
        : ORNAMENT_IDS[Math.floor(rng() * ORNAMENT_IDS.length)];
      ornaments.push({
        id: `auto-${rIdx}-${i}`,
        ornamentId,
        x: clampCoord(50 - row.spread + frac * row.spread * 2 + jitterX, 12, 88),
        y: clampCoord(row.y + jitterY, 12, 86),
      });
    }
  });
  return createTreeState(ornaments, 'classic');
}

export function createGiftState(openedIds = []) {
  const valid = new Set(GIFTS.map((g) => g.id));
  const clean = [];
  for (const id of Array.isArray(openedIds) ? openedIds : []) {
    const num = Number(id);
    if (valid.has(num) && !clean.includes(num)) clean.push(num);
  }
  return { openedIds: clean };
}

export function openGift(state, giftId) {
  const id = Number(giftId);
  const exists = GIFTS.some((g) => g.id === id);
  if (!exists) return { state, newlyOpened: false };
  if (state.openedIds.includes(id)) return { state, newlyOpened: false };
  return {
    state: { openedIds: [...state.openedIds, id] },
    newlyOpened: true,
  };
}

export function resetGifts() {
  return { openedIds: [] };
}

export function getGiftProgress(state) {
  const total = GIFTS.length;
  const opened = Math.min(total, state.openedIds.length);
  return { opened, total, complete: opened === total };
}

export const TARGET_POINTS = Object.freeze({
  snowman: 10,
  elf: 15,
  star: 30,
  coal: -5,
});

const SLOT_COUNT = 9;

export function createArcadeState(highScore = 0) {
  const safeHigh = Number.isFinite(Number(highScore)) && Number(highScore) > 0
    ? Math.floor(Number(highScore))
    : 0;
  return {
    active: false,
    score: 0,
    highScore: safeHigh,
    combo: 0,
    hits: 0,
    misses: 0,
    startedAt: 0,
    durationMs: 30000,
    timeLeftMs: 0,
    slots: Array(SLOT_COUNT).fill(null),
  };
}

export function startArcade(state, nowMs = Date.now(), durationMs = 30000) {
  return {
    ...state,
    active: true,
    score: 0,
    combo: 0,
    hits: 0,
    misses: 0,
    startedAt: nowMs,
    durationMs,
    timeLeftMs: durationMs,
    slots: Array(SLOT_COUNT).fill(null),
  };
}

export function spawnTarget(state, slot, kind = 'snowman') {
  if (!state.active || slot < 0 || slot >= SLOT_COUNT) return state;
  if (!(kind in TARGET_POINTS)) return state;
  const slots = state.slots.slice();
  slots[slot] = kind;
  return { ...state, slots };
}

export function hitSlot(state, slot) {
  if (!state.active || slot < 0 || slot >= SLOT_COUNT) {
    return { state, delta: 0, kind: null };
  }
  const kind = state.slots[slot];
  if (!kind) {
    return {
      state: { ...state, combo: 0, misses: state.misses + 1 },
      delta: 0,
      kind: null,
    };
  }
  const slots = state.slots.slice();
  slots[slot] = null;

  if (kind === 'coal') {
    const delta = TARGET_POINTS.coal;
    const score = Math.max(0, state.score + delta);
    return {
      state: { ...state, slots, score, combo: 0 },
      delta,
      kind,
    };
  }

  const nextCombo = state.combo + 1;
  const multiplier = 1 + Math.min(3, Math.floor((nextCombo - 1) / 1)) * 0.25;
  const delta = Math.round(TARGET_POINTS[kind] * multiplier);
  const score = state.score + delta;
  const highScore = Math.max(state.highScore, score);
  return {
    state: {
      ...state,
      slots,
      score,
      highScore,
      combo: nextCombo,
      hits: state.hits + 1,
    },
    delta,
    kind,
  };
}

export function tickArcade(state, nowMs = Date.now()) {
  if (!state.active) return state;
  const elapsed = Math.max(0, nowMs - state.startedAt);
  const timeLeftMs = Math.max(0, state.durationMs - elapsed);
  if (timeLeftMs === 0) {
    return {
      ...state,
      active: false,
      timeLeftMs: 0,
      highScore: Math.max(state.highScore, state.score),
      slots: Array(SLOT_COUNT).fill(null),
    };
  }
  return { ...state, timeLeftMs };
}
