import { calculateScore, formatElapsed } from '../shared/scoring';

export function createResultImage(run) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Image generation is unavailable.'));

  const background = ctx.createLinearGradient(0, 0, 1200, 630);
  background.addColorStop(0, '#29151e');
  background.addColorStop(.55, '#512433');
  background.addColorStop(1, '#281720');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1200, 630);

  // Fine lines and corner ornaments give the card a printed manuscript finish.
  ctx.strokeStyle = '#b58b50';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 1152, 582);
  ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, 1132, 562);
  for (const [x, y, sx, sy] of [[48, 48, 1, 1], [1152, 48, -1, 1], [48, 582, 1, -1], [1152, 582, -1, -1]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.quadraticCurveTo(0, 0, 38, 0);
    ctx.moveTo(6, 25);
    ctx.quadraticCurveTo(10, 9, 25, 6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#d7b574';
  ctx.font = '32px Georgia, serif';
  ctx.fillText('✦', 600, 82);
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('W I K I  C H R O N I C L E', 600, 123);
  const start = String(run.path[0] || 'Starting page');
  const destination = String(run.goal || 'Destination reached');
  let routeSize = 42;
  do {
    ctx.font = `bold ${routeSize}px Georgia, serif`;
    if (ctx.measureText(start).width <= 460 && ctx.measureText(destination).width <= 460) break;
    routeSize -= 2;
  } while (routeSize > 22);
  const startWidth = Math.min(ctx.measureText(start).width, 460);
  const endWidth = Math.min(ctx.measureText(destination).width, 460);
  const gap = 76;
  const left = (1200 - startWidth - gap - endWidth) / 2;
  const startX = left + startWidth / 2;
  const endX = left + startWidth + gap + endWidth / 2;
  ctx.fillStyle = '#f9e9c7';
  ctx.fillText(start, startX, 218, 460);
  ctx.fillText(destination, endX, 218, 460);
  ctx.fillStyle = '#d7b574';
  ctx.font = '36px Georgia, serif';
  ctx.fillText('→', left + startWidth + gap / 2, 218);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('START', startX, 166);
  ctx.fillText('DESTINATION', endX, 166);
  ctx.beginPath();
  ctx.moveTo(190, 283);
  ctx.lineTo(1010, 283);
  ctx.stroke();

  const clicks = run.path.length - 1;
  const stats = [
    [String(clicks), clicks === 1 ? 'CLICK' : 'CLICKS'],
    [formatElapsed(run.elapsedMs), 'TIME'],
    [calculateScore(clicks, run.elapsedMs).toLocaleString(), 'POINTS'],
  ];
  stats.forEach(([value, label], index) => {
    const x = 260 + index * 340;
    ctx.fillStyle = '#f9e9c7';
    ctx.font = 'bold 47px Georgia, serif';
    ctx.fillText(value, x, 365, 305);
    ctx.fillStyle = '#d7b574';
    ctx.font = '21px Georgia, serif';
    ctx.fillText(label, x, 402);
  });
  const wiki = run.daily?.wikiName || run.wiki?.origin?.replace(/^https?:\/\//, '') || '';
  ctx.fillStyle = '#f0dbaf';
  ctx.font = '25px Georgia, serif';
  ctx.fillText(wiki, 600, 492, 1000);
  ctx.fillStyle = '#d7b574';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('WIKI RACE RESULT', 600, 552);

  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => blob ? resolve(blob) : reject(new Error('Could not create the image.')), 'image/png',
  ));
}
