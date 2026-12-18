import React from 'react';
import { Button, Link, Paper, Stack, TextField, Typography } from '@mui/material';

export const presets = [
  { name: 'A Wiki of Ice and Fire', url: 'https://awoiaf.westeros.org/index.php/Main_Page', goal: 'Jon Snow' },
  { name: 'Harry Potter Wiki', url: 'https://harrypotter.fandom.com/wiki/Main_Page', goal: 'Harry Potter' },
  { name: 'The Witcher Wiki', url: 'https://witcher.fandom.com/wiki/The_Witcher_3:_Wild_Hunt', goal: 'Geralt of Rivia' },
  { name: 'The Lord of the Rings Wiki', url: 'https://lotr.fandom.com/wiki/Main_Page', goal: 'Gandalf' },
  { name: 'Dune Wiki', url: 'https://dune.fandom.com/wiki/Dune_Wiki', goal: 'Paul Atreides' },
];

export default function RouteSetup({ url, goal, onUrl, onGoal, onStart, onRandom, onPreset, busy }) {
  return (
    <Paper id="wiki-setup" className="setup-panel" component="form" variant="outlined" onSubmit={(event) => { event.preventDefault(); onStart(); }} sx={{ p: { xs: 2, md: 3 }, mb: 3, scrollMarginTop: 12 }}>
      <Typography variant="overline" color="primary.main">Custom race</Typography>
      <Typography variant="h4" component="h2">Race on any wiki</Typography>
      <Typography color="text.secondary" sx={{ mt: .5 }}>
        Paste a wiki article link. Random race picks the start and destination from that wiki, or you can use the pages you choose.
      </Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mt: 1.5 }}>
        <TextField id="wiki-url-input" fullWidth required type="url" label="Paste any wiki article URL" placeholder="https://witcher.fandom.com/wiki/The_Witcher_3:_Wild_Hunt" value={url} onChange={(event) => onUrl(event.target.value)} helperText="Use an article link from a MediaWiki site, such as Fandom." />
        <TextField fullWidth required label="Destination title or URL" value={goal} onChange={(event) => onGoal(event.target.value)} helperText="Choose a page on the same wiki." />
      </Stack>
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
        <Button variant="contained" type="button" onClick={onRandom} disabled={busy}>Random race</Button>
        <Button variant="outlined" type="submit" disabled={busy}>Start custom race</Button>
      </Stack>
      <Typography variant="subtitle1" sx={{ mt: 2.5, mb: 1, fontWeight: 700 }}>Choose an example wiki</Typography>
      <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap">
        {presets.map((preset) => (
          <Stack key={preset.name} spacing={1} alignItems="flex-start" sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 2 }}>
            <Link href={preset.url} target="_blank" rel="noreferrer" variant="body2" sx={{ fontWeight: 700 }}>{preset.name}</Link>
            <Button type="button" variant="contained" size="small" disabled={busy} onClick={() => onPreset(preset)} aria-label={`Select ${preset.name} for a race`}>Select wiki</Button>
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}
