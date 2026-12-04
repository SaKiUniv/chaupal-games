/* Word games: Hangman and Word Scramble, with Indian word lists */
(() => {
  const { register, store, rnd, shuffle, esc, svg } = CH;
  const WORDS = {
    food: ['SAMOSA', 'JALEBI', 'BIRYANI', 'DOSA', 'IDLI', 'PANEER', 'LASSI', 'KHEER', 'PAKORA', 'HALWA', 'CHAPATI', 'CHUTNEY', 'RASGULLA', 'LADDOO', 'BARFI', 'KULFI', 'UPMA', 'POHA', 'DHOKLA', 'KACHORI', 'PARATHA', 'RAJMA', 'SAMBAR', 'RASAM', 'GULAB JAMUN', 'PAV BHAJI', 'VADA PAV', 'PANI PURI', 'BHEL PURI', 'KHICHDI', 'MASALA CHAI', 'TANDOORI', 'PAYASAM', 'MODAK', 'APPAM', 'THEPLA'],
    places: ['DELHI', 'MUMBAI', 'KOLKATA', 'CHENNAI', 'JAIPUR', 'LUCKNOW', 'AGRA', 'VARANASI', 'MYSURU', 'KOCHI', 'SHIMLA', 'BHOPAL', 'INDORE', 'PATNA', 'SURAT', 'AMRITSAR', 'UDAIPUR', 'HAMPI', 'MADURAI', 'GUWAHATI', 'SHILLONG', 'LEH', 'MUNNAR', 'PUDUCHERRY', 'HYDERABAD', 'BENGALURU', 'AHMEDABAD', 'JODHPUR', 'RISHIKESH', 'DARJEELING', 'GOA', 'KERALA', 'ASSAM', 'PUNJAB', 'GUJARAT', 'ODISHA'],
    festivals: ['DIWALI', 'HOLI', 'PONGAL', 'ONAM', 'BIHU', 'LOHRI', 'NAVRATRI', 'DUSSEHRA', 'BAISAKHI', 'EID', 'CHRISTMAS', 'RAKHI', 'GANESH CHATURTHI', 'DURGA PUJA', 'MAKAR SANKRANTI', 'JANMASHTAMI', 'KARVA CHAUTH', 'UGADI', 'GURPURAB', 'HORNBILL', 'CHHATH', 'TEEJ', 'MUHARRAM', 'VISHU'],
    animals: ['TIGER', 'PEACOCK', 'ELEPHANT', 'COBRA', 'MONGOOSE', 'LANGUR', 'RHINO', 'LEOPARD', 'CAMEL', 'PARROT', 'BUFFALO', 'GHARIAL', 'NILGAI', 'MYNA', 'KINGFISHER', 'SLOTH BEAR', 'BLACKBUCK', 'RED PANDA', 'LION', 'DOLPHIN', 'CROCODILE', 'SPARROW', 'HORNBILL', 'YAK', 'MACAQUE', 'SQUIRREL', 'TORTOISE', 'PEAHEN'],
    games: ['KABADDI', 'CRICKET', 'CARROM', 'LUDO', 'KHO KHO', 'CHESS', 'HOCKEY', 'POLO', 'LAGORI', 'GILLI DANDA', 'PACHISI', 'CHAUPAR', 'KITE FLYING', 'BADMINTON', 'WRESTLING', 'ARCHERY', 'KALARIPAYATTU', 'MALLAKHAMB', 'HOPSCOTCH', 'MARBLES', 'SPINNING TOP', 'SNAKES AND LADDERS'],
    things: ['RANGOLI', 'DIYA', 'SAREE', 'KURTA', 'TURBAN', 'BANGLE', 'SITAR', 'TABLA', 'VEENA', 'TEMPLE', 'RICKSHAW', 'MONSOON', 'MANGO', 'COCONUT', 'JASMINE', 'MARIGOLD', 'LOTUS', 'BANYAN', 'RIVER', 'MOUNTAIN', 'TRAIN', 'MARKET', 'LANTERN', 'PUPPET', 'SPICES', 'TURMERIC', 'CARDAMOM', 'SANDALWOOD', 'PALACE', 'FORT', 'VILLAGE', 'BULLOCK CART']
  };
  const CATN = { food: 'Food', places: 'Places', festivals: 'Festivals', animals: 'Animals', games: 'Games and sports', things: 'Everyday India', any: 'Any category' };
  const catSel = (ui, id) => {
    const v = store.get(id + '-cat', 'any');
    return [CATN[v] ? v : 'any', ui.select('Words', Object.entries(CATN).map(([k, n]) => [k, n]), CATN[v] ? v : 'any', (x) => { store.set(id + '-cat', x); CH.restart(false); })];
  };
  const pickWord = (cat, used = new Set()) => {
    const c = cat === 'any' ? Object.keys(WORDS)[rnd(Object.keys(WORDS).length)] : cat;
    const pool = WORDS[c].filter((w) => !used.has(w));
    const w = (pool.length ? pool : WORDS[c])[rnd(pool.length || WORDS[c].length)];
    used.add(w);
    return { w, c };
  };
  const pl = (on, color, text) => `<span class="pl${on ? ' on' : ''}"><span class="dot" style="background:${color}"></span>${text}</span>`;
  const COLS = ['#e8412b', '#2f6fd6', '#2e9e4f', '#9b3fd1'];

  /* asks a player to type a secret word on a private cover */
  function secretWord(ui, who, onDone) {
    const box = document.createElement('div');
    box.className = 'cover dyn secret';
    box.innerHTML = `<div><h2>${who}, choose a secret word</h2><p>Everyone else, look away! Letters and spaces only, 3 to 16 letters.</p><input type="password" maxlength="16" autocomplete="off" aria-label="Secret word" class="secretin"> <label class="showw"><input type="checkbox"> Show</label><p class="err" aria-live="polite"></p><button class="btn big">Hide it and start</button></div>`;
    ui.stage.parentElement.appendChild(box);
    const inp = box.querySelector('.secretin'), err = box.querySelector('.err');
    box.querySelector('.showw input').addEventListener('change', (e) => { inp.type = e.target.checked ? 'text' : 'password'; });
    inp.focus();
    const go = () => {
      const w = inp.value.toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim();
      if (w.replace(/ /g, '').length < 3) { err.textContent = 'Use at least 3 letters.'; ui.sfx('invalid'); return; }
      box.remove(); ui.sfx('click'); onDone(w);
    };
    box.querySelector('button').addEventListener('click', go);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    ui.onCleanup(() => box.remove());
  }

  /* ---------- Hangman ---------- */
  const hmSeries = {};
  register({
    id: 'hangman', name: 'Hangman', cat: 'word', region: 'The classic word-guessing game, here with Indian food, places, festivals and more', aka: 'guess the word letters spelling',
    blurb: 'Guess the hidden word one letter at a time before the drawing is done.',
    how: '<p>A secret word is hidden as blank tiles. Guess letters by tapping them or typing.</p><ul><li>Every right letter appears in all its places.</li><li>Every wrong letter adds a stroke to the chalk drawing. Six wrong letters and the round is lost.</li><li><b>Hint</b> shows one letter but costs one stroke.</li></ul><p>With a friend, take turns: one person types a secret word, the other guesses.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#284438"/><g stroke="#f2efe4" stroke-width="3" stroke-linecap="round" fill="none"><path d="M18 88H60M30 88V14H52V24"/><circle cx="52" cy="31" r="7"/><path d="M52 38V58M52 44L44 52M52 44L60 52M52 58L45 70M52 58L59 70"/></g><g font-family="sans-serif" font-weight="700" font-size="15" fill="#ffb000" text-anchor="middle"><text x="84" y="62">D</text><text x="102" y="62">I</text><text x="120" y="62">Y</text><text x="138" y="62">A</text></g><path d="M77 68h14M95 68h14M113 68h14M131 68h14" stroke="#f2efe4" stroke-width="2.5"/></svg>',
    start(stage, ui) {
      const VS = ui.versus('Who picks the word');
      VS.el[0].querySelector('option[value=cpu]').textContent = 'Computer';
      VS.el[0].querySelector('option[value=human]').textContent = 'Friends take turns';
      const [cat, csel] = catSel(ui, 'hangman');
      csel.hidden = VS.human;
      const hint = ui.button('Hint', () => useHint(), 'ghost');
      const kb = ui.html('div', '', 'kb');
      ui.controls(kb, hint, ...VS.el, csel);
      const key = VS.human ? 'h' : 'c';
      const S = hmSeries[key] || (hmSeries[key] = { score: [0, 0], setter: 1, used: new Set() });
      const NM = VS.human ? [esc(ui.name(0, 'Player 1')), esc(ui.name(1, 'Player 2'))] : ['You', 'Computer'];
      const guesser = VS.human ? 1 - S.setter : 0;
      if (VS.human) S.setter = 1 - S.setter;
      const wrap = ui.html('div', '', 'hm');
      stage.appendChild(wrap);
      const root = svg('svg', { viewBox: '0 0 300 250', class: 'hm-art', role: 'img', 'aria-label': 'Hangman drawing' });
      root.innerHTML = `<defs><filter id="hmchalk"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></defs><rect width="300" height="250" rx="14" fill="#203a31" stroke="#8a5a2a" stroke-width="10"/><g filter="url(#hmchalk)" stroke="#f2efe4" stroke-width="6" stroke-linecap="round" fill="none" opacity=".85"><path d="M40 225H160M70 225V30H180V55"/><path d="M70 70L105 30" stroke-width="4"/></g>`;
      const parts = ['<circle class="chalk" cx="180" cy="78" r="22"/>', '<path class="chalk" d="M180 100V160"/>', '<path class="chalk" d="M180 115L150 140"/>', '<path class="chalk" d="M180 115L210 140"/>', '<path class="chalk" d="M180 160L155 200"/>', '<path class="chalk" d="M180 160L205 200"/>'];
      const body = svg('g', { filter: 'url(#hmchalk)', stroke: '#ffd76a', 'stroke-width': 6, 'stroke-linecap': 'round', fill: 'none' }, root);
      wrap.appendChild(root);
      const right = ui.html('div', '', 'hm-right');
      wrap.appendChild(right);
      const catLine = ui.html('p', '', 'hm-cat');
      const slots = ui.html('div', '', 'hm-word');
      const wrongLine = ui.html('p', '', 'hm-wrong');
      right.append(catLine, slots, wrongLine);
      let word = '', catName = '', guessed = new Set(), wrong = 0, over = false;
      const letters = () => [...new Set(word.replace(/ /g, ''))];
      const showScore = () => ui.turn(VS.human ? [0, 1].map((i) => pl(i === guesser, COLS[i], `${NM[i]}: ${S.score[i]}`)).join('') + `<span class="pl">${NM[guesser]} guesses</span>` : pl(true, COLS[0], `Won: ${S.score[0]}`) + pl(false, COLS[1], `Lost: ${S.score[1]}`));
      function draw(reveal) {
        slots.innerHTML = word.split(' ').map((part) => `<span class="hm-w">${part.split('').map((ch) => `<b class="${guessed.has(ch) ? 'on' : reveal ? 'miss' : ''}">${guessed.has(ch) || reveal ? ch : ''}</b>`).join('')}</span>`).join('');
        const wl = [...guessed].filter((c) => !word.includes(c));
        wrongLine.innerHTML = `Wrong: <span>${wl.join(' ') || 'none yet'}</span> &middot; ${6 - wrong} left`;
        kb.querySelectorAll('button').forEach((b) => { const c = b.dataset.k; b.disabled = guessed.has(c) || over; b.className = 'btn ghost key' + (guessed.has(c) ? (word.includes(c) ? ' yes' : ' no') : ''); });
        hint.disabled = over || wrong >= 5;
      }
      'QWERTYUIOPASDFGHJKLZXCVBNM'.split('').forEach((c) => { const b = ui.button(c, () => guess(c), 'ghost key'); b.dataset.k = c; kb.appendChild(b); });
      function guess(c) {
        if (over || guessed.has(c) || !word) return;
        guessed.add(c);
        if (word.includes(c)) { ui.sfx('coin'); ui.status(`Yes! ${c} is in the word.`); }
        else { wrong++; body.insertAdjacentHTML('beforeend', parts[wrong - 1]); ui.sfx('invalid'); ui.status(`No ${c}.`); }
        draw(); check();
      }
      function useHint() {
        if (over || !word) return;
        const left = letters().filter((c) => !guessed.has(c));
        if (!left.length) return;
        const c = left[rnd(left.length)];
        guessed.add(c); wrong++; body.insertAdjacentHTML('beforeend', parts[wrong - 1]);
        ui.sfx('ladder'); ui.status(`Hint: the word has ${c}. That cost one stroke.`);
        draw(); check();
      }
      function check() {
        if (letters().every((c) => guessed.has(c))) {
          over = true; draw();
          S.score[guesser]++; showScore();
          ui.status(`Solved: ${word}!`);
          if (VS.human) ui.end(`${NM[guesser]} wins the round!`, `The word was <b>${word}</b>. Score: ${NM[0]} ${S.score[0]}, ${NM[1]} ${S.score[1]}.`, 'x');
          else ui.end('You win!', `The word was <b>${word}</b> (${catName}). You missed ${wrong} time${wrong === 1 ? '' : 's'}.`);
        } else if (wrong >= 6) {
          over = true; draw(true);
          if (VS.human) S.score[1 - guesser]++; else S.score[1]++;
          showScore();
          ui.status(`Out of guesses. The word was ${word}.`);
          if (VS.human) ui.end(`${NM[1 - guesser]} wins the round!`, `Nobody guessed <b>${word}</b>. Score: ${NM[0]} ${S.score[0]}, ${NM[1]} ${S.score[1]}.`, 'x');
          else ui.end('Out of guesses', `The word was <b>${word}</b>.`, 'l');
        }
      }
      const onKey = (e) => {
        if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || ui.paused() || e.ctrlKey || e.metaKey) return;
        if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); guess(e.key.toUpperCase()); }
      };
      document.addEventListener('keydown', onKey);
      ui.onCleanup(() => document.removeEventListener('keydown', onKey));
      const begin = (w, c) => { word = w; catName = c; catLine.textContent = c; draw(); showScore(); ui.status(VS.human ? `${NM[guesser]}: guess a letter.` : 'Guess a letter.'); };
      showScore();
      if (VS.human) { ui.status(`${NM[1 - guesser]} is choosing a word...`); secretWord(ui, NM[1 - guesser], (w) => begin(w, `${NM[1 - guesser]}'s word, ${w.replace(/ /g, '').length} letters`)); }
      else { const p = pickWord(cat, S.used); begin(p.w, CATN[p.c]); }
    }
  });

  /* ---------- Word Scramble ---------- */
  register({
    id: 'word-scramble', name: 'Word Scramble', cat: 'word', region: 'An anagram race with Indian food, places, festivals and more', aka: 'anagram jumble unscramble letters',
    blurb: 'Unjumble the wooden letter tiles before the timer runs out.',
    how: '<p>Each round shows a jumbled word. Tap the letter tiles in the right order, or just type.</p><ul><li>Tap a placed letter to send it back. <b>Shuffle</b> mixes the tiles again.</li><li>Faster answers score more. <b>Hint</b> places the next correct letter, for fewer points.</li><li>Eight words per game. Up to four players can take turns on one device.</li></ul>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#7a2459"/>' + 'LADOO'.split('').map((c, i) => `<g transform="translate(${18 + i * 26} ${30 + (i % 2) * 10}) rotate(${[-8, 6, -4, 9, -6][i]})"><rect width="22" height="24" rx="4" fill="#e0b071" stroke="#7a4a1a" stroke-width="1.5"/><text x="11" y="18" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="15" fill="#4a2a0a">${'ODALO'[i]}</text></g>`).join('') + '<path d="M40 82h80" stroke="#ffb000" stroke-width="3" stroke-dasharray="10 6"/></svg>',
    start(stage, ui) {
      const LU = ui.players([['1-1', 'Solo'], ['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players']], '1-1');
      const [cat, csel] = catSel(ui, 'word-scramble');
      const lvl = +store.get('word-scramble-lvl', 2);
      const dsel = ui.select('Timer', [[1, '60 seconds'], [2, '40 seconds'], [3, '25 seconds']], lvl, (v) => { store.set('word-scramble-lvl', +v); CH.restart(false); });
      const LIMIT = [0, 60, 40, 25][lvl];
      const P = Array.from({ length: LU.total }, (_, i) => ({ name: LU.multi ? esc(ui.name(i, ['Red', 'Blue', 'Green', 'Purple'][i])) : 'You', score: 0, color: COLS[i] }));
      const ROUNDS = LU.total === 1 ? 8 : LU.total * 3;
      const wrap = ui.html('div', '', 'ws');
      stage.appendChild(wrap);
      const info = ui.html('p', '', 'ws-cat'), timerEl = ui.html('div', '<i></i>', 'ws-timer'), ans = ui.html('div', '', 'ws-ans'), pool = ui.html('div', '', 'ws-pool');
      wrap.append(info, timerEl, ans, pool);
      const shuf = ui.button('Shuffle', () => { if (!cur) return; order = shuffle(order); drawTiles(); ui.sfx('shuffle'); }, 'ghost');
      const hintB = ui.button('Hint', () => hintLetter(), 'ghost');
      const skip = ui.button('Skip', () => finish(false, 'skipped'), 'ghost');
      ui.controls(shuf, hintB, skip, ...LU.el, csel, dsel);
      let round = 0, turn = 0, cur = null, order = [], placed = [], tLeft = 0, hints = 0, timer = null, used = new Set();
      const showScore = () => ui.turn(P.map((p, i) => pl(i === turn, p.color, `${p.name}: ${p.score}`)).join('') + `<span class="pl">Word ${Math.min(round + 1, ROUNDS)} of ${ROUNDS}</span>`);
      const target = () => cur.w.replace(/ /g, '');
      function drawTiles() {
        const t = target();
        let k = 0;
        ans.innerHTML = cur.w.split(' ').map((part) => `<span class="ws-word">${part.split('').map(() => { const i = k++; const p = placed[i]; return `<button class="tile slot${p !== undefined ? ' full' : ''}${p !== undefined && p.hint ? ' hint' : ''}" data-s="${i}" ${p === undefined ? 'disabled' : ''}>${p !== undefined ? t[p.from] === undefined ? '' : cur.letters[p.from] : ''}</button>`; }).join('')}</span>`).join('');
        pool.innerHTML = order.map((i) => `<button class="tile" data-i="${i}" ${placed.some((p) => p && p.from === i) ? 'disabled' : ''}>${cur.letters[i]}</button>`).join('');
        ans.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { const s = +b.dataset.s; if (placed[s] && !placed[s].hint) { placed[s] = undefined; compact(); ui.sfx('step'); drawTiles(); } }));
        pool.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => put(+b.dataset.i)));
      }
      function compact() {
        /* keep hint letters fixed, slide the others left into free slots */
        const t = target();
        const free = placed.map((p, i) => (p && !p.hint ? p : null)).filter(Boolean);
        for (let i = 0; i < t.length; i++) if (placed[i] && !placed[i].hint) placed[i] = undefined;
        free.forEach((p) => { const s = [...Array(t.length).keys()].find((i) => !placed[i]); placed[s] = p; });
      }
      function put(i) {
        if (!cur) return;
        const t = target();
        const s = [...Array(t.length).keys()].find((k) => !placed[k]);
        if (s === undefined || placed.some((p) => p && p.from === i)) return;
        placed[s] = { from: i };
        ui.sfx('card');
        drawTiles();
        if (placed.filter(Boolean).length === t.length) {
          const guess = placed.map((p) => cur.letters[p.from]).join('');
          if (guess === t) finish(true);
          else { ui.invalid('Not quite. Tap letters to take them back.'); ans.classList.remove('shake'); void ans.offsetWidth; ans.classList.add('shake'); }
        }
      }
      function hintLetter() {
        if (!cur) return;
        const t = target();
        const s = [...Array(t.length).keys()].find((k) => !placed[k] || cur.letters[placed[k].from] !== t[k]);
        if (s === undefined) return;
        /* clear wrong letters, then fix slot s */
        for (let k = 0; k < t.length; k++) if (placed[k] && !placed[k].hint) placed[k] = undefined;
        const from = cur.letters.findIndex((c, i) => c === t[s] && !placed.some((p) => p && p.from === i));
        placed[s] = { from, hint: true };
        hints++; ui.sfx('ladder'); drawTiles();
        if (placed.filter(Boolean).length === t.length) finish(true);
      }
      function finish(ok, why) {
        if (!cur) return;
        clearInterval(timer);
        const t = target();
        let pts = 0;
        if (ok) { pts = Math.max(1, Math.round(t.length * 2 + tLeft / 3 - hints * 3)); P[turn].score += pts; ui.sfx('cheer'); }
        else ui.sfx(why === 'time' ? 'lose' : 'swish');
        ans.innerHTML = cur.w.split(' ').map((part) => `<span class="ws-word">${part.split('').map((c) => `<b class="tile ${ok ? 'ok' : 'show'}">${c}</b>`).join('')}</span>`).join('');
        pool.innerHTML = '';
        ui.status(ok ? `${LU.multi ? P[turn].name + ': ' : ''}${cur.w}! +${pts} points.` : `${why === 'time' ? 'Time up' : 'Skipped'}. The word was ${cur.w}.`);
        cur = null; showScore();
        ui.wait(1500).then(() => { round++; turn = (turn + 1) % P.length; next(); }).catch(() => {});
      }
      function next() {
        if (round >= ROUNDS) {
          const top = Math.max(...P.map((p) => p.score)), win = P.filter((p) => p.score === top);
          const summary = P.map((p) => `${p.name} ${p.score}`).join(', ');
          showScore();
          if (!LU.multi) ui.end(top >= ROUNDS * 9 ? 'You win! Word master' : 'Game complete', `You scored ${top} points over ${ROUNDS} words.`, top >= ROUNDS * 9 ? 'w' : 'd');
          else if (win.length > 1) ui.end('A draw', summary + '.', 'x');
          else ui.end(`${win[0].name} wins!`, summary + '.', 'x');
          return;
        }
        const p = pickWord(cat, used);
        let letters = p.w.replace(/ /g, '').split('');
        cur = { w: p.w, c: p.c, letters };
        order = shuffle([...letters.keys()]);
        let g = 0; while (order.map((i) => letters[i]).join('') === p.w.replace(/ /g, '') && g++ < 10) order = shuffle(order);
        placed = []; hints = 0; tLeft = LIMIT;
        info.innerHTML = `${CATN[p.c]} &middot; ${letters.length} letters${p.w.includes(' ') ? ', ' + p.w.split(' ').length + ' words' : ''}`;
        showScore(); drawTiles();
        if (LU.multi) ui.banner(`${P[turn].name}'s word`, P[turn].color);
        ui.status(`${LU.multi ? P[turn].name + ': ' : ''}unscramble the letters.`);
        const bar = timerEl.firstChild;
        bar.style.width = '100%';
        timer = setInterval(() => {
          if (!ui.alive()) return clearInterval(timer);
          if (ui.paused() || !cur) return;
          tLeft -= 0.25;
          bar.style.width = Math.max(0, (tLeft / LIMIT) * 100) + '%';
          bar.style.background = tLeft < LIMIT * 0.25 ? '#e8412b' : tLeft < LIMIT * 0.5 ? '#ffb000' : '#2e9e4f';
          if (tLeft <= 5 && tLeft > 0 && tLeft % 1 === 0) ui.sfx('tick');
          if (tLeft <= 0) finish(false, 'time');
        }, 250);
      }
      const onKey = (e) => {
        if (!cur || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || ui.paused()) return;
        if (e.key === 'Backspace') {
          e.preventDefault();
          for (let k = placed.length - 1; k >= 0; k--) if (placed[k] && !placed[k].hint) { placed[k] = undefined; compact(); drawTiles(); break; }
          return;
        }
        if (!/^[a-z]$/i.test(e.key)) return;
        const c = e.key.toUpperCase();
        const i = order.find((k) => cur.letters[k] === c && !placed.some((p) => p && p.from === k));
        if (i !== undefined) { e.preventDefault(); put(i); }
      };
      document.addEventListener('keydown', onKey);
      ui.onCleanup(() => { document.removeEventListener('keydown', onKey); clearInterval(timer); });
      next();
    }
  });
  CH.WORDS = WORDS;
})();
