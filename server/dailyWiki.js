import { parseFragment } from 'parse5';
import { cleanTitle, matchArticleLink } from '../shared/wikiLinks.js';

export const DAILY_WIKIS = [{
  id: 'awoiaf',
  wikiName: 'A Wiki of Ice and Fire',
  origin: 'https://awoiaf.westeros.org',
  url: 'https://awoiaf.westeros.org/index.php/Main_Page',
}, ...[
  ['harrypotter', 'Harry Potter Wiki', 'Main_Page'],
  ['witcher', 'The Witcher Wiki', 'The_Witcher_3:_Wild_Hunt'],
  ['lotr', 'The Lord of the Rings Wiki', 'Main_Page'],
  ['dune', 'Dune Wiki', 'Dune_Wiki'],
].map(([id, wikiName, page]) => ({
  id, wikiName, origin: `https://${id}.fandom.com`, url: `https://${id}.fandom.com/wiki/${page}`,
}))];
export const DAILY_WIKI = DAILY_WIKIS[0];

const hiddenClasses = new Set(['mw-editsection', 'toc', 'navbox', 'metadata']);
const omittedTags = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'button', 'input', 'textarea', 'select']);

function attribute(node, name) {
  return node.attrs?.find((item) => item.name === name)?.value;
}

function visibleLinks(html, links, wiki) {
  const allowed = new Map(links.map((title) => [cleanTitle(title).toLowerCase(), title]));
  const found = new Set();
  function visit(node) {
    const classes = (attribute(node, 'class') || '').split(/\s+/);
    if (omittedTags.has(node.tagName) || attribute(node, 'hidden') !== undefined ||
        classes.some((name) => hiddenClasses.has(name)) || /display\s*:\s*none/i.test(attribute(node, 'style') || '')) return;
    if (node.tagName === 'a') {
      const href = attribute(node, 'href');
      if (href && !href.startsWith('#')) {
        const match = matchArticleLink(attribute(node, 'title'), href, allowed, wiki);
        if (match) found.add(match);
      }
    }
    node.childNodes?.forEach(visit);
  }
  visit(parseFragment(html));
  return [...found];
}

export async function fetchDailyPage(title, wiki = DAILY_WIKI) {
  const url = new URL('/api.php', wiki.origin);
  url.search = new URLSearchParams({ action: 'parse', page: title, prop: 'text|links', redirects: '1', format: 'json' });
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`The daily wiki returned HTTP ${response.status}.`);
  const data = await response.json();
  if (!data.parse) {
    const error = new Error('The daily article was unavailable.');
    error.code = 'ARTICLE_UNAVAILABLE';
    throw error;
  }
  const page = data.parse;
  const links = (page.links || []).filter((link) => Number(link.ns) === 0)
    .map((link) => cleanTitle(link.title ?? link['*'] ?? '')).filter(Boolean);
  const html = typeof page.text === 'string' ? page.text : page.text?.['*'] || '';
  return { title: page.title || title, links: visibleLinks(html, links, wiki) };
}
