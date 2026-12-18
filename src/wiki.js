import { cleanTitle } from '../shared/wikiLinks';
export { cleanTitle, titleFromLink } from '../shared/wikiLinks';

export function parseWikiUrl(raw) {
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error('Enter a full wiki URL, including https://.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Enter an HTTP or HTTPS wiki URL.');
  }
  const parts = url.pathname.split('/').filter(Boolean);
  const last = parts.at(-1);
  const title = url.searchParams.get('title') ||
    (last && !['index.php', 'api.php'].includes(last) ? decodeURIComponent(last) : 'Main Page');
  return { url, origin: url.origin, title: cleanTitle(title) };
}

async function request(api, params, { fresh = false } = {}) {
  const url = new URL(api);
  const requestId = fresh
    ? (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`)
    : undefined;
  url.search = new URLSearchParams({
    ...params, format: 'json', origin: '*',
    ...(fresh ? { requestid: requestId, maxage: '0', smaxage: '0' } : {}),
  });
  const response = await fetch(url, fresh ? { cache: 'no-store' } : undefined);
  if (!response.ok) throw new Error(`Wiki returned HTTP ${response.status}.`);
  const data = await response.json();
  if (data.error) throw new Error(data.error.info || data.error.code || 'Wiki API error.');
  return data;
}

export async function connectWiki(raw) {
  const parsed = parseWikiUrl(raw);
  const indexPath = parsed.url.pathname.match(/^(.*\/)index\.php(?:\/|$)/)?.[1];
  const candidates = [...new Set([
    ...(indexPath ? [parsed.origin + indexPath + 'api.php'] : []),
    parsed.origin + '/api.php',
    parsed.origin + '/w/api.php',
  ])];
  for (const api of candidates) {
    try {
      const data = await request(api, { action: 'query', meta: 'siteinfo' });
      if (data.query) return { ...parsed, api };
    } catch {
      // Try the next common MediaWiki API location.
    }
  }
  throw new Error('Could not reach this wiki’s MediaWiki API. The wiki must allow browser requests.');
}

export function goalTitle(raw, wiki) {
  if (/^https?:\/\//i.test(raw.trim())) {
    const parsed = parseWikiUrl(raw);
    if (parsed.origin !== wiki.origin) throw new Error('Both pages must belong to the same wiki.');
    return parsed.title;
  }
  const title = cleanTitle(raw);
  if (!title) throw new Error('Enter a destination page.');
  return title;
}

export async function resolveTitle(wiki, title) {
  const data = await request(wiki.api, { action: 'query', titles: title, redirects: '1' });
  const page = Object.values(data.query?.pages || {})[0];
  if (!page || 'missing' in page) throw new Error(`Page not found: ${title}`);
  return page.title;
}

export async function getArticle(wiki, title) {
  const data = await request(wiki.api, {
    action: 'parse', page: title, prop: 'text|links', redirects: '1',
  });
  if (!data.parse) throw new Error('This article could not be found.');
  const page = data.parse;
  const links = (page.links || [])
    .filter((link) => Number(link.ns) === 0)
    .map((link) => cleanTitle(link.title ?? link['*'] ?? ''))
    .filter(Boolean);
  return {
    title: page.title || title,
    html: typeof page.text === 'string' ? page.text : (page.text?.['*'] || ''),
    links: [...new Set(links)],
  };
}

export async function getDestinationSummary(wiki, title) {
  const data = await request(wiki.api, { action: 'parse', page: title, prop: 'text', redirects: '1' });
  const html = typeof data.parse?.text === 'string' ? data.parse.text : data.parse?.text?.['*'];
  if (!html) return '';
  const document = new DOMParser().parseFromString(html, 'text/html');
  document.querySelectorAll('table, .hatnote, .shortdescription, .toc, .navbox, sup, script, style').forEach((node) => node.remove());
  const paragraph = [...document.querySelectorAll('p')]
    .map((node) => node.textContent.replace(/\s+/g, ' ').trim())
    .find((text) => text.length >= 40);
  if (!paragraph) return '';
  if (paragraph.length <= 280) return paragraph;
  const shortened = paragraph.slice(0, 280);
  return `${shortened.slice(0, shortened.lastIndexOf(' '))}…`;
}

export async function getRandomRoute(wiki, previous) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const data = await request(wiki.api, {
      action: 'query', list: 'random', rnnamespace: '0', rnlimit: '10',
    }, { fresh: true });
    const titles = [...new Set((data.query?.random || [])
      .map((page) => cleanTitle(page.title ?? page['*'] ?? ''))
      .filter(Boolean))];
    // Shuffle the batch as well, so a repeated API response can still yield a new route.
    for (let index = titles.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [titles[index], titles[other]] = [titles[other], titles[index]];
    }
    const starts = titles.filter((title) => title !== previous?.start);
    for (const start of starts) {
      const goal = titles.find((title) => title !== start && title !== previous?.goal);
      if (goal) return { start, goal };
    }
  }
  throw new Error('The wiki could not provide a new pair of articles. Try again.');
}

