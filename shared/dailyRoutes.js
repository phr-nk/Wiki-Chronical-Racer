// Curated from links on the public A Wiki of Ice and Fire articles.
// The wiki can deny server API requests, so these routes are checked against
// the public article links when the pool is maintained.
const links = {
  'House Stark': ['Jon Snow'],
  'Winterfell': ['Robb Stark', 'Sansa Stark', 'Tyrion Lannister', 'Eddard Stark'],
  'Jon Snow': ['Eddard Stark', 'House Stark', 'Winterfell', 'Robb Stark', 'Castle Black', 'Tyrion Lannister'],
  'Robb Stark': ['Eddard Stark', 'House Stark', 'Jon Snow', 'Winterfell', 'Bran Stark', 'Sansa Stark'],
  'Eddard Stark': ['House Stark', 'Winterfell', 'Robb Stark', 'Jon Snow', 'Sansa Stark', 'Arya Stark', 'Bran Stark'],
};

export const dailyRoutes = Object.entries(links).flatMap(([start, destinations]) =>
  destinations.flatMap((middle) => (links[middle] || [])
    .filter((goal) => goal !== start && !destinations.includes(goal))
    .map((goal) => ({ start, goal, path: [start, middle, goal] }))));
