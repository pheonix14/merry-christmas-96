import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { transformIssuesToGuestbook } from '../scripts/build-guestbook.mjs';
import { normalizeGuestbookEntry } from '../src/validation.js';

test('end-to-end guestbook persistence writes and reads back posted GitHub issue cleanly', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'xmas96-gb-'));
  const outPath = path.join(tmpDir, 'guestbook.json');
  try {
    const simulatedIssue = {
      number: 7,
      state: 'open',
      labels: [{ name: 'guestbook' }],
      user: { login: 'vivo-player' },
      created_at: '2026-12-25T05:30:00Z',
      html_url: 'https://github.com/pheonix14/merry-christmas-96/issues/7',
      body: '### Display Name\nVivoPlayer\n\n### Stamp\ngamepad\n\n### Holiday Message\nRuns super smooth on portrait phone!',
    };
    const starter = [
      {
        id: 'starter-1',
        name: 'pheonix14',
        stamp: 'star',
        message: 'Welcome!',
        createdAt: '2026-12-25T00:00:00Z',
        source: 'starter',
        url: 'https://github.com/pheonix14',
      },
    ];
    const entries = transformIssuesToGuestbook([simulatedIssue], starter, 50);
    await fs.writeFile(outPath, JSON.stringify(entries, null, 2), 'utf8');

    const raw = JSON.parse(await fs.readFile(outPath, 'utf8'));
    const normalized = raw.map((item) => normalizeGuestbookEntry(item)).filter(Boolean);
    assert.equal(normalized.length, 2);
    assert.equal(normalized[0].name, 'VivoPlayer');
    assert.equal(normalized[0].stamp, 'gamepad');
    assert.equal(normalized[0].source, 'github');
    assert.equal(normalized[0].message, 'Runs super smooth on portrait phone!');
    assert.equal(normalized[0].url, 'https://github.com/pheonix14/merry-christmas-96/issues/7');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
