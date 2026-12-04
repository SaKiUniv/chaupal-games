/* Snakes and ladders family: Moksha Patam and Gyan Chaupar */
(() => {
  const { svg, rnd, dieSVG, register, store } = CH;
  const COLS = ['#e8412b', '#2f6fd6', '#2e9e4f', '#f2b705'];

  function laddersStart(cfg) {
    return function start(stage, ui) {
      const LU = ui.players([['1-2', 'You vs 1 computer'], ['1-3', 'You vs 2 computers'], ['1-4', 'You vs 3 computers'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players'], ['2-4', '2 players + 2 CPU']], '1-2');
      const nOpp = LU.total - 1;
      const S = 56, W = cfg.cols * S, H = cfg.rows * S, last = cfg.cols * cfg.rows;
      const jumps = cfg.jumps;
      const players = Array.from({ length: nOpp + 1 }, (_, i) => ({ name: i < LU.humans && LU.multi ? CH.esc(ui.name(i, ['Red', 'Blue', 'Green', 'Yellow'][i])) : i ? ['', 'Blue', 'Green', 'Yellow'][i] : 'You', color: COLS[i], cpu: i >= LU.humans, sq: 0 }));
      const at = (n) => {
        const k = n - 1, r = Math.floor(k / cfg.cols), c = r % 2 ? cfg.cols - 1 - (k % cfg.cols) : k % cfg.cols;
        return [(c + 0.5) * S, H - (r + 0.5) * S];
      };
      const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'board-svg', role: 'img', 'aria-label': cfg.name + ' board' });
      stage.appendChild(root);
      const fx = CH.boardFX(root);
      const pal = cfg.palette;
      for (let n = 1; n <= last; n++) {
        const [x, y] = at(n);
        const lab = cfg.labels[n];
        const j = jumps[n];
        const fill = j ? (j > n ? '#cdebc4' : '#f7c9bf') : pal[(n + Math.floor((n - 1) / cfg.cols)) % pal.length];
        svg('rect', { x: x - S / 2, y: y - S / 2, width: S, height: S, fill, stroke: '#6b3d12', 'stroke-width': 1 }, root);
        const t = svg('text', { x: x - S / 2 + 4, y: y - S / 2 + 13, 'font-size': 12, 'font-weight': 700, fill: '#3b2a1a' }, root);
        t.textContent = n;
        if (lab) {
          const tl = svg('text', { x, y: y + S / 2 - 6, 'font-size': lab.length > 9 ? 8.5 : 10, 'text-anchor': 'middle', fill: '#3b2a1a' }, root);
          tl.textContent = lab;
        }
        if (n === cfg.goal) svg('path', { d: `M${x - 14} ${y + 6}h28l-4-16-6 8-4-12-4 12-6-8z`, fill: '#ffb000', stroke: '#6b3d12' }, root);
      }
      const routes = {};
      fx.grain(0, 0, W, H); fx.sheen(0, 0, W, H);
      svg('rect', { x: 2, y: 2, width: W - 4, height: H - 4, fill: 'none', stroke: '#5a2a0c', 'stroke-width': 5, rx: 4 }, root);
      Object.entries(jumps).forEach(([a, b]) => {
        a = +a;
        const [x1, y1] = at(a), [x2, y2] = at(b);
        if (b > a) {
          const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = (-dy / len) * 7, ny = (dx / len) * 7;
          const g = svg('g', { opacity: 0.8 }, root);
          [1, -1].forEach((s) => svg('line', { x1: x1 + nx * s, y1: y1 + ny * s, x2: x2 + nx * s, y2: y2 + ny * s, stroke: '#8a5a1f', 'stroke-width': 4, 'stroke-linecap': 'round' }, g));
          routes[a] = svg('path', { d: `M${x1} ${y1}L${x2} ${y2}`, fill: 'none', stroke: 'none' }, g);
          for (let k = 1; k < len / 16; k++) {
            const t = (k * 16) / len, px = x1 + dx * t, py = y1 + dy * t;
            svg('line', { x1: px + nx, y1: py + ny, x2: px - nx, y2: py - ny, stroke: '#8a5a1f', 'stroke-width': 3 }, g);
          }
        } else {
          const mx = (x1 + x2) / 2, off = ((a * 37) % 36) - 18;
          const d = `M${x1} ${y1} C${mx + off * 2} ${y1 + (y2 - y1) * 0.2},${mx - off * 2} ${y2 - (y2 - y1) * 0.2},${x2} ${y2}`;
          const hue = ['#2e9e4f', '#7a3fd1', '#0b5d5e', '#c2185b'][a % 4];
          svg('path', { d, stroke: '#1d1a17', 'stroke-width': 11, fill: 'none', 'stroke-linecap': 'round', opacity: 0.55 }, root);
          routes[a] = svg('path', { d, stroke: hue, 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, root);
          svg('path', { d, stroke: '#ffb000', 'stroke-width': 2.5, fill: 'none', 'stroke-dasharray': '3 9' }, root);
          svg('circle', { cx: x1, cy: y1, r: 8, fill: hue, stroke: '#1d1a17', 'stroke-width': 1.5 }, root);
          svg('circle', { cx: x1 - 3, cy: y1 - 2, r: 1.6, fill: '#fff' }, root);
          svg('circle', { cx: x1 + 3, cy: y1 - 2, r: 1.6, fill: '#fff' }, root);
        }
      });
      const layer = svg('g', {}, root);
      const tokens = players.map((P) => {
        const g = svg('g', { class: 'mv' }, layer);
        g.innerHTML = `<ellipse cx="0" cy="7" rx="11" ry="5" fill="rgba(0,0,0,.3)"/><path d="M-10 7Q0 -26 10 7Z" fill="${P.color}" stroke="#1d1a17" stroke-width="1.5"/><circle cx="0" cy="-12" r="6" fill="${P.color}" stroke="#1d1a17" stroke-width="1.5"/><circle cx="-2" cy="-14" r="2" fill="rgba(255,255,255,.7)"/>`;
        return g;
      });
      const place = (P, x, y, lift = 0) => { tokens[players.indexOf(P)].setAttribute('transform', `translate(${x} ${y - lift})`); };
      function render() {
        players.forEach((P) => {
          if (P.sq === 0) { place(P, -60, H / 2); tokens[players.indexOf(P)].style.opacity = 0; return; }
          tokens[players.indexOf(P)].style.opacity = 1;
          let [x, y] = at(P.sq);
          const same = players.filter((Q) => Q.sq === P.sq);
          if (same.length > 1) { const k = same.indexOf(P); x += (k % 2 ? 9 : -9); y += (k > 1 ? 9 : -9); }
          place(P, x, y);
        });
      }
      async function slide(P, from) {
        const path = routes[from], tok = tokens[players.indexOf(P)];
        const len = path.getTotalLength();
        tok.style.transition = 'none';
        const n = 34;
        for (let k = 0; k <= n; k++) { const pt = path.getPointAtLength((len * k) / n); place(P, pt.x, pt.y, 4); await ui.wait(22); }
        tok.style.transition = '';
      }
      const dieBox = ui.html('div', '', 'dice');
      const rollBtn = ui.button('Roll', () => go && go(), 'big');
      rollBtn.disabled = true;
      let go = null;
      const pos = ui.html('div', '', 'score');
      ui.controls(dieBox, rollBtn, ...LU.el);
      const showTurn = (t) => ui.turn(players.map((P, i) => `<span class="pl${i === t ? ' on' : ''}"><span class="dot" style="background:${P.color}"></span>${P.name}: ${P.sq || '-'}</span>`).join(''));
      const label = (P) => `<span style="color:${P.color}">&#9650;</span> ${P.name}`;
      const showPos = () => { pos.innerHTML = players.map((P) => `<span>${label(P)}: ${P.sq || (cfg.needSix ? 'waiting for a 6' : 'start')}</span>`).join(''); };
      async function loop() {
        let turn = 0, lastTurn = -1;
        render(); showPos();
        for (;;) {
          const P = players[turn];
          setTimeout(() => { lastTurn = turn; }, 0);
          showTurn(turn);
          if (P.cpu) { ui.status(`${label(P)} is rolling...`); await ui.wait(600); }
          else {
            if (LU.multi && turn !== lastTurn) ui.banner(`${P.name}'s turn`, P.color);
            ui.status(LU.multi ? `${label(P)}: roll the die.` : `${label(P)}: your turn, roll the die.`);
            rollBtn.disabled = false; rollBtn.focus({ preventScroll: true });
            await new Promise((r) => { go = r; });
            go = null; rollBtn.disabled = true;
          }
          const v = 1 + rnd(6);
          await ui.tumble(dieBox, () => `<span class="die">${dieSVG(1 + rnd(6))}</span>`, `<span class="die">${dieSVG(v)}</span>`, 'dice');
          let msg = `${label(P)} rolled ${v}.`;
          if (P.sq === 0 && cfg.needSix) {
            if (v === 6) { P.sq = 1; ui.sfx('ladder'); msg += ` ${cfg.labels[1] ? 'Born on ' + cfg.labels[1] + '!' : 'On the board!'}`; render(); }
            else msg += ' Needs a 6 to start.';
          } else if (P.sq + v > last) {
            msg += ' Too far, stays put.';
          } else {
            for (let k = 0; k < v; k++) { P.sq++; render(); ui.sfx('step'); await ui.wait(170); }
            let guard = 0;
            while (jumps[P.sq] && guard++ < 5) {
              const to = jumps[P.sq], up = to > P.sq;
              msg += ` ${cfg.labels[P.sq] ? cfg.labels[P.sq] + ': ' : ''}${up ? 'climbs to' : 'slides to'} ${to}${cfg.labels[to] && to !== cfg.goal ? ' (' + cfg.labels[to] + ')' : ''}.`;
              ui.status(msg);
              ui.sfx(up ? 'ladder' : 'snake');
              await ui.wait(250);
              await slide(P, P.sq);
              P.sq = to; render();
            }
          }
          ui.status(msg); showPos();
          if (P.sq === cfg.goal) {
            if (LU.multi) { ui.end(`${P.name} wins!`, `${P.name} reached ${cfg.goalName} first.`, P.cpu ? 'l' : 'x'); return; }
            ui.end(P.cpu ? 'The computer wins' : 'You win!', P.cpu ? `${P.name} reached ${cfg.goalName} first.` : `You reached ${cfg.goalName}.`);
            return;
          }
          await ui.wait(P.cpu ? 900 : 700);
          if (!(cfg.sixAgain && v === 6)) turn = (turn + 1) % players.length;
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    };
  }

  const mokshaLabels = { 12: 'Faith', 51: 'Reliability', 57: 'Generosity', 76: 'Knowledge', 78: 'Asceticism', 41: 'Disobedience', 44: 'Vanity', 49: 'Vulgarity', 52: 'Theft', 58: 'Lying', 62: 'Drunkenness', 69: 'Debt', 73: 'Murder', 84: 'Rage', 92: 'Greed', 95: 'Pride', 99: 'Lust', 100: 'Moksha' };
  const mokshaJumps = { 4: 25, 12: 50, 33: 48, 51: 67, 57: 63, 76: 91, 78: 97, 41: 20, 44: 22, 49: 11, 52: 29, 58: 37, 62: 18, 69: 31, 73: 33, 84: 64, 92: 72, 95: 75, 99: 80 };
  register({
    id: 'moksha-patam', name: 'Moksha Patam', cat: 'race', region: 'All India, the ancient original of Snakes and Ladders', aka: 'snakes and ladders paramapadam vaikunthapali saanp seedi',
    blurb: 'Climb the ladders of virtue, dodge the snakes of vice, reach Moksha.',
    how: '<p>Roll the die and move your token along the numbered squares, snaking left and right up the board.</p><ul><li>Land at the foot of a ladder (a virtue) to climb it.</li><li>Land on a snake\'s head (a vice) to slide down.</li><li>You need the exact roll to land on 100. A 6 lets you roll again.</li></ul><p>First to reach Moksha on square 100 wins.</p>',
    note: 'Virtue and vice squares follow the 19th-century Moksha Patam boards; ladder and snake lengths vary between boards',
    thumb: thumbLadder('#ffe1a8', '#2e9e4f'),
    start: laddersStart({ id: 'moksha-patam', name: 'Moksha Patam', cols: 10, rows: 10, goal: 100, goalName: 'Moksha', labels: mokshaLabels, jumps: mokshaJumps, sixAgain: true, palette: ['#fff6e0', '#ffe9b8'] })
  });

  const gyanLabels = { 1: 'Birth', 2: 'Maya', 3: 'Anger', 4: 'Greed', 6: 'Delusion', 8: 'Avarice', 10: 'Purification', 12: 'Envy', 16: 'Jealousy', 17: 'Compassion', 20: 'Charity', 22: 'Dharma', 24: 'Bad company', 27: 'Selfless service', 28: 'Good deeds', 29: 'Adharma', 35: 'Penance', 37: 'Wisdom', 41: 'Human plane', 44: 'Ignorance', 45: 'Right knowledge', 46: 'Conscience', 52: 'Violence', 54: 'Devotion', 55: 'Egotism', 60: 'Good intellect', 61: 'Ill intellect', 63: 'Tamas', 66: 'Bliss', 68: 'Liberation', 69: 'Absolute', 72: 'Darkness' };
  const gyanJumps = { 10: 23, 17: 69, 20: 32, 22: 60, 27: 41, 28: 50, 37: 66, 45: 67, 46: 62, 54: 68, 12: 8, 16: 4, 24: 7, 29: 6, 44: 9, 52: 35, 55: 3, 61: 13, 63: 2, 72: 51 };
  register({
    id: 'gyan-chaupar', name: 'Gyan Chaupar', cat: 'race', region: 'Rajasthan and Gujarat; the Jain and Hindu game of knowledge', aka: 'leela game of self knowledge snakes ladders',
    blurb: 'The 72-square game of knowledge. Be born on a 6, aim for Liberation.',
    how: '<p>A spiritual race of 72 squares, each a state of being.</p><ul><li>You must roll a <b>6</b> to be born onto square 1.</li><li>Ladders lift you through virtues such as Compassion and Devotion. Snakes drag you down through Envy, Egotism and Ill intellect.</li><li>A 6 lets you roll again. Rolls that pass 72 are lost.</li></ul><p>Land on <b>68, Liberation</b> to win. Overshoot it and you must keep playing, and square 72 drops you back to 51.</p>',
    note: 'Square names follow the widely published Leela reconstruction of Gyan Chaupar; old boards differ in detail',
    thumb: thumbLadder('#e8f1df', '#e8412b'),
    start: laddersStart({ id: 'gyan-chaupar', name: 'Gyan Chaupar', cols: 9, rows: 8, goal: 68, goalName: 'Liberation', labels: gyanLabels, jumps: gyanJumps, needSix: true, sixAgain: true, palette: ['#fdf6e8', '#f3e7cf', '#fbefd9'] })
  });

  function thumbLadder(bg, snake) {
    let s = `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#6b3d12"/><g transform="translate(30 0)">`;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) s += `<rect x="${c * 20}" y="${r * 20}" width="20" height="20" fill="${(r + c) % 2 ? bg : '#fff'}" stroke="#6b3d12" stroke-width=".8"/>`;
    s += `<path d="M18 92L40 30M30 96L52 34" stroke="#8a5a1f" stroke-width="4"/><path d="M22 82l11 4M27 68l11 4M32 54l11 4M37 41l11 4" stroke="#8a5a1f" stroke-width="3"/><path d="M85 12C60 30 100 50 70 88" stroke="${snake}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="85" cy="12" r="6" fill="${snake}" stroke="#222"/></g></svg>`;
    return s;
  }
})();
