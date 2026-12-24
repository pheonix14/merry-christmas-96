export const ROUTE_META = Object.freeze({
  home: Object.freeze({
    id: 'home',
    hash: '#/',
    label: 'HOME',
    title: 'Merry Christmas 26 — by pheonix14',
  }),
  tree: Object.freeze({
    id: 'tree',
    hash: '#/tree',
    label: 'TREE DECORATOR',
    title: 'TREE_DEC.EXE — Merry Christmas 26',
  }),
  gifts: Object.freeze({
    id: 'gifts',
    hash: '#/gifts',
    label: '9 GIFTS',
    title: 'GIFTS_26.ZIP — Merry Christmas 26',
  }),
  game: Object.freeze({
    id: 'game',
    hash: '#/game',
    label: 'SNOWBALL GAME',
    title: 'SNOWBALL.EXE — Merry Christmas 26',
  }),
  card: Object.freeze({
    id: 'card',
    hash: '#/card',
    label: 'E-CARD MAKER',
    title: 'CARD_MAKER.EXE — Merry Christmas 26',
  }),
  guestbook: Object.freeze({
    id: 'guestbook',
    hash: '#/guestbook',
    label: 'GUESTBOOK',
    title: 'GUESTBOOK.TXT — Merry Christmas 26',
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
