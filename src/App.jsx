import React, { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Container, LinearProgress, Stack, Typography } from '@mui/material';
import RouteSetup, { presets } from './components/RouteSetup';
import RunPanel from './components/RunPanel';
import WikiArticle from './components/WikiArticle';
import VictoryCelebration from './components/VictoryCelebration';
import Crest from './components/Crest';
import DailyCard from './components/DailyCard';
import LeaderboardPage from './components/LeaderboardPage';
import MobileRaceStatus from './components/MobileRaceStatus';
import { fetchDailyChallenge, readDailyBest, saveDailyBest, todayKey } from './daily';
import { submitDailyScore } from './leaderboard';
import { cleanTitle, connectWiki, getArticle, getDestinationSummary, getRandomRoute, goalTitle, resolveTitle } from './wiki';
import { useRaceClock } from './useRaceClock';
import { staticMode } from './staticDaily';

const sameTitle = (a, b) => cleanTitle(a).toLowerCase() === cleanTitle(b).toLowerCase();
const homeHref = () => staticMode ? window.location.pathname : '/';
const boardHref = () => staticMode ? '#leaderboard' : '/leaderboard';
const setupHref = () => staticMode ? '#wiki-setup' : '/#wiki-setup';
const currentPage = () => (staticMode
  ? window.location.hash === '#leaderboard'
  : window.location.pathname.replace(/\/$/, '') === '/leaderboard') ? 'leaderboard' : 'race';

