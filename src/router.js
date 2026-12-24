export const ROUTE_META = Object.freeze({
  home: Object.freeze({
    id: 'home',
    hash: '#/',
    label: 'HOME',
    icon: '🏠',
    title: "XMAS '96 Arcade OS — Merry Christmas by pheonix14",
  }),
  tree: Object.freeze({
    id: 'tree',
    hash: '#/tree',
    label: 'TREE DECORATOR',
    icon: '🎄',
    title: "TREE_DEC.EXE — XMAS '96 by pheonix14",
  }),
  gifts: Object.freeze({
    id: 'gifts',
    hash: '#/gifts',
    label: '9 GIFTS',
    icon: '🎁',
    title: "GIFTS_96.ZIP — XMAS '96 by pheonix14",
  }),
  game: Object.freeze({
    id: 'game',
    hash: '#/game',
    label: 'SNOWBALL GAME',
    icon: '⛄',
    title: "SNOWBALL.EXE — XMAS '96 by pheonix14",
  }),
  card: Object.freeze({
    id: 'card',
    hash: '#/card',
    label: 'E-CARD MAKER',
    icon: '💾',
    title: "CARD_MAKER.EXE — XMAS '96 by pheonix14",
  }),
  guestbook: Object.freeze({
    id: 'guestbook',
    hash: '#/guestbook',
    label: 'GUESTBOOK',
    icon: '✉',
    title: "GUESTBOOK.TXT — XMAS '96 by pheonix14",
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
