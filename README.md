# pheonix x mas cared 2026 — XMAS '96 Arcade OS 🎄

A 90s-retro, multi-page, portrait-mobile-friendly **parallax Merry Christmas web app** with synthesized **Jingle Bells** chiptune music, **burger menu navigation**, a **live global visits counter**, and a **shared public guestbook** hosted on GitHub Pages.

**Developed by [pheonix14](https://github.com/pheonix14)**

## Pages (via ☰ Menu or Bottom Taskbar)
- **Home (`#/`):** Parallax night sky + flying Santa bonus, live visits counter, app launcher cards with live progress badges, **latest guestbook messages + Leave a Message button**, and **Checkout Other Projects** GitHub finale.
- **Tree Decorator (`#/tree`):** Hang pixel ornaments, cycle light modes, blizzard mode, auto-decorate, undo/clear (`localStorage`).
- **9 Gifts (`#/gifts`):** Unwrap 9 pixel presents with confetti, jokes & codes (`localStorage`).
- **Snowball Game (`#/game`):** 30s arcade mini-game (touch or keys `1`–`9`), combos, high score (`localStorage`).
- **E-Card Maker (`#/card`):** 4 retro themes, `#card=` shareable URL hash, and **Download PNG**.
- **Public Guestbook (`#/guestbook`):** Everyone reads instantly via `./data/guestbook.json`; posting opens a pre-filled `guestbook`-labeled GitHub Issue that auto-updates `_site/data/guestbook.json` via GitHub Actions!

## Live Visits Counter & Mobile Support
- **Live visits:** powered by free, CORS-enabled [Abacus](https://abacus.jasoncameron.dev) (`pheonix14-xmas-2026/visits`), counting once per browser session (`/hit/`) and reading `/get/` on reloads within the session, with honest `LOCAL` fallback if offline or blocked.
- **Portrait mobile (Vivo, Oppo, Android, iOS):** `viewport-fit=cover`, `env(safe-area-inset-*)` notch/gesture-bar clearance, `touch-action: manipulation`, >= 44px tap targets, zero horizontal overflow down to 320px portrait.

## Local Verification
Requires Node.js >= 20 (zero npm dependencies).

```bash
npm test
npm run build
```

## GitHub Pages Deployment
Push this folder to `https://github.com/pheonix14/merry-christmas-96` (`main`), set **Settings → Pages → Source: GitHub Actions**, and run **Deploy XMAS 96 to GitHub Pages**.
