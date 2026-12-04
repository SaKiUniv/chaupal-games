/* Games on line-and-point boards: Bagh-Chal, Aadu Puli Attam, Sholo Guti, Lau Kata Kati */
(() => {
  const { svg, register, store, negamax } = CH;

  function buildGraph(nodes, lines) {
    const adj = nodes.map(() => new Set()), jumps = nodes.map(() => []);
    lines.forEach((L) => L.forEach((n, i) => {
      if (i + 1 < L.length) { adj[n].add(L[i + 1]); adj[L[i + 1]].add(n); }
      if (i + 2 < L.length) { jumps[n].push([L[i + 1], L[i + 2]]); jumps[L[i + 2]].push([L[i + 1], n]); }
    }));
    return { nodes, lines, adj: adj.map((s) => [...s]), jumps };
  }
  /* Build a graph from coordinate lists: lines given as arrays of [x,y] */
  function graphFromCoords(coordLines) {
    const idx = new Map(), nodes = [];
    const id = (p) => { const k = p[0].toFixed(3) + ',' + p[1].toFixed(3); if (!idx.has(k)) { idx.set(k, nodes.length); nodes.push(p); } return idx.get(k); };
    const lines = coordLines.map((L) => L.map(id));
    return Object.assign(buildGraph(nodes, lines), { id });
  }

  const PIECE = {
    tiger: (x, y, r) => `<circle cx="${x - r * 0.6}" cy="${y - r * 0.75}" r="${r * 0.32}" fill="#e07a10" stroke="#1d1a17" stroke-width="2"/><circle cx="${x + r * 0.6}" cy="${y - r * 0.75}" r="${r * 0.32}" fill="#e07a10" stroke="#1d1a17" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f39a2b" stroke="#1d1a17" stroke-width="2.5"/><path d="M${x - r * 0.15} ${y - r}l${r * 0.15} ${r * 0.4}l${r * 0.15} ${-r * 0.4}M${x - r} ${y - r * 0.1}h${r * 0.4}M${x + r} ${y - r * 0.1}h${-r * 0.4}M${x - r * 0.9} ${y + r * 0.35}h${r * 0.35}M${x + r * 0.9} ${y + r * 0.35}h${-r * 0.35}" stroke="#1d1a17" stroke-width="3" fill="none"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.13}" fill="#1d1a17"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.13}" fill="#1d1a17"/><ellipse cx="${x}" cy="${y + r * 0.35}" rx="${r * 0.38}" ry="${r * 0.28}" fill="#fff3d6"/><path d="M${x - r * 0.12} ${y + r * 0.22}h${r * 0.24}l${-r * 0.12} ${r * 0.14}z" fill="#1d1a17"/>`,
    goat: (x, y, r) => `<path d="M${x - r * 0.45} ${y - r * 0.7}q${-r * 0.5} ${-r * 0.7} ${-r * 0.9} ${-r * 0.2}M${x + r * 0.45} ${y - r * 0.7}q${r * 0.5} ${-r * 0.7} ${r * 0.9} ${-r * 0.2}" stroke="#6b5b45" stroke-width="${r * 0.22}" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fbf6ea" stroke="#1d1a17" stroke-width="2.5"/><ellipse cx="${x - r * 0.95}" cy="${y - r * 0.1}" rx="${r * 0.3}" ry="${r * 0.16}" fill="#e8dcc3" stroke="#1d1a17" stroke-width="1.5"/><ellipse cx="${x + r * 0.95}" cy="${y - r * 0.1}" rx="${r * 0.3}" ry="${r * 0.16}" fill="#e8dcc3" stroke="#1d1a17" stroke-width="1.5"/><circle cx="${x - r * 0.33}" cy="${y - r * 0.15}" r="${r * 0.12}" fill="#1d1a17"/><circle cx="${x + r * 0.33}" cy="${y - r * 0.15}" r="${r * 0.12}" fill="#1d1a17"/><ellipse cx="${x}" cy="${y + r * 0.4}" rx="${r * 0.28}" ry="${r * 0.2}" fill="#e9b7a6"/>`,
    red: (x, y, r) => `<circle cx="${x}" cy="${y + r * 0.2}" r="${r}" fill="#8f2416"/><circle cx="${x}" cy="${y}" r="${r}" fill="#e8412b" stroke="#5a120c" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="none" stroke="#ffb3a6" stroke-width="2"/>`,
    teal: (x, y, r) => `<circle cx="${x}" cy="${y + r * 0.2}" r="${r}" fill="#052e2f"/><circle cx="${x}" cy="${y}" r="${r}" fill="#0b5d5e" stroke="#021f20" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="none" stroke="#7fc8c3" stroke-width="2"/>`,
    white: (x, y, r) => `<circle cx="${x}" cy="${y + r * 0.2}" r="${r}" fill="#a69e8c"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf0" stroke="#3b3326" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="none" stroke="#d9cfbb" stroke-width="2"/>`,
    black: (x, y, r) => `<circle cx="${x}" cy="${y + r * 0.2}" r="${r}" fill="#000"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2b2622" stroke="#000" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="none" stroke="#6c625a" stroke-width="2"/>`
  };

  /* Board view: draws lines, points and pieces; reports clicks on points */
  function boardView(stage, G, opt) {
    const xs = G.nodes.map((p) => p[0]), ys = G.nodes.map((p) => p[1]);
    const sc = opt.scale, pad = opt.pad || sc * 0.6;
    const minx = Math.min(...xs), miny = Math.min(...ys);
    const W = (Math.max(...xs) - minx) * sc + pad * 2, H = (Math.max(...ys) - miny) * sc + pad * 2;
    const P = G.nodes.map(([x, y]) => [(x - minx) * sc + pad, (y - miny) * sc + pad]);
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'board-svg', role: 'img', 'aria-label': opt.label });
    root.style.width = `min(100%, ${opt.maxw || 600}px)`;
    stage.appendChild(root);
    const uid = 'b' + Math.random().toString(36).slice(2, 7);
    const defs = svg('defs', {}, root);
    defs.innerHTML = `<linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient><filter id="${uid}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .18" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .05  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter><filter id="${uid}s"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-opacity=".4"/></filter>`;
    svg('rect', { x: 0, y: 0, width: W, height: H, rx: 18, fill: opt.edge || '#6b3d12' }, root);
    svg('rect', { x: 7, y: 7, width: W - 14, height: H - 14, rx: 13, fill: opt.bg || '#f3dfb0' }, root);
    svg('rect', { x: 7, y: 7, width: W - 14, height: H - 14, rx: 13, fill: '#000', filter: `url(#${uid}t)` }, root);
    svg('rect', { x: 7, y: 7, width: W - 14, height: H - 14, rx: 13, fill: `url(#${uid}g)` }, root);
    if (opt.under) opt.under(root, P, W, H);
    G.lines.forEach((L) => svg('polyline', { points: L.map((n) => P[n].join(',')).join(' '), fill: 'none', stroke: opt.ink || '#5a3410', 'stroke-width': opt.lw || 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, root));
    P.forEach(([x, y]) => svg('circle', { cx: x, cy: y, r: opt.dot || 5, fill: opt.ink || '#5a3410' }, root));
    const layer = svg('g', { filter: `url(#${uid}s)` }, root);
    const hits = svg('g', {}, root);
    let handler = null;
    const r = opt.r || sc * 0.3;
    return {
      onClick(fn) { handler = fn; },
      render(b, hl = {}) {
        let h = '';
        P.forEach(([x, y], n) => {
          if (hl.targets && hl.targets.includes(n)) h += `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#ffb000" opacity=".85"/>`;
          if (hl.last && hl.last.includes(n)) h += `<circle cx="${x}" cy="${y}" r="${r * 1.25}" fill="none" stroke="#e8412b" stroke-width="2.5" stroke-dasharray="5 4"/>`;
          if (b[n]) h += PIECE[opt.kinds[b[n]]](x, y, r);
          if (hl.sel === n) h += `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="none" stroke="#ffb000" stroke-width="5"/>`;
          else if (hl.can && hl.can.includes(n)) h += `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="none" stroke="#ffb000" stroke-width="2.5" opacity=".8"/>`;
        });
        layer.innerHTML = h;
        if (!hits.firstChild) {
          hits.innerHTML = P.map(([x, y], n) => `<circle class="hit" data-n="${n}" cx="${x}" cy="${y}" r="${Math.max(r + 4, 22)}" fill="transparent"/>`).join('');
          hits.querySelectorAll('.hit').forEach((c) => c.addEventListener('click', () => handler && handler(+c.dataset.n)));
        }
      }
    };
  }

  /* ---------- Hunt games: tigers (2) against goats (1) ---------- */
  function huntStart(cfg) {
    return function start(stage, ui) {
      const G = cfg.graph;
      const side = store.get(cfg.id + '-side', 1);
      const lvl = +store.get(cfg.id + '-lvl', 3);
      const VS = ui.versus();
      const SN = { 1: VS.human ? CH.esc(ui.name(0, 'Player 1')) + ` (${cfg.goatName.toLowerCase()}s)` : '', 2: VS.human ? CH.esc(ui.name(1, 'Player 2')) + ' (tigers)' : '' };
      const me = () => (VS.human ? st.turn : side);
      const b0 = Array(G.nodes.length).fill(0);
      cfg.tigers.forEach((n) => { b0[n] = 2; });
      let st = { b: b0, hand: cfg.goats, caps: 0, turn: 1, quiet: 0 };
      function moves(s) {
        const out = [], b = s.b;
        if (s.turn === 1) {
          if (s.hand > 0) { b.forEach((v, n) => { if (!v) out.push({ to: n }); }); return out; }
          b.forEach((v, n) => { if (v === 1) G.adj[n].forEach((t) => { if (!b[t]) out.push({ from: n, to: t }); }); });
        } else {
          b.forEach((v, n) => {
            if (v !== 2) return;
            G.jumps[n].forEach(([o, t]) => { if (b[o] === 1 && !b[t]) out.push({ from: n, to: t, cap: o }); });
            G.adj[n].forEach((t) => { if (!b[t]) out.push({ from: n, to: t }); });
          });
        }
        return out;
      }
      function play(s, m) {
        const b = s.b.slice();
        if (m.from === undefined) b[m.to] = 1;
        else { b[m.to] = b[m.from]; b[m.from] = 0; }
        if (m.cap !== undefined) b[m.cap] = 0;
        return { b, hand: s.hand - (m.from === undefined ? 1 : 0), caps: s.caps + (m.cap !== undefined ? 1 : 0), turn: 3 - s.turn, quiet: m.cap !== undefined || m.from === undefined ? 0 : s.quiet + 1 };
      }
      function tigerScore(s) {
        if (s.caps >= cfg.capWin) return 10000;
        let steps = 0, jumps = 0, trapped = 0;
        s.b.forEach((v, n) => {
          if (v !== 2) return;
          let any = 0;
          G.jumps[n].forEach(([o, t]) => { if (s.b[o] === 1 && !s.b[t]) { jumps++; any++; } });
          G.adj[n].forEach((t) => { if (!s.b[t]) { steps++; any++; } });
          if (!any) trapped++;
        });
        if (steps + jumps === 0) return -10000;
        return s.caps * 120 + jumps * 30 + steps * 3 - trapped * 25;
      }
      const winner = (s) => {
        if (s.caps >= cfg.capWin) return 2;
        if (s.turn === 2 && !moves(s).length) return 1;
        if (s.turn === 1 && !moves(s).length) return 2;
        if (s.quiet >= 80) return 3;
        return 0;
      };
      const api = { moves, play, over: (s) => winner(s) > 0, evaluate: (s) => (s.turn === 2 ? 1 : -1) * tigerScore(s) };

      const view = boardView(stage, G, { scale: cfg.scale, label: cfg.name + ' board', kinds: { 1: 'goat', 2: 'tiger' }, r: cfg.scale * 0.3, bg: cfg.bg, under: cfg.under, maxw: cfg.maxw });
      let sel = null, last = [], resolveHuman = null;
      const info = ui.html('div', '', 'score');
      const sideSel = ui.select('Play as', [[1, cfg.goatName + 's'], [2, 'Tigers']], side, (v) => { store.set(cfg.id + '-side', +v); CH.restart(false); });
      const difSel = ui.select('Computer', [[2, 'Easy'], [3, 'Medium'], [5, 'Hard']], lvl, (v) => { store.set(cfg.id + '-lvl', +v); CH.restart(false); });
      sideSel.hidden = difSel.hidden = VS.human;
      ui.controls(info, ...VS.el, sideSel, difSel);
      const showInfo = () => { info.innerHTML = `<span>${cfg.goatName}s to place: ${st.hand}</span><span>Captured: ${st.caps} of ${cfg.capWin}</span>`; };
      function draw() {
        const ms = st.turn === me() && resolveHuman ? moves(st) : [];
        const targets = ms.filter((m) => (m.from === undefined ? true : m.from === sel)).map((m) => m.to);
        const can = [...new Set(ms.filter((m) => m.from !== undefined).map((m) => m.from))];
        view.render(st.b, { sel, targets: sel !== null || (ms[0] && ms[0].from === undefined) ? targets : [], can, last });
        showInfo();
      }
      view.onClick((n) => {
        if (!resolveHuman) return;
        const ms = moves(st);
        const m = ms.find((m) => m.to === n && (m.from === undefined || m.from === sel));
        if (m) { const r = resolveHuman; resolveHuman = null; sel = null; r(m); return; }
        if (st.b[n] === me() && ms.some((m) => m.from === n)) { sel = n; ui.sfx('click'); }
        else { if (sel !== null || st.b[n]) ui.invalid(); sel = null; }
        draw();
      });
      async function loop() {
        for (;;) {
          const w = winner(st);
          if (w) {
            draw();
            const txt = w === 3 ? 'Draw: 80 moves without a capture.' : w === 2 ? `The tigers captured ${st.caps} ${cfg.goatName.toLowerCase()}s or cannot be stopped.` : 'Every tiger is trapped.';
            ui.status(txt);
            if (VS.human) ui.end(w === 3 ? 'A draw' : `${SN[w]} wins!`, txt, w === 3 ? 'd' : 'x'); else
            ui.end(w === 3 ? 'A draw' : w === side ? 'You win!' : 'The computer wins', txt);
            return;
          }
          let m;
          if (st.turn === me()) {
            if (VS.human) ui.banner(`${SN[st.turn].replace(/ \(.*/, '')}'s turn`, st.turn === 1 ? '#7a8a2a' : '#d9822b');
            ui.status((VS.human ? SN[st.turn] + ': ' : '') + (st.turn === 1 ? (st.hand ? `Place a ${cfg.goatName.toLowerCase()} on any empty point.` : `Move a ${cfg.goatName.toLowerCase()} along a line. Trap the tigers!`) : 'Move a tiger, or jump over a ' + cfg.goatName.toLowerCase() + ' to capture it.'));
            m = await new Promise((r) => { resolveHuman = r; draw(); });
          } else {
            draw();
            ui.status('The computer is thinking...');
            await ui.wait(350);
            m = CH.negamax(st, lvl, api);
          }
          st = play(st, m);
          ui.sfx(m.cap !== undefined ? 'capture' : 'move');
          last = m.from === undefined ? [m.to] : [m.from, m.to];
          draw();
          if (m.cap !== undefined) { ui.status(`A ${cfg.goatName.toLowerCase()} was captured!`); await ui.wait(600); }
          else await ui.wait(150);
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    };
  }

  /* Bagh-Chal: 5x5 alquerque grid */
  const grid5 = (() => {
    const L = [];
    for (let i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].map((j) => [j, i])); L.push([0, 1, 2, 3, 4].map((j) => [i, j])); }
    L.push([0, 1, 2, 3, 4].map((j) => [j, j]), [0, 1, 2, 3, 4].map((j) => [4 - j, j]));
    L.push([[2, 0], [1, 1], [0, 2]], [[2, 0], [3, 1], [4, 2]], [[0, 2], [1, 3], [2, 4]], [[4, 2], [3, 3], [2, 4]]);
    return graphFromCoords(L);
  })();
  register({
    id: 'bagh-chal', name: 'Bagh-Chal', cat: 'hunt', region: 'Himalayan India and Nepal; "moving tigers"', aka: 'baghchal tiger goat bagh bandi',
    blurb: 'Four tigers against twenty goats. Trap them or eat five.',
    how: '<p>Four tigers start on the corners. Goats are placed one per turn, then they move.</p><ul><li>Pieces move one step along any line to an empty point.</li><li>A tiger captures by jumping over a goat in a straight line to the empty point beyond.</li><li>Goats cannot capture. They win by leaving every tiger with no move.</li><li>Tigers win by capturing <b>5 goats</b>.</li></ul><p>Choose your side below the board.</p>',
    thumb: thumbHunt('#0b5d5e', 4),
    start: huntStart({ id: 'bagh-chal', name: 'Bagh-Chal', graph: grid5, tigers: [grid5.id([0, 0]), grid5.id([4, 0]), grid5.id([0, 4]), grid5.id([4, 4])], goats: 20, capWin: 5, goatName: 'Goat', scale: 110 })
  });

  /* Aadu Puli Attam: triangle board with wings, 23 points */
  const lambsTigers = (() => {
    const apex = [0, 0], f = [-1.5, -0.5, 0.5, 1.5];
    const fan = (j, k) => [f[j] * k * 0.62, k];
    const wing = (s, k) => [s * (1.5 * k * 0.62 + 1.1), k];
    const L = [];
    for (let j = 0; j < 4; j++) L.push([apex, fan(j, 1), fan(j, 2), fan(j, 3), fan(j, 4)]);
    L.push([1, 2, 3, 4].map((k) => fan(0, k)).slice(0, 1).concat([fan(1, 1), fan(2, 1), fan(3, 1)]));
    for (let k = 2; k <= 4; k++) L.push([wing(-1, k), fan(0, k), fan(1, k), fan(2, k), fan(3, k), wing(1, k)]);
    L.push([2, 3, 4].map((k) => wing(-1, k)), [2, 3, 4].map((k) => wing(1, k)));
    const g = graphFromCoords(L);
    g.start = [g.id(apex), g.id(fan(1, 1)), g.id(fan(2, 1))];
    return g;
  })();
  register({
    id: 'aadu-puli-attam', name: 'Aadu Puli Attam', cat: 'hunt', region: 'Tamil Nadu; Puli Meka in Telugu, Huli Kuri in Kannada', aka: 'lambs and tigers pulijudam puli meka goats',
    blurb: 'Three tigers on the hill, fifteen lambs to stop them.',
    how: '<p>Three tigers start at the top of the hill. Fifteen lambs are placed one per turn, then they move.</p><ul><li>Move one step along a line to an empty point.</li><li>A tiger jumps over a lamb in a straight line to capture it.</li><li>Lambs win by hemming in all three tigers.</li><li>Tigers win by capturing <b>6 lambs</b>.</li></ul>',
    note: 'Board drawn as a triangle with side wings, 23 points. The capture target of 6 is a common house rule',
    thumb: thumbHunt('#e8412b', 3),
    start: huntStart({ id: 'aadu-puli-attam', name: 'Aadu Puli Attam', graph: lambsTigers, tigers: lambsTigers.start, goats: 15, capWin: 6, goatName: 'Lamb', scale: 92, bg: '#f7e2b4', maxw: 640 })
  });

  /* ---------- Capture games: both sides jump (alquerque family) ---------- */
  function captureStart(cfg) {
    return function start(stage, ui) {
      const G = cfg.graph;
      const lvl = +store.get(cfg.id + '-lvl', cfg.levels[1]);
      const VS = ui.versus();
      const NM = VS.human ? { 1: CH.esc(ui.name(0, 'Red')), 2: CH.esc(ui.name(1, 'Teal')) } : { 1: 'You', 2: 'Computer' };
      const b0 = Array(G.nodes.length).fill(0);
      cfg.setup.forEach(([n, v]) => { b0[n] = v; });
      let st = { b: b0, turn: 1, quiet: 0 };
      function chains(b, n, me, path, caps, out) {
        let found = false;
        G.jumps[n].forEach(([o, t]) => {
          if (b[o] === 3 - me && !b[t]) {
            found = true;
            const nb = b.slice(); nb[t] = me; nb[n] = 0; nb[o] = 0;
            chains(nb, t, me, path.concat(t), caps.concat(o), out);
          }
        });
        if (!found && caps.length) out.push({ path, caps });
      }
      function moves(s) {
        const out = [], me = s.turn;
        s.b.forEach((v, n) => {
          if (v !== me) return;
          chains(s.b, n, me, [n], [], out);
          G.adj[n].forEach((t) => { if (!s.b[t]) out.push({ path: [n, t], caps: [] }); });
        });
        return out.sort((a, b) => b.caps.length - a.caps.length);
      }
      function play(s, m) {
        const b = s.b.slice();
        const from = m.path[0], to = m.path[m.path.length - 1];
        b[to] = b[from]; if (to !== from) b[from] = 0;
        m.caps.forEach((c) => { b[c] = 0; });
        return { b, turn: 3 - s.turn, quiet: m.caps.length ? 0 : s.quiet + 1 };
      }
      const count = (s, p) => s.b.reduce((a, v) => a + (v === p), 0);
      const winner = (s) => {
        if (!count(s, s.turn) || !moves(s).length) return 3 - s.turn;
        if (s.quiet >= 60) return 3;
        return 0;
      };
      const api = {
        moves, play, over: (s) => winner(s) > 0,
        evaluate: (s) => {
          const w = winner(s);
          if (w === 3) return 0;
          if (w) return w === s.turn ? 10000 : -10000;
          return (count(s, s.turn) - count(s, 3 - s.turn)) * 10 + Math.random();
        }
      };
      const view = boardView(stage, G, { scale: cfg.scale, label: cfg.name + ' board', kinds: { 1: 'red', 2: 'teal' }, r: cfg.scale * 0.28, bg: cfg.bg, maxw: cfg.maxw });
      const info = ui.html('div', '', 'score');
      const endBtn = ui.button('End turn', () => endChain && endChain(), 'alt');
      endBtn.hidden = true;
      let endChain = null;
      const difSel = ui.select('Computer', [[cfg.levels[0], 'Easy'], [cfg.levels[1], 'Medium'], [cfg.levels[2], 'Hard']], lvl, (v) => { store.set(cfg.id + '-lvl', +v); CH.restart(false); });
      difSel.hidden = VS.human;
      ui.controls(info, endBtn, ...VS.el, difSel);
      let sel = null, last = [], chainFrom = null, resolveHuman = null;
      const showInfo = () => { info.innerHTML = `<span>${NM[1]}: ${count(st, 1)} pieces</span><span>${NM[2]}: ${count(st, 2)}</span>`; };
      /* human moves are single steps or single jumps */
      function humanMoves() {
        const out = [];
        st.b.forEach((v, n) => {
          if (v !== st.turn || (chainFrom !== null && n !== chainFrom)) return;
          G.jumps[n].forEach(([o, t]) => { if (st.b[o] === 3 - st.turn && !st.b[t]) out.push({ path: [n, t], caps: [o] }); });
          if (chainFrom === null) G.adj[n].forEach((t) => { if (!st.b[t]) out.push({ path: [n, t], caps: [] }); });
        });
        return out;
      }
      function draw() {
        const ms = resolveHuman ? humanMoves() : [];
        const s = chainFrom !== null ? chainFrom : sel;
        view.render(st.b, { sel: s, targets: ms.filter((m) => m.path[0] === s).map((m) => m.path[1]), can: [...new Set(ms.map((m) => m.path[0]))], last });
        showInfo();
      }
      view.onClick((n) => {
        if (!resolveHuman) return;
        const ms = humanMoves();
        const cur = chainFrom !== null ? chainFrom : sel;
        const m = ms.find((m) => m.path[0] === cur && m.path[1] === n);
        if (m) { const r = resolveHuman; resolveHuman = null; sel = null; r(m); return; }
        if (chainFrom === null) {
          const ok = st.b[n] === st.turn && ms.some((m) => m.path[0] === n);
          if (!ok && (sel !== null || st.b[n])) ui.invalid(); else if (ok) ui.sfx('click');
          sel = ok ? n : null; draw();
        } else ui.invalid();
      });
      async function loop() {
        for (;;) {
          const w = winner(st);
          if (w) {
            draw();
            const txt = w === 3 ? 'Draw: 60 moves without a capture.' : w === 1 ? 'The computer has no pieces or no moves left.' : 'You have no pieces or no moves left.';
            ui.status(txt);
            if (VS.human) ui.end(w === 3 ? 'A draw' : `${NM[w]} wins!`, w === 3 ? txt : `${NM[3 - w]} has no pieces or no moves left.`, w === 3 ? 'd' : 'x'); else
            ui.end(w === 3 ? 'A draw' : w === 1 ? 'You win!' : 'The computer wins', txt);
            return;
          }
          if (st.turn === 1 || VS.human) {
            const me = st.turn;
            if (VS.human) ui.banner(`${NM[me]}'s turn`, me === 1 ? '#c0392b' : '#0b7a7b');
            ui.status(VS.human ? `${NM[me]}: move a ${me === 1 ? 'red' : 'teal'} piece one step, or jump to capture.` : 'Your turn: move a red piece one step, or jump an enemy piece to capture it.');
            const m = await new Promise((r) => { resolveHuman = r; draw(); });
            const nb = st.b.slice(); nb[m.path[1]] = me; nb[m.path[0]] = 0; if (m.caps.length) nb[m.caps[0]] = 0;
            st = { b: nb, turn: me, quiet: m.caps.length ? 0 : st.quiet + 1 };
            last = m.path.slice();
            ui.sfx(m.caps.length ? 'capture' : 'move');
            if (m.caps.length) {
              const at = m.path[1];
              const more = G.jumps[at].some(([o, t]) => st.b[o] === 3 - me && !st.b[t]);
              if (more) {
                chainFrom = at; endBtn.hidden = false;
                ui.status('Captured! You can jump again, or end your turn.');
                const cont = await new Promise((r) => { resolveHuman = r; endChain = () => { resolveHuman = null; r(null); }; draw(); });
                endChain = null;
                if (cont) { st = { b: st.b, turn: me, quiet: 0 }; await applyChain(cont, me); }
                chainFrom = null; endBtn.hidden = true;
              }
            }
            st = { b: st.b, turn: 3 - me, quiet: st.quiet };
            draw();
          } else {
            draw();
            ui.status('The computer is thinking...');
            await ui.wait(400);
            const m = CH.negamax(st, lvl, api);
            for (let i = 1; i < m.path.length; i++) {
              const nb = st.b.slice(); nb[m.path[i]] = 2; nb[m.path[i - 1]] = 0; if (m.caps[i - 1] !== undefined) nb[m.caps[i - 1]] = 0;
              st = { b: nb, turn: 2, quiet: st.quiet };
              last = [m.path[i - 1], m.path[i]];
              ui.sfx(m.caps[i - 1] !== undefined ? 'capture' : 'move');
              draw();
              await ui.wait(380);
            }
            st = { b: st.b, turn: 1, quiet: m.caps.length ? 0 : st.quiet + 1 };
            if (m.caps.length) ui.status(`The computer captured ${m.caps.length} piece${m.caps.length > 1 ? 's' : ''}.`);
          }
        }
      }
      async function applyChain(m, me) {
        let cur = m;
        for (;;) {
          const nb = st.b.slice(); nb[cur.path[1]] = me; nb[cur.path[0]] = 0; nb[cur.caps[0]] = 0;
          st = { b: nb, turn: me, quiet: 0 };
          ui.sfx('capture');
          last = cur.path.slice();
          const at = cur.path[1];
          if (!G.jumps[at].some(([o, t]) => st.b[o] === 3 - me && !st.b[t])) return;
          chainFrom = at;
          ui.status('Another capture! Jump again, or end your turn.');
          const nx = await new Promise((r) => { resolveHuman = r; endChain = () => { resolveHuman = null; r(null); }; draw(); });
          if (!nx) return;
          cur = nx;
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    };
  }

  /* Sholo Guti: 5x5 alquerque with a triangle at each end, 37 points */
  const sholo = (() => {
    const L = [];
    for (let y = 2; y <= 6; y++) L.push([0, 1, 2, 3, 4].map((x) => [x, y]));
    [0, 1, 3, 4].forEach((x) => L.push([2, 3, 4, 5, 6].map((y) => [x, y])));
    L.push([0, 1, 2, 3, 4, 5, 6, 7, 8].map((y) => [2, y]));
    L.push([[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]], [[4, 0], [3, 1], [2, 2], [1, 3], [0, 4]], [[0, 2], [1, 3], [2, 4], [3, 5], [4, 6]],
      [[0, 6], [1, 5], [2, 4], [3, 3], [4, 2]], [[0, 8], [1, 7], [2, 6], [3, 5], [4, 4]], [[4, 8], [3, 7], [2, 6], [1, 5], [0, 4]]);
    L.push([[0, 0], [2, 0], [4, 0]], [[1, 1], [2, 1], [3, 1]], [[1, 7], [2, 7], [3, 7]], [[0, 8], [2, 8], [4, 8]]);
    const g = graphFromCoords(L);
    g.setup = g.nodes.map((p, n) => [n, p[1] < 4 ? 2 : p[1] > 4 ? 1 : 0]).filter((x) => x[1]);
    return g;
  })();
  register({
    id: 'sholo-guti', name: 'Sholo Guti', cat: 'strategy', region: 'Bengal and Bihar; Pathinaaru Kattam in Tamil Nadu', aka: 'sixteen soldiers 16 guti bara',
    blurb: 'Sixteen soldiers a side. Jump, capture, and chain your attacks.',
    how: '<p>You have 16 red soldiers, the computer has 16 teal ones. The middle row starts empty.</p><ul><li>Move one step along any line to an empty point.</li><li>Capture by jumping over an enemy piece in a straight line to the empty point beyond.</li><li>After a capture you may keep jumping with the same piece.</li></ul><p>Take all enemy pieces, or leave them without a move, to win.</p>',
    thumb: thumbSholo(),
    start: captureStart({ id: 'sholo-guti', name: 'Sholo Guti', graph: sholo, setup: sholo.setup, scale: 74, levels: [2, 3, 5], maxw: 460 })
  });

  /* Lau Kata Kati: two triangles meeting at a point, 19 points */
  const lau = (() => {
    const pt = (d, k) => [3 + d, 2 + k * Math.abs(d) * (2 / 3)];
    const L = [];
    L.push([-3, -2, -1, 0, 1, 2, 3].map((d) => pt(d, 0)));
    L.push([-3, -2, -1, 0, 1, 2, 3].map((d) => pt(d, d < 0 ? -1 : 1)));
    L.push([-3, -2, -1, 0, 1, 2, 3].map((d) => pt(d, d < 0 ? 1 : -1)));
    [-3, -2, -1, 1, 2, 3].forEach((d) => L.push([pt(d, -1), pt(d, 0), pt(d, 1)]));
    const g = graphFromCoords(L);
    g.setup = g.nodes.map((p, n) => [n, p[0] < 3 ? 1 : p[0] > 3 ? 2 : 0]).filter((x) => x[1]);
    return g;
  })();
  register({
    id: 'lau-kata-kati', name: 'Lau Kata Kati', cat: 'strategy', region: 'Bengal and Odisha', aka: 'butterfly board capture',
    blurb: 'A butterfly-shaped battle. Nine pieces each, one empty point.',
    how: '<p>Nine red pieces face nine teal pieces across a butterfly board. Only the centre point is empty.</p><ul><li>Move one step along a line to an empty point.</li><li>Jump over an enemy piece in a straight line to capture it, and keep jumping if you can.</li></ul><p>Capture every enemy piece, or leave them unable to move, to win.</p>',
    thumb: thumbLau(),
    start: captureStart({ id: 'lau-kata-kati', name: 'Lau Kata Kati', graph: lau, setup: lau.setup, scale: 100, levels: [2, 3, 5], bg: '#f6e6c4', maxw: 680 })
  });

  /* ---------- thumbnails ---------- */
  function thumbHunt(bg, n) {
    let s = `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="${bg}"/><g transform="translate(36 6)" stroke="#5a3410" stroke-width="2" fill="none"><rect x="0" y="0" width="88" height="88" fill="#f3dfb0"/>`;
    for (let i = 1; i < 4; i++) s += `<path d="M${i * 22} 0V88M0 ${i * 22}H88"/>`;
    s += '<path d="M0 0L88 88M88 0L0 88M44 0L88 44L44 88L0 44Z"/></g>';
    const pos = n === 4 ? [[36, 6], [124, 6], [36, 94], [124, 94]] : [[80, 6], [58, 28], [102, 28]];
    pos.forEach(([x, y]) => { s += PIECE.tiger(x, y, 10); });
    [[80, 50], [58, 72], [102, 50], [80, 72]].forEach(([x, y]) => { s += PIECE.goat(x, y, 8); });
    return s + '</svg>';
  }
  function thumbSholo() {
    let s = '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#fde7c4"/><g transform="translate(57 4) scale(.5)" stroke="#5a3410" stroke-width="3" fill="none">';
    s += '<path d="M0 46H92M0 69H92M0 92H92M0 115H92M0 138H92M0 46V138M23 46V138M46 0V184M69 46V138M92 46V138M0 0L92 92M92 0L0 92M0 46L92 138M0 138L92 46M0 184L92 92M92 184L0 92M0 0H92M23 23H69M23 161H69M0 184H92"/></g>';
    for (let i = 0; i < 5; i++) { s += `<circle cx="${57 + i * 11.5}" cy="27" r="4.5" fill="#0b5d5e"/><circle cx="${57 + i * 11.5}" cy="73" r="4.5" fill="#e8412b"/>`; }
    return s + '</svg>';
  }
  function thumbLau() {
    return '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#0b5d5e"/><path d="M20 15L80 50L20 85ZM140 15L80 50L140 85Z" fill="#f6e6c4" stroke="#5a3410" stroke-width="2.5"/><path d="M20 50H140M40 26V74M60 38V62M100 38V62M120 26V74" stroke="#5a3410" stroke-width="2"/>' +
      [[20, 15], [20, 50], [20, 85], [40, 26], [40, 50], [40, 74], [60, 38], [60, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#e8412b" stroke="#5a120c"/><circle cx="${160 - x}" cy="${y}" r="5" fill="#0b5d5e" stroke="#fff"/>`).join('') + '</svg>';
  }
  CH.boardView = boardView; CH.graphFromCoords = graphFromCoords; CH.PIECE = PIECE;
})();
