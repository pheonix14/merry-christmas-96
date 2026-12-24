import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeText,
  sanitizeGitHubUrl,
  validateGuestbookInput,
  validateCardInput,
  parseGuestbookIssueBody,
  normalizeGuestbookEntry,
  buildGuestbookIssueUrl,
  encodeCardHash,
  decodeCardHash,
} from '../src/validation.js';
import { APP_CONFIG } from '../src/config.js';

test('sanitizeText strips control chars, trims, and caps length', () => {
  assert.equal(sanitizeText('  Hi\u0000\u0007 there!  ', 20), 'Hi there!');
  assert.equal(sanitizeText('a'.repeat(50), 10), 'a'.repeat(10));
});

test('sanitizeGitHubUrl allows only https://github.com URLs', () => {
  assert.equal(
    sanitizeGitHubUrl('https://github.com/pheonix14/merry-christmas-96/issues/1'),
    'https://github.com/pheonix14/merry-christmas-96/issues/1'
  );
  assert.equal(sanitizeGitHubUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeGitHubUrl('http://github.com/pheonix14/x'), '');
  assert.equal(sanitizeGitHubUrl('https://evil.example/github.com/x'), '');
  assert.equal(sanitizeGitHubUrl('not a url'), '');
});

test('validateGuestbookInput rejects empty/short/oversized inputs', () => {
  const bad = validateGuestbookInput({ name: 'A', stamp: 'santa', message: 'hi' });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.message);

  const huge = validateGuestbookInput({
    name: 'Alex',
    stamp: 'tree',
    message: 'x'.repeat(281),
  });
  assert.equal(huge.ok, false);
  assert.ok(huge.errors.message);
});

test('validateGuestbookInput accepts valid entry, preserves XSS literally, defaults unknown stamp', () => {
  const res = validateGuestbookInput({
    name: '  <script>x</script>  ',
    stamp: 'dragon',
    message: 'Merry <img src=x onerror=alert(1)> Christmas!',
  });
  assert.equal(res.ok, true);
  assert.equal(res.value.name, '<script>x</script>');
  assert.equal(res.value.stamp, 'santa');
  assert.equal(res.value.message, 'Merry <img src=x onerror=alert(1)> Christmas!');
});

test('validateCardInput validates fields and defaults unknown theme', () => {
  const res = validateCardInput({
    to: 'Mom',
    from: 'pheonix14',
    wish: 'Stay warm and retro!',
    theme: 'invalid-theme',
  });
  assert.equal(res.ok, true);
  assert.equal(res.value.theme, 'midnight');

  const bad = validateCardInput({ to: '', from: '', wish: 'hi', theme: 'arcade' });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.to);
  assert.ok(bad.errors.from);
  assert.ok(bad.errors.wish);
});

test('parseGuestbookIssueBody parses structured GitHub Issue form and freeform fallback', () => {
  const structured = [
    '### Display Name',
    'RetroFan96',
    '',
    '### Stamp',
    'gamepad',
    '',
    '### Holiday Message',
    'Best Jingle Bells synth ever!',
  ].join('\n');
  assert.deepEqual(parseGuestbookIssueBody(structured, 'octocat'), {
    name: 'RetroFan96',
    stamp: 'gamepad',
    message: 'Best Jingle Bells synth ever!',
  });

  const freeform = 'Happy holidays from the 90s!';
  assert.deepEqual(parseGuestbookIssueBody(freeform, 'octocat'), {
    name: 'octocat',
    stamp: 'santa',
    message: 'Happy holidays from the 90s!',
  });
});

test('normalizeGuestbookEntry rejects malformed entries and strips bad URLs', () => {
  assert.equal(normalizeGuestbookEntry(null), null);
  assert.equal(normalizeGuestbookEntry({ name: 'ok', message: '' }), null);
  const clean = normalizeGuestbookEntry({
    id: 'gh-42',
    name: 'Nova',
    stamp: 'star',
    message: 'Merry Xmas!',
    createdAt: '2026-12-25T00:00:00Z',
    source: 'github',
    url: 'javascript:alert(1)',
  });
  assert.equal(clean.url, '');
  assert.equal(clean.source, 'github');
});

test('buildGuestbookIssueUrl produces properly encoded GitHub Issue URL', () => {
  const url = buildGuestbookIssueUrl(
    { name: 'Ada & Bob', stamp: 'tree', message: 'Ho ho ho #96!' },
    APP_CONFIG
  );
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://github.com');
  assert.equal(parsed.pathname, '/pheonix14/merry-christmas-96/issues/new');
  assert.equal(parsed.searchParams.get('labels'), 'guestbook');
  assert.match(parsed.searchParams.get('title'), /Ada & Bob/);
  assert.match(parsed.searchParams.get('body'), /Ho ho ho #96!/);
});

test('encodeCardHash and decodeCardHash round-trip unicode and reject corrupt payloads', () => {
  const card = { to: '友達', from: 'pheonix14', wish: 'Merry 🎄 Xmas 96!', theme: 'arcade' };
  const hash = encodeCardHash(card);
  assert.ok(hash.startsWith('#card='));
  assert.deepEqual(decodeCardHash(hash), card);

  assert.equal(decodeCardHash('#card=%%%bad%%%'), null);
  assert.equal(decodeCardHash('#other=123'), null);
  assert.equal(decodeCardHash(`#card=${'A'.repeat(2500)}`), null);
});
