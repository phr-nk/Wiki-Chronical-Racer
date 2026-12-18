# Wiki Chronicle

A React and Material UI wiki race game with a medieval manuscript theme. Pick a wiki URL and choose **Random race** for a random start and destination, or enter a custom route.

The **Daily challenge** draws a wiki each UTC day from A Wiki of Ice and Fire, Harry Potter, The Witcher, The Lord of the Rings, and Dune. The date determines the draw so everyone receives the same challenge. Routes have at most eight clicks. The server checks Fandom routes before publishing. A Wiki of Ice and Fire routes are curated from public article links because its API can deny server requests. Those routes are not checked live each day. The daily card does not reveal the path length. Your best score for each day is saved in the current browser.

Refresh A Wiki of Ice and Fire with `node scripts/refresh-daily-routes.mjs` when its API is available and the Fandom wikis with `node scripts/refresh-extra-daily-routes.mjs`. Run `node scripts/check-daily-wikis.mjs` to check selections. Paths are stored in `shared/dailyRoutes.js` and `shared/extraDailyRoutes.js` and are not shown to players. Playing requires browser access to the selected wiki’s MediaWiki API.

The timer starts when the first article is ready and pauses while another article loads. The score is `100000 / (1 + clicks + elapsed milliseconds / 10000)`, rounded to the nearest whole point. Ten seconds has the same weight as one click. Higher scores rank first.

After completing a daily challenge, players can submit a name and score to the shared leaderboard. The board shows the wiki alongside each of the ten highest timed scores for the current UTC day. Players can save or update their name on the leaderboard. A basic profanity list moderates public names. Each browser keeps its best submitted score for that day. Scores are player submitted and do not use accounts. Scores from earlier daily versions are retained in storage and excluded from the current leaderboard.

The leaderboard has its own page at `/leaderboard`. Use the header link to open it and return to the active race without losing progress.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Use `npm run build` to create a production build in `dist/`.

To serve the production build and leaderboard together, run

```sh
npm run build
npm start
```

The production server listens on port 3000 by default. Set `PORT` to change it. Scores are stored in `data/leaderboard.json`. Set `LEADERBOARD_DATA_DIR` to a persistent directory when deploying. The file store is intended for one server instance.

The wiki must use MediaWiki and permit browser requests to its API. Some wikis may require a server-side proxy to work.

## GitHub Pages

This project includes `.github/workflows/pages.yml`. Put the contents of this project at the repository root, then open **Settings → Pages** and choose **GitHub Actions** as the publishing source. Push to the default branch or run **Deploy Wiki Chronicle to Pages** from the Actions tab. The workflow publishes the `dist/` output of `npm run build:pages`.

For a local static build, run `npm run build:pages` and serve `dist/` with a static file server. The Pages build uses hash navigation for the leaderboard and relative asset paths, including on repository subpaths.

GitHub Pages serves static files and cannot run the Express server. In Pages mode, daily routes are selected in the browser from the bundled route pool and scores are saved only in that browser. Live route verification and a shared leaderboard require the Node server (`npm start`) or a separately hosted backend. Wiki articles still require browser access to each wiki’s MediaWiki API.
