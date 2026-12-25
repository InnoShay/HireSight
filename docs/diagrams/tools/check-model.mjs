// Fails when the model disagrees with the code: missing evidence, dangling ids,
// inventory items that nothing models, or stories that point at nothing.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { scan } from './inventory.mjs';

const atlas = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(atlas, '..', '..');
const load = (p) => JSON.parse(readFileSync(join(atlas, p), 'utf8'));
const elements = load('model/elements.json').elements;
const relations = load('model/relations.json').relations;
const ignored = load('model/ignored.json');
const errors = [];
const STATUS = ['built', 'partial', 'planned', 'proposed'];

const ids = new Set();
for (const e of [...elements, ...relations]) {
  if (!e.id) errors.push('item without id');
  if (ids.has(e.id)) errors.push(`duplicate id ${e.id}`);
  ids.add(e.id);
  if (!STATUS.includes(e.status)) errors.push(`${e.id}: missing or unknown status`);
  if (!e.evidence?.length) errors.push(`${e.id}: no evidence`);
  for (const { file, symbol } of e.evidence ?? []) {
    const path = join(root, file);
    if (!existsSync(path)) errors.push(`${e.id}: missing file ${file}`);
    else if (!readFileSync(path, 'utf8').includes(symbol)) errors.push(`${e.id}: "${symbol}" not found in ${file}`);
  }
}
const nodes = new Set(elements.map((e) => e.id));
for (const [group, rows] of Object.entries(load('model/facts.json'))) {
  for (const [i, row] of rows.entries()) {
    if (row.ref && !nodes.has(row.ref)) errors.push(`facts ${group} ${i + 1}: unknown element ${row.ref}`);
    for (const { file, symbol } of row.evidence) {
      if (!existsSync(join(root, file)) || !readFileSync(join(root, file), 'utf8').includes(symbol)) errors.push(`facts ${group} ${i + 1}: "${symbol}" not found in ${file}`);
    }
  }
}
for (const r of relations) for (const end of [r.from, r.to]) if (!nodes.has(end)) errors.push(`${r.id}: unknown end ${end}`);

const found = scan();
const inventory = new Set(Object.entries(found).flatMap(([kind, list]) => list.map((v) => `${kind}:${v}`)));
const covered = new Set(elements.flatMap((e) => e.covers ?? []));
for (const item of inventory) if (!covered.has(item) && !ignored[item]) errors.push(`in the code but not in the model: ${item}`);
for (const item of covered) if (!inventory.has(item)) errors.push(`in the model but not in the code: ${item}`);
if (JSON.stringify(found) !== JSON.stringify(load('model/inventory.json'))) errors.push('model/inventory.json is stale: run tools/inventory.mjs');

const relationIds = new Set(relations.map((r) => r.id));
let steps = 0;
for (const name of readdirSync(join(atlas, 'stories')).filter((f) => f.endsWith('.json'))) {
  const story = load(`stories/${name}`);
  for (const [c, chapter] of story.chapters.entries()) {
    for (const [s, step] of chapter.steps.entries()) {
      const at = `${name} ${c + 1}.${s + 1}`;
      steps += 1;
      for (const id of [...(step.focus ?? []), ...(step.reveal ?? [])]) if (!nodes.has(id)) errors.push(`${at}: unknown element ${id}`);
      for (const p of step.packets ?? []) if (!relationIds.has(p.edge)) errors.push(`${at}: unknown route ${p.edge}`);
      const words = step.caption.trim().split(/\s+/).length;
      if (words > 25) errors.push(`${at}: caption has ${words} words`);
    }
  }
}

if (errors.length) {
  console.error(`MODEL CHECK FAILED (${errors.length})\n - ${errors.join('\n - ')}`);
  process.exit(1);
}
console.log(`MODEL CHECK PASSED: ${elements.length} elements, ${relations.length} relations, ${inventory.size} inventory items all accounted for (${Object.keys(ignored).length} explained as ignored), ${steps} story steps.`);
