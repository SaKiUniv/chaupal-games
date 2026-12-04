/* Chaturanga: the ancient Indian ancestor of chess */
(() => {
  const { svg, register, store, negamax } = CH;
  const GLYPH = { k: '♚', m: '♛', r: '♜', g: '♝', a: '♞', p: '♟' };
  const NAME = { k: 'Raja', m: 'Mantri', r: 'Ratha', g: 'Gaja', a: 'Ashva', p: 'Padati' };
  const VAL = { k: 0, m: 2.2, r: 5, g: 1.6, a: 3, p: 1 };
  const isW = (c) => c && c === c.toUpperCase();
  const side = (c) => (c ? (isW(c) ? 1 : 2) : 0);
  const DIRS = { k: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], m: [[1, 1], [1, -1], [-1, 1], [-1, -1]], g: [[2, 2], [2, -2], [-2, 2], [-2, -2]], a: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] };

  function pseudo(b, me) {
    const out = [];
    for (let i = 0; i < 64; i++) {
      const c = b[i];
      if (side(c) !== me) continue;
      const t = c.toLowerCase(), r = i >> 3, f = i & 7;
      const add = (rr, ff) => {
        if (rr < 0 || rr > 7 || ff < 0 || ff > 7) return false;
        const j = rr * 8 + ff, s = side(b[j]);
        if (s === me) return false;
        out.push({ from: i, to: j, cap: b[j] || null });
        return !s;
      };
      if (t === 'r') [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, df]) => { let k = 1; while (add(r + dr * k, f + df * k)) k++; });
      else if (t === 'p') {
        const d = me === 1 ? -1 : 1, rr = r + d;
        if (rr >= 0 && rr <= 7) {
          if (!b[rr * 8 + f]) out.push({ from: i, to: rr * 8 + f, cap: null });
          [f - 1, f + 1].forEach((ff) => { if (ff >= 0 && ff <= 7 && side(b[rr * 8 + ff]) === 3 - me) out.push({ from: i, to: rr * 8 + ff, cap: b[rr * 8 + ff] }); });
        }
      } else DIRS[t].forEach(([dr, df]) => add(r + dr, f + df));
    }
    return out.sort((a, c) => (c.cap ? VAL[c.cap.toLowerCase()] + 1 : 0) - (a.cap ? VAL[a.cap.toLowerCase()] + 1 : 0));
  }
  function apply(b, m) {
    const nb = b.slice();
    let c = nb[m.from];
    const r = m.to >> 3;
    if (c.toLowerCase() === 'p' && (r === 0 || r === 7)) c = isW(c) ? 'M' : 'm';
    nb[m.to] = c; nb[m.from] = '';
    return nb;
  }
  const kingAt = (b, me) => b.findIndex((c) => c === (me === 1 ? 'K' : 'k'));
  const attacked = (b, sq, by) => pseudo(b, by).some((m) => m.to === sq);
  const legal = (b, me) => pseudo(b, me).filter((m) => { const nb = apply(b, m); return !attacked(nb, kingAt(nb, me), 3 - me); });
  CH.chaturangaLogic = { pseudo, apply, legal, attacked, kingAt };

  /* Search: alpha-beta with capture-only quiescence, MVV-LVA ordering and a time budget */
  const PV = { k: 0, m: 220, r: 500, g: 160, a: 300, p: 100 };
  const CENTER = (i) => { const r = i >> 3, f = i & 7; return 3.5 - Math.max(Math.abs(3.5 - r), Math.abs(3.5 - f)); };
  function evalB(b, me) {
    let v = 0;
    for (let i = 0; i < 64; i++) {
      const c = b[i]; if (!c) continue;
      const t = c.toLowerCase(), w = isW(c), r = i >> 3;
      let x = PV[t];
      if (t === 'a') x += CENTER(i) * 10;
      else if (t === 'm' || t === 'g') x += CENTER(i) * 5;
      else if (t === 'p') x += (w ? 6 - r : r - 1) * 6 + (CENTER(i) > 1 ? 6 : 0);
      else if (t === 'r') x += ((w && r === 1) || (!w && r === 6)) ? 15 : 0;
      else if (t === 'k') x += -CENTER(i) * 6;
      v += (w ? 1 : 2) === me ? x : -x;
    }
    return v;
  }
  function think(b, me, depthMax, ms, noise) {
    const t0 = performance.now();
    let stop = false, nodes = 0;
    const order = (ms) => ms.sort((x, y) => (y.cap ? PV[y.cap.toLowerCase()] * 10 - PV[b[y.from] ? 'p' : 'p'] : 0) - (x.cap ? PV[x.cap.toLowerCase()] * 10 : 0));
    function q(bb, side, a, be, d) {
      if (kingAt(bb, side) < 0) return -100000;
      const sp = evalB(bb, side);
      if (sp >= be || d > 6) return sp;
      if (sp > a) a = sp;
      const caps = pseudo(bb, side).filter((m) => m.cap);
      for (const m of caps) {
        if (m.cap.toLowerCase() === 'k') return 100000;
        const v = -q(apply(bb, m), 3 - side, -be, -a, d + 1);
        if (v >= be) return v;
        if (v > a) a = v;
      }
      return a;
    }
    function ab(bb, side, d, a, be, ply) {
      if ((++nodes & 1023) === 0 && performance.now() - t0 > ms) stop = true;
      if (stop) return 0;
      if (kingAt(bb, side) < 0) return -100000 + ply;
      if (d === 0) return q(bb, side, a, be, 0);
      const moves = pseudo(bb, side);
      let best = -Infinity;
      for (const m of moves) {
        if (m.cap && m.cap.toLowerCase() === 'k') return 100000 - ply;
        const v = -ab(apply(bb, m), 3 - side, d - 1, -be, -a, ply + 1);
        if (v > best) best = v;
        if (v > a) a = v;
        if (a >= be) break;
      }
      return best === -Infinity ? 0 : best;
    }
    let root = CH.shuffle(legal(b, me));
    if (!root.length) return null;
    let bestMove = root[0];
    for (let d = 1; d <= depthMax; d++) {
      let a = -Infinity, cur = null;
      const scored = [];
      for (const m of root) {
        const v = -ab(apply(b, m), 3 - me, d - 1, -Infinity, -a, 1) + (noise ? (Math.random() - 0.5) * noise : 0);
        if (stop) break;
        scored.push([v, m]);
        if (v > a) { a = v; cur = m; }
      }
      if (stop && !cur) break;
      if (cur) bestMove = cur;
      if (stop) break;
      root = scored.sort((x, y) => y[0] - x[0]).map((x) => x[1]).concat(root.filter((m) => !scored.some((s) => s[1] === m)));
      if (a > 50000) break;
    }
    return bestMove;
  }
  CH.chaturangaLogic.think = think;

  register({
    id: 'chaturanga', name: 'Chaturanga', cat: 'strategy', region: 'Gupta-era India, about 6th century; the ancestor of chess, shatranj and xiangqi', aka: 'chess ancient shatranj ashtapada',
    blurb: 'The ancient army game that became chess. Elephants, horses and chariots.',
    how: '<p>Each army has a Raja (king), Mantri (minister), two Gaja (elephants), two Ashva (horses), two Ratha (chariots) and eight Padati (foot soldiers). You play the ivory army at the bottom.</p><ul><li><b>Raja</b>: one step any way.</li><li><b>Mantri</b>: one step diagonally.</li><li><b>Gaja</b>: jumps exactly two squares diagonally, over any piece.</li><li><b>Ashva</b>: like a chess knight.</li><li><b>Ratha</b>: any distance straight, like a rook.</li><li><b>Padati</b>: one step forward, captures one step diagonally forward, becomes a Mantri on the far row.</li></ul><p>Checkmate the enemy Raja, leave it with no move, or capture every other enemy piece (a bare Raja) to win.</p>',
    note: 'Pieces are drawn with chess symbols: the queen shape is the Mantri and the bishop shape is the Gaja. No castling or double pawn step, as in the old game',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#7a1f12"/><g transform="translate(40 10)">' + Array.from({ length: 16 }, (_, i) => `<rect x="${(i % 4) * 20}" y="${Math.floor(i / 4) * 20}" width="20" height="20" fill="#e9c98f" stroke="#7a1f12"/>`).join('') + '<path d="M0 0l20 20M20 0L0 20M60 0l20 20M80 0L60 20M0 60l20 20M20 60L0 80M60 60l20 20M80 60L60 80" stroke="#b8261b" stroke-width="1.5"/></g><text x="80" y="50" text-anchor="middle" font-size="34" fill="#fff6e0" stroke="#3b1208" stroke-width="1.5">♚</text><text x="58" y="88" font-size="22" text-anchor="middle" fill="#3b1208">♞</text><text x="104" y="38" font-size="22" text-anchor="middle" fill="#fff6e0" stroke="#3b1208">♝</text></svg>',
    start(stage, ui) {
      const lvl = +store.get('chaturanga-lvl', 2);
      const back = ['r', 'a', 'g', 'm', 'k', 'g', 'a', 'r'];
      let b = Array(64).fill('');
      back.forEach((c, f) => { b[f] = c; b[56 + f] = c.toUpperCase(); b[8 + f] = 'p'; b[48 + f] = 'P'; });
      let turn = 1, sel = null, last = [], plies = 0, resolveHuman = null;
      const material = (bb, me) => bb.reduce((a, c) => a + (side(c) === me && c.toLowerCase() !== 'k' ? 1 : 0), 0);
      const api = {
        moves: (s) => pseudo(s.b, s.turn),
        play: (s, m) => ({ b: apply(s.b, m), turn: 3 - s.turn }),
        over: (s) => kingAt(s.b, 1) < 0 || kingAt(s.b, 2) < 0,
        evaluate(s) {
          const me = s.turn;
          if (kingAt(s.b, me) < 0) return -10000;
          if (kingAt(s.b, 3 - me) < 0) return 10000;
          let v = 0;
          s.b.forEach((c, i) => {
            if (!c) return;
            const t = c.toLowerCase(), r = i >> 3, f = i & 7;
            let x = VAL[t];
            if (t === 'a' || t === 'm') x += 0.12 * (3.5 - Math.abs(3.5 - f)) * 0.5 + 0.12 * (3.5 - Math.abs(3.5 - r)) * 0.5;
            if (t === 'p') x += 0.06 * (isW(c) ? 6 - r : r - 1);
            v += side(c) === me ? x : -x;
          });
          return v + Math.random() * 0.05;
        }
      };
      const S = 70, W = 8 * S;
      const root = svg('svg', { viewBox: `-8 -8 ${W + 16} ${W + 16}`, class: 'board-svg', role: 'img', 'aria-label': 'Chaturanga board' });
      root.style.width = 'min(100%,600px)';
      stage.appendChild(root);
      const fx = CH.boardFX(root);
      svg('defs', {}, root).innerHTML = '<linearGradient id="chW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="1" stop-color="#e6d3a8"/></linearGradient><linearGradient id="chB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a2a14"/><stop offset="1" stop-color="#3b0d06"/></linearGradient><filter id="chS" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-opacity=".45"/></filter>';
      svg('rect', { x: -8, y: -8, width: W + 16, height: W + 16, rx: 10, fill: fx.wood }, root);
      for (let i = 0; i < 64; i++) {
        const r = i >> 3, f = i & 7;
        svg('rect', { x: f * S, y: r * S, width: S, height: S, fill: '#e9c98f', stroke: '#7a1f12', 'stroke-width': 2 }, root);
        if ((r === 0 || r === 7 || r === 3 || r === 4) && (f === 0 || f === 7 || f === 3 || f === 4) && !((r === 3 || r === 4) && (f === 0 || f === 7)) && !((r === 0 || r === 7) && (f === 3 || f === 4))) {
          const x = f * S, y = r * S, m = 12;
          svg('path', { d: `M${x + m} ${y + m}L${x + S - m} ${y + S - m}M${x + S - m} ${y + m}L${x + m} ${y + S - m}`, stroke: '#c9a46a', 'stroke-width': 3 }, root);
        }
      }
      fx.grain(0, 0, W, W); fx.sheen(-8, -8, W + 16, W + 16, 10);
      const layer = svg('g', {}, root);
      const info = ui.html('div', '', 'score');
      const hist = [];
      const undoBtn = ui.button('Undo move', () => { if (resolveHuman && hist.length) { const r = resolveHuman; resolveHuman = null; sel = null; r('undo'); } else ui.invalid(); }, 'ghost');
      const VS = ui.versus();
      const NM = VS.human ? { 1: CH.esc(ui.name(0, 'Ivory')), 2: CH.esc(ui.name(1, 'Crimson')) } : { 1: 'You', 2: 'Computer' };
      const difSel = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('chaturanga-lvl', +v); CH.restart(false); });
      difSel.hidden = VS.human;
      ui.controls(info, undoBtn, ...VS.el, difSel);
      function draw(check) {
        const ms = resolveHuman ? legal(b, turn) : [];
        const tg = ms.filter((m) => m.from === sel).map((m) => m.to);
        let h = '';
        last.forEach((i) => { h += `<rect x="${(i & 7) * S + 3}" y="${(i >> 3) * S + 3}" width="${S - 6}" height="${S - 6}" fill="#ffb000" opacity=".35"/>`; });
        if (check !== undefined && check >= 0) h += `<rect x="${(check & 7) * S + 3}" y="${(check >> 3) * S + 3}" width="${S - 6}" height="${S - 6}" fill="#e8412b" opacity=".5"/>`;
        if (sel !== null) h += `<rect x="${(sel & 7) * S + 3}" y="${(sel >> 3) * S + 3}" width="${S - 6}" height="${S - 6}" fill="none" stroke="#0b5d5e" stroke-width="5"/>`;
        b.forEach((c, i) => {
          if (!c) return;
          const x = (i & 7) * S + S / 2, y = (i >> 3) * S + S / 2 + 18;
          h += `<text x="${x}" y="${y}" text-anchor="middle" font-size="54" fill="url(#${isW(c) ? 'chW' : 'chB'})" stroke="${isW(c) ? '#3b1208' : '#f3dca6'}" stroke-width="${isW(c) ? 2 : 1.2}" filter="url(#chS)" style="font-family:'Segoe UI Symbol','DejaVu Sans','Noto Sans Symbols 2',serif"><title>${NAME[c.toLowerCase()]}</title>${GLYPH[c.toLowerCase()]}</text>`;
        });
        tg.forEach((i) => { h += `<circle cx="${(i & 7) * S + S / 2}" cy="${(i >> 3) * S + S / 2}" r="${b[i] ? S * 0.45 : 11}" fill="${b[i] ? 'none' : '#0b5d5e'}" stroke="#0b5d5e" stroke-width="${b[i] ? 5 : 0}" opacity=".8"/>`; });
        for (let i = 0; i < 64; i++) h += `<rect class="hit" data-i="${i}" x="${(i & 7) * S}" y="${(i >> 3) * S}" width="${S}" height="${S}" fill="transparent"/>`;
        layer.innerHTML = h;
        layer.querySelectorAll('.hit').forEach((e) => e.addEventListener('click', () => click(+e.dataset.i)));
        const lost = (me) => 16 - b.filter((c) => side(c) === me).length;
        info.innerHTML = VS.human ? `<span>${NM[1]} has taken ${lost(2)}</span><span>${NM[2]} has taken ${lost(1)}</span>` : `<span>You have taken ${lost(2)}</span><span>Computer has taken ${lost(1)}</span>`;
      }
      function click(i) {
        if (!resolveHuman) return;
        const ms = legal(b, turn);
        const m = ms.find((m) => m.from === sel && m.to === i);
        if (m) { const r = resolveHuman; resolveHuman = null; sel = null; ui.sfx(m.cap ? 'capture' : 'move'); r(m); return; }
        if (sel !== null && side(b[i]) !== turn) ui.invalid('That square is not a legal move for this piece.');
        sel = side(b[i]) === turn && ms.some((m) => m.from === i) ? i : null;
        if (sel !== null) ui.sfx('click');
        draw();
      }
      async function loop() {
        for (;;) {
          const ms = legal(b, turn);
          const inCheck = attacked(b, kingAt(b, turn), 3 - turn);
          let over = null;
          if (!ms.length) over = turn === 1 ? (inCheck ? 'Checkmate. The computer wins.' : 'You have no legal move. The computer wins.') : (inCheck ? 'Checkmate!' : 'The computer has no legal move.');
          else if (material(b, turn) === 0 && material(b, 3 - turn) > 1) over = turn === 1 ? 'Your Raja stands alone. The computer wins.' : 'The enemy Raja stands alone!';
          else if (plies >= 200) over = 'Draw after 200 moves.';
          if (over && VS.human) {
            draw(inCheck ? kingAt(b, turn) : -1);
            const wn = NM[3 - turn];
            ui.status(plies >= 200 ? over : `${inCheck && !ms.length ? 'Checkmate! ' : ''}${wn} wins.`);
            ui.end(plies >= 200 ? 'A draw' : `${wn} wins!`, plies >= 200 ? over : `${NM[turn]} ${!ms.length ? (inCheck ? 'is checkmated' : 'has no legal move') : 'has only a bare Raja left'}.`, plies >= 200 ? 'd' : 'x');
            return;
          }
          if (over) {
            draw(inCheck ? kingAt(b, turn) : -1);
            ui.status(over);
            const youWin = turn === 2 && plies < 200;
            ui.end(plies >= 200 ? 'A draw' : youWin ? 'You win!' : 'The computer wins', over);
            return;
          }
          let m;
          if (turn === 1 || VS.human) {
            if (VS.human) { ui.banner(`${NM[turn]}'s move`, turn === 1 ? '#b89a5a' : '#7a1f12'); ui.status(`${NM[turn]} (${turn === 1 ? 'ivory' : 'crimson'}): ${inCheck ? 'your Raja is in check!' : 'tap a piece, then a highlighted square.'}`); }
            else ui.status(inCheck ? 'Your Raja is in check! Protect it.' : 'Your move: tap an ivory piece, then a highlighted square.');
            undoBtn.disabled = !hist.length;
            m = await new Promise((r) => { resolveHuman = r; draw(inCheck ? kingAt(b, turn) : -1); });
            undoBtn.disabled = true;
            if (m === 'undo') { const h = hist.pop(); b = h.b; plies = h.plies; turn = h.turn; last = []; ui.status('Took back the last move.'); continue; }
            hist.push({ b: b.slice(), plies, turn });
          } else {
            draw();
            ui.status('The computer is thinking...');
            await ui.wait(250);
            await ui.wait(30);
            m = lvl === 1 ? think(b, 2, 1, 200, 180) : lvl === 2 ? think(b, 2, 3, 600, 20) : think(b, 2, 6, 1800, 0);
          }
          const moved = b[m.from];
          b = apply(b, m);
          last = [m.from, m.to];
          turn = 3 - turn; plies++;
          draw();
          if (turn === 1 && !VS.human) ui.sfx(m.cap ? 'capture' : 'move');
          if (m.cap) ui.status(`${VS.human ? NM[3 - turn] : turn === 2 ? 'You' : 'The computer'} took a ${NAME[m.cap.toLowerCase()]} with a ${NAME[moved.toLowerCase()]}.`);
          await ui.wait(m.cap ? 700 : 150);
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });
})();
