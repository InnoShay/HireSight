// Exports from the built Atlas into exports/ (not committed):
// SVG and PNG per plate, a PDF handbook, a filmstrip per story, and a video of the grand tour.
//   npm run export              everything
//   npm run export -- --no-video
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

const atlas = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(atlas, 'exports');
for (const d of ['svg', 'png', 'filmstrips']) mkdirSync(join(out, d), { recursive: true });
const url = pathToFileURL(join(atlas, 'index.html')).href;
const size = { width: 1440, height: 900 };
const browser = await chromium.launch();
const open = async (options = {}) => {
  const page = await browser.newPage({ viewport: size, reducedMotion: 'reduce', ...options });
  await page.goto(url);
  await page.waitForSelector('body[data-ready]');
  return page;
};
const page = await open();
const { views, stories } = await page.evaluate(() => ({ views: window.ATLAS.views.map((v) => ({ id: v.id, plate: v.plate, title: v.title, question: v.question })), stories: window.ATLAS.stories }));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const shot = async () => (await page.screenshot()).toString('base64');

const sheets = [];
for (const v of views) {
  const name = `${String(v.plate).padStart(2, '0')}-${v.id}`;
  await page.evaluate((id) => window.atlas.go({ view: id }), v.id);
  await page.waitForTimeout(150);
  writeFileSync(join(out, 'svg', `${name}.svg`), await page.evaluate(() => window.atlas.tools.plateSVG()));
  const png = await page.screenshot({ path: join(out, 'png', `${name}.png`) });
  sheets.push(`<section><img src="data:image/png;base64,${png.toString('base64')}"></section>`);
}
for (const s of stories) {
  const frames = [];
  const n = s.chapters.reduce((a, c) => a + c.steps.length + 1, 0);
  for (let i = 1; i <= n; i += 1) {
    await page.evaluate(([id, step]) => window.atlas.go({ story: id, step }), [s.id, i]);
    await page.waitForTimeout(150);
    frames.push(`<figure><img src="data:image/png;base64,${await shot()}"><figcaption>${i}. ${esc(await page.evaluate(() => document.querySelector('#caption').textContent || document.querySelector('#chapter h2')?.textContent || ''))}</figcaption></figure>`);
  }
  const strip = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await strip.setContent(`<style>body{margin:0;padding:24px;background:#0C0B0A;color:#F1EBDF;font:14px sans-serif;display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}img{width:100%;border:1px solid #302B23}</style>${frames.join('')}`);
  await strip.screenshot({ path: join(out, 'filmstrips', `${s.id}.png`), fullPage: true });
  await strip.close();
  const captions = s.chapters.map((c) => `<h2>${esc(c.title)}</h2><ol>${c.steps.map((t) => `<li>${esc(t.caption)}</li>`).join('')}</ol>`).join('');
  sheets.push(`<article><h1>${esc(s.title)}</h1>${captions}</article>`);
}
const book = await browser.newPage();
await book.setContent(`<style>@page{size:A4 landscape;margin:0}body{margin:0;font:14px/1.5 sans-serif;color:#171512}section{break-after:page;height:100vh}section img{width:100%;height:100%;object-fit:contain;background:#0C0B0A}article{break-before:page;padding:48px}</style>${sheets.join('')}`);
await book.pdf({ path: join(out, 'handbook.pdf'), preferCSSPageSize: true, printBackground: true });
await page.close();

if (!process.argv.includes('--no-video')) {
  const raw = join(out, 'raw');
  const film = await open({ reducedMotion: 'no-preference', recordVideo: { dir: raw, size } });
  const tour = stories.find((s) => s.id === 'tour');
  const n = tour.chapters.reduce((a, c) => a + c.steps.length + 1, 0);
  for (let i = 1; i <= n; i += 1) {
    await film.evaluate((step) => window.atlas.go({ story: 'tour', step }), i);
    await film.waitForTimeout(6500);
  }
  const video = film.video();
  await film.close();
  const webm = await video.path();
  try {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', join(out, 'grand-tour.mp4')]);
    rmSync(raw, { recursive: true, force: true });
  } catch (e) {
    console.warn(`No MP4 (${e.message.split('\n')[0]}). The recording is at ${webm}`);
  }
}
await browser.close();
console.log(`Exported ${views.length} plates and ${stories.length} stories to ${out}`);
