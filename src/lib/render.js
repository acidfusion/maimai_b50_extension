// 用 Canvas 绘制 B50 图片。t 为 i18n.js 的翻译函数。
const SCALE = 1.5;
const WIDTH = 1700;
const MARGIN = 40;
const COLUMNS = 5;
const GAP = 14;
const CARD_W = (WIDTH - MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS;
const CARD_H = 156;
const HEADER_H = 170;
const SECTION_TITLE_H = 60;
const FOOTER_H = 70;
const FONT = '"Hiragino Sans", "PingFang SC", "Noto Sans CJK JP", "Yu Gothic UI", "Microsoft YaHei", sans-serif';

const DIFFICULTY_COLORS = {
  basic: '#4fb84f', advanced: '#f0a020', expert: '#f0525f', master: '#a14be0', remaster: '#e6c8ff',
};
const FC_LABELS = { fc: 'FC', fcp: 'FC+', ap: 'AP', app: 'AP+' };
const SYNC_LABELS = { sync: 'SYNC', fs: 'FS', fsp: 'FS+', fdx: 'FDX', fdxp: 'FDX+' };

const gridHeight = (count) => {
  const rows = Math.ceil(count / COLUMNS);
  return rows ? rows * CARD_H + (rows - 1) * GAP : 0;
};

export function renderB50(canvas, b50, covers, t) {
  const height =
    HEADER_H + FOOTER_H +
    b50.sections.reduce((sum, s) => sum + SECTION_TITLE_H + gridHeight(s.charts.length) + 20, 0);
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'middle';

  const background = ctx.createLinearGradient(0, 0, WIDTH * 0.4, height);
  background.addColorStop(0, '#241a4d');
  background.addColorStop(0.5, '#4b2a78');
  background.addColorStop(1, '#1d3f73');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH, height);

  drawHeader(ctx, b50);
  let y = HEADER_H;
  for (const section of b50.sections) {
    drawSectionTitle(ctx, section, y, t);
    y += SECTION_TITLE_H;
    section.charts.forEach((chart, i) => {
      const x = MARGIN + (i % COLUMNS) * (CARD_W + GAP);
      drawCard(ctx, chart, i + 1, covers.get(chart.cover), x, y + Math.floor(i / COLUMNS) * (CARD_H + GAP));
    });
    y += gridHeight(section.charts.length) + 20;
  }
  write(ctx, t(b50.source === 'demo' ? 'demoCredit' : 'credit'), WIDTH / 2, height - 36, {
    size: 15, align: 'center', color: 'rgb(255 255 255 / .65)',
  });
}

/** 写一段文字并返回宽度；给出 maxWidth 时先缩小字号，仍放不下再截断。 */
function write(ctx, content, x, y, { size, weight = 400, color = '#fff', align = 'left', maxWidth } = {}) {
  const setFont = (px) => (ctx.font = `${weight} ${px}px ${FONT}`);
  setFont(size);
  if (maxWidth) {
    for (let px = size; px > size * 0.7 && ctx.measureText(content).width > maxWidth; ) setFont((px -= 0.5));
    if (ctx.measureText(content).width > maxWidth) {
      const chars = [...content];
      while (chars.length && ctx.measureText(`${chars.join('')}…`).width > maxWidth) chars.pop();
      content = `${chars.join('')}…`;
    }
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(content, x, y);
  return ctx.measureText(content).width;
}

function badge(ctx, label, x, y, color, size = 13) {
  ctx.font = `700 ${size}px ${FONT}`;
  const width = ctx.measureText(label).width + 14;
  const height = size + 8;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y - height / 2, width, height, 8);
  ctx.fill();
  write(ctx, label, x + 7, y + 0.5, { size, weight: 700 });
  return width;
}