export default function App() {
  const [page, setPage] = useState(currentPage);
  const [url, setUrl] = useState(presets[0].url);
  const [goal, setGoal] = useState(presets[0].goal);
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [day, setDay] = useState(todayKey);
  const [dailyBest, setDailyBest] = useState(() => readDailyBest(todayKey()));
  const [boardVersion, setBoardVersion] = useState(0);
  const [challenge, setChallenge] = useState(null);
  const [dailyError, setDailyError] = useState('');
  const [dailyRetry, setDailyRetry] = useState(0);
  const requestId = useRef(0);
  const returnToArticle = useRef(false);
  const lastRandomRoutes = useRef(new Map());
  const articleRef = useRef(null);
  const clock = useRaceClock();

  useEffect(() => {
    const onPopState = () => setPage(currentPage());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  useEffect(() => {
    document.title = page === 'leaderboard' ? 'Leaderboard — Wiki Chronicle' : 'Wiki Chronicle — The Wiki Race';
    if (page === 'race' && window.location.hash === '#wiki-setup') focusInput();
    else if (page === 'race' && returnToArticle.current) {
      returnToArticle.current = false;
      showArticle();
    }
  }, [page]);

  useEffect(() => {
    const timer = window.setInterval(() => setDay(todayKey()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setDailyBest(readDailyBest(day));
  }, [day]);

  useEffect(() => {
    const controller = new AbortController();
    setChallenge(null);
    setDailyError('');
    fetchDailyChallenge(controller.signal).then(setChallenge).catch((error) => {
      if (!controller.signal.aborted) setDailyError(error.message || 'Today’s route could not be verified.');
    });
    return () => controller.abort();
  }, [day, dailyRetry]);

  function recordDaily(daily, clicks, elapsedMs) {
    if (!daily) return;
    const best = saveDailyBest(daily.id, clicks, elapsedMs);
    if (daily.id === day) setDailyBest((current) => !current || best.score > current.score ? best : current);
  }

  function showArticle() {
    requestAnimationFrame(() => articleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  async function begin(random = false, daily = null) {
    if (busy) return;
    const id = ++requestId.current;
    setBusy(true);
    setError('');
    setCelebrating(false);
    clock.pause();
    try {
      const wiki = await connectWiki(daily?.url || url);
      const route = daily
        ? { start: daily.start, goal: daily.goal }
        : random
          ? await getRandomRoute(wiki, lastRandomRoutes.current.get(wiki.origin))
          : { start: wiki.title, goal: goalTitle(goal, wiki) };
      const destination = await resolveTitle(wiki, route.goal);
      const article = await getArticle(wiki, route.start);
      if (id !== requestId.current) return;
      if (random) {
        lastRandomRoutes.current.set(wiki.origin, route);
        setUrl(`${wiki.origin}/?title=${encodeURIComponent(route.start)}`);
        setGoal(route.goal);
      }
      const won = sameTitle(article.title, destination);
      setRun({
        id, wiki, goal: destination, article, path: [article.title], won, daily,
        elapsedMs: won ? 0 : null, summary: null,
      });
      if (won) {
        clock.reset();
        recordDaily(daily, 0, 0);
      } else clock.start();
      getDestinationSummary(wiki, destination).catch(() => '').then((summary) => {
        setRun((current) => current?.id === id ? { ...current, summary } : current);
      });
      setCelebrating(won);
      showArticle();
    } catch (err) {
      if (id === requestId.current) {
        setError(err.message || 'Could not start this race.');
        if (run && !run.won) clock.resume();
      }
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  }

  async function move(title) {
    if (!run || busy || run.won) return;
    const id = ++requestId.current;
    const elapsedMs = clock.pause();
    setBusy(true);
    setError('');
    try {
      const article = await getArticle(run.wiki, title);
      if (id !== requestId.current) return;
      const won = sameTitle(article.title, run.goal);
      setRun((previous) => ({
        ...previous, article, path: [...previous.path, article.title],
        won, elapsedMs: won ? elapsedMs : null,
      }));
      if (won) recordDaily(run.daily, run.path.length, elapsedMs);
      else clock.resume();
      setCelebrating(won);
      showArticle();
    } catch (err) {
      if (id === requestId.current) {
        setError(err.message || 'Could not load this article.');
        clock.resume();
      }
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  }

  function randomLink() {
    if (!run) return;
    const links = run.article.links.filter((title) => !sameTitle(title, run.article.title));
    if (links.length) move(links[Math.floor(Math.random() * links.length)]);
  }

  function reset() {
    requestId.current += 1;
    setRun(null);
    setBusy(false);
    setError('');
    setCelebrating(false);
    clock.reset();
  }

  function selectPreset(preset) {
    setUrl(preset.url);
    setGoal(preset.goal);
    setError('');
  }

  function focusInput() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('wiki-setup')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    document.getElementById('wiki-url-input')?.focus({ preventScroll: true });
  }

  function navigate(event, destination, focus = false) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (page === destination) {
      if (focus) focusInput();
      else window.scrollTo({ top: 0 });
      return;
    }
    const path = destination === 'leaderboard' ? boardHref() : focus ? setupHref() : homeHref();
    if (destination === 'race' && !focus && run) returnToArticle.current = true;
    window.history.pushState({}, '', path);
    setPage(destination);
    window.scrollTo({ top: 0 });
  }

  async function submitScore(name) {
    if (!run?.daily || !run.won) throw new Error('Complete the daily challenge first.');
    await submitDailyScore(run.daily.id, run.path.length - 1, run.elapsedMs, name, run.daily.version, run.daily.wikiName);
    setRun((current) => current ? { ...current, submitted: true } : current);
    setBoardVersion((version) => version + 1);
  }

  return (
    <Box className="chronicle-app">
      <Box component="header" className="site-header">
        <Container maxWidth="xl" className="chronicle-container">
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" spacing={1}>
            <Stack component="a" href={homeHref()} onClick={(event) => navigate(event, 'race')} direction="row" alignItems="center" spacing={1.5} sx={{ color: 'inherit', textDecoration: 'none' }}>
              <Crest />
              <Box>
                <Typography className="brand-name">Wiki Chronicle</Typography>
                <Typography className="brand-subtitle">The Wiki Race</Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Button component="a" href={setupHref()} className="header-wiki-button" variant="contained" onClick={(event) => navigate(event, 'race', true)}>Enter any wiki URL</Button>
              <Button component="a" href={boardHref()} className="header-link" variant="outlined" aria-current={page === 'leaderboard' ? 'page' : undefined} onClick={(event) => navigate(event, 'leaderboard')}>Leaderboard</Button>
            </Stack>
          </Stack>
        </Container>
      </Box>
      <Container maxWidth="xl" className="chronicle-container" sx={{ py: { xs: 2, md: 4 } }}>
        {page === 'leaderboard' ? (
          <LeaderboardPage
            homeHref={homeHref()}
            onBack={(event) => navigate(event, 'race')}
            day={day} refreshKey={boardVersion} run={run} onSubmitScore={submitScore}
          />
        ) : <>
        <Box className="hero-panel">
          <Box className="hero-copy">
            <Typography variant="overline" color="primary.main">A game of links and lore</Typography>
            <Typography component="h1" className="hero-title">The Wiki Race</Typography>
            <Box className="manuscript-rule" aria-hidden="true"><span>◆</span></Box>
            <Typography className="hero-description">Paste a page from your favorite wiki and race to the destination in as few clicks as you can.</Typography>
          </Box>
          <DailyCard challenge={challenge} day={day} best={dailyBest} busy={busy} error={dailyError} onPlay={() => challenge && begin(false, challenge)} onRetry={() => setDailyRetry((value) => value + 1)} />
        </Box>
        <RouteSetup url={url} goal={goal} onUrl={setUrl} onGoal={setGoal} onStart={() => begin()} onRandom={() => begin(true)} onPreset={selectPreset} busy={busy} />
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {run?.won && <Alert severity="success" sx={{ mb: 2 }}>Destination reached in {run.path.length - 1} clicks!</Alert>}
        {busy && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
        <MobileRaceStatus run={run} elapsedMs={clock.elapsedMs} />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 280px' }, gap: 2.5, alignItems: 'start' }}>
          <Box ref={articleRef} sx={{ minWidth: 0, scrollMarginTop: { xs: run ? 140 : 16, lg: 16 } }}>
            <WikiArticle run={run} busy={busy} onMove={move} onRandomLink={randomLink} />
          </Box>
          <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: 16, maxHeight: { lg: 'calc(100vh - 32px)' }, overflowY: { lg: 'auto' } }}>
            <RunPanel run={run} elapsedMs={clock.elapsedMs} onReset={reset} onResult={() => setCelebrating(true)} />
          </Stack>
        </Box>
        {celebrating && run && (
          <VictoryCelebration
            run={run}
            onClose={() => setCelebrating(false)}
            onPlayAgain={() => run.daily ? begin(false, run.daily) : begin(true)}
            onSubmitScore={submitScore}
            replayLabel={run.daily ? 'Replay challenge' : 'Play again'}
          />
        )}
        </>}
      </Container>
    </Box>
  );
}
