/* Classic pen-and-paper and pocket games: Tic-Tac-Toe, Connect Four, Dots and Boxes, 2048, Sudoku */
(() => {
  const { svg, register, store, rnd, shuffle, esc } = CH;
  const series = {};
  const level = (ui, id, def, opts = [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']]) => {
    const v = +store.get(id + '-lvl', def);
    return [v, ui.select('Computer', opts, v, (x) => { store.set(id + '-lvl', +x); CH.restart(false); })];
  };
  const pl = (on, color, text) => `<span class="pl${on ? ' on' : ''}"><span class="dot" style="background:${color}"></span>${text}</span>`;

  /* ---------- Tic-Tac-Toe ---------- */
  const LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const win3 = (b) => { for (const l of LINES3) if (b[l[0]] !== null && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return l; return null; };
  function ttMinimax(b, me, turn, depth) {
    const w = win3(b);
    if (w) return b[w[0]] === me ? 10 - depth : depth - 10;
    if (b.every((x) => x !== null)) return 0;
    let best = turn === me ? -99 : 99;
    for (let i = 0; i < 9; i++) if (b[i] === null) {
      b[i] = turn; const v = ttMinimax(b, me, 1 - turn, depth + 1); b[i] = null;
      best = turn === me ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  register({
    id: 'tic-tac-toe', name: 'Tic-Tac-Toe', cat: 'strategy', region: 'Played on slates and school notebooks all over India as Zero Kata', aka: 'noughts and crosses zero kaata x o',
    blurb: 'Three in a row on a chalk slate. Beat the computer or a friend.',
    how: '<p>Take turns marking an empty square. <b>X</b> is always the first player shown, <b>O</b> the second. Who moves first swaps every round.</p><ul><li>Get three of your marks in a row, across, down or diagonally, to win.</li><li>If all nine squares fill up with no line, the round is a draw.</li></ul><p>The score keeps counting until you leave the game. On Hard the computer never loses.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#2a4a3e"/><rect x="40" y="8" width="80" height="84" rx="6" fill="#203a31" stroke="#8a5a2a" stroke-width="5"/><path d="M66 18v64M94 18v64M50 40h60M50 62h60" stroke="#f2efe4" stroke-width="3" stroke-linecap="round"/><path d="M52 22l10 12M62 22l-10 12M100 66l10 12M110 66l-10 12M74 44l12 12M86 44l-12 12" stroke="#ffb000" stroke-width="3.5" stroke-linecap="round"/><circle cx="80" cy="28" r="7" fill="none" stroke="#7fe0d6" stroke-width="3.5"/><circle cx="57" cy="72" r="7" fill="none" stroke="#7fe0d6" stroke-width="3.5"/></svg>',
    start(stage, ui) {
      const VS = ui.versus();
      const [lvl, dif] = level(ui, 'tic-tac-toe', 2);
      dif.hidden = VS.human;
      ui.controls(...VS.el, dif);
      const NM = VS.human ? [esc(ui.name(0, 'Player 1')), esc(ui.name(1, 'Player 2'))] : ['You', 'Computer'];
      const S = series[VS.human ? 'h' : 'c'] || (series[VS.human ? 'h' : 'c'] = { a: 0, b: 0, d: 0, first: 0 });
      const b = Array(9).fill(null);
      let turn = S.first; S.first = 1 - S.first;
      const COL = ['#ffb000', '#7fe0d6'];
      const root = svg('svg', { viewBox: '-30 -30 360 360', class: 'board-svg', role: 'img', 'aria-label': 'Tic-Tac-Toe board' });
      root.style.width = 'min(100%,560px)';
      root.innerHTML = `<defs><filter id="ttchalk"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter><radialGradient id="ttslate" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#2f5346"/><stop offset="1" stop-color="#16291f"/></radialGradient><linearGradient id="ttwood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b0712f"/><stop offset=".5" stop-color="#7a4417"/><stop offset="1" stop-color="#a0612a"/></linearGradient></defs>
        <rect x="-30" y="-30" width="360" height="360" rx="18" fill="url(#ttwood)"/><rect x="-12" y="-12" width="324" height="324" rx="8" fill="url(#ttslate)"/>
        <g opacity=".07" fill="#fff"><ellipse cx="80" cy="220" rx="70" ry="20"/><ellipse cx="220" cy="70" rx="60" ry="14"/></g>
        <g filter="url(#ttchalk)" stroke="#f2efe4" stroke-width="7" stroke-linecap="round" opacity=".92"><path class="chalk" d="M100 12 V288"/><path class="chalk" d="M200 12 V288" style="animation-delay:.1s"/><path class="chalk" d="M12 100 H288" style="animation-delay:.2s"/><path class="chalk" d="M12 200 H288" style="animation-delay:.3s"/></g>`;
      const marks = svg('g', { filter: 'url(#ttchalk)' }, root);
      const hits = svg('g', {}, root);
      stage.appendChild(root);
      let pick = null, hover = -1;
      const mark = (i, who) => {
        const x = (i % 3) * 100 + 50, y = Math.floor(i / 3) * 100 + 50;
        if (who === 0) marks.insertAdjacentHTML('beforeend', `<g stroke="${COL[0]}" stroke-width="11" stroke-linecap="round" fill="none"><path class="chalk" d="M${x - 26} ${y - 26}L${x + 26} ${y + 26}"/><path class="chalk" style="animation-delay:.12s" d="M${x + 26} ${y - 26}L${x - 26} ${y + 26}"/></g>`);
        else marks.insertAdjacentHTML('beforeend', `<circle class="chalk" cx="${x}" cy="${y}" r="29" stroke="${COL[1]}" stroke-width="11" fill="none" transform="rotate(-90 ${x} ${y})"/>`);
      };
      for (let i = 0; i < 9; i++) {
        const r = svg('rect', { x: (i % 3) * 100 + 4, y: Math.floor(i / 3) * 100 + 4, width: 92, height: 92, rx: 10, fill: 'transparent', class: 'hit', 'data-i': i }, hits);
        r.addEventListener('click', () => { if (pick && b[i] === null) pick(i); else if (pick) ui.invalid('That square is taken.'); });
        r.addEventListener('pointerenter', () => { hover = i; if (pick && b[i] === null) r.setAttribute('fill', 'rgba(255,255,255,.07)'); });
        r.addEventListener('pointerleave', () => { r.setAttribute('fill', 'transparent'); });
      }
      const showScore = () => ui.turn(pl(turn === 0, COL[0], `X ${NM[0]}: ${S.a}`) + pl(turn === 1, COL[1], `O ${NM[1]}: ${S.b}`) + `<span class="pl">Draws: ${S.d}</span>`);
      function cpuMove() {
        const free = b.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
        const findWin = (who) => free.find((i) => { b[i] = who; const w = win3(b); b[i] = null; return w; });
        if (lvl === 1) { const w = Math.random() < 0.5 ? findWin(1) : undefined; return w !== undefined ? w : free[rnd(free.length)]; }
        if (lvl === 2) {
          const w = findWin(1); if (w !== undefined) return w;
          const bl = findWin(0); if (bl !== undefined && Math.random() < 0.9) return bl;
          if (b[4] === null && Math.random() < 0.7) return 4;
          return free[rnd(free.length)];
        }
        let best = -99, out = [];
        for (const i of free) { b[i] = 1; const v = ttMinimax(b, 1, 0, 0); b[i] = null; if (v > best) { best = v; out = [i]; } else if (v === best) out.push(i); }
        return out[rnd(out.length)];
      }
      async function loop() {
        showScore();
        for (;;) {
          const w = win3(b), full = b.every((x) => x !== null);
          if (w || full) {
            if (w) {
              const [a, , c] = w, p = (i) => [(i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50];
              const [x1, y1] = p(a), [x2, y2] = p(c), dx = (x2 - x1) * 0.18, dy = (y2 - y1) * 0.18;
              marks.insertAdjacentHTML('beforeend', `<path class="chalk" d="M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`);
              const who = b[a];
              if (who === 0) S.a++; else S.b++;
              showScore();
              ui.status(`${NM[who]} ${VS.human || who === 1 ? 'gets' : 'get'} three in a row!`);
              if (VS.human) ui.end(`${NM[who]} wins!`, `Score: ${NM[0]} ${S.a}, ${NM[1]} ${S.b}, draws ${S.d}.`, 'x');
              else ui.end(who === 0 ? 'You win!' : 'The computer wins', `Score: you ${S.a}, computer ${S.b}, draws ${S.d}.`);
            } else {
              S.d++; showScore();
              ui.status('The slate is full. Nobody made a line.');
              ui.end('A draw', `Score: ${NM[0]} ${S.a}, ${NM[1]} ${S.b}, draws ${S.d}.`, VS.human ? 'x' : 'd');
            }
            return;
          }
          showScore();
          let i;
          if (turn === 0 || VS.human) {
            ui.status(VS.human ? `${NM[turn]} (${turn ? 'O' : 'X'}): tap an empty square.` : 'Your turn: tap an empty square to place your X.');
            i = await new Promise((r) => { pick = r; });
            pick = null;
          } else {
            ui.status('The computer is thinking...');
            await ui.wait(450);
            i = cpuMove();
          }
          b[i] = turn; mark(i, turn); ui.sfx(turn ? 'step' : 'move');
          turn = 1 - turn;
          await ui.wait(260);
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
      void hover;
    }
  });

  /* ---------- Connect Four ---------- */
  const C4W = 7, C4H = 6;
  function c4Lines() {
    const out = [];
    for (let r = 0; r < C4H; r++) for (let c = 0; c < C4W; c++) {
      [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(([dr, dc]) => {
        const l = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k]);
        if (l.every(([y, x]) => y >= 0 && y < C4H && x >= 0 && x < C4W)) out.push(l.map(([y, x]) => y * C4W + x));
      });
    }
    return out;
  }
  const C4L = c4Lines();
  const c4Win = (b) => { for (const l of C4L) { const v = b[l[0]]; if (v && v === b[l[1]] && v === b[l[2]] && v === b[l[3]]) return l; } return null; };
  const c4Drop = (b, c) => { for (let r = C4H - 1; r >= 0; r--) if (!b[r * C4W + c]) return r; return -1; };
  function c4Eval(b, me) {
    let s = 0;
    for (const l of C4L) {
      let m = 0, o = 0;
      for (const i of l) { if (b[i] === me) m++; else if (b[i]) o++; }
      if (m && o) continue;
      if (m === 3) s += 6; else if (m === 2) s += 2;
      if (o === 3) s -= 7; else if (o === 2) s -= 2;
    }
    for (let r = 0; r < C4H; r++) { const v = b[r * C4W + 3]; if (v === me) s += 3; else if (v) s -= 3; }
    return s;
  }
  const ORDER = [3, 2, 4, 1, 5, 0, 6];
  function c4Search(b, me, turn, depth, a, bt) {
    const w = c4Win(b);
    if (w) return b[w[0]] === me ? 100000 + depth : -100000 - depth;
    if (depth === 0) return c4Eval(b, me);
    let any = false, best = turn === me ? -Infinity : Infinity;
    for (const c of ORDER) {
      const r = c4Drop(b, c); if (r < 0) continue;
      any = true;
      b[r * C4W + c] = turn;
      const v = c4Search(b, me, 3 - turn, depth - 1, a, bt);
      b[r * C4W + c] = 0;
      if (turn === me) { if (v > best) best = v; if (best > a) a = best; } else { if (v < best) best = v; if (best < bt) bt = best; }
      if (a >= bt) break;
    }
    return any ? best : 0;
  }
  register({
    id: 'connect-four', name: 'Connect Four', cat: 'strategy', region: 'A modern classic, popular in Indian homes and schools', aka: 'four in a row char gotti drop discs connect 4',
    blurb: 'Drop discs, block your rival, and line up four.',
    how: '<p>Take turns dropping a disc into any column. It falls to the lowest empty space.</p><ul><li>Line up <b>four</b> of your discs across, down or diagonally to win.</li><li>Watch the computer\'s threats: block a row of three before it can finish it.</li><li>If the frame fills up, the game is a draw.</li></ul><p>Tip: the middle column takes part in the most lines.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#173a8a"/><rect x="30" y="12" width="100" height="80" rx="8" fill="#2f6fd6"/>' + Array.from({ length: 28 }, (_, i) => `<circle cx="${42 + (i % 7) * 13}" cy="${24 + Math.floor(i / 7) * 18}" r="5.4" fill="${[3, 10, 11, 17, 24, 18].includes(i) ? '#e8412b' : [4, 16, 23, 25, 9].includes(i) ? '#ffb000' : '#0f2a66'}"/>`).join('') + '</svg>',
    start(stage, ui) {
      const VS = ui.versus();
      const [lvl, dif] = level(ui, 'connect-four', 2);
      dif.hidden = VS.human;
      ui.controls(...VS.el, dif);
      const NM = VS.human ? { 1: esc(ui.name(0, 'Red')), 2: esc(ui.name(1, 'Yellow')) } : { 1: 'You', 2: 'Computer' };
      const COL = { 1: ['#ff7a66', '#e8412b', '#8f1d0e'], 2: ['#ffe27a', '#f2b705', '#9a6b00'] };
      const key = VS.human ? 'h' : 'c';
      const S = series['c4' + key] || (series['c4' + key] = { 1: 0, 2: 0, first: 1 });
      const b = Array(C4W * C4H).fill(0);
      let turn = S.first; S.first = 3 - S.first;
      const CS = 80, W = C4W * CS, H = C4H * CS;
      const root = svg('svg', { viewBox: `-20 -${CS + 10} ${W + 40} ${H + CS + 50}`, class: 'board-svg', role: 'img', 'aria-label': 'Connect Four frame' });
      root.style.width = 'min(100%,720px)';
      let holes = '';
      for (let i = 0; i < C4W * C4H; i++) holes += `<circle cx="${(i % C4W) * CS + CS / 2}" cy="${Math.floor(i / C4W) * CS + CS / 2}" r="${CS * 0.38}" fill="#000"/>`;
      root.innerHTML = `<defs>${[1, 2].map((p) => `<radialGradient id="c4d${p}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${COL[p][0]}"/><stop offset=".55" stop-color="${COL[p][1]}"/><stop offset="1" stop-color="${COL[p][2]}"/></radialGradient>`).join('')}<mask id="c4m"><rect x="-20" y="-10" width="${W + 40}" height="${H + 30}" fill="#fff"/>${holes}</mask><linearGradient id="c4f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b7be0"/><stop offset="1" stop-color="#1c4aa8"/></linearGradient><filter id="c4s"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity=".45"/></filter></defs>`;
      const back = svg('rect', { x: -6, y: -6, width: W + 12, height: H + 12, rx: 18, fill: '#0c1e4a' }, root);
      void back;
      const discs = svg('g', {}, root);
      const preview = svg('g', { opacity: 0.85 }, root);
      svg('rect', { x: -20, y: -10, width: W + 40, height: H + 30, rx: 22, fill: 'url(#c4f)', mask: 'url(#c4m)', filter: 'url(#c4s)' }, root);
      for (let i = 0; i < C4W * C4H; i++) svg('circle', { cx: (i % C4W) * CS + CS / 2, cy: Math.floor(i / C4W) * CS + CS / 2, r: CS * 0.38, fill: 'none', stroke: '#14398a', 'stroke-width': 4, 'pointer-events': 'none' }, root);
      svg('rect', { x: -30, y: H + 14, width: W + 60, height: 16, rx: 8, fill: '#14398a' }, root);
      const winG = svg('g', {}, root);
      const hits = svg('g', {}, root);
      stage.appendChild(root);
      const disc = (x, y, p) => `<g transform="translate(${x} ${y})"><circle r="${CS * 0.4}" fill="url(#c4d${p})"/><circle r="${CS * 0.27}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="4"/><circle r="${CS * 0.27}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2" transform="translate(-1 -1)"/></g>`;
      let pick = null;
      const showPreview = (c) => { preview.innerHTML = pick && c >= 0 && c4Drop(b, c) >= 0 ? disc(c * CS + CS / 2, -CS / 2, turn) : ''; };
      for (let c = 0; c < C4W; c++) {
        const r = svg('rect', { x: c * CS, y: -CS, width: CS, height: H + CS, fill: 'transparent', class: 'hit' }, hits);
        r.addEventListener('pointerenter', () => showPreview(c));
        r.addEventListener('pointerleave', () => showPreview(-1));
        r.addEventListener('click', () => { if (!pick) return; if (c4Drop(b, c) < 0) return ui.invalid('That column is full.'); pick(c); });
      }
      const showScore = () => ui.turn(pl(turn === 1, COL[1][1], `${NM[1]}: ${S[1]}`) + pl(turn === 2, COL[2][1], `${NM[2]}: ${S[2]}`));
      async function drop(c, p) {
        const r = c4Drop(b, c);
        b[r * C4W + c] = p;
        const g = svg('g', {}, discs);
        g.innerHTML = disc(c * CS + CS / 2, r * CS + CS / 2, p);
        const dist = (r + 1) * CS + CS / 2, dur = 220 + r * 55;
        if (!CH.reduced()) {
          g.style.setProperty('--from', `-${dist}px`);
          g.style.animation = `c4drop ${dur}ms cubic-bezier(.45,0,1,1) forwards`;
          g.style.transformBox = 'view-box';
        }
        await ui.wait(dur);
        ui.sfx('drop');
        if (!CH.reduced()) { g.style.animation = 'c4bounce 220ms ease-out'; await ui.wait(200); }
        return r;
      }
      function cpu() {
        const cols = ORDER.filter((c) => c4Drop(b, c) >= 0);
        const tryWin = (p) => cols.find((c) => { const r = c4Drop(b, c); b[r * C4W + c] = p; const w = c4Win(b); b[r * C4W + c] = 0; return w; });
        const w = tryWin(2); if (w !== undefined) return w;
        const bl = tryWin(1);
        if (lvl === 1) { if (bl !== undefined && Math.random() < 0.5) return bl; return cols[rnd(cols.length)]; }
        if (bl !== undefined) return bl;
        const depth = lvl === 2 ? 4 : 7;
        let best = -Infinity, out = [];
        for (const c of cols) {
          const r = c4Drop(b, c); b[r * C4W + c] = 2;
          const v = c4Search(b, 2, 1, depth - 1, -Infinity, Infinity) + (lvl === 2 ? Math.random() * 3 : 0);
          b[r * C4W + c] = 0;
          if (v > best) { best = v; out = [c]; } else if (v === best) out.push(c);
        }
        return out[rnd(out.length)];
      }
      async function loop() {
        for (;;) {
          showScore();
          const w = c4Win(b);
          if (w || b.every((x) => x)) {
            if (w) {
              const who = b[w[0]]; S[who]++; showScore();
              w.forEach((i) => { const ring = svg('circle', { cx: (i % C4W) * CS + CS / 2, cy: Math.floor(i / C4W) * CS + CS / 2, r: CS * 0.42, fill: 'none', stroke: '#fff', 'stroke-width': 6 }, winG); svg('animate', { attributeName: 'stroke-opacity', values: '1;.3;1', dur: '.8s', repeatCount: 'indefinite' }, ring); });
              ui.status(`Four in a row for ${NM[who]}!`);
              if (VS.human) ui.end(`${NM[who]} wins!`, `Series: ${NM[1]} ${S[1]}, ${NM[2]} ${S[2]}.`, 'x');
              else ui.end(who === 1 ? 'You win!' : 'The computer wins', `Series: you ${S[1]}, computer ${S[2]}.`);
            } else { ui.status('The frame is full.'); ui.end('A draw', 'Nobody connected four.', VS.human ? 'x' : 'd'); }
            return;
          }
          let c;
          if (turn === 1 || VS.human) {
            ui.status(VS.human ? `${NM[turn]}: tap a column to drop your disc.` : 'Your turn: tap a column to drop a red disc.');
            c = await new Promise((r) => { pick = r; });
            pick = null; showPreview(-1);
          } else {
            ui.status('The computer is thinking...');
            await ui.wait(380);
            c = cpu();
          }
          await drop(c, turn);
          turn = 3 - turn;
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Dots and Boxes ---------- */
  register({
    id: 'dots-and-boxes', name: 'Dots and Boxes', cat: 'strategy', region: 'The notebook-margin game of Indian classrooms', aka: 'box game dot game squares lines',
    blurb: 'Join the dots, close boxes, and steal the long chains.',
    how: '<p>Take turns drawing one line between two neighbouring dots.</p><ul><li>Close the fourth side of a box to claim it. You then <b>draw again</b>.</li><li>Avoid drawing the third side of a box: your opponent will close it.</li><li>When the board is full, whoever holds the most boxes wins.</li></ul><p>Up to four people can play on one device.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#f4ecd8"/><g stroke="#c9d6e8" stroke-width="1">' + Array.from({ length: 10 }, (_, i) => `<path d="M0 ${i * 11}H160"/>`).join('') + '</g><rect x="48" y="18" width="24" height="24" fill="#e8412b" opacity=".35"/><rect x="72" y="42" width="24" height="24" fill="#2f6fd6" opacity=".35"/><g stroke-width="3" stroke-linecap="round"><path d="M48 18H72V42H48Z" stroke="#e8412b" fill="none"/><path d="M72 42H96V66H72Z" stroke="#2f6fd6" fill="none"/><path d="M96 18H120M48 66V90" stroke="#e8412b"/></g>' + Array.from({ length: 16 }, (_, i) => `<circle cx="${48 + (i % 4) * 24}" cy="${18 + Math.floor(i / 4) * 24}" r="3.5" fill="#1d1a17"/>`).join('') + '</svg>',
    start(stage, ui) {
      const LU = ui.players([['1-2', 'You vs computer'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players']], '1-2');
      const [lvl, dif] = level(ui, 'dots-and-boxes', 2);
      dif.hidden = LU.multi;
      const n = +store.get('dots-size', 4);
      const size = ui.select('Board', [[3, '3 x 3'], [4, '4 x 4'], [5, '5 x 5'], [6, '6 x 6']], n, (v) => { store.set('dots-size', +v); CH.restart(false); });
      ui.controls(...LU.el, size, dif);
      const COLS = ['#e8412b', '#2f6fd6', '#2e9e4f', '#9b3fd1'];
      const P = Array.from({ length: LU.total }, (_, i) => ({ name: LU.multi ? esc(ui.name(i, ['Red', 'Blue', 'Green', 'Purple'][i])) : i ? 'Computer' : 'You', cpu: i >= LU.humans, color: COLS[i], score: 0 }));
      /* edges: horizontal (r,c) r<=n c<n ; vertical r<n c<=n */
      const edges = [];
      for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) edges.push({ h: 1, r, c, by: -1 });
      for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) edges.push({ h: 0, r, c, by: -1 });
      const eid = (h, r, c) => (h ? r * n + c : (n + 1) * n + r * (n + 1) + c);
      const boxes = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) boxes.push({ r, c, e: [eid(1, r, c), eid(1, r + 1, c), eid(0, r, c), eid(0, r, c + 1)], by: -1 });
      const boxesOf = edges.map(() => []);
      boxes.forEach((bx, i) => bx.e.forEach((e) => boxesOf[e].push(i)));
      const sides = (bx, taken) => bx.e.filter((e) => taken[e]).length;
      const G = 100, pad = 30, W = n * G + pad * 2;
      const root = svg('svg', { viewBox: `0 0 ${W} ${W}`, class: 'board-svg', role: 'img', 'aria-label': 'Dots and boxes grid' });
      root.style.width = 'min(100%,680px)';
      root.innerHTML = `<defs><pattern id="dbp" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 19.5H20" stroke="#bccde4" stroke-width="1"/></pattern><filter id="dbs"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-opacity=".4"/></filter></defs><rect width="${W}" height="${W}" rx="14" fill="#fbf6e9" filter="url(#dbs)"/><rect width="${W}" height="${W}" rx="14" fill="url(#dbp)"/><path d="M${pad * 0.6} 0V${W}" stroke="#f2a0a0" stroke-width="2"/>`;
      const boxG = svg('g', {}, root), lineG = svg('g', {}, root), hitG = svg('g', {}, root), dotG = svg('g', {}, root);
      for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) svg('circle', { cx: pad + c * G, cy: pad + r * G, r: 7, fill: '#1d1a17' }, dotG);
      stage.appendChild(root);
      const taken = edges.map(() => false);
      let turn = 0, pick = null;
      const xy = (e) => { const E = edges[e]; return E.h ? [pad + E.c * G, pad + E.r * G, pad + (E.c + 1) * G, pad + E.r * G] : [pad + E.c * G, pad + E.r * G, pad + E.c * G, pad + (E.r + 1) * G]; };
      edges.forEach((E, e) => {
        const [x1, y1, x2, y2] = xy(e);
        const hl = svg('line', { x1, y1, x2, y2, stroke: 'transparent', 'stroke-width': 30, 'stroke-linecap': 'round', class: 'hit' }, hitG);
        hl.addEventListener('pointerenter', () => { if (pick && !taken[e]) hl.setAttribute('stroke', P[turn].color + '55'); });
        hl.addEventListener('pointerleave', () => hl.setAttribute('stroke', 'transparent'));
        hl.addEventListener('click', () => { if (pick && !taken[e]) { hl.setAttribute('stroke', 'transparent'); pick(e); } });
        E.hit = hl;
      });
      const showScore = () => ui.turn(P.map((p, i) => pl(i === turn, p.color, `${p.name}: ${p.score}`)).join(''));
      function play(e, who) {
        taken[e] = true; edges[e].by = who;
        edges[e].hit.remove();
        const [x1, y1, x2, y2] = xy(e);
        const ln = svg('line', { x1, y1, x2, y2, stroke: P[who].color, 'stroke-width': 9, 'stroke-linecap': 'round', class: 'chalk' }, lineG);
        void ln;
        let got = 0;
        boxesOf[e].forEach((bi) => {
          const bx = boxes[bi];
          if (bx.by < 0 && sides(bx, taken) === 4) {
            bx.by = who; got++; P[who].score++;
            const x = pad + bx.c * G, y = pad + bx.r * G;
            boxG.insertAdjacentHTML('beforeend', `<g class="popin" style="transform-origin:${x + G / 2}px ${y + G / 2}px"><rect x="${x + 6}" y="${y + 6}" width="${G - 12}" height="${G - 12}" rx="8" fill="${P[who].color}" opacity=".3"/><text x="${x + G / 2}" y="${y + G / 2 + 14}" text-anchor="middle" font-size="40" font-family="Yatra One,serif" fill="${P[who].color}">${esc(P[who].name.replace(/&[^;]+;/g, '')[0] || '?').toUpperCase()}</text></g>`);
          }
        });
        ui.sfx(got ? 'coin' : 'step');
        return got;
      }
      /* how many boxes the opponent would win in a row after edge e (greedy simulation) */
      function giveaway(e) {
        const t = taken.slice(); t[e] = true;
        let count = 0, again = true;
        while (again) {
          again = false;
          for (const bx of boxes) {
            if (sides(bx, t) === 3) { const f = bx.e.find((x) => !t[x]); t[f] = true; count++; again = true; }
          }
        }
        return count;
      }
      function cpu() {
        const free = edges.map((_, e) => e).filter((e) => !taken[e]);
        const closing = free.filter((e) => boxesOf[e].some((bi) => sides(boxes[bi], taken) === 3));
        if (closing.length && (lvl > 1 || Math.random() < 0.6)) return closing[rnd(closing.length)];
        if (lvl === 1) return free[rnd(free.length)];
        const safe = free.filter((e) => boxesOf[e].every((bi) => sides(boxes[bi], taken) < 2));
        if (safe.length) return safe[rnd(safe.length)];
        if (lvl === 2) return free[rnd(free.length)];
        let best = Infinity, out = [];
        for (const e of free) { const g = giveaway(e); if (g < best) { best = g; out = [e]; } else if (g === best) out.push(e); }
        return out[rnd(out.length)];
      }
      async function loop() {
        for (;;) {
          showScore();
          if (taken.every(Boolean)) {
            const top = Math.max(...P.map((p) => p.score)), win = P.filter((p) => p.score === top);
            const summary = P.map((p) => `${p.name} ${p.score}`).join(', ');
            ui.status(`All lines drawn. ${summary}.`);
            if (win.length > 1) ui.end('A draw', summary + '.', LU.multi ? 'x' : 'd');
            else if (LU.multi) ui.end(`${win[0].name} wins!`, summary + '.', 'x');
            else ui.end(win[0].cpu ? 'The computer wins' : 'You win!', summary + '.');
            return;
          }
          const p = P[turn];
          let e;
          if (!p.cpu) {
            ui.status(LU.multi ? `${p.name}: draw a line between two dots.` : 'Your turn: tap between two dots to draw a line.');
            e = await new Promise((r) => { pick = r; });
            pick = null;
          } else {
            ui.status('The computer is drawing...');
            await ui.wait(420);
            e = cpu();
          }
          const got = play(e, turn);
          if (got) { ui.status(`${p.name} closed ${got > 1 ? 'two boxes' : 'a box'} and goes again.`); await ui.wait(p.cpu ? 350 : 150); }
          else { turn = (turn + 1) % P.length; await ui.wait(120); }
        }
      }
      loop().catch((er) => { if (er !== CH.DEAD) throw er; });
    }
  });

  /* ---------- 2048 ---------- */
  const T2048 = { 2: ['#fff4dc', '#5a3a12'], 4: ['#ffe3a8', '#5a3a12'], 8: ['#ffb000', '#fff'], 16: ['#ff8c1a', '#fff'], 32: ['#f26522', '#fff'], 64: ['#e8412b', '#fff'], 128: ['#c2185b', '#fff'], 256: ['#9b2a8f', '#fff'], 512: ['#5b3cc4', '#fff'], 1024: ['#1f7a8c', '#fff'], 2048: ['#0b5d5e', '#ffd34d'] };
  register({
    id: '2048', name: '2048', cat: 'puzzle', region: 'A modern sliding puzzle, here in festival colours', aka: 'twenty forty eight tiles merge numbers slide',
    blurb: 'Slide and merge number tiles until you make 2048.',
    how: '<p>Swipe on the board or use the arrow keys (or W A S D) to slide every tile.</p><ul><li>Two tiles with the same number merge into one with double the value.</li><li>After every move a new 2 or 4 appears.</li><li>Make a <b>2048</b> tile to win. The game ends when no move is left.</li></ul><p>You may undo your last move once.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#7a4a12"/><rect x="40" y="10" width="80" height="80" rx="8" fill="#5a3410"/>' + [[2, '#fff4dc'], [4, '#ffe3a8'], [8, '#ffb000'], [16, '#ff8c1a'], [64, '#e8412b'], [128, '#c2185b'], [512, '#5b3cc4'], [2048, '#0b5d5e'], [2, '#fff4dc']].map(([v, c], i) => `<rect x="${44 + (i % 3) * 25}" y="${14 + Math.floor(i / 3) * 25}" width="22" height="22" rx="4" fill="${c}"/><text x="${55 + (i % 3) * 25}" y="${29 + Math.floor(i / 3) * 25}" text-anchor="middle" font-size="${v > 100 ? 7 : 10}" font-weight="700" fill="${v < 8 ? '#5a3a12' : '#fff'}" font-family="sans-serif">${v}</text>`).join('') + '</svg>',
    start(stage, ui) {
      const N = 4;
      let tiles = [], score = 0, won = false, nid = 0, undo = null, busy = false;
      let best = store.get('2048-best', 0);
      const wrap = ui.html('div', '', 't48');
      const grid = ui.html('div', Array.from({ length: 16 }, () => '<i></i>').join(''), 't48grid');
      wrap.appendChild(grid);
      stage.appendChild(wrap);
      const undoBtn = ui.button('Undo', () => { if (!undo || busy) return ui.invalid(); tiles.forEach((t) => t.el.remove()); tiles = undo.tiles.map((t) => mk(t.v, t.x, t.y)); score = undo.score; undo = null; undoBtn.disabled = true; showScore(); }, 'ghost');
      undoBtn.disabled = true;
      ui.controls(undoBtn);
      const showScore = () => ui.turn(`<span class="pl on">Score: ${score}</span><span class="pl">Best: ${best}</span>`);
      function mk(v, x, y, cls = '') {
        const el = document.createElement('b');
        const t = { id: nid++, v, x, y, el };
        paint(t); el.className = cls;
        wrap.appendChild(el);
        return t;
      }
      function paint(t) {
        const c = T2048[t.v] || ['#1d1a17', '#ffd34d'];
        t.el.textContent = t.v;
        t.el.style.cssText = `--x:${t.x};--y:${t.y};background:${c[0]};color:${c[1]};font-size:${t.v > 999 ? 'calc(var(--cell) * .3)' : t.v > 99 ? 'calc(var(--cell) * .36)' : 'calc(var(--cell) * .44)'}`;
      }
      function spawn() {
        const free = [];
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!tiles.some((t) => t.x === x && t.y === y)) free.push([x, y]);
        if (!free.length) return;
        const [x, y] = free[rnd(free.length)];
        tiles.push(mk(Math.random() < 0.9 ? 2 : 4, x, y, 'new'));
      }
      const canMove = () => {
        if (tiles.length < 16) return true;
        return tiles.some((t) => tiles.some((u) => u.v === t.v && Math.abs(u.x - t.x) + Math.abs(u.y - t.y) === 1));
      };
      async function move(dx, dy) {
        if (busy || !ui.alive() || ui.paused()) return;
        const snap = { tiles: tiles.map((t) => ({ v: t.v, x: t.x, y: t.y })), score };
        let moved = false, gained = 0;
        const order = tiles.slice().sort((a, b) => (dx ? (b.x - a.x) * dx : (b.y - a.y) * dy));
        const at = (x, y) => tiles.find((t) => t.x === x && t.y === y && !t.gone);
        const merged = new Set(), dead = [];
        for (const t of order) {
          let x = t.x, y = t.y;
          for (;;) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N) break;
            const o = at(nx, ny);
            if (!o) { x = nx; y = ny; continue; }
            if (o.v === t.v && !merged.has(o.id) && !merged.has(t.id)) { x = nx; y = ny; t.gone = o; }
            break;
          }
          if (x !== t.x || y !== t.y) moved = true;
          t.x = x; t.y = y;
          if (t.gone) { const o = t.gone; o.v *= 2; gained += o.v; merged.add(o.id); dead.push(t); t.gone = true; }
          t.el.style.setProperty('--x', t.x); t.el.style.setProperty('--y', t.y);
        }
        if (!moved) return;
        busy = true;
        undo = snap; undoBtn.disabled = false;
        ui.sfx(gained ? 'merge' : 'swish');
        await ui.wait(110);
        dead.forEach((t) => t.el.remove());
        tiles = tiles.filter((t) => !dead.includes(t));
        tiles.forEach((t) => { if (merged.has(t.id)) { paint(t); t.el.className = 'pop'; } else t.el.className = ''; });
        score += gained;
        if (score > best) { best = score; store.set('2048-best', best); }
        spawn(); showScore();
        busy = false;
        if (!won && tiles.some((t) => t.v >= 2048)) { won = true; ui.status('2048! You did it.'); ui.end('Solved! You made 2048', `Final score ${score}.`); return; }
        if (!canMove()) { ui.status('No more moves.'); ui.end('No moves left', `You scored ${score}. Your best is ${best}.`); return; }
        ui.status(gained ? `+${gained}` : 'Keep merging.');
      }
      const key = (e) => {
        if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
        const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[e.key];
        if (m) { e.preventDefault(); move(...m); }
      };
      document.addEventListener('keydown', key);
      ui.onCleanup(() => document.removeEventListener('keydown', key));
      let sx = null, sy = 0;
      wrap.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
      wrap.addEventListener('pointerup', (e) => {
        if (sx === null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx), 0); else move(0, Math.sign(dy));
      });
      /* arrow buttons for touch and testing */
      const pad = ui.html('div', '', 'arrows');
      [['&#8592;', -1, 0, 'Left'], ['&#8593;', 0, -1, 'Up'], ['&#8595;', 0, 1, 'Down'], ['&#8594;', 1, 0, 'Right']].forEach(([l, dx, dy, n]) => { const b = ui.button(l, () => move(dx, dy), 'ghost'); b.setAttribute('aria-label', 'Slide ' + n); pad.appendChild(b); });
      ui.controls(pad, undoBtn);
      spawn(); spawn(); showScore();
      ui.status('Swipe, or use the arrow keys, to slide the tiles.');
    }
  });

  /* ---------- Sudoku ---------- */
  function sdSolve(g, limit = 2) {
    let count = 0;
    const rows = Array(9).fill(0), cols = Array(9).fill(0), bx = Array(9).fill(0);
    for (let i = 0; i < 81; i++) if (g[i]) { const b = 1 << g[i]; rows[(i / 9) | 0] |= b; cols[i % 9] |= b; bx[(((i / 27) | 0) * 3) + (((i % 9) / 3) | 0)] |= b; }
    const sol = g.slice();
    let found = null;
    const rec = () => {
      let bi = -1, bm = 0, bc = 10;
      for (let i = 0; i < 81; i++) if (!sol[i]) {
        const m = ~(rows[(i / 9) | 0] | cols[i % 9] | bx[(((i / 27) | 0) * 3) + (((i % 9) / 3) | 0)]) & 0x3fe;
        let c = 0; for (let k = m; k; k &= k - 1) c++;
        if (c < bc) { bc = c; bi = i; bm = m; if (c <= 1) break; }
      }
      if (bi < 0) { count++; if (!found) found = sol.slice(); return count >= limit; }
      const r = (bi / 9) | 0, c = bi % 9, b = (((bi / 27) | 0) * 3) + ((c / 3) | 0);
      const ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => bm & (1 << d)));
      for (const d of ds) {
        const v = 1 << d;
        sol[bi] = d; rows[r] |= v; cols[c] |= v; bx[b] |= v;
        if (rec()) return true;
        sol[bi] = 0; rows[r] &= ~v; cols[c] &= ~v; bx[b] &= ~v;
      }
      return false;
    };
    rec();
    return { count, sol: found };
  }
  function sdMake(clues) {
    const full = sdSolve(Array(81).fill(0), 1).sol;
    const g = full.slice();
    let filled = 81;
    for (const i of shuffle([...Array(81).keys()])) {
      if (filled <= clues) break;
      const keep = g[i]; g[i] = 0;
      if (sdSolve(g, 2).count !== 1) g[i] = keep; else filled--;
    }
    return { puzzle: g, solution: full };
  }
  CH.sudokuLogic = { solve: sdSolve, make: sdMake };
  register({
    id: 'sudoku', name: 'Sudoku', cat: 'puzzle', region: 'The number puzzle found in every Indian newspaper', aka: 'number place 9x9 logic',
    blurb: 'Fill the grid so every row, column and box has 1 to 9.',
    how: '<p>Fill every empty cell with a number from 1 to 9.</p><ul><li>Each row, each column and each 3 by 3 box must contain every number once.</li><li>Tap a cell, then a number. On a keyboard, type 1 to 9, use arrow keys to move and Backspace to clear.</li><li><b>Notes</b> mode lets you pencil in small candidates (key N).</li><li>Wrong numbers turn red and count as mistakes. You have 3 hints.</li></ul><p>Every puzzle has exactly one solution.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#22406e"/><rect x="35" y="5" width="90" height="90" fill="#fdfaf2"/>' + [1, 2].map((k) => `<path d="M${35 + k * 30} 5V95M35 ${5 + k * 30}H125" stroke="#22406e" stroke-width="2.4"/>`).join('') + '<g font-family="sans-serif" font-size="13" font-weight="700" fill="#22406e" text-anchor="middle"><text x="45" y="20">5</text><text x="75" y="30">3</text><text x="105" y="20">7</text><text x="55" y="60">6</text><text x="95" y="50">9</text><text x="115" y="80">1</text><text x="65" y="90">8</text></g><g font-family="sans-serif" font-size="13" font-weight="700" fill="#e8412b" text-anchor="middle"><text x="85" y="70">4</text><text x="45" y="80">2</text></g></svg>',
    start(stage, ui) {
      const lvl = +store.get('sudoku-lvl', 2);
      const dif = ui.select('Level', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('sudoku-lvl', +v); CH.restart(false); });
      const { puzzle, solution } = sdMake([0, 40, 32, 25][lvl]);
      const val = puzzle.slice(), notes = Array.from({ length: 81 }, () => new Set());
      let sel = puzzle.findIndex((v) => !v), noteMode = false, mistakes = 0, hints = 3, t0 = Date.now(), pausedFor = 0, done = false;
      const board = ui.html('div', '', 'sd');
      stage.appendChild(board);
      const cells = [];
      for (let i = 0; i < 81; i++) {
        const c = document.createElement('button');
        c.type = 'button'; c.className = 'sdc';
        c.setAttribute('aria-label', `Row ${((i / 9) | 0) + 1} column ${(i % 9) + 1}`);
        c.addEventListener('click', () => { sel = i; ui.sfx('tick'); draw(); });
        board.appendChild(c); cells.push(c);
      }
      const padEl = ui.html('div', '', 'sdpad');
      for (let d = 1; d <= 9; d++) { const b = ui.button(String(d), () => enter(d), 'ghost'); b.dataset.d = d; padEl.appendChild(b); }
      const erase = ui.button('Erase', () => enter(0), 'ghost');
      const noteBtn = ui.button('Notes: off', () => { noteMode = !noteMode; noteBtn.textContent = 'Notes: ' + (noteMode ? 'on' : 'off'); noteBtn.setAttribute('aria-pressed', noteMode); }, 'ghost');
      const hintBtn = ui.button('Hint (3)', () => {
        if (!hints || done) return ui.invalid('No hints left.');
        let i = sel >= 0 && val[sel] !== solution[sel] ? sel : val.findIndex((v, k) => v !== solution[k]);
        if (i < 0) return;
        hints--; hintBtn.textContent = `Hint (${hints})`;
        val[i] = solution[i]; notes[i].clear(); sel = i; cells[i].classList.add('hinted');
        ui.sfx('ladder'); draw(); check();
      }, 'ghost');
      ui.controls(padEl, erase, noteBtn, hintBtn, dif);
      const peers = (i) => { const r = (i / 9) | 0, c = i % 9, br = r - (r % 3), bc = c - (c % 3); return (j) => { const r2 = (j / 9) | 0, c2 = j % 9; return r2 === r || c2 === c || (r2 >= br && r2 < br + 3 && c2 >= bc && c2 < bc + 3); }; };
      function draw() {
        const isPeer = sel >= 0 ? peers(sel) : () => false;
        const same = sel >= 0 ? val[sel] : 0;
        cells.forEach((c, i) => {
          const v = val[i];
          c.classList.toggle('given', !!puzzle[i]);
          c.classList.toggle('sel', i === sel);
          c.classList.toggle('peer', i !== sel && isPeer(i));
          c.classList.toggle('same', !!same && v === same && i !== sel);
          c.classList.toggle('bad', !!v && v !== solution[i]);
          c.innerHTML = v ? String(v) : notes[i].size ? `<span class="nt">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<i>${notes[i].has(d) ? d : ''}</i>`).join('')}</span>` : '';
        });
        const cnt = (d) => val.filter((v, i) => v === d && v === solution[i]).length;
        padEl.querySelectorAll('button').forEach((b) => { b.disabled = cnt(+b.dataset.d) >= 9; });
      }
      const showTop = () => {
        const s = Math.floor((Date.now() - t0 - pausedFor) / 1000);
        ui.turn(`<span class="pl on">Time ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span><span class="pl">Mistakes ${mistakes}</span><span class="pl">${['', 'Easy', 'Medium', 'Hard'][lvl]}</span>`);
      };
      function enter(d) {
        if (done || sel < 0 || puzzle[sel]) return ui.invalid(puzzle[sel] ? 'That number is part of the puzzle.' : '');
        if (d && noteMode) { if (notes[sel].has(d)) notes[sel].delete(d); else notes[sel].add(d); ui.sfx('tick'); draw(); return; }
        val[sel] = d; notes[sel].clear();
        if (d && d !== solution[sel]) { mistakes++; ui.invalid(`${d} does not belong there.`); }
        else if (d) {
          ui.sfx('step');
          const p = peers(sel);
          notes.forEach((s, j) => { if (p(j)) s.delete(d); });
        }
        draw(); showTop(); check();
      }
      function check() {
        if (val.every((v, i) => v === solution[i]) && !done) {
          done = true;
          const s = Math.floor((Date.now() - t0 - pausedFor) / 1000);
          ui.status('Every row, column and box is complete!');
          ui.end('Solved!', `Finished in ${Math.floor(s / 60)} min ${s % 60} s with ${mistakes} mistake${mistakes === 1 ? '' : 's'}.`);
        } else if (!done) ui.status(noteMode ? 'Notes mode: tap numbers to pencil them in.' : 'Pick a cell, then a number.');
      }
      const key = (e) => {
        if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || ui.paused()) return;
        if (/^[1-9]$/.test(e.key)) { enter(+e.key); e.preventDefault(); }
        else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { enter(0); e.preventDefault(); }
        else if (e.key === 'n' || e.key === 'N') noteBtn.click();
        else {
          const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
          if (m !== undefined) { e.preventDefault(); sel = ((sel < 0 ? 0 : sel) + m + 81) % 81; draw(); }
        }
      };
      document.addEventListener('keydown', key);
      let lastTick = Date.now();
      const timer = setInterval(() => { const now = Date.now(); if (ui.paused()) pausedFor += now - lastTick; lastTick = now; if (!done && ui.alive()) showTop(); }, 1000);
      ui.onCleanup(() => { document.removeEventListener('keydown', key); clearInterval(timer); });
      draw(); showTop(); check();
    }
  });
})();
