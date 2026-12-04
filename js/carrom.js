/* Carrom: flick the striker, pocket your coins before the computer does */
(() => {
  const { register, store } = CH;
  const SIZE = 1000, PR = 44, CR = 19, SR = 25, SUB = 8, FR = 0.9975, EDGE = 22;
  const POCKETS = [[48, 48], [952, 48], [48, 952], [952, 952]];
  const BASE = { 1: 815, 2: 185 }, XMIN = 235, XMAX = 765, VMAX = 9.5;

  /* One physics frame on a list of discs. events collects pocketed kinds; hits collects contact speeds */
  function physics(list, events, hits) {
    for (let s = 0; s < SUB; s++) {
      for (const c of list) {
        if (!c.on) continue;
        c.x += c.vx; c.y += c.vy;
        const sp = Math.hypot(c.vx, c.vy), f = sp < 0.25 ? FR - 0.006 : FR;
        c.vx *= f; c.vy *= f;
        if (sp < 0.02) { c.vx = 0; c.vy = 0; }
        const lo = EDGE + c.r, hi = SIZE - EDGE - c.r;
        if (c.x < lo) { c.x = lo; c.vx = -c.vx * 0.72; hits && hits.push(Math.abs(c.vx)); }
        if (c.x > hi) { c.x = hi; c.vx = -c.vx * 0.72; hits && hits.push(Math.abs(c.vx)); }
        if (c.y < lo) { c.y = lo; c.vy = -c.vy * 0.72; hits && hits.push(Math.abs(c.vy)); }
        if (c.y > hi) { c.y = hi; c.vy = -c.vy * 0.72; hits && hits.push(Math.abs(c.vy)); }
        for (const [px, py] of POCKETS) {
          const d = Math.hypot(c.x - px, c.y - py);
          if (d < PR - 6 || (d < PR + 2 && sp < 2.2)) { c.on = false; c.vx = c.vy = 0; c.px = px; c.py = py; events.push(c.k); break; }
        }
      }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (!a.on || !b.on) continue;
        const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy);
        if (d >= min || d === 0) continue;
        const nx = dx / d, ny = dy / d, ov = (min - d) / 2;
        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv > 0) continue;
        const jimp = (-(1 + 0.9) * rv) / (1 / a.m + 1 / b.m);
        a.vx -= (jimp * nx) / a.m; a.vy -= (jimp * ny) / a.m; b.vx += (jimp * nx) / b.m; b.vy += (jimp * ny) / b.m;
        hits && hits.push(-rv);
      }
    }
  }
  const moving = (list) => list.some((c) => c.on && (c.vx || c.vy));
  /* run a whole shot without drawing (the computer uses this to test shots) */
  function simulate(discs, sx, sy, vx, vy) {
    const list = discs.map((c) => ({ ...c }));
    const st = list.find((c) => c.k === 's');
    st.x = sx; st.y = sy; st.vx = vx; st.vy = vy; st.on = true;
    const ev = [];
    for (let f = 0; f < 700 && moving(list); f++) physics(list, ev);
    return { ev, list };
  }
  CH.carromLogic = { physics, simulate, POCKETS };

  register({
    id: 'carrom', name: 'Carrom', cat: 'skill', region: 'All India; the living-room game of the subcontinent', aka: 'carom striker queen coins',
    blurb: 'Flick the striker, sink your white coins, cover the queen.',
    how: '<p>You play the <b>white</b> coins, the computer plays black.</p><ul><li><b>Place:</b> drag the striker along your baseline, or use the slider.</li><li><b>Shoot:</b> press anywhere on the board and pull back, like a catapult. The dotted guide shows where the striker goes and where the first coin it hits will travel. Let go to shoot.</li><li>Pocket one of your coins and you shoot again.</li><li>The red <b>queen</b> can only be pocketed after one of your own coins. Then <b>cover</b> it by pocketing one of your coins on the same or next shot, or it goes back to the centre.</li><li><b>Fouls:</b> pocketing the striker, or your last coin before the queen is covered. A foul returns one of your coins to the centre and ends your turn.</li></ul><p>Clear all nine of your coins to win the board. You score 1 point for each coin the computer still has on the board, plus 3 if you covered the queen.</p>',
    note: 'Rules follow the common Indian club rules for a single board',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#0b5d5e"/><rect x="32" y="4" width="96" height="92" rx="4" fill="#5a2a0c"/><rect x="38" y="10" width="84" height="80" fill="#f2d39b"/><circle cx="44" cy="16" r="6" fill="#111"/><circle cx="116" cy="16" r="6" fill="#111"/><circle cx="44" cy="84" r="6" fill="#111"/><circle cx="116" cy="84" r="6" fill="#111"/><circle cx="80" cy="50" r="14" fill="none" stroke="#a02b1a" stroke-width="1.5"/><circle cx="80" cy="50" r="4" fill="#d22"/><circle cx="72" cy="46" r="4" fill="#fffaf0" stroke="#555"/><circle cx="88" cy="46" r="4" fill="#2b2622"/><circle cx="76" cy="58" r="4" fill="#2b2622"/><circle cx="85" cy="57" r="4" fill="#fffaf0" stroke="#555"/><circle cx="96" cy="76" r="6" fill="#bfe6e2" stroke="#0b5d5e" stroke-width="2"/><path d="M96 76L84 56" stroke="#e8412b" stroke-dasharray="3 2"/></svg>',
    start(stage, ui) {
      const lvl = +store.get('carrom-lvl', 2);
      const cv = document.createElement('canvas');
      cv.style.cssText = 'width:min(100%,880px,max(320px,calc(100svh - 230px)));aspect-ratio:1;touch-action:none;border-radius:14px;display:block;cursor:crosshair;box-shadow:0 10px 30px #0005';
      cv.setAttribute('aria-label', 'Carrom board');
      stage.appendChild(cv);
      const ctx = cv.getContext('2d');
      let scale = 1, boardImg = null;
      const fit = () => { const w = cv.clientWidth || 600; const d = Math.min(2, window.devicePixelRatio || 1); cv.width = w * d; cv.height = w * d; scale = (w * d) / SIZE; boardImg = null; };
      fit();
      const ro = new ResizeObserver(() => { fit(); draw(); });
      ro.observe(cv);
      const coins = [];
      const add = (x, y, k) => coins.push({ x, y, vx: 0, vy: 0, r: CR, m: 1, k, on: true });
      add(500, 500, 'q');
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; add(500 + Math.cos(a) * 39, 500 + Math.sin(a) * 39, i % 2 ? 'b' : 'w'); }
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + Math.PI / 6; const d = i % 2 ? 76 : 78; add(500 + Math.cos(a) * d, 500 + Math.sin(a) * d, i % 2 ? 'w' : 'b'); }
      const striker = { x: 500, y: BASE[1], vx: 0, vy: 0, r: SR, m: 2.2, k: 's', on: true };
      const all = () => coins.concat(striker);
      const pocketed = { w: 0, b: 0 };
      let turn = 1, phase = 'place', aim = null, drag = false, queenBy = 0, coveredBy = 0, busy = false, shots = 0, falling = [];
      const mine = (p) => (p === 1 ? 'w' : 'b');
      const onBoard = (k) => coins.filter((c) => c.k === k && c.on).length;

      const slider = document.createElement('input');
      slider.type = 'range'; slider.min = 0; slider.max = 1000; slider.value = 500; slider.id = 'carrom-pos';
      slider.setAttribute('aria-label', 'Striker position');
      slider.style.cssText = 'width:min(300px,62vw);accent-color:#e8412b;height:32px';
      const sl = ui.html('label', '<span>Striker</span>'); sl.appendChild(slider);
      const VS = ui.versus();
      const NM = VS.human ? { 1: CH.esc(ui.name(0, 'White')), 2: CH.esc(ui.name(1, 'Black')) } : { 1: 'You', 2: 'Computer' };
      const human = (t) => t === 1 || VS.human;
      const difSel = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('carrom-lvl', +v); CH.restart(false); });
      difSel.hidden = VS.human;
      ui.controls(sl, ...VS.el, difSel);
      const setX = (x) => { striker.x = Math.max(XMIN, Math.min(XMAX, x)); slider.value = ((striker.x - XMIN) / (XMAX - XMIN)) * 1000; draw(); };
      slider.addEventListener('input', () => { if (human(turn) && phase === 'place') setX(XMIN + (XMAX - XMIN) * (slider.value / 1000)); });
      const showTurn = () => ui.turn(`<span class="pl${turn === 1 ? ' on' : ''}"><span class="dot" style="background:#fffaf0"></span>${NM[1]}: ${pocketed.w}/9${coveredBy === 1 ? ' + queen' : ''}</span><span class="pl${turn === 2 ? ' on' : ''}"><span class="dot" style="background:#2b2622"></span>${NM[2]}: ${pocketed.b}/9${coveredBy === 2 ? ' + queen' : ''}</span>`);

      /* the board is painted once to an offscreen canvas */
      function paintBoard() {
        const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
        const g = c.getContext('2d'); g.scale(scale, scale);
        const fr = g.createLinearGradient(0, 0, SIZE, SIZE); fr.addColorStop(0, '#6e3510'); fr.addColorStop(0.5, '#4a2008'); fr.addColorStop(1, '#6e3510');
        g.fillStyle = fr; g.fillRect(0, 0, SIZE, SIZE);
        g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
        for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(0, i * 26 + 5); g.bezierCurveTo(300, i * 26 + 12, 700, i * 26 - 6, SIZE, i * 26 + 4); g.stroke(); }
        const pf = g.createRadialGradient(500, 430, 80, 500, 500, 720); pf.addColorStop(0, '#fbe3b4'); pf.addColorStop(1, '#e2b673');
        g.fillStyle = pf; g.fillRect(EDGE, EDGE, SIZE - EDGE * 2, SIZE - EDGE * 2);
        g.strokeStyle = 'rgba(150,95,35,.13)'; g.lineWidth = 1.5;
        for (let i = 0; i < 70; i++) { const y = EDGE + i * 14; g.beginPath(); g.moveTo(EDGE, y); g.bezierCurveTo(350, y + Math.sin(i) * 8, 650, y - Math.cos(i) * 8, SIZE - EDGE, y + 3); g.stroke(); }
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6; g.strokeRect(EDGE + 3, EDGE + 3, SIZE - EDGE * 2 - 6, SIZE - EDGE * 2 - 6);
        g.strokeStyle = '#7a2a12'; g.lineWidth = 3;
        [BASE[1], BASE[2]].forEach((y) => { g.strokeRect(XMIN - 25, y - 22, XMAX - XMIN + 50, 44); g.strokeRect(y - 22, XMIN - 25, 44, XMAX - XMIN + 50); });
        g.fillStyle = '#c0392b';
        [BASE[1], BASE[2]].forEach((y) => [XMIN - 3, XMAX + 3].forEach((x) => { [[x, y], [y, x]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 18, 0, 7); g.fill(); g.stroke(); }); }));
        g.beginPath(); g.arc(500, 500, 120, 0, 7); g.stroke();
        g.beginPath(); g.arc(500, 500, 24, 0, 7); g.stroke();
        for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; g.beginPath(); g.ellipse(500 + Math.cos(a) * 70, 500 + Math.sin(a) * 70, 30, 9, a, 0, 7); g.stroke(); }
        [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => {
          g.beginPath(); g.moveTo(500 + sx * 150, 500 + sy * 150); g.lineTo(500 + sx * 335, 500 + sy * 335); g.stroke();
          g.beginPath(); g.arc(500 + sx * 335, 500 + sy * 335, 14, 0, 7); g.stroke();
        });
        POCKETS.forEach(([x, y]) => {
          const pg = g.createRadialGradient(x, y, 4, x, y, PR); pg.addColorStop(0, '#000'); pg.addColorStop(0.8, '#141414'); pg.addColorStop(1, '#3a3a3a');
          g.fillStyle = pg; g.beginPath(); g.arc(x, y, PR, 0, 7); g.fill();
          g.strokeStyle = '#2a1205'; g.lineWidth = 4; g.stroke();
        });
        return c;
      }
      const COL = { w: ['#fffdf5', '#d9ceb2', '#8b8270'], b: ['#4a423b', '#1c1815', '#000'], q: ['#ff5a45', '#b3170c', '#5e0a04'] };
      function disc(c, alpha = 1) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.arc(c.x + 3, c.y + 5, c.r, 0, 7); ctx.fill();
        if (c.k === 's') {
          const g = ctx.createRadialGradient(c.x - 8, c.y - 8, 2, c.x, c.y, c.r);
          g.addColorStop(0, '#ffffff'); g.addColorStop(1, turn === 1 ? '#9fd6d0' : '#5c9c96');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill();
          ctx.strokeStyle = '#0b5d5e'; ctx.lineWidth = 3; ctx.stroke();
          ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.55, 0, 7); ctx.strokeStyle = '#e8412b'; ctx.lineWidth = 2; ctx.stroke();
        } else {
          const [hi, mid, edge] = COL[c.k];
          const g = ctx.createRadialGradient(c.x - 6, c.y - 7, 1, c.x, c.y, c.r);
          g.addColorStop(0, hi); g.addColorStop(1, mid);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill();
          ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
          ctx.strokeStyle = c.k === 'w' ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.16)';
          [0.72, 0.42].forEach((k) => { ctx.beginPath(); ctx.arc(c.x, c.y, c.r * k, 0, 7); ctx.stroke(); });
        }
        ctx.globalAlpha = 1;
      }
      /* first coin the striker would hit going along (ux,uy) */
      function firstHit(ux, uy) {
        let best = null;
        coins.forEach((c) => {
          if (!c.on) return;
          const fx = c.x - striker.x, fy = c.y - striker.y, t = fx * ux + fy * uy;
          if (t <= 0) return;
          const d2 = fx * fx + fy * fy - t * t, R = c.r + striker.r;
          if (d2 > R * R) return;
          const tt = t - Math.sqrt(R * R - d2);
          if (!best || tt < best.t) best = { t: tt, c };
        });
        return best;
      }
      function draw() {
        if (!boardImg) boardImg = paintBoard();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(boardImg, 0, 0);
        ctx.save(); ctx.scale(scale, scale);
        falling = falling.filter((f) => f.a > 0.05);
        falling.forEach((f) => { disc({ ...f, r: f.r * f.a }, f.a); f.a *= 0.8; });
        coins.forEach((c) => c.on && disc(c));
        if (striker.on) disc(striker);
        if (phase === 'place' && human(turn) && !aim && !drag) {
          ctx.strokeStyle = 'rgba(232,65,43,.6)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
          ctx.beginPath(); ctx.arc(striker.x, striker.y, striker.r + 9, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        }
        if (aim) {
          const dx = striker.x - aim.x, dy = striker.y - aim.y, d = Math.hypot(dx, dy);
          if (d > 8) {
            const ux = dx / d, uy = dy / d, pw = Math.min(d, 260) / 260;
            const hit = firstHit(ux, uy);
            const len = hit ? hit.t : 260 + pw * 500;
            ctx.setLineDash([10, 8]); ctx.strokeStyle = '#e8412b'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(striker.x, striker.y); ctx.lineTo(striker.x + ux * len, striker.y + uy * len); ctx.stroke();
            if (hit) {
              const gx = striker.x + ux * hit.t, gy = striker.y + uy * hit.t;
              ctx.setLineDash([]); ctx.strokeStyle = 'rgba(11,93,94,.8)'; ctx.lineWidth = 2.5;
              ctx.beginPath(); ctx.arc(gx, gy, striker.r, 0, 7); ctx.stroke();
              const nx = hit.c.x - gx, ny = hit.c.y - gy, nd = Math.hypot(nx, ny);
              ctx.setLineDash([6, 6]); ctx.strokeStyle = '#0b5d5e'; ctx.lineWidth = 3;
              ctx.beginPath(); ctx.moveTo(hit.c.x, hit.c.y); ctx.lineTo(hit.c.x + (nx / nd) * 220, hit.c.y + (ny / nd) * 220); ctx.stroke();
            }
            ctx.setLineDash([]);
            const bx = striker.x - 70, by = striker.y + 38;
            ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(bx - 3, by - 3, 146, 18);
            const pg = ctx.createLinearGradient(bx, 0, bx + 140, 0); pg.addColorStop(0, '#2e9e4f'); pg.addColorStop(0.6, '#ffb000'); pg.addColorStop(1, '#e8412b');
            ctx.fillStyle = pg; ctx.fillRect(bx, by, 140 * pw, 12);
          }
        }
        ctx.restore();
      }
      const overlaps = () => coins.some((c) => c.on && Math.hypot(c.x - striker.x, c.y - striker.y) < c.r + striker.r);
      function centreSpot(c) {
        let a = 0, d = 0;
        for (;;) {
          c.x = 500 + Math.cos(a) * d; c.y = 500 + Math.sin(a) * d;
          if (!all().some((o) => o !== c && o.on && Math.hypot(o.x - c.x, o.y - c.y) < o.r + c.r + 1)) break;
          a += 0.7; d += 4;
        }
        c.on = true; c.vx = c.vy = 0;
      }
      async function shoot(vx, vy) {
        busy = true; phase = 'roll'; shots++;
        ui.status(VS.human ? `${NM[turn]}'s shot is rolling...` : turn === 1 ? 'Your shot is rolling...' : "The computer's shot is rolling...");
        striker.vx = vx; striker.vy = vy;
        ui.sfx('hit', 1);
        const ev = [];
        let frames = 0;
        await new Promise((res) => {
          const tick = () => {
            if (!ui.alive()) return;
            if (ui.paused()) { setTimeout(tick, 120); return; }
            const hits = [], before = ev.length;
            physics(all(), ev, hits);
            const hard = hits.reduce((a, b) => Math.max(a, b), 0);
            if (hard > 0.6) ui.sfx('hit', Math.min(1, hard / 6));
            for (let k = before; k < ev.length; k++) {
              ui.sfx('pocket');
              const c = all().find((c) => !c.on && c.k === ev[k] && c.px !== undefined && !c.fell);
              if (c) { c.fell = 1; falling.push({ x: c.px, y: c.py, r: c.r, k: c.k, a: 1 }); }
            }
            draw();
            if (moving(all()) && ++frames < 900) setTimeout(tick, 16);
            else { all().forEach((c) => { c.vx = c.vy = 0; delete c.fell; }); res(); }
          };
          setTimeout(tick, 16);
        });
        await resolve(ev);
        busy = false;
      }
      async function resolve(ev) {
        const me = mine(turn), op = mine(3 - turn), who = VS.human ? NM[turn] : turn === 1 ? 'You' : 'The computer';
        const own = ev.filter((k) => k === me).length;
        const theirs = ev.filter((k) => k === op).length;
        const foulStriker = ev.includes('s'), queenIn = ev.includes('q');
        const msgs = [];
        let foul = foulStriker;
        const hadOwn = pocketed[me] > 0;
        pocketed[me] += own; pocketed[op] += theirs;
        if (own) msgs.push(`${who} pocketed ${own} coin${own > 1 ? 's' : ''}.`);
        if (theirs) msgs.push(VS.human ? `${theirs} of ${NM[3 - turn]}'s coins went in for them.` : `${theirs} ${turn === 1 ? "of the computer's coins" : 'of your coins'} went in for ${turn === 1 ? 'it' : 'you'}.`);
        const q = coins.find((c) => c.k === 'q');
        if (queenIn) {
          if (foul) centreSpot(q);
          else if (!hadOwn && !own) { centreSpot(q); msgs.push('The queen comes back: pocket one of your own coins first.'); }
          else if (own) { coveredBy = turn; msgs.push('Queen pocketed and covered!'); ui.sfx('ladder'); }
          else { queenBy = turn; msgs.push('Queen pocketed! Cover it with one of your coins on the next shot.'); }
        } else if (queenBy === turn) {
          if (own && !foul) { coveredBy = turn; msgs.push('Queen covered!'); ui.sfx('ladder'); }
          else { centreSpot(q); msgs.push('Queen not covered, so it goes back to the centre.'); }
          queenBy = 0;
        }
        if (!coveredBy && onBoard(me) === 0) { foul = true; msgs.push('Your last coin cannot go in before the queen is covered.'); }
        if (!coveredBy && onBoard(op) === 0) {
          const c = coins.find((c) => c.k === op && !c.on); centreSpot(c); pocketed[op]--;
          msgs.push('The last coin of a colour cannot go in before the queen, so it returns.');
        }
        if (foul) {
          if (foulStriker) msgs.push('Foul: the striker went in.');
          if (pocketed[me] > 0) { const c = coins.find((c) => c.k === me && !c.on); if (c) { centreSpot(c); pocketed[me]--; msgs.push('One of the coins returns to the centre.'); } }
          if (queenBy === turn) { centreSpot(q); queenBy = 0; }
          ui.sfx('invalid');
        }
        striker.on = true;
        showTurn();
        if (coveredBy && (onBoard('w') === 0 || onBoard('b') === 0)) {
          const youWin = onBoard('w') === 0;
          const w = youWin ? 1 : 2, pts = onBoard(youWin ? 'b' : 'w') + (coveredBy === w ? 3 : 0);
          draw(); phase = 'over';
          ui.status(msgs.join(' '));
          if (VS.human) ui.end(`${NM[w]} wins!`, `${NM[w]} cleared the board for ${pts} point${pts === 1 ? '' : 's'} after ${shots} shots.`, 'x'); else
          ui.end(youWin ? 'You win!' : 'The computer wins', `${youWin ? 'You' : 'The computer'} cleared the board for ${pts} point${pts === 1 ? '' : 's'} after ${shots} shots.`);
          return;
        }
        const again = (own > 0 && !foul) || queenBy === turn;
        if (!again) turn = 3 - turn;
        else msgs.push(VS.human ? `${NM[turn]} shoots again.` : `${turn === 1 ? 'You shoot' : 'The computer shoots'} again.`);
        ui.status(msgs.join(' ') || (VS.human ? `${NM[turn]}'s shot.` : turn === 1 ? 'Your shot.' : "The computer's shot."));
        await ui.wait(1000);
        next();
      }
      function next() {
        striker.on = true; striker.vx = striker.vy = 0;
        striker.y = BASE[turn]; striker.x = 500;
        showTurn();
        if (human(turn)) {
          phase = 'place'; slider.disabled = false;
          let k = 0;
          while (overlaps() && k < 40) { striker.x = 500 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 14; k++; }
          setX(striker.x);
          if (VS.human) { ui.banner(`${NM[turn]}'s shot`, turn === 1 ? '#b8a37a' : '#2b2622'); ui.status(`${NM[turn]} (${turn === 1 ? 'white, bottom' : 'black, top'}): ${queenBy === turn ? 'cover the queen now!' : 'drag the striker along your line, then press on the board and pull back.'}`); }
          else ui.status(queenBy === 1 ? 'Cover the queen: pocket a white coin now!' : 'Your shot: drag the striker along the line, then press on the board and pull back.');
        } else { slider.disabled = true; phase = 'cpu'; draw(); cpu(); }
      }
      function segClear(ax, ay, bx, by, rad, skip) {
        const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
        return !coins.some((c) => {
          if (!c.on || skip.includes(c)) return false;
          const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.y - ay) * dy) / L2));
          return Math.hypot(ax + dx * t - c.x, ay + dy * t - c.y) < rad + c.r - 2;
        });
      }
      function candidates() {
        const canQueen = pocketed.b > 0;
        const targets = coins.filter((c) => c.on && (c.k === 'b' || (c.k === 'q' && canQueen)));
        const out = [];
        for (let xi = 0; xi <= 20; xi++) {
          const sx = XMIN + ((XMAX - XMIN) * xi) / 20, sy = BASE[2];
          if (coins.some((c) => c.on && Math.hypot(c.x - sx, c.y - sy) < c.r + SR + 1)) continue;
          for (const c of targets) for (const [px, py] of POCKETS) {
            const d2 = Math.hypot(px - c.x, py - c.y), ux = (c.x - px) / d2, uy = (c.y - py) / d2;
            const gx = c.x + ux * (CR + SR), gy = c.y + uy * (CR + SR);
            const d1 = Math.hypot(gx - sx, gy - sy);
            const ax = (gx - sx) / d1, ay = (gy - sy) / d1;
            const cos = -(ax * ux + ay * uy);
            if (cos < 0.3) continue;
            if (!segClear(sx, sy, gx, gy, SR, [c]) || !segClear(c.x, c.y, px, py, CR, [c])) continue;
            const v = Math.min(VMAX, (d2 * (1 - FR) * 1.3) / (1.38 * cos) + 0.8 + d1 * (1 - FR) * 1.05);
            out.push({ sc: cos * 3 - d1 / 900 - d2 / 700, sx, a: Math.atan2(ay, ax), v });
          }
        }
        return out.sort((a, b) => b.sc - a.sc);
      }
      function value(res) {
        let s = 0;
        res.ev.forEach((k) => { s += k === 'b' ? 10 : k === 'w' ? -7 : k === 's' ? -14 : k === 'q' ? (pocketed.b > 0 ? 6 : -1) : 0; });
        if (!coveredBy && res.list.filter((c) => c.k === 'b' && c.on).length === 0) s -= 30;
        return s;
      }
      async function cpu() {
        ui.status('The computer is lining up a shot...');
        await ui.wait(500);
        const cands = candidates();
        const err = [0, 0.09, 0.035, 0.012][lvl];
        let pick = null;
        if (cands.length && lvl >= 2) {
          const tries = lvl === 3 ? 14 : 5, discs = all();
          let best = -Infinity;
          for (const c of cands.slice(0, tries)) for (const k of lvl === 3 ? [0.85, 1, 1.2] : [1, 1.15]) {
            const v = Math.min(VMAX, c.v * k);
            const r = simulate(discs, c.sx, BASE[2], Math.cos(c.a) * v, Math.sin(c.a) * v);
            const val = value(r) + c.sc * 0.3;
            if (val > best) { best = val; pick = { sx: c.sx, a: c.a, v }; }
          }
        } else if (cands.length) { const c = cands[Math.min(cands.length - 1, CH.rnd(3))]; pick = { sx: c.sx, a: c.a, v: c.v }; }
        let vx, vy;
        if (pick) {
          striker.x = pick.sx;
          const a = pick.a + err * (Math.random() - 0.5) * 2;
          vx = Math.cos(a) * pick.v; vy = Math.sin(a) * pick.v;
        } else {
          const c = coins.filter((c) => c.on && c.k === 'b').sort((a, b) => a.y - b.y)[0] || coins.find((c) => c.on);
          striker.x = Math.max(XMIN, Math.min(XMAX, c ? c.x + 40 : 500));
          let k = 0; while (overlaps() && k < 30) { striker.x = XMIN + Math.random() * (XMAX - XMIN); k++; }
          const a = Math.atan2((c ? c.y : 500) - BASE[2], (c ? c.x : 500) - striker.x);
          vx = Math.cos(a) * 6; vy = Math.sin(a) * 6;
        }
        draw();
        await ui.wait(450);
        await shoot(vx, vy);
      }
      const toBoard = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE }; };
      cv.addEventListener('pointerdown', (e) => {
        if (!human(turn) || phase !== 'place' || busy) return;
        const p = toBoard(e);
        try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        if (Math.hypot(p.x - striker.x, p.y - striker.y) < striker.r + 22) { drag = true; return; }
        if (overlaps()) { ui.invalid('The striker is touching a coin. Drag it to a clear spot first.'); return; }
        aim = p; draw();
      });
      cv.addEventListener('pointermove', (e) => {
        if (drag) { setX(toBoard(e).x); return; }
        if (aim) { aim = toBoard(e); draw(); }
      });
      const release = () => {
        if (drag) { drag = false; draw(); return; }
        if (!aim) return;
        const dx = striker.x - aim.x, dy = striker.y - aim.y, d = Math.hypot(dx, dy);
        aim = null;
        if (d < 14) { draw(); return; }
        const p = (Math.min(d, 260) / 260) * VMAX;
        slider.disabled = true;
        shoot((dx / d) * p, (dy / d) * p);
      };
      cv.addEventListener('pointerup', release);
      cv.addEventListener('pointercancel', () => { aim = null; drag = false; draw(); });
      ui.onCleanup(() => ro.disconnect());
      next();
    }
  });
})();
