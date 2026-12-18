import express from 'express';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateScore } from '../shared/scoring.js';
import { DAILY_VERSION, getDailyChallenge } from './daily.js';
import { hasDisallowedLanguage } from './playerNameModeration.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataDir = process.env.LEADERBOARD_DATA_DIR || path.join(root, 'data');
const scoresFile = path.join(dataDir, 'leaderboard.json');
const today = () => new Date().toISOString().slice(0, 10);
const boardKey = (day) => `${day}:${DAILY_VERSION}`;
let pendingWrite = Promise.resolve();

async function readScores() {
  try {
    return JSON.parse(await readFile(scoresFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

function ranked(entries = []) {
  const sorted = entries.filter((entry) => Number.isInteger(entry.elapsedMs))
    .map((entry) => ({ ...entry, score: calculateScore(entry.clicks, entry.elapsedMs) }))
    .sort((a, b) => b.score - a.score || a.elapsedMs - b.elapsedMs || a.submittedAt.localeCompare(b.submittedAt));
  let rank = 0;
  return sorted.slice(0, 10).map((entry, index) => {
    if (index === 0 || entry.score !== sorted[index - 1].score || entry.elapsedMs !== sorted[index - 1].elapsedMs) rank = index + 1;
    return { rank, name: entry.name, wikiName: entry.wikiName || '', clicks: entry.clicks, elapsedMs: entry.elapsedMs, score: entry.score };
  });
}

function updateScores(update) {
  const operation = pendingWrite.then(async () => {
    const scores = await readScores();
    const result = update(scores);
    await mkdir(dataDir, { recursive: true });
    const temporaryFile = `${scoresFile}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(scores, null, 2), 'utf8');
    await rename(temporaryFile, scoresFile);
    return result;
  });
  pendingWrite = operation.catch(() => {});
  return operation;
}

function saveScore(day, score) {
  return updateScores((scores) => {
    const entries = scores[day] || [];
    const existing = entries.find((entry) => entry.playerId === score.playerId);
    if (!existing) entries.push({ ...score, submittedAt: new Date().toISOString() });
    else {
      existing.name = score.name;
      if (!Number.isInteger(existing.elapsedMs) || score.score > calculateScore(existing.clicks, existing.elapsedMs) ||
        (score.score === calculateScore(existing.clicks, existing.elapsedMs) && score.elapsedMs < existing.elapsedMs)) {
        Object.assign(existing, score, { submittedAt: new Date().toISOString() });
      }
    }
    scores[day] = entries;
    return ranked(entries);
  });
}

function cleanName(value) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
}

export const leaderboardApp = express();
leaderboardApp.use(express.json({ limit: '8kb' }));

leaderboardApp.get('/api/daily', async (_request, response) => {
  try {
    response.set('Cache-Control', 'no-store').json(await getDailyChallenge());
  } catch {
    response.status(503).json({ error: 'Today’s route could not be verified. Please try again later.' });
  }
});

leaderboardApp.get('/api/leaderboard', async (_request, response) => {
  try {
    const day = today();
    const scores = await readScores();
    response.set('Cache-Control', 'no-store').json({ day, entries: ranked(scores[boardKey(day)]) });
  } catch {
    response.status(500).json({ error: 'Could not load the leaderboard.' });
  }
});

leaderboardApp.post('/api/leaderboard', async (request, response) => {
  const { day, playerId, clicks, elapsedMs, challengeVersion } = request.body || {};
  const name = cleanName(request.body?.name);
  if (day !== today()) return response.status(400).json({ error: 'This daily challenge has ended.' });
  if (challengeVersion !== DAILY_VERSION) return response.status(400).json({ error: 'Refresh the page to play the verified daily challenge.' });
  if (name.length < 1 || name.length > 24) return response.status(400).json({ error: 'Enter a name up to 24 characters.' });
  if (hasDisallowedLanguage(name)) return response.status(400).json({ error: 'Please choose a different player name.' });
  if (typeof playerId !== 'string' || !/^[a-zA-Z0-9-]{8,80}$/.test(playerId) ||
      !Number.isInteger(clicks) || clicks < 0 || clicks > 9999 ||
      !Number.isInteger(elapsedMs) || elapsedMs < 0 || elapsedMs > 86400000) {
    return response.status(400).json({ error: 'The score could not be submitted.' });
  }
  try {
    const challenge = await getDailyChallenge(day);
    const entries = await saveScore(boardKey(day), { playerId, name, wikiName: challenge.wikiName, clicks, elapsedMs, score: calculateScore(clicks, elapsedMs) });
    response.json({ day, entries });
  } catch {
    response.status(500).json({ error: 'Could not save your score.' });
  }
});

leaderboardApp.patch('/api/leaderboard', async (request, response) => {
  const { playerId } = request.body || {};
  const name = cleanName(request.body?.name);
  if (name.length < 1 || name.length > 24 || typeof playerId !== 'string' || !/^[a-zA-Z0-9-]{8,80}$/.test(playerId)) {
    return response.status(400).json({ error: 'Enter a valid player name.' });
  }
  if (hasDisallowedLanguage(name)) return response.status(400).json({ error: 'Please choose a different player name.' });
  try {
    const day = today();
    const result = await updateScores((scores) => {
      const entry = scores[boardKey(day)]?.find((item) => item.playerId === playerId);
      if (entry) entry.name = name;
      return { updated: Boolean(entry), entries: ranked(scores[boardKey(day)]) };
    });
    response.json({ day, ...result });
  } catch {
    response.status(500).json({ error: 'Could not update your name.' });
  }
});

leaderboardApp.use((error, _request, response, next) => {
  if (error.type === 'entity.parse.failed') return response.status(400).json({ error: 'Invalid score data.' });
  return next(error);
});
