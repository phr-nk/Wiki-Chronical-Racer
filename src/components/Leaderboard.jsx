import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { getLeaderboard, localLeaderboard, savedPlayerName, updatePlayerName } from '../leaderboard';
import { formatChallengeDate } from '../daily';
import { formatElapsed } from '../../shared/scoring';

export default function Leaderboard({ day, refreshKey, run, onSubmitScore, expanded = false }) {
  const [entries, setEntries] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [name, setName] = useState(savedPlayerName);
  const [message, setMessage] = useState('');
  const [nameError, setNameError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const canSubmit = Boolean(run?.daily && run.won && !run.submitted);

  useEffect(() => {
    setName(savedPlayerName());
  }, [refreshKey]);

  async function handleName(event) {
    event.preventDefault();
    const trimmed = name.trim();
    setMessage('');
    setNameError('');
    if (!trimmed || trimmed.length > 24) {
      setNameError('Enter a name up to 24 characters.');
      return;
    }
    setSubmitting(true);
    try {
      if (canSubmit) {
        await onSubmitScore(trimmed);
        setMessage('Score submitted.');
      } else {
        const result = await updatePlayerName(trimmed);
        setMessage(result.updated ? 'Name updated on the leaderboard.' : 'Name saved for your next daily score.');
        setEntries(result.entries);
      }
    } catch (error) {
      setNameError(error.message || 'Could not submit your score.');
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const board = await getLeaderboard();
        if (active) {
          setEntries(board.entries);
          setStatus('ready');
        }
      } catch (error) {
        if (active) {
          setLoadError(error.message || 'The leaderboard is unavailable.');
          setStatus('error');
        }
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [day, refreshKey, retry]);

  return (
    <Paper id="leaderboard" className="leaderboard-panel" variant="outlined" sx={{ p: 2.5, scrollMarginTop: 16 }}>
      <Typography variant="overline" color="text.secondary">Daily leaderboard</Typography>
      <Typography variant={expanded ? 'h4' : 'h6'} component="h2">{expanded ? 'Today’s rankings' : 'Hall of scholars'}</Typography>
      <Typography variant="caption" color="text.secondary">{formatChallengeDate(day)} · UTC</Typography>
      {localLeaderboard && <Typography variant="body2" color="text.secondary">Scores are saved in this browser.</Typography>}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Scores combine clicks and time. Ten seconds counts like one click. Complete the daily challenge and select Submit score to enter the rankings.
      </Typography>
      {status === 'loading' && <Typography variant="body2" sx={{ mt: 2 }}>Loading scores…</Typography>}
      {status === 'error' && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary">{loadError || 'The leaderboard is unavailable.'}</Typography>
          <Button size="small" onClick={() => { setStatus('loading'); setRetry((value) => value + 1); }}>Retry</Button>
        </Box>
      )}
      {status === 'ready' && !entries.length && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>No scores yet. Complete the daily challenge to be first.</Typography>
      )}
      {status === 'ready' && entries.length > 0 && expanded && (
        <TableContainer sx={{ mt: 2 }}>
          <Table aria-label="Daily leaderboard rankings">
            <TableHead><TableRow>
              {['Rank', 'Player', 'Wiki', 'Points', 'Time', 'Clicks'].map((label) => <TableCell key={label}>{label}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>{entries.map((entry, index) => (
              <TableRow key={`${entry.rank}-${index}`}>
                <TableCell sx={{ color: 'primary.main', fontWeight: 700 }}>#{entry.rank}</TableCell>
                <TableCell sx={{ overflowWrap: 'anywhere' }}>{entry.name}</TableCell>
                <TableCell>{entry.wikiName || '—'}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{entry.score.toLocaleString()}</TableCell>
                <TableCell>{formatElapsed(entry.elapsedMs)}</TableCell>
                <TableCell>{entry.clicks}</TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        </TableContainer>
      )}
      {status === 'ready' && entries.length > 0 && !expanded && (
        <Box component="ol" sx={{ listStyle: 'none', p: 0, mt: 2, mb: 0 }}>
          {entries.map((entry, index) => (
            <Stack component="li" direction="row" alignItems="center" spacing={1} key={`${entry.rank}-${index}`} sx={{ py: 1, borderTop: 1, borderColor: 'divider' }}>
              <Typography color="primary.main" sx={{ width: 25, fontFamily: 'monospace', fontWeight: 700 }}>#{entry.rank}</Typography>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ overflowWrap: 'anywhere', fontWeight: 700 }}>{entry.name}</Typography>
                <Typography variant="caption" color="text.secondary">{entry.wikiName || 'Unknown wiki'} · {formatElapsed(entry.elapsedMs)} · {entry.clicks} clicks</Typography>
              </Box>
              <Typography variant="body2" color="primary.main" sx={{ fontWeight: 700 }}>{entry.score.toLocaleString()}</Typography>
            </Stack>
          ))}
        </Box>
      )}
      <Stack component="form" spacing={1} onSubmit={handleName} sx={{ mt: 3, maxWidth: expanded ? 420 : 'none' }}>
        <TextField size="small" label="Player name" value={name} onChange={(event) => setName(event.target.value)} inputProps={{ maxLength: 24 }} required />
        {nameError && <Alert severity="error">{nameError}</Alert>}
        {message && <Alert severity="success">{message}</Alert>}
        <Button type="submit" variant="outlined" disabled={submitting}>{submitting ? 'Saving…' : canSubmit ? 'Submit score' : 'Save name'}</Button>
      </Stack>
    </Paper>
  );
}
