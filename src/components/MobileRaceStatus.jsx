import React from 'react';
import { Paper, Stack, Typography } from '@mui/material';
import { calculateScore, formatElapsed } from '../../shared/scoring';

export default function MobileRaceStatus({ run, elapsedMs }) {
  if (!run) return null;
  const clicks = run.path.length - 1;
  return (
    <Paper variant="outlined" sx={{ display: { xs: 'block', lg: 'none' }, position: 'sticky', top: 0, zIndex: 10, p: 1.5, mb: 1.5 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 0, overflowWrap: 'anywhere' }}>To {run.goal}</Typography>
        <Typography variant="caption" color="primary.main" sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{formatElapsed(elapsedMs)}</Typography>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
        {clicks} clicks · {calculateScore(clicks, elapsedMs).toLocaleString()} points
      </Typography>
      {run.summary && <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{run.summary}</Typography>}
    </Paper>
  );
}
