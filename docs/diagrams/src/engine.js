/* HireSight Atlas engine. Everything shown comes from window.ATLAS (model, views, stories). */
(() => {
  const A = window.ATLAS;
  const NS = 'http://www.w3.org/2000/svg';
  const el = new Map(A.elements.map((e) => [e.id, e]));
  const rel = new Map(A.relations.map((r) => [r.id, r]));
  const views = new Map(A.views.map((v) => [v.id, v]));
  const stories = new Map(A.stories.map((s) => [s.id, s]));
  const $ = (s) => document.querySelector(s);
  const svg = $('#plate');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { view: null, sel: null, story: null, step: 0, motion: !reduced.matches, plain: false, lens: null, auto: false };
  let current = null; // { nodes: Map, routes: Map, packets: [], size }
  let vb = [0, 0, 1320, 640];
  let flight = 0;
  let autoTimer = 0;

  const h = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const html = (tag, attrs = {}, parent) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'text') n.textContent = v;
      else if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
      else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v);
    }
    if (parent) parent.appendChild(n);
    return n;
  };

  const ICONS = {
    person: 'M0 -4a4 4 0 1 0 .01 0M-8 9c1-9 15-9 16 0',
    app: 'M-9 -7h18v14h-18zM-9 -3h18',
    page: 'M-6 -9h9l4 4v14h-13zM3 -9v4h4',
    component: 'M-7 -7h6v6h-6zM1 1h6v6h-6zM1 -7h6v6h-6zM-7 1h6v6h-6z',
    endpoint: 'M-9 0h12M-1 -5l5 5-5 5M7 -8v16',
    store: 'M-8 -6h16M-8 0h16M-8 6h16M-8 -6v12M8 -6v12',
    external: 'M-8 8l16-16M0 -8h8v8M-8 -2v10h10',
    rule: 'M0 -9l9 9-9 9-9-9z',
    module: 'M0 -9l8 4.5v9l-8 4.5-8-4.5v-9zM-8 -4.5l8 4.5 8-4.5M0 0v9',
    config: 'M-7 -5h14M-7 5h14M-2 -8v6M3 2v6',
    system: 'M0 -9a9 9 0 1 0 .01 0M-4 0h8M0 -4v8',
    debt: 'M-8 -8l16 16M8 -8l-16 16',
    gap: 'M-8 -8h16v16h-16z',
  };

  /* ---------- drawing ---------- */
  function wrap(textNode, words, width, x, lineHeight, maxLines) {
    let line = [];
    let span = h('tspan', { x }, textNode);
    let lines = 1;
    for (const word of words.split(/\s+/)) {
      line.push(word);
      span.textContent = line.join(' ');
      if (span.getComputedTextLength() > width && line.length > 1 && lines < maxLines) {
        line.pop();
        span.textContent = line.join(' ');
        line = [word];
        span = h('tspan', { x, dy: lineHeight }, textNode);
        span.textContent = word;
        lines += 1;
      }
    }
    return lines;
  }

  function drawNode(layer, spec, i) {
    const [id, x, y, w, hh, opt = {}] = spec;
    const e = el.get(id);
    if (!e) return null;
    const g = h('g', { class: `node ${e.kind} ${e.status}`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${e.name}. ${e.kind}. ${e.status}. ${e.plain}`, style: `--i:${i}` }, layer);
    const perim = 2 * (w + hh);
    g.style.setProperty('--half', `${w + hh / 2} 0 ${Array(40).fill('6 5').join(' ')} ${perim}`);
    if (e.kind === 'person') {
      // A medallion with the name beneath; routes meet the circle.
      const r = hh >= 72 ? 36 : 21;
      const cx = x + w / 2;
      h('circle', { class: 'body', cx, cy: y + r, r }, g);
      h('circle', { class: 'inner', cx, cy: y + r, r: r - 5 }, g);
      h('circle', { class: 'focusrule', cx, cy: y + r, r: r + 5 }, g);
      h('path', { class: 'icon', d: ICONS.person, transform: `translate(${cx} ${y + r - 2})` }, g);
      h('text', { class: 'name', x: cx, y: y + 2 * r + 18, 'text-anchor': 'middle' }, g).textContent = opt.name || e.name;
      return { g, box: { x: cx - r, y, w: 2 * r, h: 2 * r }, e };
    } else {
      h('rect', { class: 'body', x, y, width: w, height: hh, rx: 3 }, g);
      if (e.kind === 'external') h('rect', { class: 'inner', x: x + 5, y: y + 5, width: w - 10, height: hh - 10, rx: 2 }, g);
      if (e.kind === 'store') {
        for (const off of [4, 8]) h('path', { class: 'inner', d: `M${x} ${y + hh - off}h${w}` }, g);
      }
      if (e.kind === 'page') h('path', { class: 'inner', d: `M${x} ${y + 9}h${w}` }, g);
      if (e.kind === 'endpoint') h('path', { class: 'inner', d: `M${x + 7} ${y}v${hh}` }, g);
    }
    h('rect', { class: 'focusrule', x: x - 5, y: y - 5, width: w + 10, height: hh + 10, rx: 4 }, g);
    const iconX = x + 26;
    if (opt.fields) {
      h('path', { class: 'icon', d: ICONS[e.kind], transform: `translate(${x + 26} ${y + 30})` }, g);
      h('text', { class: 'name', x: x + 48, y: y + 35 }, g).textContent = opt.name || e.name;
      opt.fields.forEach((field, k) => {
        h('path', { class: 'inner', d: `M${x + 14} ${y + 58 + k * 36}h${w - 28}` }, g);
        h('text', { class: 'item', x: x + 20, y: y + 81 + k * 36 }, g).textContent = field;
      });
      return { g, box: { x, y, w, h: hh }, e };
    }
    if (opt.holds) {
      const head = h('g', {}, g);
      h('path', { class: 'icon', d: ICONS[e.kind], transform: `translate(${x + 26} ${y + 32})` }, head);
      h('text', { class: 'name', x: x + 48, y: y + 30 }, head).textContent = opt.name || e.name;
      h('text', { class: 'sub', x: x + 48, y: y + 48 }, head).textContent = opt.sub ?? e.tech;
      const rowH = opt.row || Math.min(46, (hh - 72) / opt.holds.length);
      const list = h('g', { class: 'list' }, g);
      opt.holds.forEach((child, k) => {
        const yy = y + 72 + k * rowH;
        h('path', { class: 'inner', d: `M${x + 14} ${yy}h${w - 28}` }, list);
        const name = el.get(child).name.replace('POST ', '');
        h('text', { class: 'item', x: x + 20, y: opt.row ? yy + 13 : yy + rowH / 2 + 4 }, list).textContent = name;
        const file = el.get(child).evidence?.[0]?.file;
        if (file) h('text', { class: 'file lod', x: x + 20, y: opt.row ? yy + 24 : yy + rowH / 2 + 17 }, list).textContent = file;
      });
      const count = h('text', { class: 'count far-only', x: x + w / 2, y: y + hh / 2 + 10, 'text-anchor': 'middle' }, g);
      count.textContent = opt.holds.length || '';
      h('text', { class: 'sub far-only', x: x + w / 2, y: y + hh / 2 + 46, 'text-anchor': 'middle' }, g).textContent = opt.holds.length ? (e.id === 'app.web' ? 'screens' : 'routes') : '';
      return { g, box: { x, y, w, h: hh }, e };
    }
    h('path', { class: 'icon', d: ICONS[e.kind] || ICONS.component, transform: `translate(${iconX} ${y + hh / 2})` }, g);
    const tx = x + 48;
    const width = x + w - tx - 10;
    const text = h('g', {}, g);
    const name = h('text', { class: 'name', x: tx, y: 0 }, text);
    const nameLines = wrap(name, opt.name || e.name, width, tx, 19, 2);
    let height = nameLines * 19;
    const subText = opt.sub ?? (state.plain ? '' : e.tech);
    if (subText) {
      const sub = h('text', { class: 'sub', x: tx, y: height + 1 }, text);
      height += wrap(sub, subText, width, tx, 16, 3) * 16 + 1;
    }
    if (e.status !== 'built' && !opt.inline) {
      const st = h('text', { class: 'stat', x: tx, y: height + 2 }, text);
      st.textContent = e.kind === 'gap' ? 'NOT BUILT' : e.status.toUpperCase();
      height += 15;
    }
    text.setAttribute('transform', `translate(0 ${y + (hh - height) / 2 + 14})`);
    return { g, box: { x, y, w, h: hh }, e };
  }

  function anchor(box, side, off = 0) {
    if (side === 'l') return [box.x, box.y + box.h / 2 + off];
    if (side === 'r') return [box.x + box.w, box.y + box.h / 2 + off];
    if (side === 't') return [box.x + box.w / 2 + off, box.y];
    return [box.x + box.w / 2 + off, box.y + box.h];
  }

  function orth(p, q, a, b, opt) {
    if (opt.via) return [p, ...opt.via, q];
    const ha = a === 'l' || a === 'r';
    const hb = b === 'l' || b === 'r';
    if (ha && hb) {
      if (Math.abs(p[1] - q[1]) < 1) return [p, q];
      const mx = opt.mid ?? (p[0] + q[0]) / 2;
      return [p, [mx, p[1]], [mx, q[1]], q];
    }
    if (!ha && !hb) {
      if (Math.abs(p[0] - q[0]) < 1) return [p, q];
      const my = opt.mid ?? (p[1] + q[1]) / 2;
      return [p, [p[0], my], [q[0], my], q];
    }
    return ha ? [p, [q[0], p[1]], q] : [p, [p[0], q[1]], q];
  }

  function rounded(points, r = 8) {
    let d = `M${points[0]}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
      const toward = (from, to) => {
        const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        const k = Math.min(r, len / 2) / len;
        return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
      };
      d += `L${toward(b, a)}Q${b} ${toward(b, c)}`;
    }
    return `${d}L${points[points.length - 1]}`;
  }

  function arrow(g, from, to) {
    const ang = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
    h('path', { class: 'head', d: 'M0 0L-10 -3.6L-10 3.6Z', transform: `translate(${to}) rotate(${ang})` }, g);
  }

  function label(g, x, y, lines, anchorMode = 'middle') {
    const t = h('text', { x, y, 'text-anchor': anchorMode }, g);
    lines.forEach((l, i) => { h('tspan', { x, dy: i ? 16 : 0 }, t).textContent = l; });
    const b = t.getBBox();
    const bg = h('rect', { class: 'knock', x: b.x - 4, y: b.y - 1, width: b.width + 8, height: b.height + 2 });
    g.insertBefore(bg, t);
  }

  function drawRoute(layer, spec, nodes, i) {
    const r = rel.get(spec.rel);
    const from = nodes.get(spec.from || r?.from);
    const to = nodes.get(spec.to || r?.to);
    if (!from || !to) return null;
    const type = spec.type || r?.type || 'request';
    const p = anchor(from.box, spec.a || 'r', spec.ao);
    const q = anchor(to.box, spec.b || 'l', spec.bo);
    const pts = orth(p, q, spec.a || 'r', spec.b || 'l', spec);
    const g = h('g', { class: `route ${type} t-${type}`, 'data-id': spec.rel, style: `--i:${i + 4}` }, layer);
    const path = h('path', { class: 'line', d: rounded(pts) }, g);
    arrow(g, pts[pts.length - 2], pts[pts.length - 1]);
    const text = spec.label ?? r?.carries;
    if (text) {
      // Put the label on the longest segment unless the view places it.
      let best = 0;
      let len = -1;
      for (let k = 0; k < pts.length - 1; k += 1) {
        const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
        if (l > len) { len = l; best = k; }
      }
      const seg = spec.seg ?? best;
      const at = spec.at ?? 0.5;
      const x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * at + (spec.dx || 0);
      const y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * at + (spec.dy ?? -8 - 16 * ([].concat(text).length - 1));
      label(g, x, y, [].concat(text), spec.anchor);
    }
    return { g, path, type, spec };
  }

  /* The motif: a ranking ledger. Names and figures are illustrative. */
  // b repeats c's text: same score, and the later arrival is the one flagged.
  const SLIPS = [['resume_c.pdf', 74, 'Matched: SQL', 1], ['resume_a.pdf', 82, 'Matched: Python', 0], ['resume_d.pdf', 48, 'Gap: testing', 3], ['resume_b.pdf', 74, 'Matched: SQL', 2]];
  function drawLedger(layer, { x, y, w }) {
    const g = h('g', { class: 'ledger', 'data-screen': 'explained' }, layer);
    h('text', { class: 'th', x, y: y - 14 }, g).textContent = 'THE LEDGER · ILLUSTRATIVE';
    for (let i = 0; i <= 4; i += 1) h('path', { d: `M${x} ${y + i * 62}h${w}`, style: 'stroke:var(--hairline)' }, g);
    for (let i = 0; i < 4; i += 1) h('text', { class: 'rank', x: x + 8, y: y + i * 62 + 39, style: 'font:600 22px var(--serif);fill:var(--muted)' }, g).textContent = i + 1;
    SLIPS.forEach(([file, score, why, rank], arrival) => {
      const s = h('g', { class: 'slip', style: `--a:${y + arrival * 62}px;--r:${y + rank * 62}px` }, g);
      h('text', { class: 'fn', x: x + 34, y: 27 }, s).textContent = file;
      h('text', { class: 'score', x: x + w, y: 27, 'text-anchor': 'end', style: 'font-weight:600' }, s).textContent = `${score}%`;
      h('text', { class: 'why sub', x: x + 34, y: 47 }, s).textContent = why;
      h('text', { class: 'fail sub', x: x + 34, y: 47 }, s).textContent = 'Analysis complete.';
      if (rank === 2) h('text', { class: 'dup stat', x: x + 34, y: 47, style: 'fill:var(--write);font-size:13px;letter-spacing:.12em' }, s).textContent = 'DUPLICATE';
    });
  }
  const setScreen = (mode) => current.layer.querySelector('.ledger')?.setAttribute('data-screen', mode);

  const builders = {
    graph(view, layer) {
      const nodes = new Map();
      const routes = new Map();
      (view.zones || []).forEach(([text, x, y, w, hh], i) => {
        const g = h('g', { class: 'zone', style: `--i:${i}` }, layer);
        h('rect', { x, y, width: w, height: hh, rx: 2 }, g);
        h('text', { x: x + 14, y: y + 22 }, g).textContent = text.toUpperCase();
      });
      const routeLayer = h('g', {}, layer);
      const nodeLayer = h('g', {}, layer);
      view.nodes.forEach((spec, i) => {
        const n = drawNode(nodeLayer, spec, i);
        if (n) nodes.set(spec[0], n);
      });
      (view.routes || []).forEach((spec, i) => {
        const route = drawRoute(routeLayer, spec, nodes, i);
        if (route) routes.set(spec.rel, route);
      });
      if (view.ledger) drawLedger(layer, view.ledger);
      (view.notes || []).forEach(([text, x, y, w]) => {
        const t = h('text', { class: 'note', x, y }, layer);
        wrap(t, text, w, x, 20, 10);
      });
      return { nodes, routes };
    },

    seq(view, layer) {
      const nodes = new Map();
      const routes = new Map();
      const n = view.lanes.length;
      const lw = Math.min(220, 1320 / n - 24);
      const gap = (1320 - lw) / (n - 1);
      const top = 84;
      const rowH = Math.min(64, (640 - top - 20) / view.messages.length);
      const cx = (id) => view.lanes.indexOf(id) * gap + lw / 2;
      view.lanes.forEach((id, i) => {
        const x = i * gap;
        h('path', { class: 'lane', d: `M${x + lw / 2} 66V${top + rowH * view.messages.length + 10}` }, layer);
        const node = drawNode(layer, [id, x, 0, lw, 66, { sub: '', name: view.names?.[id] }], i);
        if (node) nodes.set(id, node);
      });
      view.messages.forEach((m, i) => {
        const [from, to, text, type = 'request', relId] = m;
        const y = top + rowH * i + rowH * 0.7;
        const g = h('g', { class: `route ${type} t-${type}`, style: `--i:${i + n}` }, layer);
        let pts;
        if (from === to) pts = [[cx(from), y - 14], [cx(from) + 44, y - 14], [cx(from) + 44, y], [cx(from), y]];
        else pts = [[cx(from), y], [cx(to), y]];
        const path = h('path', { class: 'line', d: rounded(pts) }, g);
        arrow(g, pts[pts.length - 2], pts[pts.length - 1]);
        if (type === 'error') h('path', { d: SHAPES.error, transform: `translate(${from === to ? cx(from) + 44 : (cx(from) + cx(to)) / 2} ${from === to ? y - 7 : y})`, style: 'fill:var(--c)' }, g);
        const step = h('g', { class: 'stepno' }, g);
        const bx = from === to ? cx(from) - 18 : cx(from);
        h('circle', { cx: bx, cy: from === to ? y - 7 : y, r: 9 }, step);
        h('text', { x: bx, y: from === to ? y - 3 : y + 4 }, step).textContent = i + 1;
        if (from === to) {
          const left = cx(from) > 1000;
          if (left) label(g, cx(from) - 18, y - 3, [text], 'end');
          else label(g, cx(from) + 56, y - 3, [text], 'start');
        } else label(g, (cx(from) + cx(to)) / 2, y - 8, [text]);
        const route = { g, path, type, from, to, order: i };
        routes.set(`m${i}`, route);
        if (relId) routes.set(relId, route);
      });
      return { nodes, routes };
    },

    journey(view, layer) {
      const nodes = new Map();
      const gap = 1320 / view.stations.length;
      h('path', { class: 'lane', d: `M${gap / 2} 300H${1320 - gap / 2}`, style: 'stroke:var(--rule);stroke-width:3' }, layer);
      view.stations.forEach(([id, name, does, rub], i) => {
        const x = i * gap + gap / 2;
        const g = h('g', { class: 'node station', style: `--i:${i}`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${name}. ${does}. ${rub}` }, layer);
        h('circle', { class: 'body', cx: x, cy: 300, r: 15 }, g);
        h('text', { class: 'item', x, y: 305, 'text-anchor': 'middle' }, g).textContent = i + 1;
        h('text', { class: 'name', x, y: 190, 'text-anchor': 'middle' }, g).textContent = name;
        wrap(h('text', { class: 'sub', x, y: 222, 'text-anchor': 'middle' }, g), does, gap - 30, x, 19, 3);
        h('path', { class: 'inner', d: `M${x} 320V344` }, g);
        wrap(h('text', { class: 'note', x, y: 412, 'text-anchor': 'middle' }, g), rub, gap - 34, x, 20, 4);
        nodes.set(id, { g, box: { x: i * gap, y: 160, w: gap, h: 300 }, e: el.get(id) });
      });
      h('text', { class: 'th', x: 0, y: 130 }, layer).textContent = view.headings?.[0] || 'WHAT THE RECRUITER DOES';
      h('text', { class: 'th', x: 0, y: 372 }, layer).textContent = view.headings?.[1] || 'WHERE IT RUBS';
      return { nodes, routes: new Map() };
    },

    screens(view, layer) {
      const nodes = new Map();
      view.screens.forEach(([id, name, blocks, [x, y, w, hh], order], i) => {
        const e = el.get(id);
        const half = `${w + (hh - 24) / 2} 0 ${Array(40).fill('6 5').join(' ')} ${2 * (w + hh)}`;
        const g = h('g', { class: `node screen ${e.status}`, style: `--i:${i};--half:${half}`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${name} screen. ${e.status}` }, layer);
        h('text', { class: 'name', x, y: y + 16 }, g).textContent = order ? `${order} · ${name}` : name;
        if (e.status !== 'built') h('text', { class: 'status', x: x + w, y: y + 16, 'text-anchor': 'end' }, g).textContent = e.status.toUpperCase();
        h('rect', { class: 'body', x, y: y + 24, width: w, height: hh - 24, rx: 4 }, g);
        const unit = (hh - 34) / blocks.reduce((s, b) => s + b[1], 0);
        let top = y + 29;
        for (const [text, size] of blocks) {
          h('rect', { class: 'inner', x: x + 7, y: top, width: w - 14, height: size * unit - 3, rx: 2 }, g);
          h('text', { class: 'item', x: x + 15, y: top + (size * unit - 3) / 2 + 5 }, g).textContent = text;
          top += size * unit;
        }
        nodes.set(id, { g, box: { x, y, w, h: hh }, e });
      });
      for (const [d, text, tx, ty] of view.links || []) {
        const g = h('g', { class: 'route request' }, layer);
        h('path', { class: 'line', d }, g);
        const n = d.match(/-?\d+/g).map(Number);
        const from = [n[0], n[1]];
        arrow(g, from, d.includes('V') ? [n[0], n[2]] : [n[2], n[1]]);
        h('text', { x: tx, y: ty, 'text-anchor': 'middle' }, g).textContent = text;
      }
      (view.notes || []).forEach(([text, x, y]) => { h('text', { class: 'note', x, y }, layer).textContent = text; });
      return { nodes, routes: new Map() };
    },

    table(view, layer) {
      const nodes = new Map();
      const total = view.columns.reduce((s, c) => s + c[1], 0);
      const xs = [];
      view.columns.reduce((x, [, w]) => { xs.push(x); return x + (w * 1320) / total; }, 0);
      const widths = view.columns.map(([, w]) => (w * 1320) / total - 24);
      view.columns.forEach(([name], i) => { h('text', { class: 'th', x: xs[i] + 4, y: 20 }, layer).textContent = name.toUpperCase(); });
      let y = 34;
      view.rows.forEach(([id, ...cells], i) => {
        const g = h('g', { class: 'row', style: `--i:${i}`, 'data-id': id || undefined, tabindex: id ? 0 : undefined }, layer);
        const hit = h('rect', { class: 'hit', x: 0, y, width: 1320, height: 10 }, g);
        let lines = 1;
        cells.forEach((cell, c) => {
          const t = h('text', { class: c === 0 ? 'first' : '', x: xs[c] + 4, y: y + 22 }, g);
          lines = Math.max(lines, wrap(t, String(cell), widths[c], xs[c] + 4, 18, 4));
        });
        const rowH = Math.max(view.rowHeight || 40, lines * 18 + 18);
        hit.setAttribute('height', rowH);
        h('line', { x1: 0, x2: 1320, y1: y, y2: y }, g);
        if (id && el.has(id)) nodes.set(id, { g, box: { x: 0, y, w: 1320, h: rowH }, e: el.get(id) });
        y += rowH;
      });
      h('line', { x1: 0, x2: 1320, y1: y, y2: y, style: 'stroke:var(--hairline)' }, layer);
      return { nodes, routes: new Map(), height: y + 4 };
    },
  };

  /* ---------- camera (van Wijk and Nuij) ---------- */
  function zoomPath(a, b) {
    const rho = 1.3;
    const [ux, uy, w0] = [a[0] + a[2] / 2, a[1] + a[3] / 2, a[2]];
    const [vx, vy, w1] = [b[0] + b[2] / 2, b[1] + b[3] / 2, b[2]];
    const dx = vx - ux;
    const dy = vy - uy;
    const d1 = Math.hypot(dx, dy);
    const aspect = (t) => a[3] / a[2] + (b[3] / b[2] - a[3] / a[2]) * t;
    const box = (x, y, w, t) => [x - w / 2, y - (w * aspect(t)) / 2, w, w * aspect(t)];
    if (d1 < 1e-3) return (t) => box(ux + dx * t, uy + dy * t, w0 * (w1 / w0) ** t, t);
    const b0 = (w1 * w1 - w0 * w0 + rho ** 4 * d1 * d1) / (2 * w0 * rho * rho * d1);
    const b1 = (w1 * w1 - w0 * w0 - rho ** 4 * d1 * d1) / (2 * w1 * rho * rho * d1);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
    const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
    const S = (r1 - r0) / rho;
    return (t) => {
      const s = t * S;
      const u = (w0 / (rho * rho * d1)) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0));
      return box(ux + u * dx, uy + u * dy, (w0 * Math.cosh(r0)) / Math.cosh(rho * s + r0), t);
    };
  }
  const setBox = (b) => {
    vb = b;
    svg.setAttribute('viewBox', b.join(' '));
    svg.classList.toggle('near', b[2] < 1000);
    svg.classList.toggle('far', b[2] > 1700);
    current?.lod?.(b);
  };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function fly(to, ms = 1100) {
    const id = ++flight;
    if (!state.motion || ms === 0) { setBox(to); return; }
    const path = zoomPath(vb, to);
    const start = performance.now();
    const tick = (now) => {
      if (id !== flight) return;
      const t = Math.min(1, (now - start) / ms);
      setBox(t === 1 ? to : path(ease(t)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const home = () => current?.box || [-8, -8, 1336, Math.max(656, (current?.height || 640) + 16)];

  /* ---------- packets: one loop, paused when hidden ---------- */
  const SHAPES = {
    request: 'M0 -7L7 0L0 7L-7 0Z',
    response: 'M0 -6a6 6 0 1 0 .01 0ZM0 -3a3 3 0 1 1 -.01 0Z',
    write: 'M0 -6a6 6 0 1 0 .01 0Z',
    event: 'M0 -7L7 6L-7 6Z',
    error: 'M-6 -4L-4 -6L0 -2L4 -6L6 -4L2 0L6 4L4 6L0 2L-4 6L-6 4L-2 0Z',
  };
  function addPacket(route, text, type, i) {
    const g = h('g', { class: `packet t-${type}` }, current.layer);
    h('path', { d: SHAPES[type] || SHAPES.request }, g);
    if (text && !route.g.querySelector(':scope > text')) h('text', { x: 0, y: 24, 'text-anchor': 'middle' }, g).textContent = text;
    const packet = { g, path: route.path, route, len: route.path.getTotalLength(), offset: i * 0.22, error: type === 'error' };
    current.packets.push(packet);
    placePacket(packet, 0.82);
  }
  function placePacket(p, f) {
    const at = p.path.getPointAtLength(p.len * (p.error ? Math.min(f, 0.55) : f));
    p.g.setAttribute('transform', `translate(${at.x} ${at.y})`);
  }
  function loop(now) {
    if (state.motion && !document.hidden && current) {
      if (state.story) for (const p of current.packets) placePacket(p, ((now / 3200 + p.offset) % 1.25) / 1.25);
      else if (current.packets.length && !state.sel && !current.hover) {
        // A living plate performs its flow one route at a time.
        const on = Math.floor(now / 2600) % current.packets.length;
        current.packets.forEach((p, i) => {
          p.g.style.display = i === on ? '' : 'none';
          p.route.g.classList.toggle('live', i === on);
          if (i === on) placePacket(p, Math.min(1, (now % 2600) / 2200));
        });
      }
    }
    requestAnimationFrame(loop);
  }

  /* ---------- plates ---------- */
  function legend(view) {
    const box = $('#legend');
    box.textContent = '';
    const types = new Set([...current.routes.values()].map((r) => r.type));
    const kinds = new Set([...current.nodes.values()].map((n) => (n.e.kind === 'gap' ? 'not built' : n.e.status)));
    const names = { request: 'request', response: 'response', write: 'write', event: 'event', error: 'failure' };
    for (const t of types) {
      if (t === 'link') continue;
      const s = html('span', { class: `t-${t}` }, box);
      const k = h('svg', { viewBox: '-26 -8 52 16', class: `route ${t}` }, s);
      h('path', { class: 'line', d: 'M-26 0H26' }, k);
      h('path', { d: SHAPES[t], style: 'fill:var(--c)' }, k);
      s.append(names[t]);
    }
    for (const k of view.type === 'table' ? [] : kinds) if (k !== 'built') html('span', { text: `${k} = ${k === 'partial' ? 'half-ruled' : k === 'planned' || k === 'not built' ? 'dashed' : 'dotted'}` }, box);
    if (!state.motion && view.play && view.type === 'graph' && !view.unordered) html('span', { text: 'numbers = order' }, box);
    if (view.legend) html('span', { text: view.legend }, box);
  }

  function outline(view) {
    const o = $('#outline');
    o.textContent = '';
    html('h2', { text: `${view.title} ${view.question}` }, o);
    const list = html('ul', {}, o);
    for (const n of current.nodes.values()) html('li', { text: `${n.e.name}: ${n.e.plain}` }, list);
    for (const r of current.routes.values()) {
      const m = rel.get(r.spec?.rel);
      if (m) html('li', { text: `${el.get(m.from).name} to ${el.get(m.to).name}: ${m.carries}` }, list);
    }
    for (const row of view.rows || []) html('li', { text: row.slice(1).join(', ') }, list);
    for (const id of current.sheets || []) html('li', { text: `${views.get(id).scope}: ${views.get(id).title}` }, list);
  }

  function head(view) {
    $('#plate-no').textContent = view.plate ? `Plate ${String(view.plate).padStart(2, '0')} · ${view.scope}` : view.scope;
    $('#title').textContent = view.title;
    $('#question').textContent = view.question;
  }

  function show(id, { from = null, enter = true } = {}) {
    const view = views.get(id) || A.views[0];
    const key = `${view.id} `;
    const changed = state.view !== view.id || !current || current.key !== key;
    if (changed) {
      svg.textContent = '';
      const layer = h('g', { class: enter && state.motion ? 'plate-enter' : '' }, svg);
      current = { key, layer, packets: [], fresh: true, ...builders[view.type || 'graph'](view, layer) };
      state.view = view.id;
      const start = from ? [660 - 660 * 1.35, 320 - 320 * 1.35, 1320 * 1.35, 656 * 1.35] : home();
      flight += 1;
      setBox(start);
      if (from) fly(home(), 700);
    }
    head(view);
    crumbs(view);
    legend(view);
    outline(view);
    return view;
  }

  function crumbs(view) {
    const box = $('#crumbs');
    box.textContent = '';
    const trail = [];
    for (let v = view; v; v = views.get(v.parent)) trail.unshift(v);
    trail.forEach((v, i) => {
      if (i) html('span', { text: '/', class: 'caps' }, box);
      html('button', { text: v.scope, on: { click: () => go({ view: v.id }) } }, box);
    });
  }

  function emphasise(focus = [], reveal = []) {
    const on = new Set([...focus, ...reveal]);
    const active = [...on].some((id) => current.nodes.has(id));
    for (const [id, n] of current.nodes) {
      n.g.classList.toggle('dim', active && !on.has(id));
      n.g.classList.toggle('focus', focus.includes(id));
    }
    for (const r of current.routes.values()) {
      const m = rel.get(r.spec?.rel);
      const ends = m ? [m.from, m.to] : [r.from, r.to];
      r.g.classList.toggle('dim', active && !ends.some((e) => on.has(e)));
      r.g.classList.remove('live');
    }
  }
  function clearPackets() {
    for (const p of current.packets) p.g.remove();
    current.packets = [];
  }

  /* ---------- map: hover, select, dive ---------- */
  function light(id) {
    // Lenses and the pulled plug own the dimming.
    if (state.story || state.lens || state.view === 'plug') return;
    if (!id) { emphasise(); return; }
    const linked = new Set([id]);
    for (const r of A.relations) {
      if (r.from === id) linked.add(r.to);
      if (r.to === id) linked.add(r.from);
    }
    current.hover = true;
    for (const p of current.packets) p.g.style.display = 'none';
    emphasise([id], [...linked]);
    for (const r of current.routes.values()) {
      const m = rel.get(r.spec?.rel);
      if (m && (m.from === id || m.to === id)) r.g.classList.add('live');
    }
  }

  function folio(id) {
    const box = $('#folio');
    state.sel = id;
    const e = el.get(id);
    box.hidden = !e;
    box.textContent = '';
    if (!e) return;
    html('button', { class: 'link', text: 'Close', on: { click: () => go({ view: state.view }) } }, box);
    html('p', { class: 'caps', text: e.kind === 'gap' ? 'gap · not built' : `${e.kind} · ${e.status}` }, box).style.marginTop = '20px';
    html('h2', { text: e.name }, box);
    html('p', { text: state.plain ? e.plain : e.does }, box);
    const dl = html('dl', {}, box);
    const row = (term, fill) => { html('dt', { class: 'caps', text: term }, dl); fill(html('dd', {}, dl)); };
    if (e.tech && !state.plain) row('Technology', (d) => d.append(e.tech));
    if (e.onFailure) row('If it fails', (d) => d.append(e.onFailure));
    const linked = A.relations.filter((r) => r.from === id || r.to === id);
    if (linked.length) row('Connections', (d) => { for (const r of linked) html('li', { text: `${el.get(r.from).name} → ${el.get(r.to).name}: ${r.carries}${state.plain ? '' : ` (${r.protocol})`}` }, d); });
    const on = A.views.filter((v) => v.id !== state.view && (v.nodes || v.rows || []).some((n) => n[0] === id));
    if (on.length) row('Related plates', (d) => { for (const v of on) html('button', { class: 'link', text: v.scope, on: { click: () => go({ view: v.id }) } }, d); });
    if (e.evidence?.length && !state.plain) row('Evidence', (d) => { for (const ev of e.evidence) html('code', { text: `${ev.file} · ${ev.symbol}` }, d); });
    if (A.lenses?.impact[id]) html('button', { class: 'link', text: 'Take it offline', on: { click: () => go({ view: 'plug', off: id }) } }, box).style.marginTop = '20px';
    if (A.meta.stale.includes(id)) row('Out of date', (d) => d.append('The evidence file changed after this was verified.'));
  }

  function dive(id) {
    const target = (views.get(state.view).dives || {})[id];
    if (!target) return false;
    const { box } = current.nodes.get(id);
    const k = Math.max(box.w / 1320, box.h / 656);
    fly([box.x + box.w / 2 - 660 * k, box.y + box.h / 2 - 328 * k, 1320 * k, 656 * k], state.motion ? 800 : 0);
    setTimeout(() => go({ view: target }, { from: id }), state.motion ? 700 : 0);
    return true;
  }

  /* ---------- story: every step is computed from story and number ---------- */
  const flatten = (story) => story.chapters.flatMap((c, ci) => [{ card: true, chapter: c, ci }, ...c.steps.map((s) => ({ ...s, chapter: c, ci }))]);

  function focusBox(focus, edges = []) {
    const ids = new Set(focus);
    for (const r of current.routes.values()) {
      const m = rel.get(r.spec?.rel);
      if (m && (edges.includes(m.id) || focus.includes(m.from) || focus.includes(m.to))) { ids.add(m.from); ids.add(m.to); }
    }
    const boxes = [...ids].map((i) => current.nodes.get(i)?.box).filter(Boolean);
    // Sequences and tables are read whole: the camera does not move inside them.
    if (!boxes.length || current.height || views.get(state.view).type !== 'graph') return home();
    const ledger = views.get(state.view).ledger;
    if (ledger) boxes.push({ x: ledger.x, y: ledger.y - 30, w: ledger.w, h: 4 * 62 + 30 });
    const all = [...current.nodes.values()].map((n) => n.box).concat([...current.layer.querySelectorAll('.note, .route > text')].map((t) => t.getBBox()).map((b) => ({ x: b.x, y: b.y, w: b.width, h: b.height })));
    let [x0, y0, x1, y1] = [Math.min(...boxes.map((b) => b.x)) - 64, Math.min(...boxes.map((b) => b.y)) - 40, Math.max(...boxes.map((b) => b.x + b.w)) + 64, Math.max(...boxes.map((b) => b.y + b.h)) + 40];
    // Grow until every object the window touches is wholly inside it.
    for (let pass = 0; pass < 6; pass += 1) {
      const w = Math.max(x1 - x0, (y1 - y0) * (1320 / 656), 1320 * 0.75);
      const hh = (w * 656) / 1320;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      [x0, y0, x1, y1] = [cx - w / 2, cy - hh / 2, cx + w / 2, cy + hh / 2];
      const cut = all.filter((b) => b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.h > y0 && (b.x < x0 || b.y < y0 || b.x + b.w > x1 || b.y + b.h > y1));
      if (!cut.length) break;
      [x0, y0, x1, y1] = [Math.min(x0, ...cut.map((b) => b.x - 12)), Math.min(y0, ...cut.map((b) => b.y - 12)), Math.max(x1, ...cut.map((b) => b.x + b.w + 12)), Math.max(y1, ...cut.map((b) => b.y + b.h + 12))];
    }
    return x1 - x0 >= 1240 ? home() : [x0, y0, x1 - x0, y1 - y0].map(Math.round);
  }

  function renderStep() {
    const story = stories.get(state.story);
    const steps = flatten(story);
    state.step = Math.max(0, Math.min(steps.length - 1, state.step));
    const step = steps[state.step];
    $('#chapter')?.remove();
    const ahead = steps.slice(state.step).find((s) => !s.card);
    show(step.card ? ahead.view : step.view, { enter: false });
    clearPackets();
    emphasise();
    if (step.card) {
      const card = html('div', { id: 'chapter' }, $('#stage'));
      // The card covers the drawing, so it takes the swipe itself.
      let from = null;
      card.addEventListener('pointerdown', (ev) => { from = ev.clientX; });
      card.addEventListener('pointerup', (ev) => { const d = ev.clientX - (from ?? ev.clientX); from = null; if (Math.abs(d) > 60) (d < 0 ? next : prev)(); });
      const many = story.chapters.length > 1;
      html('p', { class: 'caps', text: many ? `${story.title} · chapter ${step.ci + 1} of ${story.chapters.length}` : `${story.minutes} minute story` }, card);
      const art = h('svg', { viewBox: '0 0 360 300', 'aria-hidden': 'true' }, card);
      [2, 0, 3, 1].forEach((len, i) => {
        h('path', { d: `M0 ${i * 70 + 10}H360`, style: 'stroke:var(--hairline)' }, art);
        h('rect', { x: 40, y: i * 70 + 22, width: 300, height: 46, rx: 2, style: 'fill:var(--surface);stroke:var(--rule)' }, art);
        h('path', { d: `M60 ${i * 70 + 39}h${90 + len * 40}M60 ${i * 70 + 52}h70`, style: 'stroke:var(--muted);fill:none' }, art);
      });
      html('h2', { text: many ? step.chapter.title : story.title }, card);
      html('p', { text: step.chapter.question }, card);
      html('hr', {}, card);
      $('#title').textContent = '';
      $('#plate-no').textContent = '';
      $('#caption').textContent = '';
      setScreen('explained');
      fly(home(), 0);
    } else {
      emphasise(step.focus, step.reveal);
      setScreen(step.screen || 'explained');
      (step.packets || []).forEach((p, i) => {
        const route = current.routes.get(p.edge);
        if (!route) return;
        route.g.classList.add('live', `t-${p.type}`);
        route.g.classList.remove('dim');
        addPacket(route, p.label, p.type, i);
      });
      $('#caption').textContent = step.caption;
      fly(focusBox([...step.focus, ...(step.reveal || [])], (step.packets || []).map((p) => p.edge)));
    }
    $('#count').textContent = `${state.step + 1} / ${steps.length}`;
    const bar = $('#progress');
    bar.textContent = '';
    let at = 0;
    for (const c of story.chapters) {
      const n = c.steps.length + 1;
      const seg = html('i', {}, bar);
      seg.style.flex = n;
      html('b', {}, seg).style.width = `${Math.max(0, Math.min(1, (state.step + 1 - at) / n)) * 100}%`;
      at += n;
    }
    speaker();
  }

  const openHash = (p) => `#${new URLSearchParams(p)}`;
  function go(p, opts = {}) {
    state.from = opts.from || null;
    const hash = openHash(p);
    if (location.hash === hash) route(); else location.hash = hash;
  }
  let arrived = '';
  function route() {
    const before = arrived;
    arrived = location.hash;
    const p = new URLSearchParams(location.hash.slice(1));
    const sheet = $('.sheet');
    if (sheet) sheet.remove();
    queueMicrotask(() => dispatchEvent(new Event('atlas:shown')));
    if (p.has('story') && stories.has(p.get('story'))) {
      cover(false);
      state.story = p.get('story');
      state.step = Number(p.get('step') || 1) - 1;
      document.body.classList.add('story');
      $('#story').hidden = false;
      $('#progress').hidden = false;
      $('#legend').hidden = true;
      folio(null);
      renderStep();
      return;
    }
    if (state.story) { state.story = null; state.view = null; stopAuto(); }
    document.body.classList.remove('story');
    $('#story').hidden = true;
    $('#progress').hidden = true;
    $('#legend').hidden = false;
    $('#speaker')?.remove();
    $('#chapter')?.remove();
    if (!p.has('view')) { cover(true); show(views.has('containers') ? 'containers' : A.views[0].id); return; }
    cover(false);
    const from = state.from;
    state.from = null;
    show(p.get('view'), { from });
    if (current.fresh || location.hash !== before) current.arrive?.(p.get('at'));
    current.fresh = false;
    current.relook?.();
    clearPackets();
    for (const n of svg.querySelectorAll('.order')) n.remove();
    emphasise();
    // Living plate: the real flow plays along its routes.
    (views.get(state.view).play || []).forEach(([edge, text, type], i) => {
      const r = current.routes.get(edge);
      if (!r) return;
      const view = views.get(state.view);
      if (state.motion) addPacket(r, text, type || r.type, i);
      else if (view.type === 'graph' && !view.unordered) {
        // At rest the order is numbered instead of coloured.
        // Take the first spot on the route where the number covers no label.
        const len = r.path.getTotalLength();
        const labels = [...svg.querySelectorAll('text')].filter((t) => !t.closest('.stepno, .node') && t.getClientRects().length).map((t) => t.getBBox());
        const clear = (p) => !labels.some((b) => p.x + 13 > b.x && p.x - 13 < b.x + b.width && p.y + 13 > b.y && p.y - 13 < b.y + b.height);
        const straight = (d) => {
          const [a, b] = [r.path.getPointAtLength(d - 12), r.path.getPointAtLength(d + 12)];
          return Math.abs(a.x - b.x) < 0.5 || Math.abs(a.y - b.y) < 0.5;
        };
        const taken = [...svg.querySelectorAll('.order circle')].map((c) => [c.cx.baseVal.value, c.cy.baseVal.value]);
        const free = (p) => clear(p) && taken.every(([x, y]) => Math.hypot(p.x - x, p.y - y) > 26);
        const spots = [0.82, 0.7, 0.62, 0.5, 0.4, 0.3, 0.22, 0.15, 0.1].map((f) => len * f).filter((d) => len - d >= 28 && straight(d)).map((d) => r.path.getPointAtLength(d));
        const at = spots.find(free) || spots[0] || r.path.getPointAtLength(len * 0.5);
        const n = h('g', { class: 'stepno order' }, r.g);
        h('circle', { cx: at.x, cy: at.y, r: 10 }, n);
        h('text', { x: at.x, y: at.y + 4 }, n).textContent = i + 1;
      }
    });
    folio(p.get('sel'));
    if (p.get('sel')) current.nodes.get(p.get('sel'))?.g.classList.add('sel');
  }

  const stepTo = (n) => { if (state.story) go({ story: state.story, step: n + 1 }); };
  const total = () => flatten(stories.get(state.story)).length;
  const next = () => stepTo(Math.min(total() - 1, state.step + 1));
  const prev = () => stepTo(Math.max(0, state.step - 1));
  function chapter(delta) {
    const steps = flatten(stories.get(state.story));
    const i = steps.findIndex((s) => s.card && s.ci === steps[state.step].ci + delta);
    if (i >= 0) stepTo(i);
  }
  function stopAuto() { state.auto = false; clearInterval(autoTimer); $('#auto')?.setAttribute('aria-pressed', 'false'); }
  function toggleAuto() {
    if (state.auto) { stopAuto(); return; }
    state.auto = true;
    $('#auto').setAttribute('aria-pressed', 'true');
    autoTimer = setInterval(() => { if (state.step >= total() - 1) stopAuto(); else next(); }, 7000);
  }

  function contactSheet() {
    if ($('.sheet')) { $('.sheet').remove(); return; }
    const sheet = html('div', { class: 'sheet', role: 'dialog', 'aria-label': 'All steps' }, document.body);
    html('h2', { text: stories.get(state.story).title }, sheet);
    const list = html('ol', {}, sheet);
    flatten(stories.get(state.story)).forEach((s, i) => {
      const b = html('button', { 'aria-current': i === state.step ? 'step' : false, on: { click: () => { sheet.remove(); stepTo(i); } } }, html('li', {}, list));
      html('span', { class: 'caps', text: `${i + 1} · ${s.chapter.title}` }, b);
      html('p', { text: s.card ? s.chapter.question : s.caption }, b);
    });
  }

  let speakerStart = 0;
  function speaker(toggle) {
    let box = $('#speaker');
    if (toggle) {
      if (box) { box.remove(); return; }
      box = html('aside', { id: 'speaker' }, document.body);
      speakerStart = Date.now();
    }
    if (!box || !state.story) return;
    const steps = flatten(stories.get(state.story));
    const s = steps[state.step];
    const n = steps[state.step + 1];
    box.textContent = '';
    html('p', { class: 'caps', text: 'Speaker notes' }, box);
    html('p', { text: s.card ? s.chapter.answer : s.notes || s.caption }, box);
    html('p', { class: 'caps', text: 'Next' }, box).style.marginTop = '14px';
    html('p', { text: n ? (n.card ? n.chapter.title : n.caption) : 'End' }, box);
    const t = html('p', { class: 'caps' }, box);
    const secs = Math.round((Date.now() - speakerStart) / 1000);
    t.textContent = `Elapsed ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    t.style.marginTop = '14px';
  }

  /* ---------- search ---------- */
  function search(open) {
    const box = $('#search');
    box.hidden = !open;
    if (!open) return;
    const input = box.querySelector('input');
    const list = box.querySelector('ul');
    let on = 0;
    let hits = [];
    const entries = [
      ...A.views.map((v) => ({ text: v.title, hint: `plate · ${v.scope}`, go: { view: v.id } })),
      ...A.stories.map((s) => ({ text: s.title, hint: 'story', go: { story: s.id, step: 1 } })),
      ...A.elements.flatMap((e) => {
        // Prefer a drawing of the thing over a table row about it.
        const v = A.views.find((w) => (w.nodes || []).some((n) => n[0] === e.id)) || A.views.find((w) => (w.lanes || []).includes(e.id) || [w.rows, w.stations, w.screens].some((list) => (list || []).some((n) => n[0] === e.id)));
        return v ? [{ text: e.name, hint: e.kind, go: { view: v.id, sel: e.id } }] : [];
      }),
    ];
    const pick = (e) => { box.hidden = true; go(e.go); };
    const paint = () => {
      const q = input.value.trim().toLowerCase();
      // Things whose name matches come before plates that only mention them.
      const rank = (e) => (e.go.sel && e.text.toLowerCase().includes(q) ? 0 : 1);
      hits = entries.filter((e) => `${e.text} ${e.hint}`.toLowerCase().includes(q)).sort((a, b) => (q ? rank(a) - rank(b) : 0)).slice(0, 8);
      list.textContent = '';
      hits.forEach((e, i) => {
        const b = html('button', { class: i === on ? 'on' : '', on: { click: () => pick(e) } }, html('li', {}, list));
        html('span', { text: e.text }, b);
        html('span', { class: 'caps', text: e.hint }, b);
      });
    };
    input.value = '';
    input.oninput = () => { on = 0; paint(); };
    input.onkeydown = (ev) => {
      if (ev.key === 'ArrowDown') on = Math.min(hits.length - 1, on + 1);
      else if (ev.key === 'ArrowUp') on = Math.max(0, on - 1);
      else if (ev.key === 'Enter' && hits[on]) { pick(hits[on]); return; }
      else if (ev.key === 'Escape') { box.hidden = true; return; }
      else return;
      ev.preventDefault();
      paint();
    };
    paint();
    input.focus();
  }

  /* ---------- cover ---------- */
  function cover(on) {
    $('#cover').classList.toggle('gone', !on);
    $('#cover').inert = !on;
    $('#app').inert = on;
  }
  function drawCover() {
    const art = $('#cover-art');
    for (let i = 0; i < 7; i += 1) {
      const y = 40 + i * 60;
      const line = h('path', { class: 'draw', d: `M0 ${y}H560`, style: `stroke:var(--hairline);fill:none;--len:560;--i:${i}` }, art);
      line.setAttribute('vector-effect', 'non-scaling-stroke');
    }
    h('path', { class: 'draw', d: 'M64 20V420', style: 'stroke:var(--rule);fill:none;--len:520;--i:2' }, art);
    for (let i = 0; i < 6; i += 1) h('text', { x: 34, y: 80 + i * 60, style: 'font:600 26px var(--serif);fill:var(--muted)', 'text-anchor': 'middle' }, art).textContent = i + 1;
    // Six resume slips that settle from arrival order into ranked order. Widths are decorative, not scores.
    const slips = [3, 0, 5, 1, 4, 2].map((rank, arrival) => {
      const g = h('g', { class: 'slip', style: `transform:translateY(${50 + arrival * 60}px)` }, art);
      h('rect', { x: 80, y: 0, width: 440, height: 44, rx: 2, style: 'fill:var(--surface);stroke:var(--rule)' }, g);
      h('text', { x: 100, y: 27, style: 'font:14px var(--mono)' }, g).textContent = `resume_${'acbdef'[rank]}.pdf`;
      h('path', { d: `M270 22h${170 - rank * 22}`, style: `stroke:${rank === 0 ? 'var(--accent)' : 'var(--rule)'};stroke-width:3;fill:none` }, g);
      h('text', { x: 504, y: 27, 'text-anchor': 'end', style: 'font:600 14px var(--sans)' }, g).textContent = `${[82, 74, 74, 48, 39, 27][rank]}%`;
      return { g, rank };
    });
    h('text', { x: 520, y: 446, 'text-anchor': 'end', style: 'font:500 12px var(--sans);letter-spacing:.14em;fill:var(--muted)' }, art).textContent = 'ILLUSTRATIVE';
    setTimeout(() => { for (const s of slips) s.g.style.transform = `translateY(${50 + s.rank * 60}px)`; }, state.motion ? 1300 : 0);
  }

  /* ---------- input ---------- */
  const themeToggle = () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === 'ivory' ? 'obsidian' : 'ivory';
    try { localStorage.setItem('atlas-theme', root.dataset.theme); } catch { /* storage may be blocked on file: */ }
  };
  const motionToggle = () => {
    state.motion = !state.motion;
    document.body.classList.toggle('still', !state.motion);
    for (const p of current.packets) placePacket(p, 0.82);
    if (!state.story) route();
  };
  const depthToggle = () => {
    state.plain = !state.plain;
    $('#depth').textContent = state.plain ? 'Plain' : 'Engineer';
    const kept = current.tap ? vb : null;
    state.view = null;
    route();
    if (kept) { flight += 1; setBox(kept); current.relook(); }
  };
  function help() {
    if ($('.sheet')) { $('.sheet').remove(); return; }
    const sheet = html('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Keys' }, document.body);
    html('h2', { text: 'Keys' }, sheet);
    const dl = html('dl', {}, sheet);
    for (const [k, v] of [['→ or Space', 'Next step'], ['←', 'Previous step'], ['↑ ↓', 'Chapter'], ['Enter', 'Dive into the chosen object or first focused one'], ['Esc', 'Back out'], ['A', 'Autoplay'], ['R', 'Replay step'], ['O', 'All steps'], ['S', 'Speaker notes'], ['F', 'Full screen'], ['M', 'Motion on or off'], ['T', 'Theme'], ['Cmd or Ctrl + K', 'Search'], ['Arrows, + - 0', 'On the canvas: move, zoom, see it all'], ['L', 'Lenses, set pieces, trace, export'], ['I', 'Pull the plug'], ['X', 'Exploded view, lift or fold'], ['G', 'Gallery'], ['?', 'This help']]) {
      html('dt', { class: 'caps', text: k }, dl);
      html('dd', { text: v }, dl);
    }
  }
  function back() {
    if (!$('#search').hidden) { search(false); return; }
    if ($('.sheet')) { $('.sheet').remove(); return; }
    if (state.story) { go({ view: views.has('overview') ? 'overview' : state.view }); return; }
    if (state.sel) { go({ view: state.view }); return; }
    const parent = views.get(state.view).parent;
    if (parent) go({ view: parent });
    else go(views.has('canvas') && state.view !== 'canvas' ? { view: 'canvas', at: state.view } : {});
  }

  addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); search(true); return; }
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.target.tagName === 'INPUT') return;
    const k = ev.key.toLowerCase();
    const onNode = ev.target.closest?.('.node, .row');
    if (!state.story && $('#search').hidden && !$('.sheet') && current.keys?.(ev)) return;
    if (k === 'escape') back();
    else if (k === 't') themeToggle();
    else if (k === 'm') motionToggle();
    else if (k === '?') help();
    else if (k === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }
    else if (k === 'enter' && onNode) activate(onNode.dataset.id);
    else if (state.story) {
      if (k === 'arrowright' || k === ' ' || k === 'pagedown') { ev.preventDefault(); next(); }
      else if (k === 'arrowleft' || k === 'pageup') { ev.preventDefault(); prev(); }
      else if (k === 'arrowdown') { ev.preventDefault(); chapter(1); }
      else if (k === 'arrowup') { ev.preventDefault(); chapter(-1); }
      else if (k === 'a') toggleAuto();
      else if (k === 'r') { state.view = null; renderStep(); }
      else if (k === 'o') contactSheet();
      else if (k === 's') speaker(true);
      else if (k === 'enter') { const id = flatten(stories.get(state.story))[state.step].focus?.find((f) => (views.get(state.view).dives || {})[f]); if (id) dive(id); }
    }
  });

  function activate(id) {
    if (!id || state.story) return;
    if (window.atlas.onActivate?.(id)) return;
    if (!dive(id)) go({ view: state.view, sel: id });
  }

  // Drag to pan, wheel or pinch to zoom, with a little inertia. Swipe steps a story.
  let drag = null;
  let velocity = [0, 0];
  const scale = () => Math.max(vb[2] / svg.clientWidth, vb[3] / svg.clientHeight);
  function zoomBy(f, cx, cy) {
    flight += 1;
    const [least, most] = current.limits || [600, 2400];
    const w = Math.max(least, Math.min(most, vb[2] * f));
    const k = w / vb[2];
    const pt = new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse());
    setBox([pt.x - (pt.x - vb[0]) * k, pt.y - (pt.y - vb[1]) * k, w, vb[3] * k]);
  }
  svg.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomBy(Math.exp(ev.deltaY * 0.0016), ev.clientX, ev.clientY); }, { passive: false });
  const pointers = new Map();
  svg.addEventListener('pointerdown', (ev) => {
    pointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
    drag = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, moved: false };
    velocity = [0, 0];
    flight += 1;
  });
  addEventListener('pointermove', (ev) => {
    if (!drag || !pointers.has(ev.pointerId)) return;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const before = Math.hypot(a[0] - b[0], a[1] - b[1]);
      pointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
      const [c, d] = [...pointers.values()];
      zoomBy(before / (Math.hypot(c[0] - d[0], c[1] - d[1]) || 1), (c[0] + d[0]) / 2, (c[1] + d[1]) / 2);
      drag.moved = true;
      return;
    }
    const dx = ev.clientX - drag.x;
    const dy = ev.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    drag.x = ev.clientX;
    drag.y = ev.clientY;
    const s = scale();
    velocity = [-dx * s, -dy * s];
    setBox([vb[0] + velocity[0], vb[1] + velocity[1], vb[2], vb[3]]);
  });
  addEventListener('pointerup', (ev) => {
    if (!pointers.delete(ev.pointerId) || !drag) return;
    if (state.story) {
      const d = ev.clientX - drag.x0;
      drag = null;
      if (Math.abs(d) > 60) (d < 0 ? next : prev)();
      return;
    }
    if (!drag.moved) {
      if (current.tap) current.tap(ev.target);
      else activate(ev.target.closest?.('.node, .row')?.dataset.id);
    } else if (state.motion) {
      const id = ++flight;
      const glide = () => {
        if (id !== flight || Math.hypot(...velocity) < 0.4) return;
        velocity = velocity.map((v) => v * 0.9);
        setBox([vb[0] + velocity[0], vb[1] + velocity[1], vb[2], vb[3]]);
        requestAnimationFrame(glide);
      };
      glide();
    }
    drag = null;
  });
  svg.addEventListener('pointerover', (ev) => { const n = ev.target.closest('.node'); if (n && !drag && !state.sel) light(n.dataset.id); });
  svg.addEventListener('pointerout', (ev) => {
    const n = ev.target.closest('.node');
    if (!n || state.sel || state.story || n.contains(ev.relatedTarget)) return;
    light(null);
    current.hover = false;
  });
  svg.addEventListener('dblclick', () => { if (!current.tap) fly(home(), 600); });

  const lead = stories.has('tour') ? 'tour' : A.stories[0].id;
  if (lead !== 'tour') { $('#begin').textContent = `Begin: ${stories.get(lead).title.toLowerCase()} story`; $('#tour').textContent = 'Story'; }
  $('#begin').addEventListener('click', () => go({ story: lead, step: 1 }));
  const map = views.has('containers') ? 'containers' : A.views[0].id;
  $('#explore').addEventListener('click', () => go({ view: views.has('canvas') ? 'canvas' : map }));
  $('#atlas').addEventListener('click', () => {
    if (state.view === 'canvas' && !state.story && location.hash) { history.replaceState(null, '', '#view=canvas'); arrived = location.hash; fly(home(), 700); } else go({ view: 'canvas' });
  });
  addEventListener('resize', () => current?.lod?.(vb));
  $('#home').addEventListener('click', () => go({}));
  $('#find').addEventListener('click', () => search(true));
  $('#theme').addEventListener('click', themeToggle);
  $('#depth').addEventListener('click', depthToggle);
  $('#tour').addEventListener('click', () => go({ story: lead, step: 1 }));
  $('#plates').addEventListener('click', () => {
    if ($('.sheet')) { $('.sheet').remove(); return; }
    const sheet = html('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Plates and stories' }, document.body);
    for (const [title, items] of [['Plates', A.views.map((v) => [`${String(v.plate).padStart(2, '0')} · ${v.scope}`, v.title, { view: v.id }])], ['Stories', A.stories.map((s) => [`${s.minutes} min · ${s.audience}`, s.title, { story: s.id, step: 1 }])]]) {
      html('h2', { text: title }, sheet).style.marginTop = '24px';
      const list = html('ol', {}, sheet);
      for (const [k, t, p] of items) {
        const b = html('button', { on: { click: () => { sheet.remove(); go(p); } } }, html('li', {}, list));
        html('span', { class: 'caps', text: k }, b);
        html('p', { text: t }, b);
      }
    }
  });
  $('#prev').addEventListener('click', prev);
  $('#next').addEventListener('click', next);
  $('#auto').addEventListener('click', toggleAuto);
  $('#leave').addEventListener('click', back);
  addEventListener('hashchange', route);

  try { const t = localStorage.getItem('atlas-theme'); if (t) document.documentElement.dataset.theme = t; } catch { /* storage may be blocked on file: */ }
  document.body.classList.toggle('still', !state.motion);
  $('#verified').textContent = `Verified against commit ${A.meta.commit} on ${A.meta.verified}${A.meta.stale.length ? ` · ${A.meta.stale.length} items out of date` : ''}`;
  document.fonts.ready.then(() => { drawCover(); route(); requestAnimationFrame(loop); document.body.dataset.ready = '1'; });
  window.atlas = { go, state, wrap, drawNode, focusBox, route, h, html, el, rel, views, stories, svg, builders, SHAPES, drawLedger, fly, home, zoomBy, head, stay: () => { arrived = location.hash; }, clearPackets, emphasise, speaker: () => speaker(), current: () => current };
})();
