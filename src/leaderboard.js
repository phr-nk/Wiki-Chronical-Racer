import { staticMode } from './staticDaily';
import { supabaseBoard, supabaseConfigured, supabaseSubmit, supabaseUpdateName } from './supabaseLeaderboard';

export const localLeaderboard = false;

const PLAYER_KEY = 'wiki-chronicle:player';
let memoryPlayer = null;

function player() {
  if (memoryPlayer) return memoryPlayer;
  try {
    const saved = JSON.parse(localStorage.getItem(PLAYER_KEY) || 'null');
    if (saved?.id) memoryPlayer = saved;
  } catch {
    // Use an in-memory player when browser storage is unavailable.
  }
  if (!memoryPlayer) {
    memoryPlayer = {
      id: globalThis.crypto?.randomUUID?.() || `player-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: '',
    };
  }
  return memoryPlayer;
}

export function savedPlayerName() {
  return player().name || '';
}

async function readResponse(response) {
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Leaderboard server unavailable. Start the app with npm run dev or npm start.');
  }
  if (!response.ok) throw new Error(data.error || 'The leaderboard is unavailable.');
  return data;
}

export async function getLeaderboard() {
  if (supabaseConfigured || staticMode) return supabaseBoard();
  return readResponse(await fetch('/api/leaderboard', { cache: 'no-store' }));
}

export async function updatePlayerName(name) {
  const identity = player();
  if (supabaseConfigured || staticMode) {
    const data = await supabaseUpdateName(identity.id, name);
    savePlayerName(name);
    return data;
  }
  const data = await readResponse(await fetch('/api/leaderboard', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId: identity.id, name }),
  }));
  savePlayerName(name);
  return data;
}

export function savePlayerName(name) {
  const identity = player();
  identity.name = name.trim();
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(identity));
  } catch {
    // The current session can still use this name.
  }
}

export async function submitDailyScore(day, clicks, elapsedMs, name, challengeVersion, wikiName) {
  const identity = player();
  if (supabaseConfigured || staticMode) {
    const data = await supabaseSubmit({ playerId: identity.id, day, clicks, elapsedMs, name, wikiName, version: challengeVersion });
    savePlayerName(name);
    return data;
  }
  const data = await readResponse(await fetch('/api/leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ day, clicks, elapsedMs, name, challengeVersion, playerId: identity.id }),
  }));
  savePlayerName(name);
  return data;
}

