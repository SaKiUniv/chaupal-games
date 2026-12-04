/* Cricket games: Hand Cricket (odd-even toss, finger runs) and Box Cricket (arcade batting in a walled gully box) */
(() => {
  const { register, store, rnd, esc } = CH;
  const pl = (on, color, text) => `<span class="pl${on ? ' on' : ''}"><span class="dot" style="background:${color}"></span>${text}</span>`;

  /* ---------- Hand Cricket ---------- */
  /* an original drawn hand showing n fingers (6 = thumbs up) */
  function handSVG(n, skin, flip) {
    const fingers = n === 6 ? [] : [0, 1, 2, 3].slice(0, Math.min(4, n));
    const thumb = n === 5 || n === 6;
    const fx = [22, 38, 54, 70];
    const parts = [0, 1, 2, 3].map((k) => fingers.includes(k)
      ? `<rect x="${fx[k] - 7}" y="${8 + (k === 1 || k === 2 ? 0 : 8)}" width="14" height="${54 - (k === 1 || k === 2 ? 0 : 8)}" rx="7" fill="${skin}" stroke="#5a3418" stroke-width="2.5"/>`
      : `<rect x="${fx[k] - 7}" y="50" width="14" height="20" rx="7" fill="${skin}" stroke="#5a3418" stroke-width="2.5"/>`).join('');
    const th = n === 6 ? `<rect x="80" y="2" width="15" height="52" rx="7.5" fill="${skin}" stroke="#5a3418" stroke-width="2.5"/>` : thumb ? `<rect x="78" y="40" width="34" height="15" rx="7.5" fill="${skin}" stroke="#5a3418" stroke-width="2.5" transform="rotate(-35 80 50)"/>` : `<rect x="70" y="62" width="26" height="15" rx="7.5" fill="${skin}" stroke="#5a3418" stroke-width="2.5" transform="rotate(-15 75 70)"/>`;
    return `<svg viewBox="-4 -4 124 150" class="hand-svg" style="${flip ? 'transform:scaleY(-1)' : ''}"><path d="M10 64 Q10 52 22 52 L76 52 Q90 52 90 66 L90 104 Q90 128 64 130 L36 130 Q10 128 10 104 Z" fill="${skin}" stroke="#5a3418" stroke-width="2.5"/>${parts}${th}<rect x="20" y="128" width="62" height="18" rx="4" fill="${flip ? '#2f6fd6' : '#e8412b'}"/></svg>`;
  }
  const hcSeries = {};
  register({
    id: 'hand-cricket', name: 'Hand Cricket', cat: 'street', region: 'The finger cricket of every Indian school bench', aka: 'odd eve finger cricket hand game',
    blurb: 'Odd or even toss, then flash fingers to score runs. Same number means OUT!',
    how: '<p>Win the <b>odd or even toss</b>, then choose to bat or bowl.</p><ul><li>Each ball, both players show a number from 1 to 6 (six is a thumbs up).</li><li>The batter scores the number they showed.</li><li>If both show the <b>same number</b>, the batter is <b>OUT</b>.</li><li>The second batter chases the first score. Beat it to win.</li></ul><p>Press keys 1 to 6 or tap the buttons. On Hard the computer learns your habits!</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#2f78ad"/><g transform="translate(20 18) scale(.5)">' + '<path d="M10 64 Q10 52 22 52 L76 52 Q90 52 90 66 L90 104 Q90 128 64 130 L36 130 Q10 128 10 104 Z" fill="#e0a878" stroke="#5a3418" stroke-width="3"/><rect x="15" y="16" width="14" height="46" rx="7" fill="#e0a878" stroke="#5a3418" stroke-width="3"/><rect x="31" y="8" width="14" height="54" rx="7" fill="#e0a878" stroke="#5a3418" stroke-width="3"/><rect x="47" y="50" width="14" height="20" rx="7" fill="#e0a878" stroke="#5a3418" stroke-width="3"/><rect x="63" y="50" width="14" height="20" rx="7" fill="#e0a878" stroke="#5a3418" stroke-width="3"/>' + '</g><g transform="translate(140 82) scale(-.5 -.5)"><path d="M10 64 Q10 52 22 52 L76 52 Q90 52 90 66 L90 104 Q90 128 64 130 L36 130 Q10 128 10 104 Z" fill="#c68642" stroke="#5a3418" stroke-width="3"/><rect x="80" y="2" width="15" height="52" rx="7.5" fill="#c68642" stroke="#5a3418" stroke-width="3"/></g><text x="80" y="58" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="20" fill="#ffb000">VS</text></svg>',
    start(stage, ui) {
      const VS = ui.versus();
      const lvl = +store.get('hand-cricket-lvl', 2);
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('hand-cricket-lvl', +v); CH.restart(false); });
      dif.hidden = VS.human;
      const wk = +store.get('hand-cricket-wk', 1);
      const wsel = ui.select('Wickets', [[1, '1 wicket'], [2, '2 wickets'], [3, '3 wickets']], wk, (v) => { store.set('hand-cricket-wk', +v); CH.restart(false); });
      const NM = VS.human ? [esc(ui.name(0, 'Player 1')), esc(ui.name(1, 'Player 2'))] : ['You', 'Computer'];
      const SK = ['#e0a878', '#c68642'];
      const arena = ui.html('div', '', 'hc');
      arena.innerHTML = `<div class="hc-side"><b>${NM[1]}</b><div class="hc-hand" data-h="1">${handSVG(0, SK[1], true)}</div><span class="hc-pick" data-p="1"></span></div><div class="hc-mid"><div class="hc-score"></div><div class="hc-balls"></div></div><div class="hc-side"><span class="hc-pick" data-p="0"></span><div class="hc-hand" data-h="0">${handSVG(0, SK[0], false)}</div><b>${NM[0]}</b></div>`;
      stage.appendChild(arena);
      const pad = ui.html('div', '', 'hcpad');
      const btns = [1, 2, 3, 4, 5, 6].map((n) => { const b = ui.button(`<span>${n}</span>`, () => pick && pick(n), 'big'); pad.appendChild(b); return b; });
      const choice = ui.html('div', '', 'hcchoice');
      ui.controls(pad, choice, ...VS.el, wsel, dif);
      let pick = null;
      const setPad = (on) => btns.forEach((b) => { b.disabled = !on; });
      setPad(false);
      const ask = (who) => new Promise((r) => { pick = (n) => { pick = null; setPad(false); r(n); }; setPad(true); void who; });
      const askChoice = (opts) => new Promise((r) => { choice.innerHTML = ''; opts.forEach(([v, l]) => choice.appendChild(ui.button(l, () => { choice.innerHTML = ''; r(v); }, 'alt'))); });
      const S = hcSeries[VS.human ? 'h' : 'c'] || (hcSeries[VS.human ? 'h' : 'c'] = [0, 0]);
      /* adaptive computer: counts what the player picks, overall and after each number */
      const freq = store.get('hc-habits', { all: [0, 1, 1, 1, 1, 1, 1], after: {} });
      const learn = (prev, n) => { freq.all[n]++; const a = freq.after[prev] || (freq.after[prev] = [0, 1, 1, 1, 1, 1, 1]); a[n]++; store.set('hc-habits', freq); };
      const predict = (prev) => { const a = freq.after[prev] || freq.all; const w = [1, 2, 3, 4, 5, 6].map((n) => a[n] + freq.all[n] * 0.3); return w; };
      const wpick = (w) => { const t = w.reduce((x, y) => x + y, 0); let r = Math.random() * t; for (let i = 0; i < 6; i++) { r -= w[i]; if (r <= 0) return i + 1; } return 6; };
      let lastHuman = 0;
      function cpuPick(batting) {
        if (lvl === 1) return 1 + rnd(6);
        const w = predict(lastHuman);
        if (!batting) return lvl === 3 ? wpick(w.map((x) => x * x)) : wpick(w);
        const inv = w.map((x, i) => (1 / x) * (lvl === 3 ? (i + 2) : 3));
        return wpick(inv);
      }
      const inn = [{ bat: 0, runs: 0, wk: 0, balls: [] }, { bat: 1, runs: 0, wk: 0, balls: [] }];
      let cur = 0;
      const scoreEl = arena.querySelector('.hc-score'), ballsEl = arena.querySelector('.hc-balls');
      function board() {
        const I = inn[cur];
        scoreEl.innerHTML = `<small>${NM[I.bat]} batting</small><b>${I.runs}/${I.wk}</b>${cur === 1 ? `<small>Target ${inn[0].runs + 1} &middot; need ${Math.max(0, inn[0].runs + 1 - I.runs)}</small>` : `<small>${I.balls.length} balls</small>`}`;
        ballsEl.innerHTML = I.balls.slice(-8).map((x) => `<i class="${x === 'W' ? 'w' : x >= 4 ? 'b' : ''}">${x}</i>`).join('');
        ui.turn(pl(I.bat === 0, '#e8412b', `${NM[0]}${cur === 0 && inn[0].bat === 0 || cur === 1 && inn[1].bat === 0 ? ' (bat)' : ' (bowl)'}`) + pl(I.bat === 1, '#2f6fd6', `${NM[1]}${I.bat === 1 ? ' (bat)' : ' (bowl)'}`) + `<span class="pl">Series ${S[0]}-${S[1]}</span>`);
      }
      async function shake(a, b) {
        const hs = arena.querySelectorAll('.hc-hand');
        arena.querySelectorAll('.hc-pick').forEach((e) => { e.textContent = ''; });
        hs[0].innerHTML = handSVG(0, SK[1], true); hs[1].innerHTML = handSVG(0, SK[0], false);
        if (!CH.reduced()) { hs.forEach((h) => { h.classList.remove('shake3'); void h.offsetWidth; h.classList.add('shake3'); }); }
        for (let k = 0; k < 3; k++) { ui.sfx('thud', 0.6); await ui.wait(220); }
        hs[0].innerHTML = handSVG(b, SK[1], true); hs[1].innerHTML = handSVG(a, SK[0], false);
        arena.querySelector('[data-p="0"]').textContent = a; arena.querySelector('[data-p="1"]').textContent = b;
      }
      async function getPicks(prompt0, prompt1, cpuBatting) {
        let a, b;
        if (VS.human) {
          ui.status(`${NM[0]}: ${prompt0} (hidden). Keys 1 to 6 work too.`);
          a = await ask(0);
          ui.sfx('click');
          ui.status(`${NM[0]} has chosen. ${NM[1]}: ${prompt1}.`);
          b = await ask(1);
        } else {
          ui.status(prompt0[0].toUpperCase() + prompt0.slice(1) + '.');
          a = await ask(0);
          b = cpuPick(cpuBatting);
          learn(lastHuman, a); lastHuman = a;
        }
        await shake(a, b);
        return [a, b];
      }
      const onKey = (e) => { if (pick && /^[1-6]$/.test(e.key) && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); pick(+e.key); } };
      document.addEventListener('keydown', onKey);
      ui.onCleanup(() => document.removeEventListener('keydown', onKey));
      async function loop() {
        board();
        /* toss */
        ui.status(`Toss: ${NM[0]}, call odd or even.`);
        const call = await askChoice([['odd', 'Odd'], ['even', 'Even']]);
        const [a, b] = await getPicks('pick a number for the toss', 'pick a number for the toss', false);
        const sum = a + b, won = (sum % 2 === 1) === (call === 'odd') ? 0 : 1;
        ui.status(`${a} + ${b} = ${sum}, ${sum % 2 ? 'odd' : 'even'}. ${NM[won]} won the toss!`);
        ui.sfx('coin');
        await ui.wait(900);
        let batFirst;
        if (won === 0 || VS.human) {
          ui.status(`${NM[won]}: bat or bowl first?`);
          const c = await askChoice([['bat', 'Bat first'], ['bowl', 'Bowl first']]);
          batFirst = c === 'bat' ? won : 1 - won;
        } else { batFirst = Math.random() < 0.6 ? 1 : 0; ui.status(`The computer chooses to ${batFirst === 1 ? 'bat' : 'bowl'} first.`); await ui.wait(900); }
        inn[0].bat = batFirst; inn[1].bat = 1 - batFirst;
        for (cur = 0; cur < 2; cur++) {
          const I = inn[cur];
          board();
          ui.banner(`${NM[I.bat]} to bat`, I.bat ? '#2f6fd6' : '#e8412b');
          await ui.wait(900);
          while (I.wk < wk) {
            if (cur === 1 && I.runs > inn[0].runs) break;
            const batIsP0 = I.bat === 0;
            const [x, y] = await getPicks(batIsP0 ? 'pick your runs' : 'bowl: pick a number to match the batter', batIsP0 ? 'bowl: pick a number to match the batter' : 'pick your runs', !batIsP0);
            const batN = batIsP0 ? x : y;
            if (x === y) {
              I.wk++; I.balls.push('W'); ui.sfx('capture'); ui.status(`Both showed ${x}. <b>OUT!</b>`);
              arena.classList.add('out'); setTimeout(() => arena.classList.remove('out'), 700);
            } else {
              I.runs += batN; I.balls.push(batN);
              ui.sfx(batN >= 4 ? 'cheer' : 'bat');
              ui.status(`${NM[I.bat]} ${VS.human || I.bat === 1 ? 'scores' : 'score'} ${batN}${batN === 6 ? '. Six!' : batN === 4 ? '. Four!' : '.'}`);
            }
            board();
            await ui.wait(650);
          }
          if (cur === 0) { ui.status(`Innings over: ${NM[I.bat]} made ${I.runs}. ${NM[inn[1].bat]} needs ${I.runs + 1} to win.`); await ui.wait(1400); }
        }
        cur = 1;
        const r0 = inn[0].runs, r1 = inn[1].runs;
        const winner = r1 > r0 ? inn[1].bat : r1 < r0 ? inn[0].bat : -1;
        if (winner >= 0) S[winner]++;
        board();
        const msg = `${NM[inn[0].bat]} ${r0}/${inn[0].wk}, ${NM[inn[1].bat]} ${r1}/${inn[1].wk}.`;
        if (winner < 0) ui.end('A tie!', msg, VS.human ? 'x' : 'd');
        else if (VS.human) ui.end(`${NM[winner]} wins!`, msg, 'x');
        else ui.end(winner === 0 ? 'You win!' : 'The computer wins', msg);
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Box Cricket ---------- */
  const BW = 900, BH = 720, BAT = { x: 450, y: 600 }, BOWL = { x: 450, y: 190 }, WALL = 26;
  register({
    id: 'box-cricket', name: 'Box Cricket', cat: 'street', region: 'Gully cricket inside a walled box, as played in apartment courts and turf boxes', aka: 'gully cricket street cricket tennis ball turf',
    blurb: 'Time your shot, aim for the gaps, and clear the box wall for six.',
    how: '<p>You bat in a walled box. The bowler runs in and the ball comes down the pitch.</p><ul><li><b>Point</b> where you want to hit, then <b>click or tap</b> (or press Space) as the ball reaches the bat.</li><li>Good timing lofts the ball. Hit the wall along the ground for <b>4</b>, or clear the wall in the air for <b>6</b>.</li><li>Fielders catch lofted shots and stop ground shots. Miss a straight ball and you are bowled.</li><li>Two overs and three wickets per innings.</li></ul>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#2f78ad"/><rect x="12" y="8" width="136" height="84" rx="6" fill="#3f9a4a" stroke="#c8b27a" stroke-width="5"/><path d="M12 30h136M12 52h136M12 74h136" stroke="#4aa857" stroke-width="10"/><rect x="72" y="22" width="16" height="58" fill="#d9b77a"/><circle cx="80" cy="72" r="5" fill="#fff" stroke="#e8412b" stroke-width="2"/><rect x="83" y="60" width="4" height="16" rx="2" fill="#7a4a1a" transform="rotate(30 85 68)"/><circle cx="112" cy="40" r="3.5" fill="#e9f542"/><path d="M88 66 Q100 50 112 40" stroke="#fff" stroke-dasharray="3 3" fill="none"/><circle cx="40" cy="40" r="5" fill="#2f6fd6"/><circle cx="124" cy="70" r="5" fill="#2f6fd6"/><circle cx="60" cy="20" r="5" fill="#2f6fd6"/></svg>',
    start(stage, ui) {
      const LU = ui.players([['1-2', 'You vs computer'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players']], '1-2');
      const lvl = +store.get('box-cricket-lvl', 2);
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('box-cricket-lvl', +v); CH.restart(false); });
      dif.hidden = LU.multi;
      const ov = +store.get('box-cricket-ov', 2);
      const osel = ui.select('Overs', [[1, '1 over'], [2, '2 overs'], [3, '3 overs']], ov, (v) => { store.set('box-cricket-ov', +v); CH.restart(false); });
      const COLS = ['#e8412b', '#2f6fd6', '#2e9e4f', '#9b3fd1'];
      const T = Array.from({ length: LU.total }, (_, i) => ({ name: LU.multi ? esc(ui.name(i, ['Red', 'Blue', 'Green', 'Purple'][i])) : i ? 'Computer' : 'You', cpu: i >= LU.humans, color: COLS[i], runs: 0, wk: 0, balls: 0, log: [] }));
      const order = LU.multi ? T.map((_, i) => i) : [1, 0];
      const cv = document.createElement('canvas');
      cv.className = 'bc-canvas';
      cv.setAttribute('aria-label', 'Box cricket ground');
      stage.appendChild(cv);
      const ctx = cv.getContext('2d');
      let sc = 1;
      const fit = () => { const w = cv.clientWidth || 800; const d = Math.min(2, window.devicePixelRatio || 1); cv.width = w * d; cv.height = w * d * (BH / BW); sc = cv.width / BW; ground = null; };
      let ground = null;
      const ro = new ResizeObserver(() => fit()); ro.observe(cv); fit();
      const swingBtn = ui.button('Swing (Space)', () => swing(aimX, aimY), 'big');
      ui.controls(swingBtn, ...LU.el, osel, dif);
      const fielders = [[170, 150], [730, 150], [130, 420], [770, 420], [250, 660], [660, 660], [450, 90]].map(([x, y]) => ({ x, y, hx: x, hy: y }));
      let ball = null, phase = 'idle', bt = 0, swingT = -1, aimX = 450, aimY = 300, batAng = 0.4, bowlerY = 70, msg = '', msgT = 0, cur = 0, delivery = null, resolveBall = null;
      function paintGround() {
        const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
        const g = c.getContext('2d'); g.scale(sc, sc);
        g.fillStyle = '#c8b27a'; g.fillRect(0, 0, BW, BH);
        g.fillStyle = '#8a6a3a'; for (let x = 0; x < BW; x += 40) { g.fillRect(x, 0, 2, WALL); g.fillRect(x, BH - WALL, 2, WALL); }
        for (let y = 0; y < BH; y += 40) { g.fillRect(0, y, WALL, 2); g.fillRect(BW - WALL, y, WALL, 2); }
        for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#3f9a4a' : '#45a551'; g.fillRect(WALL, WALL + i * (BH - 2 * WALL) / 12, BW - 2 * WALL, (BH - 2 * WALL) / 12 + 1); }
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 6; g.strokeRect(WALL + 3, WALL + 3, BW - 2 * WALL - 6, BH - 2 * WALL - 6);
        g.fillStyle = '#d9b77a'; g.fillRect(400, 150, 100, 490);
        g.fillStyle = 'rgba(120,80,30,.25)'; for (let i = 0; i < 60; i++) g.fillRect(400 + Math.random() * 100, 150 + Math.random() * 490, 3, 2);
        g.strokeStyle = '#fff'; g.lineWidth = 3;
        [[190, 170], [590, 610]].forEach(([y1, y2]) => { g.beginPath(); g.moveTo(385, y1); g.lineTo(515, y1); g.stroke(); void y2; });
        g.beginPath(); g.moveTo(385, 580); g.lineTo(515, 580); g.stroke();
        g.fillStyle = '#f3e6c8'; [[438, 160], [438, 618]].forEach(([x, y]) => { for (let k = 0; k < 3; k++) g.fillRect(x + k * 10, y, 5, 14); });
        g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '700 22px Hind,sans-serif'; g.textAlign = 'center';
        g.fillText('SIX over the wall', 450, 52);
        return c;
      }
      function person(x, y, col, r = 15) {
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, r, r * 0.7, 0, 0, 7); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.75, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.arc(x, y - 2, r * 0.5, 0, 7); ctx.fill();
      }
      function draw() {
        if (!ground) ground = paintGround();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(ground, 0, 0);
        ctx.save(); ctx.scale(sc, sc);
        const fc = T[order[cur]].color === '#2f6fd6' ? '#e8412b' : '#2f6fd6';
        fielders.forEach((f) => person(f.x, f.y, fc));
        person(450, bowlerY, fc, 17);
        /* batsman with bat */
        const bat = T[order[cur]];
        person(BAT.x - 22, BAT.y + 6, bat.color, 18);
        ctx.save(); ctx.translate(BAT.x - 10, BAT.y); ctx.rotate(-batAng);
        ctx.fillStyle = '#b07a3a'; ctx.fillRect(-4, -6, 8, 18); ctx.fillStyle = '#e8c48a'; ctx.fillRect(-7, -56, 14, 52); ctx.restore();
        /* aim marker */
        if (phase === 'bowl' && !bat.cpu) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(BAT.x, BAT.y - 10); ctx.lineTo(aimX, aimY); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(aimX, aimY, 12, 0, 7); ctx.stroke(); }
        if (ball) {
          ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(ball.x + ball.z * 0.6, ball.y + ball.z * 0.8, 7, 5, 0, 0, 7); ctx.fill();
          const r = 7 + ball.z * 0.08;
          ctx.fillStyle = '#e9f542'; ctx.beginPath(); ctx.arc(ball.x, ball.y - ball.z, r, 0, 7); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - ball.z, r * 0.7, -1, 1); ctx.stroke();
        }
        if (msg && msgT > 0) {
          ctx.globalAlpha = Math.min(1, msgT / 20);
          ctx.font = '400 64px "Yatra One",serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(msg, 450, 360); ctx.fillStyle = msg === 'OUT!' ? '#ff6b57' : '#ffd23f'; ctx.fillText(msg, 450, 360);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
      const toG = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * BW, ((e.clientY - r.top) / r.height) * BH]; };
      cv.addEventListener('pointermove', (e) => { [aimX, aimY] = toG(e); });
      cv.addEventListener('pointerdown', (e) => { [aimX, aimY] = toG(e); swing(aimX, aimY); });
      const onKey = (e) => { if (e.code === 'Space' && phase === 'bowl' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); swing(aimX, aimY); } };
      document.addEventListener('keydown', onKey);
      ui.onCleanup(() => { document.removeEventListener('keydown', onKey); ro.disconnect(); });
      function swing(ax, ay) {
        if (phase !== 'bowl' || swingT >= 0 || T[order[cur]].cpu) return;
        swingT = bt; ui.sfx('whoosh');
        delivery.aim = Math.atan2(ay - BAT.y, ax - BAT.x);
      }
      /* the delivery: progress p from 0 (release) to 1 (at the bat) */
      function newDelivery() {
        const speed = [0, 0.0105, 0.0125, 0.0145][LU.multi ? 2 : lvl] * (0.9 + Math.random() * 0.25);
        const line = (Math.random() - 0.5) * 70, len = 0.55 + Math.random() * 0.3;
        return { speed, line, len, aim: -Math.PI / 2 };
      }
      function cpuAim() {
        let best = -Math.PI / 2, bv = -1;
        for (let k = 0; k < 24; k++) {
          const a = -Math.PI + 0.25 + (k / 23) * (Math.PI - 0.5);
          const gap = Math.min(...fielders.map((f) => { const fa = Math.atan2(f.y - BAT.y, f.x - BAT.x); return Math.abs(fa - a); }));
          if (gap > bv) { bv = gap; best = a; }
        }
        return best + (Math.random() - 0.5) * 0.25;
      }
      function step() {
        if (phase === 'bowl') {
          bt += delivery.speed;
          cv.dataset.p = bt.toFixed(3);
          bowlerY = Math.min(170, 70 + bt * 300);
          const p = Math.min(1.25, bt);
          const x = BOWL.x + delivery.line * p, y = BOWL.y + (BAT.y - BOWL.y) * p;
          const z = p < delivery.len ? 40 * (1 - p / delivery.len) : 26 * Math.sin(((p - delivery.len) / (1 - delivery.len)) * Math.PI * 0.5);
          ball = { x, y, z: Math.max(0, z) };
          if (Math.abs(p - delivery.len) < delivery.speed) ui.sfx('thud', 0.3);
          const bat = T[order[cur]];
          if (bat.cpu && swingT < 0) {
            const miss = Math.random() < [0, 0.16, 0.12, 0.08][lvl];
            const err = (Math.random() - 0.5) * [0, 0.22, 0.16, 0.11][lvl];
            if (!miss && bt >= 1 + err) { swingT = bt; delivery.aim = cpuAim(); ui.sfx('whoosh'); }
          }
          if (swingT >= 0) batAng = Math.max(-1.6, 0.4 - (bt - swingT) * 40);
          if (swingT >= 0 && !delivery.hit) {
            const dt = swingT - 1;
            if (Math.abs(dt) < 0.12 && bt >= swingT) {
              const q = 1 - Math.abs(dt) / 0.12;
              let a = delivery.aim + dt * 2.6 + (Math.random() - 0.5) * (1 - q) * 0.8;
              a = Math.max(-Math.PI + 0.12, Math.min(-0.12, a));
              const sp = 4 + q * q * 12;
              delivery.hit = true;
              ball = { x: BAT.x, y: BAT.y - 10, z: 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: q > 0.55 ? 2 + q * 4 : 0.6, d: 0 };
              phase = 'hit'; ui.sfx('bat');
            }
          }
          if (phase === 'bowl' && bt > 1.22) {
            const stumps = Math.abs(delivery.line * 1.0) < 26;
            ball = null; phase = 'done';
            finishBall(stumps ? 'bowled' : 'dot');
          }
        } else if (phase === 'hit') {
          const b = ball;
          b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vz -= 0.18; b.d += Math.hypot(b.vx, b.vy);
          if (b.z <= 0) { if (b.vz < -1.2) { b.vz = -b.vz * 0.35; ui.sfx('thud', 0.25); } else b.vz = 0; b.z = 0; b.vx *= 0.975; b.vy *= 0.975; }
          /* fielders chase */
          const near = fielders.slice().sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 2);
          near.forEach((f) => { const dx = b.x - f.x, dy = b.y - f.y, dd = Math.hypot(dx, dy) || 1; f.x += (dx / dd) * 2.2; f.y += (dy / dd) * 2.2; });
          for (const f of near) {
            const dd = Math.hypot(f.x - b.x, f.y - b.y);
            if (b.z > 0.5 && b.z < 20 && dd < 20 && b.vz !== 0) { phase = 'done'; return finishBall(Math.random() < 0.88 ? 'caught' : 'drop'); }
            if (b.z < 6 && dd < 16) { phase = 'done'; return finishBall('fielded', b.d); }
          }
          if (b.x < WALL || b.x > BW - WALL || b.y < WALL || b.y > BH - WALL) { phase = 'done'; return finishBall(b.z > 14 ? 'six' : 'four'); }
          if (Math.hypot(b.vx, b.vy) < 0.35) { phase = 'done'; return finishBall('stopped', b.d); }
        }
      }
      function finishBall(kind, dist = 0) {
        const bat = T[order[cur]];
        let runs = 0, out = false, text;
        if (kind === 'bowled') { out = true; text = 'Bowled! The ball hit the stumps.'; msg = 'OUT!'; ui.sfx('capture'); }
        else if (kind === 'caught') { out = true; text = 'Caught! A fielder took it in the air.'; msg = 'OUT!'; ui.sfx('capture'); }
        else if (kind === 'six') { runs = 6; text = 'Over the wall. SIX!'; msg = 'SIX!'; ui.sfx('cheer'); }
        else if (kind === 'four') { runs = 4; text = 'Into the wall. FOUR!'; msg = 'FOUR!'; ui.sfx('cheer'); }
        else if (kind === 'dot') { text = 'Missed, but it went past the stumps. Dot ball.'; msg = '';  ui.sfx('thud', 0.3); }
        else { runs = dist > 330 ? 2 : dist > 120 ? 1 : 0; text = kind === 'drop' ? `Dropped catch! ${runs || 1} run${runs > 1 ? 's' : ''}.` : runs ? `${runs} run${runs > 1 ? 's' : ''}.` : 'Fielded. No run.'; if (kind === 'drop') runs = Math.max(1, runs); msg = runs ? String(runs) : ''; ui.sfx(runs ? 'step' : 'thud', 0.5); }
        bat.runs += runs; bat.balls++; if (out) bat.wk++;
        bat.log.push(out ? 'W' : runs);
        msgT = msg ? 60 : 0;
        ui.status(`${bat.name}: ${text}`);
        showScore();
        const r = resolveBall; resolveBall = null; if (r) r();
      }
      const target = () => (!LU.multi && cur === 1 ? T[order[0]].runs + 1 : 0);
      function showScore() {
        const bat = T[order[cur]];
        ui.turn(T.map((t, i) => pl(i === order[cur], t.color, `${t.name}: ${t.runs}/${t.wk} (${Math.floor(t.balls / 6)}.${t.balls % 6})`)).join('') + (target() ? `<span class="pl">Target ${target()}</span>` : '') + `<span class="pl bcl">${bat.log.slice(-6).map((x) => `<i class="${x === 'W' ? 'w' : x >= 4 ? 'b' : ''}">${x}</i>`).join('')}</span>`);
      }
      let lastTick = 0;
      const tick = () => {
        if (!ui.alive()) return;
        if (!ui.paused()) { step(); if (msgT > 0) msgT--; }
        const now = performance.now();
        if (now - lastTick > 12) { draw(); lastTick = now; }
        setTimeout(tick, 16);
      };
      async function bowlOne() {
        fielders.forEach((f) => { f.x = f.hx; f.y = f.hy; });
        bowlerY = 70; batAng = 0.4; swingT = -1; ball = null; bt = 0;
        delivery = newDelivery();
        await ui.wait(T[order[cur]].cpu ? 500 : 900);
        phase = 'bowl';
        await new Promise((r) => { resolveBall = r; });
        await ui.wait(1100);
      }
      async function loop() {
        tick();
        for (cur = 0; cur < order.length; cur++) {
          const bat = T[order[cur]];
          showScore();
          ui.banner(`${bat.name} ${bat.cpu ? 'bats' : 'to bat'}`, bat.color);
          ui.status(bat.cpu ? 'The computer is batting. Watch the target build up.' : `${LU.multi ? bat.name + ': p' : 'P'}oint where you want to hit, then click or tap as the ball arrives.`);
          swingBtn.disabled = bat.cpu;
          await ui.wait(1300);
          while (bat.balls < ov * 6 && bat.wk < 3) {
            if (target() && bat.runs >= target()) break;
            await bowlOne();
          }
          ui.status(`${bat.name} finished on ${bat.runs}/${bat.wk}.`);
          await ui.wait(1300);
        }
        cur = order.length - 1;
        const summary = T.map((t) => `${t.name} ${t.runs}/${t.wk}`).join(', ');
        const top = Math.max(...T.map((t) => t.runs)), w = T.filter((t) => t.runs === top);
        if (w.length > 1) ui.end('A tie!', summary + '.', LU.multi ? 'x' : 'd');
        else if (LU.multi) ui.end(`${w[0].name} wins!`, summary + '.', 'x');
        else ui.end(w[0].cpu ? 'The computer wins' : 'You win!', summary + '.');
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });
})();
