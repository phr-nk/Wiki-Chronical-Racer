import { createClient } from '@supabase/supabase-js';
import { calculateScore } from '../shared/scoring';
import { DAILY_VERSION } from '../shared/dailyWikis';
import { hasDisallowedLanguage } from '../server/playerNameModeration';

const url = import.meta.env.VITE_SUPABASE_URL || 'https://sttfjyoscdfbpyxxgqfc.supabase.co';
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabaseConfigured = Boolean(key);
let client;

function database() {
  if (!key) throw new Error('Set VITE_SUPABASE_PUBLISHABLE_KEY to connect the leaderboard.');
  if (!client) client = createClient(url, key);
  return client;
}

const today = () => new Date().toISOString().slice(0, 10);
const table = () => database().from('leaderboard_scores');

function check(error, operation) {
  if (!error) return;
  const code = error.code ? ` (${error.code})` : '';
  throw new Error(`Could not ${operation} the leaderboard${code}. ${error.message || 'Please try again.'}`);
}

function playerName(value) {
  const name = String(value || '').trim();
  if (!name || name.length > 24) throw new Error('Enter a name up to 24 characters.');
  if (hasDisallowedLanguage(name)) throw new Error('Please choose a different player name.');
  return name;
}

function scope(query, day) {
  return query.eq('day', day).eq('version', DAILY_VERSION);
}

export async function supabaseBoard() {
  const day = today();
  const { data, error } = await scope(table().select('name,wiki_name,clicks,elapsed_ms,score'), day)
    .order('score', { ascending: false }).order('elapsed_ms', { ascending: true }).limit(10);
  check(error, 'load');
  let rank = 0;
  const entries = (data || []).map((row, index, rows) => {
    if (!index || row.score !== rows[index - 1].score || row.elapsed_ms !== rows[index - 1].elapsed_ms) rank = index + 1;
    return { rank, name: row.name, wikiName: row.wiki_name, clicks: row.clicks, elapsedMs: row.elapsed_ms, score: row.score };
  });
  return { day, entries };
}

export async function supabaseUpdateName(playerId, value) {
  const name = playerName(value);
  const { data, error } = await scope(table().update({ name }).eq('player_id', playerId), today()).select('player_id');
  check(error, 'update');
  return { ...await supabaseBoard(), updated: Boolean(data?.length) };
}

export async function supabaseSubmit({ playerId, day, clicks, elapsedMs, name: value, wikiName, version }) {
  if (day !== today() || version !== DAILY_VERSION) throw new Error('This daily challenge has ended. Refresh the page.');
  const name = playerName(value);
  const score = calculateScore(clicks, elapsedMs);
  const { data: previous, error: readError } = await scope(table().select('clicks,elapsed_ms,score,wiki_name').eq('player_id', playerId), day).maybeSingle();
  check(readError, 'read');
  const best = previous && (previous.score > score || (previous.score === score && previous.elapsed_ms <= elapsedMs))
    ? previous : { clicks, elapsed_ms: elapsedMs, score, wiki_name: wikiName };
  const { data: saved, error } = await table().upsert({
    day, version, player_id: playerId, name, wiki_name: best.wiki_name,
    clicks: best.clicks, elapsed_ms: best.elapsed_ms, score: best.score,
  }, { onConflict: 'day,version,player_id' }).select('player_id').single();
  check(error, 'save');
  if (!saved) throw new Error('Supabase did not confirm the score was saved. Please try again.');
  return { saved: true };
}
