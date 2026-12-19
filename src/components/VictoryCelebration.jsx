import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { localLeaderboard, savedPlayerName } from '../leaderboard';
import { calculateScore, formatElapsed } from '../../shared/scoring';
import VictoryShare from './VictoryShare';
import './victory.css';

const colors = ['#d5a84f', '#742d36', '#f4e4b8', '#587555', '#bb7041'];

export default function VictoryCelebration({ run, onClose, onPlayAgain, onSubmitScore, replayLabel = 'Play again' }) {
  const [confettiVisible, setConfettiVisible] = useState(true);
  const [name, setName] = useState(savedPlayerName);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const pieces = useMemo(() => Array.from({ length: 75 }, (_, index) => ({
    id: index,
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    duration: 2.1 + Math.random() * 1.4,
    drift: (Math.random() - 0.5) * 180,
    color: colors[index % colors.length],
  })), []);

  useEffect(() => {
    const timeout = window.setTimeout(() => setConfettiVisible(false), 4500);
    return () => window.clearTimeout(timeout);
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter a player name.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSubmitScore(name.trim());
    } catch (err) {
      setError(err.message || 'Could not submit your score.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {confettiVisible && (
        <Box className="victory-confetti" aria-hidden="true">
          {pieces.map((piece) => (
            <span key={piece.id} style={{
              '--left': `${piece.left}%`, '--delay': `${piece.delay}s`,
              '--duration': `${piece.duration}s`, '--drift': `${piece.drift}px`,
              '--color': piece.color,
            }} />
          ))}
        </Box>
      )}
      <Dialog open onClose={() => { if (!submitting) onClose(); }} maxWidth="xs" fullWidth aria-labelledby="victory-title">
        <DialogTitle id="victory-title" sx={{ textAlign: 'center', pt: 3 }}>
          <Typography component="span" sx={{ display: 'block', fontSize: 38, color: 'primary.main' }}>✦</Typography>
          <Typography component="span" variant="h4">Destination reached!</Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center' }}>
          <Typography color="text.secondary">You reached {run.goal} in</Typography>
          <Typography variant="h3" color="primary.main" sx={{ fontFamily: 'monospace', my: 1 }}>
            {run.path.length - 1} {run.path.length === 2 ? 'click' : 'clicks'}
          </Typography>
          <Typography color="text.secondary">{formatElapsed(run.elapsedMs)} · {calculateScore(run.path.length - 1, run.elapsedMs).toLocaleString()} points</Typography>
          {run.daily && (run.submitted ? (
            <Alert severity="success" sx={{ mt: 2 }}>Score submitted. Your best daily score is kept.</Alert>
          ) : (
            <Stack component="form" spacing={1.5} onSubmit={submit} sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary">{localLeaderboard ? 'Save your score in this browser.' : 'Add your score to the daily leaderboard.'}</Typography>
              <TextField size="small" label="Player name" value={name} onChange={(event) => setName(event.target.value)} inputProps={{ maxLength: 24 }} required />
              {error && <Alert severity="error">{error}</Alert>}
              <Button type="submit" variant="contained" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit score'}</Button>
            </Stack>
          ))}
          <VictoryShare run={run} />
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
          <Button onClick={onClose} disabled={submitting}>View article</Button>
          <Button variant="contained" onClick={onPlayAgain} disabled={submitting}>{replayLabel}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
