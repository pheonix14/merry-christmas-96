import test from 'node:test';
import assert from 'node:assert/strict';
import { transformIssuesToGuestbook } from '../scripts/build-guestbook.mjs';

test('transformIssuesToGuestbook skips PRs, closed issues, and keeps validated entries newest first', () => {
  const starter = [
    {
      id: 'starter-1',
      name: 'pheonix14',
      stamp: 'star',
      message: 'Welcome to XMAS 96!',
      createdAt: '2026-12-25T00:00:00Z',
      source: 'starter',
      url: 'https://github.com/pheonix14',
    },
  ];
  const issues = [
    {
      number: 1,
      state: 'open',
      labels: [{ name: 'guestbook' }],
      user: { login: 'alice' },
      created_at: '2026-12-25T01:00:00Z',
      html_url: 'https://github.com/pheonix14/merry-christmas-96/issues/1',
      body: '### Display Name\nAlice\n\n### Stamp\ntree\n\n### Holiday Message\nLove the retro CRT glow!',
    },
    {
      number: 2,
      state: 'open',
      pull_request: { url: 'https://api.github.com/...' },
      labels: [{ name: 'guestbook' }],
      user: { login: 'bot' },
      created_at: '2026-12-25T02:00:00Z',
      html_url: 'https://github.com/pheonix14/merry-christmas-96/pull/2',
      body: 'ignore me',
    },
    {
      number: 3,
      state: 'closed',
      labels: [{ name: 'guestbook' }],
      user: { login: 'spammer' },
      created_at: '2026-12-25T03:00:00Z',
      html_url: 'https://github.com/pheonix14/merry-christmas-96/issues/3',
      body: 'closed spam',
    },
    {
      number: 4,
      state: 'open',
      labels: [{ name: 'guestbook' }],
      user: { login: 'mallory' },
      created_at: '2026-12-25T04:00:00Z',
      html_url: 'javascript:alert(1)',
      body: '### Display Name\n<img src=x>\n\n### Stamp\nhacker\n\n### Holiday Message\nMerry <script>1</script> Xmas!',
    },
  ];

  const out = transformIssuesToGuestbook(issues, starter, 10);
  assert.equal(out.length, 3);
  assert.equal(out[0].id, 'gh-4');
  assert.equal(out[0].name, '<img src=x>');
  assert.equal(out[0].stamp, 'santa');
  assert.equal(out[0].url, '');
  assert.equal(out[1].id, 'gh-1');
  assert.equal(out[1].name, 'Alice');
  assert.equal(out[2].id, 'starter-1');
});

test('transformIssuesToGuestbook enforces maxEntries cap', () => {
  const issues = Array.from({ length: 12 }, (_, idx) => ({
    number: idx + 1,
    state: 'open',
    labels: [{ name: 'guestbook' }],
    user: { login: `user${idx}` },
    created_at: `2026-12-25T00:${String(idx).padStart(2, '0')}:00Z`,
    html_url: `https://github.com/pheonix14/merry-christmas-96/issues/${idx + 1}`,
    body: `Message #${idx + 1}`,
  }));
  const out = transformIssuesToGuestbook(issues, [], 5);
  assert.equal(out.length, 5);
  assert.equal(out[0].id, 'gh-12');
});
