import { APP_CONFIG, STAMP_IDS, CARD_THEMES } from './config.js';

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(value, maxLength = 280, { allowNewlines = false } = {}) {
  const str = typeof value === 'string' ? value : String(value ?? '');
  let cleaned = str.replace(CONTROL_CHARS_RE, '');
  if (!allowNewlines) {
    cleaned = cleaned.replace(/[\r\n\t]+/g, ' ');
  } else {
    cleaned = cleaned.replace(/\r\n?/g, '\n').replace(/\t/g, ' ');
  }
  return cleaned.trim().slice(0, maxLength);
}

export function sanitizeGitHubUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '';
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function normalizeStamp(stamp) {
  const candidate = sanitizeText(stamp, 20).toLowerCase();
  return STAMP_IDS.includes(candidate) ? candidate : 'santa';
}

export function normalizeCardTheme(theme) {
  const candidate = sanitizeText(theme, 20).toLowerCase();
  return CARD_THEMES.includes(candidate) ? candidate : 'midnight';
}

export function validateGuestbookInput(input = {}) {
  const name = sanitizeText(input.name, 500);
  const message = sanitizeText(input.message, 500, { allowNewlines: true });
  const stamp = normalizeStamp(input.stamp);
  const errors = {};

  if (name.length < 2) {
    errors.name = 'Display name must be at least 2 characters.';
  } else if (name.length > 32) {
    errors.name = 'Display name must be 32 characters or fewer.';
  }

  if (message.length < 3) {
    errors.message = 'Holiday message must be at least 3 characters.';
  } else if (message.length > 280) {
    errors.message = 'Holiday message must be 280 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, value: { name, stamp, message } };
}

export function validateCardInput(input = {}) {
  const to = sanitizeText(input.to, 200);
  const from = sanitizeText(input.from, 200);
  const wish = sanitizeText(input.wish, 400, { allowNewlines: true });
  const theme = normalizeCardTheme(input.theme);
  const errors = {};

  if (to.length < 1) {
    errors.to = 'Please enter who the card is for.';
  } else if (to.length > 28) {
    errors.to = '"To" must be 28 characters or fewer.';
  }

  if (from.length < 1) {
    errors.from = 'Please enter your name.';
  } else if (from.length > 28) {
    errors.from = '"From" must be 28 characters or fewer.';
  }

  if (wish.length < 3) {
    errors.wish = 'Wish must be at least 3 characters.';
  } else if (wish.length > 200) {
    errors.wish = 'Wish must be 200 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, value: { to, from, wish, theme } };
}

export function parseGuestbookIssueBody(rawBody, fallbackAuthor = 'Visitor') {
  const body = typeof rawBody === 'string' ? rawBody.replace(/\r\n?/g, '\n') : '';
  const hasTemplate = /^###\s+(Display Name|Holiday Message)/im.test(body);

  if (hasTemplate) {
    const sections = body.split(/^###\s+/m).slice(1);
    const map = {};
    for (const section of sections) {
      const newlineIdx = section.indexOf('\n');
      if (newlineIdx === -1) continue;
      const key = section.slice(0, newlineIdx).trim().toLowerCase();
      const val = section.slice(newlineIdx + 1).trim();
      map[key] = val;
    }
    const name = sanitizeText(map['display name'] || fallbackAuthor, 32) || 'Visitor';
    const stamp = normalizeStamp(map['stamp']);
    const message = sanitizeText(map['holiday message'] || '', 280, { allowNewlines: true });
    return { name, stamp, message };
  }

  return {
    name: sanitizeText(fallbackAuthor || 'Visitor', 32) || 'Visitor',
    stamp: 'santa',
    message: sanitizeText(body, 280, { allowNewlines: true }),
  };
}

const ALLOWED_SOURCES = new Set(['github', 'starter', 'local']);

export function normalizeGuestbookEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = sanitizeText(raw.id, 64);
  const name = sanitizeText(raw.name, 32);
  const message = sanitizeText(raw.message, 280, { allowNewlines: true });
  if (!id || name.length < 1 || message.length < 1) return null;

  const stamp = normalizeStamp(raw.stamp);
  const rawDate = typeof raw.createdAt === 'string' ? Date.parse(raw.createdAt) : Number.NaN;
  const createdAt = Number.isFinite(rawDate) ? new Date(rawDate).toISOString() : new Date(0).toISOString();
  const source = ALLOWED_SOURCES.has(raw.source) ? raw.source : 'github';
  const url = sanitizeGitHubUrl(raw.url);

  return { id, name, stamp, message, createdAt, source, url };
}

export function buildGuestbookIssueUrl(entry, config = APP_CONFIG) {
  const safeName = sanitizeText(entry.name, 32) || 'Visitor';
  const safeStamp = normalizeStamp(entry.stamp);
  const safeMessage = sanitizeText(entry.message, 280, { allowNewlines: true });

  const owner = encodeURIComponent(config.repoOwner);
  const repo = encodeURIComponent(config.repoName);
  const url = new URL(`https://github.com/${owner}/${repo}/issues/new`);
  const title = `Guestbook: ${safeName}`;
  const body = [
    '### Display Name',
    safeName,
    '',
    '### Stamp',
    safeStamp,
    '',
    '### Holiday Message',
    safeMessage,
  ].join('\n');

  url.searchParams.set('labels', config.guestbookLabel || 'guestbook');
  url.searchParams.set('title', title);
  url.searchParams.set('body', body);
  return url.toString();
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(binary, 'binary').toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = typeof atob === 'function'
    ? atob(padded)
    : Buffer.from(padded, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeCardHash(card) {
  const checked = validateCardInput(card);
  if (!checked.ok) return '#';
  const payload = JSON.stringify(checked.value);
  const bytes = new TextEncoder().encode(payload);
  return `#card=${bytesToBase64Url(bytes)}`;
}

export function decodeCardHash(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#card=')) return null;
  const encoded = hash.slice('#card='.length);
  if (!encoded || encoded.length > 2048 || !/^[A-Za-z0-9\-_]+$/.test(encoded)) {
    return null;
  }
  try {
    const bytes = base64UrlToBytes(encoded);
    const json = new TextDecoder().decode(bytes);
    const raw = JSON.parse(json);
    if (!raw || typeof raw !== 'object') return null;
    const checked = validateCardInput({
      to: raw.to,
      from: raw.from,
      wish: raw.wish,
      theme: raw.theme,
    });
    return checked.ok ? checked.value : null;
  } catch {
    return null;
  }
}
