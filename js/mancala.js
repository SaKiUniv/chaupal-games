/* Seed sowing games: Pallanguzhi and Ali Guli Mane (2 rows of 7 pits) */
(() => {
  const { svg, register, store, negamax } = CH;
  const opp = (p) => 13 - p;
  const owner = (p) => (p < 7 ? 0 : 1);

  /* One move. Returns new state; if trace is given, pushes animation steps. */
  function sow(st, pit, rules, trace) {
    const pits = st.pits.slice(), caps = st.caps.slice(), me = st.turn;
    let i = pit, hand = pits[i];
    pits[i] = 0;
    trace && trace.push({ pits: pits.slice(), caps: caps.slice(), hi: i, hand });
    let guard = 0;
    for (;;) {
      while (hand > 0) {
        i = (i + 1) % 14;
        pits[i]++; hand--;
        if (rules.pasu && pits[i] === 4) { caps[owner(i)] += 4; pits[i] = 0; trace && trace.push({ pits: pits.slice(), caps: caps.slice(), hi: i, hand, note: 'Pasu! Four seeds go to ' + (rules.names ? rules.names[owner(i)] : owner(i) === 0 ? 'you' : 'the computer') }); }
        else trace && trace.push({ pits: pits.slice(), caps: caps.slice(), hi: i, hand });
      }
      const k = (i + 1) % 14;
      if (pits[k] > 0 && guard++ < 60) {
        hand = pits[k]; pits[k] = 0; i = k;
        trace && trace.push({ pits: pits.slice(), caps: caps.slice(), hi: k, hand, note: 'Picks up the next pit and keeps sowing' });
        continue;
      }
      const t = (k + 1) % 14;
      let got = pits[t];
      pits[t] = 0;
      if (rules.opposite) { got += pits[opp(t)]; pits[opp(t)] = 0; }
      caps[me] += got;
      trace && trace.push({ pits: pits.slice(), caps: caps.slice(), hi: t, hand: 0, note: got ? `Empty pit, captures ${got}` : 'Empty pit, turn ends' });
      break;
    }
    return { pits, caps, turn: 1 - me };
  }
  const movesOf = (st) => { const b = st.turn * 7, m = []; for (let p = b; p < b + 7; p++) if (st.pits[p]) m.push(p); return m; };
  const finish = (st) => {
    const caps = st.caps.slice();
    st.pits.forEach((n, p) => { caps[owner(p)] += n; });
    return caps;
  };

  function mancalaStart(cfg) {
    return function start(stage, ui) {
      const lvl = +store.get(cfg.id + '-lvl', 2);
      const VS = ui.versus();
      const NM = VS.human ? [CH.esc(ui.name(0, 'Player 1')), CH.esc(ui.name(1, 'Player 2'))] : ['You', 'Computer'];
      cfg = Object.assign({}, cfg, { names: NM });
      let st = { pits: Array(14).fill(cfg.seeds), caps: [0, 0], turn: 0 };
      const api = {
        moves: movesOf, play: (s, m) => sow(s, m, cfg),
        over: (s) => movesOf(s).length === 0,
        evaluate: (s) => { if (!movesOf(s).length) { const c = finish(s); return (c[s.turn] - c[1 - s.turn]) * 10; } return s.caps[s.turn] - s.caps[1 - s.turn] + 0.1 * (s.pits.slice(s.turn * 7, s.turn * 7 + 7).reduce((a, b) => a + b, 0)); }
      };
      const W = 760, H = 300, PW = 80;
      const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'board-svg', role: 'img', 'aria-label': cfg.name + ' board' });
      root.style.width = 'min(100%,760px)';
      stage.appendChild(root);
      const defs = svg('defs', {}, root);
      const gr = svg('linearGradient', { id: 'wood' + cfg.id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      svg('stop', { offset: 0, 'stop-color': '#a8642a' }, gr); svg('stop', { offset: 1, 'stop-color': '#6e3a12' }, gr);
      svg('rect', { x: 4, y: 20, width: W - 8, height: H - 40, rx: 60, fill: `url(#wood${cfg.id})`, stroke: '#3e1e06', 'stroke-width': 4 }, root);
      const pitXY = (p) => (p < 7 ? [140 + p * 80, 205] : [140 + (13 - p) * 80, 95]);
      const layer = svg('g', {}, root);
      let clickable = [], pick = null;
      function seedsAt(cx, cy, n, r) {
        const g = [];
        const shown = Math.min(n, 18);
        for (let k = 0; k < shown; k++) {
          const a = k * 2.4, d = 6 + Math.sqrt(k) * 7.5;
          const x = cx + Math.cos(a) * Math.min(d, r - 10), y = cy + Math.sin(a) * Math.min(d, r - 10);
          g.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6" ry="4.5" transform="rotate(${(k * 47) % 180} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${k % 3 ? '#f4ead2' : '#d9c39a'}" stroke="#5b3410" stroke-width="1"/>`);
        }
        return g.join('');
      }
      function render(s, hi, hand) {
        let h = '';
        for (let p = 0; p < 14; p++) {
          const [x, y] = pitXY(p);
          const can = clickable.includes(p);
          h += `<g class="${can ? 'hit' : ''}" data-p="${p}"><circle cx="${x}" cy="${y}" r="${PW / 2}" fill="#4a2408" stroke="${p === hi ? '#ffb000' : can ? '#ffd76a' : '#2a1203'}" stroke-width="${p === hi ? 6 : can ? 4 : 2}"/>${seedsAt(x, y, s.pits[p], PW / 2)}<text x="${x}" y="${p < 7 ? y + 58 : y - 48}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff3d6">${s.pits[p]}</text></g>`;
        }
        [[0, NM[0]], [1, NM[1]]].forEach(([w, n]) => {
          const x = w ? 52 : W - 52;
          h += `<text x="${x}" y="${H / 2 - 8}" text-anchor="middle" font-size="14" fill="#ffd76a" font-weight="600">${n}</text><text x="${x}" y="${H / 2 + 20}" text-anchor="middle" font-size="26" fill="#fff" font-weight="700">${s.caps[w]}</text>`;
        });
        if (hand) h += `<text x="${W / 2}" y="${H / 2 + 8}" text-anchor="middle" font-size="16" fill="#fff3d6">In hand: ${hand}</text>`;
        layer.innerHTML = h;
        layer.querySelectorAll('g.hit').forEach((g) => g.addEventListener('click', () => pick && pick(+g.dataset.p)));
      }
      const score = ui.html('div', '', 'score');
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [4, 'Hard']], lvl, (v) => { store.set(cfg.id + '-lvl', +v); CH.restart(false); });
      dif.hidden = VS.human;
      ui.controls(score, ...VS.el, dif);
      const showScore = () => { score.innerHTML = `<span>${NM[0]}: ${st.caps[0]}</span><span>${NM[1]}: ${st.caps[1]}</span>`; };
      async function animate(s, m) {
        const tr = [];
        const ns = sow(s, m, cfg, tr);
        for (const f of tr) {
          render({ pits: f.pits, caps: f.caps }, f.hi, f.hand);
          if (f.note) { ui.status(f.note); if (/captures [1-9]|Pasu/.test(f.note)) ui.sfx('capture'); } else ui.sfx('seed');
          await ui.wait(f.note ? 450 : 110);
        }
        return ns;
      }
      async function loop() {
        for (;;) {
          showScore();
          const ms = movesOf(st);
          if (!ms.length) {
            const c = finish(st);
            st.caps = c; st.pits = Array(14).fill(0);
            clickable = []; render(st); showScore();
            const msg = `Final count: ${NM[0]} ${c[0]}, ${NM[1]} ${c[1]}.`;
            ui.status(msg);
            if (VS.human) ui.end(c[0] === c[1] ? 'A draw' : `${NM[c[0] > c[1] ? 0 : 1]} wins!`, msg, 'x'); else
            ui.end(c[0] > c[1] ? 'You win!' : c[0] < c[1] ? 'The computer wins' : 'A draw', msg + ' Seeds left in a row go to that row\'s owner.');
            return;
          }
          let m;
          if (st.turn === 0 || VS.human) {
            clickable = ms; render(st);
            ui.status(VS.human ? `${NM[st.turn]}: tap one of your pits on the ${st.turn ? 'top' : 'bottom'} row.` : 'Your turn: tap one of your pits on the bottom row.');
            m = await new Promise((r) => { pick = r; });
            pick = null; clickable = [];
          } else {
            render(st);
            ui.status('The computer is thinking...');
            await ui.wait(500);
            m = CH.negamax(st, lvl, api);
          }
          st = await animate(st, m);
          showScore();
          await ui.wait(400);
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    };
  }

  const thumb = (bg, seed) => {
    let s = `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="${bg}"/><rect x="8" y="22" width="144" height="56" rx="26" fill="#8a4a18" stroke="#3e1e06" stroke-width="2"/>`;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) {
      const x = 26 + c * 18, y = 38 + r * 24;
      s += `<circle cx="${x}" cy="${y}" r="8" fill="#4a2408"/>`;
      for (let k = 0; k < ((c + r * 3) % 4) + 1; k++) s += `<circle cx="${x - 3 + (k % 2) * 6}" cy="${y - 2 + (k > 1 ? 4 : 0)}" r="2.2" fill="${seed}"/>`;
    }
    return s + '</svg>';
  };
  register({
    id: 'pallanguzhi', name: 'Pallanguzhi', cat: 'seeds', region: 'Tamil Nadu and Kerala, played on carved wooden boards with cowries or tamarind seeds', aka: 'pallankuzhi mancala seeds',
    blurb: 'Sow seeds round 14 pits, chain your moves and grab the pasu.',
    how: '<p>Each pit starts with 6 seeds. You own the bottom row.</p><ul><li>Pick one of your pits. Its seeds are sown one by one into the next pits, anticlockwise.</li><li>When your last seed drops, pick up the next pit and keep sowing.</li><li>If the next pit is empty, you capture all seeds in the pit after it. Your turn ends.</li><li><b>Pasu:</b> any pit that reaches exactly 4 seeds while sowing is taken by the owner of that row.</li></ul><p>When a player cannot move, each side keeps the seeds left in its row. Most seeds wins.</p>',
    note: 'One-round version; the traditional multi-round play with closed pits is not included yet',
    thumb: thumb('#0b5d5e', '#f4ead2'),
    start: mancalaStart({ id: 'pallanguzhi', name: 'Pallanguzhi', seeds: 6, pasu: true, opposite: false })
  });
  register({
    id: 'ali-guli-mane', name: 'Ali Guli Mane', cat: 'seeds', region: 'Karnataka; the Kannada cousin of Pallanguzhi', aka: 'mancala seeds pits 14',
    blurb: 'Five seeds a pit. Captures take the pit and the one facing it.',
    how: '<p>Each pit starts with 5 seeds. You own the bottom row.</p><ul><li>Choose one of your pits and sow its seeds anticlockwise, one per pit.</li><li>After the last seed, pick up the next pit and keep sowing.</li><li>If the next pit is empty, you capture the pit after it <b>and the pit opposite</b>. Your turn ends.</li></ul><p>When a player cannot move, each side keeps the seeds in its row. Most seeds wins.</p>',
    note: 'Ali Guli Mane is played many ways across Karnataka; this is a common opposite-capture version',
    thumb: thumb('#e8412b', '#ffe08a'),
    start: mancalaStart({ id: 'ali-guli-mane', name: 'Ali Guli Mane', seeds: 5, pasu: false, opposite: true })
  });
})();
