/* Party game: Drawing and Guessing, pass-and-play on one device */
(() => {
  const { register, store, shuffle, esc } = CH;
  const DRAW_WORDS = ['kite', 'mango', 'rickshaw', 'samosa', 'diya', 'elephant', 'peacock', 'temple', 'cricket bat', 'umbrella', 'train', 'tabla', 'camel', 'lotus', 'coconut tree', 'banana', 'cycle', 'bus', 'aeroplane', 'boat', 'fish', 'cat', 'dog', 'cow', 'monkey', 'snake', 'tiger', 'parrot', 'house', 'school', 'clock', 'phone', 'television', 'glasses', 'shoe', 'cap', 'saree', 'pot', 'pressure cooker', 'cup of tea', 'jalebi', 'ice cream', 'pizza', 'cake', 'apple', 'carrot', 'onion', 'chilli', 'rainbow', 'sun', 'moon', 'star', 'cloud', 'rain', 'mountain', 'river', 'bridge', 'tent', 'fire', 'tree', 'flower', 'leaf', 'butterfly', 'spider', 'ant', 'bird nest', 'egg', 'chair', 'table', 'bed', 'lamp', 'key', 'lock', 'book', 'pencil', 'scissors', 'balloon', 'gift', 'crown', 'sword', 'drum', 'guitar', 'flute', 'football', 'carrom board', 'spinning top', 'marbles', 'ladder', 'snake and ladder', 'dice', 'robot', 'rocket', 'ghost', 'pirate', 'king', 'doctor', 'police', 'chef', 'farmer', 'ship', 'anchor', 'lighthouse', 'castle', 'windmill', 'scooter', 'helmet', 'toothbrush', 'mirror', 'bucket', 'well', 'bullock cart', 'auto rickshaw', 'tiffin box', 'rangoli', 'firecracker', 'swing', 'slide', 'hopscotch', 'paper boat', 'turban', 'bindi', 'bangles', 'mehndi hand', 'chapati', 'idli', 'dosa', 'ladoo', 'watermelon', 'pineapple', 'grapes', 'map', 'clock tower', 'india gate', 'taj mahal', 'camera', 'headphones', 'laptop', 'envelope', 'stamp'];
  const PALETTE = ['#1d1a17', '#ffffff', '#7a7a7a', '#e8412b', '#ff8c1a', '#ffd23f', '#2e9e4f', '#7fdc98', '#2f6fd6', '#7fc3ff', '#9b3fd1', '#ff7ab8', '#8a4a18', '#f3cf96'];
  const COLS = ['#e8412b', '#2f6fd6', '#2e9e4f', '#9b3fd1'];
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
  const near = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } d++; if (d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return d + (a.length - i) + (b.length - j) <= 1;
  };
  register({
    id: 'drawing-guessing', name: 'Drawing and Guessing', cat: 'word', region: 'A party game for family and friends around one screen', aka: 'pictionary sketch draw guess doodle skribbl dumb charades drawing',
    blurb: 'One player draws a secret word, everyone else races to guess it.',
    how: '<p>A pass-and-play party game for 2 to 4 people on one device.</p><ul><li>The drawer takes the device, privately picks one of three words, then hides it.</li><li>Draw with the brush, colours, sizes and eraser. <b>Undo</b> removes the last stroke. No letters or numbers!</li><li>Guessers tap their name and type a guess (or say it out loud and the drawer taps their name).</li><li>Faster guesses score more. The drawer scores for every correct guess. Letter hints appear as time runs low.</li></ul><p>Everyone draws once per round.</p>',
    thumb: '<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#7a2459"/><rect x="18" y="12" width="96" height="76" rx="6" fill="#fffdf6"/><path d="M40 70 Q48 40 66 30 Q82 40 90 70 Z" fill="none" stroke="#e8412b" stroke-width="4" stroke-linejoin="round"/><path d="M66 30 L66 74 M40 70 Q66 78 90 70" stroke="#2f6fd6" stroke-width="3" fill="none"/><path d="M90 70 q8 6 4 14" stroke="#1d1a17" stroke-width="2" fill="none"/><g transform="translate(118 30) rotate(35)"><rect x="-5" y="-30" width="10" height="44" rx="3" fill="#ffb000"/><path d="M-5 14 L0 24 L5 14Z" fill="#f3cf96"/><path d="M-2 20 L0 24 L2 20Z" fill="#1d1a17"/></g><text x="140" y="80" font-family="sans-serif" font-weight="800" font-size="20" fill="#ffd23f">?</text></svg>',
    start(stage, ui) {
      const LU = ui.players([['2-2', '2 players'], ['3-3', '3 players'], ['4-4', '4 players']], '3-3');
      const rounds = +store.get('dg-rounds', 1), secs = +store.get('dg-secs', 80);
      const rsel = ui.select('Rounds', [[1, '1 round'], [2, '2 rounds'], [3, '3 rounds']], rounds, (v) => { store.set('dg-rounds', +v); CH.restart(false); });
      const tsel = ui.select('Time', [[60, '60 seconds'], [80, '80 seconds'], [100, '100 seconds']], secs, (v) => { store.set('dg-secs', +v); CH.restart(false); });
      const P = Array.from({ length: LU.total }, (_, i) => ({ name: esc(ui.name(i, `Player ${i + 1}`)), color: COLS[i], score: 0 }));
      const wrap = ui.html('div', '', 'dg');
      wrap.innerHTML = `<div class="dg-top"><span class="dg-word" aria-live="polite"></span><button class="btn ghost dg-peek" type="button">Hold to peek</button><span class="dg-time"><i></i><b></b></span></div><div class="dg-board"><canvas class="dg-canvas" aria-label="Drawing canvas"></canvas></div><div class="dg-tools"><div class="dg-pal">${PALETTE.map((c, k) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Colour ${k + 1}"${k === 0 ? ' class="on"' : ''}></button>`).join('')}</div><div class="dg-sizes">${[4, 10, 22].map((s, k) => `<button type="button" data-s="${s}" aria-label="Brush size ${k + 1}"${k === 1 ? ' class="on"' : ''}><i style="width:${s}px;height:${s}px"></i></button>`).join('')}<button type="button" class="dg-eraser" aria-label="Eraser">Eraser</button><button type="button" class="dg-fill" aria-label="Fill">Fill</button><button type="button" class="dg-undo">Undo</button><button type="button" class="dg-clear">Clear</button></div></div><div class="dg-guess"><div class="dg-who"></div><form class="dg-form"><input class="dg-in" autocomplete="off" maxlength="30" placeholder="Type a guess" aria-label="Your guess"><button class="btn">Guess</button></form><div class="dg-log" aria-live="polite"></div></div>`;
      stage.appendChild(wrap);
      const skipBtn = ui.button('End turn', () => endTurn && endTurn('skip'), 'ghost');
      ui.controls(skipBtn, ...LU.el, rsel, tsel);
      const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');
      const W = 1000, H = 640;
      cv.width = W; cv.height = H;
      let strokes = [], curStroke = null, color = '#1d1a17', size = 10, erasing = false, filling = false, drawing = false, drawer = 0, word = '', revealed = new Set(), guessed = new Set(), who = -1, endTurn = null, tLeft = 0, timer = null;
      const wordEl = wrap.querySelector('.dg-word'), peek = wrap.querySelector('.dg-peek'), timeEl = wrap.querySelector('.dg-time'), whoEl = wrap.querySelector('.dg-who'), logEl = wrap.querySelector('.dg-log'), form = wrap.querySelector('.dg-form'), inp = wrap.querySelector('.dg-in');
      function paint() {
        ctx.fillStyle = '#fffdf6'; ctx.fillRect(0, 0, W, H);
        for (const s of strokes) {
          if (s.fill) { floodFill(s.x, s.y, s.c); continue; }
          ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.lineCap = ctx.lineJoin = 'round';
          ctx.beginPath();
          const p = s.pts;
          ctx.moveTo(p[0][0], p[0][1]);
          if (p.length === 1) ctx.lineTo(p[0][0] + 0.1, p[0][1]);
          for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
          if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
          ctx.stroke();
        }
      }
      function floodFill(x, y, col) {
        x |= 0; y |= 0;
        const img = ctx.getImageData(0, 0, W, H), d = img.data;
        const at = (i) => [d[i], d[i + 1], d[i + 2]];
        const t = at((y * W + x) * 4);
        const c = parseInt(col.slice(1), 16), nc = [c >> 16, (c >> 8) & 255, c & 255];
        if (Math.abs(t[0] - nc[0]) + Math.abs(t[1] - nc[1]) + Math.abs(t[2] - nc[2]) < 10) return;
        const same = (i) => Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) < 60;
        const stack = [[x, y]];
        let guard = 0;
        while (stack.length && guard++ < 700000) {
          const [sx, sy] = stack.pop();
          let lx = sx;
          while (lx >= 0 && same((sy * W + lx) * 4)) lx--;
          lx++;
          let up = false, dn = false;
          for (let xx = lx; xx < W && same((sy * W + xx) * 4); xx++) {
            const i = (sy * W + xx) * 4; d[i] = nc[0]; d[i + 1] = nc[1]; d[i + 2] = nc[2];
            if (sy > 0) { const u = same(((sy - 1) * W + xx) * 4); if (u && !up) stack.push([xx, sy - 1]); up = u; }
            if (sy < H - 1) { const v = same(((sy + 1) * W + xx) * 4); if (v && !dn) stack.push([xx, sy + 1]); dn = v; }
          }
        }
        ctx.putImageData(img, 0, 0);
      }
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
      cv.addEventListener('pointerdown', (e) => {
        if (!drawing || ui.paused()) return;
        e.preventDefault();
        const [x, y] = pos(e);
        if (filling) { strokes.push({ fill: true, x, y, c: color }); paint(); ui.sfx('pop'); return; }
        try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        curStroke = { c: erasing ? '#fffdf6' : color, w: erasing ? size * 2.2 : size, pts: [[x, y]] };
        strokes.push(curStroke); paint();
      });
      cv.addEventListener('pointermove', (e) => {
        if (!curStroke) return;
        const [x, y] = pos(e), l = curStroke.pts[curStroke.pts.length - 1];
        if (Math.hypot(x - l[0], y - l[1]) < 2) return;
        curStroke.pts.push([x, y]);
        /* draw incrementally for speed */
        ctx.strokeStyle = curStroke.c; ctx.lineWidth = curStroke.w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(x, y); ctx.stroke();
      });
      const up = () => { if (curStroke) { curStroke = null; paint(); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      const tools = wrap.querySelector('.dg-tools');
      const setOn = (sel, el) => { tools.querySelectorAll(sel).forEach((b) => b.classList.toggle('on', b === el)); };
      tools.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { color = b.dataset.c; erasing = false; setOn('[data-c]', b); tools.querySelector('.dg-eraser').classList.remove('on'); ui.sfx('tick'); }));
      tools.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { size = +b.dataset.s; filling = false; tools.querySelector('.dg-fill').classList.remove('on'); setOn('[data-s]', b); ui.sfx('tick'); }));
      tools.querySelector('.dg-eraser').addEventListener('click', (e) => { erasing = !erasing; filling = false; e.currentTarget.classList.toggle('on', erasing); tools.querySelector('.dg-fill').classList.remove('on'); ui.sfx('tick'); });
      tools.querySelector('.dg-fill').addEventListener('click', (e) => { filling = !filling; erasing = false; e.currentTarget.classList.toggle('on', filling); tools.querySelector('.dg-eraser').classList.remove('on'); ui.sfx('tick'); });
      tools.querySelector('.dg-undo').addEventListener('click', () => { if (!drawing) return; strokes.pop(); paint(); ui.sfx('swish'); });
      tools.querySelector('.dg-clear').addEventListener('click', () => { if (!drawing || !strokes.length) return; strokes = []; paint(); ui.sfx('swish'); });
      const showPeek = (on) => { if (!word) return; wordEl.innerHTML = on ? `<b class="secretw">${esc(word)}</b>` : blanks(); };
      ['pointerdown', 'keydown'].forEach((ev) => peek.addEventListener(ev, () => showPeek(true)));
      ['pointerup', 'pointerleave', 'keyup', 'blur'].forEach((ev) => peek.addEventListener(ev, () => showPeek(false)));
      const blanks = () => word.split('').map((ch, i) => (ch === ' ' ? '<i class="sp"></i>' : `<i>${revealed.has(i) ? ch.toUpperCase() : ''}</i>`)).join('') + `<small>${word.replace(/ /g, '').length}</small>`;
      function showScore() { ui.turn(P.map((p, i) => `<span class="pl${i === drawer ? ' on' : ''}"><span class="dot" style="background:${p.color}"></span>${p.name}: ${p.score}${i === drawer ? ' &#9998;' : guessed.has(i) ? ' &#10003;' : ''}</span>`).join('')); }
      function drawWho() {
        whoEl.innerHTML = '<span>Who is guessing?</span>' + P.map((p, i) => i === drawer ? '' : `<button type="button" class="chip${who === i ? ' on' : ''}${guessed.has(i) ? ' done' : ''}" data-i="${i}" style="--pc:${p.color}" ${guessed.has(i) ? 'disabled' : ''}>${p.name}${guessed.has(i) ? ' &#10003;' : ''}</button>`).join('') + '<button type="button" class="chip said" data-said="1">Said it out loud</button>';
        whoEl.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { who = +b.dataset.i; drawWho(); inp.focus(); }));
        whoEl.querySelector('[data-said]').addEventListener('click', () => {
          if (!drawing) return;
          whoEl.innerHTML = '<span>Who said the right word?</span>' + P.map((p, i) => i === drawer || guessed.has(i) ? '' : `<button type="button" class="chip" data-ok="${i}" style="--pc:${p.color}">${p.name}</button>`).join('') + '<button type="button" class="chip" data-back="1">Back</button>';
          whoEl.querySelectorAll('[data-ok]').forEach((b) => b.addEventListener('click', () => correct(+b.dataset.ok)));
          whoEl.querySelector('[data-back]').addEventListener('click', drawWho);
        });
      }
      const log = (html) => { logEl.insertAdjacentHTML('afterbegin', `<p>${html}</p>`); };
      function correct(i) {
        if (guessed.has(i) || !drawing) return;
        guessed.add(i);
        const pts = Math.max(20, Math.round(100 * (tLeft / secs)) + 20) - guessed.size * 5;
        P[i].score += pts; P[drawer].score += 25;
        ui.sfx('cheer');
        log(`<b style="color:${P[i].color}">${P[i].name}</b> guessed it! +${pts}`);
        ui.banner(`${P[i].name} got it!`, P[i].color);
        who = -1; drawWho(); showScore();
        if (guessed.size >= P.length - 1 && endTurn) endTurn('all');
      }
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const g = inp.value.trim();
        if (!g || !drawing) return;
        if (who < 0) { ui.invalid('First tap the name of the person guessing.'); return; }
        inp.value = '';
        if (norm(g) === norm(word)) correct(who);
        else { log(`<b style="color:${P[who].color}">${P[who].name}</b>: ${esc(g)}${near(norm(g), norm(word)) ? ' <em>is very close!</em>' : ''}`); ui.sfx(near(norm(g), norm(word)) ? 'tick' : 'step'); }
      });
      const setTools = (on) => { wrap.classList.toggle('drawing', on); };
      async function choose(p) {
        await ui.privacy(p.name, 'You are drawing next. Everyone else, look away while the word is picked.');
        const opts = shuffle(DRAW_WORDS.slice()).slice(0, 3);
        return new Promise((res) => {
          const box = document.createElement('div');
          box.className = 'cover dyn';
          box.innerHTML = `<div><h2>${p.name}, pick a word to draw</h2><p>Only you should see this.</p><p class="dg-opts">${opts.map((w) => `<button class="btn big" data-w="${esc(w)}">${esc(w)}</button>`).join(' ')}</p></div>`;
          stage.parentElement.appendChild(box);
          box.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => {
            box.innerHTML = `<div><h2>Got it: remember your word</h2><p>Your word is now hidden. During the turn you can press and hold <b>Hold to peek</b> to see it again.</p><button class="btn big">Hide the word and show the guessers</button></div>`;
            box.querySelector('button').addEventListener('click', () => { box.remove(); ui.sfx('click'); res(b.dataset.w); });
          }));
        });
      }
      async function turn(d) {
        drawer = d; guessed = new Set(); revealed = new Set(); who = -1; strokes = []; paint(); logEl.innerHTML = ''; word = ''; wordEl.innerHTML = ''; showScore();
        setTools(false); drawWho();
        ui.status(`${P[d].name} is choosing a word...`);
        word = await choose(P[d]);
        tLeft = secs; drawing = true; setTools(true);
        wordEl.innerHTML = blanks();
        ui.banner(`${P[d].name} draws!`, P[d].color);
        ui.status(`${P[d].name} is drawing. Guessers: tap your name and type, or shout it out.`);
        const bar = timeEl.querySelector('i'), num = timeEl.querySelector('b');
        await new Promise((res) => {
          endTurn = (why) => { endTurn = null; clearInterval(timer); res(why); };
          timer = setInterval(() => {
            if (!ui.alive()) return clearInterval(timer);
            if (ui.paused()) return;
            tLeft -= 0.25;
            bar.style.width = Math.max(0, (tLeft / secs) * 100) + '%';
            bar.style.background = tLeft < secs * 0.25 ? '#e8412b' : tLeft < secs * 0.5 ? '#ffb000' : '#2e9e4f';
            num.textContent = Math.ceil(Math.max(0, tLeft));
            /* letter hints at half and quarter time */
            const letters = word.split('').map((c, i) => (c === ' ' ? -1 : i)).filter((i) => i >= 0);
            const want = tLeft < secs * 0.25 ? 2 : tLeft < secs * 0.5 ? 1 : 0;
            if (revealed.size < Math.min(want, letters.length - 2)) { const left = letters.filter((i) => !revealed.has(i)); revealed.add(left[Math.floor(Math.random() * left.length)]); wordEl.innerHTML = blanks(); ui.sfx('ladder'); }
            if (tLeft <= 5 && tLeft > 0 && tLeft % 1 === 0) ui.sfx('tick');
            if (tLeft <= 0 && endTurn) endTurn('time');
          }, 250);
        });
        drawing = false; setTools(false);
        wordEl.innerHTML = `<b class="secretw">${esc(word)}</b>`;
        ui.status(`The word was "${esc(word)}". ${guessed.size ? `${guessed.size} player${guessed.size > 1 ? 's' : ''} guessed it.` : 'Nobody guessed it.'}`);
        showScore();
        await ui.wait(2600);
      }
      async function loop() {
        paint(); showScore();
        for (let r = 0; r < rounds; r++) for (let d = 0; d < P.length; d++) await turn(d);
        const top = Math.max(...P.map((p) => p.score)), win = P.filter((p) => p.score === top);
        const summary = P.slice().sort((a, b) => b.score - a.score).map((p) => `${p.name} ${p.score}`).join(', ');
        if (win.length > 1) ui.end('A tie!', summary + '.', 'x');
        else ui.end(`${win[0].name} wins!`, summary + '.', 'x');
      }
      ui.onCleanup(() => clearInterval(timer));
      loop().catch((e) => { if (e !== CH.DEAD) throw e; });
    }
  });
})();