function drawHeader(ctx, { region, player, total, scrapedAt }) {
  write(ctx, player.name || 'PLAYER', MARGIN, 72, { size: 46, weight: 700 });
  const date = new Date(scrapedAt).toLocaleDateString('sv-SE'); // YYYY-MM-DD，本地时区
  write(ctx, `${region === 'jp' ? 'maimai でらっくす' : 'maimai DX International'} · ${date}`, MARGIN, 122, { size: 19, color: 'rgb(255 255 255 / .75)' });
  write(ctx, 'DX RATING', WIDTH - MARGIN, 46, { size: 19, align: 'right', color: 'rgb(255 255 255 / .75)' });
  write(ctx, String(player.rating ?? total), WIDTH - MARGIN, 100, {
    size: 68, weight: 700, align: 'right', color: '#ffd95e',
  });
}

function drawSectionTitle(ctx, { key, charts, total }, y, t) {
  write(ctx, t(key), MARGIN, y + 26, { size: 26, weight: 700 });
  if (!charts.length) return;
  const ratings = charts.map((c) => c.rating);
  const average = (total / charts.length).toFixed(1);
  write(ctx, t('summary', { total, average, min: Math.min(...ratings) }), WIDTH - MARGIN, y + 28, {
    size: 18, align: 'right', color: 'rgb(255 255 255 / .8)',
  });
}

function drawCard(ctx, chart, number, cover, x, y) {
  ctx.save();
  ctx.translate(x, y);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, CARD_W, CARD_H, 12);
  ctx.clip();
  ctx.fillStyle = '#2a2140';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  if (cover) {
    ctx.filter = `blur(${9 * SCALE}px)`;
    ctx.drawImage(cover, -20, (CARD_H - CARD_W) / 2 - 20, CARD_W + 40, CARD_W + 40);
    ctx.filter = 'none';
  }
  ctx.fillStyle = 'rgb(20 10 40 / .64)';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = 'rgb(0 0 0 / .45)';
  ctx.fillRect(0, CARD_H - 34, CARD_W, 34);
  ctx.restore();

  if (cover) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(12, 12, 102, 102, 7);
    ctx.clip();
    ctx.drawImage(cover, 12, 12, 102, 102);
    ctx.restore();
  }

  const left = 124;
  write(ctx, chart.title.replace(/\u3000/g, ' ').trim(), left, 25, { size: 16, weight: 700, maxWidth: CARD_W - left - 12 });
  const [whole, fraction] = chart.achievement.toFixed(4).split('.');
  const wholeWidth = write(ctx, whole, left, 58, { size: 31, weight: 700 });
  write(ctx, `.${fraction}%`, left + wholeWidth, 62, { size: 20, weight: 700 });

  let cursor = left + write(ctx, chart.rank, left, 98, {
    size: 21, weight: 700, color: chart.rank === 'SSS+' ? '#ffcf33' : '#ffe9a8',
  }) + 9;
  const fcColor = chart.fc?.startsWith('ap') ? '#d98a00' : '#2f9e57';
  if (chart.fc) cursor += badge(ctx, FC_LABELS[chart.fc], cursor, 98, fcColor) + 6;
  if (chart.sync) badge(ctx, SYNC_LABELS[chart.sync], cursor, 98, '#2b7fd0');

  const footerY = CARD_H - 17;
  cursor = 12 + write(ctx, `#${number}`, 12, footerY, { size: 15, color: 'rgb(255 255 255 / .75)' }) + 8;
  cursor += badge(ctx, chart.kind === 'dx' ? 'DX' : 'STD', cursor, footerY, chart.kind === 'dx' ? '#e87612' : '#3b8eea', 11) + 8;
  const constant = `${chart.constant.toFixed(1)}${chart.issue ? '?' : ''} → `;
  cursor += write(ctx, constant, cursor, footerY, { size: 15 });
  cursor += write(ctx, String(chart.rating), cursor, footerY, { size: 18, weight: 700, color: '#ffd95e' }) + 8;
  if (chart.dxScoreMax) {
    const stars = '✦'.repeat(chart.stars);
    write(ctx, `${stars} ${chart.dxScore}/${chart.dxScoreMax}`, CARD_W - 11, footerY, {
      size: 12, align: 'right', maxWidth: CARD_W - 11 - cursor,
    });
  }

  ctx.strokeStyle = DIFFICULTY_COLORS[chart.difficulty] ?? '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, CARD_W - 3, CARD_H - 3, 11);
  ctx.stroke();
  ctx.restore();
}
