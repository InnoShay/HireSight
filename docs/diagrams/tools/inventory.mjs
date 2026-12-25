// Lists what the code and config contain, straight from the files. No dependencies.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');

export function scan() {
  const files = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8' })
    .split('\0').filter((f) => f && !f.startsWith('docs/'));
  const source = files.filter((f) => /^(app|lib|firebase)\/.*\.(js|jsx|ts|tsx)$/.test(f));
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const out = { route: new Set(), screen: new Set(), component: new Set(), collection: new Set(), env: new Set(), dep: new Set(), host: new Set(), job: new Set(), module: new Set() };

  for (const f of source) {
    const text = read(f);
    let m = f.match(/^app(\/api\/[^]+)\/route\.[jt]s$/);
    if (m) for (const [, verb] of text.matchAll(/export\s+(?:const|async function|function)\s+(GET|POST|PUT|PATCH|DELETE)\b/g)) out.route.add(`${verb} ${m[1]}`);
    m = f.match(/^app(.*)\/page\.[jt]sx?$/);
    if (m) out.screen.add(m[1] || '/');
    m = f.match(/^app\/components\/(.+)\.[jt]sx?$/);
    if (m) out.component.add(m[1]);
    if (/^(lib|firebase)\//.test(f)) out.module.add(f);
    for (const [, name] of text.matchAll(/\b(?:collection|doc)\(\s*db\s*,\s*["'`]([\w-]+)["'`]/g)) out.collection.add(name);
    for (const [, name] of text.matchAll(/process\.env\.([A-Z0-9_]+)/g)) out.env.add(name);
    for (const [, host] of text.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)) out.host.add(host.toLowerCase());
  }
  const pkg = JSON.parse(read('package.json'));
  for (const d of Object.keys(pkg.dependencies ?? {})) out.dep.add(d);
  // Schedulers and pipelines would show up as these files.
  for (const f of files) if (/(^|\/)(vercel\.json|\.github\/workflows\/.+|Dockerfile|firestore\.rules|storage\.rules|middleware\.[jt]s)$/.test(f)) out.job.add(f);

  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v].sort()]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = scan();
  writeFileSync(join(here, '..', 'model', 'inventory.json'), JSON.stringify(found, null, 1) + '\n');
  console.log(Object.entries(found).map(([k, v]) => `${k} ${v.length}`).join(' · '));
  console.log('hosts:', found.host.join(', '));
  console.log('components:', found.component.join(', '));
  console.log('pipeline files:', found.job.join(', ') || 'none');
}
