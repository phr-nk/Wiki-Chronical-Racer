import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { leaderboardApp } from './leaderboard.js';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
if (!existsSync(path.join(dist, 'index.html'))) {
  throw new Error('Build the app with npm run build before starting the server.');
}

const app = express();
app.use((request, response, next) => {
  if (['/api/leaderboard', '/api/daily'].includes(request.path)) leaderboardApp(request, response, next);
  else next();
});
app.use(express.static(dist));
app.use((_request, response) => response.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT || 3000);
const server = app.listen(port, () => console.log(`Wiki Chronicle is listening on port ${server.address().port}.`));
