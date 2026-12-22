// 端到端测试：在临时 Chrome 里加载扩展，用虚构成绩模拟 maimai DX NET，走完整流程。
// 不会访问真实官网；定数与曲绘会从 arcade-songs 实际下载。
// 用法：npm run test:e2e   （可用 CHROME_PATH 指定浏览器；截图写到 output/）
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chartRating } from '../src/lib/rating.js';

const ROOT = resolve(import.meta.dirname, '..');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const REGIONS = [
  { region: 'intl', host: 'maimaidx-eng.com', hasTargets: true },
  { region: 'jp', host: 'maimaidx.jp', hasTargets: false }, // 日服免费课程看不到 Rating 名单
];
const only = process.argv[2]; // 只测一个服：node tests/e2e.js jp
const DIFFICULTIES = ['basic', 'advanced', 'expert', 'master', 'remaster'];
const data = await (await fetch('https://dp4p6x0xfi5o9.cloudfront.net/maimai/data.json')).json();

// ---- 虚构成绩：新旧曲各取一批，五个难度都有，数量多于 50 ----
function fakeCharts(region) {
  const sheets = data.songs.flatMap((song) =>
    song.sheets
      .filter((s) => s.type !== 'utage' && s.regions[region] && song.title !== 'Link')
      .filter((s) => !s.regionOverrides[region]?.level || s.regionOverrides[region].internalLevel)
      .map((s) => ({ ...s, ...s.regionOverrides[region], title: song.title }))
      .filter((s) => s.internalLevel),
  );
  const released = data.versions.map((v) => v.version).filter((v) => sheets.some((s) => s.version === v));
  const recent = released.slice(-2);
  const pick = (isNew, difficulty, [min, max], count) => {
    const pool = sheets.filter(
      (s) => recent.includes(s.version) === isNew && s.difficulty === difficulty &&
        s.internalLevelValue >= min && s.internalLevelValue <= max,
    );
    const step = Math.max(1, Math.floor(pool.length / count));
    return pool.filter((_, i) => i % step === 0).slice(0, count).map((s) => ({ ...s, isNew }));
  };
  return [
    ...pick(true, 'master', [12, 13], 10), ...pick(true, 'expert', [10, 12], 8), ...pick(true, 'advanced', [7, 9], 5),
    ...pick(false, 'remaster', [12, 13.5], 8), ...pick(false, 'master', [11.5, 13], 14),
    ...pick(false, 'expert', [10, 12.5], 12), ...pick(false, 'advanced', [8, 10], 8), ...pick(false, 'basic', [6, 8], 4),
  ].map((s, i) => ({
    ...s,
    achievement: (101 - ((i * 7) % 60) * 0.05).toFixed(4),
    sync: ['sync', 'fs', 'fsp', 'fdx', 'fdxp', 'back'][i % 6],
    fc: i % 60 === 0 ? 'app' : ['ap', 'fcp', 'fc', 'back'][i % 4],
  }));
}

const ratingOf = (c) => chartRating(c.internalLevelValue, Number(c.achievement), c.fc);
const best = (charts, isNew) =>
  charts.filter((c) => c.isNew === isNew).sort((a, b) => ratingOf(b) - ratingOf(a)).slice(0, isNew ? 15 : 35);
const expectedRating = (charts) =>
  [...best(charts, true), ...best(charts, false)].reduce((sum, c) => sum + ratingOf(c), 0);

// ---- 模拟页面（结构与官网一致）----
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const img = (name) => `<img src="/maimai-mobile/img/${name}.png?ver=1.0">`;
const page = (body) => `<!doctype html><meta charset="utf-8"><body>${body}</body>`;
const row = (c, i) =>
  `<div><div><form>${img(`diff_${c.difficulty}`)}<div class="music_lv_block">${c.level}</div>` +
  `<div class="music_name_block">${escape(c.title)}</div><div class="music_score_block">${c.achievement}%</div>` +
  `<div class="music_score_block">${img('deluxscore')} 2,${100 + i * 5} / 2,400</div>` +
  `${['sync', 'fc'].map((k) => img(`music_icon_${c[k]}`)).join('')}${img('music_icon_sss')}</form></div>` +
  `${img(c.type === 'dx' ? 'music_dx' : 'music_standard')}</div>`;
const target = (c) =>
  `<div><form>${img(`diff_${c.difficulty}`)}${img(c.type === 'dx' ? 'music_dx' : 'music_standard')}` +
  `<div class="music_lv_block">${c.level}</div><div class="music_name_block">${escape(c.title)}</div>` +
  `<div class="music_score_block">${c.achievement}%</div></form></div>`;
