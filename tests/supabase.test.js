import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSupabaseHeaders,
  mapSupabaseRowToEntry,
  fetchSupabaseMessages,
  postSupabaseMessage,
} from '../src/supabase-guestbook.js';

const TEST_CFG = {
  supabaseUrl: 'https://example.supabase.co',
  supabasePublishableKey: 'sb_publishable_testkey',
  supabaseTable: 'xmas_config',
};

test('buildSupabaseHeaders uses apikey only and never puts publishable key in Authorization', () => {
  const headers = buildSupabaseHeaders(TEST_CFG.supabasePublishableKey);
  assert.equal(headers.apikey, 'sb_publishable_testkey');
  assert.equal(headers.Authorization, undefined);
});

test('mapSupabaseRowToEntry sanitizes row and preserves XSS literally', () => {
  const entry = mapSupabaseRowToEntry({
    id: 12,
    name: '  <img src=x>  ',
    stamp: 'dragon',
    message: 'Merry <script>alert(1)</script> Christmas!',
    created_at: '2026-12-25T00:10:00Z',
  });
  assert.equal(entry.id, 'sb-12');
  assert.equal(entry.name, '<img src=x>');
  assert.equal(entry.stamp, 'santa');
  assert.equal(entry.message, 'Merry <script>alert(1)</script> Christmas!');
  assert.equal(entry.source, 'github');
  assert.equal(entry.url, '');
});

test('fetchSupabaseMessages reads and normalizes rows with correct URL and headers', async () => {
  let seenUrl = '';
  let seenHeaders = null;
  const mockFetch = async (url, init) => {
    seenUrl = url;
    seenHeaders = init.headers;
    return {
      ok: true,
      async json() {
        return [
          {
            id: 2,
            name: 'Aria',
            stamp: 'star',
            message: 'Happy holidays!',
            created_at: '2026-12-25T01:00:00Z',
          },
        ];
      },
    };
  };

  const rows = await fetchSupabaseMessages(TEST_CFG, mockFetch);
  assert.equal(
    seenUrl,
    'https://example.supabase.co/rest/v1/xmas_config?select=id,name,stamp,message,created_at&order=created_at.desc&limit=50'
  );
  assert.equal(seenHeaders.apikey, 'sb_publishable_testkey');
  assert.equal(seenHeaders.Authorization, undefined);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'Aria');
});

test('postSupabaseMessage posts validated payload and returns mapped row', async () => {
  let seenInit = null;
  const mockFetch = async (_url, init) => {
    seenInit = init;
    return {
      ok: true,
      async json() {
        return [
          {
            id: 99,
            name: 'Dev',
            stamp: 'tree',
            message: 'Works live!',
            created_at: '2026-12-25T02:00:00Z',
          },
        ];
      },
    };
  };

  const created = await postSupabaseMessage(
    { name: 'Dev', stamp: 'tree', message: 'Works live!' },
    TEST_CFG,
    mockFetch
  );
  assert.equal(seenInit.method, 'POST');
  assert.equal(seenInit.headers.apikey, 'sb_publishable_testkey');
  assert.equal(seenInit.headers.Authorization, undefined);
  assert.equal(seenInit.headers.Prefer, 'return=representation');
  assert.deepEqual(JSON.parse(seenInit.body), {
    name: 'Dev',
    stamp: 'tree',
    message: 'Works live!',
  });
  assert.equal(created.id, 'sb-99');
  assert.equal(created.name, 'Dev');
});
