/* Modern chess: full rules (castling, en passant, promotion, check, mate, stalemate, draws) and a search AI */
(() => {
  const { svg, register, store, esc, rnd } = CH;
  const isW = (p) => p && p === p.toUpperCase();
  const colorOf = (p) => (!p ? null : isW(p) ? 'w' : 'b');
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  /* piece-square tables from white's point of view, index 0 = a8 */
  const PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
  };
  const N8 = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const K8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function initial() {
    const b = Array(64).fill('');
    'rnbqkbnr'.split('').forEach((p, i) => { b[i] = p; b[56 + i] = p.toUpperCase(); b[8 + i] = 'p'; b[48 + i] = 'P'; });
    return { b, turn: 'w', cr: 'KQkq', ep: -1, half: 0, full: 1 };
  }
  function attacked(b, sq, by) {
    const r = sq >> 3, c = sq & 7;
    const own = (p) => p && colorOf(p) === by;
    const pr = by === 'w' ? r + 1 : r - 1;
    for (const dc of [-1, 1]) if (on(pr, c + dc)) { const p = b[pr * 8 + c + dc]; if (own(p) && p.toLowerCase() === 'p') return true; }
    for (const [dr, dc] of N8) if (on(r + dr, c + dc)) { const p = b[(r + dr) * 8 + c + dc]; if (own(p) && p.toLowerCase() === 'n') return true; }
    for (const [dr, dc] of K8) if (on(r + dr, c + dc)) { const p = b[(r + dr) * 8 + c + dc]; if (own(p) && p.toLowerCase() === 'k') return true; }
    for (const [dirs, kinds] of [[DIAG, 'bq'], [ORTH, 'rq']]) for (const [dr, dc] of dirs) {
      let y = r + dr, x = c + dc;
      while (on(y, x)) { const p = b[y * 8 + x]; if (p) { if (own(p) && kinds.includes(p.toLowerCase())) return true; break; } y += dr; x += dc; }
    }
    return false;
  }
  const kingSq = (b, col) => b.indexOf(col === 'w' ? 'K' : 'k');
  function pseudo(s) {
    const { b, turn } = s, out = [];
    const opp = turn === 'w' ? 'b' : 'w';
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p || colorOf(p) !== turn) continue;
      const t = p.toLowerCase(), r = i >> 3, c = i & 7;
      const add = (to, extra) => out.push(Object.assign({ from: i, to, p, cap: b[to] || '' }, extra));
      if (t === 'p') {
        const d = turn === 'w' ? -1 : 1, start = turn === 'w' ? 6 : 1, last = turn === 'w' ? 0 : 7;
        const r1 = r + d;
        if (on(r1, c) && !b[r1 * 8 + c]) {
          if (r1 === last) 'qrbn'.split('').forEach((q) => add(r1 * 8 + c, { promo: q }));
          else { add(r1 * 8 + c); if (r === start && !b[(r + 2 * d) * 8 + c]) add((r + 2 * d) * 8 + c, { dbl: 1 }); }
        }
        for (const dc of [-1, 1]) {
          if (!on(r1, c + dc)) continue;
          const to = r1 * 8 + c + dc;
          if (b[to] && colorOf(b[to]) === opp) { if (r1 === last) 'qrbn'.split('').forEach((q) => add(to, { promo: q })); else add(to); }
          else if (to === s.ep) add(to, { ep: 1, cap: turn === 'w' ? 'p' : 'P' });
        }
      } else if (t === 'n' || t === 'k') {
        for (const [dr, dc] of t === 'n' ? N8 : K8) if (on(r + dr, c + dc)) { const to = (r + dr) * 8 + c + dc; if (!b[to] || colorOf(b[to]) === opp) add(to); }
        if (t === 'k') {
          const row = turn === 'w' ? 56 : 0;
          if (i === row + 4 && !attacked(b, i, opp)) {
            if (s.cr.includes(turn === 'w' ? 'K' : 'k') && !b[row + 5] && !b[row + 6] && b[row + 7] === (turn === 'w' ? 'R' : 'r') && !attacked(b, row + 5, opp) && !attacked(b, row + 6, opp)) add(row + 6, { castle: 'k' });
            if (s.cr.includes(turn === 'w' ? 'Q' : 'q') && !b[row + 3] && !b[row + 2] && !b[row + 1] && b[row] === (turn === 'w' ? 'R' : 'r') && !attacked(b, row + 3, opp) && !attacked(b, row + 2, opp)) add(row + 2, { castle: 'q' });
          }
        }
      } else {
        const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : DIAG.concat(ORTH);
        for (const [dr, dc] of dirs) {
          let y = r + dr, x = c + dc;
          while (on(y, x)) { const to = y * 8 + x; if (b[to]) { if (colorOf(b[to]) === opp) add(to); break; } add(to); y += dr; x += dc; }
        }
      }
    }
    return out;
  }
  function apply(s, m) {
    const b = s.b.slice();
    b[m.to] = m.promo ? (s.turn === 'w' ? m.promo.toUpperCase() : m.promo) : m.p;
    b[m.from] = '';
    if (m.ep) b[m.to + (s.turn === 'w' ? 8 : -8)] = '';
    if (m.castle) { const row = s.turn === 'w' ? 56 : 0; if (m.castle === 'k') { b[row + 5] = b[row + 7]; b[row + 7] = ''; } else { b[row + 3] = b[row]; b[row] = ''; } }
    let cr = s.cr;
    const strip = (chars) => { for (const ch of chars) cr = cr.replace(ch, ''); };
    if (m.p === 'K') strip('KQ'); if (m.p === 'k') strip('kq');
    [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(([sq, ch]) => { if (m.from === sq || m.to === sq) strip(ch); });
    return { b, turn: s.turn === 'w' ? 'b' : 'w', cr, ep: m.dbl ? (m.from + m.to) / 2 : -1, half: m.p.toLowerCase() === 'p' || m.cap ? 0 : s.half + 1, full: s.full + (s.turn === 'b' ? 1 : 0) };
  }
  const legal = (s) => pseudo(s).filter((m) => { const n = apply(s, m); return !attacked(n.b, kingSq(n.b, s.turn), n.turn); });
  const inCheck = (s) => attacked(s.b, kingSq(s.b, s.turn), s.turn === 'w' ? 'b' : 'w');
  const posKey = (s) => s.b.map((p) => p || '.').join('') + s.turn + s.cr + s.ep;
  function insufficient(b) {
    const rest = b.filter((p) => p && p.toLowerCase() !== 'k');
    return rest.length === 0 || (rest.length === 1 && 'nb'.includes(rest[0].toLowerCase()));
  }
  function evaluate(s) {
    let v = 0, mat = 0;
    s.b.forEach((p) => { if (p && p.toLowerCase() !== 'p' && p.toLowerCase() !== 'k') mat += VAL[p.toLowerCase()]; });
    const endgame = mat < 2600;
    s.b.forEach((p, i) => {
      if (!p) return;
      const t = p.toLowerCase(), w = isW(p);
      const idx = w ? i : (7 - (i >> 3)) * 8 + (i & 7);
      const x = VAL[t] + (t === 'k' && endgame ? PST.ke : PST[t])[idx];
      v += w ? x : -x;
    });
    return s.turn === 'w' ? v : -v;
  }
  /* alpha-beta search with quiescence, MVV-LVA ordering and a time budget */
  function think(s, maxDepth, ms, noise) {
    const t0 = performance.now();
    let stop = false, nodes = 0;
    const order = (ms2) => ms2.sort((a, c) => ((c.cap ? VAL[c.cap.toLowerCase()] * 10 - VAL[c.p.toLowerCase()] : 0) + (c.promo ? 800 : 0)) - ((a.cap ? VAL[a.cap.toLowerCase()] * 10 - VAL[a.p.toLowerCase()] : 0) + (a.promo ? 800 : 0)));
    function q(st, a, bt, d) {
      if ((++nodes & 1023) === 0 && performance.now() - t0 > ms) stop = true;
      const stand = evaluate(st);
      if (stand >= bt) return stand;
      if (stand > a) a = stand;
      if (d > 6) return stand;
      for (const m of order(pseudo(st).filter((m2) => m2.cap || m2.promo))) {
        const n = apply(st, m);
        if (attacked(n.b, kingSq(n.b, st.turn), n.turn)) continue;
        const v = -q(n, -bt, -a, d + 1);
        if (v >= bt) return v;
        if (v > a) a = v;
      }
      return a;
    }
    function nm(st, d, a, bt, ply) {
      if ((++nodes & 1023) === 0 && performance.now() - t0 > ms) stop = true;
      if (stop) return 0;
      if (st.half >= 100) return 0;
      if (d <= 0) return q(st, a, bt, 0);
      const ms2 = order(pseudo(st));
      let any = false, best = -Infinity;
      for (const m of ms2) {
        const n = apply(st, m);
        if (attacked(n.b, kingSq(n.b, st.turn), n.turn)) continue;
        any = true;
        const v = -nm(n, d - 1, -bt, -a, ply + 1);
        if (v > best) best = v;
        if (v > a) a = v;
        if (a >= bt) break;
      }
      if (!any) return inCheck(st) ? -100000 + ply : 0;
      return best;
    }
    let moves = legal(s), best = moves[0], prevBest = null;
    for (let d = 1; d <= maxDepth; d++) {
      if (prevBest) moves = [prevBest, ...moves.filter((m) => m !== prevBest)];
      let a = -Infinity, cand = null;
      for (const m of moves) {
        const v = -nm(apply(s, m), d - 1, -Infinity, -a, 1) + (noise ? (Math.random() - 0.5) * noise : 0);
        if (stop) break;
        if (v > a) { a = v; cand = m; }
      }
      if (stop && d > 1) break;
      if (cand) { best = cand; prevBest = cand; }
      if (performance.now() - t0 > ms * 0.5) break;
    }
    return best;
  }
  CH.chessLogic = { initial, legal, apply, inCheck, attacked, think, evaluate };

  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const PNAME = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
  const FILES = 'abcdefgh';
  const sqName = (i) => FILES[i & 7] + (8 - (i >> 3));
  function san(s, m, all) {
    const t = m.p.toLowerCase();
    if (m.castle) return m.castle === 'k' ? 'O-O' : 'O-O-O';
    let out = t === 'p' ? (m.cap ? FILES[m.from & 7] : '') : t.toUpperCase();
    if (t !== 'p') {
      const twins = all.filter((o) => o !== m && o.p === m.p && o.to === m.to);
      if (twins.length) out += twins.some((o) => (o.from & 7) === (m.from & 7)) ? 8 - (m.from >> 3) : FILES[m.from & 7];
    }
    out += (m.cap ? 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
    const n = apply(s, m);
    if (inCheck(n)) out += legal(n).length ? '+' : '#';
    return out;
  }

  register({
    id: 'chess', name: 'Chess', cat: 'strategy', region: 'The modern game that grew from India\'s Chaturanga', aka: 'shatranj modern chess international checkmate',
    blurb: 'Full modern chess against a thinking computer or a friend.',
    how: '<p>Standard international rules. Tap a piece, then a highlighted square.</p><ul><li><b>Castling:</b> tap the king, then the square two steps toward the rook.</li><li><b>En passant</b> and <b>promotion</b> are supported. When a pawn reaches the far rank, choose its new piece.</li><li>Checkmate wins. Stalemate, threefold repetition, the 50-move rule and bare kings are draws.</li><li><b>Undo</b> takes back your last move.</li></ul>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#3a3f4a"/><g transform="translate(40 10)">' + Array.from({ length: 16 }, (_, i) => `<rect x="${(i % 4) * 20}" y="${Math.floor(i / 4) * 20}" width="20" height="20" fill="${(i + Math.floor(i / 4)) % 2 ? '#7a5634' : '#efd9ae'}"/>`).join('') + '</g><text x="70" y="49" font-size="26" text-anchor="middle" fill="#fff" stroke="#222" stroke-width="1">♛</text><text x="92" y="88" font-size="26" text-anchor="middle" fill="#1d1a17" stroke="#efd9ae" stroke-width=".8">♚</text><text x="110" y="49" font-size="24" text-anchor="middle" fill="#1d1a17" stroke="#efd9ae" stroke-width=".8">♞</text></svg>',
    start(stage, ui) {
      const VS = ui.versus();
      const lvl = +store.get('chess-lvl', 2);
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('chess-lvl', +v); CH.restart(false); });
      dif.hidden = VS.human;
      const NM = VS.human ? { w: esc(ui.name(0, 'White')), b: esc(ui.name(1, 'Black')) } : { w: 'You', b: 'Computer' };
      let s = initial();
      const hist = [], seen = {};
      const bump = () => { const k = posKey(s); seen[k] = (seen[k] || 0) + 1; return seen[k]; };
      bump();
      let sel = null, last = [], resolve = null, sans = [];
      const S = 76, W = 8 * S;
      const root = svg('svg', { viewBox: `-26 -26 ${W + 52} ${W + 52}`, class: 'board-svg', role: 'img', 'aria-label': 'Chess board' });
      root.style.width = 'min(100%,760px)';
      stage.appendChild(root);
      const fx = CH.boardFX(root);
      svg('defs', {}, root).innerHTML = '<linearGradient id="cwP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#d9cbb0"/></linearGradient><linearGradient id="cbP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4038"/><stop offset="1" stop-color="#14100d"/></linearGradient><filter id="cS" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="2.4" flood-opacity=".5"/></filter>';
      svg('rect', { x: -26, y: -26, width: W + 52, height: W + 52, rx: 14, fill: fx.wood }, root);
      for (let i = 0; i < 64; i++) svg('rect', { x: (i & 7) * S, y: (i >> 3) * S, width: S, height: S, fill: ((i & 7) + (i >> 3)) % 2 ? '#a9784c' : '#f1dcb4' }, root);
      fx.grain(0, 0, W, W);
      for (let k = 0; k < 8; k++) {
        svg('text', { x: k * S + S / 2, y: W + 18, 'text-anchor': 'middle', 'font-size': 15, fill: '#f6e2bd', 'font-weight': 700 }, root).textContent = FILES[k];
        svg('text', { x: -13, y: k * S + S / 2 + 5, 'text-anchor': 'middle', 'font-size': 15, fill: '#f6e2bd', 'font-weight': 700 }, root).textContent = 8 - k;
      }
      fx.sheen(-26, -26, W + 52, W + 52, 14);
      const hl = svg('g', {}, root), pcs = svg('g', {}, root), hits = svg('g', {}, root);
      for (let i = 0; i < 64; i++) {
        const r = svg('rect', { x: (i & 7) * S, y: (i >> 3) * S, width: S, height: S, fill: 'transparent', class: 'hit' }, hits);
        r.addEventListener('click', () => click(i));
      }
      const info = ui.html('div', '', 'score');
      const movesEl = ui.html('div', '', 'movelist');
      const undoBtn = ui.button('Undo', () => { if (resolve && hist.length) { const r = resolve; resolve = null; r('undo'); } else ui.invalid(); }, 'ghost');
      ui.controls(info, undoBtn, ...VS.el, dif, movesEl);
      const human = () => VS.human || s.turn === 'w';
      const piece = (p, i, extra = '') => `<text ${extra} x="${(i & 7) * S + S / 2}" y="${(i >> 3) * S + S / 2 + 20}" text-anchor="middle" font-size="60" fill="url(#${isW(p) ? 'cwP' : 'cbP'})" stroke="${isW(p) ? '#2a2018' : '#e8d8b8'}" stroke-width="${isW(p) ? 1.8 : 1.1}" filter="url(#cS)" style="font-family:'Segoe UI Symbol','DejaVu Sans','Noto Sans Symbols 2',serif"><title>${isW(p) ? 'White' : 'Black'} ${PNAME[p.toLowerCase()]}</title>${GLYPH[p.toLowerCase()]}</text>`;
      function draw(anim) {
        const ms = resolve ? legal(s) : [];
        let h = '';
        last.forEach((i) => { h += `<rect x="${(i & 7) * S}" y="${(i >> 3) * S}" width="${S}" height="${S}" fill="#ffd23f" opacity=".42"/>`; });
        if (inCheck(s)) { const k = kingSq(s.b, s.turn); h += `<circle cx="${(k & 7) * S + S / 2}" cy="${(k >> 3) * S + S / 2}" r="${S * 0.48}" fill="#e8412b" opacity=".55"/>`; }
        if (sel !== null) h += `<rect x="${(sel & 7) * S + 3}" y="${(sel >> 3) * S + 3}" width="${S - 6}" height="${S - 6}" fill="none" stroke="#0b5d5e" stroke-width="6" rx="4"/>`;
        ms.filter((m) => m.from === sel).forEach((m) => { h += s.b[m.to] || m.ep ? `<circle cx="${(m.to & 7) * S + S / 2}" cy="${(m.to >> 3) * S + S / 2}" r="${S * 0.44}" fill="none" stroke="#0b5d5e" stroke-width="6" opacity=".75"/>` : `<circle cx="${(m.to & 7) * S + S / 2}" cy="${(m.to >> 3) * S + S / 2}" r="12" fill="#0b5d5e" opacity=".6"/>`; });
        hl.innerHTML = h;
        let p = '';
        s.b.forEach((c, i) => { if (c) p += piece(c, i, anim && anim.to === i ? `class="glide" style="transform:translate(${((anim.from & 7) - (i & 7)) * S}px,${((anim.from >> 3) - (i >> 3)) * S}px)"` : ''); });
        pcs.innerHTML = p;
        if (anim) { const g = pcs.querySelector('.glide'); if (g) { void g.getBoundingClientRect(); requestAnimationFrame(() => { g.style.transform = ''; }); setTimeout(() => { g.style.transform = ''; }, 30); } }
        const cap = (col) => { const start = { p: 8, n: 2, b: 2, r: 2, q: 1 }; return 'qrbnp'.split('').map((t) => { const have = s.b.filter((x) => x === (col === 'w' ? t.toUpperCase() : t)).length; return (col === 'w' ? GLYPH[t] : GLYPH[t]).repeat(Math.max(0, start[t] - have)); }).join(''); };
        info.innerHTML = `<span>${NM.w} took: <b class="capb">${cap('b') || '-'}</b></span><span>${NM.b} took: <b class="capw">${cap('w') || '-'}</b></span>`;
        movesEl.innerHTML = sans.length ? sans.map((x, i) => (i % 2 === 0 ? `<i>${i / 2 + 1}.</i>` : '') + `<span>${x}</span>`).join(' ') : '<i>Moves appear here</i>';
        movesEl.scrollTop = 1e6;
      }
      function click(i) {
        if (!resolve) return;
        const ms = legal(s);
        const opts = ms.filter((m) => m.from === sel && m.to === i);
        if (opts.length) {
          if (opts.length > 1) return choosePromo(opts);
          const r = resolve; resolve = null; sel = null; r(opts[0]); return;
        }
        if (sel !== null && colorOf(s.b[i]) !== s.turn) ui.invalid('That piece cannot move there.');
        sel = colorOf(s.b[i]) === s.turn && ms.some((m) => m.from === i) ? i : null;
        if (sel === null && colorOf(s.b[i]) === s.turn) ui.invalid('That piece has no legal move.');
        if (sel !== null) ui.sfx('click');
        draw();
      }
      function choosePromo(opts) {
        const box = document.createElement('div');
        box.className = 'cover dyn';
        box.innerHTML = `<div><h2>Promote your pawn</h2><p class="promo">${'qrbn'.split('').map((q) => `<button class="btn ghost" data-q="${q}" aria-label="${PNAME[q]}"><span style="font-size:44px">${GLYPH[q]}</span><br>${PNAME[q]}</button>`).join(' ')}</p></div>`;
        stage.parentElement.appendChild(box);
        box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { box.remove(); const m = opts.find((o) => o.promo === b.dataset.q); const r = resolve; resolve = null; sel = null; r(m); }));
      }
      async function loop() {
        for (;;) {
          const ms = legal(s), chk = inCheck(s);
          let over = null, res = null;
          if (!ms.length) { over = chk ? `Checkmate! ${s.turn === 'w' ? NM.b : NM.w} wins.` : 'Stalemate: no legal move, but no check.'; res = chk ? (s.turn === 'w' ? 'b' : 'w') : 'd'; }
          else if (s.half >= 100) { over = 'Draw by the 50-move rule.'; res = 'd'; }
          else if (seen[posKey(s)] >= 3) { over = 'Draw by threefold repetition.'; res = 'd'; }
          else if (insufficient(s.b)) { over = 'Draw: not enough pieces left to checkmate.'; res = 'd'; }
          if (over) {
            draw(); ui.status(over);
            if (res === 'd') ui.end('A draw', over, VS.human ? 'x' : 'd');
            else if (VS.human) ui.end(`${NM[res]} wins!`, over, 'x');
            else ui.end(res === 'w' ? 'You win!' : 'The computer wins', over);
            return;
          }
          let m;
          if (human()) {
            if (VS.human) ui.status(`${NM[s.turn]} (${s.turn === 'w' ? 'white' : 'black'}) to move${chk ? ': you are in check!' : '.'}`);
            else ui.status(chk ? 'Check! Protect your king.' : 'Your move (white).');
            undoBtn.disabled = !hist.length;
            m = await new Promise((r) => { resolve = r; draw(); });
            undoBtn.disabled = true;
            if (m === 'undo') {
              const h = hist.pop(); s = h.s; sans = h.sans; last = []; ui.status('Move taken back.');
              Object.keys(seen).forEach((k) => delete seen[k]); Object.assign(seen, h.seen);
              continue;
            }
            hist.push({ s, sans: sans.slice(), seen: Object.assign({}, seen) });
          } else {
            draw();
            ui.status('The computer is thinking...');
            await ui.wait(260);
            m = lvl === 1 ? think(s, 1, 300, 160) : lvl === 2 ? think(s, 3, 700, 25) : think(s, 5, 1800, 0);
            await ui.wait(20);
          }
          sans.push(san(s, m, legal(s)));
          const before = s;
          s = apply(s, m);
          last = [m.from, m.to];
          bump();
          draw({ from: m.from, to: m.to });
          ui.sfx(m.cap ? 'capture' : m.castle ? 'ladder' : 'move');
          if (inCheck(s)) ui.sfx('invalid', 0.5);
          if (m.cap && !VS.human) ui.status(`${before.turn === 'w' ? 'You' : 'The computer'} took a ${PNAME[m.cap.toLowerCase()].toLowerCase()}.`);
          await ui.wait(m.cap ? 380 : 220);
        }
      }
      void rnd;
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });
})();
