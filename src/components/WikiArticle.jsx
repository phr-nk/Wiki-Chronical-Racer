import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { cleanTitle } from '../wiki';
import { matchArticleLink } from '../../shared/wikiLinks';
import { prepareWikiImages } from '../wikiImages';

function prepareArticle(article, wiki) {
  if (!article || !wiki) return '';
  const doc = new DOMParser().parseFromString(DOMPurify.sanitize(article.html), 'text/html');
  const allowed = new Map(article.links.map((title) => [cleanTitle(title).toLowerCase(), title]));
  prepareWikiImages(doc, wiki.origin);
  doc.querySelectorAll('a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    if (href.startsWith('#')) return;
    const absolute = new URL(href, wiki.origin);
    const match = matchArticleLink(link.getAttribute('title'), href, allowed, wiki);
    link.href = absolute.href;
    if (match) {
      link.dataset.wikiTitle = match;
    } else if (absolute.origin !== wiki.origin) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    } else {
      link.dataset.wikiInactive = 'true';
    }
  });
  return doc.body.innerHTML;
}

export default function WikiArticle({ run, busy, onMove, onRandomLink }) {
  const html = useMemo(() => prepareArticle(run?.article, run?.wiki), [run?.article, run?.wiki]);
  const markup = useMemo(() => ({ __html: html }), [html]);

  function handleLink(event) {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.dataset.wikiTitle) {
      event.preventDefault();
      if (!busy && !run.won) onMove(link.dataset.wikiTitle);
    } else if (link.dataset.wikiInactive) {
      event.preventDefault();
    } else if (link.getAttribute('href')?.startsWith('#')) {
      event.preventDefault();
      const id = decodeURIComponent(link.getAttribute('href').slice(1));
      event.currentTarget.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <Paper className="article-panel" variant="outlined" sx={{ overflow: 'hidden', minWidth: 0 }}>
      <Stack className="article-bar" direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2.5, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="overline" color="text.secondary">Current article</Typography>
        {run && <Chip size="small" variant="outlined" label={new URL(run.wiki.origin).hostname} />}
      </Stack>
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        {run ? (
          <>
            <Typography variant="h4" component="h2" sx={{ mb: 2 }}>{run.article.title}</Typography>
            <Box className="wiki-page" onClick={handleLink} dangerouslySetInnerHTML={markup} />
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
              <Typography variant="caption" color="text.secondary">{run.article.links.length} article links</Typography>
              <Button size="small" variant="outlined" disabled={busy || run.won || !run.article.links.length} onClick={onRandomLink}>Random link</Button>
            </Stack>
          </>
        ) : (
          <Box sx={{ py: 5, px: 1 }}>
            <Typography variant="h5" component="h2" sx={{ mb: 1 }}>Ready when you are.</Typography>
            <Typography color="text.secondary">Start a race to read the wiki article and follow its links.</Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
}
