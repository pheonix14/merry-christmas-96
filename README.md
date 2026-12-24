# XMAS '96 Arcade OS 🎄

A 90s-retro, multi-layer **parallax Merry Christmas web app** with synthesized **Jingle Bells** chiptune music, interactive Win95/pixel mini-apps, a **shared public guestbook** hosted right on GitHub Pages, and a zero-dependency build.

**Developed by [pheonix14](https://github.com/pheonix14)**

## Features
- **Parallax Winter Night Sky:** Twinkling pixel stars, aurora glow, full moon, mountains, pine forest, cabin smoke, foreground snowbanks, interactive snowfall/sparkle canvas, and a clickable flying Santa sleigh bonus!
- **JingleBox '96 (Web Audio API):** Full looping **Jingle Bells** (Chorus + Verse) synthesized live with 3 voices (`8-BIT NES`, `FM ADLIB`, `MUSIC BOX`), BPM/volume sliders, SFX chimes, and pixel spectrum bars. No external MP3s.
- **TREE_DEC.EXE:** Click to decorate the pixel pine tree with ornaments, switch light modes (`Classic`, `Disco '96`, `Warm Glow`, `Off`), undo/auto-decorate/clear, saved in `localStorage`.
- **GIFTS_96.ZIP:** Unwrap 9 pixel presents with confetti, jokes, secret codes, progress bar, and re-wrap.
- **SNOWBALL.EXE:** 30-second keyboard (`1`–`9`) & mouse arcade mini-game with combos, bonus stars, coal penalties, and persistent high score.
- **CARD_MAKER.EXE:** Live 90s e-card preview with 4 themes, shareable `#card=` URL hash, and **Download PNG** export.
- **GUESTBOOK.TXT (Shared on GitHub Pages!):** Anyone can read wishes instantly from same-origin `./data/guestbook.json` (zero CORS/rate-limit issues). Clicking **Leave a Message** validates input, shows an instant local preview + confetti, and opens a pre-filled **GitHub Issue** (`guestbook` label). Submitting the issue automatically triggers `.github/workflows/pages.yml` (`issues: read` least privilege) to compile and redeploy `_site/data/guestbook.json`!
- **90s Touches & Accessibility:** CRT scanlines toggle, Win95 bottom taskbar & live clock, scrolling marquee (pauses on hover), hit counter, full keyboard dialog trapping, WCAG AA contrast, and `prefers-reduced-motion` support.
- **Checkout Other Projects:** Big finale button linking to `https://github.com/pheonix14`.

## Local Development & Verification
Requires Node.js >= 20 (zero npm install needed!).

```bash
npm test
npm run build
```

Serve `_site/` locally with any static server to test `guestbook.json` fetch and ES modules.

## GitHub Pages Deployment
1. Push this repo to `https://github.com/pheonix14/merry-christmas-96` on branch `main`.
2. In GitHub repo **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Create the `guestbook` label under **Issues → Labels** (optional; auto-created when an issue uses the label or template).
4. Push or trigger **Deploy XMAS 96 to GitHub Pages** in the **Actions** tab.
   *(If you fork or rename the repo, update `repoOwner` and `repoName` in `src/config.js`.)*

## Credits & Licenses
- Melody: *Jingle Bells* (James Lord Pierpont, 1857 — public domain), synthesized live in Web Audio API.
- Fonts: `Press Start 2P` and `VT323` via Google Fonts (SIL Open Font License 1.1).
- Retro aesthetic inspired by `98.css` (MIT), `NES.css` (MIT), and classic 90s personal holiday pages.
