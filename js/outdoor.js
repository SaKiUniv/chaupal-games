/* Street and outdoor games, drawn on canvas: Gilli Danda, Lagori, Marbles, Spinning Top, Kite Fighting, Hopscotch */
(() => {
  const { register, store, rnd, esc } = CH;
  const COLS = ['#e8412b', '#2f6fd6', '#2e9e4f', '#9b3fd1'];
  const pl = (on, color, text) => `<span class="pl${on ? ' on' : ''}"><span class="dot" style="background:${color}"></span>${text}</span>`;
  /* canvas with logical size W x H, scaled for the device; returns helpers and a pause-aware frame loop */
  function arena(stage, ui, W, H, label) {
    const cv = document.createElement('canvas');
    cv.className = 'od-canvas';
    cv.style.aspectRatio = `${W}/${H}`;
    cv.style.setProperty('--ar', W / H);
    cv.setAttribute('aria-label', label);
    stage.appendChild(cv);
    const ctx = cv.getContext('2d');
    const A = { cv, ctx, sc: 1, W, H, bg: null };
    const fit = () => { const w = cv.clientWidth || 800; const d = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(w * d * H / W); A.sc = cv.width / W; A.bg = null; };
    const ro = new ResizeObserver(fit); ro.observe(cv); fit();
    ui.onCleanup(() => ro.disconnect());
    A.toG = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    A.begin = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); ctx.scale(A.sc, A.sc); };
    A.end = () => ctx.restore();
    A.cached = (paint) => { if (!A.bg) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.scale(A.sc, A.sc); paint(g); A.bg = c; } ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(A.bg, 0, 0); };
    A.run = (step, draw) => {
      const tick = () => { if (!ui.alive()) return; if (!ui.paused()) step(); draw(); setTimeout(tick, 16); };
      tick();
    };
    A.big = (text, col, a = 1) => { ctx.globalAlpha = a; ctx.font = '400 60px "Yatra One",serif'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(text, W / 2, H * 0.42); ctx.fillStyle = col || '#ffd23f'; ctx.fillText(text, W / 2, H * 0.42); ctx.globalAlpha = 1; };
    return A;
  }
  /* a common turn setup: players list from the lineup selector */
  function roster(ui, LU) {
    return Array.from({ length: LU.total }, (_, i) => ({ name: LU.multi ? esc(ui.name(i, ['Red', 'Blue', 'Green', 'Purple'][i])) : i ? 'Computer' : 'You', cpu: i >= LU.humans, color: COLS[i], score: 0 }));
  }
  const LINEUP = [['1-2', 'You vs computer'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players']];
  const levelSel = (ui, id, LU) => { const v = +store.get(id + '-lvl', 2); const s = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], v, (x) => { store.set(id + '-lvl', +x); CH.restart(false); }); s.hidden = LU.humans === LU.total; return [v, s]; };
  function finishScores(ui, P, LU, unit) {
    const top = Math.max(...P.map((p) => p.score)), win = P.filter((p) => p.score === top);
    const summary = P.map((p) => `${p.name} ${Math.round(p.score)}${unit || ''}`).join(', ');
    if (win.length > 1) ui.end('A tie!', summary + '.', LU.multi ? 'x' : 'd');
    else if (LU.multi) ui.end(`${win[0].name} wins!`, summary + '.', 'x');
    else ui.end(win[0].cpu ? 'The computer wins' : 'You win!', summary + '.');
  }
  function person(ctx, x, y, col, s = 1, pose = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(-8 - pose * 4, 14); ctx.moveTo(0, -18); ctx.lineTo(8, 14); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-11, -52, 22, 38, 8); ctx.fill();
    ctx.fillStyle = '#c68642'; ctx.beginPath(); ctx.arc(0, -64, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.arc(0, -68, 11, Math.PI, 0); ctx.fill();
    ctx.restore();
  }

  /* ---------- Gilli Danda ---------- */
  register({
    id: 'gilli-danda', name: 'Gilli Danda', cat: 'street', region: 'Village lanes and fields across India and South Asia', aka: 'gulli danda tipcat kitti pullu viti dandu',
    blurb: 'Pop the gilli into the air, then whack it as far as you can.',
    how: '<p>The small wooden <b>gilli</b> rests on the ground. You have three strikes.</p><ul><li><b>Tap once</b> to flick the gilli up with the danda.</li><li><b>Tap again</b> to strike it while it is in the air. Hit it near the glowing sweet spot for the longest flight.</li><li>The fielder runs to catch it. A catch ends your turn.</li></ul><p>Furthest total distance after three strikes each wins.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#8fd0f0"/><circle cx="130" cy="22" r="12" fill="#ffd23f"/><rect y="72" width="160" height="28" fill="#7cb342"/><rect y="72" width="160" height="6" fill="#9ccc65"/><g stroke="#3a2412" stroke-width="3" stroke-linecap="round"><path d="M30 72 L36 56 L42 72M36 56 V40"/></g><circle cx="36" cy="34" r="6" fill="#c68642"/><rect x="44" y="30" width="5" height="34" rx="2" fill="#a0612a" transform="rotate(50 46 47)"/><g transform="translate(100 38) rotate(-30)"><rect x="-10" y="-3" width="20" height="6" rx="3" fill="#c98a4b" stroke="#6b3d10"/></g><path d="M60 60 Q80 30 96 40" stroke="#fff" stroke-dasharray="3 3" fill="none"/></svg>',
    start(stage, ui) {
      const LU = ui.players(LINEUP, '1-2');
      const [lvl, dif] = levelSel(ui, 'gilli-danda', LU);
      const P = roster(ui, LU);
      P.forEach((p) => { p.strikes = 0; p.out = false; p.marks = []; });
      const A = arena(stage, ui, 1000, 560, 'Gilli Danda field');
      const { ctx } = A;
      const hitBtn = ui.button('Tap (Space)', () => tap(), 'big');
      ui.controls(hitBtn, ...LU.el, dif);
      const GY = 470, BX = 150;
      let cur = 0, phase = 'ready', g = { x: BX + 30, y: GY - 4, vx: 0, vy: 0, a: 0, va: 0 }, cam = 0, swing = 0, fielder = { x: 700, tx: 700 }, msg = '', msgT = 0, resolveStrike = null, cpuAt = 0;
      const sweet = GY - 95;
      function tap() {
        const p = P[cur];
        if (p.cpu && !tap.auto) return;
        if (phase === 'ready') { phase = 'pop'; g.vy = -10.5; g.va = 0.35; swing = 1; ui.sfx('thud', 0.6); ui.status('Now strike it!'); }
        else if (phase === 'pop') {
          swing = 1;
          const off = Math.abs(g.y - sweet), q = Math.max(0, 1 - off / 85);
          if (off > 90 || g.x - BX > 60) { ui.sfx('whoosh'); return; }
          const sp = 7 + q * 17, ang = (22 + q * 18) * Math.PI / 180;
          g.vx = Math.cos(ang) * sp; g.vy = -Math.sin(ang) * sp; g.va = 0.5 + q * 0.6;
          phase = 'fly'; ui.sfx('bat');
          fielder.tx = Math.min(BX + 1100, BX + (sp * sp * Math.sin(2 * ang)) / 0.33 * 0.92 + (Math.random() - 0.5) * 160);
          ui.status(q > 0.85 ? 'A cracking hit!' : q > 0.5 ? 'Good hit.' : 'A weak hit.');
        }
      }
      tap.auto = false;
      const onKey = (e) => { if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); tap(); } };
      document.addEventListener('keydown', onKey);
      A.cv.addEventListener('pointerdown', () => tap());
      ui.onCleanup(() => document.removeEventListener('keydown', onKey));
      function step() {
        if (swing > 0) swing = Math.max(0, swing - 0.08);
        if (msgT > 0) msgT--;
        const p = P[cur];
        if (p.cpu && (phase === 'ready' || phase === 'pop')) {
          cpuAt++;
          if (phase === 'ready' && cpuAt > 45) { tap.auto = true; tap(); tap.auto = false; cpuAt = 0; }
          const err = [0, 40, 26, 14][lvl];
          if (phase === 'pop' && g.vy > -2 && Math.abs(g.y - (sweet + (Math.random() - 0.5) * err * 2)) < 8) { tap.auto = true; tap(); tap.auto = false; }
        }
        if (phase === 'pop') {
          g.vy += 0.45; g.y += g.vy; g.x += 0.25; g.a += g.va;
          if (g.y >= GY - 4 && g.vy > 0) { g.y = GY - 4; phase = 'done'; strikeOver(0, 'The gilli dropped. Strike missed.'); }
        } else if (phase === 'fly') {
          g.vy += 0.33; g.vx *= 0.997; g.x += g.vx; g.y += g.vy; g.a += g.va;
          fielder.x += Math.sign(fielder.tx - fielder.x) * Math.min(Math.abs(fielder.tx - fielder.x), 3.4);
          cam += (Math.max(0, g.x - 400) - cam) * 0.12;
          if (g.vy > 0 && g.y > GY - 80 && g.y < GY - 20 && Math.abs(g.x - fielder.x) < 26) {
            phase = 'done';
            if (Math.random() < [0, 0.55, 0.7, 0.8][LU.multi ? 2 : lvl]) { msg = 'CAUGHT!'; msgT = 70; ui.sfx('capture'); return strikeOver(-1, 'Caught by the fielder! Your turn is over.'); }
            msg = 'Dropped!'; msgT = 50; ui.sfx('thud'); phase = 'fly';
            fielder.tx = fielder.x - 40;
          }
          if (g.y >= GY - 4) {
            g.y = GY - 4; phase = 'done';
            const m = Math.round((g.x - BX) / 10);
            msg = `${m} m`; msgT = 70; ui.sfx(m > 60 ? 'cheer' : 'thud');
            p.marks.push(g.x);
            strikeOver(m, `The gilli flew ${m} metres!`);
          }
        }
      }
      function strikeOver(m, text) {
        const p = P[cur];
        if (m < 0) { p.out = true; } else p.score += m;
        p.strikes++;
        ui.status(`${p.name}: ${text}`);
        showScore();
        const r = resolveStrike; resolveStrike = null;
        setTimeout(() => r && r(), 0);
      }
      function paintBG(c) {
        const sky = c.createLinearGradient(0, 0, 0, GY); sky.addColorStop(0, '#6ec3f0'); sky.addColorStop(1, '#d8f1ff');
        c.fillStyle = sky; c.fillRect(0, 0, 1000, 560);
        c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(840, 90, 42, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.85)'; [[160, 90], [480, 60], [700, 130]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 60, 18, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 30, y - 12, 34, 20, 0, 0, 7); c.fill(); });
      }
      function draw() {
        A.cached(paintBG);
        A.begin();
        /* parallax hills and trees */
        ctx.fillStyle = '#8fbf6a';
        ctx.beginPath(); ctx.moveTo(0, GY);
        for (let x = 0; x <= 1000; x += 50) ctx.lineTo(x, GY - 70 - Math.sin((x + cam * 0.3) / 140) * 30);
        ctx.lineTo(1000, GY); ctx.fill();
        for (let k = -1; k < 8; k++) {
          const tx = k * 260 - ((cam * 0.6) % 260) + 60;
          ctx.fillStyle = '#6b3d10'; ctx.fillRect(tx - 6, GY - 110, 12, 110);
          ctx.fillStyle = '#3f8a3a'; [[0, -130, 46], [-30, -105, 34], [30, -105, 34]].forEach(([ox, oy, r]) => { ctx.beginPath(); ctx.arc(tx + ox, GY + oy, r, 0, 7); ctx.fill(); }); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(tx - 12, GY - 146, 20, 0, 7); ctx.fill();
        }
        ctx.translate(-cam, 0);
        ctx.fillStyle = '#8a6a3a'; ctx.fillRect(cam - 10, GY, 1020, 100);
        ctx.fillStyle = '#7cb342'; ctx.fillRect(cam - 10, GY, 1020, 10);
        for (let m = 0; m <= 150; m += 10) { const x = BX + m * 10; if (x < cam - 40 || x > cam + 1040) continue; ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, GY + 10, 2, 14); ctx.font = '700 16px Hind,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(m + ' m', x, GY + 42); }
        P.forEach((q) => q.marks.forEach((x) => { ctx.fillStyle = q.color; ctx.fillRect(x - 2, GY - 34, 4, 34); ctx.beginPath(); ctx.moveTo(x + 2, GY - 34); ctx.lineTo(x + 22, GY - 27); ctx.lineTo(x + 2, GY - 20); ctx.fill(); }));
        ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.ellipse(BX + 30, GY + 2, 18, 5, 0, 0, 7); ctx.fill();
        person(ctx, BX - 10, GY - 14, P[cur].color, 1.4, swing);
        /* danda */
        ctx.save(); ctx.translate(BX + 4, GY - 70); ctx.rotate(0.9 - swing * 1.8); ctx.fillStyle = '#a0612a'; ctx.beginPath(); ctx.roundRect(-4, 0, 8, 86, 4); ctx.fill(); ctx.restore();
        if (phase === 'pop' || phase === 'ready') { ctx.strokeStyle = 'rgba(255,210,63,.8)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(BX + 34, sweet, 24, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        person(ctx, fielder.x, GY - 14, '#555', 1.3);
        /* gilli */
        ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.a);
        ctx.fillStyle = '#c98a4b'; ctx.strokeStyle = '#6b3d10'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-10, -5); ctx.lineTo(10, -5); ctx.lineTo(16, 0); ctx.lineTo(10, 5); ctx.lineTo(-10, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(A.sc, A.sc);
        if (msgT > 0) A.big(msg, msg === 'CAUGHT!' ? '#ff6b57' : '#ffd23f', Math.min(1, msgT / 20));
        A.end();
      }
      const showScore = () => ui.turn(P.map((p, i) => pl(i === cur, p.color, `${p.name}: ${p.score} m${p.out ? ' (out)' : ''} &middot; ${3 - p.strikes} left`)).join(''));
      async function loop() {
        A.run(step, draw);
        for (cur = 0; cur < P.length; cur++) {
          const p = P[cur];
          ui.banner(`${p.name} ${p.cpu ? 'bats' : 'to bat'}`, p.color);
          hitBtn.disabled = p.cpu;
          while (p.strikes < 3 && !p.out) {
            g = { x: BX + 30, y: GY - 4, vx: 0, vy: 0, a: 0, va: 0 }; cam = 0; fielder = { x: BX + 450 + rnd(300), tx: 0 }; fielder.tx = fielder.x; phase = 'ready'; cpuAt = 0;
            showScore();
            ui.status(p.cpu ? `${p.name} is lining up...` : `${LU.multi ? p.name + ': t' : 'T'}ap to flick the gilli up (strike ${p.strikes + 1} of 3).`);
            await new Promise((r) => { resolveStrike = r; });
            await ui.wait(1500);
          }
        }
        cur = P.length - 1; phase = 'over';
        finishScores(ui, P, LU, ' m');
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Lagori ---------- */
  register({
    id: 'lagori', name: 'Lagori', cat: 'street', region: 'Karnataka and all over India as Pithoo or Seven Stones', aka: 'pithoo pittu seven stones satoliya lagori',
    blurb: 'Knock down the seven stones, then rebuild them before the seekers hit you.',
    how: '<p>Seven flat stones are stacked in the middle.</p><ul><li><b>Throw:</b> drag back from the ball and let go to knock the stack down. You get three throws.</li><li><b>Rebuild:</b> run to each scattered stone and carry it back to the base. Move with the mouse or finger (or arrow keys).</li><li>The seekers throw the ball at you. One hit and you are out!</li></ul><p>Score 10 per stone rebuilt, plus a big bonus for a full stack. Highest score wins.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#c8a46a"/>' + [26, 23, 20, 17, 14, 11, 8].map((r, i) => `<ellipse cx="80" cy="${66 - i * 6}" rx="${r}" ry="5" fill="${['#7a6a5a', '#8a7a6a', '#6a5a4a', '#9a8a7a', '#5a4a3a', '#8a7a6a', '#6a5a4a'][i]}" stroke="#3a2a1a"/>`).join('') + '<circle cx="128" cy="36" r="8" fill="#e9f542" stroke="#9aa020" stroke-width="2"/><path d="M124 40 Q104 46 94 52" stroke="#fff" stroke-dasharray="3 3" fill="none"/></svg>',
    start(stage, ui) {
      const LU = ui.players(LINEUP, '1-2');
      const [lvl, dif] = levelSel(ui, 'lagori', LU);
      const P = roster(ui, LU);
      const A = arena(stage, ui, 1000, 640, 'Lagori ground');
      const { ctx } = A;
      ui.controls(...LU.el, dif);
      const BASE = { x: 500, y: 300 }, START = { x: 500, y: 590 };
      const RAD = [28, 25, 22, 19, 16, 13, 10];
      let cur = 0, phase = 'idle', throws = 0, ball = null, stones = [], me = { x: 500, y: 590, carry: -1 }, seekers = [], target = null, keys = {}, stacked = 0, tLeft = 0, drag = null, msg = '', msgT = 0, done = null, sball = null, cpuPlan = null;
      const resetStones = () => { stones = RAD.map((r, i) => ({ r, x: BASE.x, y: BASE.y, vx: 0, vy: 0, home: true, i })); stacked = 7; };
      A.cv.addEventListener('pointerdown', (e) => {
        const [x, y] = A.toG(e);
        if (P[cur].cpu) return;
        if (phase === 'throw' && !ball && Math.hypot(x - START.x, y - START.y) < 70) { drag = { x, y }; try { A.cv.setPointerCapture(e.pointerId); } catch (er) {} }
        if (phase === 'run') target = { x, y };
      });
      A.cv.addEventListener('pointermove', (e) => { const [x, y] = A.toG(e); if (drag) { drag.x = x; drag.y = y; } if (phase === 'run' && (e.buttons || e.pointerType === 'mouse')) target = { x, y }; });
      A.cv.addEventListener('pointerup', () => {
        if (!drag) return;
        const dx = START.x - drag.x, dy = START.y - drag.y, d = Math.hypot(dx, dy);
        drag = null;
        if (d < 12) return;
        launch(dx / d, dy / d, Math.min(1, d / 160));
      });
      const kd = (e) => { if (/Arrow|^[wasd]$/i.test(e.key) && phase === 'run') { keys[e.key.toLowerCase()] = true; e.preventDefault(); } };
      const ku = (e) => { keys[e.key.toLowerCase()] = false; };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
      ui.onCleanup(() => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); });
      function launch(ux, uy, pw) {
        ball = { x: START.x, y: START.y - 20, vx: ux * (6 + pw * 9), vy: uy * (6 + pw * 9), t: 0 };
        throws++; ui.sfx('whoosh');
      }
      function step() {
        if (msgT > 0) msgT--;
        const p = P[cur];
        if (phase === 'throw' && p.cpu && !ball && cpuPlan === null) {
          cpuPlan = 40;
        }
        if (cpuPlan !== null && phase === 'throw' && !ball) {
          if (--cpuPlan <= 0) { cpuPlan = null; const err = [0, 0.14, 0.08, 0.04][lvl] * (Math.random() - 0.5) * 2; const a = Math.atan2(BASE.y - START.y, BASE.x - START.x) + err; launch(Math.cos(a), Math.sin(a), 0.8); }
        }
        if (ball) {
          ball.x += ball.vx; ball.y += ball.vy; ball.vx *= 0.993; ball.vy *= 0.993; ball.t++;
          if (stones.some((s) => s.home) && Math.hypot(ball.x - BASE.x, ball.y - BASE.y) < 34) {
            ui.sfx('capture'); msg = 'LAGORI!'; msgT = 60;
            stones.forEach((s, k) => { const a = Math.random() * 7, v = 3 + Math.random() * 6; s.vx = Math.cos(a) * v + ball.vx * 0.3; s.vy = Math.sin(a) * v + ball.vy * 0.3; s.home = false; void k; });
            stacked = 0; ball = null;
            setTimeout(() => startRun(), 900);
            phase = 'scatter';
          } else if (ball.t > 120 || ball.x < 0 || ball.x > 1000 || ball.y < 0) {
            ball = null;
            if (throws >= 3 && phase === 'throw') { phase = 'over'; endTurn(0, 'Three misses. No stones fell.'); }
            else ui.status(`Missed! ${3 - throws} throw${3 - throws === 1 ? '' : 's'} left.`);
          }
        }
        stones.forEach((s) => { if (!s.home && s !== stones[me.carry]) { s.x += s.vx; s.y += s.vy; s.vx *= 0.92; s.vy *= 0.92; s.x = Math.max(30, Math.min(970, s.x)); s.y = Math.max(30, Math.min(610, s.y)); } });
        if (phase === 'run') {
          tLeft -= 1 / 60;
          /* movement */
          let mx = 0, my = 0;
          if (p.cpu) {
            const goal = me.carry >= 0 ? BASE : stones.filter((s) => !s.home).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
            if (goal) { mx = goal.x - me.x; my = goal.y - me.y; }
            if (sball && sball.live) { const dx = me.x - sball.x, dy = me.y - sball.y, d = Math.hypot(dx, dy); if (d < 160 && Math.random() < [0, 0.4, 0.6, 0.8][lvl]) { mx += -sball.vy * 30; my += sball.vx * 30; } }
          } else {
            if (keys.arrowleft || keys.a) mx -= 1; if (keys.arrowright || keys.d) mx += 1; if (keys.arrowup || keys.w) my -= 1; if (keys.arrowdown || keys.s) my += 1;
            if (!mx && !my && target) { mx = target.x - me.x; my = target.y - me.y; if (Math.hypot(mx, my) < 4) mx = my = 0; }
          }
          const d = Math.hypot(mx, my);
          if (d > 0) { const sp = 4.2; me.x += (mx / d) * sp; me.y += (my / d) * sp; }
          me.x = Math.max(20, Math.min(980, me.x)); me.y = Math.max(20, Math.min(620, me.y));
          if (me.carry < 0) { const s = stones.find((s) => !s.home && Math.hypot(s.x - me.x, s.y - me.y) < s.r + 14); if (s) { me.carry = s.i; ui.sfx('pop'); } }
          else {
            const s = stones[me.carry]; s.x = me.x + 14; s.y = me.y - 10;
            if (Math.hypot(me.x - BASE.x, me.y - BASE.y) < 40) { s.home = true; s.x = BASE.x; s.y = BASE.y; me.carry = -1; stacked++; ui.sfx('coin'); if (stacked === 7) { phase = 'over'; msg = 'REBUILT!'; msgT = 80; ui.sfx('cheer'); endTurn(70 + 30 + Math.round(tLeft * 2), 'Lagori rebuilt! Full stack bonus.'); } }
          }
          /* seekers */
          seekers.forEach((k) => { if (!k.has) { const dx = (sball ? sball.x : k.x) - k.x, dy = (sball ? sball.y : k.y) - k.y, dd = Math.hypot(dx, dy); if (sball && !sball.live && dd > 2) { k.x += (dx / dd) * 3; k.y += (dy / dd) * 3; } } });
          if (sball) {
            if (sball.live) {
              sball.x += sball.vx; sball.y += sball.vy; sball.t++;
              if (Math.hypot(sball.x - me.x, sball.y - me.y) < 20) { phase = 'over'; msg = 'OUT!'; msgT = 80; ui.sfx('capture'); endTurn(stacked * 10, `Hit by the ball! ${stacked} stone${stacked === 1 ? '' : 's'} rebuilt.`); }
              if (sball.t > 80 || sball.x < 0 || sball.x > 1000 || sball.y < 0 || sball.y > 640) { sball.live = false; sball.x = Math.max(10, Math.min(990, sball.x)); sball.y = Math.max(10, Math.min(630, sball.y)); }
            } else {
              const k = seekers.find((s) => Math.hypot(s.x - sball.x, s.y - sball.y) < 14);
              if (k) { k.has = true; k.wait = 30 + rnd(30); sball = null; }
            }
          } else {
            const k = seekers.find((s) => s.has);
            if (k && --k.wait <= 0) {
              k.has = false;
              const lead = [0, 0.2, 0.5, 0.8][LU.multi ? 2 : lvl];
              const tx = me.x + (target && !p.cpu ? (target.x - me.x) * 0.05 : 0) * lead * 10, ty = me.y;
              const dx = tx - k.x, dy = ty - k.y, dd = Math.hypot(dx, dy), sp = 7.5 + lvl;
              sball = { x: k.x, y: k.y, vx: (dx / dd) * sp, vy: (dy / dd) * sp, live: true, t: 0 };
              ui.sfx('whoosh');
            }
          }
          if (phase === 'run' && tLeft <= 0) { phase = 'over'; endTurn(stacked * 10, `Time up. ${stacked} stone${stacked === 1 ? '' : 's'} rebuilt.`); }
        }
      }
      function startRun() {
        phase = 'run'; tLeft = 40; me = { x: START.x, y: START.y, carry: -1 }; target = null;
        seekers = [{ x: 80, y: 80, has: true, wait: 90 }, { x: 920, y: 560, has: false }];
        if (lvl === 3 || LU.multi) seekers.push({ x: 920, y: 80, has: false });
        sball = null;
        ui.status(`${P[cur].cpu ? P[cur].name + ' is' : 'Run!'} ${P[cur].cpu ? 'rebuilding the stack.' : 'Carry the stones back to the base. Dodge the ball!'}`);
      }
      function endTurn(pts, text) {
        P[cur].score += pts;
        ui.status(`${P[cur].name}: ${text} +${pts}`);
        showScore();
        const r = done; done = null; setTimeout(() => r && r(), 1600);
      }
      function paintBG(c) {
        const g = c.createRadialGradient(500, 320, 50, 500, 320, 700); g.addColorStop(0, '#d9b77a'); g.addColorStop(1, '#a8834a');
        c.fillStyle = g; c.fillRect(0, 0, 1000, 640);
        c.fillStyle = 'rgba(90,60,20,.18)'; for (let i = 0; i < 400; i++) c.fillRect(Math.random() * 1000, Math.random() * 640, 3, 2);
        c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.setLineDash([12, 10]);
        c.beginPath(); c.arc(500, 300, 46, 0, 7); c.stroke();
        c.beginPath(); c.moveTo(380, 590); c.lineTo(620, 590); c.stroke(); c.setLineDash([]);
        [[30, 610], [970, 30], [970, 615], [30, 30]].forEach(([x, y]) => { [[0, 0, 44, '#2f7a32'], [-22, 14, 30, '#3f8a3a'], [20, 16, 28, '#3f8a3a'], [-8, -10, 22, '#5aa84a'], [12, -4, 16, '#6fbf58']].forEach(([ox, oy, r, col]) => { c.fillStyle = col; c.beginPath(); c.arc(x + ox, y + oy, r, 0, 7); c.fill(); }); });
      }
      function stone(s, y) {
        const shades = ['#7a6a5a', '#8a7a6a', '#6a5a4a', '#9a8a7a', '#5a4a3a', '#8a7a6a', '#6a5a4a'];
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(s.x + 3, y + 5, s.r, s.r * 0.45, 0, 0, 7); ctx.fill();
        ctx.fillStyle = shades[s.i]; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(s.x, y, s.r, s.r * 0.45, 0, 0, 7); ctx.fill(); ctx.stroke();
      }
      function draw() {
        A.cached(paintBG);
        A.begin();
        stones.filter((s) => s.home).sort((a, b) => b.r - a.r).forEach((s, k) => stone(s, BASE.y - k * 7));
        stones.filter((s) => !s.home).forEach((s) => stone(s, s.y));
        seekers.forEach((k) => { person(ctx, k.x, k.y + 30, '#555', 0.8); if (k.has) { ctx.fillStyle = '#e9f542'; ctx.beginPath(); ctx.arc(k.x + 12, k.y - 12, 7, 0, 7); ctx.fill(); } });
        if (phase === 'run' || phase === 'over' && me) person(ctx, me.x, me.y + 30, P[cur].color, 0.85);
        if (phase === 'throw' || phase === 'scatter') {
          person(ctx, START.x, START.y + 40, P[cur].color, 0.85);
          if (drag) { const dx = START.x - drag.x, dy = START.y - drag.y; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(START.x, START.y - 20); ctx.lineTo(START.x + dx * 2.5, START.y - 20 + dy * 2.5); ctx.stroke(); ctx.setLineDash([]); }
        }
        const b = ball || sball;
        if (b) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x + 4, b.y + 6, 8, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e9f542'; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#9aa020'; ctx.lineWidth = 2; ctx.stroke(); }
        if (phase === 'throw' && !ball) { ctx.fillStyle = '#e9f542'; ctx.beginPath(); ctx.arc(START.x, START.y - 20, 9, 0, 7); ctx.fill(); }
        if (phase === 'run') { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(400, 14, 200, 40, 20); ctx.fill(); ctx.fillStyle = tLeft < 10 ? '#ff8a7a' : '#fff'; ctx.font = '700 20px Hind,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`\u23F1 ${Math.ceil(tLeft)} s   Stack ${stacked}/7`, 500, 41); }
        if (msgT > 0) A.big(msg, msg === 'OUT!' ? '#ff6b57' : '#ffd23f', Math.min(1, msgT / 20));
        A.end();
      }
      const showScore = () => ui.turn(P.map((p, i) => pl(i === cur, p.color, `${p.name}: ${p.score}`)).join(''));
      async function loop() {
        resetStones();
        A.run(step, draw);
        for (cur = 0; cur < P.length; cur++) {
          resetStones(); throws = 0; ball = null; sball = null; seekers = []; phase = 'throw'; cpuPlan = null;
          showScore();
          ui.banner(`${P[cur].name}'s turn`, P[cur].color);
          ui.status(P[cur].cpu ? `${P[cur].name} is aiming at the stones...` : `${LU.multi ? P[cur].name + ': d' : 'D'}rag back from the ball, then let go to throw at the stack.`);
          await new Promise((r) => { done = r; });
        }
        cur = P.length - 1;
        finishScores(ui, P, LU);
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Marbles (Kancha) ---------- */
  register({
    id: 'marbles', name: 'Marbles', cat: 'street', region: 'Kancha or Goli, played in the dust of every Indian neighbourhood', aka: 'kancha goli kanche marble ring',
    blurb: 'Flick your shooter and knock the glass marbles out of the ring.',
    how: '<p>Thirteen marbles sit inside a chalk ring.</p><ul><li>Drag your shooter along the outer line to place it, then press on it and <b>pull back</b> to aim. Let go to flick.</li><li>Every marble you knock out of the ring is yours, and you shoot again from where your shooter stopped.</li><li>Knock nothing out and the turn passes.</li></ul><p>When the ring is empty, the player with the most marbles wins.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#b98f58"/><circle cx="80" cy="50" r="38" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 4"/>' + [[70, 40, '#2f6fd6'], [86, 52, '#e8412b'], [74, 60, '#2e9e4f'], [92, 38, '#ffb000'], [62, 52, '#9b3fd1']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}" opacity=".9"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#fff" opacity=".8"/>`).join('') + '<circle cx="120" cy="86" r="8" fill="#ddeeff" stroke="#7a8aa0" stroke-width="2"/><path d="M116 82 L96 64" stroke="#fff" stroke-dasharray="3 3"/></svg>',
    start(stage, ui) {
      const LU = ui.players(LINEUP, '1-2');
      const [lvl, dif] = levelSel(ui, 'marbles', LU);
      const P = roster(ui, LU);
      const A = arena(stage, ui, 900, 720, 'Marbles ring');
      const { ctx } = A;
      ui.controls(...LU.el, dif);
      const C = { x: 450, y: 340 }, R = 250, LAUNCH = 300, MR = 13, SR = 17;
      const HUES = ['#2f6fd6', '#e8412b', '#2e9e4f', '#ffb000', '#9b3fd1', '#13b5b1', '#ff7ab8'];
      const ms = [];
      while (ms.length < 13) {
        const a = Math.random() * 7, d = Math.random() * 120;
        const m = { x: C.x + Math.cos(a) * d, y: C.y + Math.sin(a) * d, vx: 0, vy: 0, r: MR, on: true, hue: HUES[ms.length % HUES.length] };
        if (!ms.some((o) => Math.hypot(o.x - m.x, o.y - m.y) < MR * 2 + 4)) ms.push(m);
      }
      const sh = { x: C.x, y: C.y + LAUNCH, vx: 0, vy: 0, r: SR, on: true, shooter: true };
      let cur = 0, phase = 'place', aim = null, dragging = false, outside = true, msg = '', msgT = 0, rolling = false, outEvents = [];
      const all = () => ms.filter((m) => m.on).concat(sh);
      const setOnArc = (x, y) => { const a = Math.atan2(y - C.y, x - C.x); sh.x = C.x + Math.cos(a) * LAUNCH; sh.y = C.y + Math.sin(a) * LAUNCH; };
      A.cv.addEventListener('pointerdown', (e) => {
        if (P[cur].cpu || rolling || phase !== 'place') return;
        const [x, y] = A.toG(e);
        try { A.cv.setPointerCapture(e.pointerId); } catch (er) {}
        if (outside && Math.hypot(x - sh.x, y - sh.y) > SR + 20) { dragging = true; setOnArc(x, y); return; }
        aim = { x, y };
      });
      A.cv.addEventListener('pointermove', (e) => { const [x, y] = A.toG(e); if (dragging) setOnArc(x, y); else if (aim) { aim.x = x; aim.y = y; } });
      A.cv.addEventListener('pointerup', () => {
        if (dragging) { dragging = false; return; }
        if (!aim) return;
        const dx = sh.x - aim.x, dy = sh.y - aim.y, d = Math.hypot(dx, dy);
        aim = null;
        if (d < 10) return;
        shoot(dx / d, dy / d, Math.min(1, d / 200));
      });
      function shoot(ux, uy, pw) { sh.vx = ux * (4 + pw * 13); sh.vy = uy * (4 + pw * 13); rolling = true; phase = 'roll'; outEvents = []; ui.sfx('hit'); }
      function physics() {
        const list = all();
        for (let s = 0; s < 4; s++) {
          list.forEach((b) => { b.x += b.vx / 4; b.y += b.vy / 4; });
          for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
            const a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
            if (d < min && d > 0) {
              const nx = dx / d, ny = dy / d, ma = a.shooter ? 2 : 1, mb = b.shooter ? 2 : 1;
              const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
              if (rv > 0) { const imp = (2 * rv) / (ma + mb) * 0.95; a.vx -= imp * mb * nx; a.vy -= imp * mb * ny; b.vx += imp * ma * nx; b.vy += imp * ma * ny; if (rv > 0.6) ui.sfx('hit', Math.min(1, rv / 8)); }
              const push = (min - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
            }
          }
        }
        list.forEach((b) => { b.vx *= 0.975; b.vy *= 0.975; if (Math.hypot(b.vx, b.vy) < 0.05) b.vx = b.vy = 0; b.x = Math.max(b.r, Math.min(900 - b.r, b.x)); b.y = Math.max(b.r, Math.min(720 - b.r, b.y)); });
        ms.forEach((m) => { if (m.on && Math.hypot(m.x - C.x, m.y - C.y) > R + m.r) { m.on = false; outEvents.push(m); P[cur].score++; ui.sfx('coin'); m.won = cur; } });
        return list.some((b) => b.vx || b.vy);
      }
      function cpuShot() {
        const live = ms.filter((m) => m.on);
        let best = null;
        const tryFrom = (sx, sy) => {
          for (const m of live) {
            const ex = m.x - C.x, ey = m.y - C.y, el = Math.hypot(ex, ey) || 1;
            const ux = ex / el, uy = ey / el;
            const gx = m.x - ux * (MR + SR), gy = m.y - uy * (MR + SR);
            const dx = gx - sx, dy = gy - sy, d = Math.hypot(dx, dy);
            const cos = (dx * ux + dy * uy) / d;
            if (cos < 0.5) continue;
            const blocked = live.some((o) => o !== m && (() => { const t = Math.max(0, Math.min(1, ((o.x - sx) * dx + (o.y - sy) * dy) / (d * d))); return Math.hypot(sx + dx * t - o.x, sy + dy * t - o.y) < MR + SR; })());
            if (blocked) continue;
            const sc = cos * 2 + el / R - d / 900;
            if (!best || sc > best.sc) best = { sc, sx, sy, a: Math.atan2(dy, dx), pw: Math.min(1, 0.35 + (d + (R - el)) / 700) };
          }
        };
        if (outside) for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; tryFrom(C.x + Math.cos(a) * LAUNCH, C.y + Math.sin(a) * LAUNCH); }
        else tryFrom(sh.x, sh.y);
        if (!best) { const m = live[0]; return { sx: sh.x, sy: sh.y, a: Math.atan2(m.y - sh.y, m.x - sh.x), pw: 0.6 }; }
        return best;
      }
      let cpuWait = 0;
      function step() {
        if (msgT > 0) msgT--;
        if (rolling) {
          if (!physics()) {
            rolling = false;
            const got = outEvents.length;
            const shDist = Math.hypot(sh.x - C.x, sh.y - C.y);
            if (got) { msg = `+${got}`; msgT = 50; }
            if (!ms.some((m) => m.on)) { phase = 'over'; showScore(); return finishScores(ui, P, LU, ''); }
            if (got) {
              outside = shDist > R;
              if (outside) setOnArc(sh.x, sh.y);
              ui.status(`${P[cur].name} knocked out ${got} marble${got > 1 ? 's' : ''} and shoots again${outside ? ' from the line' : ' from where the shooter stopped'}.`);
            } else {
              cur = (cur + 1) % P.length; outside = true; sh.x = C.x; sh.y = C.y + LAUNCH;
              ui.banner(`${P[cur].name}'s turn`, P[cur].color);
              ui.status(P[cur].cpu ? `${P[cur].name} is lining up...` : `${LU.multi ? P[cur].name + ': d' : 'D'}rag along the line to place your shooter, then pull back on it to flick.`);
            }
            showScore();
            phase = 'place'; cpuWait = 0;
          }
        } else if (phase === 'place' && P[cur].cpu) {
          if (++cpuWait === 50) { const s = cpuShot(); if (outside) { sh.x = s.sx; sh.y = s.sy; } A._cpu = s; }
          if (cpuWait === 95) { const s = A._cpu, err = [0, 0.09, 0.05, 0.02][lvl] * (Math.random() - 0.5) * 2; shoot(Math.cos(s.a + err), Math.sin(s.a + err), s.pw); }
        }
      }
      function paintBG(c) {
        const g = c.createRadialGradient(450, 340, 60, 450, 340, 640); g.addColorStop(0, '#c9a06a'); g.addColorStop(1, '#8a6436');
        c.fillStyle = g; c.fillRect(0, 0, 900, 720);
        for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${60 + rnd(60)},${40 + rnd(30)},20,.18)`; c.beginPath(); c.arc(Math.random() * 900, Math.random() * 720, 1 + Math.random() * 2.5, 0, 7); c.fill(); }
        c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.setLineDash([14, 10]);
        c.beginPath(); c.arc(450, 340, R, 0, 7); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(450, 340, LAUNCH, 0, 7); c.stroke(); c.setLineDash([]);
      }
      function marble(m) {
        const r = m.r;
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(m.x + 3, m.y + 5, r, r * 0.8, 0, 0, 7); ctx.fill();
        const g = ctx.createRadialGradient(m.x - r * 0.4, m.y - r * 0.4, 1, m.x, m.y, r);
        if (m.shooter) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#dfe9f5'); g.addColorStop(1, '#7a8aa0'); }
        else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, m.hue + 'cc'); g.addColorStop(1, m.hue); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, 7); ctx.fill();
        ctx.strokeStyle = m.shooter ? P[cur].color : 'rgba(255,255,255,.55)'; ctx.lineWidth = m.shooter ? 3 : 1.5;
        if (m.shooter) { ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, 7); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(m.x + 1, m.y + 1, r * 0.55, 0.3, 2.6); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(m.x - r * 0.35, m.y - r * 0.4, r * 0.22, 0, 7); ctx.fill();
      }
      function draw() {
        A.cached(paintBG);
        A.begin();
        ms.filter((m) => m.on).forEach(marble);
        marble(sh);
        if (aim) {
          const dx = sh.x - aim.x, dy = sh.y - aim.y, d = Math.hypot(dx, dy);
          if (d > 8) { const pw = Math.min(1, d / 200); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x + (dx / d) * (80 + pw * 260), sh.y + (dy / d) * (80 + pw * 260)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `hsl(${120 - pw * 120},80%,50%)`; ctx.fillRect(sh.x - 40, sh.y + 26, 80 * pw, 8); }
        }
        /* captured marbles trays */
        P.forEach((p, i) => { const x = 20 + i * 220; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x, 676, 200, 34); ctx.fillStyle = p.color; ctx.font = '700 16px Hind,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(p.name.replace(/&[^;]+;/g, ''), x + 8, 698); ms.filter((m) => !m.on && m.won === i).forEach((m, k) => marble({ x: x + 92 + k * 9, y: 693, r: 6, hue: m.hue })); });
        if (msgT > 0) A.big(msg, '#ffd23f', Math.min(1, msgT / 20));
        A.end();
      }
      const showScore = () => ui.turn(P.map((p, i) => pl(i === cur, p.color, `${p.name}: ${p.score}`)).join('') + `<span class="pl">In ring: ${ms.filter((m) => m.on).length}</span>`);
      showScore();
      ui.status(`${LU.multi ? P[0].name + ': d' : 'D'}rag along the line to place your shooter, then pull back on it to flick.`);
      A.run(step, draw);
    }
  });

  /* ---------- Spinning Top (Lattu) battle ---------- */
  register({
    id: 'spinning-top', name: 'Spinning Top', cat: 'street', region: 'Lattu or Bambaram, wound with string and spun in courtyards', aka: 'lattu bambaram buguri top battle',
    blurb: 'Wind your lattu, launch it into the ring, and be the last top spinning.',
    how: '<p>Each player launches a wooden top into the ring.</p><ul><li><b>Aim:</b> tap a spot in the ring. <b>Wind:</b> stop the swinging meter in the green zone for the strongest spin.</li><li>Tops wander and crash. Every crash costs spin. A top that leaves the ring or stops spinning is out.</li><li>During the battle press <b>Push</b> (or your key: A, L, Z or M) to charge at the nearest rival. Each push costs a little spin.</li></ul><p>Last top spinning wins.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#2f78ad"/><ellipse cx="80" cy="54" rx="64" ry="40" fill="#d9b77a" stroke="#8a5a2a" stroke-width="4"/><g transform="translate(64 50)"><circle r="16" fill="#e8412b"/><circle r="10" fill="#ffb000"/><circle r="4" fill="#fff"/><path d="M0 -16V16M-16 0H16" stroke="#7a1a0a" stroke-width="2"/></g><g transform="translate(100 60)"><circle r="14" fill="#2f6fd6"/><circle r="8" fill="#7fe0d6"/><circle r="3.5" fill="#fff"/><path d="M-10 -10L10 10M10 -10L-10 10" stroke="#0a2a6a" stroke-width="2"/></g><path d="M80 50 l6 -3 l-2 6z" fill="#fff"/></svg>',
    start(stage, ui) {
      const LU = ui.players([['1-2', 'You vs 1 computer'], ['1-3', 'You vs 2 computers'], ['1-4', 'You vs 3 computers'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players']], '1-3');
      const [lvl, dif] = levelSel(ui, 'spinning-top', LU);
      const P = roster(ui, LU);
      P.forEach((p, i) => { if (!LU.multi && i) p.name = ['', 'Bunty', 'Chintu', 'Pinky'][i]; });
      const A = arena(stage, ui, 900, 720, 'Spinning top ring');
      const { ctx } = A;
      const C = { x: 450, y: 360 }, R = 300;
      const KEYS = ['a', 'l', 'z', 'm'];
      const pushBtns = P.map((p, i) => { const b = ui.button(`Push ${p.name}${LU.multi ? ` (${KEYS[i].toUpperCase()})` : ' (A)'}`, () => push(i), 'ghost'); b.hidden = p.cpu; b.disabled = true; return b; });
      const goBtn = ui.button('Stop the meter', () => meterStop && meterStop(), 'big');
      goBtn.disabled = true; goBtn.hidden = true;
      ui.controls(goBtn, ...pushBtns, ...LU.el, dif);
      const tops = [];
      let phase = 'aim', meter = 0, meterDir = 1, meterStop = null, aimAt = null, aimResolve = null, msg = '', msgT = 0, cur = 0;
      A.cv.addEventListener('pointerdown', (e) => {
        const [x, y] = A.toG(e);
        if (phase === 'aim' && aimResolve && Math.hypot(x - C.x, y - C.y) < R - 40) { const r = aimResolve; aimResolve = null; r({ x, y }); }
        else if (phase === 'wind' && meterStop) meterStop();
        else if (phase === 'battle' && !LU.multi) push(0);
      });
      const kd = (e) => {
        if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
        if (e.code === 'Space' && meterStop) { e.preventDefault(); meterStop(); }
        const i = LU.multi ? KEYS.indexOf(e.key.toLowerCase()) : e.key.toLowerCase() === 'a' ? 0 : -1;
        if (i >= 0 && phase === 'battle') push(i);
      };
      document.addEventListener('keydown', kd);
      ui.onCleanup(() => document.removeEventListener('keydown', kd));
      function push(i) {
        const t = tops[i];
        if (!t || !t.alive || phase !== 'battle' || t.cool > 0) return;
        const foe = tops.filter((o) => o !== t && o.alive).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
        if (!foe) return;
        const dx = foe.x - t.x, dy = foe.y - t.y, d = Math.hypot(dx, dy) || 1;
        t.vx += (dx / d) * 4.2; t.vy += (dy / d) * 4.2; t.spin -= 4; t.cool = 40;
        ui.sfx('whoosh');
      }
      function step() {
        if (msgT > 0) msgT--;
        if (phase === 'wind') { meter += meterDir * 0.022; if (meter > 1) { meter = 1; meterDir = -1; } if (meter < 0) { meter = 0; meterDir = 1; } }
        if (phase !== 'battle') return;
        const live = tops.filter((t) => t.alive);
        live.forEach((t, k) => {
          /* dish slope pulls to the centre, plus a wandering drift that grows as spin falls */
          const dx = C.x - t.x, dy = C.y - t.y;
          const wob = Math.max(0, 1 - t.spin / 100);
          t.vx += dx * 0.00028 + (Math.random() - 0.5) * (0.25 + wob * 0.9);
          t.vy += dy * 0.00028 + (Math.random() - 0.5) * (0.25 + wob * 0.9);
          t.vx *= 0.985; t.vy *= 0.985;
          t.x += t.vx; t.y += t.vy;
          t.spin -= 0.045 + wob * 0.03; t.ang += t.spin * 0.012;
          if (t.cool > 0) t.cool--;
          /* computer pushes */
          if (P[k] && P[t.i].cpu && t.cool === 0 && Math.random() < [0, 0.008, 0.015, 0.022][LU.multi ? 2 : lvl] && t.spin > 25) push(t.i);
          if (Math.hypot(t.x - C.x, t.y - C.y) > R - 8) { t.alive = false; msg = `${P[t.i].name.replace(/&[^;]+;/g, '')} is out!`; msgT = 60; ui.sfx('thud'); }
          if (t.spin <= 0) { t.alive = false; t.spin = 0; msg = `${P[t.i].name.replace(/&[^;]+;/g, '')} toppled!`; msgT = 60; ui.sfx('thud'); }
        });
        for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
          const a = live[i], b = live[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
          if (d < min && d > 0) {
            const nx = dx / d, ny = dy / d, rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            const kick = 1.6 + Math.max(0, rv);
            /* the faster-spinning top deflects the other harder */
            const ra = b.spin / (a.spin + b.spin), rb = a.spin / (a.spin + b.spin);
            a.vx -= nx * kick * ra * 1.6; a.vy -= ny * kick * ra * 1.6; b.vx += nx * kick * rb * 1.6; b.vy += ny * kick * rb * 1.6;
            a.spin -= 2 + kick * ra * 2.5; b.spin -= 2 + kick * rb * 2.5;
            const push2 = (min - d) / 2; a.x -= nx * push2; a.y -= ny * push2; b.x += nx * push2; b.y += ny * push2;
            ui.sfx('hit', 0.8);
          }
        }
        P.forEach((p, i) => { if (!p.cpu) pushBtns[i].disabled = !tops[i] || !tops[i].alive || tops[i].cool > 0; });
        if (live.filter((t) => t.alive).length <= 1) {
          phase = 'over';
          const w = tops.find((t) => t.alive);
          const p = w ? P[w.i] : null;
          showScore();
          if (!p) return ui.end('A tie!', 'Every top fell at once.', LU.multi ? 'x' : 'd');
          ui.status(`${p.name}'s top is the last one spinning!`);
          if (LU.multi) ui.end(`${p.name} wins!`, 'The last top spinning takes the round.', 'x');
          else ui.end(p.cpu ? `${p.name} wins` : 'You win!', p.cpu ? `${p.name}'s top outlasted yours.` : 'Your lattu is the last one spinning!');
        }
        if (phase === 'battle') showScore();
      }
      const TC = [['#e8412b', '#ffb000'], ['#2f6fd6', '#7fe0d6'], ['#2e9e4f', '#ffd23f'], ['#9b3fd1', '#ff7ab8']];
      function topDraw(t) {
        const [a, b] = TC[t.i];
        const wob = t.alive ? Math.max(0, 1 - t.spin / 100) * 5 : 0;
        const x = t.x + Math.cos(t.ang * 0.13) * wob, y = t.y + Math.sin(t.ang * 0.13) * wob;
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 8, t.r, t.r * 0.8, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(x, y); ctx.rotate(t.ang);
        ctx.globalAlpha = t.alive ? 1 : 0.5;
        ctx.fillStyle = a; ctx.beginPath(); ctx.arc(0, 0, t.r, 0, 7); ctx.fill();
        ctx.fillStyle = b; ctx.beginPath(); ctx.arc(0, 0, t.r * 0.62, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3;
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(k * 1.5708) * t.r, Math.sin(k * 1.5708) * t.r); ctx.stroke(); }
        ctx.fillStyle = '#d0d0d0'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
        ctx.restore(); ctx.globalAlpha = 1;
        if (t.alive && t.spin > 0) { ctx.strokeStyle = P[t.i].color; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, t.r + 6, -Math.PI / 2, -Math.PI / 2 + (t.spin / 100) * Math.PI * 2); ctx.stroke(); }
      }
      function paintBG(c) {
        c.fillStyle = '#5a3a1c'; c.fillRect(0, 0, 900, 720);
        for (let y = 0; y < 720; y += 40) { c.fillStyle = y % 80 ? '#634022' : '#583619'; c.fillRect(0, y, 900, 40); }
        const g = c.createRadialGradient(450, 360, 30, 450, 360, R); g.addColorStop(0, '#f3dcae'); g.addColorStop(0.8, '#d9b77a'); g.addColorStop(1, '#a8834a');
        c.fillStyle = g; c.beginPath(); c.arc(450, 360, R, 0, 7); c.fill();
        c.strokeStyle = '#8a5a2a'; c.lineWidth = 10; c.stroke();
        c.strokeStyle = 'rgba(138,90,42,.35)'; c.lineWidth = 2; [80, 160, 230].forEach((r) => { c.beginPath(); c.arc(450, 360, r, 0, 7); c.stroke(); });
      }
      function draw() {
        A.cached(paintBG);
        A.begin();
        tops.forEach(topDraw);
        if (phase === 'aim' && aimAt) { ctx.strokeStyle = '#fff'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(aimAt.x, aimAt.y, 24, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        if (phase === 'wind') {
          const x = 250, y = 650, w = 400;
          ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 10, y - 14, w + 20, 44);
          const gr = ctx.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#e8412b'); gr.addColorStop(0.7, '#ffb000'); gr.addColorStop(0.86, '#2e9e4f'); gr.addColorStop(0.96, '#2e9e4f'); gr.addColorStop(1, '#e8412b');
          ctx.fillStyle = gr; ctx.fillRect(x, y, w, 16);
          ctx.fillStyle = '#fff'; ctx.fillRect(x + meter * w - 3, y - 8, 6, 32);
          ctx.font = '700 15px Hind,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('WIND THE STRING', x + w / 2, y - 20);
        }
        if (msgT > 0) A.big(msg, '#ffd23f', Math.min(1, msgT / 20));
        A.end();
      }
      const showScore = () => ui.turn(P.map((p, i) => pl(phase !== 'battle' && i === cur, p.color, `${p.name}: ${tops[i] ? (tops[i].alive ? Math.max(0, Math.round(tops[i].spin)) + '% spin' : 'out') : 'waiting'}`)).join(''));
      async function loop() {
        A.run(step, draw);
        for (cur = 0; cur < P.length; cur++) {
          const p = P[cur];
          showScore();
          phase = 'aim'; aimAt = null;
          let spot, power;
          if (p.cpu) {
            ui.status(`${p.name} is launching...`);
            await ui.wait(500);
            const a = Math.random() * 7, d = 60 + Math.random() * 120;
            spot = { x: C.x + Math.cos(a) * d, y: C.y + Math.sin(a) * d };
            power = Math.min(1, [0, 0.62, 0.78, 0.9][LU.multi ? 2 : lvl] + Math.random() * 0.12);
          } else {
            ui.status(`${LU.multi ? p.name + ': t' : 'T'}ap a spot in the ring where your top should land.`);
            spot = await new Promise((r) => { aimResolve = r; });
            aimAt = spot; phase = 'wind'; meter = 0; meterDir = 1; goBtn.disabled = false; goBtn.hidden = false; ui.sfx('click');
            ui.status('Wind the string: stop the meter in the green zone (Space, click or the button).');
            power = await new Promise((r) => { meterStop = () => { meterStop = null; r(meter); }; });
            goBtn.disabled = true; goBtn.hidden = true;
            power = power > 0.86 && power < 0.96 ? 1 : power > 0.96 ? 0.55 : power * 0.95;
          }
          tops.push({ i: cur, x: spot.x, y: spot.y, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, r: 24, spin: 45 + power * 55, ang: 0, alive: true, cool: 0 });
          ui.sfx('swish'); phase = 'placed';
          msg = power >= 1 ? 'Perfect spin!' : power > 0.7 ? 'Good spin' : 'Weak spin'; msgT = 45;
          await ui.wait(700);
        }
        phase = 'battle'; showScore();
        ui.banner('Let them spin!', '#e8412b');
        ui.status(LU.multi ? 'Battle! Use your Push button or key to charge.' : 'Battle! Tap the ring, press A, or the Push button to charge at a rival.');
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Kite Fighting ---------- */
  register({
    id: 'kite-fighting', name: 'Kite Fighting', cat: 'street', region: 'Patang baazi on Makar Sankranti and Uttarayan rooftops', aka: 'patang baazi kite flying manja paech uttarayan',
    blurb: 'Steer your patang, cross strings, and saw through your rivals’ manja.',
    how: '<p>Fly your kite over the rooftops and cut the other kites.</p><ul><li><b>Hold</b> the mouse or finger to pull your string: the kite climbs toward your pointer. <b>Let go</b> to give slack and it drifts with the wind.</li><li>Cross your string over a rival’s string to start a <b>paech</b>. Keep pulling to saw harder. The first string to wear through is cut.</li><li>Cut every rival kite before yours is cut.</li></ul><p>Two players on one keyboard: player 1 uses W A S D, player 2 uses the arrow keys (hold Up to pull).</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#7fc3ff"/><path d="M0 100V78h20v-10h24v14h18V70h30v12h20v-8h22v-6h26v32z" fill="#c76b3a"/><g transform="translate(56 30) rotate(-12)"><path d="M0 -16L14 0L0 18L-14 0Z" fill="#e8412b"/><path d="M0 -16L14 0L0 18Z" fill="#ffb000"/></g><g transform="translate(108 24) rotate(14)"><path d="M0 -14L12 0L0 16L-12 0Z" fill="#2f6fd6"/><path d="M0 -14L-12 0L0 16Z" fill="#fff"/></g><path d="M56 46 Q60 70 30 96M108 38 Q100 70 130 96" stroke="#333" stroke-width="1" fill="none"/></svg>',
    start(stage, ui) {
      const LU = ui.players([['1-2', 'You vs 3 kites'], ['2-2', '2 players (keyboard)']], '1-2');
      const [lvl, dif] = levelSel(ui, 'kite-fighting', LU);
      const P = LU.multi ? [{ name: esc(ui.name(0, 'Red')), color: '#e8412b', cpu: false, score: 0 }, { name: esc(ui.name(1, 'Blue')), color: '#2f6fd6', cpu: false, score: 0 }] : [{ name: 'You', color: '#e8412b', cpu: false, score: 0 }];
      const A = arena(stage, ui, 1000, 600, 'Sky with kites');
      const { ctx } = A;
      ui.controls(...LU.el, dif);
      let wind = 0.6, t = 0, msg = '', msgT = 0, over = false;
      const mk = (x, y, ax, col, col2, cpu, owner) => ({ x, y, vx: 0, vy: 0, ax, ay: 600, col, col2, cpu, owner, alive: true, cut: false, wear: 0, pull: false, tx: x, ty: y });
      const kites = [];
      kites.push(mk(300, 220, 180, P[0].color, '#ffb000', false, 0));
      if (LU.multi) kites.push(mk(700, 220, 820, P[1].color, '#ffffff', false, 1));
      else { [['#2f6fd6', '#ffffff', 820], ['#2e9e4f', '#ffd23f', 640], ['#9b3fd1', '#ff7ab8', 960]].slice(0, lvl === 3 ? 3 : 2).forEach(([a, b, ax], k) => kites.push(mk(560 + k * 140, 140 + k * 40, ax, a, b, true, -1))); }
      const keys = {};
      let pointer = null, holding = false;
      A.cv.addEventListener('pointerdown', (e) => { pointer = A.toG(e); holding = true; try { A.cv.setPointerCapture(e.pointerId); } catch (er) {} });
      A.cv.addEventListener('pointermove', (e) => { pointer = A.toG(e); });
      A.cv.addEventListener('pointerup', () => { holding = false; });
      A.cv.addEventListener('pointercancel', () => { holding = false; });
      const kd = (e) => { if (/^(Arrow|[wasd]$)/i.test(e.key) && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { keys[e.key.toLowerCase()] = true; e.preventDefault(); } };
      const ku = (e) => { keys[e.key.toLowerCase()] = false; };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
      ui.onCleanup(() => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); });
      const segs = (k) => { const mx = (k.x + k.ax) / 2 + 30, my = (k.y + k.ay) / 2 + 60; return [[k.ax, k.ay, mx, my], [mx, my, k.x, k.y + 18]]; };
      const inter = (a, b) => { const [x1, y1, x2, y2] = a, [x3, y3, x4, y4] = b; const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); if (!d) return false; const tt = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d, u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d; return tt > 0 && tt < 1 && u > 0 && u < 1; };
      const crossed = (a, b) => segs(a).some((s) => segs(b).some((q) => inter(s, q)));
      function control(k) {
        if (k.cut) return;
        if (k.cpu) {
          const me = kites[0];
          if (!me.alive) { k.pull = false; return; }
          k.tx = me.x + Math.sin(t / 50 + k.ax) * 120; k.ty = Math.min(me.y + 60, 360) + Math.cos(t / 40 + k.ax) * 60;
          const engaged = crossed(k, me);
          k.pull = engaged ? Math.random() < [0, 0.55, 0.68, 0.78][lvl] : Math.random() < 0.7;
        } else if (LU.multi) {
          const [u, l, d, r] = k.owner === 0 ? ['w', 'a', 's', 'd'] : ['arrowup', 'arrowleft', 'arrowdown', 'arrowright'];
          k.pull = !!keys[u];
          k.tx = k.x + (keys[r] ? 120 : 0) - (keys[l] ? 120 : 0); k.ty = k.y - 120 + (keys[d] ? 220 : 0);
        } else {
          k.pull = holding || !!keys.w || !!keys.arrowup;
          if (pointer) { k.tx = pointer[0]; k.ty = pointer[1]; }
          if (keys.a || keys.arrowleft) k.tx = k.x - 120; if (keys.d || keys.arrowright) k.tx = k.x + 120;
        }
      }
      function step() {
        t++; if (msgT > 0) msgT--;
        wind = 0.6 + Math.sin(t / 300) * 0.5;
        kites.forEach((k) => {
          if (!k.alive) return;
          if (k.cut) { k.vy += 0.06; k.vx = wind * 2 + Math.sin(t / 8) * 1.5; k.x += k.vx; k.y += k.vy; if (k.y > 640 || k.x > 1100) k.alive = false; return; }
          control(k);
          if (k.pull) { const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy) || 1; k.vx += (dx / d) * 0.38; k.vy += (dy / d) * 0.38 - 0.08; }
          else { k.vx += wind * 0.06; k.vy += 0.07; }
          k.vx *= 0.94; k.vy *= 0.94;
          k.x += k.vx + Math.sin(t / 20 + k.ax) * 0.4; k.y += k.vy;
          k.x = Math.max(30, Math.min(970, k.x)); k.y = Math.max(30, Math.min(470, k.y));
        });
        /* paech: crossed strings wear each other; pulling saws faster */
        const live = kites.filter((k) => k.alive && !k.cut);
        let any = false;
        for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
          const a = live[i], b = live[j];
          if (a.cpu && b.cpu) continue;
          if (!crossed(a, b)) continue;
          any = true;
          const sa = (a.pull ? 1 : 0.35) * (1 + Math.hypot(a.vx, a.vy) * 0.25), sb = (b.pull ? 1 : 0.35) * (1 + Math.hypot(b.vx, b.vy) * 0.25);
          b.wear += sa * 0.32; a.wear += sb * 0.32 * (a.cpu ? 1 : [0, 0.75, 0.9, 1.05][LU.multi ? 2 : lvl]);
          if (t % 6 === 0) ui.sfx('tick');
          [[a, b], [b, a]].forEach(([x, y]) => { if (y.wear >= 100 && !y.cut) { y.cut = true; msg = 'Kaipo che!'; msgT = 70; ui.sfx('cheer'); if (x.owner >= 0) P[x.owner].score++; } });
        }
        A.paech = any;
        if (!over) {
          const mine = kites.filter((k) => k.owner >= 0);
          const rivals = kites.filter((k) => k.owner < 0);
          if (!LU.multi) {
            if (mine[0].cut) { over = true; ui.status('Your manja was cut!'); setTimeout(() => ui.end('Your kite was cut', `You cut ${P[0].score} kite${P[0].score === 1 ? '' : 's'} before losing yours.`, 'l'), 1200); }
            else if (rivals.every((k) => k.cut)) { over = true; setTimeout(() => ui.end('You win!', `You cut all ${rivals.length} rival kites.`), 1200); }
          } else if (mine.some((k) => k.cut)) {
            over = true; const w = mine.find((k) => !k.cut);
            setTimeout(() => (w ? ui.end(`${P[w.owner].name} wins!`, `${P[w.owner].name} cut the other kite.`, 'x') : ui.end('A tie!', 'Both strings snapped together.', 'x')), 1200);
          }
          showScore();
        }
      }
      function paintBG(c) {
        const g = c.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#3f9be0'); g.addColorStop(0.7, '#a8dcff'); g.addColorStop(1, '#ffe2b0');
        c.fillStyle = g; c.fillRect(0, 0, 1000, 600);
        c.fillStyle = 'rgba(255,255,255,.8)'; [[160, 110], [520, 70], [820, 150]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 70, 20, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 34, y - 14, 40, 22, 0, 0, 7); c.fill(); });
        const roofs = [[0, 520, 140], [130, 500, 120], [240, 540, 160], [390, 490, 130], [510, 530, 150], [650, 505, 120], [760, 525, 140], [890, 495, 120]];
        roofs.forEach(([x, y, w], k) => { c.fillStyle = ['#c76b3a', '#e0a060', '#b85a2a', '#d98b4a'][k % 4]; c.fillRect(x, y, w, 600 - y); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, y, w, 8); c.fillStyle = '#ffe9b8'; for (let wy = y + 24; wy < 590; wy += 34) for (let wx = x + 16; wx < x + w - 20; wx += 34) c.fillRect(wx, wy, 14, 18); });
      }
      function kiteDraw(k) {
        if (!k.alive) return;
        ctx.strokeStyle = k.cut ? 'rgba(0,0,0,.25)' : 'rgba(40,20,10,.75)'; ctx.lineWidth = 1.5;
        if (!k.cut) { const [s1, s2] = segs(k); ctx.beginPath(); ctx.moveTo(s1[0], s1[1]); ctx.quadraticCurveTo(s1[2], s1[3], s2[2], s2[3]); ctx.stroke(); }
        const tilt = Math.max(-0.6, Math.min(0.6, k.vx * 0.08));
        ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(tilt + (k.cut ? t * 0.1 : 0));
        ctx.fillStyle = k.col; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(22, 0); ctx.lineTo(0, 28); ctx.lineTo(-22, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = k.col2; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(22, 0); ctx.lineTo(0, 28); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 28); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(0, -12, 22, 0); ctx.stroke();
        ctx.fillStyle = k.col; ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(-7, 38); ctx.lineTo(7, 38); ctx.fill();
        ctx.restore();
        if (!k.cut && k.wear > 0) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(k.x - 24, k.y - 42, 48, 6); ctx.fillStyle = k.wear > 70 ? '#e8412b' : '#ffd23f'; ctx.fillRect(k.x - 24, k.y - 42, 48 * Math.min(1, k.wear / 100), 6); }
      }
      function draw() {
        A.cached(paintBG);
        A.begin();
        kites.forEach(kiteDraw);
        kites.filter((k) => k.owner >= 0).forEach((k) => { ctx.fillStyle = P[k.owner].color; ctx.beginPath(); ctx.arc(k.ax, 590, 12, 0, 7); ctx.fill(); });
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(14, 14, 170, 30); ctx.fillStyle = '#fff'; ctx.font = '700 15px Hind,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`Wind ${wind > 0.8 ? 'strong' : wind > 0.4 ? 'steady' : 'light'} →`, 24, 34);
        if (A.paech) { ctx.font = '400 30px "Yatra One",serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8412b'; ctx.fillText('Paech! Keep pulling!', 500, 70); }
        if (msgT > 0) A.big(msg, '#ffd23f', Math.min(1, msgT / 20));
        A.end();
      }
      const showScore = () => ui.turn(P.map((p, i) => pl(true, p.color, `${p.name}: ${p.score} cut`)).join('') + (LU.multi ? '' : `<span class="pl">Rivals left: ${kites.filter((k) => k.owner < 0 && !k.cut).length}</span>`));
      ui.status(LU.multi ? 'Player 1: W A S D (hold W to pull). Player 2: arrow keys (hold Up to pull).' : 'Hold to pull your kite toward the pointer. Let go for slack. Cross strings to cut!');
      showScore();
      A.run(step, draw);
    }
  });

  /* ---------- Hopscotch ---------- */
  register({
    id: 'hopscotch', name: 'Hopscotch', cat: 'street', region: 'Stapu, Kith-Kith or Kunte Bille, chalked on lanes all over India', aka: 'stapu kith kith kunte bille ekka dukka langdi',
    blurb: 'Toss the stone into the right box, then hop the court without losing balance.',
    how: '<p>The court has 10 boxes. Each turn you aim for the next box.</p><ul><li><b>Toss:</b> stop the power meter so the stone lands inside your target box, not on a line. For a side-by-side box, point left or right first.</li><li><b>Hop:</b> tap each glowing box (or press Space) before the balance bar runs out. Skip the box with your stone!</li><li>On the way back, tap the stone to pick it up.</li><li>A miss or a wobble ends your turn. Next time you retry the same box.</li></ul><p>First to finish box 10 wins.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#8a8a8a"/><g stroke="#fff" stroke-width="2" fill="none"><rect x="66" y="78" width="28" height="18"/><rect x="66" y="60" width="28" height="18"/><rect x="52" y="42" width="28" height="18"/><rect x="80" y="42" width="28" height="18"/><rect x="66" y="24" width="28" height="18"/><path d="M58 24 Q80 0 102 24Z"/></g><g fill="#fff" font-family="sans-serif" font-size="10" text-anchor="middle"><text x="80" y="91">1</text><text x="80" y="73">2</text><text x="66" y="55">3</text><text x="94" y="55">4</text><text x="80" y="37">5</text></g><circle cx="94" cy="50" r="4" fill="#5a4a3a"/></svg>',
    start(stage, ui) {
      const LU = ui.players(LINEUP, '1-2');
      const [lvl, dif] = levelSel(ui, 'hopscotch', LU);
      const P = roster(ui, LU);
      P.forEach((p) => { p.box = 1; });
      const A = arena(stage, ui, 700, 760, 'Hopscotch court');
      const { ctx } = A;
      const actBtn = ui.button('Throw / hop (Space)', () => act(), 'big');
      ui.controls(actBtn, ...LU.el, dif);
      /* court: 1,2,3 single; 4|5; 6; 7|8; 9; 10 home */
      const BW = 110, BH = 70, CX = 350, Y0 = 690;
      const boxes = {};
      const put = (n, row, col) => { boxes[n] = { n, x: CX - BW / 2 + col * BW / (col === 0 ? 1 : 1), y: Y0 - (row + 1) * BH, w: BW, h: BH }; };
      put(1, 0, 0); put(2, 1, 0); put(3, 2, 0);
      boxes[4] = { n: 4, x: CX - BW, y: Y0 - 4 * BH, w: BW, h: BH }; boxes[5] = { n: 5, x: CX, y: Y0 - 4 * BH, w: BW, h: BH };
      put(6, 4, 0);
      boxes[7] = { n: 7, x: CX - BW, y: Y0 - 6 * BH, w: BW, h: BH }; boxes[8] = { n: 8, x: CX, y: Y0 - 6 * BH, w: BW, h: BH };
      put(9, 6, 0);
      boxes[10] = { n: 10, x: CX - BW, y: Y0 - 8 * BH - 20, w: BW * 2, h: BH + 20, home: true };
      const pairs = { 4: 5, 5: 4, 7: 8, 8: 7 };
      const ctr = (b) => [b.x + b.w / 2, b.y + b.h / 2];
      let cur = 0, phase = 'idle', meter = 0, mdir = 1, side = 0, stone = null, kid = { x: CX, y: Y0 + 40, s: 1 }, seq = [], si = 0, bal = 1, balRate = 0.006, msg = '', msgT = 0, resolveTurn = null, cpuT = 0, aimX = CX;
      A.cv.addEventListener('pointermove', (e) => { aimX = A.toG(e)[0]; });
      A.cv.addEventListener('pointerdown', (e) => { const [x, y] = A.toG(e); aimX = x; if (P[cur].cpu) return; if (phase === 'hop') { const b = Object.values(boxes).find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); hopTo(b ? b.n : -1, x, y); } else act(); });
      const kd = (e) => { if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); act(); } };
      document.addEventListener('keydown', kd);
      ui.onCleanup(() => document.removeEventListener('keydown', kd));
      function act() {
        if (P[cur].cpu && !act.auto) return;
        if (phase === 'aim') { phase = 'meter'; meter = 0; mdir = 1; side = aimX < CX ? 0 : 1; ui.status('Stop the meter to toss the stone!'); }
        else if (phase === 'meter') toss(meter);
        else if (phase === 'hop') hopTo(seq[si], null, null);
      }
      act.auto = false;
      function targetBox() { const n = P[cur].box; return boxes[n]; }
      function toss(pw) {
        phase = 'toss';
        const tb = targetBox();
        /* power maps to distance along the court; the exact spot lands with a little slide */
        const maxD = Y0 - (boxes[10].y);
        const dist = pw * maxD * 1.05 + (Math.random() - 0.5) * 14;
        const lx = tb.n === 10 ? CX : (pairs[tb.n] ? (side ? CX + BW / 2 : CX - BW / 2) : CX) + (Math.random() - 0.5) * 30;
        stone = { x: CX, y: Y0 + 30, tx: lx, ty: Y0 - dist, t: 0 };
        ui.sfx('whoosh');
      }
      function startHop() {
        const n = P[cur].box;
        /* 'p4' and 'p7' mean landing with both feet in a side-by-side pair; if the stone is in a pair, hop on one foot in the other box */
        const order = [1, 2, 3, 'p4', 6, 'p7', 9, 10];
        const fwd = order.map((k) => (k === 'p4' && pairs[n] && n < 6 ? pairs[n] : k === 'p7' && pairs[n] && n > 6 ? pairs[n] : k)).filter((k) => k !== n);
        const back = fwd.slice().reverse().filter((k) => k !== 10);
        const lo = (k) => (typeof k === 'string' ? +k.slice(1) : k);
        const before = back.findIndex((k) => lo(k) < n);
        const backPart = before < 0 ? back : back.slice(0, before);
        const rest = before < 0 ? [] : back.slice(before);
        seq = [...fwd, ...backPart, 'stone', ...rest, 'out'];
        si = 0; bal = 1; phase = 'hop';
        balRate = [0, 0.0085, 0.011, 0.014][LU.multi ? 2 : lvl] * (P[cur].cpu ? 1 : 1);
        ui.status(`${P[cur].cpu ? P[cur].name + ' is hopping...' : 'Hop! Tap each glowing box in order (or press Space). Do not step on the stone box.'}`);
      }
      function hopTo(n, x, y) {
        if (phase !== 'hop') return;
        const want = seq[si];
        const pairOf = (k) => (typeof k === 'string' ? [+k.slice(1), +k.slice(1) + 1] : null);
        const ok = n === want || (want === 'stone' && x !== null && Math.hypot(x - stone.x, y - stone.y) < 40) || (want === 'stone' && n === P[cur].box) || (want === 'out' && (n === -1 || n === 1)) || (pairOf(want) && pairOf(want).includes(n));
        if (x === null) { /* keyboard or auto: always the right box */ } else if (!ok) { fault(n === P[cur].box ? 'Stepped in the stone box!' : 'Wrong box! Lost balance.'); return; }
        ui.sfx(want === 'stone' ? 'coin' : 'step');
        if (want === 'stone') { stone = null; }
        else if (want === 'out') { kid = { x: CX, y: Y0 + 40, s: 1 }; }
        else { const pr = pairOf(want), b = boxes[pr ? pr[0] : want], [cx, cy] = ctr(b); kid = { x: pr ? CX : cx, y: cy, s: 1.25 }; }
        si++; bal = Math.min(1, bal + 0.55);
        if (si >= seq.length) {
          const p = P[cur];
          p.box++;
          msg = `Box ${p.box - 1} done!`; msgT = 60; ui.sfx('ladder');
          phase = 'idle';
          if (p.box > 10) { msg = 'Home!'; showScore(); return endTurn(true, true); }
          showScore();
          setTimeout(() => { if (ui.alive()) { phase = 'aim'; stone = null; ui.status(`${p.name}: great! Now aim for box ${p.box}.`); } }, 900);
        }
      }
      function fault(text) {
        phase = 'idle'; msg = 'Oops!'; msgT = 60; ui.sfx('invalid');
        ui.status(`${P[cur].name}: ${text}`);
        endTurn(false);
      }
      function endTurn(ok, won) {
        stone = null;
        setTimeout(() => { const r = resolveTurn; resolveTurn = null; r && r(won); }, 1300);
        void ok;
      }
      function step() {
        if (msgT > 0) msgT--;
        if (kid.s > 1) kid.s = Math.max(1, kid.s - 0.02);
        const p = P[cur];
        if (phase === 'meter') { meter += mdir * 0.009; if (meter > 1) { meter = 1; mdir = -1; } if (meter < 0) { meter = 0; mdir = 1; } }
        if (phase === 'toss' && stone) {
          stone.t += 0.035;
          const k = Math.min(1, stone.t);
          stone.x = CX + (stone.tx - CX) * k; stone.y = Y0 + 30 + (stone.ty - Y0 - 30) * k;
          stone.z = Math.sin(k * Math.PI) * 60;
          if (k >= 1) {
            stone.z = 0; ui.sfx('thud');
            const tb = targetBox(), m = 3;
            const inside = stone.x > tb.x + m && stone.x < tb.x + tb.w - m && stone.y > tb.y + m && stone.y < tb.y + tb.h - m;
            if (inside) { msg = 'In!'; msgT = 40; phase = 'idle'; setTimeout(() => { if (ui.alive()) startHop(); }, 700); }
            else fault(`The stone missed box ${tb.n}.`);
          }
        }
        if (phase === 'hop') {
          bal -= balRate;
          if (bal <= 0) fault('Lost balance!');
          if (p.cpu && ++cpuT > [0, 36, 30, 24][lvl]) { cpuT = 0; if (Math.random() < [0, 0.035, 0.02, 0.01][lvl]) fault('Lost balance!'); else hopTo(seq[si], null, null); }
        }
        if (p.cpu && (phase === 'aim' || phase === 'meter')) {
          if (phase === 'aim' && ++cpuT > 40) { cpuT = 0; aimX = CX + (pairs[p.box] ? (p.box % 2 ? 40 : -40) : 0); act.auto = true; act(); act.auto = false; }
          if (phase === 'meter') {
            const tb = targetBox(), maxD = Y0 - boxes[10].y, ideal = (Y0 - (tb.y + tb.h / 2)) / (maxD * 1.05);
            const err = (Math.random() - 0.5) * [0, 0.09, 0.05, 0.025][lvl];
            if (Math.abs(meter - (ideal + err)) < 0.012) { act.auto = true; act(); act.auto = false; }
          }
        }
      }
      function paintBG(c) {
        const pg = c.createRadialGradient(350, 420, 80, 350, 420, 560); pg.addColorStop(0, '#9a9690'); pg.addColorStop(1, '#5e5a55'); c.fillStyle = pg; c.fillRect(0, 0, 700, 760);
        c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2; for (let k = 0; k < 7; k++) { c.beginPath(); const x0 = Math.random() * 700, y0 = Math.random() * 760; c.moveTo(x0, y0); c.lineTo(x0 + 30 - Math.random() * 60, y0 + 40); c.lineTo(x0 + 50 - Math.random() * 100, y0 + 70); c.stroke(); }
        [['#ffb000', 90, 120], ['#ff7ab8', 600, 650], ['#7fe0d6', 610, 200], ['#ffd23f', 80, 560]].forEach(([col, x, y]) => { c.strokeStyle = col; c.globalAlpha = 0.75; c.lineWidth = 4; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); } c.stroke(); c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); c.globalAlpha = 1; });
        for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(${rnd(2) ? 255 : 0},${rnd(2) ? 255 : 0},${rnd(2) ? 255 : 0},.06)`; c.fillRect(Math.random() * 700, Math.random() * 760, 2, 2); }
        c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 5; c.lineCap = 'round';
        c.font = '400 34px "Yatra One",serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.85)';
        Object.values(boxes).forEach((b) => {
          if (b.home) { c.beginPath(); c.moveTo(b.x, b.y + b.h); c.lineTo(b.x, b.y + 30); c.quadraticCurveTo(b.x + b.w / 2, b.y - 50, b.x + b.w, b.y + 30); c.lineTo(b.x + b.w, b.y + b.h); c.stroke(); }
          else c.strokeRect(b.x, b.y, b.w, b.h);
          c.fillStyle = ['#ffd23f', '#ff9a8a', '#9fe6ff', '#b8f08a', '#ffc4e6'][b.n % 5]; c.fillText(b.home ? '10 Home' : String(b.n), b.x + b.w / 2, b.y + b.h / 2 + 12);
        });
        c.beginPath(); c.moveTo(CX - 90, Y0 + 14); c.lineTo(CX + 90, Y0 + 14); c.stroke();
      }
      function draw() {
        A.cached(paintBG);
        A.begin();
        const tb = targetBox();
        if (tb && (phase === 'aim' || phase === 'meter' || phase === 'toss')) {
          ctx.fillStyle = 'rgba(255,210,63,.28)'; ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
          if (pairs[tb.n] && phase === 'aim') { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(aimX < CX ? CX - BW : CX, tb.y, BW, tb.h); }
        }
        if (phase === 'hop' && seq[si] !== 'stone' && seq[si] !== 'out') { const w = seq[si], pr = typeof w === 'string', b = boxes[pr ? +w.slice(1) : w]; ctx.fillStyle = 'rgba(127,224,214,.4)'; ctx.fillRect(pr ? CX - BW : b.x, b.y, pr ? BW * 2 : b.w, b.h); }
        if (stone) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(stone.x + 3, stone.y + 4, 13, 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#5a4a3a'; ctx.beginPath(); ctx.ellipse(stone.x, stone.y - (stone.z || 0), 13, 9, 0.3, 0, 7); ctx.fill(); ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 2; ctx.stroke(); if (phase === 'hop' && seq[si] === 'stone') { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(stone.x, stone.y, 22, 0, 7); ctx.stroke(); } }
        /* the kid seen from above */
        ctx.save(); ctx.translate(kid.x, kid.y); ctx.scale(kid.s, kid.s);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(4, 6, 20, 14, 0, 0, 7); ctx.fill();
        ctx.fillStyle = P[cur].color; ctx.beginPath(); ctx.ellipse(0, 0, 20, 13, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.arc(0, -2, 10, 0, 7); ctx.fill(); ctx.fillStyle = '#e8412b'; ctx.beginPath(); ctx.arc(0, -10, 4, 0, 7); ctx.fill();
        ctx.restore();
        if (phase === 'meter') {
          const x = 560, y = 120, h = 420;
          ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x - 8, y - 8, 46, h + 16);
          const gr = ctx.createLinearGradient(0, y + h, 0, y); gr.addColorStop(0, '#2e9e4f'); gr.addColorStop(0.6, '#ffb000'); gr.addColorStop(1, '#e8412b'); ctx.fillStyle = gr; ctx.fillRect(x, y, 30, h);
          const tb2 = targetBox(), maxD = Y0 - boxes[10].y, lo = (Y0 - (tb2.y + tb2.h)) / (maxD * 1.05), hi = (Y0 - tb2.y) / (maxD * 1.05);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x - 4, y + h - hi * h, 38, (hi - lo) * h);
          ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, y + h - meter * h - 3, 42, 6);
        }
        if (phase === 'hop') { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(40, 30, 200, 22); ctx.fillStyle = bal < 0.3 ? '#e8412b' : '#2e9e4f'; ctx.fillRect(44, 34, 192 * Math.max(0, bal), 14); ctx.fillStyle = '#fff'; ctx.font = '700 14px Hind,sans-serif'; ctx.textAlign = 'left'; ctx.fillText('BALANCE', 44, 72); }
        if (msgT > 0) A.big(msg, msg === 'Oops!' ? '#ff6b57' : '#ffd23f', Math.min(1, msgT / 20));
        A.end();
      }
      const showScore = () => ui.turn(P.map((p, i) => pl(i === cur, p.color, `${p.name}: box ${Math.min(10, p.box)}${p.box > 10 ? ' done' : ''}`)).join(''));
      async function loop() {
        A.run(step, draw);
        for (let round = 0; round < 60; round++) {
          for (cur = 0; cur < P.length; cur++) {
            const p = P[cur];
            showScore();
            ui.banner(`${p.name}: box ${p.box}`, p.color);
            actBtn.disabled = p.cpu;
            phase = 'aim'; cpuT = 0; kid = { x: CX, y: Y0 + 40, s: 1 };
            ui.status(p.cpu ? `${p.name} is aiming at box ${p.box}...` : `${LU.multi ? p.name + ': ' : ''}Toss the stone into box ${p.box}. ${pairs[p.box] ? 'Point left or right, then ' : ''}press the button, Space or tap to start the meter.`);
            const won = await new Promise((r) => { resolveTurn = r; });
            if (won) {
              phase = 'over';
              if (LU.multi) ui.end(`${p.name} wins!`, `${p.name} hopped all the way home.`, 'x');
              else ui.end(p.cpu ? 'The computer wins' : 'You win!', p.cpu ? 'The computer finished all ten boxes first.' : 'You hopped all ten boxes!');
              return;
            }
          }
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });
})();
