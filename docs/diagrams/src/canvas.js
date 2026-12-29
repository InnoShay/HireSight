/* The whole atlas on one sheet: districts of plates around the system map, revealed in layers as you come closer. */
(() => {
  const X = window.atlas;
  const { h, views, svg, state } = X;
  const PW = 1500;
  const PH = 960;
  const GAP = 420;
  const HEAD = 420;
  // Two bands of districts. A plate that no district names falls into Reference, so none can be left out.
  const BANDS = [
    [['The product', 3, ['overview', 'context', 'journey', 'screens', 'status', 'states-ui']],
      ['How it is built', 4, ['containers', 'components-web', 'components-server', 'dataflow', 'exploded']],
      ['What happens', 4, ['flow-signin', 'flow-upload', 'heartbeat', 'flow-explain', 'flow-optimize', 'flow-history', 'flow-delete', 'flow-contact']]],
    [['Data and ranking', 3, ['domain', 'data', 'scoring', 'states-run', 'one-resume', 'order']],
      ['When it fails', 2, ['failure', 'plug']],
      ['How it ships', 2, ['delivery', 'repo', 'dependencies', 'lifecycle']],
      ['Reference', 4, null]],
  ];
  const HERO = 'containers';

  X.builders.canvas = (canvas, layer) => {
    // No entrance animation here: it would override the opacity each layer of detail is shown with.
    layer.setAttribute('class', state.plain ? 'atlas-canvas plain' : 'atlas-canvas');
    const named = new Set(BANDS.flat().flatMap((d) => d[2] || []));
    const rest = [...views.keys()].filter((id) => id !== canvas.id && !named.has(id));
    const tiles = new Map();
    const marks = [];
    let y = 0;
    let width = 0;
    for (const band of BANDS) {
      let x = 0;
      let tallest = 0;
      for (const [name, cols, ids] of band) {
        const list = (ids || rest).filter((id) => views.has(id));
        if (!list.length) continue;
        // The map takes two cells each way; the others flow around it.
        const used = new Set();
        const free = (c, r, n) => c + n <= cols && [...Array(n * n)].every((_, k) => !used.has(`${c + (k % n)},${r + Math.floor(k / n)}`));
        let rows = 0;
        for (const id of list) {
          const n = id === HERO ? 2 : 1;
          let c = 0;
          let r = 0;
          while (!free(c, r, n)) { c += 1; if (c + n > cols) { c = 0; r += 1; } }
          for (let k = 0; k < n * n; k += 1) used.add(`${c + (k % n)},${r + Math.floor(k / n)}`);
          rows = Math.max(rows, r + n);
          tiles.set(id, { x: x + c * PW, y: y + HEAD + r * PH, scale: n });
        }
        marks.push({ name, x, y, w: cols * PW - 180, h: HEAD + rows * PH - 100 });
        x += cols * PW + GAP;
        tallest = Math.max(tallest, HEAD + rows * PH);
      }
      width = Math.max(width, x - GAP);
      y += tallest + GAP;
    }
    const world = [-200, -200, width + 400, y - GAP + 400];

    for (const m of marks) {
      const g = h('g', { class: 'district' }, layer);
      h('rect', { x: m.x - 90, y: m.y, width: m.w + 180, height: m.h, rx: 24 }, g);
      h('text', { x: m.x, y: m.y + 175 }, g).textContent = m.name;
    }
    const nodes = new Map();
    for (const [id, t] of tiles) {
      const v = views.get(id);
      const g = h('g', { class: `tile${t.scale > 1 ? ' hero' : ''}`, transform: `translate(${t.x} ${t.y}) scale(${t.scale})`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `Plate ${v.plate}, ${v.scope}. ${v.title}` }, layer);
      h('rect', { class: 'sheet-of', x: -40, y: -200, width: 1400, height: 896, rx: 8 }, g);
      const body = h('g', { class: 'tile-body' }, g);
      const built = X.builders[v.type || 'graph'](v, body);
      // A long table is shrunk to stay inside its sheet.
      const k = Math.min(1, 656 / (built.height || 656));
      if (k < 1) body.setAttribute('transform', `translate(${660 * (1 - k)} 0) scale(${k})`);
      for (const n of body.querySelectorAll('[tabindex]')) n.removeAttribute('tabindex');
      for (const n of built.nodes.values()) {
        const ev = n.e?.evidence?.[0];
        if (!ev || state.plain || !n.g.classList.contains('node') || n.g.classList.contains('person')) continue;
        const under = [...built.nodes.values()].some(({ box: o }) => o !== n.box && o.x < n.box.x + n.box.w && o.x + o.w > n.box.x && o.y >= n.box.y + n.box.h && o.y < n.box.y + n.box.h + 14);
        if (under) continue;
        const full = `${ev.file} · ${ev.symbol}`;
        const fits = Math.floor(n.box.w / 5.45);
        h('text', { class: 'evidence', x: n.box.x, y: n.box.y + n.box.h + 11 }, n.g).textContent = full.length > fits ? `${full.slice(0, Math.max(1, fits - 1))}…` : full;
      }
      const head = h('text', { class: 'tile-title', x: 0, y: -120 }, g);
      X.wrap(head, v.title, 1320, 0, 56, 2);
      if (t.scale > 1) h('text', { class: 'tile-name map-name', x: 660, y: -110, 'text-anchor': 'middle' }, g).textContent = 'The map';
      h('text', { class: 'tile-name', x: 660, y: 340, 'text-anchor': 'middle' }, g).textContent = v.scope;
      tiles.set(id, { ...t, g, body });
    }

    const boxOf = (id) => { const t = tiles.get(id); return [t.x - 20 * t.scale, t.y - 30 * t.scale, 1360 * t.scale, 690 * t.scale]; };
    const scaleOf = (b) => Math.min(svg.clientWidth / b[2], svg.clientHeight / b[3]);
    const lod = (b) => {
      const k = scaleOf(b);
      // The map is drawn at twice the size, so its labels are readable sooner.
      layer.classList.toggle('map-reads', k * 2 >= 0.72);
      const level = k < 0.19 ? 'l-far' : k < 0.72 ? 'l-mid' : k < 1.5 ? 'l-near' : 'l-deep';
      if (tiles.size && [...tiles.values()][0].body) look(b, k);
      if (!layer.classList.contains(level)) { layer.classList.remove('l-far', 'l-mid', 'l-near', 'l-deep'); layer.classList.add(level); }
    };
    // Close up, the header names the plate under the middle of the view; off-screen drawings are not painted.
    let named_ = null;
    const look = (b, k) => {
      const [cx, cy] = [b[0] + b[2] / 2, b[1] + b[3] / 2];
      // The viewport is wider or taller than the box asked for, so judge "on screen" generously.
      const [hw, hh] = [svg.clientWidth / k / 2, svg.clientHeight / k / 2];
      let here = canvas.id;
      for (const [id, t] of tiles) {
        const [w, tall] = [1400 * t.scale, 900 * t.scale];
        const [l, top] = [t.x - 40 * t.scale, t.y - 200 * t.scale];
        const on = l < cx + hw && l + w > cx - hw && top < cy + hh && top + tall > cy - hh;
        t.body.style.display = on ? '' : 'none';
        if ((k >= 0.45 / t.scale || 1360 * t.scale * k >= svg.clientWidth * 0.6) && cx >= l && cx <= l + w && cy >= top && cy <= top + tall) here = id;
      }
      if (here === named_) return;
      named_ = here;
      const v = here === canvas.id ? canvas : views.get(here);
      X.head(v);
    };
    const arrive = (id) => { if (tiles.has(id)) { if (state.motion) X.fly(boxOf(id), 900); else X.fly(boxOf(id), 0); } };
    const open = (id, sel) => X.go(sel ? { view: id, sel } : { view: id }, { from: id });
    let flown = { at: -1000, id: null };
    const tap = (target) => {
      // The second half of a double click is not a second request, but its press stopped the flight: carry on.
      if (performance.now() - flown.at < 350) { arrive(flown.id); return; }
      const tile = target.closest?.('.tile');
      if (!tile) return;
      const id = tile.dataset.id;
      // First a flight to the sheet; once it fills the view, a dive into it.
      const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
      const fit = boxOf(id);
      const there = scaleOf([vx, vy, vw, vh]) >= scaleOf(fit) * 0.85 && Math.abs(vx + vw / 2 - fit[0] - fit[2] / 2) < fit[2] / 2 && Math.abs(vy + vh / 2 - fit[1] - fit[3] / 2) < fit[3] / 2;
      if (!there) {
        history.replaceState(null, '', `#view=canvas&at=${id}`);
        X.stay();
        flown = { at: performance.now(), id };
        arrive(id);
        return;
      }
      const node = target.closest('.node, .row');
      open(id, node && X.el.has(node.dataset.id) ? node.dataset.id : null);
    };
    const keys = (ev) => {
      const tile = ev.target.closest?.('.tile');
      if (ev.key === 'Enter' && tile) { tap(tile); return true; }
      const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
      const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (pan) { ev.preventDefault(); X.fly([vx + pan[0] * vw * 0.2, vy + pan[1] * vh * 0.2, vw, vh], 0); return true; }
      if (ev.key === '+' || ev.key === '=' || ev.key === '-') { X.zoomBy(ev.key === '-' ? 1.3 : 1 / 1.3, innerWidth / 2, innerHeight / 2); return true; }
      if (ev.key === '0') { X.fly(world, 700); return true; }
      return false;
    };
    // Tabbing to a sheet that is off screen brings it into view.
    layer.addEventListener('focusin', (ev) => { const t = ev.target.closest('.tile'); if (t?.matches(':focus-visible')) arrive(t.dataset.id); });
    const relook = () => { named_ = null; lod(svg.getAttribute('viewBox').split(' ').map(Number)); };
    // A narrow screen may come in until the words are legible, so the closest limit follows its width.
    return { nodes, routes: new Map(), box: world, get limits() { return [Math.min(500, svg.clientWidth / 1.8), world[2] * 1.1]; }, lod, relook, arrive, tap, keys, sheets: [...tiles.keys()] };
  };
})();
