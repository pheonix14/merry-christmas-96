export const APP_CONFIG = Object.freeze({
  repoOwner: 'pheonix14',
  repoName: 'merry-christmas-96',
  githubProfileUrl: 'https://github.com/pheonix14',
  repoUrl: 'https://github.com/pheonix14/merry-christmas-96',
  guestbookLabel: 'guestbook',
  guestbookJsonPath: './data/guestbook.json',
  maxGuestbookEntries: 50,
  baseHitCount: 1996,
  visitNamespace: 'pheonix14-xmas-2026',
  visitKey: 'visits',
  arcadeDurationMs: 30000,
});

export const STAMPS = Object.freeze([
  { id: 'santa', glyph: '🎅', label: 'Santa' },
  { id: 'tree', glyph: '🎄', label: 'Tree' },
  { id: 'snowman', glyph: '⛄', label: 'Snowman' },
  { id: 'star', glyph: '⭐', label: 'Star' },
  { id: 'gift', glyph: '🎁', label: 'Gift' },
  { id: 'gamepad', glyph: '🎮', label: '90s Gamer' },
]);

export const STAMP_IDS = Object.freeze(STAMPS.map((s) => s.id));

export const CARD_THEMES = Object.freeze(['midnight', 'win95', 'arcade', 'candy']);

export const LIGHT_MODES = Object.freeze(['classic', 'disco', 'warm', 'off']);

export const ORNAMENTS = Object.freeze([
  { id: 'bauble-red', glyph: '🔴', label: 'Red Bauble', color: '#ff425c' },
  { id: 'star-gold', glyph: '⭐', label: 'Gold Star', color: '#ffd94a' },
  { id: 'candy', glyph: '🍬', label: 'Candy', color: '#ff8ec7' },
  { id: 'bell', glyph: '🔔', label: 'Gold Bell', color: '#ffcf40' },
  { id: 'flake', glyph: '❄️', label: 'Snowflake', color: '#7be8ff' },
  { id: 'heart', glyph: '💚', label: 'Pine Heart', color: '#39ff9c' },
  { id: 'bow', glyph: '🎀', label: 'Ribbon Bow', color: '#ff5f85' },
  { id: 'gift', glyph: '🎁', label: 'Mini Gift', color: '#ffd166' },
]);

export const ORNAMENT_IDS = Object.freeze(ORNAMENTS.map((o) => o.id));

export const GIFTS = Object.freeze([
  {
    id: 1,
    box: '#e63946',
    ribbon: '#ffd94a',
    title: 'Floppy Disk #1',
    body: 'Loaded 1.44 MB of pure holiday cheer, zero ads, and infinite snowballs.',
    code: 'HOHO-1996',
  },
  {
    id: 2,
    box: '#1f9d55',
    ribbon: '#ff5f85',
    title: 'Dial-Up Carol',
    body: 'Why did Santa upgrade from 28.8k? So his sleigh could stream in stereo!',
    code: 'BZZT-DING',
  },
  {
    id: 3,
    box: '#2563eb',
    ribbon: '#7be8ff',
    title: 'Golden Star Patch',
    body: 'Patch Notes v12.25: Fixed chimneys. Buffed hot cocoa. Reindeer turbo enabled.',
    code: 'STAR-BOOST',
  },
  {
    id: 4,
    box: '#9333ea',
    ribbon: '#ffd94a',
    title: 'Secret Boss Hint',
    body: 'Click Santa flying past the moon in the hero sky for a hidden score bonus!',
    code: 'MOON-DROP',
  },
  {
    id: 5,
    box: '#d97706',
    ribbon: '#fff6d6',
    title: 'Pixel Snowglobe',
    body: 'Wish unlocked: May every build pass green and every bug be fixed in one commit.',
    code: 'GREEN-CI',
  },
  {
    id: 6,
    box: '#db2777',
    ribbon: '#5ef2ff',
    title: 'Snowman Riddle',
    body: 'What do snowmen eat for breakfast? Frosted Flakes & Ice-Krispies!',
    code: 'CRISP-8BIT',
  },
  {
    id: 7,
    box: '#0d9488',
    ribbon: '#ffd94a',
    title: 'Midnight Mixtape',
    body: 'Try switching JingleBox \'96 from 8-BIT NES to MUSIC BOX and crank BPM to 160.',
    code: 'TURBO-BELL',
  },
  {
    id: 8,
    box: '#dc2626',
    ribbon: '#39ff9c',
    title: 'Dev Blessing',
    body: 'No telemetry. No paywalls. Just crisp pixels, Jingle Bells & holiday joy.',
    code: 'ZERO-LOG',
  },
  {
    id: 9,
    box: '#ca8a04',
    ribbon: '#ff425c',
    title: 'pheonix14 VIP Pass',
    body: 'You found the final gift! Sign the guestbook below and check out pheonix14 on GitHub.',
    code: 'PHX14-XMAS',
  },
]);
