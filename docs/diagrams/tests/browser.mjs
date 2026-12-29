// Opens the built Atlas from disk and measures what is actually on screen.
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

const atlas = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(atlas, 'test-results');
mkdirSync(shots, { recursive: true });
const errors = [];
const sizes = [[1280, 720], [1440, 900], [1920, 1080]];
const browser = await chromium.launch();

/* Runs inside the page: overlaps, lines through boxes, clipped or tiny text. */
function measure(minLabel) {
  const out = [];
  const plate = document.querySelector('#plate');
  // The canvas holds every plate at once (each is measured on its own); here only the text a reader can see must be readable.
  if (plate.querySelector('.atlas-canvas')) {
    const shown = (n) => { for (let e = n; e && e !== plate; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.05) return false; return true; };
    const frame = plate.getBoundingClientRect();
    for (const t of plate.querySelectorAll('text')) {
      const r = t.getBoundingClientRect();
      const size = parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a;
      if (t.textContent.trim() && r.right > frame.left && r.left < frame.right && r.bottom > frame.top && r.top < frame.bottom && size < minLabel && shown(t)) out.push(`text ${size.toFixed(1)}px: "${t.textContent.slice(0, 30)}"`);
    }
    return out;
  }
  const rect = (n) => n.getBoundingClientRect();
  const hit = (a, b, pad = 0) => a.left < b.right - pad && b.left < a.right - pad && a.top < b.bottom - pad && b.top < a.bottom - pad;
  const nodes = [...plate.querySelectorAll('.node')].map((g) => ({ id: g.dataset.id, r: rect(g.querySelector('.body')), g }));
  nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => { if (hit(a.r, b.r, 1)) out.push(`boxes overlap: ${a.id} / ${b.id}`); }));
  const labels = [...plate.querySelectorAll('.route > text')].map((t) => ({ t: t.textContent, r: rect(t) }));
  labels.forEach((a, i) => {
    labels.slice(i + 1).forEach((b) => { if (hit(a.r, b.r, 1)) out.push(`labels overlap: "${a.t}" / "${b.t}"`); });
    nodes.forEach((n) => { if (hit(a.r, n.r, 2)) out.push(`label on box: "${a.t}" / ${n.id}`); });
  });
  for (const route of plate.querySelectorAll('.route')) {
    const path = route.querySelector('path.line');
    const m = path.getScreenCTM();
    const len = path.getTotalLength();
    const ends = (route.dataset.id || '').split('->');
    const crossed = new Set();
    for (let d = 6; d < len - 6; d += 4) {
      const p = path.getPointAtLength(d).matrixTransform(m);
      for (const n of nodes) if (!ends.includes(n.id) && p.x > n.r.left + 2 && p.x < n.r.right - 2 && p.y > n.r.top + 2 && p.y < n.r.bottom - 2) crossed.add(n.id);
    }
    for (const id of crossed) out.push(`line through box: ${route.dataset.id || 'message'} / ${id}`);
  }
  if (document.body.classList.contains('story') && !document.querySelector('#chapter')) {
    const sheetBox = plate.getBoundingClientRect();
    for (const n of nodes) if (hit(n.r, sheetBox) && (n.r.left < sheetBox.left - 1 || n.r.top < sheetBox.top - 1 || n.r.right > sheetBox.right + 1 || n.r.bottom > sheetBox.bottom + 1)) out.push(`camera slices ${n.id}`);
    for (const t of plate.querySelectorAll('.note')) { const r = t.getBoundingClientRect(); if (hit(r, sheetBox) && (r.left < sheetBox.left - 1 || r.right > sheetBox.right + 1 || r.bottom > sheetBox.bottom + 1)) out.push(`footnote clipped: ${t.textContent.slice(0, 30)}`); }
  }
  for (const n of nodes) {
    if (n.g.classList.contains('person') || n.g.classList.contains('station')) continue;
    for (const t of n.g.querySelectorAll('text')) {
      if (getComputedStyle(t.closest('.lod') || t).opacity === '0') continue;
      const r = rect(t);
      if (r.right > n.r.right + 1 || r.bottom > n.r.bottom + 1) out.push(`text leaves its box: ${n.id} "${t.textContent}"`);
    }
  }
  for (const t of plate.querySelectorAll('text')) {
    if (!t.textContent.trim() || t.closest('.lod')) continue;
    const size = parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a;
    if (size < minLabel) out.push(`text ${size.toFixed(1)}px: "${t.textContent.slice(0, 30)}"`);
  }
  const sheet = plate.getBoundingClientRect();
  for (const t of plate.querySelectorAll('text')) {
    const r = rect(t);
    if (!document.body.classList.contains('story') && r.width && (r.left < sheet.left - 2 || r.right > sheet.right + 2 || r.bottom > sheet.bottom + 2)) out.push(`text off the sheet: "${t.textContent.slice(0, 30)}"`);
  }
  return out;
}

