export const ROUTE_META = Object.freeze({
  home: Object.freeze({
    id: 'home',
    hash: '#/',
    label: 'HOME',
    title: "XMAS '96 Arcade OS — Merry Christmas by pheonix14",
  }),
  tree: Object.freeze({
    id: 'tree',
    hash: '#/tree',
    label: 'TREE DECORATOR',
    title: "TREE_DEC.EXE — XMAS '96",
  }),
  gifts: Object.freeze({
    id: 'gifts',
    hash: '#/gifts',
    label: '9 GIFTS',
    title: "GIFTS_96.ZIP — XMAS '96",
  }),
  game: Object.freeze({
    id: 'game',
    hash: '#/game',
    label: 'SNOWBALL GAME',
    title: "SNOWBALL.EXE — XMAS '96",
  }),
  card: Object.freeze({
    id: 'card',
    hash: '#/card',
    label: 'E-CARD MAKER',
    title: "CARD_MAKER.EXE — XMAS '96",
  }),
  guestbook: Object.freeze({
    id: 'guestbook',
    hash: '#/guestbook',
    label: 'GUESTBOOK',
    title: "GUESTBOOK.TXT — XMAS '96",
  }),
});

export const ROUTE_IDS = Object.freeze(Object.keys(ROUTE_META));

export function routeHref(routeId) {
  return (ROUTE_META[routeId] || ROUTE_META.home).hash;
}

export function resolveRoute(rawHash) {
  if (typeof rawHash !== 'string' || !rawHash || rawHash === '#' || rawHash === '#/') {
    return 'home';
  }
  if (rawHash.startsWith('#card=')) {
    return 'card';
  }
  const cleaned = rawHash
    .replace(/^#\/?/, '')
    .split('?')[0]
    .replace(/\/+$/, '')
    .toLowerCase();
  if (!cleaned || cleaned === 'home' || cleaned === 'hero') return 'home';
  if (Object.prototype.hasOwnProperty.call(ROUTE_META, cleaned)) {
    return cleaned;
  }
  return 'home';
}
