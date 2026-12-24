import { APP_CONFIG, STAMPS, ORNAMENTS, GIFTS } from './config.js';
import {
  validateGuestbookInput,
  validateCardInput,
  normalizeGuestbookEntry,
  parseGuestbookIssueBody,
  encodeCardHash,
  decodeCardHash,
} from './validation.js';
import {
  createTreeState,
  placeOrnament,
  undoOrnament,
  clearOrnaments,
  cycleLightMode,
  randomizeOrnaments,
  createGiftState,
  openGift,
  resetGifts,
  getGiftProgress,
  createArcadeState,
  startArcade,
  spawnTarget,
  hitSlot,
  tickArcade,
} from './game-logic.js';
import { resolveRoute, ROUTE_META } from './router.js';
import { buildVisitCounterUrl, parseVisitCount, resolveFallbackVisits } from './visits.js';
import { fetchSupabaseMessages, postSupabaseMessage } from './supabase-guestbook.js';
import { JingleAudioEngine } from './jingle-audio.js';
import { initParallaxAndSnow } from './parallax.js';
import { createSprite } from './sprites.js';

const STORAGE_KEYS = {
  tree: 'xmas96:tree',
  gifts: 'xmas96:gifts',
  highScore: 'xmas96:highScore',
  localGuestbook: 'xmas96:localGuestbook',
  hits: 'xmas96:hits',
  cheer: 'xmas96:cheer',
  crt: 'xmas96:crt',
};

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota/private mode errors.
  }
}

