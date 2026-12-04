/* Line-up games: Navakankari (nine men's morris) and Tant Fant (three in a row) */
(() => {
  const { register, store, negamax, boardView, graphFromCoords } = CH;

  /* ---------- Navakankari ---------- */
  const morris = (() => {
    const L = [];
    [[0, 6], [1, 5], [2, 4]].forEach(([a, b]) => {
      const m = 3;
      L.push([[a, a], [m, a], [b, a]], [[b, a], [b, m], [b, b]], [[b, b], [m, b], [a, b]], [[a, b], [a, m], [a, a]]);
    });
    L.push([[3, 0], [3, 1], [3, 2]], [[6, 3], [5, 3], [4, 3]], [[3, 6], [3, 5], [3, 4]], [[0, 3], [1, 3], [2, 3]]);
    return graphFromCoords(L);
  })();
  const mills = morris.lines;
  const millsAt = morris.nodes.map((_, n) => mills.filter((l) => l.includes(n)));
  const inMill = (b, n) => millsAt[n].some((l) => l.every((k) => b[k] === b[n]));

  register({
    id: 'navakankari', name: 'Navakankari', cat: 'strategy', region: 'Karnataka and South India; carved on temple floors and stone slabs', aka: 'nine men morris navakankari daadi chaar bhar',
    blurb: 'Nine pieces each. Make a row of three and take a piece.',
    how: '<p>Each side has 9 pieces. You play white.</p><ul><li><b>Placing:</b> take turns putting pieces on empty points.</li><li><b>Moving:</b> once all are placed, slide a piece along a line to a neighbouring empty point.</li><li>Three of your pieces in a straight line form a mill. Each new mill lets you remove one enemy piece (not one in a mill, unless no other is left).</li><li>With only 3 pieces left you may <b>fly</b> to any empty point.</li></ul><p>Reduce the computer to 2 pieces, or leave it without a move, to win.</p>',
    thumb: thumbMorris(),
    start(stage, ui) {
      const lvl = +store.get('navakankari-lvl', 2);
      let st = { b: Array(24).fill(0), hand: [0, 9, 9], turn: 1, plies: 0 };
      const count = (s, p) => s.b.reduce((a, v) => a + (v === p), 0);
      function moves(s) {
        const me = s.turn, op = 3 - me, out = [];
        const steps = [];
        if (s.hand[me] > 0) s.b.forEach((v, n) => { if (!v) steps.push({ to: n }); });
        else {
          const fly = count(s, me) === 3;
          s.b.forEach((v, n) => {
            if (v !== me) return;
            if (fly) s.b.forEach((w, t) => { if (!w) steps.push({ from: n, to: t }); });
            else morris.adj[n].forEach((t) => { if (!s.b[t]) steps.push({ from: n, to: t }); });
          });
        }
        steps.forEach((m) => {
          const b = s.b.slice(); if (m.from !== undefined) b[m.from] = 0; b[m.to] = me;
          if (inMill(b, m.to)) {
            const opp = b.map((v, n) => (v === op ? n : -1)).filter((n) => n >= 0);
            const free = opp.filter((n) => !inMill(b, n));
            const pool = free.length ? free : opp;
            if (pool.length) pool.forEach((r) => out.push(Object.assign({ rem: r }, m)));
            else out.push(m);
          } else out.push(m);
        });
        return out;
      }
      function play(s, m) {
        const b = s.b.slice(), hand = s.hand.slice(), me = s.turn;
        if (m.from !== undefined) b[m.from] = 0; else hand[me]--;
        b[m.to] = me;
        if (m.rem !== undefined) b[m.rem] = 0;
        return { b, hand, turn: 3 - me, plies: s.plies + 1 };
      }
      const winner = (s) => {
        for (const p of [1, 2]) if (count(s, p) + s.hand[p] < 3) return 3 - p;
        if (!moves(s).length) return 3 - s.turn;
        if (s.plies >= 160) return 3;
        return 0;
      };
      const api = {
        moves, play, over: (s) => winner(s) > 0,
        evaluate(s) {
          const w = winner(s);
          if (w === 3) return 0;
          if (w) return w === s.turn ? 10000 : -10000;
          const me = s.turn, op = 3 - me;
          let v = (count(s, me) + s.hand[me] - count(s, op) - s.hand[op]) * 20;
          mills.forEach((l) => {
            const a = l.filter((k) => s.b[k] === me).length, o = l.filter((k) => s.b[k] === op).length, e = 3 - a - o;
            if (a === 2 && e === 1) v += 4; if (o === 2 && e === 1) v -= 5;
          });
          return v + Math.random();
        }
      };
      const view = boardView(stage, morris, { scale: 78, label: 'Navakankari board', kinds: { 1: 'white', 2: 'black' }, r: 22, bg: '#d9c7a0', ink: '#3b2a1a', maxw: 560, dot: 7 });
      const info = ui.html('div', '', 'score');
      const VS = ui.versus();
      const NM = VS.human ? { 1: CH.esc(ui.name(0, 'White')), 2: CH.esc(ui.name(1, 'Black')) } : { 1: 'You', 2: 'Computer' };
      const difSel = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('navakankari-lvl', +v); CH.restart(false); });
      difSel.hidden = VS.human;
      ui.controls(info, ...VS.el, difSel);
      let sel = null, pend = null, last = [], resolveHuman = null;
      const showInfo = () => { info.innerHTML = `<span>${NM[1]}: ${count(st, 1)} on board, ${st.hand[1]} in hand</span><span>${NM[2]}: ${count(st, 2)} on board, ${st.hand[2]} in hand</span>`; };
      function draw() {
        const ms = resolveHuman ? moves(st) : [];
        let targets = [], can = [];
        if (pend) targets = ms.filter((m) => m.to === pend.to && m.from === pend.from && m.rem !== undefined).map((m) => m.rem);
        else if (st.hand[st.turn] > 0) targets = [...new Set(ms.map((m) => m.to))];
        else { can = [...new Set(ms.map((m) => m.from))]; if (sel !== null) targets = [...new Set(ms.filter((m) => m.from === sel).map((m) => m.to))]; }
        view.render(st.b, { sel: pend ? null : sel, targets, can, last });
        showInfo();
      }
      view.onClick((n) => {
        if (!resolveHuman) return;
        const ms = moves(st);
        const done = (m) => { const r = resolveHuman; resolveHuman = null; sel = null; pend = null; r(m); };
        if (pend) { const m = ms.find((m) => m.to === pend.to && m.from === pend.from && m.rem === n); if (m) done(m); return; }
        const from = st.hand[st.turn] > 0 ? undefined : sel;
        const opts = ms.filter((m) => m.to === n && m.from === from);
        if (opts.length === 1 && opts[0].rem === undefined) return done(opts[0]);
        if (opts.length) {
          pend = { to: n, from };
          const b = st.b.slice(); if (from !== undefined) b[from] = 0; b[n] = st.turn;
          view.render(b, { targets: opts.map((m) => m.rem) });
          ui.status(`Mill! Tap a ${st.turn === 1 ? 'black' : 'white'} piece to remove it.`);
          return;
        }
        if (st.hand[st.turn] === 0) { const ok = st.b[n] === st.turn && ms.some((m) => m.from === n); if (!ok) ui.invalid(); else ui.sfx('click'); sel = ok ? n : null; draw(); }
        else ui.invalid();
      });
      async function loop() {
        for (;;) {
          const w = winner(st);
          if (w) {
            draw();
            const txt = w === 3 ? 'Draw after 160 moves.' : w === 1 ? 'The computer is down to two pieces or cannot move.' : 'You are down to two pieces or cannot move.';
            ui.status(txt);
            if (VS.human) ui.end(w === 3 ? 'A draw' : `${NM[w]} wins!`, w === 3 ? txt : `${NM[3 - w]} is down to two pieces or cannot move.`, w === 3 ? 'd' : 'x'); else
            ui.end(w === 3 ? 'A draw' : w === 1 ? 'You win!' : 'The computer wins', txt);
            return;
          }
          let m;
          if (st.turn === 1 || VS.human) {
            const T = st.turn, col = T === 1 ? 'white' : 'black';
            if (VS.human) ui.banner(`${NM[T]}'s turn`, T === 1 ? '#b8a37a' : '#2b2b2b');
            ui.status((VS.human ? NM[T] + ': ' : '') + (st.hand[T] ? `Place a ${col} piece on an empty point.` : count(st, T) === 3 ? 'You can fly: pick a piece, then any empty point.' : `Pick a ${col} piece, then a neighbouring empty point.`));
            m = await new Promise((r) => { resolveHuman = r; draw(); });
          } else {
            draw();
            ui.status('The computer is thinking...');
            await ui.wait(400);
            m = CH.negamax(st, lvl, api);
          }
          st = play(st, m);
          ui.sfx(m.rem !== undefined ? 'capture' : 'move');
          last = m.from === undefined ? [m.to] : [m.from, m.to];
          draw();
          if (m.rem !== undefined) { ui.status(VS.human ? `${NM[3 - st.turn]} made a mill and took a piece!` : st.turn === 1 ? 'The computer made a mill and took one of your pieces.' : 'You made a mill and took a piece!'); await ui.wait(800); }
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Tant Fant ---------- */
  const tf = (() => {
    const L = [];
    for (let i = 0; i < 3; i++) { L.push([0, 1, 2].map((j) => [j, i])); L.push([0, 1, 2].map((j) => [i, j])); }
    L.push([[0, 0], [1, 1], [2, 2]], [[2, 0], [1, 1], [0, 2]]);
    return graphFromCoords(L);
  })();
  const tfRow = (y) => [0, 1, 2].map((x) => tf.id([x, y]));
  register({
    id: 'tant-fant', name: 'Tant Fant', cat: 'strategy', region: 'Gujarat; a cousin of three men\'s morris', aka: 'three in a row teen',
    blurb: 'Three pieces each, a tiny board, one goal: line them up.',
    how: '<p>You have 3 red pieces on the bottom row. The computer has 3 teal pieces on the top row.</p><ul><li>Take turns sliding one piece along a line to the neighbouring empty point.</li><li>Get your three pieces in a straight line (across, down or diagonal) to win.</li><li>Your own starting row does not count.</li></ul>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#ffb000"/><g stroke="#5a3410" stroke-width="3" fill="#f3dfb0"><rect x="44" y="8" width="72" height="84"/><path d="M44 50H116M80 8V92M44 8L116 92M116 8L44 92" fill="none"/></g><circle cx="44" cy="8" r="7" fill="#0b5d5e"/><circle cx="116" cy="8" r="7" fill="#0b5d5e"/><circle cx="80" cy="50" r="7" fill="#0b5d5e"/><circle cx="44" cy="92" r="7" fill="#e8412b"/><circle cx="80" cy="92" r="7" fill="#e8412b"/><circle cx="116" cy="50" r="7" fill="#e8412b"/></svg>',
    start(stage, ui) {
      const lvl = +store.get('tant-fant-lvl', 6);
      const b0 = Array(9).fill(0);
      tfRow(2).forEach((n) => { b0[n] = 1; }); tfRow(0).forEach((n) => { b0[n] = 2; });
      const home = { 1: tfRow(2).join(), 2: tfRow(0).join() };
      let st = { b: b0, turn: 1, plies: 0 };
      const lineOf = (b, p) => tf.lines.find((l) => l.every((k) => b[k] === p) && l.slice().sort((a, c) => a - c).join() !== home[p].split(',').map(Number).sort((a, c) => a - c).join());
      const moves = (s) => { const out = []; s.b.forEach((v, n) => { if (v === s.turn) tf.adj[n].forEach((t) => { if (!s.b[t]) out.push({ from: n, to: t }); }); }); return out; };
      const play = (s, m) => { const b = s.b.slice(); b[m.to] = b[m.from]; b[m.from] = 0; return { b, turn: 3 - s.turn, plies: s.plies + 1 }; };
      const winner = (s) => { if (lineOf(s.b, 1)) return 1; if (lineOf(s.b, 2)) return 2; if (!moves(s).length) return 3 - s.turn; if (s.plies >= 60) return 3; return 0; };
      const api = { moves, play, over: (s) => winner(s) > 0, evaluate: (s) => { const w = winner(s); if (w === 3 || !w) return (s.b[4] === s.turn ? 2 : s.b[4] ? -2 : 0) + Math.random() * 0.5; return w === s.turn ? 1000 : -1000; } };
      const view = boardView(stage, tf, { scale: 150, label: 'Tant Fant board', kinds: { 1: 'red', 2: 'teal' }, r: 34, maxw: 420, dot: 7 });
      const VS = ui.versus();
      const NM = VS.human ? { 1: CH.esc(ui.name(0, 'Red')), 2: CH.esc(ui.name(1, 'Teal')) } : { 1: 'You', 2: 'Computer' };
      const difSel = ui.select('Computer', [[2, 'Easy'], [4, 'Medium'], [6, 'Hard']], lvl, (v) => { store.set('tant-fant-lvl', +v); CH.restart(false); });
      difSel.hidden = VS.human;
      ui.controls(...VS.el, difSel);
      let sel = null, last = [], resolveHuman = null;
      function draw() {
        const ms = resolveHuman ? moves(st) : [];
        view.render(st.b, { sel, can: [...new Set(ms.map((m) => m.from))], targets: ms.filter((m) => m.from === sel).map((m) => m.to), last });
      }
      view.onClick((n) => {
        if (!resolveHuman) return;
        const m = moves(st).find((m) => m.from === sel && m.to === n);
        if (m) { const r = resolveHuman; resolveHuman = null; sel = null; r(m); return; }
        if (st.b[n] !== st.turn) ui.invalid(); else ui.sfx('click');
        sel = st.b[n] === st.turn ? n : null; draw();
      });
      async function loop() {
        for (;;) {
          const w = winner(st);
          if (w) {
            const l = w < 3 && lineOf(st.b, w);
            view.render(st.b, { last: l || [] });
            const txt = w === 3 ? 'Draw after 60 moves.' : w === 1 ? 'Three in a row!' : 'The computer lined up three.';
            if (VS.human) { ui.status(txt); ui.end(w === 3 ? 'A draw' : `${NM[w]} wins!`, w === 3 ? txt : 'Three in a row!', w === 3 ? 'd' : 'x'); return; }
            ui.status(txt); ui.end(w === 3 ? 'A draw' : w === 1 ? 'You win!' : 'The computer wins', txt); return;
          }
          let m;
          if (st.turn === 1 || VS.human) { if (VS.human) ui.banner(`${NM[st.turn]}'s turn`, st.turn === 1 ? '#c0392b' : '#0b7a7b'); ui.status(VS.human ? `${NM[st.turn]}: tap a ${st.turn === 1 ? 'red' : 'teal'} piece, then an empty neighbouring point.` : 'Your turn: tap a red piece, then an empty neighbouring point.'); m = await new Promise((r) => { resolveHuman = r; draw(); }); }
          else { draw(); ui.status('The computer is thinking...'); await ui.wait(450); m = CH.negamax(st, lvl, api); }
          st = play(st, m); last = [m.from, m.to]; ui.sfx('move'); draw();
          await ui.wait(150);
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  function thumbMorris() {
    let s = '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#3b2a1a"/><g stroke="#3b2a1a" stroke-width="2.5" fill="none"><rect x="35" y="5" width="90" height="90" fill="#d9c7a0"/><rect x="50" y="20" width="60" height="60"/><rect x="65" y="35" width="30" height="30"/><path d="M80 5V35M80 65V95M35 50H65M95 50H125"/></g>';
    [[35, 5, 1], [80, 5, 1], [125, 5, 1], [50, 50, 2], [110, 20, 2], [95, 65, 2], [80, 95, 1], [65, 35, 2]].forEach(([x, y, c]) => { s += `<circle cx="${x}" cy="${y}" r="6" fill="${c === 1 ? '#fffaf0' : '#2b2622'}" stroke="#000"/>`; });
    return s + '</svg>';
  }
})();
