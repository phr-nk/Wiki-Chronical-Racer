import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DAILY_WIKIS } from '../server/dailyWiki.js';
import { dailyRoutes } from '../shared/dailyRoutes.js';
import { extraDailyRoutes } from '../shared/extraDailyRoutes.js';
import { hasDisallowedLanguage } from '../server/playerNameModeration.js';

for (const wiki of DAILY_WIKIS) {
  const routes = wiki.id === 'awoiaf' ? dailyRoutes : extraDailyRoutes[wiki.id];
  assert.ok(routes.length >= 5);
  assert.ok(routes.every((route) => route.path.length >= 2 && route.path.length <= 9));
}
assert.equal(hasDisallowedLanguage('Winter Scholar'), false);
assert.equal(hasDisallowedLanguage('shit'), true);

// Check one live daily selection per wiki using an isolated data directory.
const directory = await mkdtemp(path.join(os.tmpdir(), 'wiki-chronicle-check-'));
process.env.LEADERBOARD_DATA_DIR = directory;
try {
  const { DAILY_VERSION, getDailyChallenge } = await import('../server/daily.js');
  const checked = new Set();
  for (let day = 1; day <= 365 && checked.size < DAILY_WIKIS.length; day += 1) {
    const date = new Date(Date.UTC(2026, 0, day)).toISOString().slice(0, 10);
    const hash = createHash('sha256').update(`${DAILY_VERSION}:${date}`).digest();
    const wiki = DAILY_WIKIS[hash.readUInt32BE(0) % DAILY_WIKIS.length];
    if (checked.has(wiki.id)) continue;
    const challenge = await getDailyChallenge(date);
    assert.equal(challenge.wikiName, wiki.wikiName);
    assert.equal(challenge.url, wiki.url);
    assert.equal('path' in challenge, false);
    assert.equal('maxClicks' in challenge, false);
    checked.add(wiki.id);
    console.log(`Checked selection for ${wiki.wikiName}`);
  }
  assert.equal(checked.size, DAILY_WIKIS.length);
} finally {
  await rm(directory, { recursive: true, force: true });
}