const heading = (title) => `<div class="screw_block">${title}</div>`;
const unplayed =
  `<div><div><form>${img('diff_basic')}<div class="music_lv_block">1</div><div class="music_name_block">unplayed</div></form></div>${img('music_dx')}</div>`;

function respond(charts, hasTargets, url) {
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/maimai-mobile/home/') {
    return page(`<div class="name_block">ＤＥＭＯ</div><div class="rating_block">${expectedRating(charts)}</div>`);
  }
  if (pathname === '/maimai-mobile/home/ratingTargetMusic/' && hasTargets) {
    return page(
      heading('New') + best(charts, true).map(target).join('') +
        heading('Others') + best(charts, false).map(target).join('') +
        heading('Selection(New)') + target(charts[0]) + heading('Selection(Others)') + target(charts.at(-1)),
    );
  }
  if (pathname === '/maimai-mobile/record/musicGenre/search/') {
    const difficulty = DIFFICULTIES[searchParams.get('diff')];
    return page(unplayed + charts.filter((c) => c.difficulty === difficulty).map(row).join(''));
  }
  return null;
}

// ---- 最小 CDP 客户端（pipe 方式，加载扩展需要）----
const profile = await mkdtemp(join(tmpdir(), 'b50-e2e-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
  '--no-first-run', '--window-size=1300,900', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
const pending = new Map();
const listeners = [];
let nextId = 0;
let buffer = '';
chrome.stdio[4].setEncoding('utf8').on('data', (chunk) => {
  const parts = (buffer + chunk).split('\0');
  buffer = parts.pop();
  for (const message of parts.map((p) => JSON.parse(p))) {
    if (!message.id) listeners.forEach((l) => l(message));
    else {
      const { resolve: ok, reject } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? reject(new Error(message.error.message)) : ok(message.result);
    }
  }
});
const send = (method, params = {}, sessionId) =>
  new Promise((ok, reject) => {
    pending.set(++nextId, { resolve: ok, reject });
    chrome.stdio[3].write(`${JSON.stringify({ id: nextId, method, params, sessionId })}\0`);
  });
const attach = async (targetId) =>
  (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
const evaluate = async (sessionId, expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (label, check, timeout = 60_000) => {
  for (const end = Date.now() + timeout; Date.now() < end; ) {
    const value = await check();
    if (value) return value;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`等待超时：${label}`);
};

async function run({ region, host, hasTargets }) {
  const charts = fakeCharts(region);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const site = await attach(targetId);
  listeners.push(({ method, params, sessionId }) => {
    if (method !== 'Fetch.requestPaused' || sessionId !== site) return;
    const body = respond(charts, hasTargets, params.request.url);
    send('Fetch.fulfillRequest', {
      requestId: params.requestId,
      responseCode: body ? 200 : 404,
      responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
      body: Buffer.from(body ?? '').toString('base64'),
    }, site).catch(() => {});
  });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, site);
  await send('Page.navigate', { url: `https://${host}/maimai-mobile/home/` }, site);

  const button = `document.querySelector('#b50-generator')?.shadowRoot.querySelector('button')`;
  await waitFor('页面按钮', () => evaluate(site, `!!${button}`));
  assert.equal(await evaluate(site, `${button}.textContent`), 'B50');
  await evaluate(site, `${button}.click()`);

  const target = await waitFor('结果页', async () =>
    (await send('Target.getTargets')).targetInfos.find((t) => t.url.endsWith('/src/result.html')),
  );
  const result = await attach(target.targetId);
  const status = () => evaluate(result, `document.getElementById('status')?.textContent`);
  const finished = await waitFor('出图', async () => {
    const value = await status();
    return /Done|wrong|Could not/.test(value) && value;
  });
  const warnings = await evaluate(result, `[...document.querySelectorAll('#warnings li')].map((e) => e.textContent)`);
  const source = await evaluate(result, `chrome.storage.session.get('b50').then((v) => v.b50.source)`);
  console.log(region, source, finished, warnings);
  assert.equal(source, hasTargets ? 'official' : 'calculated');
  assert.match(finished, /matches maimai DX NET/); // 默认英文，且总分一致
  assert.deepEqual(warnings, []);
  assert.match(
    await evaluate(result, `document.getElementById('source').textContent`),
    hasTargets ? /official/ : /calculated/,
  );

  const save = async (name) => {
    const png = await evaluate(result, `document.getElementById('canvas').toDataURL('image/png').split(',')[1]`);
    await writeFile(join(ROOT, `output/${name}.png`), Buffer.from(png, 'base64'));
    return png;
  };
  const english = await save(`demo-${region}-en`);
  const shot = await send('Page.captureScreenshot', {}, result);
  await writeFile(join(ROOT, `output/result-page-${region}.png`), Buffer.from(shot.data, 'base64'));

  // 切换语言：状态、按钮和图片都应更新，并记住选择
  const switchTo = (code) =>
    evaluate(result, `(() => { const s = document.getElementById('language'); s.value = '${code}'; s.dispatchEvent(new Event('change')); })()`);
  await switchTo('ja');
  assert.match(await status(), /一致しました/);
  assert.equal(await evaluate(result, `document.getElementById('save-png').textContent`), 'PNG を保存');
  assert.notEqual(await save(`demo-${region}-ja`), english);
  await waitFor('保存语言', () => evaluate(result, `chrome.storage.local.get('language').then((v) => v.language === 'ja')`));
  if (region === 'intl') {
    const url = target.url.replace('result.html', 'popup.html');
    const popup = await attach((await send('Target.createTarget', { url })).targetId);
    await waitFor('弹窗语言', () => evaluate(popup, `document.querySelector('a')?.textContent === '海外版'`));
    const popupShot = await send('Page.captureScreenshot', { clip: { x: 0, y: 0, width: 282, height: 260, scale: 2 } }, popup);
    await writeFile(join(ROOT, 'output/popup.png'), Buffer.from(popupShot.data, 'base64'));
    await runDemo(popup);
  }
  await switchTo('en');
  await waitFor('还原语言', () => evaluate(result, `chrome.storage.local.get('language').then((v) => v.language === 'en')`));
  await send('Target.closeTarget', { targetId: target.targetId });
}

/** 在弹窗里输入 15325 打开 demo，检查出图、JPEG 下载和复制。 */
async function runDemo(popup) {
  for (const key of '15325') {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, text: key }, popup);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key }, popup);
  }
  const { targetId } = await waitFor('demo 页', async () =>
    (await send('Target.getTargets')).targetInfos.find((t) => t.url.endsWith('/src/result.html#15325')),
  );
  const demo = await attach(targetId);
  const read = (expression) => evaluate(demo, expression);
  await waitFor('demo 出图', () => read(`document.getElementById('save-jpeg')?.disabled === false`));
  assert.match(await read(`document.getElementById('status').textContent`), /15325/);
  assert.equal(await read(`document.querySelectorAll('#warnings li').length`), 0); // 曲绘也全部下载成功
  assert.equal(await read(`document.getElementById('source').hidden`), true);

  const saved = await read(`(async () => {
    const original = HTMLAnchorElement.prototype.click;
    try {
      const file = await new Promise((ok) => {
        HTMLAnchorElement.prototype.click = function () { ok({ name: this.download, url: this.href }); };
        document.getElementById('save-jpeg').click();
      });
      const blob = await (await fetch(file.url)).blob();
      return { name: file.name, type: blob.type, size: blob.size };
    } finally { HTMLAnchorElement.prototype.click = original; }
  })()`);
  console.log('demo', saved);
  assert.equal(saved.name, 'maimai_b50_demo_15325.jpg');
  assert.equal(saved.type, 'image/jpeg');

  // 剪贴板写入需要页面有焦点和用户手势；这里替换 write，避免覆盖本机剪贴板
  const copied = await read(`(async () => {
    let item;
    navigator.clipboard.write = async ([value]) => { item = value; await value.getType('image/png'); };
    document.getElementById('copy').click();
    while (!item) await new Promise((r) => setTimeout(r, 50));
    return (await item.getType('image/png')).type;
  })()`);
  assert.equal(copied, 'image/png');
  const shot = await send('Page.captureScreenshot', {}, demo);
  await writeFile(join(ROOT, 'output/result-page-demo.png'), Buffer.from(shot.data, 'base64'));
  await send('Target.closeTarget', { targetId });
}

try {
  await mkdir(join(ROOT, 'output'), { recursive: true });
  await send('Extensions.loadUnpacked', { path: ROOT });
  for (const region of REGIONS) if (!only || region.region === only) await run(region);
  console.log('e2e 通过，截图在 output/');
} finally {
  const exited = new Promise((r) => chrome.once('exit', r));
  chrome.kill();
  await exited;
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
