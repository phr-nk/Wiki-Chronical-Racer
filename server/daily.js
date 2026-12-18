import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { dailyRoutes } from '../shared/dailyRoutes.js';
import { extraDailyRoutes } from '../shared/extraDailyRoutes.js';
import { cleanTitle } from '../shared/wikiLinks.js';
import { DAILY_WIKIS, fetchDailyPage } from './dailyWiki.js';
import { DAILY_VERSION } from '../shared/dailyWikis.js';

export { DAILY_VERSION };
export const MAX_DAILY_CLICKS = 8;
const root = fileURLToPath(new URL('../', import.meta.url));
const dataDir = process.env.LEADERBOARD_DATA_DIR || path.join(root, 'data');
const selectionFile = path.join(dataDir, 'daily-selection.json');
const pending = new Map();
const cached = new Map();
const key = (title) => cleanTitle(title).toLowerCase();

async function verifyRoute(route, wiki) {
  if (!route.path || route.path.length < 2 || route.path.length - 1 > MAX_DAILY_CLICKS) return false;
  try {
    let page = await fetchDailyPage(route.path[0], wiki);
    if (key(page.title) !== key(route.start)) return false;
    for (const next of route.path.slice(1)) {
      if (!page.links.some((link) => key(link) === key(next))) return false;
      page = await fetchDailyPage(next, wiki);
    }
    return key(page.title) === key(route.goal);
  } catch (error) {
    if (error.code === 'ARTICLE_UNAVAILABLE') return false;
    throw error;
  }
}

async function readSelection() {
  try {
    return JSON.parse(await readFile(selectionFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function publicChallenge(day, route, wiki) {
  return {
    id: day, version: DAILY_VERSION, start: route.start, goal: route.goal,
    url: wiki.url, wikiName: wiki.wikiName,
  };
}

async function selectDaily(day) {
  const saved = await readSelection();
  if (saved?.day === day && saved.version === DAILY_VERSION) {
    const wiki = DAILY_WIKIS.find((item) => item.id === saved.wikiId);
    if (wiki) return publicChallenge(day, saved.route, wiki);
  }

  // A date-derived draw keeps the choice consistent for everyone throughout the UTC day.
  const hash = createHash('sha256').update(`${DAILY_VERSION}:${day}`).digest();
  const wiki = DAILY_WIKIS[hash.readUInt32BE(0) % DAILY_WIKIS.length];
  const routes = wiki.id === 'awoiaf' ? dailyRoutes : extraDailyRoutes[wiki.id];
  const first = hash.readUInt32BE(4) % routes.length;
  for (let offset = 0; offset < Math.min(4, routes.length); offset += 1) {
    const route = routes[(first + offset) % routes.length];
    // A Wiki of Ice and Fire routes were checked against its public article links.
    // Its API may deny server requests, so use the curated routes for this wiki.
    if (wiki.id !== 'awoiaf' && !await verifyRoute(route, wiki)) continue;
    await mkdir(dataDir, { recursive: true });
    const temporary = `${selectionFile}.tmp`;
    await writeFile(temporary, JSON.stringify({ day, version: DAILY_VERSION, wikiId: wiki.id, route }, null, 2), 'utf8');
    await rename(temporary, selectionFile);
    return publicChallenge(day, route, wiki);
  }
  throw new Error('No daily route could be verified. Please try again later.');
}

export function getDailyChallenge(day = new Date().toISOString().slice(0, 10)) {
  if (cached.has(day)) return Promise.resolve(cached.get(day));
  if (!pending.has(day)) {
    const selection = selectDaily(day).then((challenge) => {
      cached.set(day, challenge);
      return challenge;
    }).finally(() => pending.delete(day));
    pending.set(day, selection);
  }
  return pending.get(day);
}
