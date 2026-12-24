import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRoute, routeHref, ROUTE_META } from '../src/router.js';
import {
  buildVisitCounterUrl,
  parseVisitCount,
  resolveFallbackVisits,
} from '../src/visits.js';

test('resolveRoute handles all app pages, aliases, #card= share links, and fallback', () => {
  assert.equal(resolveRoute(''), 'home');
  assert.equal(resolveRoute('#'), 'home');
  assert.equal(resolveRoute('#/'), 'home');
  assert.equal(resolveRoute('#/home'), 'home');
  assert.equal(resolveRoute('#/tree'), 'tree');
  assert.equal(resolveRoute('#/gifts'), 'gifts');
  assert.equal(resolveRoute('#/game'), 'game');
  assert.equal(resolveRoute('#/card'), 'card');
  assert.equal(resolveRoute('#/guestbook'), 'guestbook');
  assert.equal(resolveRoute('#card=eyJ0byI6IkEifQ'), 'card');
  assert.equal(resolveRoute('#/unknown-page'), 'home');

  for (const key of Object.keys(ROUTE_META)) {
    assert.ok(routeHref(key).startsWith('#/'));
    assert.ok(ROUTE_META[key].title.length > 0);
  }
});

test('buildVisitCounterUrl builds hit/get Abacus URLs cleanly', () => {
  const hitUrl = buildVisitCounterUrl('pheonix14-xmas-2026', 'visits', 'hit');
  const getUrl = buildVisitCounterUrl('pheonix14-xmas-2026', 'visits', 'get');
  assert.equal(hitUrl, 'https://abacus.jasoncameron.dev/hit/pheonix14-xmas-2026/visits');
  assert.equal(getUrl, 'https://abacus.jasoncameron.dev/get/pheonix14-xmas-2026/visits');
});

test('parseVisitCount validates integer values and rejects negatives/corrupt responses', () => {
  assert.equal(parseVisitCount({ value: 42 }), 42);
  assert.equal(parseVisitCount({ value: 0 }), 0);
  assert.equal(parseVisitCount({ value: -1 }), null);
  assert.equal(parseVisitCount({ value: 'nope' }), null);
  assert.equal(parseVisitCount(null), null);
});

test('resolveFallbackVisits computes clean local fallback when offline', () => {
  assert.equal(resolveFallbackVisits(1996, 3), 1999);
  assert.equal(resolveFallbackVisits(1996, -5), 1997);
});