function main() {
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const getReducedMotion = () => reducedMotionMq.matches;

  // Populate static pixel sprites on launcher cards
  document.querySelectorAll('[data-sprite]').forEach((slot) => {
    slot.replaceChildren(createSprite(slot.dataset.sprite, 32));
  });

  // ==================== TOAST & CHEER ====================
  const toastEl = document.getElementById('toast');
  const cheerEl = document.getElementById('cheer-score');
  let toastTimer = null;
  let cheerScore = Number(readJson(STORAGE_KEYS.cheer, 0)) || 0;

  function renderCheer() {
    if (cheerEl) cheerEl.textContent = String(cheerScore);
  }

  function addCheer(points) {
    cheerScore += points;
    writeJson(STORAGE_KEYS.cheer, cheerScore);
    renderCheer();
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }
  renderCheer();

  // ==================== LIVE GLOBAL VISIT COUNTER ====================
  const hitEl = document.getElementById('hit-counter');
  const topVisitEl = document.getElementById('top-visit-count');
  const visitModeLabel = document.getElementById('visit-mode-label');
  const liveDots = [document.getElementById('top-live-dot'), document.getElementById('stats-live-dot')];

  const previousLocalVisits = Number(readJson(STORAGE_KEYS.hits, 0)) || 0;
  let alreadyCountedSession = false;
  try {
    alreadyCountedSession = window.sessionStorage.getItem('xmas96:visitHit') === '1';
  } catch {
    alreadyCountedSession = false;
  }
  const localVisits = alreadyCountedSession ? Math.max(1, previousLocalVisits) : previousLocalVisits + 1;
  writeJson(STORAGE_KEYS.hits, localVisits);

  function renderVisits(count, isLive) {
    const text = String(count).padStart(isLive ? 4 : 6, '0');
    if (hitEl) hitEl.textContent = text;
    if (topVisitEl) topVisitEl.textContent = isLive ? String(count) : `${count}*`;
    if (visitModeLabel) visitModeLabel.textContent = isLive ? 'LIVE VISITS' : 'VISITS';
    liveDots.forEach((dot) => dot?.classList.toggle('is-local', !isLive));
  }

  renderVisits(resolveFallbackVisits(APP_CONFIG.baseHitCount, localVisits), false);

  async function syncLiveVisits() {
    const action = alreadyCountedSession ? 'get' : 'hit';
    const url = buildVisitCounterUrl(APP_CONFIG.visitNamespace, APP_CONFIG.visitKey, action);
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      const count = parseVisitCount(payload);
      if (count !== null) {
        renderVisits(count, true);
        try {
          window.sessionStorage.setItem('xmas96:visitHit', '1');
        } catch {
          // Ignore sessionStorage restrictions.
        }
      }
    } catch {
      // Keep honest local fallback silently if offline or ad-blocked.
    }
  }
  syncLiveVisits();

  // ==================== CLOCK ====================
  const clockEl = document.getElementById('taskbar-clock');
  function updateClock() {
    if (!clockEl) return;
    clockEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  updateClock();
  window.setInterval(updateClock, 15000);

  // ==================== CRT TOGGLE ====================
  const crtBtn = document.getElementById('crt-toggle-btn');
  const drawerCrtBtn = document.getElementById('drawer-crt-btn');
  let crtOn = readJson(STORAGE_KEYS.crt, true) !== false;
  function renderCrt() {
    document.body.classList.toggle('crt-off', !crtOn);
    [crtBtn, drawerCrtBtn].forEach((b) => {
      if (!b) return;
      b.setAttribute('aria-pressed', String(crtOn));
      b.textContent = crtOn ? 'CRT: ON' : 'CRT: OFF';
    });
  }
  renderCrt();
  function toggleCrt() {
    crtOn = !crtOn;
    writeJson(STORAGE_KEYS.crt, crtOn);
    renderCrt();
    showToast(crtOn ? 'CRT scanlines enabled' : 'CRT scanlines disabled');
  }
  crtBtn?.addEventListener('click', toggleCrt);
  drawerCrtBtn?.addEventListener('click', toggleCrt);

  // ==================== PARALLAX & SNOW ====================
  const fx = initParallaxAndSnow({
    heroEl: document.getElementById('hero'),
    canvasEl: document.getElementById('snow-canvas'),
    getReducedMotion,
  });

  // ==================== BURGER MENU & MULTI-PAGE ROUTER ====================
  const burgerBtn = document.getElementById('burger-btn');
  const navDrawer = document.getElementById('nav-drawer');
  const navBackdrop = document.getElementById('nav-backdrop');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const pageSections = Array.from(document.querySelectorAll('.page[data-page]'));
  const routeLinks = Array.from(document.querySelectorAll('[data-route-link]'));
  let activeRoute = 'home';

  function closeDrawer({ returnFocus = false } = {}) {
    if (!navDrawer || navDrawer.hidden) return;
    navDrawer.hidden = true;
    if (navBackdrop) navBackdrop.hidden = true;
    burgerBtn?.setAttribute('aria-expanded', 'false');
    if (returnFocus) burgerBtn?.focus();
  }

  function openDrawer() {
    if (!navDrawer) return;
    navDrawer.hidden = false;
    if (navBackdrop) navBackdrop.hidden = false;
    burgerBtn?.setAttribute('aria-expanded', 'true');
    drawerCloseBtn?.focus();
  }

  burgerBtn?.addEventListener('click', () => {
    if (navDrawer?.hidden) openDrawer();
    else closeDrawer({ returnFocus: true });
  });
  drawerCloseBtn?.addEventListener('click', () => closeDrawer({ returnFocus: true }));
  navBackdrop?.addEventListener('click', () => closeDrawer({ returnFocus: true }));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navDrawer && !navDrawer.hidden) {
      closeDrawer({ returnFocus: true });
    }
  });

  function applyRoute(rawHash = window.location.hash, { scrollTop = true } = {}) {
    const nextRoute = resolveRoute(rawHash);
    activeRoute = nextRoute;
    pageSections.forEach((sec) => {
      sec.hidden = sec.dataset.page !== nextRoute;
    });
    routeLinks.forEach((link) => {
      if (link.dataset.routeLink === nextRoute) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
    document.title = ROUTE_META[nextRoute].title;
    closeDrawer({ returnFocus: false });
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  window.addEventListener('hashchange', () => {
    applyRoute(window.location.hash);
    if (activeRoute === 'home' || activeRoute === 'guestbook') {
      loadGuestbook({ checkLiveApi: false });
    }
  });
  document.getElementById('hero-explore-btn')?.addEventListener('click', () => {
    openDrawer();
  });

  // ==================== JINGLEBOX '96 AUDIO ====================
  const eqBars = Array.from(document.querySelectorAll('#eq-bars .eq-bar'));
  const jingleStatusEl = document.getElementById('jingle-status');
  const jinglePlayBtn = document.getElementById('jingle-play-btn');
  const jingleMiniPlayBtn = document.getElementById('jingle-mini-play-btn');
  const topPlayBtn = document.getElementById('top-play-btn');
  const heroPlayBtn = document.getElementById('hero-play-btn');
  const jingleStopBtn = document.getElementById('jingle-stop-btn');
  const jingleVoiceBtn = document.getElementById('jingle-voice-btn');
  const jingleSfxBtn = document.getElementById('jingle-sfx-btn');
  const drawerSfxBtn = document.getElementById('drawer-sfx-btn');
  const jingleBpm = document.getElementById('jingle-bpm');
  const jingleBpmVal = document.getElementById('jingle-bpm-val');
  const jingleVol = document.getElementById('jingle-vol');
  const jingleVolVal = document.getElementById('jingle-vol-val');
  const jinglebox = document.getElementById('jinglebox');
  const jingleCollapseBtn = document.getElementById('jingle-collapse-btn');

  const audio = new JingleAudioEngine({
    onStateChange(state) {
      if (jingleStatusEl) jingleStatusEl.textContent = `${state.playing ? '♪ PLAYING' : 'PAUSED'} · ${state.voiceLabel}`;
      if (jinglePlayBtn) jinglePlayBtn.textContent = state.playing ? '❚❚ PAUSE' : '▶ PLAY';
      if (jingleMiniPlayBtn) {
        jingleMiniPlayBtn.textContent = state.playing ? '❚❚' : '▶';
        jingleMiniPlayBtn.setAttribute('aria-label', state.playing ? 'Pause Jingle Bells' : 'Play Jingle Bells');
      }
      if (topPlayBtn) {
        topPlayBtn.textContent = state.playing ? '❚❚' : '▶';
        topPlayBtn.setAttribute('aria-label', state.playing ? 'Pause Jingle Bells' : 'Play Jingle Bells');
      }
      if (heroPlayBtn) heroPlayBtn.textContent = state.playing ? '❚❚ PAUSE JINGLE BELLS' : '▶ PLAY JINGLE BELLS';
      [jingleSfxBtn, drawerSfxBtn].forEach((b) => {
        if (!b) return;
        b.setAttribute('aria-pressed', String(state.sfxEnabled));
        b.textContent = state.sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
      });
      if (!state.playing) eqBars.forEach((b) => { b.style.height = '4px'; });
    },
    onBeat(beat) {
      if (getReducedMotion()) return;
      eqBars.forEach((bar, i) => {
        bar.style.height = `${5 + ((beat * 7 + i * 5) % 19)}px`;
      });
    },
  });

  jingleCollapseBtn?.addEventListener('click', () => {
    const collapsed = jinglebox.classList.toggle('is-collapsed');
    jingleCollapseBtn.setAttribute('aria-expanded', String(!collapsed));
    jingleCollapseBtn.textContent = collapsed ? '+' : '_';
  });

  async function toggleMusic(e) {
    const playing = await audio.toggle();
    if (playing && e) {
      fx.spawnBurst(e.clientX || window.innerWidth / 2, e.clientY || 180, 18);
      showToast('♪ Now playing: Jingle Bells (90s Synth)');
    }
  }
  jinglePlayBtn?.addEventListener('click', toggleMusic);
  jingleMiniPlayBtn?.addEventListener('click', toggleMusic);
  topPlayBtn?.addEventListener('click', toggleMusic);
  heroPlayBtn?.addEventListener('click', toggleMusic);
  jingleStopBtn?.addEventListener('click', () => audio.stop());
  jingleVoiceBtn?.addEventListener('click', () => {
    audio.cycleVoice();
    audio.playSfx('chime');
  });
  function toggleSfx() { audio.setSfxEnabled(!audio.sfxEnabled); }
  jingleSfxBtn?.addEventListener('click', toggleSfx);
  drawerSfxBtn?.addEventListener('click', toggleSfx);
  jingleBpm?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (jingleBpmVal) jingleBpmVal.textContent = String(val);
    audio.setBpm(val);
  });
  jingleVol?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (jingleVolVal) jingleVolVal.textContent = `${val}%`;
    audio.setVolume(val / 100);
  });

  // ==================== FLYING SANTA BONUS ====================
  const santaBtn = document.getElementById('santa-btn');
  santaBtn?.addEventListener('click', () => {
    const rect = santaBtn.getBoundingClientRect();
    fx.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 32);
    audio.playSfx('santa');
    addCheer(100);
    showToast('HO HO HO! Santa Moon Bonus +100 CHEER!');
  });

  // ==================== TREE DECORATOR ====================
  const treeStage = document.getElementById('tree-stage');
  const ornamentLayer = document.getElementById('ornament-layer');
  const paletteEl = document.getElementById('ornament-palette');
  const treeCountEl = document.getElementById('tree-count');
  const treeLightsBtn = document.getElementById('tree-lights-btn');
  const treeStormBtn = document.getElementById('tree-storm-btn');

  let seed = 19961225;
  const seededRng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  let selectedOrnamentId = ORNAMENTS[0].id;
  const savedTree = readJson(STORAGE_KEYS.tree, null);
  let treeState = savedTree
    ? createTreeState(savedTree.ornaments, savedTree.lightMode)
    : randomizeOrnaments(seededRng);

  function updateProgressBadges() {
    const nOrn = treeState.ornaments.length;
    const gProg = getGiftProgress(giftState);
    const hi = arcadeState.highScore;
    const nMsg = localEntries.length + remoteEntries.length;
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt('nav-meta-tree', `${nOrn} ORN`);
    setTxt('card-prog-tree', `${nOrn} ornament${nOrn === 1 ? '' : 's'}`);
    setTxt('nav-meta-gifts', `${gProg.opened}/${gProg.total}`);
    setTxt('card-prog-gifts', gProg.complete ? 'ALL 9 OPEN ★' : `${gProg.opened} / ${gProg.total} opened`);
    setTxt('nav-meta-game', `HI ${hi}`);
    setTxt('card-prog-game', `HI-SCORE: ${hi}`);
    setTxt('nav-meta-gb', `${nMsg} MSG`);
    setTxt('card-prog-gb', `${nMsg} message${nMsg === 1 ? '' : 's'}`);
  }

  function renderPalette() {
    if (!paletteEl) return;
    paletteEl.replaceChildren();
    for (const orn of ORNAMENTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'orn-btn';
      btn.setAttribute('aria-pressed', String(orn.id === selectedOrnamentId));
      const icon = createSprite(orn.id, 22);
      const label = document.createElement('span');
      label.textContent = orn.label;
      btn.append(icon, label);
      btn.addEventListener('click', () => {
        selectedOrnamentId = orn.id;
        renderPalette();
      });
      paletteEl.append(btn);
    }
  }

  function renderTree() {
    if (treeStage) treeStage.dataset.lightMode = treeState.lightMode;
    if (treeLightsBtn) treeLightsBtn.textContent = `LIGHTS: ${treeState.lightMode.toUpperCase()}`;
    if (treeCountEl) {
      const n = treeState.ornaments.length;
      treeCountEl.textContent = `${n} ornament${n === 1 ? '' : 's'} hung`;
    }
    if (ornamentLayer) {
      ornamentLayer.replaceChildren();
      for (const item of treeState.ornaments) {
        const span = document.createElement('span');
        span.className = 'placed-ornament';
        span.style.left = `${item.x}%`;
        span.style.top = `${item.y}%`;
        span.append(createSprite(item.ornamentId, 24));
        ornamentLayer.append(span);
      }
    }
    writeJson(STORAGE_KEYS.tree, treeState);
  }

  function placeAt(xPct, yPct, clientX, clientY) {
    treeState = placeOrnament(treeState, { ornamentId: selectedOrnamentId, x: xPct, y: yPct });
    renderTree();
    updateProgressBadges();
    audio.playSfx('ornament');
    addCheer(5);
    fx.spawnBurst(clientX, clientY, 10);
  }

  treeStage?.addEventListener('click', (e) => {
    const rect = treeStage.getBoundingClientRect();
    placeAt(((e.clientX - rect.left) / rect.width) * 100, ((e.clientY - rect.top) / rect.height) * 100, e.clientX, e.clientY);
  });
  treeStage?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const rect = treeStage.getBoundingClientRect();
      placeAt(28 + Math.random() * 44, 24 + Math.random() * 52, rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  });
  treeLightsBtn?.addEventListener('click', () => {
    treeState = cycleLightMode(treeState);
    renderTree();
    audio.playSfx('chime');
  });
  let stormOn = false;
  treeStormBtn?.addEventListener('click', () => {
    stormOn = !stormOn;
    fx.setStorm(stormOn);
    treeStormBtn.setAttribute('aria-pressed', String(stormOn));
    treeStormBtn.textContent = stormOn ? 'BLIZZARD: ON' : 'BLIZZARD: OFF';
    showToast(stormOn ? 'Blizzard mode activated!' : 'Calm snowfall restored');
  });
  document.getElementById('tree-auto-btn')?.addEventListener('click', () => {
    treeState = randomizeOrnaments();
    renderTree();
    updateProgressBadges();
    audio.playSfx('gift');
    showToast('Auto-decorated your pixel pine!');
  });
  document.getElementById('tree-undo-btn')?.addEventListener('click', () => {
    treeState = undoOrnament(treeState);
    renderTree();
    updateProgressBadges();
  });
  document.getElementById('tree-clear-btn')?.addEventListener('click', () => {
    treeState = clearOrnaments(treeState);
    renderTree();
    updateProgressBadges();
  });

  // ==================== GIFT UNWRAPPER ====================
  const giftGrid = document.getElementById('gift-grid');
  const giftReveal = document.getElementById('gift-reveal');
  const giftProgressEl = document.getElementById('gift-progress');
  let giftState = createGiftState(readJson(STORAGE_KEYS.gifts, []));

  function showGiftDetails(gift) {
    if (!giftReveal) return;
    giftReveal.replaceChildren();
    const h3 = document.createElement('h3');
    h3.textContent = `GIFT #${gift.id}: ${gift.title}`;
    const p = document.createElement('p');
    p.className = 'no-margin';
    p.textContent = gift.body;
    const code = document.createElement('span');
    code.className = 'gift-code';
    code.textContent = `CODE: ${gift.code}`;
    giftReveal.append(h3, p, code);
  }

  function renderGifts() {
    const progress = getGiftProgress(giftState);
    if (giftProgressEl) {
      giftProgressEl.textContent = progress.complete
        ? 'ALL 9 UNWRAPPED! ★'
        : `OPENED: ${progress.opened} / ${progress.total}`;
    }
    writeJson(STORAGE_KEYS.gifts, giftState.openedIds);
    if (!giftGrid) return;
    giftGrid.replaceChildren();
    for (const gift of GIFTS) {
      const opened = giftState.openedIds.includes(gift.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gift-tile${opened ? ' is-opened' : ''}`;
      btn.style.background = gift.box;
      btn.setAttribute('aria-label', opened ? `Opened gift ${gift.id}: ${gift.title}` : `Unwrap gift ${gift.id}`);
      if (!opened) {
        const rv = document.createElement('span');
        rv.className = 'ribbon-v';
        rv.style.background = gift.ribbon;
        const rh = document.createElement('span');
        rh.className = 'ribbon-h';
        rh.style.background = gift.ribbon;
        const num = document.createElement('span');
        num.className = 'gift-num-tag';
        num.textContent = `#${gift.id}`;
        btn.append(rv, rh, num);
      } else {
        const check = document.createElement('span');
        check.textContent = '★';
        check.style.fontSize = '1.4rem';
        const lbl = document.createElement('span');
        lbl.textContent = 'OPEN';
        btn.append(check, lbl);
      }
      btn.addEventListener('click', (e) => {
        const res = openGift(giftState, gift.id);
        giftState = res.state;
        showGiftDetails(gift);
        renderGifts();
        updateProgressBadges();
        if (res.newlyOpened) {
          audio.playSfx('gift');
          addCheer(25);
          fx.spawnBurst(e.clientX || window.innerWidth / 2, e.clientY || 300, 22);
          if (getGiftProgress(giftState).complete) {
            showToast('ALL 9 GIFTS UNWRAPPED! +100 BONUS CHEER!');
            addCheer(100);
          }
        }
      });
      giftGrid.append(btn);
    }
  }
  document.getElementById('gift-reset-btn')?.addEventListener('click', () => {
    giftState = resetGifts();
    renderGifts();
    updateProgressBadges();
    if (giftReveal) {
      giftReveal.replaceChildren();
      const h3 = document.createElement('h3');
      h3.textContent = 'ALL GIFTS RE-WRAPPED!';
      const p = document.createElement('p');
      p.className = 'no-margin';
      p.textContent = 'Ready for another unwrap round!';
      giftReveal.append(h3, p);
    }
  });

  // ==================== SNOWBALL ARCADE ====================
  const arcadeGrid = document.getElementById('arcade-grid');
  const arcadeScoreEl = document.getElementById('arcade-score');
  const arcadeTimeEl = document.getElementById('arcade-time');
  const arcadeComboEl = document.getElementById('arcade-combo');
  const arcadeHighEl = document.getElementById('arcade-high');
  const arcadeStatusEl = document.getElementById('arcade-status');
  const arcadeStartBtn = document.getElementById('arcade-start-btn');

  let arcadeState = createArcadeState(readJson(STORAGE_KEYS.highScore, 0));
  let arcadeTickTimer = null;
  let arcadeSpawnTimer = null;

  function renderArcade() {
    if (arcadeScoreEl) arcadeScoreEl.textContent = String(arcadeState.score);
    if (arcadeTimeEl) arcadeTimeEl.textContent = `${Math.ceil(arcadeState.timeLeftMs / 1000)}s`;
    if (arcadeComboEl) arcadeComboEl.textContent = `x${Math.max(1, arcadeState.combo)}`;
    if (arcadeHighEl) arcadeHighEl.textContent = String(arcadeState.highScore);
    if (arcadeStartBtn) {
      arcadeStartBtn.disabled = arcadeState.active;
      arcadeStartBtn.textContent = arcadeState.active ? 'GAME RUNNING...' : '▶ START 30S GAME';
    }
    if (!arcadeGrid) return;
    if (arcadeGrid.children.length === 0) {
      for (let i = 0; i < 9; i += 1) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'arcade-slot';
        btn.dataset.slot = String(i);
        const cap = document.createElement('span');
        cap.className = 'key-cap';
        cap.textContent = String(i + 1);
        const sprite = document.createElement('span');
        sprite.className = 'slot-sprite';
        sprite.setAttribute('aria-hidden', 'true');
        btn.append(cap, sprite);
        btn.addEventListener('click', (e) => handleArcadeHit(i, e.clientX, e.clientY));
        arcadeGrid.append(btn);
      }
    }
    Array.from(arcadeGrid.children).forEach((btn, i) => {
      const kind = arcadeState.slots[i];
      btn.dataset.kind = kind || '';
      const sprite = btn.querySelector('.slot-sprite');
      if (sprite) {
        sprite.replaceChildren();
        if (kind) sprite.append(createSprite(kind, 42));
      }
      btn.setAttribute('aria-label', kind ? `Slot ${i + 1}: ${kind}` : `Slot ${i + 1}: empty`);
    });
  }

  function handleArcadeHit(slot, cx, cy) {
    if (!arcadeState.active) return;
    const res = hitSlot(arcadeState, slot);
    arcadeState = res.state;
    writeJson(STORAGE_KEYS.highScore, arcadeState.highScore);
    updateProgressBadges();
    if (res.kind === 'coal') {
      audio.playSfx('coal');
      if (arcadeStatusEl) arcadeStatusEl.textContent = 'OUCH! Coal -5 (combo reset)';
    } else if (res.kind) {
      audio.playSfx('hit');
      addCheer(Math.max(1, Math.floor(res.delta / 3)));
      if (arcadeStatusEl) arcadeStatusEl.textContent = `+${res.delta} pts! (${res.kind})`;
      if (cx && cy) fx.spawnBurst(cx, cy, 12);
    }
    renderArcade();
  }

  function stopArcadeTimers() {
    window.clearInterval(arcadeTickTimer);
    window.clearInterval(arcadeSpawnTimer);
    arcadeTickTimer = null;
    arcadeSpawnTimer = null;
  }

  arcadeStartBtn?.addEventListener('click', () => {
    stopArcadeTimers();
    arcadeState = startArcade(arcadeState, Date.now(), APP_CONFIG.arcadeDurationMs);
    if (arcadeStatusEl) arcadeStatusEl.textContent = 'GO! Tap targets or press keys 1–9!';
    renderArcade();

    arcadeSpawnTimer = window.setInterval(() => {
      if (!arcadeState.active) return;
      const slot = Math.floor(Math.random() * 9);
      const roll = Math.random();
      const kind = roll < 0.16 ? 'coal' : roll < 0.34 ? 'star' : roll < 0.64 ? 'elf' : 'snowman';
      arcadeState = spawnTarget(arcadeState, slot, kind);
      renderArcade();
      window.setTimeout(() => {
        if (arcadeState.active && arcadeState.slots[slot] === kind) {
          const slots = arcadeState.slots.slice();
          slots[slot] = null;
          arcadeState = { ...arcadeState, slots };
          renderArcade();
        }
      }, 1350);
    }, 680);

    arcadeTickTimer = window.setInterval(() => {
      arcadeState = tickArcade(arcadeState, Date.now());
      renderArcade();
      if (!arcadeState.active) {
        stopArcadeTimers();
        writeJson(STORAGE_KEYS.highScore, arcadeState.highScore);
        updateProgressBadges();
        audio.playSfx('gift');
        if (arcadeStatusEl) arcadeStatusEl.textContent = `TIME UP! Score ${arcadeState.score} · Hi-Score ${arcadeState.highScore}`;
        showToast(`Snowball Arcade over! Score: ${arcadeState.score}`);
      }
    }, 200);
  });

  window.addEventListener('keydown', (e) => {
    if (!arcadeState.active || activeRoute !== 'game') return;
    if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key >= '1' && e.key <= '9') {
      const idx = Number(e.key) - 1;
      const btn = arcadeGrid?.children[idx];
      const rect = btn?.getBoundingClientRect();
      handleArcadeHit(idx, rect ? rect.left + rect.width / 2 : 0, rect ? rect.top + rect.height / 2 : 0);
    }
  });

  // ==================== E-CARD MAKER ====================
  const cardToInput = document.getElementById('card-to');
  const cardFromInput = document.getElementById('card-from');
  const cardWishInput = document.getElementById('card-wish');
  const cardThemeSelect = document.getElementById('card-theme');
  const cardPreview = document.getElementById('ecard-preview');
  const previewTo = document.getElementById('preview-to');
  const previewFrom = document.getElementById('preview-from');
  const previewWish = document.getElementById('preview-wish');

  function getCardValues() {
    const res = validateCardInput({
      to: cardToInput?.value || 'Friend',
      from: cardFromInput?.value || 'pheonix14',
      wish: cardWishInput?.value || 'Merry Christmas!',
      theme: cardThemeSelect?.value || 'midnight',
    });
    return res.ok ? res.value : {
      to: (cardToInput?.value || 'Friend').slice(0, 28),
      from: (cardFromInput?.value || 'pheonix14').slice(0, 28),
      wish: (cardWishInput?.value || 'Merry Christmas!').slice(0, 200),
      theme: cardThemeSelect?.value || 'midnight',
    };
  }

  function renderCardPreview() {
    const card = getCardValues();
    if (cardPreview) cardPreview.dataset.theme = card.theme;
    if (previewTo) previewTo.textContent = `TO: ${card.to}`;
    if (previewFrom) previewFrom.textContent = `FROM: ${card.from}`;
    if (previewWish) previewWish.textContent = card.wish;
  }

  const sharedCard = decodeCardHash(window.location.hash);
  if (sharedCard) {
    if (cardToInput) cardToInput.value = sharedCard.to;
    if (cardFromInput) cardFromInput.value = sharedCard.from;
    if (cardWishInput) cardWishInput.value = sharedCard.wish;
    if (cardThemeSelect) cardThemeSelect.value = sharedCard.theme;
    showToast(`Loaded shared e-card from ${sharedCard.from}!`);
  }
  renderCardPreview();
  [cardToInput, cardFromInput, cardWishInput, cardThemeSelect].forEach((el) => {
    el?.addEventListener('input', renderCardPreview);
    el?.addEventListener('change', renderCardPreview);
  });

  document.getElementById('card-copy-btn')?.addEventListener('click', async () => {
    const checked = validateCardInput(getCardValues());
    if (!checked.ok) {
      showToast('Please fill To, From, and Wish before sharing!');
      return;
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}${encodeCardHash(checked.value)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable E-Card link copied!');
      audio.playSfx('chime');
    } catch {
      window.location.hash = encodeCardHash(checked.value);
      showToast('Link updated in address bar — copy it!');
    }
  });

  document.getElementById('card-download-btn')?.addEventListener('click', () => {
    const card = getCardValues();
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const themes = {
      midnight: { bg: '#0b1433', border: '#ffd94a', fg: '#fff6d6', accent: '#6be8ff' },
      win95: { bg: '#c4c8d0', border: '#ffffff', fg: '#0b2b8a', accent: '#111521' },
      arcade: { bg: '#16062e', border: '#ff44a6', fg: '#5ef2ff', accent: '#ffd94a' },
      candy: { bg: '#8a1026', border: '#ffffff', fg: '#fff8e7', accent: '#ffd94a' },
    };
    const t = themes[card.theme] || themes.midnight;
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, 640, 400);
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 600, 360);
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, 572, 332);
    ctx.textAlign = 'center';
    ctx.fillStyle = t.accent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('★ MERRY CHRISTMAS 26 ★', 320, 86);
    ctx.fillStyle = t.fg;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`TO: ${card.to}`, 320, 134);
    ctx.font = '22px monospace';
    const words = card.wish.split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (test.length > 36) { lines.push(line); line = word; } else { line = test; }
    }
    if (line) lines.push(line);
    lines.slice(0, 4).forEach((ln, idx) => ctx.fillText(ln, 320, 192 + idx * 32));
    ctx.fillStyle = t.accent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`FROM: ${card.from}`, 320, 322);
    ctx.font = '14px monospace';
    ctx.fillText('Merry Christmas 26 · Developed by pheonix14', 320, 352);
    const a = document.createElement('a');
    a.download = 'merry-christmas-26-card.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    audio.playSfx('gift');
    showToast('Downloaded merry-christmas-26-card.png!');
  });

  // ==================== SHARED GUESTBOOK (HOME + FULL PAGE) ====================
  const guestListEl = document.getElementById('guestbook-list');
  const homeGuestListEl = document.getElementById('home-guestbook-list');
  const guestCountEl = document.getElementById('guestbook-count');
  const homeGuestCountEl = document.getElementById('home-gb-count');
  const guestStatusEl = document.getElementById('guestbook-status');
  const guestSyncEl = document.getElementById('guestbook-sync-label');
  const dialog = document.getElementById('guestbook-dialog');
  const gbForm = document.getElementById('guestbook-form');
  const gbName = document.getElementById('gb-name');
  const gbMessage = document.getElementById('gb-message');
  const gbNameErr = document.getElementById('gb-name-error');
  const gbMsgErr = document.getElementById('gb-message-error');
  const gbErrorSummary = document.getElementById('gb-error-summary');
  const gbCharCount = document.getElementById('gb-char-count');
  const gbStampOptions = document.getElementById('gb-stamp-options');

  let remoteEntries = [];
  let localEntries = (Array.isArray(readJson(STORAGE_KEYS.localGuestbook, []))
    ? readJson(STORAGE_KEYS.localGuestbook, [])
    : []
  )
    .map((e) => normalizeGuestbookEntry(e))
    .filter(Boolean);
  let lastOpener = null;

  if (gbStampOptions) {
    STAMPS.forEach((stamp, idx) => {
      const label = document.createElement('label');
      label.className = 'stamp-option';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'stamp';
      radio.value = stamp.id;
      if (idx === 0) radio.checked = true;
      const text = document.createElement('span');
      text.textContent = stamp.label;
      label.append(radio, createSprite(stamp.id, 18), text);
      gbStampOptions.append(label);
    });
  }

  function formatDateShort(iso) {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return 'Dec 25';
    return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function createGuestEntryNode(entry) {
    const card = document.createElement('article');
    card.className = 'guest-entry';
    const head = document.createElement('div');
    head.className = 'guest-entry-head';
    const author = document.createElement('span');
    author.className = 'guest-author';
    author.append(createSprite(entry.stamp, 18), document.createTextNode(entry.name));
    const badge = document.createElement('span');
    badge.className = `guest-badge source-${entry.source}`;
    badge.textContent = entry.source === 'local' ? 'LOCAL' : entry.source === 'starter' ? 'HOST' : 'PUBLIC';
    head.append(author, badge);

    const msg = document.createElement('p');
    msg.className = 'guest-msg';
    msg.textContent = entry.message;

    const foot = document.createElement('div');
    foot.className = 'guest-foot';
    const date = document.createElement('span');
    date.textContent = formatDateShort(entry.createdAt);
    foot.append(date);

    if (entry.url && entry.source !== 'local') {
      const link = document.createElement('a');
      link.href = entry.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = entry.source === 'starter' ? 'Visit GitHub ↗' : 'View Issue ↗';
      foot.append(link);
    }

    card.append(head, msg, foot);
    return card;
  }

  function renderGuestbookList(container, entries) {
    if (!container) return;
    container.replaceChildren();
    if (entries.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'guestbook-note';
      empty.textContent = 'No messages yet — be the first to sign Merry Christmas 26!';
      container.append(empty);
      return;
    }
    entries.forEach((entry) => container.append(createGuestEntryNode(entry)));
  }

  function renderGuestbook() {
    const merged = [...localEntries, ...remoteEntries];
    if (guestCountEl) guestCountEl.textContent = String(merged.length);
    if (homeGuestCountEl) homeGuestCountEl.textContent = String(merged.length);
    renderGuestbookList(guestListEl, merged);
    renderGuestbookList(homeGuestListEl, merged);
    updateProgressBadges();
  }

  async function loadGuestbook({ checkLiveApi = false } = {}) {
    let loadedSupabase = false;
    try {
      const sbRows = await fetchSupabaseMessages(APP_CONFIG);
      remoteEntries = sbRows;
      loadedSupabase = true;
      if (guestSyncEl) guestSyncEl.textContent = `Live (${sbRows.length})`;
    } catch {
      // Table not created yet or offline; fall back to guestbook.json.
    }

    if (!loadedSupabase) {
      try {
        const res = await fetch(APP_CONFIG.guestbookJsonPath, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        remoteEntries = (Array.isArray(data) ? data : [])
          .map((e) => normalizeGuestbookEntry(e))
          .filter(Boolean);
        if (guestSyncEl) guestSyncEl.textContent = `${remoteEntries.length} messages`;
      } catch {
        if (guestSyncEl) guestSyncEl.textContent = 'Offline';
      }
    }

    if (!loadedSupabase && checkLiveApi) {
      try {
        const apiUrl = `https://api.github.com/repos/${APP_CONFIG.repoOwner}/${APP_CONFIG.repoName}/issues?state=open&labels=${encodeURIComponent(APP_CONFIG.guestbookLabel)}&per_page=30`;
        const res = await fetch(apiUrl, { headers: { Accept: 'application/vnd.github+json' } });
        if (res.ok) {
          const issues = await res.json();
          const live = (Array.isArray(issues) ? issues : [])
            .filter((i) => i && !i.pull_request && i.state === 'open')
            .map((i) => {
              const parsed = parseGuestbookIssueBody(i.body || '', i.user?.login || 'Visitor');
              return normalizeGuestbookEntry({
                id: `gh-${i.number}`,
                name: parsed.name,
                stamp: parsed.stamp,
                message: parsed.message,
                createdAt: i.created_at,
                source: 'github',
                url: i.html_url,
              });
            })
            .filter(Boolean);
          const existingIds = new Set(live.map((e) => e.id));
          const starters = remoteEntries.filter((e) => e.source === 'starter' && !existingIds.has(e.id));
          remoteEntries = [...live, ...starters];
          if (guestSyncEl) guestSyncEl.textContent = `Synced (${live.length} public)`;
        }
      } catch {
        // Keep guestbook.json silently if rate-limited or offline.
      }
    }

    renderGuestbook();
  }

  function clearFormErrors() {
    [gbErrorSummary, gbNameErr, gbMsgErr].forEach((el) => {
      if (!el) return;
      el.hidden = true;
      el.textContent = '';
    });
  }

  function openGuestbookModal(opener) {
    closeDrawer({ returnFocus: false });
    lastOpener = opener || null;
    clearFormErrors();
    if (dialog && typeof dialog.showModal === 'function') {
      dialog.showModal();
      gbName?.focus();
    }
  }

  function closeGuestbookModal() {
    if (dialog?.open) dialog.close();
    if (lastOpener && typeof lastOpener.focus === 'function') lastOpener.focus();
  }

  document.querySelectorAll('.js-open-guestbook').forEach((btn) => {
    btn.addEventListener('click', () => openGuestbookModal(btn));
  });
  document.getElementById('gb-close-btn')?.addEventListener('click', closeGuestbookModal);
  document.getElementById('gb-cancel-btn')?.addEventListener('click', closeGuestbookModal);
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) closeGuestbookModal(); });
  dialog?.addEventListener('close', () => {
    if (lastOpener && typeof lastOpener.focus === 'function') lastOpener.focus();
  });

  gbMessage?.addEventListener('input', () => {
    if (gbCharCount) gbCharCount.textContent = `${gbMessage.value.length} / 280`;
  });

  gbForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors();
    const formData = new FormData(gbForm);
    const checked = validateGuestbookInput({
      name: formData.get('name'),
      stamp: formData.get('stamp'),
      message: formData.get('message'),
    });

    if (!checked.ok) {
      if (gbErrorSummary) {
        gbErrorSummary.textContent = Object.values(checked.errors).join(' ');
        gbErrorSummary.hidden = false;
        gbErrorSummary.focus();
      }
      if (checked.errors.name && gbNameErr) { gbNameErr.textContent = checked.errors.name; gbNameErr.hidden = false; }
      if (checked.errors.message && gbMsgErr) { gbMsgErr.textContent = checked.errors.message; gbMsgErr.hidden = false; }
      return;
    }

    const submitBtn = gbForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'POSTING...';
    }

    let postedLive = false;
    try {
      const saved = await postSupabaseMessage(checked.value, APP_CONFIG);
      remoteEntries = [saved, ...remoteEntries.filter((item) => item.id !== saved.id)];
      postedLive = true;
      if (guestSyncEl) guestSyncEl.textContent = `Live (${remoteEntries.length})`;
    } catch {
      const fallbackEntry = normalizeGuestbookEntry({
        id: `local-${Date.now()}`,
        name: checked.value.name,
        stamp: checked.value.stamp,
        message: checked.value.message,
        createdAt: new Date().toISOString(),
        source: 'local',
        url: '',
      });
      if (fallbackEntry) {
        localEntries = [fallbackEntry, ...localEntries].slice(0, 10);
        writeJson(STORAGE_KEYS.localGuestbook, localEntries);
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'POST MESSAGE';
      }
    }

    renderGuestbook();
    if (guestStatusEl) {
      guestStatusEl.textContent = postedLive
        ? 'Message posted publicly for everyone.'
        : 'Saved locally. Live table is not ready yet.';
    }
    gbForm.reset();
    if (gbCharCount) gbCharCount.textContent = '0 / 280';
    closeGuestbookModal();

    addCheer(50);
    audio.playSfx('gift');
    fx.spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 26);
    showToast(postedLive ? 'Message posted for everyone!' : 'Saved locally (waiting on xmas_config)');
  });

  document.getElementById('guestbook-refresh-btn')?.addEventListener('click', () => {
    loadGuestbook({ checkLiveApi: true });
    showToast('Messages refreshed!');
  });
  document.getElementById('home-guestbook-refresh-btn')?.addEventListener('click', () => {
    loadGuestbook({ checkLiveApi: true });
    showToast('Messages refreshed!');
  });

  // Auto-check for new messages on tab focus and every 15s while visible
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loadGuestbook({ checkLiveApi: false });
  });
  window.setInterval(() => {
    if (!document.hidden) loadGuestbook({ checkLiveApi: false });
  }, 15000);

  // Initial render sequence
  renderPalette();
  renderTree();
  renderGifts();
  renderArcade();
  updateProgressBadges();
  applyRoute(window.location.hash, { scrollTop: false });
  loadGuestbook({ checkLiveApi: false });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main, { once: true });
} else {
  main();
}
