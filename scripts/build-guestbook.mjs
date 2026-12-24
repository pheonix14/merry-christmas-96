import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_CONFIG } from '../src/config.js';
import {
  normalizeGuestbookEntry,
  parseGuestbookIssueBody,
} from '../src/validation.js';

export function transformIssuesToGuestbook(
  issues,
  starterEntries = [],
  maxEntries = APP_CONFIG.maxGuestbookEntries,
  labelName = APP_CONFIG.guestbookLabel
) {
  const community = [];
  const seenIds = new Set();

  for (const issue of Array.isArray(issues) ? issues : []) {
    if (!issue || typeof issue !== 'object') continue;
    if (issue.pull_request) continue;
    if (issue.state && issue.state !== 'open') continue;

    if (Array.isArray(issue.labels) && labelName) {
      const hasLabel = issue.labels.some(
        (label) => (typeof label === 'string' ? label : label?.name)?.toLowerCase() === labelName.toLowerCase()
      );
      if (!hasLabel) continue;
    }

    const number = Number(issue.number);
    if (!Number.isInteger(number) || number <= 0) continue;

    const fallbackAuthor = issue.user?.login || 'Visitor';
    const parsed = parseGuestbookIssueBody(issue.body || '', fallbackAuthor);
    if (!parsed.message) continue;

    const entry = normalizeGuestbookEntry({
      id: `gh-${number}`,
      name: parsed.name,
      stamp: parsed.stamp,
      message: parsed.message,
      createdAt: issue.created_at || new Date().toISOString(),
      source: 'github',
      url: issue.html_url || '',
    });

    if (entry && !seenIds.has(entry.id)) {
      seenIds.add(entry.id);
      community.push(entry);
    }
  }

  community.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const starters = [];
  for (const raw of Array.isArray(starterEntries) ? starterEntries : []) {
    const entry = normalizeGuestbookEntry(raw);
    if (entry && !seenIds.has(entry.id)) {
      seenIds.add(entry.id);
      starters.push(entry);
    }
  }

  const limit = Number.isFinite(maxEntries) && maxEntries > 0 ? Math.floor(maxEntries) : 50;
  return [...community, ...starters].slice(0, limit);
}

async function fetchRepoIssues(repoSlug, label, token) {
  const [owner, repo] = repoSlug.split('/');
  if (!owner || !repo) throw new Error('Invalid GITHUB_REPOSITORY format');
  const url = new URL(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`);
  url.searchParams.set('state', 'open');
  url.searchParams.set('labels', label);
  url.searchParams.set('per_page', '100');
  url.searchParams.set('sort', 'created');
  url.searchParams.set('direction', 'desc');

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'merry-christmas-96-guestbook-builder',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub Issues API returned ${res.status}`);
  }
  return res.json();
}

async function main() {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const starterPath = path.join(rootDir, 'data', 'guestbook.json');
  const outputPath = process.argv[2] ? path.resolve(process.argv[2]) : starterPath;

  let starterEntries = [];
  try {
    const raw = await fs.readFile(starterPath, 'utf8');
    const parsed = JSON.parse(raw);
    starterEntries = Array.isArray(parsed)
      ? parsed.filter((e) => e && e.source === 'starter')
      : [];
  } catch {
    starterEntries = [];
  }

  const repoSlug = process.env.GITHUB_REPOSITORY || `${APP_CONFIG.repoOwner}/${APP_CONFIG.repoName}`;
  const token = process.env.GITHUB_TOKEN || '';

  let issues = [];
  if (process.env.SKIP_GITHUB_FETCH === '1') {
    console.log('SKIP_GITHUB_FETCH=1 — keeping starter guestbook entries.');
  } else {
    try {
      issues = await fetchRepoIssues(repoSlug, APP_CONFIG.guestbookLabel, token);
      console.log(`Fetched ${Array.isArray(issues) ? issues.length : 0} guestbook issues from ${repoSlug}.`);
    } catch (err) {
      console.warn(`Guestbook fetch skipped (${err.message}); preserving starter entries.`);
    }
  }

  const finalEntries = transformIssuesToGuestbook(
    issues,
    starterEntries,
    APP_CONFIG.maxGuestbookEntries,
    APP_CONFIG.guestbookLabel
  );

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(finalEntries, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${finalEntries.length} validated entries to ${outputPath}.`);
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
