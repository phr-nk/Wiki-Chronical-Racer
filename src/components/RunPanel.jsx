import React from 'react';
import { Box, Button, Divider, Paper, Stack, Typography } from '@mui/material';
import { calculateScore, formatElapsed } from '../../shared/scoring';

export default function RunPanel({ run, elapsedMs, onReset, onResult }) {
  const path = run?.path || [];
  return (
    <Paper className="run-panel" variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="overline" color="text.secondary">Your run</Typography>
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>Destination</Typography>
      <Typography variant="h6" sx={{ overflowWrap: 'anywhere' }}>{run?.goal || 'Not set yet'}</Typography>
      {run && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{run.summary === null ? 'Loading destination summary…' : run.summary || 'Summary unavailable for this page.'}</Typography>}
      <Divider sx={{ my: 2 }} />
      <Stack direction="row" spacing={1.5}>
        {[['Clicks', Math.max(0, path.length - 1)], ['Time', formatElapsed(elapsedMs)]].map(([label, value]) => (
          <Box key={label} sx={{ flex: 1, border: 1, borderColor: 'divider', borderRadius: 2, p: 1.5 }}>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
            <Typography variant="h5" color="primary.main" sx={{ fontFamily: 'monospace' }}>{value}</Typography>
          </Box>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>Score</Typography>
      <Typography variant="h5" color="primary.main" sx={{ fontFamily: 'monospace' }}>
        {run ? calculateScore(Math.max(0, path.length - 1), elapsedMs).toLocaleString() : '—'}
      </Typography>
      <Typography variant="caption" color="text.secondary">Fewer clicks and less time raise your score. The timer pauses while pages load.</Typography>
      <Typography variant="overline" color="text.secondary" display="block" sx={{ mt: 2.5 }}>Your path</Typography>
      {path.length ? (
        <Box component="ol" sx={{ pl: 2.5, my: 1, '& li': { mb: 1, overflowWrap: 'anywhere' }, '& li::marker': { color: 'primary.main' } }}>
          {path.map((title, index) => <Typography component="li" variant="body2" key={`${title}-${index}`} color={index === path.length - 1 ? 'primary.main' : 'text.secondary'}>{title}</Typography>)}
        </Box>
      ) : <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Waiting at the starting line.</Typography>}
      {run?.won && <Button fullWidth variant="contained" onClick={onResult} sx={{ mt: 1 }}>View result</Button>}
      <Button fullWidth variant="outlined" onClick={onReset} disabled={!run} sx={{ mt: 1 }}>Reset run</Button>
    </Paper>
  );
}
