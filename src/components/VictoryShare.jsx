import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { calculateScore, formatElapsed } from '../../shared/scoring';
import { createResultImage } from '../resultImage';

export default function VictoryShare({ run }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  const [image, setImage] = useState(null);
  const [creatingImage, setCreatingImage] = useState(false);
  const clicks = run.path.length - 1;
  const score = calculateScore(clicks, run.elapsedMs);
  const page = new URL(window.location.href);
  page.hash = '';
  page.search = '';
  const text = `I finished a Wiki Chronicle race in ${clicks} ${clicks === 1 ? 'click' : 'clicks'} and ${formatElapsed(run.elapsedMs)} for ${score.toLocaleString()} points!`;
  const shareText = `${text}\n${page.href}`;
  const xUrl = new URL('https://twitter.com/intent/tweet');
  xUrl.searchParams.set('text', text);
  xUrl.searchParams.set('url', page.href);

  useEffect(() => {
    if (!image) return undefined;
    return () => URL.revokeObjectURL(image.url);
  }, [image]);

  async function makeImage() {
    setCreatingImage(true);
    setNotice('');
    try {
      const blob = await createResultImage(run);
      setImage({ blob, url: URL.createObjectURL(blob) });
    } catch (error) {
      setNotice(error.message || 'Could not create the result image.');
    } finally {
      setCreatingImage(false);
    }
  }

  const imageFile = image ? new File([image.blob], 'wiki-chronicle-result.png', { type: 'image/png' }) : null;
  const canShareImage = imageFile && typeof navigator.canShare === 'function' && navigator.canShare({ files: [imageFile] });

  async function shareImage() {
    setNotice('');
    try {
      await navigator.share({ files: [imageFile], title: 'Wiki Chronicle result' });
    } catch (error) {
      if (error.name !== 'AbortError') setNotice('Image sharing is unavailable. Download the image instead.');
    }
  }

  async function copyResult() {
    setNotice('');
    setManualCopy(false);
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(shareText);
      setNotice('Result copied.');
    } catch {
      setManualCopy(true);
    }
  }

  async function nativeShare() {
    setNotice('');
    try {
      await navigator.share({ title: 'Wiki Chronicle', text, url: page.href });
    } catch (error) {
      if (error.name !== 'AbortError') setNotice('Sharing is unavailable. Try copying the result.');
    }
  }

  return (
    <Stack spacing={1} sx={{ mt: 2 }}>
      <Button type="button" variant="outlined" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Share result
      </Button>
      {open && (
        <>
          {typeof navigator.share === 'function' && (
            <Button type="button" onClick={nativeShare}>Share with an app</Button>
          )}
          <Button component="a" href={xUrl.href} target="_blank" rel="noreferrer">Post on X</Button>
          <Button type="button" onClick={copyResult}>Copy result and link</Button>
          {!image ? (
            <Button type="button" onClick={makeImage} disabled={creatingImage}>
              {creatingImage ? 'Creating image…' : 'Create result image'}
            </Button>
          ) : (
            <Stack spacing={1}>
              <Box component="img" src={image.url} alt="Wiki Chronicle victory result card" sx={{ width: '100%', borderRadius: 1 }} />
              {canShareImage && <Button type="button" onClick={shareImage}>Share image</Button>}
              <Button component="a" href={image.url} download="wiki-chronicle-result.png">Download image</Button>
              <Typography variant="caption" color="text.secondary">You can upload the downloaded image to X or another social app.</Typography>
            </Stack>
          )}
          {notice && <Alert severity="info">{notice}</Alert>}
          {manualCopy && <TextField label="Copy result and link" value={shareText} multiline minRows={3} inputProps={{ readOnly: true }} onFocus={(event) => event.target.select()} />}
        </>
      )}
    </Stack>
  );
}
