/* Solo puzzles: Rudrata's knight tour, Tower of Brahma, Chautisa Yantra, Ganjifa memory */
(() => {
  const { svg, register, store, shuffle, rnd } = CH;

  /* ---------- Rudrata's knight tour ---------- */
  register({
    id: 'knight-tour', name: "Rudrata's Knight Tour", cat: 'puzzle', region: 'Kashmir; a tour on a half board appears in Rudrata\'s Kavyalankara, 9th century', aka: 'knight tour horse puzzle turagapada',
    blurb: 'Visit every square exactly once with a single horse.',
    how: '<p>The horse (Ashva) moves in an L: two squares one way and one square to the side.</p><ul><li>Tap any square to place the horse.</li><li>Keep tapping highlighted squares. Each square may be visited only once.</li><li>Visit every square to solve the puzzle.</li></ul><p>Stuck? Use <b>Undo</b>, or <b>Hint</b> for a suggested move. A good rule: go where the horse will have the fewest onward moves.</p>',
    note: 'Rudrata hid a half-board tour inside a Sanskrit verse; the 4 by 8 board is his',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#ffb000"/><g transform="translate(36 6)">' + Array.from({ length: 16 }, (_, i) => `<rect x="${(i % 4) * 22}" y="${Math.floor(i / 4) * 22}" width="22" height="22" fill="${(i + Math.floor(i / 4)) % 2 ? '#7a1f12' : '#f6e3b8'}"/>`).join('') + '</g><path d="M58 83L69 39L91 28L102 61" stroke="#0b5d5e" stroke-width="3" fill="none" stroke-dasharray="4 3"/><text x="102" y="70" font-size="26" text-anchor="middle" fill="#fff" stroke="#0b5d5e" stroke-width="1.2">♞</text></svg>',
    start(stage, ui) {
      const sz = store.get('kt-size', '4x8');
      const [R, C] = sz.split('x').map(Number);
      const S = 66;
      const root = svg('svg', { viewBox: `0 0 ${C * S} ${R * S}`, class: 'board-svg', role: 'img', 'aria-label': 'Knight tour board' });
      root.style.width = `min(100%, ${C * 70}px)`;
      stage.appendChild(root);
      const K = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
      const nb = (i) => K.map(([dr, dc]) => [Math.floor(i / C) + dr, (i % C) + dc]).filter(([r, c]) => r >= 0 && r < R && c >= 0 && c < C).map(([r, c]) => r * C + c);
      let path = [];
      const next = () => (path.length ? nb(path[path.length - 1]).filter((j) => !path.includes(j)) : []);
      const count = ui.html('div', '', 'score');
      ui.controls(count,
        ui.button('Undo', () => { path.pop(); draw(); }, 'ghost'),
        ui.button('Hint', () => {
          const n = next(); if (!n.length) return;
          const deg = (j) => nb(j).filter((k) => k !== j && !path.includes(k)).length;
          n.sort((a, b) => deg(a) - deg(b));
          hint = n[0]; draw();
        }, 'ghost'),
        ui.select('Board', [['4x8', '4 by 8 (Rudrata)'], ['5x5', '5 by 5'], ['6x6', '6 by 6'], ['8x8', '8 by 8']], sz, (v) => { store.set('kt-size', v); CH.restart(false); }));
      let hint = null;
      function draw() {
        const n = path.length ? next() : [];
        let h = '';
        for (let i = 0; i < R * C; i++) {
          const r = Math.floor(i / C), c = i % C, k = path.indexOf(i);
          h += `<rect x="${c * S}" y="${r * S}" width="${S}" height="${S}" fill="${(r + c) % 2 ? '#c9a46a' : '#f6e3b8'}"/>`;
          if (k >= 0 && k < path.length - 1) h += `<rect x="${c * S + 4}" y="${r * S + 4}" width="${S - 8}" height="${S - 8}" rx="8" fill="#0b5d5e" opacity=".85"/><text x="${c * S + S / 2}" y="${r * S + S / 2 + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${k + 1}</text>`;
          if (n.includes(i)) h += `<circle cx="${c * S + S / 2}" cy="${r * S + S / 2}" r="${i === hint ? 18 : 10}" fill="${i === hint ? '#e8412b' : '#ffb000'}"/>`;
        }
        if (path.length > 1) h += `<polyline points="${path.map((i) => `${(i % C) * S + S / 2},${Math.floor(i / C) * S + S / 2}`).join(' ')}" fill="none" stroke="#ffb000" stroke-width="3" opacity=".7"/>`;
        if (path.length) { const i = path[path.length - 1]; h += `<text x="${(i % C) * S + S / 2}" y="${Math.floor(i / C) * S + S / 2 + 17}" text-anchor="middle" font-size="48" fill="#fff6e0" stroke="#7a1f12" stroke-width="2">♞</text>`; }
        for (let i = 0; i < R * C; i++) h += `<rect class="hit" data-i="${i}" x="${(i % C) * S}" y="${Math.floor(i / C) * S}" width="${S}" height="${S}" fill="transparent"/>`;
        root.innerHTML = h;
        root.querySelectorAll('.hit').forEach((e) => e.addEventListener('click', () => {
          const i = +e.dataset.i;
          if (!path.length || next().includes(i)) { path.push(i); hint = null; ui.sfx('move'); draw(); } else ui.invalid('A horse cannot jump there. Pick a highlighted square.');
        }));
        count.innerHTML = `<span>Visited ${path.length} of ${R * C}</span>`;
        if (path.length === R * C) { ui.status('Every square visited. A perfect tour!'); ui.end('Solved!', `You toured all ${R * C} squares.`); }
        else if (!path.length) ui.status('Tap any square to place the horse.');
        else if (!n.length) ui.status('The horse is stuck. Undo a few moves and try another route.');
        else ui.status('Tap a highlighted square to jump there.');
      }
      draw();
    }
  });

  /* ---------- Tower of Brahma ---------- */
  register({
    id: 'tower-of-brahma', name: 'Tower of Brahma', cat: 'puzzle', region: 'The legend of the temple priests moving 64 golden discs, told of Kashi', aka: 'tower of hanoi discs pegs',
    blurb: 'Move the golden discs to the third needle, never big on small.',
    how: '<p>Move the whole stack of discs from the left needle to the right needle.</p><ul><li>Tap a needle to lift its top disc, then tap another needle to drop it.</li><li>Only one disc moves at a time.</li><li>A disc may never sit on a smaller disc.</li></ul><p>The best possible solution for <i>n</i> discs takes 2<sup>n</sup> minus 1 moves. Legend says when the priests finish 64 discs, the world will end.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#7a1f12"/><rect x="14" y="84" width="132" height="8" rx="3" fill="#3b1d08"/>' + [36, 80, 124].map((x) => `<rect x="${x - 2}" y="20" width="4" height="64" fill="#cfe7f0"/>`).join('') + [0, 1, 2, 3].map((i) => `<rect x="${36 - 20 + i * 4}" y="${76 - i * 9}" width="${40 - i * 8}" height="8" rx="4" fill="#ffb000" stroke="#7a4a00"/>`).join('') + '<rect x="114" y="76" width="20" height="8" rx="4" fill="#ffd76a" stroke="#7a4a00"/></svg>',
    start(stage, ui) {
      const n = +store.get('tob-n', 4);
      const pegs = [Array.from({ length: n }, (_, i) => n - i), [], []];
      let held = null, moves = 0;
      const W = 660, H = 320;
      const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'board-svg', role: 'img', 'aria-label': 'Tower of Brahma' });
      root.style.width = 'min(100%,680px)';
      stage.appendChild(root);
      const info = ui.html('div', '', 'score');
      ui.controls(info, ui.select('Discs', [3, 4, 5, 6, 7, 8].map((k) => [k, k + ' discs']), n, (v) => { store.set('tob-n', +v); CH.restart(false); }));
      const best = store.get('tob-best-' + n, null);
      function draw() {
        let h = `<rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="#2b0f08"/><rect x="20" y="${H - 40}" width="${W - 40}" height="18" rx="6" fill="#8a5a1f"/>`;
        pegs.forEach((p, k) => {
          const x = 120 + k * 210;
          h += `<path d="M${x - 5} ${H - 40}L${x} 50L${x + 5} ${H - 40}Z" fill="#cfe7f0" stroke="#7fb0c4"/>`;
          p.forEach((d, i) => {
            const w = 40 + d * (140 / n), y = H - 40 - (i + 1) * Math.min(28, 220 / n);
            h += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${Math.min(26, 220 / n - 2)}" rx="10" fill="hsl(${42 - d * 3} 95% ${62 - d * 2}%)" stroke="#7a4a00" stroke-width="2"/>`;
          });
          if (held === k) h += `<path d="M${x - 14} 30l14 14 14-14" fill="none" stroke="#ffb000" stroke-width="5"/>`;
          h += `<rect class="hit" data-k="${k}" x="${x - 100}" y="0" width="200" height="${H}" fill="transparent"/>`;
        });
        root.innerHTML = h;
        root.querySelectorAll('.hit').forEach((e) => e.addEventListener('click', () => tap(+e.dataset.k)));
        info.innerHTML = `<span>Moves: ${moves}</span><span>Best possible: ${2 ** n - 1}</span>${best ? `<span>Your record: ${best}</span>` : ''}`;
      }
      function tap(k) {
        if (held === null) { if (pegs[k].length) held = k; }
        else if (held === k) held = null;
        else {
          const d = pegs[held][pegs[held].length - 1], top = pegs[k][pegs[k].length - 1];
          if (top && top < d) { ui.invalid('A bigger disc cannot sit on a smaller one.'); held = null; draw(); return; }
          pegs[k].push(pegs[held].pop()); moves++; held = null; ui.sfx('move');
        }
        ui.status(held === null ? 'Tap a needle to lift its top disc.' : 'Now tap the needle to drop it on.');
        draw();
        if (pegs[2].length === n) {
          const b = store.get('tob-best-' + n, null);
          if (!b || moves < b) store.set('tob-best-' + n, moves);
          ui.end('Solved!', moves === 2 ** n - 1 ? `A perfect ${moves} moves!` : `${moves} moves. The best possible is ${2 ** n - 1}.`);
        }
      }
      ui.status('Tap a needle to lift its top disc.');
      draw();
    }
  });

  /* ---------- Chautisa Yantra ---------- */
  const KHAJ = [7, 12, 1, 14, 2, 13, 8, 11, 16, 3, 10, 5, 9, 6, 15, 4];
  register({
    id: 'chautisa-yantra', name: 'Chautisa Yantra', cat: 'puzzle', region: 'Khajuraho, Madhya Pradesh; carved at the Parshvanath temple in the 10th century', aka: 'magic square 34 numbers',
    blurb: 'Swap numbers until every row, column and diagonal makes 34.',
    how: '<p>The Chautisa Yantra is a 4 by 4 magic square where every line adds up to <b>34</b>.</p><ul><li>The numbers 1 to 16 have been mixed up.</li><li>Tap two cells to swap them.</li><li>The sums at the edges turn green when a line makes 34.</li></ul><p>Make all 4 rows, 4 columns and both diagonals total 34. Any correct square wins, not only the temple\'s.</p>',
    note: 'The temple square is even more magic: its broken diagonals also add to 34',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#f6e3b8"/><g transform="translate(40 6)">' + KHAJ.map((v, i) => `<rect x="${(i % 4) * 20}" y="${Math.floor(i / 4) * 20}" width="20" height="20" fill="${i % 5 === 0 ? '#ffb000' : '#fff'}" stroke="#7a1f12"/><text x="${(i % 4) * 20 + 10}" y="${Math.floor(i / 4) * 20 + 14}" text-anchor="middle" font-size="10" font-weight="700" fill="#7a1f12">${v}</text>`).join('') + '</g><text x="80" y="98" text-anchor="middle" font-size="10" font-weight="700" fill="#0b5d5e">= 34</text></svg>',
    start(stage, ui) {
      const lvl = +store.get('cy-lvl', 5);
      const sq = KHAJ.slice();
      const LINES = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15], [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [0, 5, 10, 15], [3, 6, 9, 12]];
      const ok = () => LINES.every((l) => l.reduce((a, i) => a + sq[i], 0) === 34);
      do { for (let k = 0; k < lvl; k++) { const a = rnd(16), b = rnd(16); [sq[a], sq[b]] = [sq[b], sq[a]]; } } while (ok());
      let sel = null, moves = 0;
      const S = 90, W = 6 * S;
      const root = svg('svg', { viewBox: `0 0 ${W} ${W}`, class: 'board-svg', role: 'img', 'aria-label': 'Magic square' });
      root.style.width = 'min(100%,520px)';
      stage.appendChild(root);
      const info = ui.html('div', '', 'score');
      ui.controls(info, ui.select('Mix', [[3, 'Gentle'], [5, 'Medium'], [10, 'Hard']], lvl, (v) => { store.set('cy-lvl', +v); CH.restart(false); }));
      function draw() {
        let h = `<rect x="${S * 0.8}" y="${S * 0.8}" width="${S * 4.4}" height="${S * 4.4}" rx="14" fill="#7a1f12"/>`;
        sq.forEach((v, i) => {
          const x = S + (i % 4) * S, y = S + Math.floor(i / 4) * S;
          h += `<rect class="hit" data-i="${i}" x="${x + 4}" y="${y + 4}" width="${S - 8}" height="${S - 8}" rx="10" fill="${sel === i ? '#ffb000' : '#fff6e0'}" stroke="#3b1208" stroke-width="2"/><text x="${x + S / 2}" y="${y + S / 2 + 12}" text-anchor="middle" font-size="34" font-weight="700" fill="#3b1208" pointer-events="none">${v}</text>`;
        });
        const sum = (l) => l.reduce((a, i) => a + sq[i], 0);
        const lab = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="22" font-weight="700" fill="${s === 34 ? '#2e9e4f' : '#e8412b'}">${s}</text>`;
        for (let r = 0; r < 4; r++) h += lab(S * 5.45, S * 1.5 + r * S + 8, sum(LINES[r]));
        for (let c = 0; c < 4; c++) h += lab(S * 1.5 + c * S, S * 5.6, sum(LINES[4 + c]));
        h += lab(S * 5.45, S * 5.6, sum(LINES[8])) + lab(S * 5.45, S * 0.55, sum(LINES[9]));
        root.innerHTML = h;
        root.querySelectorAll('.hit').forEach((e) => e.addEventListener('click', () => {
          const i = +e.dataset.i;
          if (sel === null) sel = i;
          else if (sel === i) sel = null;
          else { [sq[sel], sq[i]] = [sq[i], sq[sel]]; sel = null; moves++; ui.sfx('move'); }
          draw();
          if (ok()) { ui.status('Every line makes 34!'); ui.end('Solved!', `The yantra is complete in ${moves} swap${moves === 1 ? '' : 's'}.`); }
        }));
        const good = LINES.filter((l) => sum(l) === 34).length;
        info.innerHTML = `<span>Lines at 34: ${good} of 10</span><span>Swaps: ${moves}</span>`;
        ui.status(sel === null ? 'Tap a number, then another to swap them.' : 'Now tap the number to swap with.');
      }
      draw();
    }
  });

  /* ---------- Ganjifa memory ---------- */
  const AVATARS = [
    ['Matsya', '#2f6fd6', '<path d="M4 20Q18 6 30 20Q18 34 4 20ZM30 20L38 12V28Z" fill="currentColor"/><circle cx="11" cy="18" r="2" fill="#fff"/>'],
    ['Kurma', '#2e9e4f', '<ellipse cx="19" cy="21" rx="13" ry="9" fill="currentColor"/><circle cx="35" cy="20" r="4" fill="currentColor"/><circle cx="9" cy="30" r="3" fill="currentColor"/><circle cx="29" cy="30" r="3" fill="currentColor"/><path d="M12 17h14M10 22h18" stroke="#fff" stroke-width="1.5"/>'],
    ['Varaha', '#6b3d12', '<ellipse cx="18" cy="22" rx="13" ry="9" fill="currentColor"/><rect x="29" y="18" width="8" height="8" rx="3" fill="currentColor"/><path d="M33 28q3 4 0 7" stroke="#fff" stroke-width="2" fill="none"/><path d="M10 30v6M24 30v6" stroke="currentColor" stroke-width="3"/>'],
    ['Narasimha', '#e07a10', '<path d="M20 3l4 7 8-3-2 8 8 4-8 4 3 8-8-2-5 7-4-7-8 3 2-8-8-4 8-4-3-8 8 3Z" fill="currentColor"/><circle cx="20" cy="20" r="8" fill="#ffd76a"/><circle cx="17" cy="18" r="1.5" fill="#000"/><circle cx="23" cy="18" r="1.5" fill="#000"/>'],
    ['Vamana', '#8a3fd1', '<path d="M4 20Q20 2 36 20Z" fill="currentColor"/><path d="M20 20V36q0 3-4 2" stroke="currentColor" stroke-width="3" fill="none"/>'],
    ['Parashurama', '#b8261b', '<path d="M12 36L28 8" stroke="#6b3d12" stroke-width="4"/><path d="M22 6q12 2 14 14L26 16Z" fill="currentColor"/>'],
    ['Rama', '#0b5d5e', '<path d="M10 4Q34 20 10 36" stroke="currentColor" stroke-width="4" fill="none"/><path d="M10 4V36" stroke="currentColor" stroke-width="1.5"/><path d="M6 20H36M36 20l-6-4M36 20l-6 4" stroke="#b8261b" stroke-width="2.5" fill="none"/>'],
    ['Krishna', '#1f4fa8', '<path d="M4 30L36 10" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="24" r="1.5" fill="#fff"/><circle cx="20" cy="20" r="1.5" fill="#fff"/><circle cx="26" cy="16" r="1.5" fill="#fff"/><path d="M30 6q6-4 6 4" stroke="#2e9e4f" stroke-width="2" fill="none"/>'],
    ['Buddha', '#c2185b', '<path d="M20 6q7 9 0 22q-7-13 0-22ZM20 28q-14-2-16-14q12 2 16 14ZM20 28q14-2 16-14q-12 2-16 14Z" fill="currentColor"/><path d="M8 33h24" stroke="currentColor" stroke-width="3"/>'],
    ['Kalki', '#3b3326', '<path d="M8 34L30 6" stroke="#9aa5ad" stroke-width="5" stroke-linecap="round"/><path d="M5 27l9 9M12 30l-5 5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>']
  ];
  register({
    id: 'ganjifa-memory', name: 'Ganjifa Match', cat: 'puzzle', region: 'Round painted Ganjifa cards of Odisha, Sawantwadi and Mysore, with the ten avatars of Vishnu', aka: 'memory cards dashavatara pairs',
    blurb: 'Flip the round Dashavatara cards and find all ten pairs.',
    how: '<p>Twenty round cards lie face down: two of each of the ten avatars of Vishnu, as on Dashavatara Ganjifa packs.</p><ul><li>Tap a card to turn it over, then tap another.</li><li>If they match, they stay face up. If not, they turn back.</li></ul><p>Find all ten pairs in as few turns as you can.</p>',
    note: 'A memory game using Ganjifa art; the real Ganjifa is a trick-taking card game',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#0b5d5e"/>' + [0, 1, 2, 3, 4].map((i) => `<circle cx="${22 + i * 29}" cy="32" r="13" fill="${i === 1 ? '#fff6e0' : '#b8261b'}" stroke="#ffb000" stroke-width="2.5"/><circle cx="${22 + i * 29}" cy="68" r="13" fill="${i === 3 ? '#fff6e0' : '#b8261b'}" stroke="#ffb000" stroke-width="2.5"/>`).join('') + `<g transform="translate(41 22) scale(.5)" color="#2f6fd6">${AVATARS[0][2]}</g><g transform="translate(99 58) scale(.5)" color="#2f6fd6">${AVATARS[0][2]}</g></svg>`,
    start(stage, ui) {
      const deck = shuffle([...AVATARS.keys(), ...AVATARS.keys()]);
      const up = new Set(), done = new Set();
      let first = null, turns = 0, lock = false;
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(6px,1.6vw,14px);width:min(100%,620px)';
      stage.appendChild(wrap);
      const info = ui.html('div', '', 'score');
      ui.controls(info);
      const best = store.get('gm-best', null);
      function draw() {
        wrap.innerHTML = deck.map((a, i) => {
          const face = up.has(i) || done.has(i);
          const [name, col, icon] = AVATARS[a];
          return `<button aria-label="${face ? name : 'Hidden card'}" data-i="${i}" style="aspect-ratio:1;border-radius:50%;border:4px solid ${done.has(i) ? '#2e9e4f' : '#ffb000'};padding:0;cursor:pointer;background:${face ? '#fff6e0' : 'radial-gradient(circle,#e8412b 0 30%,#b8261b 31% 55%,#7a1f12 56%)'};display:grid;place-items:center;color:${col};min-width:0">${face ? `<svg viewBox="0 0 40 46" width="72%"><g>${icon}</g><text x="20" y="45" text-anchor="middle" font-size="6.5" font-weight="700" fill="#3b2a1a">${name}</text></svg>` : '<svg viewBox="0 0 40 40" width="50%"><path d="M20 4l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="#ffb000"/></svg>'}</button>`;
        }).join('');
        wrap.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => flip(+b.dataset.i)));
        info.innerHTML = `<span>Turns: ${turns}</span><span>Pairs: ${done.size / 2} of 10</span>${best ? `<span>Best: ${best} turns</span>` : ''}`;
      }
      async function flip(i) {
        if (lock || up.has(i) || done.has(i)) return;
        up.add(i); ui.sfx('click'); draw();
        if (first === null) { first = i; ui.status('Now find its partner.'); return; }
        turns++;
        if (deck[first] === deck[i]) {
          done.add(first); done.add(i); up.clear(); first = null;
          ui.status(`A pair of ${AVATARS[deck[i]][0]}!`); ui.sfx('ladder'); draw();
          if (done.size === 20) {
            const b = store.get('gm-best', null); if (!b || turns < b) store.set('gm-best', turns);
            ui.end('All pairs found!', `You matched all ten avatars in ${turns} turns.`);
          }
        } else {
          lock = true; ui.status('Not a pair.'); ui.sfx('invalid');
          await ui.wait(850);
          up.clear(); first = null; lock = false; draw(); ui.status('Tap a card to turn it over.');
        }
      }
      ui.status('Tap a card to turn it over.');
      draw();
    }
  });
})();
