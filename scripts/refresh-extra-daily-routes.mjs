import { writeFile } from 'node:fs/promises';
import { DAILY_WIKIS, fetchDailyPage } from '../server/dailyWiki.js';
import { cleanTitle } from '../shared/wikiLinks.js';

const pools = {
  harrypotter: ['Harry Potter', 'Hermione Granger', 'Ron Weasley', 'Albus Dumbledore', 'Severus Snape', 'Lord Voldemort', 'Hogwarts', 'Hogwarts School of Witchcraft and Wizardry', 'Draco Malfoy', 'Sirius Black', 'Rubeus Hagrid', 'Minerva McGonagall', 'Ginny Weasley', 'Neville Longbottom', 'Hogsmeade', 'Diagon Alley', 'Ministry of Magic', 'Gryffindor', 'Slytherin', 'Dobby', 'Remus Lupin', 'Hedwig', 'James Potter', 'Lily Potter'],
  witcher: ['The Witcher 3: Wild Hunt', 'Geralt of Rivia', 'Ciri', 'Yennefer of Vengerberg', 'Triss Merigold', 'Dandelion', 'Zoltan Chivay', 'Kaer Morhen', 'Novigrad', 'Velen', 'Skellige', 'Temeria', 'Redania', ' Nilfgaard', 'Vesemir', 'Lambert', 'Eskel', 'Wild Hunt', 'Emhyr var Emreis', 'King Radovid', 'Kaer Trolde', 'Oxenfurt', 'White Orchard', 'The Continent'],
  lotr: ['The Lord of the Rings', 'Frodo Baggins', 'Samwise Gamgee', 'Gandalf', 'Aragorn', 'Legolas', 'Gimli', 'Boromir', 'Merry Brandybuck', 'Peregrin Took', 'Gollum', 'Sauron', 'Saruman', 'The One Ring', 'Middle-earth', 'The Shire', 'Rivendell', 'Gondor', 'Rohan', 'Mordor', 'Minas Tirith', 'Elrond', 'Galadriel', 'Fellowship of the Ring'],
  dune: ['Dune', 'Paul Atreides', 'Lady Jessica', 'Duke Leto Atreides', 'Chani', 'Stilgar', 'Arrakis', 'House Atreides', 'House Harkonnen', 'Baron Vladimir Harkonnen', 'Fremen', 'Bene Gesserit', 'Spice melange', 'Duncan Idaho', 'Gurney Halleck', 'Thufir Hawat', 'Liet-Kynes', 'Shaddam IV', 'Caladan', 'Giedi Prime', 'Guild Navigator', 'Muad\'Dib', 'Alia Atreides'],
};
const key = (title) => cleanTitle(title).toLowerCase();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const output = {};
for (const wiki of DAILY_WIKIS.slice(1)) {
  const titles = pools[wiki.id].map((title) => title.trim());
  const pages = new Map();
  const aliases = new Map();
  for (const title of titles) {
    try {
      const page = await fetchDailyPage(title, wiki);
      pages.set(key(page.title), page);
      aliases.set(key(title), key(page.title));
      aliases.set(key(page.title), key(page.title));
    } catch (error) {
      console.log(`${wiki.id}: skipped ${title} (${error.message})`);
    }
    await delay(250);
  }
  const routes = [];
  for (const [start, page] of pages) {
    const queue = [[start, [page.title]]];
    const seen = new Set([start]);
    const options = [];
    for (let index = 0; index < queue.length; index += 1) {
      const [node, path] = queue[index];
      if (path.length > 8) continue;
      for (const link of pages.get(node).links) {
        const next = aliases.get(key(link));
        if (!next || seen.has(next)) continue;
        seen.add(next);
        const nextPath = [...path, link];
        options.push({ start: page.title, goal: pages.get(next).title, path: nextPath });
        queue.push([next, nextPath]);
      }
    }
    const longer = options.filter((route) => route.path.length >= 3);
    const choices = longer.length ? longer : options;
    if (choices.length) routes.push(choices[routes.length % choices.length]);
  }
  if (routes.length < 5) throw new Error(`Too few verified routes for ${wiki.id}: ${routes.length}`);
  output[wiki.id] = routes;
  console.log(`${wiki.id}: ${routes.length} routes`);
}
await writeFile(new URL('../shared/extraDailyRoutes.js', import.meta.url),
  `// Generated from live wiki links.\nexport const extraDailyRoutes = ${JSON.stringify(output, null, 2)};\n`);
