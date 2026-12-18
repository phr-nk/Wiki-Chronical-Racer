// Ten seconds has the same weight as one click.
export function calculateScore(clicks, elapsedMs) {
  return Math.round(100000 / (1 + clicks + elapsedMs / 10000));
}

export function formatElapsed(milliseconds = 0) {
  const tenths = Math.floor(Math.max(0, milliseconds) / 100);
  const seconds = Math.floor(tenths / 10);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const pad = (value) => String(value).padStart(2, '0');
  return `${hours ? `${pad(hours)}:` : ''}${pad(minutes % 60)}:${pad(seconds % 60)}.${tenths % 10}`;
}
