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

export const DAILY_VERSION = 'multi-wiki-v3';
