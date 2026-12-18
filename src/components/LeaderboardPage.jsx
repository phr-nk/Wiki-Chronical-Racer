import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import Leaderboard from './Leaderboard';

export default function LeaderboardPage({ onBack, homeHref = '/', ...boardProps }) {
  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      <Button component="a" href={homeHref} onClick={onBack} sx={{ mb: 2 }}>← Back to race</Button>
      <Typography variant="overline" color="primary.main">Wiki Chronicle</Typography>
      <Typography component="h1" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 700, fontSize: { xs: '3rem', md: '4.5rem' }, lineHeight: 1 }}>Leaderboard</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>The top ten scores for today’s shared challenge.</Typography>
      <Leaderboard {...boardProps} expanded />
    </Box>
  );
}
