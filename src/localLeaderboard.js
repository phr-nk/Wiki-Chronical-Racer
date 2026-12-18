import { calculateScore } from '../shared/scoring';
import { DAILY_VERSION } from '../shared/dailyWikis';
import { hasDisallowedLanguage } from '../server/playerNameModeration';

let memory = {};
const today = () => new Date().toISOString().slice(0, 10);
const key = () => `wiki-chronicle:local-board:${DAILY_VERSION}:${today()}`;

function read() {
  try {
    return JSON.parse(localStorage.getItem(key()) || 'null') || memory[key()] || [];
  } catch {
    return memory[key()] || [];
  }
}

function write(entries) {
  memory[key()] = entries;
  try { localStorage.setItem(key(), JSON.stringify(entries)); } catch { /* Session-only fallback. */ }
}

function validateName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed || trimmed.length > 24) throw new Error('Enter a name up to 24 characters.');
  if (hasDisallowedLanguage(trimmed)) throw new Error('Please choose a different player name.');
  return trimmed;
}

function ranked(entries) {
  let rank = 0;
  return entries.sort((a, b) => b.score - a.score || a.elapsedMs - b.elapsedMs)
    .slice(0, 10).map((entry, index, sorted) => {
      if (!index || entry.score !== sorted[index - 1].score || entry.elapsedMs !== sorted[index - 1].elapsedMs) rank = index + 1;
      const { playerId, ...publicEntry } = entry;
      return { ...publicEntry, rank };
    });
}

export function localBoard() {
  return { day: today(), entries: ranked(read()) };
}

export function localUpdateName(playerId, name) {
  const clean = validateName(name);
  const entries = read();
  const entry = entries.find((item) => item.playerId === playerId);
  if (entry) entry.name = clean;
  write(entries);
  return { ...localBoard(), updated: Boolean(entry) };
}

export function localSubmit({ playerId, name, day, clicks, elapsedMs, wikiName }) {
  if (day !== today()) throw new Error('This daily challenge has ended.');
  const entry = { playerId, name: validateName(name), clicks, elapsedMs, wikiName, score: calculateScore(clicks, elapsedMs) };
  const entries = read();
  const previous = entries.find((item) => item.playerId === playerId);
  if (!previous) entries.push(entry);
  else if (entry.score > previous.score || (entry.score === previous.score && elapsedMs < previous.elapsedMs)) Object.assign(previous, entry);
  else previous.name = entry.name;
  write(entries);
  return localBoard();
}
