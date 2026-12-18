export function cleanTitle(value) {
  return String(value ?? '').replaceAll('_', ' ').trim();
}

export function titleFromLink(href, wiki) {
  try {
    const url = new URL(href, wiki.origin);
    if (url.origin !== wiki.origin) return '';
    const queryTitle = url.searchParams.get('title');
    if (queryTitle) return cleanTitle(queryTitle);
    const parts = url.pathname.split('/').filter(Boolean);
    const index = parts.findIndex((part) => part === 'wiki' || part === 'index.php');
    return index < 0 ? '' : cleanTitle(decodeURIComponent(parts.slice(index + 1).join('/')));
  } catch {
    return '';
  }
}

export function matchArticleLink(title, href, allowed, wiki) {
  return allowed.get(cleanTitle(title || titleFromLink(href, wiki)).toLowerCase());
}
