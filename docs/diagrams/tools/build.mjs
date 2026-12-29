// Builds the self-contained Atlas. `--verify` records today's evidence hashes.
// `--overlay <dir>` adds private material and writes the internal edition there.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const atlas = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(atlas, '..', '..');
const read = (p) => readFileSync(join(atlas, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const args = process.argv.slice(2);
const overlayDir = args.includes('--overlay') ? resolve(args[args.indexOf('--overlay') + 1]) : null;

execFileSync(process.execPath, [join(atlas, 'tools/check-model.mjs')], { stdio: 'inherit' });

const elements = json('model/elements.json').elements;
const relations = json('model/relations.json').relations;
const storyOrder = ['tour', 'pitch', 'onboarding'];
let stories = readdirSync(join(atlas, 'stories')).filter((f) => f.endsWith('.json')).map((f) => json(`stories/${f}`))
  .sort((a, b) => ((storyOrder.indexOf(a.id) + 1 || 99) - (storyOrder.indexOf(b.id) + 1 || 99)) || a.id.localeCompare(b.id));
let views = (await import(pathToFileURL(join(atlas, 'views/index.mjs')))).default({ elements, relations });

/* staleness: hash every evidence file */
const hash = (file) => createHash('sha256').update(readFileSync(join(root, file))).digest('hex').slice(0, 16);
const files = [...new Set([...elements, ...relations].flatMap((e) => e.evidence.map((v) => v.file)))].sort();
if (args.includes('--verify')) {
  const commit = execFileSync('git', ['-C', root, 'log', '-1', '--format=%h', '--', 'app', 'lib', 'firebase', 'package.json'], { encoding: 'utf8' }).trim();
  writeFileSync(join(atlas, 'model/verified.json'), JSON.stringify({ commit, date: new Date().toISOString().slice(0, 10), files: Object.fromEntries(files.map((f) => [f, hash(f)])) }, null, 1) + '\n');
}
const verified = json('model/verified.json');
const changed = new Set(files.filter((f) => verified.files[f] !== hash(f)));
const stale = [...elements, ...relations].filter((e) => e.evidence.some((v) => changed.has(v.file))).map((e) => e.id);
if (stale.length) console.warn(`STALE: ${stale.length} items have changed evidence: ${[...changed].join(', ')}`);

/* every story step must point at a plate that draws what it names */
const errors = [];
/* a story ships once every plate it names exists; --complete requires all of them */
const complete = args.includes('--complete');
const ready = (s) => s.chapters.every((c) => c.steps.every((t) => views.some((v) => v.id === t.view)));
const skipped = stories.filter((s) => !ready(s)).map((s) => s.id);
if (complete && skipped.length) errors.push(`stories without all their plates: ${skipped.join(', ')}`);
stories = stories.filter(ready);
for (const s of stories) for (const c of s.chapters) for (const step of c.steps) {
  const v = views.find((x) => x.id === step.view);
  if (!v) { errors.push(`${s.id}: no plate ${step.view}`); continue; }
  const drawn = new Set([...(v.nodes || []).map((n) => n[0]), ...(v.lanes || []), ...(v.rows || []).map((r) => r[0]), ...(v.stations || []).map((s) => s[0]), ...(v.screens || []).map((s) => s[0])]);
  for (const id of [...step.focus, ...(step.reveal || [])]) if (!drawn.has(id)) errors.push(`${s.id}: ${step.view} does not draw ${id}`);
  const edges = new Set([...(v.routes || []).map((r) => r.rel), ...(v.messages || []).map((m) => m[4])]);
  for (const p of step.packets || []) if (!edges.has(p.edge)) errors.push(`${s.id}: ${step.view} has no route ${p.edge}`);
}
const ids = new Set(elements.map((e) => e.id));
for (const v of views) for (const n of [...(v.nodes || []).map((x) => x[0]), ...(v.lanes || []), ...(v.stations || []).map((s) => s[0]), ...(v.screens || []).map((s) => s[0]), ...[...(v.externals || []), ...(v.parts || [])].map((s) => s[0]), ...(v.floors || []).flatMap((f) => f[1].map((s) => s[0]))]) if (!ids.has(n)) errors.push(`${v.id}: unknown element ${n}`);
/* every modelled thing appears on some plate */
const shown = new Set(views.flatMap((v) => [...(v.nodes || []).map((n) => n[0]), ...(v.lanes || []), ...(v.rows || []).map((r) => r[0]), ...(v.stations || []).map((s) => s[0]), ...(v.screens || []).map((s) => s[0])]));
const unshown = elements.filter((e) => !shown.has(e.id)).map((e) => e.id);
if (complete && unshown.length) errors.push(`not on any plate: ${unshown.join(', ')}`);
if (errors.length) { console.error(`BUILD FAILED\n - ${[...new Set(errors)].join('\n - ')}`); process.exit(1); }

const font = (family, weight) => {
  const file = join(atlas, `node_modules/@fontsource/${family}/files/${family}-latin-${weight}-normal.woff2`);
  const name = family.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ').replace('Ibm', 'IBM');
  return `@font-face{font-family:'${name}';font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(file).toString('base64')}) format('woff2')}`;
};
const fonts = [['cormorant-garamond', 500], ['cormorant-garamond', 600], ['hanken-grotesk', 400], ['hanken-grotesk', 500], ['hanken-grotesk', 600], ['ibm-plex-mono', 400]].map(([f, w]) => font(f, w)).join('\n');

function page(data) {
  const payload = JSON.stringify(data).replace(/</g, '\\u003c');
  const shell = read('src/shell.html');
  return shell.replace('/*STYLE*/', () => `${fonts}\n${read('src/tokens.css')}\n${read('src/style.css')}`)
    .replace('/*DATA*/', () => `window.ATLAS=${payload}`).replace('/*ENGINE*/', () => `${read('src/engine.js')}\n${read('src/extras.js')}\n${read('src/canvas.js')}`);
}
const lenses = json('model/lenses.json');
{
  const known = new Set(elements.map((e) => e.id));
  const named = [...lenses.lenses.flatMap((l) => Object.values(l.tags || {}).flat()), ...Object.entries(lenses.impact).flatMap(([k, v]) => [k, ...v.stops, ...v.degrades, ...v.keeps])];
  const bad = named.filter((id) => !known.has(id));
  if (bad.length) { console.error(`BUILD FAILED: lenses name unknown ${bad.join(', ')}`); process.exit(1); }
}
const meta = { commit: verified.commit, verified: verified.date, stale };

/* repository edition: everything that is public */
writeFileSync(join(atlas, 'index.html'), page({ edition: 'repository', elements, relations, views, stories, lenses, meta }));

/* shareable edition: no file paths, no internal material */
const hidden = new Set(elements.filter((e) => e.audience === 'internal').map((e) => e.id));
const paths = /(?:^|[\s(])(?:app|lib|firebase|docs)\/[\w./[\]-]+|[\w-]+\.(?:jsx|tsx|mjs|js|ts)\b(?!\))/;
const clean = (e) => ({ ...e, does: e.plain, evidence: [], covers: [], tech: paths.test(e.tech || '') ? '' : e.tech });
const sViews = views.filter((v) => !v.internal).map((v) => ({
  ...v,
  title: v.shareTitle || v.title,
  // Lists of open defects stay out of the edition for outsiders, as do the two rules rows that are only defects.
  nodes: v.nodes?.filter((n) => !hidden.has(n[0])),
  rows: v.rows?.filter((r) => !hidden.has(r[0]) && !(v.id === 'rules' && ['Score bands', 'Admin figures'].includes(r[1]))),
  routes: v.routes?.filter((r) => { const m = relations.find((x) => x.id === r.rel); return !hidden.has(m?.from) && !hidden.has(m?.to); }),
}));
const sStories = stories.filter((s) => s.audience !== 'engineer').map((s) => ({
  ...s,
  chapters: s.chapters.map((c) => ({ ...c, steps: c.steps.filter((t) => sViews.some((v) => v.id === t.view) && !t.focus.some((f) => hidden.has(f))).map((t) => ({ ...t, notes: paths.test(t.notes || '') ? '' : t.notes })) })).filter((c) => c.steps.length),
}));
for (const view of sViews) if (view.legend) view.legend = view.legend.replace('Zoom in for source files · ', '');
const shareable = page({ edition: 'shareable', elements: elements.filter((e) => !hidden.has(e.id)).map(clean), relations: relations.filter((r) => !hidden.has(r.from) && !hidden.has(r.to)).map((r) => ({ ...r, evidence: [] })), views: sViews, stories: sStories, lenses: { ...lenses, lenses: lenses.lenses.filter((l) => !l.internal) }, meta: { ...meta, stale: [] } });
const data = shareable.slice(shareable.indexOf('window.ATLAS='), shareable.indexOf('/* HireSight Atlas engine'));
const tracked = execFileSync('git', ['-C', root, 'ls-files', 'app', 'lib', 'firebase'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const leaked = tracked.filter((f) => data.includes(f));
if (leaked.length) { console.error(`BUILD FAILED: shareable edition names ${leaked.join(', ')}`); process.exit(1); }
writeFileSync(join(atlas, 'shareable.html'), shareable);

if (overlayDir && existsSync(join(overlayDir, 'overlay.mjs'))) {
  const overlay = (await import(pathToFileURL(join(overlayDir, 'overlay.mjs')))).default({ elements, relations, views, stories });
  writeFileSync(join(overlayDir, 'internal.html'), page({ edition: 'internal', lenses, ...overlay, meta }));
  console.log(`internal edition written to ${join(overlayDir, 'internal.html')}`);
}
console.log(`BUILD PASSED: ${views.length} plates, ${stories.length} stories, ${unshown.length} modelled items not yet on a plate${skipped.length ? `, ${skipped.length} stories waiting for plates` : ''}.`);
