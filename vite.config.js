import { defineConfig } from 'vite';
import { leaderboardApp } from './server/leaderboard.js';

function mountLeaderboard(middlewares) {
  middlewares.use((request, response, next) => {
    if (['/api/leaderboard', '/api/daily'].includes(request.url?.split('?')[0])) {
      leaderboardApp(request, response, next);
    } else {
      next();
    }
  });
}

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? './' : '/',
  plugins: [{
    name: 'wiki-chronicle-leaderboard',
    configureServer(server) { mountLeaderboard(server.middlewares); },
    configurePreviewServer(server) { mountLeaderboard(server.middlewares); },
  }],
}));
