import { mkdir, writeFile } from 'node:fs/promises';
import { dailyRoutes } from '../shared/dailyRoutes.js';
import { extraDailyRoutes } from '../shared/extraDailyRoutes.js';
import { DAILY_WIKIS } from '../shared/dailyWikis.js';

const publicRoutes = Object.fromEntries(DAILY_WIKIS.map(({ id }) => {
  const routes = id === 'awoiaf' ? dailyRoutes : extraDailyRoutes[id];
  if (!routes?.length || routes.some((route) => route.path.length < 2 || route.path.length > 9)) {
    throw new Error(`Invalid daily routes for ${id}`);
  }
  return [id, routes.map(({ start, goal }) => ({ start, goal }))];
}));
const directory = new URL('../src/generated/', import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL('dailyRoutes.json', directory), JSON.stringify(publicRoutes));
