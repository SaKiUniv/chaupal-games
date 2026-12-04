/* Card games: Teen Patti (virtual points), Bluff, Indian Rummy. Shared deck and card art. */
(() => {
  const { register, store, rnd, shuffle, esc } = CH;
  const SUITS = ['S', 'H', 'D', 'C'];
  const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
  const SNAME = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
  const RN = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const rname = (r) => RN[r] || String(r);
  const RLONG = { 14: 'Aces', 13: 'Kings', 12: 'Queens', 11: 'Jacks', 10: 'Tens', 9: 'Nines', 8: 'Eights', 7: 'Sevens', 6: 'Sixes', 5: 'Fives', 4: 'Fours', 3: 'Threes', 2: 'Twos' };
  let uid = 0;
  function deck(n = 1, jokers = 0) {
    const d = [];
    for (let k = 0; k < n; k++) for (const s of SUITS) for (let r = 2; r <= 14; r++) d.push({ r, s, id: uid++ });
    for (let k = 0; k < jokers; k++) d.push({ j: true, r: 0, s: 'J', id: uid++ });
    return shuffle(d);
  }
  /* pip positions (percent) for number cards */
  const PIPS = {
    2: [[50, 20], [50, 80]], 3: [[50, 20], [50, 50], [50, 80]], 4: [[30, 20], [70, 20], [30, 80], [70, 80]], 5: [[30, 20], [70, 20], [50, 50], [30, 80], [70, 80]],
    6: [[30, 20], [70, 20], [30, 50], [70, 50], [30, 80], [70, 80]], 7: [[30, 20], [70, 20], [50, 35], [30, 50], [70, 50], [30, 80], [70, 80]],
    8: [[30, 20], [70, 20], [50, 35], [30, 50], [70, 50], [50, 65], [30, 80], [70, 80]], 9: [[30, 18], [70, 18], [30, 39], [70, 39], [50, 50], [30, 61], [70, 61], [30, 82], [70, 82]],
    10: [[30, 18], [70, 18], [50, 29], [30, 39], [70, 39], [30, 61], [70, 61], [50, 71], [30, 82], [70, 82]]
  };
  /* original court emblems: crown (K), lotus (Q), plumed turban (J), sun (A), jester star (joker) */
  const EMB = {
    13: (c) => `<svg viewBox="0 0 60 60"><path d="M8 44 L12 18 L22 30 L30 12 L38 30 L48 18 L52 44 Z" fill="${c}"/><rect x="8" y="44" width="44" height="7" rx="2" fill="${c}"/><circle cx="12" cy="16" r="3.5" fill="#ffb000"/><circle cx="30" cy="10" r="3.5" fill="#ffb000"/><circle cx="48" cy="16" r="3.5" fill="#ffb000"/><circle cx="30" cy="38" r="4" fill="#ffb000"/></svg>`,
    12: (c) => `<svg viewBox="0 0 60 60"><path d="M30 10 C38 20 38 34 30 44 C22 34 22 20 30 10Z" fill="${c}"/><path d="M30 44 C22 40 12 34 8 22 C18 22 26 30 30 44Z" fill="${c}" opacity=".85"/><path d="M30 44 C38 40 48 34 52 22 C42 22 34 30 30 44Z" fill="${c}" opacity=".85"/><path d="M14 48 Q30 56 46 48" stroke="#ffb000" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="30" cy="30" r="3" fill="#ffb000"/></svg>`,
    11: (c) => `<svg viewBox="0 0 60 60"><path d="M10 40 Q10 22 30 20 Q50 22 50 40 Z" fill="${c}"/><path d="M10 40 Q30 34 50 40 L50 46 Q30 40 10 46Z" fill="#ffb000"/><path d="M34 21 Q40 6 50 6 Q44 12 42 22" fill="${c}" stroke="#ffb000" stroke-width="2"/><circle cx="30" cy="27" r="4" fill="#ffb000"/></svg>`,
    14: (c) => `<svg viewBox="0 0 60 60"><g fill="#ffb000">${Array.from({ length: 12 }, (_, i) => `<path d="M30 30 L${30 + Math.cos(i * 0.5236) * 26} ${30 + Math.sin(i * 0.5236) * 26} L${30 + Math.cos(i * 0.5236 + 0.2) * 16} ${30 + Math.sin(i * 0.5236 + 0.2) * 16}Z"/>`).join('')}</g><circle cx="30" cy="30" r="14" fill="${c}"/></svg>`,
    0: () => '<svg viewBox="0 0 60 60"><path d="M30 6 L36 24 L54 24 L40 35 L45 53 L30 42 L15 53 L20 35 L6 24 L24 24Z" fill="#9b3fd1"/><circle cx="30" cy="30" r="7" fill="#ffb000"/></svg>'
  };
  function cardHTML(c, opt = {}) {
    if (opt.back || !c) return `<div class="card back${opt.cls ? ' ' + opt.cls : ''}"${opt.style ? ` style="${opt.style}"` : ''} aria-label="Face-down card"></div>`;
    const red = c.s === 'H' || c.s === 'D';
    const col = c.j ? '#9b3fd1' : red ? '#c8261a' : '#1d1a17';
    const attrs = `class="card${red ? ' red' : ''}${c.j ? ' joker' : ''}${opt.cls ? ' ' + opt.cls : ''}" data-id="${c.id}"${opt.style ? ` style="${opt.style}"` : ''} aria-label="${c.j ? 'Joker' : rname(c.r) + ' of ' + SNAME[c.s]}"`;
    if (c.j) return `<div ${attrs}><span class="ci">J<br>&#9733;</span><span class="emb">${EMB[0]()}</span><span class="jk">JOKER</span><span class="ci br">J<br>&#9733;</span></div>`;
    const corner = `${rname(c.r)}<br>${SYM[c.s]}`;
    let mid;
    if (c.r >= 11) mid = `<span class="emb">${EMB[c.r](col)}</span><span class="cs">${SYM[c.s]}</span>`;
    else mid = `<span class="pips">${PIPS[c.r].map(([x, y]) => `<i style="left:${x}%;top:${y}%${y > 55 ? ';transform:translate(-50%,-50%) rotate(180deg)' : ''}">${SYM[c.s]}</i>`).join('')}</span>`;
    return `<div ${attrs}${opt.tab ? ' tabindex="0" role="button"' : ''}><span class="ci">${corner}</span>${mid}${opt.wild ? '<span class="wild">WILD</span>' : ''}<span class="ci br">${corner}</span></div>`;
  }
  const pl = (on, color, text) => `<span class="pl${on ? ' on' : ''}"><span class="dot" style="background:${color}"></span>${text}</span>`;
  const COLS = ['#e8412b', '#2f6fd6', '#2e9e4f', '#9b3fd1', '#ff8c1a'];
  const CPUN = ['Meera', 'Arjun', 'Kabir', 'Zoya'];
  function seatsFor(ui, LU) {
    let cpuK = 0;
    return Array.from({ length: LU.total }, (_, i) => {
      const human = i < LU.humans;
      return { human, name: human ? (LU.multi ? esc(ui.name(i, `Player ${i + 1}`)) : 'You') : CPUN[cpuK++], color: COLS[i] };
    });
  }
  CH.cards = { deck, cardHTML, SYM, rname };

  /* ---------- Teen Patti ---------- */
  function tpRank(h) {
    const rs = h.map((c) => c.r).sort((a, b) => b - a);
    const flush = h.every((c) => c.s === h[0].s);
    let seq = 0;
    if (rs[0] === 14 && rs[1] === 13 && rs[2] === 12) seq = 16;
    else if (rs[0] === 14 && rs[1] === 3 && rs[2] === 2) seq = 15;
    else if (rs[0] - rs[1] === 1 && rs[1] - rs[2] === 1) seq = rs[0];
    if (rs[0] === rs[2]) return [6, rs[0]];
    if (seq && flush) return [5, seq];
    if (seq) return [4, seq];
    if (flush) return [3, ...rs];
    if (rs[0] === rs[1] || rs[1] === rs[2]) { const p = rs[1], k = rs[0] === rs[1] ? rs[2] : rs[0]; return [2, p, k]; }
    return [1, ...rs];
  }
  const tpCmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  const TPNAME = { 6: 'Trail (three of a kind)', 5: 'Pure sequence', 4: 'Sequence', 3: 'Colour', 2: 'Pair', 1: 'High card' };
  /* rough strength 0..1 of a hand among all three-card hands */
  const tpStrength = (h) => { const r = tpRank(h); return [0, 0.05 + (r[1] - 5) / 9 * 0.65, 0.74 + (r[1] - 2) / 12 * 0.17, 0.92, 0.955, 0.985, 0.998][r[0]]; };
  CH.teenPattiLogic = { rank: tpRank, cmp: tpCmp };
  const tpBanks = {};
  register({
    id: 'teen-patti', name: 'Teen Patti', cat: 'cards', region: 'India\'s favourite three-card game, played here for virtual points only', aka: 'flush three cards flash 3 patti',
    blurb: 'Three cards, blind or seen. Bluff your way to the pot. Virtual points only.',
    how: '<p>Everyone puts a 10-point boot in the pot and gets three cards. <b>Points here are virtual and have no money value.</b></p><ul><li>You may play <b>blind</b> (without looking) for the current stake, or <b>see</b> your cards and then bet double.</li><li><b>Chaal</b> keeps you in at the current stake. <b>Raise</b> doubles the stake. <b>Pack</b> folds.</li><li>When only two players remain, either may ask for a <b>Show</b>. The pot also goes to a show when it reaches 2000 points.</li><li>Hand order: Trail, Pure sequence, Sequence, Colour, Pair, High card. A-K-Q is the top sequence, then A-2-3.</li></ul>',
    note: 'Virtual points only. No real money, no purchases. Rules follow the common home version without side shows',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#0f6a3c"/><ellipse cx="80" cy="56" rx="70" ry="36" fill="#13824a" stroke="#6b3d10" stroke-width="5"/>' + [[-14, 52, 'A', '#c8261a', '♥'], [0, 72, 'A', '#1d1a17', '♠'], [14, 92, 'A', '#c8261a', '♦']].map(([rot, x, r, c, s]) => `<g transform="rotate(${rot} ${x} 70)"><rect x="${x - 14}" y="30" width="28" height="40" rx="4" fill="#fff" stroke="#ccc"/><text x="${x - 9}" y="42" font-size="10" font-weight="700" fill="${c}" font-family="sans-serif">${r}</text><text x="${x}" y="58" font-size="16" text-anchor="middle" fill="${c}">${s}</text></g>`).join('') + '<circle cx="124" cy="78" r="8" fill="#ffb000" stroke="#a86f00" stroke-width="2"/><circle cx="132" cy="72" r="8" fill="#e8412b" stroke="#8f2416" stroke-width="2"/></svg>',
    start(stage, ui) {
      const LU = ui.players([['1-3', 'You vs 2 computers'], ['1-4', 'You vs 3 computers'], ['1-5', 'You vs 4 computers'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players'], ['2-4', '2 players + 2 CPU']], '1-4');
      const lvl = +store.get('teen-patti-lvl', 2);
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('teen-patti-lvl', +v); CH.restart(false); });
      dif.hidden = LU.humans === LU.total;
      const P = seatsFor(ui, LU);
      const bankKey = LU.humans + '-' + LU.total;
      const banks = tpBanks[bankKey] || (tpBanks[bankKey] = P.map((p) => (p.human && !LU.multi ? store.get('tp-bank', 1000) : 1000)));
      const BOOT = 10, POTMAX = 2000;
      P.forEach((p, i) => { if (banks[i] < 200) banks[i] = 1000; p.bank = banks[i]; p.out = false; p.seen = false; p.bet = 0; p.note = ''; });
      const d = deck(1);
      P.forEach((p) => { p.hand = [d.pop(), d.pop(), d.pop()]; });
      let pot = 0, stake = BOOT, turn = 0, reveal = false, viewer = LU.multi ? -1 : 0, resolve = null, circuits = 0;
      P.forEach((p) => { p.bank -= BOOT; pot += BOOT; });
      const table = ui.html('div', '', 'felt tp');
      stage.appendChild(table);
      const seatPos = (i) => { const n = P.length, a = Math.PI / 2 + (i / n) * Math.PI * 2; return [50 + Math.cos(a) * 40, 50 + Math.sin(a) * 36]; };
      const save = () => { P.forEach((p, i) => { banks[i] = p.bank; }); if (!LU.multi) store.set('tp-bank', P[0].bank); };
      function draw() {
        table.innerHTML = `<div class="pot"><b>${pot}</b><span>pot</span><small>stake ${stake} blind / ${stake * 2} seen</small><div class="chips">${Array.from({ length: Math.min(12, Math.ceil(pot / 40)) }, (_, k) => `<i style="--k:${k};background:${['#ffb000', '#e8412b', '#2f6fd6', '#2e9e4f'][k % 4]}"></i>`).join('')}</div></div>` +
          P.map((p, i) => {
            const [x, y] = seatPos(i);
            const show = reveal ? !p.out : (i === viewer && p.seen);
            return `<div class="seat${i === turn && !reveal ? ' on' : ''}${p.out ? ' out' : ''}" style="left:${x}%;top:${y}%;--pc:${p.color}"><div class="hand3">${p.hand.map((c, k) => cardHTML(c, { back: !show, cls: 'deal', style: `--d:${(k * P.length + i) * 0.06}s` })).join('')}</div><div class="tag"><b>${p.name}</b> <span>${p.bank}</span><em>${p.out ? 'Packed' : p.seen ? 'Seen' : 'Blind'}${p.note ? ' &middot; ' + p.note : ''}</em></div></div>`;
          }).join('');
        ui.turn(P.map((p, i) => pl(i === turn && !reveal, p.color, `${p.name}: ${p.bank}`)).join(''));
      }
      const active = () => P.filter((p) => !p.out);
      const cost = (p, raise) => (p.seen ? 2 : 1) * stake * (raise ? 2 : 1);
      const seeBtn = ui.button('See cards', () => resolve && resolve('see'), 'ghost');
      const packBtn = ui.button('Pack', () => resolve && resolve('pack'), 'ghost');
      const chaalBtn = ui.button('Chaal', () => resolve && resolve('chaal'));
      const raiseBtn = ui.button('Raise', () => resolve && resolve('raise'), 'alt');
      const showBtn = ui.button('Show', () => resolve && resolve('show'), 'alt');
      const note = ui.html('p', 'Virtual points only. No real money.', 'vnote');
      ui.controls(chaalBtn, raiseBtn, seeBtn, showBtn, packBtn, ...LU.el, dif, note);
      const btns = [seeBtn, packBtn, chaalBtn, raiseBtn, showBtn];
      const setBtns = (p) => {
        const on = !!p;
        btns.forEach((b) => { b.disabled = !on; });
        if (!p) return;
        seeBtn.disabled = p.seen;
        chaalBtn.innerHTML = `${p.seen ? 'Chaal' : 'Blind'} ${cost(p)}`;
        raiseBtn.innerHTML = `Raise ${cost(p, true)}`;
        raiseBtn.disabled = p.bank < cost(p, true);
        chaalBtn.disabled = p.bank < cost(p);
        showBtn.disabled = active().length !== 2 || p.bank < cost(p);
        showBtn.innerHTML = `Show ${cost(p)}`;
      };
      function cpuAct(p) {
        const str = tpStrength(p.hand), others = active().length;
        if (!p.seen) {
          const blindFor = [0, 1, 2, 3][lvl] + rnd(2);
          if (circuits >= blindFor || stake >= 80) return 'see';
          return Math.random() < 0.2 && lvl > 1 ? 'raise' : 'chaal';
        }
        const thresholdPack = [0, 0.25, 0.4, 0.45][lvl] + (stake > 40 ? 0.1 : 0) - (others > 2 ? 0 : 0.05);
        const bluff = Math.random() < [0, 0.06, 0.12, 0.15][lvl];
        if (str < thresholdPack && !bluff) return 'pack';
        if (others === 2 && (str > 0.8 || (circuits > 3 && str > 0.55))) return 'show';
        if ((str > 0.85 || bluff) && p.bank > cost(p, true) * 3 && stake < 160) return 'raise';
        if (str < 0.6 && stake >= 80 && Math.random() < 0.5) return 'pack';
        return 'chaal';
      }
      async function settle(list, why) {
        reveal = true;
        const ranked = list.map((p) => ({ p, r: tpRank(p.hand) })).sort((a, b) => tpCmp(b.r, a.r));
        const w = ranked[0].p;
        w.bank += pot;
        const won = pot; pot = 0;
        save(); draw();
        ui.sfx('shuffle');
        const lines = ranked.map(({ p, r }) => `${p.name}: ${TPNAME[r[0]]}`).join('; ');
        ui.status(`${why} ${w.name} wins ${won} points with ${TPNAME[ranked[0].r[0]].toLowerCase()}.`);
        const meWon = !LU.multi && w === P[0];
        if (LU.multi && w.human) ui.end(`${w.name} wins!`, `${w.name} takes ${won} points. ${lines}.`, 'x');
        else if (LU.multi) ui.end(`${w.name} wins`, `${w.name} takes ${won} points. ${lines}.`, 'x');
        else ui.end(meWon ? 'You win!' : `${w.name} wins`, `${meWon ? 'You take' : w.name + ' takes'} ${won} points. ${list.length > 1 ? lines + '.' : 'Everyone else packed.'} Your balance: ${P[0].bank} virtual points.`, meWon ? 'w' : 'l');
      }
      async function loop() {
        draw(); ui.sfx('shuffle');
        await ui.wait(700);
        let actedThisCircuit = 0;
        for (;;) {
          const live = active();
          if (live.length === 1) return settle(live, 'Everyone else packed.');
          if (pot >= POTMAX || circuits >= 8) return settle(live, 'The pot is full, so it goes to a show.');
          const p = P[turn];
          if (p.out) { turn = (turn + 1) % P.length; continue; }
          let act;
          if (p.human) {
            if (LU.multi) { viewer = -1; draw(); await ui.privacy(p.name); viewer = turn; draw(); }
            setBtns(p);
            ui.status(`${LU.multi ? p.name + ': you' : 'You'} ${p.seen ? 'have seen your cards.' : 'are playing blind.'} Chaal, raise${active().length === 2 ? ', show' : ''} or pack.`);
            for (;;) {
              act = await new Promise((r) => { resolve = r; });
              resolve = null;
              if (act === 'see') { p.seen = true; ui.sfx('card'); draw(); setBtns(p); ui.status(`${LU.multi ? p.name + ', y' : 'Y'}ou hold ${TPNAME[tpRank(p.hand)[0]].toLowerCase()}. Now chaal (${cost(p)}), raise or pack.`); continue; }
              break;
            }
            setBtns(null);
          } else {
            ui.status(`${p.name} is thinking...`);
            await ui.wait(650);
            act = cpuAct(p);
            if (act === 'see') { p.seen = true; p.note = 'looked'; draw(); await ui.wait(450); act = cpuAct(p); if (act === 'see') act = 'chaal'; }
            p.note = '';
          }
          if (act === 'pack') { p.out = true; p.note = ''; ui.sfx('swish'); ui.status(`${p.name} packs.`); }
          else {
            const raise = act === 'raise';
            if (raise) stake *= 2;
            const c = cost(p);
            p.bank -= c; pot += c;
            ui.sfx('coin');
            p.note = raise ? `raised ${c}` : act === 'show' ? `show ${c}` : `${p.seen ? 'chaal' : 'blind'} ${c}`;
            ui.status(`${p.name} ${raise ? 'raises to' : act === 'show' ? 'pays for a show,' : p.seen ? 'plays chaal for' : 'plays blind for'} ${c}.`);
            if (act === 'show') { draw(); await ui.wait(600); return settle(active(), 'Show!'); }
          }
          draw();
          if (LU.multi && p.human) viewer = -1;
          await ui.wait(500);
          actedThisCircuit++;
          if (actedThisCircuit >= active().length) { circuits++; actedThisCircuit = 0; }
          do turn = (turn + 1) % P.length; while (P[turn].out);
        }
      }
      setBtns(null);
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Bluff ---------- */
  register({
    id: 'bluff', name: 'Bluff', cat: 'cards', region: 'The noisy family card game of Indian holidays, also called Cheat', aka: 'cheat i doubt it bullshit liar',
    blurb: 'Play cards face down, claim anything, and catch the liars.',
    how: '<p>All the cards are dealt. Get rid of your hand first.</p><ul><li>The player who starts a round names a rank, then plays 1 to 4 cards face down, <b>claiming</b> they are that rank.</li><li>Next players must claim the same rank, or <b>pass</b>. Your cards do not have to be true!</li><li>Before your move you may <b>call Bluff</b> on the previous play. If it was a lie, that player takes the whole pile. If it was true, you take it.</li><li>When everyone passes, the pile is cleared and the last player to play starts a new round.</li></ul>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#0d5a34"/>' + [0, 1, 2, 3].map((k) => `<rect x="${52 + k * 6}" y="${26 - k * 2}" width="36" height="50" rx="5" fill="#7a1530" stroke="#ffb000" stroke-width="2" transform="rotate(${k * 7 - 10} 70 50)"/>`).join('') + '<g transform="translate(104 22)"><circle r="16" fill="#fff"/><path d="M-6 16 L-12 26 L2 15Z" fill="#fff"/><text y="7" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="20" fill="#e8412b">?!</text></g></svg>',
    start(stage, ui) {
      const LU = ui.players([['1-3', 'You vs 2 computers'], ['1-4', 'You vs 3 computers'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players'], ['2-4', '2 players + 2 CPU']], '1-4');
      const lvl = +store.get('bluff-lvl', 2);
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('bluff-lvl', +v); CH.restart(false); });
      dif.hidden = LU.humans === LU.total;
      const P = seatsFor(ui, LU);
      const d = deck(1);
      P.forEach((p) => { p.hand = []; });
      d.forEach((c, i) => P[i % P.length].hand.push(c));
      P.forEach((p) => p.hand.sort((a, b) => a.r - b.r || a.s.localeCompare(b.s)));
      let pile = [], last = null, rank = 0, passes = 0, turn = 0, roundStarter = 0, viewer = LU.multi ? -1 : 0, sel = new Set(), resolve = null;
      const table = ui.html('div', '', 'felt bl');
      const handEl = ui.html('div', '', 'hand');
      const box = ui.html('div', '', 'cardtable'); box.append(table, handEl); stage.append(box);
      const rankSel = document.createElement('select');
      rankSel.innerHTML = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((r) => `<option value="${r}">${RLONG[r]}</option>`).join('');
      const rankLab = ui.html('label', '<span>Claim</span>'); rankLab.appendChild(rankSel);
      const playBtn = ui.button('Play cards', () => resolve && resolve('play'));
      const passBtn = ui.button('Pass', () => resolve && resolve('pass'), 'ghost');
      const callBtn = ui.button('Call Bluff!', () => resolve && resolve('call'), 'alt');
      ui.controls(callBtn, rankLab, playBtn, passBtn, ...LU.el, dif);
      const seatPos = (i) => { const n = P.length, a = Math.PI / 2 + (i / n) * Math.PI * 2; return [50 + Math.cos(a) * 41, 50 + Math.sin(a) * 34]; };
      function draw(flash) {
        table.innerHTML = `<div class="pot pile">${pile.length ? `<div class="stack">${pile.slice(-6).map((_, k) => cardHTML(null, { back: true, style: `transform:translate(-50%,-50%) rotate(${(k * 37) % 30 - 15}deg)` })).join('')}</div>` : ''}<b>${pile.length}</b><span>in the pile</span>${rank ? `<small>Round: ${RLONG[rank]}</small>` : '<small>New round</small>'}${flash ? `<div class="flip">${flash}</div>` : ''}</div>` +
          P.map((p, i) => { const [x, y] = seatPos(i); return `<div class="seat${i === turn ? ' on' : ''}" style="left:${x}%;top:${y}%;--pc:${p.color}"><div class="fan">${p.hand.slice(0, 8).map(() => cardHTML(null, { back: true, cls: 'mini' })).join('')}</div><div class="tag"><b>${p.name}</b> <span>${p.hand.length} card${p.hand.length === 1 ? '' : 's'}</span>${last && last.who === i ? `<em>claimed ${last.n} ${RLONG[last.rank].toLowerCase()}</em>` : ''}</div></div>`; }).join('');
        const me = P[viewer];
        handEl.innerHTML = me ? me.hand.map((c) => cardHTML(c, { cls: sel.has(c.id) ? 'up' : '', tab: true })).join('') : '<p class="hidden-hand">Cards are hidden until the next player takes the device.</p>';
        handEl.querySelectorAll('.card').forEach((el) => el.addEventListener('click', () => {
          if (!resolve || viewer !== turn) return;
          const id = +el.dataset.id;
          if (sel.has(id)) sel.delete(id); else if (sel.size < 4) sel.add(id); else return ui.invalid('You can play at most 4 cards.');
          ui.sfx('card'); draw(); setBtns();
        }));
        ui.turn(P.map((p, i) => pl(i === turn, p.color, `${p.name}: ${p.hand.length}`)).join(''));
      }
      function setBtns(off) {
        const me = P[turn];
        const mine = !off && resolve && me.human;
        callBtn.disabled = !mine || !last || last.who === turn || last.called;
        playBtn.disabled = !mine || sel.size === 0;
        passBtn.disabled = !mine || !rank;
        rankSel.disabled = !mine || !!rank;
        if (rank) rankSel.value = rank;
        playBtn.textContent = sel.size ? `Play ${sel.size} as ${RLONG[rank || +rankSel.value].toLowerCase()}` : 'Select cards to play';
      }
      rankSel.addEventListener('change', () => setBtns());
      const count = (p, r) => p.hand.filter((c) => c.r === r).length;
      function cpuCall(p) {
        if (!last || last.who === P.indexOf(p)) return false;
        const mine = count(p, last.rank);
        if (mine + last.n > 4) return true;
        if (P[last.who].hand.length === 0) return lvl > 1 || Math.random() < 0.5;
        const pr = [0, 0.12, 0.18, 0.22][lvl] * last.n + (pile.length > 8 ? -0.08 : 0) + (mine >= 2 ? 0.15 : 0);
        return Math.random() < pr;
      }
      function cpuPlay(p) {
        if (!rank) {
          const counts = {}; p.hand.forEach((c) => { counts[c.r] = (counts[c.r] || 0) + 1; });
          const r = +Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
          return { cards: p.hand.filter((c) => c.r === r).slice(0, 4), rank: r };
        }
        const real = p.hand.filter((c) => c.r === rank);
        if (real.length) {
          const cards = real.slice(0, 4);
          if (lvl === 3 && cards.length < 4 && Math.random() < 0.3) { const extra = p.hand.find((c) => c.r !== rank); if (extra) cards.push(extra); }
          return { cards, rank };
        }
        const bluffP = [0, 0.75, 0.55, 0.45][lvl] + (p.hand.length <= 3 ? 0.3 : 0);
        if (Math.random() < bluffP || p.hand.length === 1) {
          const sorted = p.hand.slice().sort((a, b) => count(p, a.r) - count(p, b.r));
          return { cards: sorted.slice(0, Math.random() < 0.3 && lvl > 1 ? 2 : 1), rank };
        }
        return null;
      }
      async function challenge(caller) {
        const L = last; L.called = true;
        const truth = L.cards.every((c) => c.r === L.rank);
        const flash = L.cards.map((c) => cardHTML(c, { cls: 'deal' })).join('');
        ui.sfx('card');
        draw(`<p>${P[caller].name} calls Bluff on ${P[L.who].name}!</p><div class="row">${flash}</div>`);
        await ui.wait(1500);
        const loser = truth ? caller : L.who;
        P[loser].hand.push(...pile);
        P[loser].hand.sort((a, b) => a.r - b.r || a.s.localeCompare(b.s));
        ui.sfx(truth ? 'invalid' : 'capture');
        ui.status(truth ? `It was true! ${P[caller].name} picks up ${pile.length} cards.` : `Caught! ${P[L.who].name} was bluffing and picks up ${pile.length} cards.`);
        pile = []; rank = 0; passes = 0; last = null;
        turn = truth ? L.who : caller;
        roundStarter = turn;
        if (truth && P[L.who].hand.length === 0) return L.who;
        draw();
        await ui.wait(1400);
        return -1;
      }
      async function loop() {
        draw(); ui.sfx('shuffle');
        await ui.wait(600);
        for (;;) {
          const p = P[turn];
          /* winner check: the previous player emptied their hand and nobody called */
          if (last && P[last.who].hand.length === 0 && last.who !== turn) {
            let called = false;
            if (p.human) { called = await humanDecideCall(p); }
            else { await ui.wait(500); called = cpuCall(p); }
            if (called) { const w = await challenge(turn); if (w >= 0) return finish(w); continue; }
            return finish(last.who);
          }
          let act, play = null;
          if (p.human) {
            if (LU.multi) { viewer = -1; draw(); await ui.privacy(p.name); viewer = turn; }
            sel.clear(); draw(); setBtns();
            ui.status(`${LU.multi ? p.name + ': ' : ''}${rank ? `Claim ${RLONG[rank].toLowerCase()} or pass.` : 'Start a round: pick a rank to claim and select 1 to 4 cards.'}${last && last.who !== turn ? ` ${P[last.who].name} claimed ${last.n} ${RLONG[last.rank].toLowerCase()}. Call Bluff?` : ''}`);
            for (;;) {
              act = await new Promise((r) => { resolve = r; setBtns(); });
              resolve = null; setBtns(true);
              if (act === 'play' && !sel.size) { ui.invalid('Select cards first.'); continue; }
              break;
            }
            if (act === 'play') { play = { cards: p.hand.filter((c) => sel.has(c.id)), rank: rank || +rankSel.value }; sel.clear(); }
          } else {
            ui.status(`${p.name} is thinking...`);
            await ui.wait(700);
            if (cpuCall(p)) act = 'call';
            else { play = cpuPlay(p); act = play ? 'play' : 'pass'; }
          }
          if (act === 'call') { const w = await challenge(turn); if (w >= 0) return finish(w); continue; }
          if (act === 'pass') {
            passes++;
            ui.sfx('swish'); ui.status(`${p.name} passes.`);
            if (last && passes >= P.length - 1) {
              ui.status(`Everyone passed. The pile of ${pile.length} is cleared. ${P[last.who].name} starts a new round.`);
              pile = []; rank = 0; passes = 0; turn = last.who; last = null; roundStarter = turn;
              draw(); await ui.wait(1200);
              if (P[turn].hand.length === 0) return finish(turn);
              continue;
            }
          } else {
            rank = play.rank;
            p.hand = p.hand.filter((c) => !play.cards.includes(c));
            pile.push(...play.cards);
            last = { who: turn, cards: play.cards, rank, n: play.cards.length };
            passes = 0;
            ui.sfx('card');
            ui.status(`${p.name} plays ${play.cards.length} card${play.cards.length > 1 ? 's' : ''}: "${play.cards.length} ${RLONG[rank].toLowerCase()}"`);
          }
          if (LU.multi && p.human) viewer = -1;
          draw();
          await ui.wait(700);
          turn = (turn + 1) % P.length;
          void roundStarter;
        }
      }
      async function humanDecideCall(p) {
        if (LU.multi) { viewer = -1; draw(); await ui.privacy(p.name); viewer = turn; }
        draw();
        ui.status(`${P[last.who].name} played their last cards claiming ${last.n} ${RLONG[last.rank].toLowerCase()}. Call Bluff, or let them win?`);
        passBtn.textContent = 'Let it go';
        const act = await new Promise((r) => { resolve = r; callBtn.disabled = false; passBtn.disabled = false; playBtn.disabled = true; rankSel.disabled = true; });
        resolve = null; passBtn.textContent = 'Pass';
        return act === 'call';
      }
      function finish(w) {
        viewer = LU.multi ? -1 : 0; draw();
        const p = P[w];
        ui.status(`${p.name} has no cards left!`);
        if (LU.multi) ui.end(`${p.name} wins!`, `${p.name} emptied their hand first.`, p.human ? 'x' : 'l');
        else ui.end(w === 0 ? 'You win!' : `${p.name} wins`, w === 0 ? 'You got rid of every card.' : `${p.name} emptied their hand first.`);
      }
      setBtns(true);
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });

  /* ---------- Indian Rummy (13 cards, 2 decks, printed and wild jokers) ---------- */
  const pts = (c, wild) => (c.j || c.r === wild ? 0 : c.r >= 10 ? 10 : c.r);
  /* find the best arrangement of a hand into sequences and sets */
  function analyze(hand, wild) {
    const n = hand.length;
    const isJ = (c) => c.j || c.r === wild;
    const melds = [];
    /* sequences: same suit, consecutive, ace low or high; jokers may fill gaps */
    for (const s of SUITS) {
      const by = {};
      hand.forEach((c, i) => { if (!isJ(c) && c.s === s) { (by[c.r] = by[c.r] || []).push(i); if (c.r === 14) (by[1] = by[1] || []).push(i); } });
      for (let a = 1; a <= 12; a++) {
        for (let L = 3; a + L - 1 <= 14; L++) {
          const nat = [], need = [];
          let ok = true;
          for (let r = a; r < a + L; r++) {
            if (by[r] && by[r].length) nat.push(by[r]); else need.push(r);
          }
          if (nat.length < 1) ok = false;
          if (!ok || need.length > 4) continue;
          /* choose the first index of each rank (duplicates handled by alternative picks) */
          const pick = nat.map((x) => x[0]);
          if (new Set(pick).size !== pick.length) continue;
          melds.push({ idx: pick, jk: need.length, type: need.length ? 'seq' : 'pure', pts: 0 });
          const dup = nat.findIndex((x) => x.length > 1);
          if (dup >= 0) { const alt = pick.slice(); alt[dup] = nat[dup][1]; if (new Set(alt).size === alt.length) melds.push({ idx: alt, jk: need.length, type: need.length ? 'seq' : 'pure' }); }
        }
      }
    }
    /* sets: same rank, different suits, 3 or 4 cards */
    for (let r = 2; r <= 14; r++) {
      const bySuit = {};
      hand.forEach((c, i) => { if (!isJ(c) && c.r === r && bySuit[c.s] === undefined) bySuit[c.s] = i; });
      const idx = Object.values(bySuit);
      const subsets = [];
      const rec = (k, cur) => { if (k === idx.length) { if (cur.length) subsets.push(cur.slice()); return; } rec(k + 1, cur); cur.push(idx[k]); rec(k + 1, cur); cur.pop(); };
      rec(0, []);
      subsets.forEach((sub) => { for (let jk = Math.max(0, 3 - sub.length); sub.length + jk <= 4; jk++) if (sub.length >= 1 && sub.length + jk >= 3) melds.push({ idx: sub, jk, type: 'set' }); });
    }
    melds.forEach((m) => { m.mask = m.idx.reduce((a, i) => a | (1 << i), 0); m.pts = m.idx.reduce((a, i) => a + pts(hand[i], wild), 0); });
    const jIdx = hand.map((c, i) => (isJ(c) ? i : -1)).filter((i) => i >= 0);
    const total = hand.reduce((a, c) => a + pts(c, wild), 0);
    /* memo: key = mask of used natural cards + jokers used; value = best per flag (pure 0/1, seq 0..2) */
    const memo = new Map();
    const flagIdx = (p, q) => p * 3 + q;
    function rec(mask, jUsed) {
      const key = mask * 16 + jUsed;
      if (memo.has(key)) return memo.get(key);
      const best = Array(6).fill(null);
      let i = 0;
      while (i < n && ((mask >> i) & 1 || isJ(hand[i]))) i++;
      if (i >= n) { best[0] = { cov: 0, list: [] }; memo.set(key, best); return best; }
      const put = (f, cov, list) => { if (!best[f] || best[f].cov < cov) best[f] = { cov, list }; };
      /* leave card i out (deadwood) or let it act as a joker later */
      const sub = rec(mask | (1 << i), jUsed);
      sub.forEach((r, f) => { if (r) put(f, r.cov, r.list); });
      for (const m of melds) {
        if (!(m.mask & (1 << i)) || (m.mask & mask)) continue;
        const jAvail = jIdx.length - jUsed;
        if (m.jk > jAvail) continue;
        const r2 = rec(mask | m.mask, jUsed + m.jk);
        r2.forEach((r, f) => {
          if (!r) return;
          const p = Math.min(1, Math.floor(f / 3) + (m.type === 'pure' ? 1 : 0)), q = Math.min(2, (f % 3) + (m.type !== 'set' ? 1 : 0));
          put(flagIdx(p, q), r.cov + m.pts, [m, ...r.list]);
        });
      }
      memo.set(key, best);
      return best;
    }
    const res = rec(0, 0);
    /* jokers not consumed by melds are free (0 points), so they never add deadwood */
    const full = res[flagIdx(1, 2)];
    let dead, groups, valid = false;
    if (full) {
      dead = total - full.cov; groups = full.list; valid = dead === 0;
    } else if (res[flagIdx(1, 1)] || res[flagIdx(1, 0)]) {
      const r = res[flagIdx(1, 1)] || res[flagIdx(1, 0)];
      const pure = r.list.find((m) => m.type === 'pure');
      dead = total - pure.pts; groups = r.list;
    } else {
      dead = total; groups = (res.filter(Boolean).sort((a, b) => b.cov - a.cov)[0] || { list: [] }).list;
    }
    /* assign concrete jokers to groups for display */
    const used = new Set(groups.flatMap((m) => m.idx));
    const freeJ = jIdx.filter((k) => !used.has(k));
    const shown = groups.map((m) => ({ type: m.type, idx: m.idx.concat(freeJ.splice(0, m.jk)) }));
    const potential = res.filter(Boolean).reduce((a, r) => Math.max(a, r.cov), 0);
    return { valid, dead: Math.min(80, dead), groups: shown, rest: hand.map((_, k) => k).filter((k) => !shown.some((g) => g.idx.includes(k))), score: total - potential };
  }
  CH.rummyLogic = { analyze };
  register({
    id: 'indian-rummy', name: 'Indian Rummy', cat: 'cards', region: 'The 13-card rummy played across India, here for fun points only', aka: 'paplu 13 card rummy jokers sequence set',
    blurb: 'Make sequences and sets from 13 cards, with wild jokers.',
    how: '<p>Each player gets 13 cards. One card is turned up as the <b>wild joker</b>: every card of that rank (and the printed jokers) can stand in for any card.</p><ul><li>On your turn <b>draw</b> one card from the closed deck or the open pile, then <b>discard</b> one.</li><li>Arrange all 13 cards into <b>sequences</b> (3 or more in a row, same suit) and <b>sets</b> (3 or 4 of a rank, different suits).</li><li>You need at least <b>two sequences</b>, and one of them must be <b>pure</b> (no jokers).</li><li>When your hand is complete, select the card to throw and press <b>Declare</b>.</li></ul><p>Your hand is grouped automatically. Losers score their unmatched card points (face cards 10, max 80).</p>',
    note: 'Points rummy, single deal, two decks with two printed jokers. Fun points only',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#0f6a3c"/>' + [['5', '♥', '#c8261a'], ['6', '♥', '#c8261a'], ['7', '♥', '#c8261a'], ['K', '♠', '#1d1a17'], ['K', '♦', '#c8261a'], ['K', '♣', '#1d1a17']].map(([r, s, c], i) => `<g transform="translate(${14 + i * 22 + (i > 2 ? 8 : 0)} 26)"><rect width="26" height="38" rx="4" fill="#fff" stroke="#bbb"/><text x="4" y="12" font-size="10" font-weight="700" fill="${c}" font-family="sans-serif">${r}</text><text x="13" y="28" font-size="14" text-anchor="middle" fill="${c}">${s}</text></g>`).join('') + '<path d="M14 72h70M100 72h56" stroke="#ffb000" stroke-width="3"/></svg>',
    start(stage, ui) {
      const LU = ui.players([['1-2', 'You vs 1 computer'], ['1-3', 'You vs 2 computers'], ['1-4', 'You vs 3 computers'], ['2-2', '2 players'], ['3-3', '3 players']], '1-2');
      const lvl = +store.get('indian-rummy-lvl', 2);
      const dif = ui.select('Computer', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], lvl, (v) => { store.set('indian-rummy-lvl', +v); CH.restart(false); });
      dif.hidden = LU.humans === LU.total;
      const P = seatsFor(ui, LU);
      let stock = deck(2, 2);
      P.forEach((p) => { p.hand = stock.splice(0, 13); });
      let wildCard = stock.pop();
      const wild = wildCard.j ? 14 : wildCard.r;
      stock.unshift(wildCard);
      let open = [stock.pop()];
      let turn = 0, phase = 'draw', viewer = LU.multi ? -1 : 0, selId = null, resolve = null, drawnId = null;
      const table = ui.html('div', '', 'felt rm');
      const handEl = ui.html('div', '', 'hand rmhand');
      const box = ui.html('div', '', 'cardtable'); box.append(table, handEl); stage.append(box);
      const discardBtn = ui.button('Discard', () => resolve && resolve({ act: 'discard' }));
      const declareBtn = ui.button('Declare', () => resolve && resolve({ act: 'declare' }), 'alt');
      const info = ui.html('p', '', 'vnote');
      ui.controls(discardBtn, declareBtn, info, ...LU.el, dif);
      const seatPos = (i) => { const n = P.length, a = Math.PI / 2 + (i / n) * Math.PI * 2; return [50 + Math.cos(a) * 42, 50 + Math.sin(a) * 38]; };
      const GN = { pure: 'Pure sequence', seq: 'Sequence', set: 'Set' };
      function draw() {
        const topOpen = open[open.length - 1];
        table.innerHTML = `<div class="decks"><button class="pile-btn" data-pile="stock" aria-label="Draw from closed deck">${cardHTML(null, { back: true })}<span>Deck ${stock.length}</span></button><div class="wildc">${cardHTML(wildCard, { wild: true })}<span>Wild: ${rname(wild)}s</span></div><button class="pile-btn" data-pile="open" aria-label="Take the open card" ${topOpen ? '' : 'disabled'}>${topOpen ? cardHTML(topOpen) : '<div class="card empty"></div>'}<span>Open pile</span></button></div>` +
          P.map((p, i) => { if (i === viewer) return ''; const [x, y] = seatPos(i); return `<div class="seat${i === turn ? ' on' : ''}" style="left:${x}%;top:${y}%;--pc:${p.color}"><div class="fan">${p.hand.slice(0, 10).map(() => cardHTML(null, { back: true, cls: 'mini' })).join('')}</div><div class="tag"><b>${p.name}</b> <span>${p.hand.length} cards</span></div></div>`; }).join('');
        table.querySelectorAll('[data-pile]').forEach((b) => b.addEventListener('click', () => resolve && phase === 'draw' && resolve({ act: 'draw', from: b.dataset.pile })));
        const me = P[viewer];
        if (!me) { handEl.innerHTML = '<p class="hidden-hand">Cards are hidden until the next player takes the device.</p>'; info.textContent = ''; }
        else {
          const a = analyze(me.hand, wild);
          handEl.innerHTML = a.groups.map((g) => `<div class="grp g-${g.type}"><div class="cards">${g.idx.map((k) => cardOf(me.hand[k])).join('')}</div><small>${GN[g.type]}</small></div>`).join('') + (a.rest.length ? `<div class="grp g-rest"><div class="cards">${a.rest.sort((x, y) => me.hand[x].s.localeCompare(me.hand[y].s) || me.hand[x].r - me.hand[y].r).map((k) => cardOf(me.hand[k])).join('')}</div><small>Unmatched</small></div>` : '');
          handEl.querySelectorAll('.card').forEach((el) => el.addEventListener('click', () => { if (!resolve || phase !== 'discard') return; selId = +el.dataset.id; ui.sfx('card'); draw(); setBtns(); }));
          info.innerHTML = `${me.hand.length === 14 ? 'After discarding: ' : ''}Unmatched points: <b>${me.hand.length === 14 && selId !== null ? analyze(me.hand.filter((c) => c.id !== selId), wild).dead : a.dead}</b>${a.valid ? ' &middot; ready to declare!' : ''}`;
        }
        ui.turn(P.map((p, i) => pl(i === turn, p.color, `${p.name}${p.human ? '' : ''}`)).join('') + `<span class="pl">Wild: ${rname(wild)}</span>`);
      }
      const cardOf = (c) => cardHTML(c, { cls: (c.id === selId ? 'up' : '') + (c.id === drawnId ? ' fresh' : ''), wild: !c.j && c.r === wild, tab: true });
      function setBtns() {
        const me = P[turn];
        const mine = resolve && me.human && phase === 'discard';
        discardBtn.disabled = !mine || selId === null;
        declareBtn.disabled = !mine || selId === null;
      }
      const takeOpenOK = (c) => c && !c.j && c.r !== wild;
      function cpuTurn(p) {
        const top = open[open.length - 1];
        const base = analyze(p.hand, wild).score;
        let from = 'stock';
        if (takeOpenOK(top) && lvl > 1) {
          const withTop = p.hand.concat(top);
          const bestAfter = Math.min(...withTop.filter((c) => c !== top).map((c) => analyze(withTop.filter((x) => x !== c), wild).score));
          if (bestAfter < base - 1) from = 'open';
        } else if (takeOpenOK(top) && lvl === 1 && Math.random() < 0.25) from = 'open';
        return from;
      }
      function cpuDiscard(p) {
        let best = null;
        for (const c of p.hand) {
          if (c.j || c.r === wild) continue;
          const rest = p.hand.filter((x) => x !== c);
          const a = analyze(rest, wild);
          const v = (a.valid ? -1000 : 0) + a.score + (lvl === 1 ? Math.random() * 25 : lvl === 2 ? Math.random() * 4 : 0) - (c.r >= 10 ? 0.5 : 0);
          if (!best || v < best.v) best = { c, v, valid: a.valid };
        }
        return best || { c: p.hand[0], v: 0, valid: false };
      }
      async function loop() {
        draw(); ui.sfx('shuffle');
        await ui.wait(500);
        for (;;) {
          const p = P[turn];
          if (!stock.length) { const top = open.pop(); stock = shuffle(open); open = [top]; ui.status('The deck ran out, so the open pile was shuffled back in.'); }
          if (p.human) {
            if (LU.multi) { viewer = -1; draw(); await ui.privacy(p.name); viewer = turn; }
            phase = 'draw'; selId = null; drawnId = null; draw(); setBtns();
            ui.status(`${LU.multi ? p.name + ': ' : ''}Draw a card: tap the closed deck or the open card.`);
            let r;
            for (;;) {
              r = await new Promise((res) => { resolve = res; });
              resolve = null;
              if (r.act !== 'draw') continue;
              if (r.from === 'open' && !takeOpenOK(open[open.length - 1])) { ui.invalid('Jokers on the open pile cannot be picked up.'); continue; }
              break;
            }
            const c = r.from === 'open' ? open.pop() : stock.pop();
            p.hand.push(c); drawnId = c.id; ui.sfx('card');
            phase = 'discard'; draw(); setBtns();
            ui.status('Select a card to throw. Press Discard, or Declare if your hand is complete.');
            for (;;) {
              r = await new Promise((res) => { resolve = res; setBtns(); });
              resolve = null;
              const card = p.hand.find((x) => x.id === selId);
              if (!card) continue;
              const rest = p.hand.filter((x) => x !== card);
              if (r.act === 'declare') {
                const a = analyze(rest, wild);
                if (!a.valid) { ui.invalid(a.dead === 80 ? 'Not yet: you need a pure sequence and a second sequence, with every card matched.' : `Not yet: ${a.dead} points are still unmatched.`); continue; }
                p.hand = rest; open.push(card);
                return finish(turn);
              }
              p.hand = rest; open.push(card); ui.sfx('swish');
              break;
            }
            phase = 'wait'; selId = null; drawnId = null;
            if (LU.multi) viewer = -1;
          } else {
            ui.status(`${p.name} is drawing...`);
            await ui.wait(600);
            const from = cpuTurn(p);
            const c = from === 'open' ? open.pop() : stock.pop();
            p.hand.push(c); ui.sfx('card'); draw();
            ui.status(`${p.name} draws from the ${from === 'open' ? 'open pile' : 'deck'}.`);
            await ui.wait(500);
            const dsc = cpuDiscard(p);
            p.hand = p.hand.filter((x) => x !== dsc.c); open.push(dsc.c); ui.sfx('swish');
            if (dsc.valid) { draw(); return finish(turn); }
            ui.status(`${p.name} throws the ${rname(dsc.c.r)}${SYM[dsc.c.s]}.`);
          }
          draw();
          await ui.wait(500);
          turn = (turn + 1) % P.length;
        }
      }
      function finish(w) {
        phase = 'over'; viewer = LU.multi ? w : 0; draw();
        const scores = P.map((p, i) => (i === w ? 0 : analyze(p.hand, wild).dead));
        const total = scores.reduce((a, b) => a + b, 0);
        const lines = P.map((p, i) => `${p.name}: ${i === w ? 'declared' : scores[i] + ' points'}`).join(', ');
        const p = P[w];
        ui.status(`${p.name} declares a valid hand!`);
        table.insertAdjacentHTML('beforeend', `<div class="reveal">${P.map((q, i) => i === w ? '' : `<div><b>${q.name}</b> (${scores[i]})<div class="row">${q.hand.slice().sort((x, y) => x.s.localeCompare(y.s) || x.r - y.r).map((c) => cardHTML(c, { cls: 'mini2' })).join('')}</div></div>`).join('')}</div>`);
        if (LU.multi) ui.end(`${p.name} wins!`, `${p.name} collects ${total} points. ${lines}.`, p.human ? 'x' : 'l');
        else ui.end(w === 0 ? 'You win!' : `${p.name} wins`, `${w === 0 ? 'You collect' : p.name + ' collects'} ${total} points. ${lines}.`);
      }
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });
})();
