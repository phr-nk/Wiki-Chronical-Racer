import routes from './generated/dailyRoutes.json';
import { DAILY_VERSION, DAILY_WIKIS } from '../shared/dailyWikis';

export const staticMode = import.meta.env.MODE === 'pages';

export async function staticDailyChallenge(day) {
  const bytes = new TextEncoder().encode(`${DAILY_VERSION}:${day}`);
  const digest = new DataView(await crypto.subtle.digest('SHA-256', bytes));
  const wiki = DAILY_WIKIS[digest.getUint32(0) % DAILY_WIKIS.length];
  const pool = routes[wiki.id];
  const route = pool[digest.getUint32(4) % pool.length];
  return { id: day, version: DAILY_VERSION, ...route, url: wiki.url, wikiName: wiki.wikiName };
}
