import { calculateScore } from '../shared/scoring';
import { staticDailyChallenge, staticMode } from './staticDaily';

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export async function fetchDailyChallenge(signal) {
  if (staticMode) return staticDailyChallenge(todayKey());
  const response = await fetch('/api/daily', { cache: 'no-store', signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The daily challenge is unavailable.');
  return data;
}

export function readDailyBest(day) {
  try {
    const value = JSON.parse(localStorage.getItem(`wiki-chronicle:verified-daily:${day}`) || 'null');
    return value && Number.isInteger(value.score) ? value : null;
  } catch {
    return null;
  }
}

export function saveDailyBest(day, clicks, elapsedMs) {
  const previous = readDailyBest(day);
  const result = { clicks, elapsedMs, score: calculateScore(clicks, elapsedMs) };
  const best = !previous || result.score > previous.score ? result : previous;
  try {
    localStorage.setItem(`wiki-chronicle:verified-daily:${day}`, JSON.stringify(best));
  } catch {
    // The challenge still works when browser storage is unavailable.
  }
  return best;
}

export function formatChallengeDate(day) {
  return new Intl.DateTimeFormat('en', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}
