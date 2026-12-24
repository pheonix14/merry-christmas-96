import { normalizeGuestbookEntry, validateGuestbookInput } from './validation.js';

export function buildSupabaseHeaders(publishableKey, { returnRow = false } = {}) {
  const headers = {
    apikey: String(publishableKey || ''),
    Accept: 'application/json',
  };
  if (returnRow) {
    headers['Content-Type'] = 'application/json';
    headers.Prefer = 'return=representation';
  }
  return headers;
}

export function mapSupabaseRowToEntry(row) {
  if (!row || typeof row !== 'object') return null;
  const rawId = row.id !== undefined && row.id !== null ? String(row.id) : '';
  if (!rawId) return null;
  return normalizeGuestbookEntry({
    id: `sb-${rawId}`,
    name: row.name,
    stamp: row.stamp,
    message: row.message,
    createdAt: row.created_at || new Date().toISOString(),
    source: 'github',
    url: '',
  });
}

function isConfigured(config) {
  return Boolean(
    config &&
    typeof config.supabaseUrl === 'string' &&
    config.supabaseUrl.startsWith('https://') &&
    typeof config.supabasePublishableKey === 'string' &&
    config.supabasePublishableKey.startsWith('sb_publishable_') &&
    typeof config.supabaseTable === 'string' &&
    /^[a-zA-Z0-9_]+$/.test(config.supabaseTable)
  );
}

export async function fetchSupabaseMessages(config, fetchImpl = fetch) {
  if (!isConfigured(config)) {
    throw new Error('Supabase guestbook is not configured');
  }
  const base = config.supabaseUrl.replace(/\/+$/, '');
  const limit = Math.min(100, Math.max(1, Number(config.maxGuestbookEntries) || 50));
  const url = `${base}/rest/v1/${config.supabaseTable}?select=id,name,stamp,message,created_at&order=created_at.desc&limit=${limit}`;
  const res = await fetchImpl(url, {
    method: 'GET',
    headers: buildSupabaseHeaders(config.supabasePublishableKey),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Supabase GET returned ${res.status}`);
  }
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .map((row) => mapSupabaseRowToEntry(row))
    .filter(Boolean);
}

export async function postSupabaseMessage(input, config, fetchImpl = fetch) {
  if (!isConfigured(config)) {
    throw new Error('Supabase guestbook is not configured');
  }
  const checked = validateGuestbookInput(input);
  if (!checked.ok) {
    throw new Error('Invalid guestbook message');
  }
  const base = config.supabaseUrl.replace(/\/+$/, '');
  const url = `${base}/rest/v1/${config.supabaseTable}`;
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: buildSupabaseHeaders(config.supabasePublishableKey, { returnRow: true }),
    body: JSON.stringify({
      name: checked.value.name,
      stamp: checked.value.stamp,
      message: checked.value.message,
    }),
  });
  if (!res.ok) {
    throw new Error(`Supabase POST returned ${res.status}`);
  }
  const data = await res.json();
  const row = Array.isArray(data) ? data[0] : data;
  const entry = mapSupabaseRowToEntry(row);
  if (!entry) {
    throw new Error('Unexpected Supabase response');
  }
  return entry;
}
