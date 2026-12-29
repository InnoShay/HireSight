/* Lenses, pull the plug, trace, exploded view, set pieces, gallery, inset and export. */
(() => {
  const X = window.atlas;
  const A = window.ATLAS;
  const { h, html, el, views, stories, state, svg } = X;
  const $ = (s) => document.querySelector(s);
  const L = A.lenses || { lenses: [], impact: {} };
  const params = () => new URLSearchParams(location.hash.slice(1));
  const name = (id) => el.get(id)?.name || id;

  /* ---------- extra plate types ---------- */
  function box(layer, nodes, id, x, y, w, hh, text, i) {
    const e = el.get(id);
    if (!e) return null;
    const g = h('g', { class: `node ${e.kind} ${e.status}`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${text}. ${e.status}`, style: `--i:${i}` }, layer);
    h('rect', { class: 'body', x, y, width: w, height: hh, rx: 3 }, g);
    h('rect', { class: 'focusrule', x: x - 4, y: y - 4, width: w + 8, height: hh + 8, rx: 4 }, g);
    h('text', { class: 'name', x: x + 14, y: y + hh / 2 + 6 }, g).textContent = text;
    nodes.set(id, { g, box: { x, y, w, h: hh }, e });
    return g;
  }

  X.builders.plug = (view, layer) => {
    const nodes = new Map();
    const lines = h('g', {}, layer);
    h('text', { class: 'th', x: 0, y: 14 }, layer).textContent = 'OUTSIDE SERVICES · CHOOSE ONE';
    h('text', { class: 'th', x: 760, y: 14 }, layer).textContent = 'PARTS OF THE PRODUCT';
    const add = (id, text, x, y, w, hh, i) => {
      const n = X.drawNode(layer, [id, x, y, w, hh, { name: el.get(id)?.status === 'built' ? text : `${text} · partial`, sub: '', inline: true }], i);
      if (n) nodes.set(id, { ...n, y0: y });
    };
    view.externals.forEach(([id, text], i) => add(id, text, 0, 46 + i * 70, 330, 52, i));
    view.parts.forEach(([id, text], i) => add(id, text, 760, 30 + i * 41, 420, 35, i + 8));
    const say = h('g', {}, layer);
    return { nodes, routes: new Map(), lines, say };
  };

  X.builders.exploded = (view, layer) => {
    const nodes = new Map();
    const under = h('g', {}, layer);
    const risers = h('g', {}, layer);
    const floors = view.floors.map(([title, items], f) => {
      const slab = h('path', { class: 'slab' }, under);
      const g = h('g', { class: 'floor' }, layer);
      const label = h('text', { class: 'th', y: 20 + f * 160 + 24, 'text-anchor': 'end' }, g);
      label.textContent = title.toUpperCase();
      items.forEach(([id, text, col], i) => box(g, nodes, id, 106 + col * 188, 60 + f * 160, 176, 46, text, f * 4 + i));
      return { g, slab, label, items, y: 20 + f * 160 };
    });
    // t runs from 0 (folded flat) to 1 (lifted apart).
    const draw = (t) => {
      const skew = 120 * t;
      const shift = (f) => (1 - t) * (51 - f * 34);
      floors.forEach((fl, f) => {
        const y = fl.y + shift(f);
        fl.slab.setAttribute('d', `M${skew} ${y}H1320L${1320 - skew} ${y + 112}H0Z`);
        fl.g.setAttribute('transform', `translate(0 ${shift(f)})`);
        fl.label.setAttribute('x', 1304);
      });
      risers.textContent = '';
      for (const [a, i, b, j, dx = 0] of view.links) {
        const px = 194 + floors[a].items[i][2] * 188;
        const qx = 194 + floors[b].items[j][2] * 188 + dx;
        const py = floors[a].y + 86 + shift(a);
        const qy = floors[b].y + 40 + shift(b);
        // A line that skips a floor turns early, above the floor it passes.
        const mid = b - a > 1 ? py + 12 + i * 4 : qy - 24 + i * 3;
        h('path', { class: 'riser', d: `M${px} ${py}V${mid}H${qx}V${qy}` }, risers);
        h('path', { class: 'riserhead', d: `M${qx} ${qy}l-4 -9h8z` }, risers);
      }
    };
    const at = params().get('flat') === '1' ? 0 : 1;
    draw(at);
    return { nodes, routes: new Map(), draw, at };
  };

  X.builders.resume = (view, layer) => {
    const nodes = new Map();
    const gap = 1320 / view.stations.length;
    const lines = (g, x, y, widths) => widths.forEach((w, k) => h('path', { class: 'ink', d: `M${x} ${y + k * 13}h${w}` }, g));
    const word = (g, x, y, cls, text) => { h('text', { class: cls, x, y, 'text-anchor': 'middle' }, g).textContent = text; };
    const forms = [
      (g, c) => { h('path', { class: 'body', d: `M${c - 48} 130h72l24 24v126h-96z` }, g); lines(g, c - 34, 176, [68, 60, 68, 40]); word(g, c, 262, 'fn', 'resume_a.pdf'); },
      (g, c) => { h('rect', { class: 'body plain', x: c - 70, y: 130, width: 140, height: 150 }, g); lines(g, c - 56, 154, [112, 96, 108, 70, 112, 90, 104, 60, 86]); },
      (g, c) => { h('rect', { class: 'body', x: c - 70, y: 130, width: 140, height: 150 }, g); word(g, c, 220, 'figure', '82%'); word(g, c, 250, 'sub', 'similarity'); },
      (g, c) => { h('rect', { class: 'body', x: c - 80, y: 130, width: 160, height: 150 }, g); [0, 1, 2].forEach((k) => { h('path', { class: 'inner', d: `M${c - 80} ${180 + k * 34}h160` }, g); word(g, c - 62, 168 + k * 34, 'rank', k + 1); }); lines(g, c - 40, 162, [90]); lines(g, c - 40, 196, [66]); lines(g, c - 40, 230, [48]); },
      (g, c) => { h('rect', { class: 'body plain', x: c - 70, y: 160, width: 140, height: 90 }, g); h('path', { class: 'bracket', d: `M${c - 76} 154h-8v102h8M${c + 76} 154h8v102h-8` }, g); lines(g, c - 56, 184, [112, 96, 108, 74]); },
      (g, c) => { h('rect', { class: 'body', x: c - 80, y: 150, width: 160, height: 110 }, g); for (const off of [6, 12]) h('path', { class: 'inner', d: `M${c - 80} ${260 - off}h160` }, g); word(g, c, 188, 'fn', 'resume_a.pdf'); word(g, c, 224, 'name', '82%'); },
    ];
    h('text', { class: 'th', x: 0, y: 100 }, layer).textContent = 'WHAT THE RESUME IS · ILLUSTRATIVE';
    h('path', { class: 'lane', d: `M${gap / 2} 330H${1320 - gap / 2}` }, layer);
    view.stations.forEach(([id, name, does, rub], i) => {
      const c = i * gap + gap / 2;
      const g = h('g', { class: 'node station form', style: `--i:${i * 4}`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${name}. ${does}. ${rub}` }, layer);
      forms[i](g, c);
      h('circle', { class: 'dot', cx: c, cy: 330, r: 13 }, g);
      word(g, c, 335, 'item', i + 1);
      word(g, c, 384, 'name', name);
      [[does, 414, 'item'], [rub, 484, 'note']].forEach(([text, y, cls]) => {
        const t = h('text', { class: cls, x: c, y, 'text-anchor': 'middle' }, g);
        X.wrap(t, text, gap - 24, c, 21, 3);
      });
      nodes.set(id, { g, box: { x: i * gap, y: 120, w: gap, h: 420 }, e: el.get(id) });
    });
    const slip = h('path', { class: 'traveller', d: 'M-9 -6h18v12h-18z' }, layer);
    slip.style.offsetPath = `path('M${gap / 2} 330H${1320 - gap / 2}')`;
    return { nodes, routes: new Map() };
  };

  X.builders.order = (view, layer) => {
    const built = X.builders.graph({ ...view, ledger: null, routes: [] }, layer);
    const route = (cls, d, tip, x, y, text) => {
      const g = h('g', { class: `route ${cls}` }, layer);
      h('path', { class: 'line', d }, g);
      h('path', { class: 'head', d: tip }, g);
      h('text', { x, y, 'text-anchor': 'middle' }, g).textContent = text;
      return g;
    };
    route('request order-sim', 'M300 105H508', 'M508 105l-10 -4v8z', 404, 94, 'sets the order');
    const why = route('response order-why', 'M300 405H780V352', 'M780 346l-4 10h8z', 540, 394, 'writes the reasons');
    h('path', { class: 'cross', d: X.SHAPES.error, transform: 'translate(650 405) scale(1.6)' }, why);
    X.drawLedger(layer, view.ledger);
    return built;
  };

  /* ---------- pull the plug ---------- */
  let plugTimers = [];
  function plug() {
    const cur = X.current();
    const off = params().get('off');
    plugTimers.forEach(clearTimeout);
    plugTimers = [];
    cur.lines.textContent = '';
    cur.say.textContent = '';
    if ($('#plug-says')) $('#plug-says').textContent = '';
    const parts = views.get('plug').parts.map(([id]) => id);
    const place = (id, row) => {
      const n = cur.nodes.get(id);
      const y = 30 + row * 41;
      n.g.style.transform = `translateY(${y - n.y0}px)`;
      n.box = { ...n.box, y };
    };
    for (const n of cur.nodes.values()) {
      n.g.classList.remove('offline', 'stops', 'degrades', 'keeps', 'dim');
      n.g.querySelector('.tag')?.remove();
    }
    const hit = L.impact[off];
    if (!hit) {
      parts.forEach(place);
      h('text', { class: 'note', x: 0, y: 636 }, cur.say).textContent = 'Choose a service on the left to take it offline. Choose it again to bring it back.';
      return;
    }
    const src = cur.nodes.get(off);
    src.g.classList.add('offline');
    tag(src, 'OFFLINE');
    // Affected parts gather at the top: what stops, what suffers, what still works.
    const groups = [['stops', hit.stops, 'STOPS'], ['degrades', hit.degrades, 'DEGRADED'], ['keeps', hit.keeps, 'STILL WORKS']];
    const named = groups.flatMap((g) => g[1]);
    const order = [...named, ...parts.filter((id) => !named.includes(id))];
    order.forEach(place);
    for (const id of parts) cur.nodes.get(id).g.classList.toggle('dim', !named.includes(id));
    for (const [id, n] of cur.nodes) if (!parts.includes(id) && id !== off) n.g.classList.add('dim');
    let row = 0;
    const from = [src.box.x + src.box.w, src.box.y + src.box.h / 2];
    groups.forEach(([cls, ids, word], g) => {
      const top = 30 + row * 41;
      const bottom = top + ids.length * 41 - 6;
      row += ids.length;
      const run = () => {
        for (const id of ids) { const n = cur.nodes.get(id); n.g.classList.add(cls); tag(n, word); }
        if (cls === 'keeps' || !ids.length) return;
        const mid = (top + bottom) / 2;
        const x = 520 + g * 80;
        h('path', { class: `spread ${cls}`, d: `M${from}H${x}V${mid}H736` }, cur.lines);
        h('path', { class: `spread ${cls}`, d: `M748 ${top}H736V${bottom}H748` }, cur.lines);
      };
      if (state.motion) plugTimers.push(setTimeout(run, 250 + g * 450)); else run();
    });
    const words = `${name(off)} is down. ${el.get(off).onFailure || ''} ${hit.note || ''}`;
    X.wrap(h('text', { class: 'say-text', x: 0, y: 628 }, cur.say), words, 1300, 0, 26, 2);
    let o = $('#plug-says');
    if (!o) { o = html('p', { id: 'plug-says', class: 'sr', 'aria-live': 'polite' }, $('#stage')); }
    html('span', { text: `${words} ${groups.map(([, ids, word]) => ids.map((id) => `${name(id)}: ${word.toLowerCase()}`).join('; ')).join('; ')}` }, o);
  }
  function tag(n, word) {
    n.g.querySelector('.tag')?.remove();
    h('text', { class: 'tag', x: n.box.x + n.box.w - 10, y: n.y0 + n.box.h / 2 + 4, 'text-anchor': 'end' }, n.g).textContent = word;
  }
  // On the plug plate, choosing a service pulls or restores it instead of opening the folio.
  X.onActivate = (id) => {
    if (state.view !== 'plug' || !L.impact[id]) return false;
    X.go(params().get('off') === id ? { view: 'plug' } : { view: 'plug', off: id });
    return true;
  };

  function footBar(id) {
    $(`#${id}`)?.remove();
    const bar = html('p', { id }, null);
    $('#foot').appendChild(bar);
    return bar;
  }

  /* ---------- lenses ---------- */
  const kindPlace = (e) => {
    if (['page', 'component'].includes(e.kind) || ['store.session', 'store.local', 'module.firebase', 'app.web'].includes(e.id)) return 'Browser';
    if (e.kind === 'endpoint' || e.kind === 'rule' || ['app.server', 'rule.keys'].includes(e.id)) return 'Server';
    if (e.kind === 'external' || ['store.users', 'store.history'].includes(e.id)) return 'Third party';
    return null;
  };
  function lensTag(lens, e) {
    if (lens.all) return !lens.kinds || lens.kinds.includes(e.kind) ? lens.all : null;
    if (lens.id === 'status') return e.status === 'built' ? 'Built' : e.status[0].toUpperCase() + e.status.slice(1);
    if (lens.id === 'where') return kindPlace(e);
    return Object.entries(lens.tags).find(([, ids]) => ids.includes(e.id))?.[0] || null;
  }
  function applyLens() {
    const cur = X.current();
    const lens = L.lenses.find((l) => l.id === state.lens);
    svg.querySelectorAll('.lens').forEach((n) => n.remove());
    $('#lensbar')?.remove();
    if (!lens || state.story || state.view === 'plug' || state.view === 'canvas') return;
    for (const n of cur.nodes.values()) {
      const word = lensTag(lens, n.e);
      n.g.classList.toggle('dim', !word);
      if (!word || !n.g.querySelector('.body')) continue;
      const g = h('g', { class: 'lens' }, n.g);
      const low = n.g.classList.contains('screen');
      const t = h('text', { x: n.box.x + n.box.w - 8, y: low ? n.box.y + n.box.h + 4 : n.box.y + 4, 'text-anchor': 'end' }, g);
      t.textContent = word.toUpperCase();
      const b = t.getBBox();
      g.insertBefore(h('rect', { x: b.x - 5, y: b.y - 2, width: b.width + 10, height: b.height + 4, rx: 2 }), t);
    }
    const bar = footBar('lensbar');
    html('span', { class: 'caps', text: `Lens · ${lens.name}` }, bar);
    html('span', { text: lens.says }, bar);
    html('button', { class: 'link', text: 'Remove', on: { click: () => { state.lens = null; address(null); X.route(); } } }, bar);
  }

  function address(lens) {
    const p = params();
    if (lens) p.set('lens', lens); else p.delete('lens');
    history.replaceState(null, '', `#${p}`);
    X.stay();
  }

  /* ---------- trace one action across plates, down to files ---------- */
  function trace(id) {
    $('.sheet')?.remove();
    const sheet = html('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Trace' }, document.body);
    const flows = A.stories.filter((s) => s.id.startsWith('flow-'));
    const story = stories.get(id);
    html('h2', { text: story ? `Trace: ${story.title}` : 'Trace one action' }, sheet);
    if (!story) {
      const list = html('ol', {}, sheet);
      for (const s of flows) html('p', { text: s.title }, html('button', { on: { click: () => trace(s.id) } }, html('li', {}, list)));
      return;
    }
    html('button', { class: 'link', text: 'Another action', on: { click: () => trace() } }, sheet);
    const list = html('ol', { class: 'hops' }, sheet);
    const seen = new Set();
    for (const step of story.chapters.flatMap((c) => c.steps)) {
      for (const eid of step.focus) {
        const e = el.get(eid);
        if (!e || seen.has(eid)) continue;
        seen.add(eid);
        const li = html('li', {}, list);
        html('p', { text: e.name }, li);
        for (const ev of state.plain ? [] : e.evidence || []) html('code', { text: `${ev.file} · ${ev.symbol}` }, li);
        const on = A.views.filter((v) => [v.nodes, v.rows, v.stations, v.screens].some((l) => (l || []).some((n) => n[0] === eid)) || (v.lanes || []).includes(eid));
        for (const v of on) html('button', { class: 'link', text: v.scope, on: { click: () => { sheet.remove(); X.go({ view: v.id, sel: eid }); } } }, li);
      }
    }
  }

  /* ---------- set pieces ---------- */
  let ride = 0;
  let riding = false;
  function endRide() {
    ride += 1;
    if (!riding) return;
    riding = false;
    svg.querySelectorAll('.ride').forEach((n) => n.remove());
    X.emphasise();
    X.fly(X.home(), 600);
  }
  function rideRequest(viewId) {
    X.go({ view: viewId });
    const me = ++ride;
    riding = true;
    setTimeout(() => {
      const cur = X.current();
      const play = views.get(viewId).play || [];
      X.clearPackets();
      let k = 0;
      const hop = () => {
        if (me !== ride || state.view !== viewId || k >= play.length) { if (me === ride && state.view === viewId) { riding = false; X.emphasise(); X.fly(X.home(), 900); } return; }
        const [edge, , type] = play[k];
        const r = cur.routes.get(edge);
        k += 1;
        if (!r) { hop(); return; }
        const rm = X.rel.get(edge);
        X.emphasise([rm.from, rm.to]);
        r.g.classList.add('live');
        X.fly(X.focusBox([rm.from, rm.to], [edge]), 900);
        const g = h('g', { class: `packet ride t-${type || r.type}` }, cur.layer);
        h('path', { d: X.SHAPES[type || r.type] || X.SHAPES.request }, g);
        h('circle', { class: 'disc', cy: 21, r: 10 }, g);
        h('text', { y: 25, 'text-anchor': 'middle' }, g).textContent = k;
        const len = r.path.getTotalLength();
        const t0 = performance.now();
        const move = (now) => {
          const f = state.motion ? Math.min(1, (now - t0) / 1600) : 1;
          const p = r.path.getPointAtLength(len * f);
          g.setAttribute('transform', `translate(${p.x} ${p.y})`);
          if (me !== ride) { g.remove(); return; }
          if (f < 1) requestAnimationFrame(move); else setTimeout(() => { g.remove(); hop(); }, 500);
        };
        requestAnimationFrame(move);
      };
      hop();
    }, 500);
  }
  let built = 0;
  function assemble(viewId) {
    X.go({ view: viewId });
    clearTimeout(built);
    setTimeout(() => {
      const cur = X.current();
      X.clearPackets();
      const after = cur.nodes.size * 260 + 300;
      let k = 0;
      for (const r of cur.routes.values()) {
        const line = r.g.querySelector('path.line');
        r.g.style.setProperty('--d', `${after + k * 220}ms`);
        line.style.setProperty('--len', line.getTotalLength());
        k += 1;
      }
      cur.layer.classList.remove('plate-enter', 'assemble');
      void svg.getBoundingClientRect();
      cur.layer.classList.add('assemble');
      built = setTimeout(() => { cur.layer.classList.remove('assemble'); if (state.view === viewId && !state.story && !$('.sheet')) X.route(); }, after + k * 220 + 1000);
    }, 60);
  }
  let orderTimer = 0;
  function orderPlate() {
    const cur = X.current();
    const ledger = cur.layer.querySelector('.ledger');
    clearTimeout(orderTimer);
    const bar = footBar('orderbar');
    const set = (up) => {
      clearTimeout(orderTimer);
      ledger.setAttribute('data-screen', up ? 'explained' : 'failed');
      const gemini = cur.nodes.get('ext.gemini');
      gemini.g.classList.toggle('offline', !up);
      gemini.g.querySelector('.tag')?.remove();
      if (!up) h('text', { class: 'tag', x: gemini.box.x + gemini.box.w - 12, y: gemini.box.y + 22, 'text-anchor': 'end' }, gemini.g).textContent = 'OFFLINE';
      cur.layer.querySelector('.order-why').classList.toggle('broken', !up);
      for (const b of bar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.up === String(up)));
    };
    for (const [up, text] of [[true, 'Model answers'], [false, 'Model fails']]) html('button', { class: 'link', text, 'data-up': String(up), on: { click: () => set(up) } }, bar);
    ledger.setAttribute('data-screen', 'arrival');
    cur.nodes.get('ext.gemini').g.classList.remove('offline');
    orderTimer = setTimeout(() => set(true), state.motion ? 1400 : 0);
  }

  const pieces = [
    ['The heartbeat', 'Ranking performed beside the system answering', () => X.go({ story: 'flow-rank', step: 2 })],
    ['Ride the request', 'The camera follows one ranking, hop by hop', () => rideRequest('heartbeat')],
    ['Pull the plug', 'Take a service offline and watch the effect', () => X.go({ view: 'plug' })],
    ['The assembly', 'The system builds itself piece by piece', () => assemble('containers')],
    ['One resume', 'The forms a single resume takes', () => X.go({ view: 'one-resume' })],
    ['The order holds', 'Take the model away from the ledger', () => X.go({ view: 'order' })],
    ['Exploded view', 'The layers lifted apart', () => X.go({ view: 'exploded' })],
  ];

  // The monogram is for the first load only; left in place it would replay when motion is switched back on.
  const mono = $('#monogram');
  mono?.addEventListener('animationend', () => mono.remove());
  setTimeout(() => mono?.remove(), 1500);

  /* ---------- the lifted floors tilt very slightly with the pointer ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('pointermove', (ev) => {
    const tilt = state.view === 'exploded' && state.motion && !calm.matches;
    $('#stage').style.transform = tilt ? `perspective(1600px) rotateX(${((0.5 - ev.clientY / innerHeight) * 2).toFixed(2)}deg) rotateY(${((ev.clientX / innerWidth - 0.5) * 2.4).toFixed(2)}deg)` : '';
  }, { passive: true });
  addEventListener('hashchange', () => { $('#stage').style.transform = ''; });

  /* ---------- gallery: performs real flows while nobody is touching ---------- */
  let gallery = 0;
  let idle = 0;
  const tour = () => A.views.filter((v) => v.play && !v.internal).map((v) => v.id);
  function stopGallery() { clearInterval(gallery); gallery = 0; document.body.classList.remove('gallery'); }
  // Moves replace the address, so Back still leads where the reader was.
  const show = (view) => { history.replaceState(null, '', `#view=${view}`); X.route(); };
  function startGallery() {
    stopGallery();
    const list = tour();
    if (!list.length || state.story || !state.motion) return;
    let k = 0;
    $('.sheet')?.remove();
    document.body.classList.add('gallery');
    show(list[0]);
    gallery = setInterval(() => { k = (k + 1) % list.length; show(list[k]); }, 9000);
  }
  // By itself it starts only from the cover or the map, with nothing open.
  const resting = () => ['', 'view=containers'].includes(location.hash.slice(1)) && !$('.sheet') && $('#search').hidden;
  function wait() {
    clearTimeout(idle);
    idle = setTimeout(() => { if (resting()) startGallery(); }, 120000);
  }
  function touched() {
    stopGallery();
    endRide();
    wait();
  }
  for (const ev of ['keydown', 'pointerdown', 'wheel']) addEventListener(ev, touched, { capture: true, passive: true });
  addEventListener('pointermove', () => { if (gallery) stopGallery(); wait(); }, { passive: true });
  addEventListener('popstate', stopGallery);

  /* ---------- you are here ---------- */
  const inset = h('svg', { id: 'inset', 'aria-hidden': 'true' }, null);
  $('#stage').appendChild(inset);
  new MutationObserver(() => {
    const [x, y, w, hh] = svg.getAttribute('viewBox').split(' ').map(Number);
    const zoomed = w < 1150 && !state.story && !X.current().tap;
    inset.style.display = zoomed ? '' : 'none';
    if (!zoomed) return;
    inset.textContent = '';
    inset.setAttribute('viewBox', '-20 -20 1360 696');
    for (const n of X.current().nodes.values()) h('rect', { x: n.box.x, y: n.box.y, width: n.box.w, height: n.box.h }, inset);
    h('rect', { class: 'here', x, y, width: w, height: hh }, inset);
  }).observe(svg, { attributes: true, attributeFilter: ['viewBox'] });

  /* ---------- export the current plate ---------- */
  const STYLE = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'opacity', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-anchor', 'paint-order', 'display', 'transform'];
  function plateSVG() {
    const copy = svg.cloneNode(true);
    const src = [svg, ...svg.querySelectorAll('*')];
    const dst = [copy, ...copy.querySelectorAll('*')];
    // The travelling slip only means something in motion.
    const moving = [...copy.querySelectorAll('.traveller')];
    src.forEach((n, i) => {
      const s = getComputedStyle(n);
      dst[i].setAttribute('style', STYLE.filter((p) => p !== 'transform' || s.getPropertyValue(p) !== 'none').map((p) => `${p}:${s.getPropertyValue(p)}`).join(';'));
    });
    moving.forEach((n) => n.remove());
    const [x, y, w, hh] = svg.getAttribute('viewBox').split(' ').map(Number);
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('width', w);
    copy.setAttribute('height', hh + 60);
    copy.setAttribute('viewBox', `${x} ${y - 60} ${w} ${hh + 60}`);
    const css = getComputedStyle(document.documentElement);
    const bg = h('rect', { x, y: y - 60, width: w, height: hh + 60, style: `fill:${css.getPropertyValue('--canvas')}` });
    copy.insertBefore(bg, copy.firstChild);
    h('text', { x: x + 8, y: y - 22, style: `fill:${css.getPropertyValue('--text')};font:500 28px 'Cormorant Garamond',serif` }, copy).textContent = $('#title').textContent;
    const fonts = [...document.querySelector('style').textContent.matchAll(/@font-face\{[^}]*\}/g)].map((m) => m[0]).join('');
    h('style', {}, copy).textContent = fonts;
    return new XMLSerializer().serializeToString(copy);
  }
  function save(blob, file) {
    const a = html('a', { href: URL.createObjectURL(blob), download: file });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const saveSVG = () => save(new Blob([plateSVG()], { type: 'image/svg+xml' }), `hiresight-${state.view}.svg`);
  function savePNG() {
    // The whole canvas is larger than a browser can paint into one image; its drawing saves as SVG instead.
    if (state.view === 'canvas') { saveSVG(); return; }
    const img = new Image();
    img.onload = () => {
      const c = html('canvas', { width: img.width * 2, height: img.height * 2 });
      const ctx = c.getContext('2d');
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      c.toBlob((b) => save(b, `hiresight-${state.view}.png`));
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(plateSVG())}`;
  }

  /* ---------- the tools sheet and keys ---------- */
  function tools() {
    if ($('.sheet')) { $('.sheet').remove(); return; }
    const sheet = html('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Tools' }, document.body);
    const group = (title, items) => {
      html('h2', { text: title }, sheet).style.marginTop = '24px';
      const list = html('ol', {}, sheet);
      for (const [k, t, fn] of items) {
        const b = html('button', { on: { click: () => { sheet.remove(); fn(); } } }, html('li', {}, list));
        html('span', { class: 'caps', text: k }, b);
        if (t) html('p', { text: t }, b);
      }
    };
    group('Set pieces', pieces);
    group('Lenses', L.lenses.map((l) => [l.name, l.says, () => { state.lens = l.id; if (l.plate) X.go({ view: l.plate, lens: l.id }); else if (state.story || !params().has('view') || ['plug', 'canvas'].includes(state.view)) X.go({ view: 'containers', lens: l.id }); else { address(l.id); X.route(); } }]));
    group('More', [['Trace an action', A.edition === 'shareable' ? 'One action across the plates that draw it' : 'One action across the plates that draw it, down to the files', () => trace()], ['Gallery', 'Perform the living plates on a loop (G)', startGallery], ['Save plate as SVG', '', saveSVG], ['Save plate as PNG', '', savePNG]]);
  }
  $('#more').addEventListener('click', tools);
  addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.target.tagName === 'INPUT' || state.story) return;
    const k = ev.key.toLowerCase();
    if (k === 'l') tools();
    else if (k === 'g') startGallery();
    else if (k === 'i') X.go({ view: 'plug' });
    else if (k === 'x') X.go(state.view === 'exploded' && params().get('flat') !== '1' ? { view: 'exploded', flat: 1 } : { view: 'exploded' });
  });
  new MutationObserver((changes) => {
    for (const n of changes.flatMap((c) => [...c.addedNodes])) {
      if (!n.classList?.contains('sheet')) continue;
      const before = document.activeElement;
      const close = html('button', { class: 'link close', text: 'Close', on: { click: () => { n.remove(); before?.focus?.(); } } }, null);
      n.prepend(close);
      close.focus();
    }
  }).observe(document.body, { childList: true });

  /* ---------- after every change of place ---------- */
  addEventListener('atlas:shown', () => {
    $('#orderbar')?.remove();
    $('#lensbar')?.remove();
    if (!state.story && state.view === 'plug') plug();
    if (!state.story && state.view === 'order') orderPlate();
    if (!state.story && state.view === 'exploded') exploded();
    if (params().has('lens')) state.lens = params().get('lens');
    else if (state.lens && params().has('view')) address(state.lens);
    applyLens();
  });
  let lifting = 0;
  function exploded() {
    const cur = X.current();
    const flat = params().get('flat') === '1';
    const bar = footBar('orderbar');
    html('button', { class: 'link', text: flat ? 'Lift apart' : 'Fold flat', on: { click: () => X.go(flat ? { view: 'exploded' } : { view: 'exploded', flat: 1 }) } }, bar);
    const to = flat ? 0 : 1;
    const from = cur.at;
    const me = ++lifting;
    const start = performance.now();
    const step = (now) => {
      if (me !== lifting || X.current() !== cur) return;
      const k = state.motion ? Math.min(1, (now - start) / 700) : 1;
      cur.at = from + (to - from) * (1 - (1 - k) ** 3);
      cur.draw(cur.at);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  setInterval(() => X.speaker(), 1000);
  wait();
  X.tools = { trace, rideRequest, assemble, startGallery, stopGallery, plateSVG };
})();
