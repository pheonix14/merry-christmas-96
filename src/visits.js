export function buildVisitCounterUrl(namespace, key, action = 'hit') {
  const safeAction = action === 'get' ? 'get' : 'hit';
  const ns = encodeURIComponent(String(namespace || 'pheonix14-xmas-2026'));
  const k = encodeURIComponent(String(key || 'visits'));
  return `https://abacus.jasoncameron.dev/${safeAction}/${ns}/${k}`;
}

export function parseVisitCount(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const value = payload.value;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return null;
  }
  return value;
}

export function resolveFallbackVisits(baseCount, localVisits) {
  const base = Number.isFinite(Number(baseCount)) ? Math.max(0, Math.floor(Number(baseCount))) : 0;
  const local = Number.isFinite(Number(localVisits)) ? Math.max(1, Math.floor(Number(localVisits))) : 1;
  return base + local;
}
