/* Race games on a track: Ludo, Pachisi, Chaupar, Chowka Bhara */
(() => {
  const { svg, rnd, dieSVG, cowrieSVG, register, store } = CH;
  const key = (p) => p[0] + ',' + p[1];

  function raceStart(cfg) {
    return function start(stage, ui) {
      const lineups = [];
      cfg.oppChoices.forEach(([n]) => lineups.push([`1-${n + 1}`, `You vs ${n} computer${n > 1 ? 's' : ''}`]));
      cfg.oppChoices.forEach(([n]) => { for (let h = 2; h <= n + 1; h++) lineups.push([`${h}-${n + 1}`, h === n + 1 ? `${h} players` : `${h} players + ${n + 1 - h} CPU`]); });
      const LU = ui.players(lineups, `1-${cfg.oppDefault + 1}`);
      const nOpp = LU.total - 1;
      const lvl = +store.get(cfg.id + '-lvl', 2);
      const seats = cfg.seatsFor(nOpp);
      const S = cfg.S, N = cfg.N;
      const players = seats.map((seat, i) => {
        const sp = cfg.seat(seat);
        const human = i < LU.humans;
        return { seat, name: human ? (LU.multi ? CH.esc(ui.name(i, cfg.names[seat] === 'You' ? 'Red' : cfg.names[seat])) : 'You') : cfg.names[seat], color: cfg.colors[seat], cpu: !human, path: sp.path, yard: sp.yard, home: sp.home, pos: Array(cfg.pieces).fill(-1), captured: false };
      });
      const L = players[0].path.length;
      let turn = 0, movable = [], pickResolve = null, throwResolve = null, moving = null;
      /* chance that one opponent throw covers exactly d squares, estimated by sampling the real throw */
      const hitP = {};
      for (let k = 0; k < 3000; k++) { const t = cfg.throw(); const seen = new Set(t.vals); if (t.vals.length > 1) seen.add(t.vals.reduce((a, b) => a + b, 0)); seen.forEach((v) => { hitP[v] = (hitP[v] || 0) + 1 / 3000; }); }

      const root = svg('svg', { viewBox: `0 0 ${N * S} ${N * S}`, class: 'board-svg', role: 'img', 'aria-label': cfg.name + ' board' });
      const defs = svg('defs', {}, root);
      cfg.colors.forEach((c, k) => {
        const g = svg('radialGradient', { id: `pg-${cfg.id}-${k}`, cx: '.35', cy: '.3', r: '.75' }, defs);
        svg('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': '.85' }, g);
        svg('stop', { offset: '.35', 'stop-color': c }, g);
        svg('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 1 }, g);
      });
      const sh = svg('filter', { id: `sh-${cfg.id}`, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      svg('feDropShadow', { dx: 0, dy: S * 0.05, stdDeviation: S * 0.05, 'flood-opacity': 0.45 }, sh);
      cfg.decor(svg('g', {}, root), S, players);
      let glow = null;
      if (cfg.glowYard) {
        glow = svg('rect', { rx: S * 0.5, fill: 'none', 'stroke-width': S * 0.14, 'pointer-events': 'none' }, root);
        svg('animate', { attributeName: 'stroke-opacity', values: '1;.35;1', dur: '1.2s', repeatCount: 'indefinite' }, glow);
      }
      const layer = svg('g', {}, root);
      const top = svg('g', {}, root);
      stage.appendChild(root);
      const cx = (p) => (p[1] + 0.5) * S, cy = (p) => (p[0] + 0.5) * S;
      const pieceSVG = (P, r) => {
        const k = cfg.colors.indexOf(P.color);
        if (cfg.pin) {
          const q = (v) => (v * r * 1.22 / 12).toFixed(2);
          return `<g filter="url(#sh-${cfg.id})" transform="translate(0 ${q(-3)})"><ellipse cy="${q(9)}" rx="${q(9.5)}" ry="${q(3.8)}" fill="rgba(0,0,0,.35)"/><path d="M${q(-8.5)} ${q(8)}Q${q(-8.5)} ${q(1.5)} ${q(-3.4)} ${q(-2.5)}Q${q(-7.5)} ${q(-6)} ${q(-7.5)} ${q(-10.5)}A${q(7.5)} ${q(7.5)} 0 1 1 ${q(7.5)} ${q(-10.5)}Q${q(7.5)} ${q(-6)} ${q(3.4)} ${q(-2.5)}Q${q(8.5)} ${q(1.5)} ${q(8.5)} ${q(8)}Q0 ${q(11)} ${q(-8.5)} ${q(8)}Z" fill="url(#pg-${cfg.id}-${k})" stroke="#1d1a17" stroke-width="${q(1.3)}"/><path d="M${q(-6)} ${q(6)}Q0 ${q(8)} ${q(6)} ${q(6)}" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="${q(1.2)}"/><ellipse cx="${q(-2.6)}" cy="${q(-13)}" rx="${q(2.3)}" ry="${q(3.2)}" fill="rgba(255,255,255,.75)"/></g>`;
        }
        return `<g filter="url(#sh-${cfg.id})"><circle r="${r}" fill="url(#pg-${cfg.id}-${k})" stroke="#1d1a17" stroke-width="${S * 0.035}"/><circle r="${r * 0.55}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="${S * 0.03}"/><circle cx="${-r * 0.3}" cy="${-r * 0.35}" r="${r * 0.22}" fill="rgba(255,255,255,.7)"/></g>`;
      };

      function render() {
        layer.innerHTML = '';
        const groups = {};
        players.forEach((P, pi) => P.pos.forEach((pos, i) => {
          if (moving && moving[0] === pi && moving[1] === i) return;
          let spot, k;
          if (pos < 0) { spot = P.yard[i]; k = 'y' + pi + i; }
          else if (pos === L - 1) { spot = P.home; k = 'h' + pi; }
          else { spot = P.path[pos]; k = key(spot); }
          (groups[k] = groups[k] || { spot, list: [] }).list.push([pi, i]);
        }));
        Object.values(groups).forEach(({ spot, list }) => {
          list.forEach(([pi, i], n) => {
            const P = players[pi];
            const off = list.length > 1 ? S * 0.2 : 0;
            const a = (n / list.length) * Math.PI * 2 - Math.PI / 4;
            const x = cx(spot) + Math.cos(a) * off, y = cy(spot) + Math.sin(a) * off;
            const r = S * (list.length > 1 ? 0.23 : 0.31);
            const can = pi === turn && !P.cpu && movable.includes(i);
            const g = svg('g', { class: can ? 'hit' : '', transform: `translate(${x} ${y})` }, layer);
            if (can) {
              const ring = svg('circle', { r: r + S * 0.1, fill: 'none', stroke: '#ffb000', 'stroke-width': S * 0.08 }, g);
              svg('animate', { attributeName: 'r', values: `${r + S * 0.06};${r + S * 0.16};${r + S * 0.06}`, dur: '1s', repeatCount: 'indefinite' }, ring);
            }
            g.insertAdjacentHTML('beforeend', pieceSVG(P, r));
            if (can) {
              svg('circle', { r: S * 0.48, fill: 'transparent' }, g);
              g.addEventListener('click', () => pickResolve && pickResolve(i));
              g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', `Move ${P.color} piece ${i + 1}`);
              g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') pickResolve && pickResolve(i); });
            }
          });
        });
      }
      function showTurn() {
        if (glow) {
          const P = players[turn], ys = P.yard.map((p) => p[0]), xs = P.yard.map((p) => p[1]);
          const x = (Math.min(...xs) + 0.5) * S - 2 * S, y = (Math.min(...ys) + 0.5) * S - 2 * S;
          glow.setAttribute('x', x + S * 0.12); glow.setAttribute('y', y + S * 0.12);
          glow.setAttribute('width', (Math.max(...xs) - Math.min(...xs)) * S + 4 * S - S * 0.24); glow.setAttribute('height', (Math.max(...ys) - Math.min(...ys)) * S + 4 * S - S * 0.24);
          glow.setAttribute('stroke', '#fff');
          throwBox.style.setProperty('--pc', P.color);
        }
        ui.turn(players.map((P, i) => `<span class="pl${i === turn ? ' on' : ''}"><span class="dot" style="background:${P.color}"></span>${P.name} ${P.pos.filter((p) => p === L - 1).length}/${cfg.pieces}</span>`).join(''));
      }

      const throwBox = ui.html('div', '', 'dice');
      const throwBtn = ui.button(cfg.throwLabel || 'Throw', () => throwResolve && throwResolve(), 'big');
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set(cfg.id + '-lvl', +v); CH.restart(false); });
      if (LU.humans === LU.total) dif.hidden = true;
      ui.controls(throwBox, throwBtn, ...LU.el, dif);
      throwBtn.disabled = true;

      const isSafe = (p) => cfg.safe.has(key(p));
      /* squares held by two or more pieces of one opponent on the outer track block others (Chowka Bhara) */
      function blockedAt(P, idx) {
        if (!cfg.blockDoubles || idx >= cfg.gate) return false;
        const c = key(P.path[idx]);
        if (cfg.safe.has(c)) return false;
        return players.some((Q) => Q !== P && Q.pos.filter((q) => q >= 0 && q < L - 1 && key(Q.path[q]) === c).length >= 2);
      }
      function legal(P, i, v) {
        const pos = P.pos[i];
        if (pos === L - 1) return false;
        if (pos < 0) return cfg.canEnter(v, P) && !blockedAt(P, 0);
        const np = pos + v;
        if (np > L - 1 && !cfg.overshoot) return false;
        if (cfg.gate && pos < cfg.gate && Math.min(np, L - 1) >= cfg.gate && !P.captured) return false;
        for (let k = pos + 1; k <= Math.min(np, L - 2); k++) if (blockedAt(P, k)) return false;
        return true;
      }
      function target(P, i, v) { return P.pos[i] < 0 ? 0 : Math.min(L - 1, P.pos[i] + v); }
      function victims(P, np) {
        if (np === L - 1) return [];
        const c = P.path[np];
        if (isSafe(c)) return [];
        const out = [];
        players.forEach((Q) => { if (Q !== P) Q.pos.forEach((q, j) => { if (q >= 0 && q < L - 1 && key(Q.path[q]) === key(c)) out.push([Q, j]); }); });
        return out;
      }
      /* probability-weighted threat to a square from opponent pieces behind it */
      function risk(P, idx) {
        if (idx >= L - 1 || idx < 0) return 0;
        const c = key(P.path[idx]);
        if (cfg.safe.has(c)) return 0;
        let r = 0;
        players.forEach((Q) => {
          if (Q === P) return;
          Q.pos.forEach((q) => {
            if (q >= L - 1) return;
            const from = q < 0 ? -1 : q;
            for (let k = Math.max(0, from + 1); k <= Math.min(L - 2, from + cfg.reach); k++) {
              if (key(Q.path[k]) === c) { r += q < 0 ? (k === 0 ? 0.15 : 0) : (hitP[k - q] || 0); break; }
            }
          });
        });
        return Math.min(1, r);
      }
      function score(P, i, v) {
        const pos = P.pos[i], np = target(P, i, v);
        if (lvl === 1) return Math.random() * 10 + (victims(P, np).length ? 4 : 0) + (pos < 0 ? 3 : 0);
        let s = Math.random() * (lvl === 3 ? 0.5 : 2) + np * 0.3;
        if (pos < 0) s += 28;
        if (np === L - 1) s += 45;
        s += victims(P, np).length * (60 + (lvl === 3 ? victims(P, np).reduce((a, [Q, j]) => a + Q.pos[j] * 0.8, 0) : 0));
        if (np < L - 1 && isSafe(P.path[np])) s += 8;
        if (cfg.gate && np >= cfg.gate && pos < cfg.gate) s += 10;
        if (lvl === 3) {
          const value = 20 + pos * 0.8;
          s -= risk(P, np) * (value + v * 0.8) * 1.6;
          if (pos >= 0) s += risk(P, pos) * value * 1.4;
          if (cfg.blockDoubles && np < cfg.gate && P.pos.some((q, j) => j !== i && q === np)) s += 9;
        } else {
          if (risk(P, np) > 0) s -= 22;
          if (pos >= 0 && risk(P, pos) > 0) s += 14;
        }
        return s;
      }
      const spotOf = (P, pos, i) => (pos < 0 ? P.yard[i] : pos === L - 1 ? P.home : P.path[pos]);
      async function move(P, i, v) {
        const pi = players.indexOf(P), np = target(P, i, v);
        moving = [pi, i];
        render();
        const g = svg('g', { class: 'mv' }, top);
        g.innerHTML = pieceSVG(P, S * 0.31);
        const put = (spot, lift) => g.setAttribute('transform', `translate(${cx(spot)} ${cy(spot) - lift}) scale(${lift ? 1.12 : 1})`);
        put(spotOf(P, P.pos[i], i), 0);
        await ui.wait(20);
        const d = Math.max(70, 140 - v * 4);
        if (P.pos[i] < 0) { P.pos[i] = 0; put(P.path[0], S * 0.15); ui.sfx('step'); await ui.wait(220); }
        else while (P.pos[i] < np) { P.pos[i]++; put(spotOf(P, P.pos[i], i), S * 0.15); ui.sfx('step'); await ui.wait(d); }
        put(spotOf(P, P.pos[i], i), 0);
        await ui.wait(90);
        g.remove(); moving = null;
        const vs = victims(P, np);
        vs.forEach(([Q, j]) => { Q.pos[j] = -1; });
        if (vs.length) { P.captured = true; ui.sfx('capture'); }
        if (np === L - 1) ui.sfx('win', 0.5);
        render();
        return { cap: vs.length > 0, home: np === L - 1 };
      }
      const label = (P) => `<span style="color:${P.color};-webkit-text-stroke:.4px #0006">&#9679;</span> ${P.name}`;
      async function loop() {
        render();
        let bonusRun = 0, again0 = false;
        for (;;) {
          const P = players[turn];
          movable = [];
          showTurn(); render();
          let t;
          if (P.cpu) {
            ui.status(`${label(P)} is throwing...`);
            await ui.wait(450);
            t = cfg.throw();
          } else {
            if (LU.multi && !again0) ui.banner(`${P.name}'s turn`, P.color);
            ui.status(LU.multi ? `${label(P)}: ${cfg.throwLabel || 'Throw'}!` : `${label(P)}: your turn. ${cfg.throwLabel || 'Throw'}!`);
            throwBtn.disabled = false; throwBtn.focus({ preventScroll: true });
            await new Promise((r) => { throwResolve = r; });
            throwResolve = null; throwBtn.disabled = true;
            t = cfg.throw();
          }
          await ui.tumble(throwBox, () => cfg.throw().label, t.label, cfg.throwKind);
          if (t.extra) bonusRun++; else bonusRun = 0;
          if (cfg.maxBonus && bonusRun >= cfg.maxBonus) {
            ui.status(`${label(P)} threw ${t.text}: ${cfg.maxBonus} bonus throws in a row, so this throw is lost.`);
            ui.sfx('invalid');
            bonusRun = 0;
            await ui.wait(1300);
            turn = (turn + 1) % players.length;
            continue;
          }
          const vals = t.vals.slice();
          let again = false;
          while (vals.length) {
            const opts = [];
            [...new Set(vals)].forEach((v) => P.pos.forEach((_, i) => { if (legal(P, i, v)) opts.push({ i, v }); }));
            if (!opts.length) {
              ui.status(`${label(P)} threw ${t.text} and cannot move.`);
              await ui.wait(P.cpu ? 900 : 1300);
              break;
            }
            let ch;
            if (P.cpu) {
              await ui.wait(300);
              ch = opts.reduce((b, o) => { o.s = score(P, o.i, o.v); return !b || o.s > b.s ? o : b; }, null);
            } else {
              const vs = [...new Set(opts.map((o) => o.v))];
              let sel = vs[0];
              const draw = () => {
                movable = opts.filter((o) => o.v === sel).map((o) => o.i);
                if (vals.length > 1) {
                  throwBox.innerHTML = 'Use: ' + vals.map((v) => `<button class="die${v === sel ? ' sel' : ''}" data-v="${v}" ${vs.includes(v) ? '' : 'disabled'} aria-label="use ${v}">${v}</button>`).join('');
                  throwBox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { sel = +b.dataset.v; ui.sfx('click'); draw(); }));
                }
                render();
              };
              draw();
              ui.status(`${label(P)} threw ${t.text}. ${vals.length > 1 ? 'Pick a number, then' : ''} tap a glowing piece.`);
              if (opts.length === 1 && vals.length === 1) { await ui.wait(450); ch = opts[0]; }
              else {
                const i = await new Promise((r) => { pickResolve = r; });
                pickResolve = null;
                ch = { i, v: sel };
              }
              movable = [];
            }
            const r = await move(P, ch.i, ch.v);
            if ((r.cap && cfg.extraOnCapture) || (r.home && cfg.extraOnHome)) again = true;
            vals.splice(vals.indexOf(ch.v), 1);
            showTurn();
            if (P.pos.every((p) => p === L - 1)) {
              render();
              ui.status(`${label(P)} brought every piece home!`);
              if (LU.multi) ui.end(`${P.name} wins!`, `${P.name} brought every piece home first.`, P.cpu ? 'l' : 'x');
              else ui.end(P.cpu ? 'The computer wins' : 'You win!', P.cpu ? `${P.name} got all pieces home first.` : 'All your pieces reached home first.');
              return;
            }
          }
          again0 = !!(t.extra || again);
          if (t.extra || again) {
            ui.status(`${label(P)} ${t.extra ? 'threw ' + t.text + ' and' : 'earned a bonus and'} goes again.`);
            if (!t.extra) bonusRun = 0;
            await ui.wait(700);
          } else { turn = (turn + 1) % players.length; bonusRun = 0; }
        }
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    };
  }
  /* ---------- throws ---------- */
  const d6 = () => { const v = 1 + rnd(6); return { vals: [v], label: `<span class="die">${dieSVG(v)}</span>`, text: String(v), extra: v === 6 }; };
  CH.raceLogic = { key };
  const cowries = (n, map, graces) => () => {
    const ups = Array.from({ length: n }, () => rnd(2));
    const k = ups.reduce((a, b) => a + b, 0), v = map[k];
    return { vals: [v], label: ups.map(cowrieSVG).join('') + ` <b>= ${v}</b>`, text: `${v} (${k} mouth${k === 1 ? '' : 's'} up)`, extra: graces.includes(v) };
  };
  const longDice = () => {
    const vals = [0, 0, 0].map(() => [1, 2, 5, 6][rnd(4)]);
    return { vals, label: vals.map((v) => `<span class="die">${v}</span>`).join(''), text: vals.join(', '), extra: vals[0] === vals[1] && vals[1] === vals[2] };
  };

  /* ---------- Ludo ---------- */
  const LUDO_COL = ['#e8412b', '#2e9e4f', '#f2b705', '#2f6fd6'];
  const loop52 = (() => {
    const L = [];
    const seg = (r0, c0, r1, c1) => { const dr = Math.sign(r1 - r0), dc = Math.sign(c1 - c0); let r = r0, c = c0; for (;;) { L.push([r, c]); if (r === r1 && c === c1) break; r += dr; c += dc; } };
    seg(6, 1, 6, 5); seg(5, 6, 0, 6); seg(0, 7, 0, 7); seg(0, 8, 5, 8); seg(6, 9, 6, 14); seg(7, 14, 7, 14);
    seg(8, 14, 8, 9); seg(9, 8, 14, 8); seg(14, 7, 14, 7); seg(14, 6, 9, 6); seg(8, 5, 8, 0); seg(7, 0, 7, 0); seg(6, 0, 6, 0);
    return L;
  })();
  const ludoHomeCol = [
    [1, 2, 3, 4, 5].map((c) => [7, c]), [1, 2, 3, 4, 5].map((r) => [r, 7]),
    [13, 12, 11, 10, 9].map((c) => [7, c]), [13, 12, 11, 10, 9].map((r) => [r, 7])
  ];
  const ludoCorner = [[0, 0], [0, 9], [9, 9], [9, 0]];
  const ludoSafe = new Set([0, 8, 13, 21, 26, 34, 39, 47].map((i) => key(loop52[i])));
  function ludoDecor(g, S) {
    const fx = CH.boardFX(g);
    svg('rect', { x: 0, y: 0, width: 15 * S, height: 15 * S, fill: '#fffaf0', rx: 10 }, g);
    ludoCorner.forEach(([r, c], s) => {
      svg('rect', { x: c * S, y: r * S, width: 6 * S, height: 6 * S, fill: LUDO_COL[s] }, g);
      svg('circle', { cx: (c + 3) * S, cy: (r + 3) * S, r: 2.9 * S, fill: 'none', stroke: '#fff', 'stroke-opacity': 0.18, 'stroke-width': S * 0.25 }, g);
      svg('rect', { x: (c + 0.8) * S, y: (r + 0.8) * S, width: 4.4 * S, height: 4.4 * S, fill: '#fffdf6', rx: 14, filter: fx.shadow }, g);
      [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]].forEach(([a, b]) => {
        svg('circle', { cx: (c + b + 0.5) * S, cy: (r + a + 0.5) * S, r: S * 0.44, fill: LUDO_COL[s], opacity: 0.22 }, g);
        svg('circle', { cx: (c + b + 0.5) * S, cy: (r + a + 0.5) * S, r: S * 0.44, fill: 'none', stroke: LUDO_COL[s], 'stroke-width': 2 }, g);
      });
    });
    loop52.forEach((p, i) => {
      const s = [0, 13, 26, 39].indexOf(i);
      svg('rect', { x: p[1] * S, y: p[0] * S, width: S, height: S, fill: s >= 0 ? LUDO_COL[s] : '#fff', stroke: '#2b2b2b', 'stroke-width': 1 }, g);
      if ([8, 21, 34, 47].includes(i)) svg('path', { d: star(p[1] * S + S / 2, p[0] * S + S / 2, S * 0.38), fill: '#ffb000', stroke: '#a86f00', 'stroke-width': 1 }, g);
      if (s >= 0) svg('path', { d: `M${p[1] * S + S * 0.3} ${p[0] * S + S * 0.5}h${S * 0.4}m${-S * 0.15} ${-S * 0.15}l${S * 0.15} ${S * 0.15}l${-S * 0.15} ${S * 0.15}`, stroke: '#fff', 'stroke-width': 3, fill: 'none', transform: `rotate(${[0, 90, 180, 270][s]} ${p[1] * S + S / 2} ${p[0] * S + S / 2})` }, g);
    });
    ludoHomeCol.forEach((col, s) => col.forEach((p) => svg('rect', { x: p[1] * S, y: p[0] * S, width: S, height: S, fill: LUDO_COL[s], stroke: '#2b2b2b', 'stroke-width': 1 }, g)));
    const C = 7.5 * S, a = 6 * S, b = 9 * S;
    [[a, a, a, b], [a, a, b, a], [b, a, b, b], [a, b, b, b]].forEach(([x1, y1, x2, y2], s) => svg('path', { d: `M${x1} ${y1}L${x2} ${y2}L${C} ${C}Z`, fill: LUDO_COL[s], stroke: '#2b2b2b' }, g));
    svg('path', { d: star(C, C, S * 0.55), fill: '#fff', opacity: 0.85 }, g);
    fx.sheen(0, 0, 15 * S, 15 * S, 10);
    svg('rect', { x: 1.5, y: 1.5, width: 15 * S - 3, height: 15 * S - 3, rx: 10, fill: 'none', stroke: '#3b2a1a', 'stroke-width': 3 }, g);
  }
  function star(x, y, r) {
    let d = '';
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; d += (k ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); }
    return d + 'Z';
  }
  register({
    id: 'ludo', name: 'Ludo', cat: 'race', region: 'All India, from the royal game Pachisi', aka: 'ludo king dice',
    blurb: 'Roll a six to leave your yard, race all four tokens home.',
    how: '<p>Roll the die each turn. A <b>6</b> brings a token out of your yard and earns another roll.</p><ul><li>Move tokens clockwise round the board, then up your coloured lane to the centre.</li><li>Land on an opponent to send it back to its yard, and roll again.</li><li>Star squares and start squares are safe.</li><li>You need the exact number to reach home. Getting a token home earns a bonus roll.</li><li>Three sixes in a row and the third roll is lost.</li></ul><p>First to bring all four tokens home wins.</p>',
    thumb: thumbLudo(),
    start: raceStart({
      id: 'ludo', name: 'Ludo', N: 15, S: 40, pin: true, glowYard: true, pieces: 4, reach: 6, extraOnCapture: true, extraOnHome: true, maxBonus: 3, throwLabel: 'Roll', throwKind: 'dice', oppDefault: 3,
      oppChoices: [[1, '1 computer'], [2, '2 computers'], [3, '3 computers']],
      seatsFor: (n) => (n === 1 ? [0, 2] : n === 2 ? [0, 1, 2] : [0, 1, 2, 3]),
      names: ['You', 'Green', 'Yellow', 'Blue'], colors: LUDO_COL,
      seat(s) {
        const path = [];
        for (let k = 0; k < 51; k++) path.push(loop52[(s * 13 + k) % 52]);
        path.push(...ludoHomeCol[s]);
        const home = [[7, 6.35], [6.35, 7], [7, 7.65], [7.65, 7]][s];
        path.push(home);
        const [r, c] = ludoCorner[s];
        return { path, home, yard: [[r + 1.5, c + 1.5], [r + 1.5, c + 3.5], [r + 3.5, c + 1.5], [r + 3.5, c + 3.5]] };
      },
      safe: ludoSafe, canEnter: (v) => v === 6, throw: d6, decor: ludoDecor
    })
  });

  /* ---------- Pachisi & Chaupar (cross board 19x19) ---------- */
  const rot = (p, k) => { let [r, c] = p; for (let i = 0; i < k; i++) [r, c] = [18 - c, r]; return [r, c]; };
  const crossPath = (() => {
    const P = [];
    const seg = (r0, c0, r1, c1) => { const dr = Math.sign(r1 - r0), dc = Math.sign(c1 - c0); let r = r0, c = c0; for (;;) { P.push([r, c]); if (r === r1 && c === c1) break; r += dr; c += dc; } };
    seg(11, 9, 18, 9); seg(18, 10, 18, 10); seg(17, 10, 11, 10); seg(10, 11, 10, 18); seg(9, 18, 9, 18); seg(8, 18, 8, 11);
    seg(7, 10, 0, 10); seg(0, 9, 0, 9); seg(0, 8, 7, 8); seg(8, 7, 8, 0); seg(9, 0, 9, 0); seg(10, 0, 10, 7);
    seg(11, 8, 18, 8); seg(17, 9, 11, 9);
    P.push([9, 9]);
    return P;
  })();
  const crossSafe = new Set();
  for (let k = 0; k < 4; k++) [[15, 8], [15, 10], [18, 9]].forEach((p) => crossSafe.add(key(rot(p, k))));
  const CROSS_COL = ['#e8412b', '#2e9e4f', '#1d1a17', '#f2b705'];
  function crossDecor(g, S) {
    const fx = CH.boardFX(g);
    svg('rect', { x: 0, y: 0, width: 19 * S, height: 19 * S, fill: 'transparent' }, g);
    [[8 * S, 0, 3 * S, 19 * S], [0, 8 * S, 19 * S, 3 * S]].forEach(([x, y, w, h]) => svg('rect', { x: x + 4, y: y + 6, width: w, height: h, fill: '#000', opacity: 0.22, rx: 4 }, g));
    for (let k = 0; k < 4; k++) {
      for (let r = 11; r <= 18; r++) for (let c = 8; c <= 10; c++) {
        const [rr, cc] = rot([r, c], k);
        const alt = (r + c) % 2;
        svg('rect', { x: cc * S, y: rr * S, width: S, height: S, fill: c === 9 ? '#ffb000' : alt ? '#b8261b' : '#d8402c', stroke: '#5a120c', 'stroke-width': 1.2 }, g);
        if (crossSafe.has(key([rr, cc]))) {
          const x = cc * S, y = rr * S, m = S * 0.2;
          svg('path', { d: `M${x + m} ${y + m}L${x + S - m} ${y + S - m}M${x + S - m} ${y + m}L${x + m} ${y + S - m}`, stroke: '#fff3d6', 'stroke-width': S * 0.1 }, g);
        }
      }
    }
    svg('rect', { x: 8 * S, y: 8 * S, width: 3 * S, height: 3 * S, fill: '#0b5d5e', stroke: '#5a120c', 'stroke-width': 2 }, g);
    svg('path', { d: star(9.5 * S, 9.5 * S, S * 0.9), fill: '#ffb000', opacity: 0.6 }, g);
    fx.grain(8 * S, 0, 3 * S, 19 * S); fx.grain(0, 8 * S, 19 * S, 3 * S);
    fx.sheen(8 * S, 0, 3 * S, 19 * S); fx.sheen(0, 8 * S, 19 * S, 3 * S);
  }
  function crossSeat(s) {
    const path = crossPath.map((p) => rot(p, s));
    const yard = [[10.25, 8.3], [10.25, 8.85], [10.25, 9.4], [10.25, 9.95]].map((p) => rot(p, s));
    const home = rot([9.1, 9], s);
    return { path, yard, home };
  }
  const crossBase = {
    N: 19, S: 30, pieces: 4, extraOnCapture: true, oppDefault: 1,
    oppChoices: [[1, '1 computer'], [3, '3 computers']],
    seatsFor: (n) => (n === 1 ? [0, 2] : [0, 1, 2, 3]),
    names: ['You', 'Green', 'Black', 'Yellow'], colors: CROSS_COL,
    seat: crossSeat, safe: crossSafe, decor: crossDecor
  };
  register({
    id: 'pachisi', name: 'Pachisi', cat: 'race', region: 'All India; the national game of medieval India, played by Akbar on giant courtyard boards', aka: 'twenty five cowrie',
    blurb: 'Throw six cowrie shells and race round the cross-shaped cloth.',
    how: '<p>Throw six cowries. Count how many land mouth up:</p><ul><li>0 up = <b>25</b>, 1 up = <b>10</b>, 2 to 6 up = 2 to 6.</li><li>6, 10 and 25 are grace throws: they bring a piece out of the centre and give another throw.</li><li>Pieces go down your own arm, round the board anticlockwise and back up the middle to the centre.</li><li>Landing on an opponent sends it back to the centre. Squares with a cross are castles, where nobody can be captured.</li></ul><p>Bring all four pieces home first to win.</p>',
    note: 'House rules: if you have no piece on the track, any throw brings one out, and any throw long enough takes a piece home, since cowries can never show 1',
    thumb: thumbCross('#d8402c', '#ffb000'),
    start: raceStart(Object.assign({}, crossBase, {
      id: 'pachisi', name: 'Pachisi', reach: 25, overshoot: true, throwKind: 'shells',
      canEnter: (v, P) => [6, 10, 25].includes(v) || P.pos.every((p) => p < 0 || p === crossPath.length - 1),
      throw: cowries(6, [25, 10, 2, 3, 4, 5, 6], [6, 10, 25])
    }))
  });
  register({
    id: 'chaupar', name: 'Chaupar', cat: 'race', region: 'North India; the dice game of the Mahabharata', aka: 'chausar chopad long dice',
    blurb: 'Three long dice, four pieces each. Split your throw wisely.',
    how: '<p>Throw three long dice marked 1, 2, 5 and 6. Use each die separately: tap a number, then tap a piece.</p><ul><li>A die showing <b>1 or 6</b> can bring a piece out of the centre.</li><li>Pieces travel down your arm, round the board anticlockwise and back up the middle.</li><li>Capture by landing on an opponent outside the castle squares, and throw again.</li><li>Three of a kind gives another throw.</li></ul>',
    note: 'Entry on 1 or 6 is one of several regional rules',
    thumb: thumbCross('#0b5d5e', '#ffb000', true),
    start: raceStart(Object.assign({}, crossBase, {
      id: 'chaupar', name: 'Chaupar', reach: 18, throwKind: 'dice',
      canEnter: (v) => v === 1 || v === 6, throw: longDice
    }))
  });

  /* ---------- Chowka Bhara (5x5, drawn with a margin ring for waiting pieces) ---------- */
  const chRot = (p, k) => { let [r, c] = p; for (let i = 0; i < k; i++) [r, c] = [6 - c, r]; return [r, c]; };
  const chPath = [[5, 3], [5, 4], [5, 5], [4, 5], [3, 5], [2, 5], [1, 5], [1, 4], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [5, 2],
    [4, 2], [3, 2], [2, 2], [2, 3], [2, 4], [3, 4], [4, 4], [4, 3], [3, 3]];
  const chSafe = new Set([0, 1, 2, 3].map((k) => key(chRot([5, 3], k))).concat(['3,3']));
  const CH_COL = ['#e8412b', '#2f6fd6', '#2e9e4f', '#8a3fd1'];
  register({
    id: 'chowka-bhara', name: 'Chowka Bhara', cat: 'race', region: 'Karnataka; also Ashta Chamma (Telugu) and Daayam (Kerala)', aka: 'ashta chamma daayam kavade', note: 'Each Chamma or Ashta brings in one piece; some families let an Ashta bring in more',
    blurb: 'A 5 by 5 race with four cowries. Capture before you go inside.',
    how: '<p>Throw four cowries: the number facing up is your move, and <b>none up counts 8</b>.</p><ul><li>A <b>4 (Chamma)</b> or <b>8 (Ashta)</b> brings a piece onto your start square, and gives another throw. Three of those in a row and the third is lost.</li><li>Landing on an enemy piece sends it home and gives another throw.</li><li>Two of your pieces on one outer square form a <b>double</b> that enemy pieces cannot land on or pass.</li><li>Go anticlockwise round the outer ring, then turn into the inner ring and spiral to the centre.</li><li>You may only enter the inner ring after you have captured at least one enemy piece.</li><li>Squares with a cross are safe.</li></ul>',
    thumb: thumbChowka(),
    start: raceStart({
      id: 'chowka-bhara', name: 'Chowka Bhara', N: 7, S: 64, pieces: 4, reach: 8, extraOnCapture: true, oppDefault: 1, gate: 16, blockDoubles: true, maxBonus: 3, throwKind: 'shells',
      oppChoices: [[1, '1 computer'], [3, '3 computers']],
      seatsFor: (n) => (n === 1 ? [0, 2] : [0, 1, 2, 3]),
      names: ['You', 'Blue', 'Green', 'Purple'], colors: CH_COL,
      seat(s) {
        const path = chPath.map((p) => chRot(p, s));
        const yard = [[6, 1.9], [6, 2.6], [6, 3.4], [6, 4.1]].map((p) => chRot(p, s));
        return { path, yard, home: chRot([3.25, 3], s) };
      },
      safe: chSafe, canEnter: (v) => v === 4 || v === 8,
      throw: cowries(4, [8, 1, 2, 3, 4], [4, 8]),
      decor(g, S) {
        const fx = CH.boardFX(g);
        svg('rect', { x: S - 14, y: S - 14, width: 5 * S + 28, height: 5 * S + 28, fill: fx.wood, rx: 14, filter: fx.shadow }, g);
        svg('rect', { x: S, y: S, width: 5 * S, height: 5 * S, fill: '#f6e3b8', stroke: '#6b3d12', 'stroke-width': 4, rx: 4 }, g);
        setTimeout(() => { fx.grain(S, S, 5 * S, 5 * S, 4); fx.sheen(S - 14, S - 14, 5 * S + 28, 5 * S + 28, 14); }, 0);
        for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) {
          const inner = r > 1 && r < 5 && c > 1 && c < 5;
          svg('rect', { x: c * S, y: r * S, width: S, height: S, fill: inner ? '#efd193' : '#f6e3b8', stroke: '#6b3d12', 'stroke-width': 2 }, g);
          if (chSafe.has(r + ',' + c)) {
            const x = c * S, y = r * S, m = S * 0.18;
            svg('path', { d: `M${x + m} ${y + m}L${x + S - m} ${y + S - m}M${x + S - m} ${y + m}L${x + m} ${y + S - m}`, stroke: '#b8261b', 'stroke-width': 4 }, g);
          }
        }
      }
    })
  });

  /* ---------- thumbnails ---------- */
  function thumbLudo() {
    return `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#fff6e0"/><g transform="translate(35 5)"><rect width="90" height="90" fill="#fff" stroke="#333"/>${LUDO_COL.map((c, i) => `<rect x="${[0, 54, 54, 0][i]}" y="${[0, 0, 54, 54][i]}" width="36" height="36" fill="${c}"/><circle cx="${[18, 72, 72, 18][i]}" cy="${[18, 18, 72, 72][i]}" r="9" fill="#fff"/>`).join('')}<path d="M36 36L54 36L45 45ZM54 36L54 54L45 45ZM54 54L36 54L45 45ZM36 54L36 36L45 45Z" fill="#ffb000"/><path d="M36 36L54 36L45 45Z" fill="#2e9e4f"/><path d="M54 36L54 54L45 45Z" fill="#f2b705"/><path d="M54 54L36 54L45 45Z" fill="#2f6fd6"/><path d="M36 54L36 36L45 45Z" fill="#e8412b"/></g><rect x="118" y="58" width="30" height="30" rx="6" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="126" cy="66" r="3"/><circle cx="140" cy="80" r="3"/><circle cx="133" cy="73" r="3"/></svg>`;
  }
  function thumbCross(a, b, dice) {
    const extra = dice ? '<rect x="112" y="64" width="38" height="12" rx="3" fill="#f3e3c3" stroke="#6b3d12"/><rect x="116" y="80" width="38" height="12" rx="3" fill="#f3e3c3" stroke="#6b3d12"/><circle cx="124" cy="70" r="2"/><circle cx="140" cy="70" r="2"/><circle cx="128" cy="86" r="2"/>'
      : [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${116 + (i % 3) * 13}" cy="${70 + Math.floor(i / 3) * 16}" rx="5" ry="7" fill="${i % 2 ? '#fbf3df' : '#d8b98a'}" stroke="#7a5a2a"/>`).join('');
    return `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="${a === '#0b5d5e' ? '#fde7c4' : '#0b5d5e'}"/><g transform="translate(30 4)"><rect x="35" y="0" width="22" height="92" fill="${a}"/><rect x="0" y="35" width="92" height="22" fill="${a}"/><rect x="42" y="0" width="8" height="92" fill="${b}"/><rect x="0" y="42" width="92" height="8" fill="${b}"/><rect x="35" y="35" width="22" height="22" fill="#5a120c"/><circle cx="46" cy="14" r="5" fill="#1d1a17"/><circle cx="46" cy="78" r="5" fill="#e8412b" stroke="#fff"/><circle cx="12" cy="46" r="5" fill="#f2b705"/><circle cx="80" cy="46" r="5" fill="#2e9e4f"/></g>${extra}</svg>`;
  }
  function thumbChowka() {
    let s = '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#6b3d12"/><g transform="translate(35 5)">';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) s += `<rect x="${c * 18}" y="${r * 18}" width="18" height="18" fill="${r && c && r < 4 && c < 4 ? '#efd193' : '#f6e3b8'}" stroke="#6b3d12" stroke-width="1.5"/>`;
    s += '<path d="M40 76l10 10M50 76l-10 10M40 4l10 10M50 4l-10 10M4 40l10 10M14 40l-10 10M76 40l10 10M86 40l-10 10M40 40l10 10M50 40l-10 10" stroke="#b8261b" stroke-width="2"/><circle cx="27" cy="63" r="6" fill="#e8412b" stroke="#222"/><circle cx="63" cy="27" r="6" fill="#2e9e4f" stroke="#222"/></g></svg>';
    return s;
  }
})();
