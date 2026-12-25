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
    view.externals.forEach(([id, text], i) => box(layer, nodes, id, 0, 46 + i * 72, 330, 54, text, i));
    view.parts.forEach(([id, text], i) => box(layer, nodes, id, 760 + (i % 2) * 290, 46 + Math.floor(i / 2) * 72, 270, 54, text, i + 8));
    const say = h('g', { class: 'say' }, layer);
    return { nodes, routes: new Map(), lines, say };
  };

  X.builders.exploded = (view, layer) => {
    const nodes = new Map();
    const flat = params().get('flat') === '1';
    const floors = view.floors.map(([title, items], f) => {
      const g = h('g', { class: 'floor', style: `--i:${f}` }, layer);
      const y = 20 + f * 160;
      const skew = flat ? 0 : 120;
      h('path', { class: 'slab', d: `M${skew} ${y}H1320L${1320 - skew} ${y + 112}H0Z` }, g);
      h('text', { class: 'th', x: skew + 16, y: y + 24 }, g).textContent = title.toUpperCase();
      return { g, y, items };
    });
    const at = (f, i) => {
      const n = floors[f].items.length;
      const w = 210;
      return { x: 150 + i * ((1020 - w) / Math.max(1, n - 1)), y: floors[f].y + 40, w, h: 46 };
    };
    for (const [a, i, b, j] of view.links) {
      const p = at(a, i);
      const q = at(b, j);
      const mid = q.y - 22;
      h('path', { class: 'riser', d: `M${p.x + p.w / 2} ${p.y + p.h}V${mid}H${q.x + q.w / 2}V${q.y}` }, floors[a].g);
    }
    floors.forEach((fl, f) => fl.items.forEach(([id, text], i) => { const b = at(f, i); box(fl.g, nodes, id, b.x, b.y, b.w, b.h, text, f * 4 + i); }));
    return { nodes, routes: new Map(), floors: floors.map((f) => f.g) };
  };

  X.builders.order = (view, layer) => {
    const built = X.builders.graph({ ...view, ledger: null, routes: [] }, layer);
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
    for (const n of cur.nodes.values()) {
      n.g.classList.remove('offline', 'stops', 'degrades', 'keeps', 'dim');
      n.g.querySelector('.tag')?.remove();
    }
    const hit = L.impact[off];
    if (!hit) {
      h('text', { class: 'note', x: 0, y: 636 }, cur.say).textContent = 'Choose a service on the left to take it offline. Choose it again to bring it back.';
      return;
    }
    const src = cur.nodes.get(off);
    src.g.classList.add('offline');
    tag(src, 'OFFLINE');
    const touched = new Set([off, ...hit.stops, ...hit.degrades, ...hit.keeps]);
    for (const [id, n] of cur.nodes) n.g.classList.toggle('dim', !touched.has(id));
    const effects = [...hit.stops.map((id) => [id, 'stops', 'STOPS']), ...hit.degrades.map((id) => [id, 'degrades', 'DEGRADED']), ...hit.keeps.map((id) => [id, 'keeps', 'STILL WORKS'])];
    effects.forEach(([id, cls, word], i) => {
      const run = () => {
        const n = cur.nodes.get(id);
        if (!n) return;
        n.g.classList.add(cls);
        tag(n, word);
        if (cls === 'keeps') return;
        const a = [src.box.x + src.box.w, src.box.y + src.box.h / 2];
        const b = [n.box.x, n.box.y + n.box.h / 2];
        // Run in the empty middle, then along the gap above the target's row.
        const lane = n.box.y - 12;
        const end = n.box.x > 900 ? `H${n.box.x + 40}V${n.box.y}` : `H${n.box.x - 14}V${b[1]}H${b[0]}`;
        h('path', { class: `spread ${cls}`, d: `M${a}H${500 + i * 14}V${lane}${end}` }, cur.lines);
      };
      if (state.motion) plugTimers.push(setTimeout(run, 250 + i * 180)); else run();
    });
    h('text', { class: 'note say-text', x: 0, y: 636 }, cur.say).textContent = `${name(off)} is down. ${el.get(off).onFailure || ''}`;
  }
  function tag(n, word) {
    n.g.querySelector('.tag')?.remove();
    h('text', { class: 'tag', x: n.box.x + n.box.w - 10, y: n.box.y + n.box.h / 2 + 4, 'text-anchor': 'end' }, n.g).textContent = word;
  }
  // On the plug plate, choosing a service pulls or restores it instead of opening the folio.
  X.onActivate = (id) => {
    if (state.view !== 'plug' || !L.impact[id]) return false;
    X.go(params().get('off') === id ? { view: 'plug' } : { view: 'plug', off: id });
    return true;
  };

  /* ---------- lenses ---------- */
  const kindPlace = (e) => {
    if (['page', 'component'].includes(e.kind) || ['store.session', 'store.local', 'module.firebase', 'app.web'].includes(e.id)) return 'Browser';
    if (e.kind === 'endpoint' || e.kind === 'rule' || ['app.server', 'rule.keys'].includes(e.id)) return 'Server';
    if (e.kind === 'external' || ['store.users', 'store.history'].includes(e.id)) return 'Third party';
    return null;
  };
  function lensTag(lens, e) {
    if (lens.all) return lens.all;
    if (lens.id === 'status') return e.status === 'built' ? 'Built' : e.status[0].toUpperCase() + e.status.slice(1);
    if (lens.id === 'where') return kindPlace(e);
    return Object.entries(lens.tags).find(([, ids]) => ids.includes(e.id))?.[0] || null;
  }
  function applyLens() {
    const cur = X.current();
    const lens = L.lenses.find((l) => l.id === state.lens);
    svg.querySelectorAll('.lens').forEach((n) => n.remove());
    $('#lensbar')?.remove();
    if (!lens || state.story) return;
    for (const n of cur.nodes.values()) {
      const word = lensTag(lens, n.e);
      n.g.classList.toggle('dim', !word);
      if (!word || !n.g.querySelector('.body')) continue;
      const g = h('g', { class: 'lens' }, n.g);
      const t = h('text', { x: n.box.x + n.box.w - 8, y: n.box.y + 4, 'text-anchor': 'end' }, g);
      t.textContent = word.toUpperCase();
      const b = t.getBBox();
      g.insertBefore(h('rect', { x: b.x - 5, y: b.y - 2, width: b.width + 10, height: b.height + 4, rx: 2 }), t);
    }
    const bar = html('p', { id: 'lensbar' }, $('#stage'));
    html('span', { class: 'caps', text: `Lens · ${lens.name}` }, bar);
    html('span', { text: lens.says }, bar);
    html('button', { class: 'link', text: 'Remove', on: { click: () => { state.lens = null; X.route(); } } }, bar);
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
        for (const ev of e.evidence || []) html('code', { text: `${ev.file} · ${ev.symbol}` }, li);
        const on = A.views.filter((v) => [v.nodes, v.rows, v.stations, v.screens].some((l) => (l || []).some((n) => n[0] === eid)) || (v.lanes || []).includes(eid));
        for (const v of on.slice(0, 4)) html('button', { class: 'link', text: v.scope, on: { click: () => { sheet.remove(); X.go({ view: v.id, sel: eid }); } } }, li);
      }
    }
  }

  /* ---------- set pieces ---------- */
  let ride = 0;
  function rideRequest(viewId) {
    X.go({ view: viewId });
    const me = ++ride;
    setTimeout(() => {
      const cur = X.current();
      const play = views.get(viewId).play || [];
      X.clearPackets();
      let k = 0;
      const hop = () => {
        if (me !== ride || state.view !== viewId || k >= play.length) { if (me === ride && state.view === viewId) { X.emphasise(); X.fly(X.home(), 900); } return; }
        const [edge, text, type] = play[k];
        const r = cur.routes.get(edge);
        k += 1;
        if (!r) { hop(); return; }
        const rm = X.rel.get(edge);
        X.emphasise([rm.from, rm.to]);
        r.g.classList.add('live');
        const b = r.path.getBBox();
        const w = Math.max(760, b.width + 420, (b.height + 260) * (1320 / 656));
        X.fly([b.x + b.width / 2 - w / 2, b.y + b.height / 2 - (w * 656) / 2640, w, (w * 656) / 1320], 900);
        const g = h('g', { class: `packet ride t-${type || r.type}` }, cur.layer);
        h('path', { d: X.SHAPES[type || r.type] || X.SHAPES.request }, g);
        h('text', { y: -14, 'text-anchor': 'middle' }, g).textContent = `${k}. ${text || ''}`;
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
  function assemble(viewId) {
    X.go({ view: viewId });
    setTimeout(() => {
      const layer = X.current().layer;
      layer.classList.remove('plate-enter', 'assemble');
      void svg.getBoundingClientRect();
      layer.classList.add('assemble');
    }, 60);
  }
  let orderTimer = 0;
  function orderPlate() {
    const cur = X.current();
    const ledger = cur.layer.querySelector('.ledger');
    let bar = $('#orderbar');
    bar?.remove();
    clearTimeout(orderTimer);
    bar = html('p', { id: 'orderbar' }, $('#stage'));
    const set = (up) => {
      ledger.setAttribute('data-screen', up ? 'explained' : 'ranked');
      cur.nodes.get('ext.gemini').g.classList.toggle('offline', !up);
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

  /* ---------- gallery: performs real flows while nobody is touching ---------- */
  let gallery = 0;
  let idle = 0;
  const tour = () => A.views.filter((v) => v.play && !v.internal).map((v) => v.id);
  function stopGallery() { clearInterval(gallery); gallery = 0; document.body.classList.remove('gallery'); }
  function startGallery() {
    stopGallery();
    const list = tour();
    if (!list.length || state.story || !state.motion) return;
    let k = 0;
    document.body.classList.add('gallery');
    X.go({ view: list[0] });
    gallery = setInterval(() => { k = (k + 1) % list.length; X.go({ view: list[k] }); }, 9000);
  }
  function touched() {
    stopGallery();
    ride += 1;
    clearTimeout(idle);
    idle = setTimeout(startGallery, 120000);
  }
  // Moving between places is not idling either; the gallery's own moves do not count.
  addEventListener('hashchange', () => { if (!gallery) { clearTimeout(idle); idle = setTimeout(startGallery, 120000); } });
  for (const ev of ['keydown', 'pointerdown', 'wheel']) addEventListener(ev, touched, { capture: true, passive: true });

  /* ---------- you are here ---------- */
  const inset = h('svg', { id: 'inset', 'aria-hidden': 'true' }, null);
  $('#stage').appendChild(inset);
  new MutationObserver(() => {
    const [x, y, w, hh] = svg.getAttribute('viewBox').split(' ').map(Number);
    const zoomed = w < 1150 && !state.story;
    inset.style.display = zoomed ? '' : 'none';
    if (!zoomed) return;
    inset.textContent = '';
    inset.setAttribute('viewBox', '-20 -20 1360 696');
    for (const n of X.current().nodes.values()) h('rect', { x: n.box.x, y: n.box.y, width: n.box.w, height: n.box.h }, inset);
    h('rect', { class: 'here', x, y, width: w, height: hh }, inset);
  }).observe(svg, { attributes: true, attributeFilter: ['viewBox'] });

  /* ---------- export the current plate ---------- */
  const STYLE = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'opacity', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-anchor', 'paint-order', 'display'];
  function plateSVG() {
    const copy = svg.cloneNode(true);
    const src = [svg, ...svg.querySelectorAll('*')];
    const dst = [copy, ...copy.querySelectorAll('*')];
    src.forEach((n, i) => {
      const s = getComputedStyle(n);
      dst[i].setAttribute('style', STYLE.map((p) => `${p}:${s.getPropertyValue(p)}`).join(';'));
    });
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
    group('Lenses', L.lenses.map((l) => [l.name, l.says, () => { state.lens = l.id; if (state.story || !params().has('view')) X.go({ view: 'containers' }); else X.route(); }]));
    group('More', [['Trace an action', 'One action across every plate, down to the files', () => trace()], ['Gallery', 'Perform the living plates on a loop (G)', startGallery], ['Save plate as SVG', '', saveSVG], ['Save plate as PNG', '', savePNG]]);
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
  svg.addEventListener('pointermove', (ev) => {
    if (state.view !== 'exploded' || !state.motion || params().get('flat') === '1') return;
    const r = svg.getBoundingClientRect();
    const dx = (ev.clientX - r.left) / r.width - 0.5;
    X.current().floors.forEach((f, i) => f.setAttribute('transform', `translate(${(dx * (i - 1.5) * 10).toFixed(1)} 0)`));
  });

  /* ---------- after every change of place ---------- */
  addEventListener('atlas:shown', () => {
    $('#orderbar')?.remove();
    $('#lensbar')?.remove();
    if (!state.story && state.view === 'plug') plug();
    if (!state.story && state.view === 'order') orderPlate();
    if (!state.story && state.view === 'exploded') exploded();
    applyLens();
  });
  function exploded() {
    let bar = $('#orderbar');
    bar = html('p', { id: 'orderbar' }, $('#stage'));
    const flat = params().get('flat') === '1';
    html('button', { class: 'link', text: flat ? 'Lift apart' : 'Fold flat', on: { click: () => X.go(flat ? { view: 'exploded' } : { view: 'exploded', flat: 1 }) } }, bar);
  }
  setInterval(() => X.speaker(), 1000);
  idle = setTimeout(startGallery, 120000);
  X.tools = { trace, rideRequest, assemble, startGallery, stopGallery, plateSVG };
})();
