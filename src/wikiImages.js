function imageUrl(value, origin) {
  if (!value) return '';
  try {
    const url = new URL(value, origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function prepareWikiImages(document, origin) {
  // Fandom can put the real image on a placeholder until its own scripts run.
  document.querySelectorAll('.lazy-image-placeholder[data-src]').forEach((placeholder) => {
    const src = imageUrl(placeholder.getAttribute('data-src'), origin);
    if (!src) return;
    const image = document.createElement('img');
    image.referrerPolicy = 'no-referrer';
    image.src = src;
    image.alt = placeholder.getAttribute('data-alt') || '';
    for (const dimension of ['width', 'height']) {
      const value = placeholder.getAttribute(`data-${dimension}`);
      if (value && /^\d+$/.test(value)) image.setAttribute(dimension, value);
    }
    placeholder.replaceWith(image);
  });

  document.querySelectorAll('img').forEach((image) => {
    // Keep the app URL out of requests to external wiki image hosts.
    image.referrerPolicy = 'no-referrer';
    const lazySource = ['data-src', 'data-original', 'data-lazy-src', 'data-image-url']
      .map((attribute) => imageUrl(image.getAttribute(attribute), origin))
      .find(Boolean);
    const src = lazySource || imageUrl(image.getAttribute('src'), origin);
    if (src) image.src = src;
    // Some wikis provide a placeholder srcset that would override the real src.
    image.removeAttribute('srcset');
    image.removeAttribute('data-srcset');
    image.loading = 'lazy';
    image.decoding = 'async';
  });
}
