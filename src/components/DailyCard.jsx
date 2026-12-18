import React from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { formatChallengeDate } from '../daily';

export default function DailyCard({ challenge, day, best, busy, error, onPlay, onRetry }) {
  return (
    <Box className="daily-card">
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Typography className="daily-kicker">Daily challenge</Typography>
        <Typography className="daily-star" aria-hidden="true">✦</Typography>
      </Stack>
      <Typography className="daily-date">{formatChallengeDate(challenge?.id || day)} · UTC</Typography>
      {challenge ? (
        <>
          <Typography className="daily-route">{challenge.start} <span>→</span> {challenge.goal}</Typography>
          <Typography className="daily-wiki">{challenge.wikiName}</Typography>
        </>
      ) : <Typography className="daily-wiki" sx={{ my: 2 }}>{error || 'Verifying today’s route…'}</Typography>}
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mt: 2 }}>
        {error ? <Button className="daily-button" variant="contained" onClick={onRetry}>Retry</Button> : (
          <Button className="daily-button" variant="contained" onClick={onPlay} disabled={busy || !challenge}>Play challenge</Button>
        )}
        <Typography className="daily-best">{best === null ? 'No score yet' : `Best · ${best.score.toLocaleString()} pts`}</Typography>
      </Stack>
    </Box>
  );
}