for (const file of ['index.html', 'shareable.html']) {
  for (const [width, height] of file === 'index.html' ? sizes : sizes.slice(1, 2)) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${file} console: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`${file} page error: ${e.message}`));
    page.on('request', (r) => { if (!/^(file|data):/.test(r.url())) errors.push(`${file} used the network: ${r.url()}`); });
    const url = pathToFileURL(join(atlas, file)).href;
    const started = Date.now();
    await page.goto(url);
    await page.waitForSelector('body[data-ready]');
    if (Date.now() - started > 2000) errors.push(`${file} took ${Date.now() - started} ms to open`);
    const tag = `${file.replace('.html', '')}-${width}`;
    await page.screenshot({ path: join(shots, `${tag}-cover.png`) });
    const { views, stories } = await page.evaluate(() => ({ views: window.ATLAS.views.map((v) => v.id), stories: window.ATLAS.stories.map((s) => ({ id: s.id, n: s.chapters.reduce((a, c) => a + c.steps.length + 1, 0) })) }));
    for (const theme of ['obsidian', 'ivory']) {
      for (const id of views) {
        await page.evaluate(([v, t]) => { document.documentElement.dataset.theme = t; window.atlas.go({ view: v }); }, [id, theme]);
        await page.waitForTimeout(120);
        for (const e of await page.evaluate(measure, width >= 1440 ? 11 : 9.5)) errors.push(`${file} ${width} ${id}: ${e}`);
        await page.screenshot({ path: join(shots, `${tag}-${theme}-${id}.png`) });
      }
    }
    await page.evaluate(() => { document.documentElement.dataset.theme = 'obsidian'; });
    for (const s of stories) {
      const read = () => page.evaluate(() => JSON.stringify([document.querySelector('#caption').textContent, document.querySelector('#plate').getAttribute('viewBox'), [...document.querySelectorAll('.node.focus, .route.live')].map((n) => n.dataset.id), document.querySelector('.ledger')?.dataset.screen]));
      const forward = [];
      await page.evaluate((id) => window.atlas.go({ story: id, step: 1 }), s.id);
      for (let i = 0; i < s.n; i += 1) {
        if (i) await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(60);
        forward.push(await read());
        for (const e of await page.evaluate(measure, width >= 1440 ? 11 : 9.5)) errors.push(`${file} ${width} ${s.id} step ${i + 1}: ${e}`);
        if (width === 1440 && ['tour', 'flow-rank'].includes(s.id)) await page.screenshot({ path: join(shots, `${tag}-${s.id}-${String(i + 1).padStart(2, '0')}.png`) });
      }
      for (let i = s.n - 2; i >= 0; i -= 1) {
        await page.keyboard.press('ArrowLeft');
        await page.waitForTimeout(60);
        if (await read() !== forward[i]) errors.push(`${file} ${s.id} step ${i + 1} differs going backwards`);
      }
    }
    await page.close();
  }
}
/* interaction: keyboard, dive, folio, search, zoom */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push(`interaction page error: ${e.message}`));
  await page.goto(pathToFileURL(join(atlas, 'index.html')).href);
  await page.waitForSelector('body[data-ready]');
  const expect = async (what, fn) => { try { await page.waitForFunction(fn, null, { timeout: 4000 }); } catch { errors.push(`interaction: ${what}`); } };
  await page.locator('#explore').focus();
  await page.keyboard.press('Enter');
  await expect('cover does not open the map by keyboard', () => location.hash.includes('view='));
  await page.evaluate(() => window.atlas.go({ view: 'containers' }));
  await page.locator('.node[data-id="app.server"]').focus();
  await page.keyboard.press('Enter');
  await expect('Enter does not dive', () => location.hash.includes('view=components-server') && window.atlas.state.view === 'components-server');
  await page.keyboard.press('Escape');
  await expect('Escape does not come back out', () => location.hash.includes('view=containers'));
  await page.goBack();
  await expect('browser back fails', () => location.hash.includes('view=components-server'));
  await page.locator('.node[data-id="api.quickrank"] .name').click();
  await expect('clicking a box opens no folio', () => !document.querySelector('#folio').hidden && location.hash.includes('sel=api.quickrank'));
  await page.screenshot({ path: join(shots, 'folio.png') });
  await page.keyboard.press('Escape');
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('gemini');
  await page.keyboard.press('Enter');
  await expect('search does not fly to a result', () => location.hash.includes('sel=ext.gemini'));
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.atlas.go({ view: 'plug' }));
  await page.locator('.node[data-id="ext.gemini"]').click();
  await expect('pulling the plug marks nothing', () => document.querySelectorAll('.node.degrades').length === 2 && document.querySelectorAll('.node.stops').length === 2 && document.querySelector('.node[data-id="api.quickrank"].keeps'));
  await page.waitForTimeout(1500);
    await page.screenshot({ path: join(shots, 'piece-plug.png') });
  await page.locator('.node[data-id="ext.gemini"]').click();
  await expect('the service does not come back', () => !document.querySelector('.node.offline, .node.degrades'));
  const before = await page.evaluate(() => document.querySelector('#plate').getAttribute('viewBox'));
  await page.mouse.move(700, 300);
  await page.mouse.move(900, 600);
  if (await page.evaluate(() => document.querySelector('#plate').getAttribute('viewBox')) !== before) errors.push('interaction: the plate still follows the mouse after a click');
  for (const id of await page.evaluate(() => Object.keys(window.ATLAS.lenses.impact))) {
    await page.evaluate((off) => window.atlas.go({ view: 'plug', off }), id);
    await page.waitForTimeout(2600);
    await page.screenshot({ path: join(shots, `piece-plug-${id}.png`) });
  }
  for (const id of await page.evaluate(() => window.ATLAS.lenses.lenses.map((l) => l.id))) {
    await page.evaluate((lens) => { window.atlas.state.lens = lens; window.atlas.go({ view: 'exploded' }); window.atlas.route(); }, id);
    await expect(`lens ${id} shows nothing`, () => document.querySelector('.lens') && document.querySelector('#lensbar'));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(shots, `piece-lens-${id}.png`) });
  }
  for (const lens of ['Status', 'Trust']) {
    await page.locator('#more').click();
    await page.locator('.sheet li button', { hasText: lens }).first().click();
    await expect(`the Tools sheet does not switch to the ${lens} lens`, () => document.querySelector('#lensbar') !== null);
    await page.waitForTimeout(200);
    if (!(await page.locator('#lensbar').textContent()).includes(lens)) errors.push(`interaction: lens ${lens} is not the one shown`);
  }
  await page.evaluate(() => { window.atlas.state.lens = null; window.atlas.go({ story: 'flow-contact', step: 0 }); });
  await expect('story does not open on its title card', () => !!document.querySelector('#chapter'));
  await page.mouse.move(900, 450); await page.mouse.down(); await page.mouse.move(600, 450, { steps: 4 }); await page.mouse.up();
  await expect('a swipe does not leave the title card', () => !document.querySelector('#chapter'));
  await page.evaluate(() => window.atlas.go({ view: 'canvas' }));
  await expect('canvas lacks a plate', () => document.querySelectorAll('.tile').length === window.ATLAS.views.length - 1 && document.querySelector('.atlas-canvas.l-far'));
  // Every layer of the canvas, on the smallest laptop width, shows nothing too small to read.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(500);
  for (const w of [null, 7000, 5600, 3000, 2100, 1800, 1200, 700]) {
    await page.evaluate((width) => { if (width) window.atlas.fly([7600 - width / 2, 1300 - width / 4, width, width / 2], 0); else window.atlas.fly(window.atlas.home(), 0); }, w);
    await page.waitForTimeout(450);
    for (const e of (await page.evaluate(measure, 9.5)).slice(0, 4)) errors.push(`canvas at ${w || 'whole'}: ${e}`);
    await page.screenshot({ path: join(shots, `canvas-${w || 'whole'}.png`) });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.atlas.fly(window.atlas.home(), 0));
  const sheet = async (id) => { const r = await page.locator(`.tile[data-id="${id}"] .sheet-of`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const whole = async () => { await page.evaluate(() => window.atlas.go({ view: 'canvas' })); await page.waitForSelector('.tile'); await page.evaluate(() => window.atlas.fly(window.atlas.home(), 0)); await page.waitForTimeout(200); };
  await whole();
  await page.mouse.dblclick(...await sheet('data'));
  await page.waitForTimeout(1300);
  await expect('a double click throws the reader back out', () => !document.querySelector('.atlas-canvas.l-far'));
  await whole();
  await page.mouse.click(...await sheet('data'));
  await page.evaluate(() => window.atlas.go({ view: 'domain' }));
  await page.waitForTimeout(1300);
  await expect('leaving mid-flight blanks the plate', () => document.querySelector('#plate').getAttribute('viewBox').startsWith('-8 -8 '));
  await whole();
  await page.mouse.click(...await sheet('data'));
  await page.waitForTimeout(1300);
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(300);
  const stayed = await page.evaluate(() => document.querySelector('#plate').getAttribute('viewBox'));
  await page.keyboard.press('m');
  await page.keyboard.press('m');
  await page.click('#depth');
  await page.waitForTimeout(1200);
  if (await page.evaluate(() => document.querySelector('#plate').getAttribute('viewBox')) !== stayed) errors.push('interaction: motion or depth moves the canvas');
  await page.click('#depth');
  await page.evaluate(() => window.atlas.go({ view: 'canvas', at: 'data' }));
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.atlas.go({}));
  await page.waitForTimeout(200);
  await page.goBack();
  await page.waitForTimeout(1300);
  await expect('Back to the canvas loses the sheet', () => location.hash.includes('at=data') && document.querySelector('#plate-no').textContent.includes('Data'));
  await whole();
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.waitForTimeout(300);
  await page.mouse.click(...await sheet('data'));
  await page.waitForTimeout(1300);
  await page.mouse.click(720, 330);
  await expect('a sheet cannot be opened in a short window', () => location.hash.startsWith('#view=data'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await whole();
  await page.evaluate(() => window.atlas.fly(window.atlas.home().map((n, i) => (i > 1 ? 1000 / (i === 2 ? 1 : 2) : [7000, 3000][i])), 0));
  await page.evaluate(() => { window.atlas.go({ view: 'canvas', at: 'order' }); });
  await page.waitForTimeout(1300);
  await expect('the ledger shows its hidden states on the canvas', () => [...document.querySelectorAll('.tile[data-id="order"] .dup')].every((n) => getComputedStyle(n).opacity === '0'));
  await page.locator('.tile[data-id="data"]').focus();
  await page.keyboard.press('Enter');
  await expect('canvas does not fly to a sheet', () => document.querySelector('.atlas-canvas.l-near, .atlas-canvas.l-mid') && location.hash.includes('at=data') && document.querySelector('#plate-no').textContent.includes('Data') && document.querySelector('.tile[data-id="data"] .node .name'));
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter');
  await expect('canvas does not open a sheet', () => location.hash === '#view=data' && window.atlas.state.view === 'data');
  await page.keyboard.press('Escape');
  await expect('Escape does not return to the canvas', () => location.hash.includes('view=canvas'));
  await page.evaluate(() => { window.atlas.go({ view: 'exploded', flat: 1 }); });
  await expect('exploded view does not fold', () => window.atlas.state.view === 'exploded' && document.querySelector('#orderbar').textContent === 'Lift apart');
  await page.waitForTimeout(1500);
    await page.screenshot({ path: join(shots, 'piece-flat.png') });
  await page.evaluate(() => window.atlas.go({ view: 'order' }));
  await expect('order plate shows no reasons', () => document.querySelector('.ledger')?.dataset.screen === 'explained');
  await page.getByRole('button', { name: 'Model fails' }).click();
  await expect('order plate does not fail the model', () => document.querySelector('.ledger').dataset.screen === 'failed');
  await page.waitForTimeout(1500);
    await page.screenshot({ path: join(shots, 'piece-order.png') });
  await page.evaluate(() => window.atlas.tools.rideRequest('heartbeat'));
  await expect('ride does not start', () => document.querySelector('.packet.ride'));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(shots, 'piece-ride.png') });
  await page.keyboard.press('Shift');
  await page.evaluate(() => window.atlas.tools.assemble('containers'));
  await expect('assembly does not run', () => document.querySelector('.assemble'));
  await page.keyboard.press('l');
  await page.screenshot({ path: join(shots, 'piece-tools.png') });
  await page.locator('.sheet button', { hasText: 'Trace an action' }).click();
  await page.locator('.sheet li button', { hasText: /rank/i }).first().click();
  await expect('trace lists no files', () => document.querySelectorAll('.hops code').length > 3);
  await page.screenshot({ path: join(shots, 'piece-trace.png') });
  await page.keyboard.press('Escape');
  const xml = await page.evaluate(() => window.atlas.tools.plateSVG());
  if (!xml.startsWith('<svg') || xml.includes('<parsererror')) errors.push('interaction: SVG export is not an SVG');
  await page.evaluate(() => window.atlas.go({ view: 'heartbeat' }));
  await page.waitForTimeout(600);
  const slips = await page.evaluate(() => [...new DOMParser().parseFromString(window.atlas.tools.plateSVG(), 'image/svg+xml').querySelectorAll('.slip')].map((s) => s.getAttribute('style').match(/transform:[^;]+/)?.[0]));
  if (slips.length !== 4 || new Set(slips).size !== 4) errors.push('interaction: exported ledger rows lose their places');
  await page.evaluate(() => window.atlas.tools.startGallery());
  await expect('gallery does not start', () => document.body.classList.contains('gallery'));
  await page.keyboard.press('Shift');
  await expect('gallery does not stop on a key', () => !document.body.classList.contains('gallery'));
  await page.evaluate(() => window.atlas.go({ view: 'containers' }));
  await page.mouse.move(600, 500);
  for (let i = 0; i < 4; i += 1) await page.mouse.wheel(0, -200);
  await expect('zoom does not reveal detail', () => document.querySelector('#plate').classList.contains('near'));
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(shots, 'zoom.png') });
  await page.evaluate(() => window.atlas.go({ story: window.ATLAS.stories[0].id, step: 3 }));
  for (const key of ['s', 'o', 'Escape', '?', 'Escape', 't', 'm', 'r']) await page.keyboard.press(key);
  for (let i = 0; i < 12; i += 1) await page.keyboard.press(i % 3 ? 'ArrowRight' : 'ArrowLeft');
  await expect('story lost after fast keys', () => location.hash.includes('story='));
  await page.close();
}
await browser.close();
const unique = [...new Set(errors)];
if (unique.length) { console.error(`BROWSER TEST FAILED (${unique.length})\n - ${unique.slice(0, 60).join('\n - ')}`); process.exit(1); }
console.log('BROWSER TEST PASSED');
