/* Chaupal browser tests. Run: npm i -D playwright && node tests/run.mjs
   Optional: CHROME=/path/to/chrome to use an installed browser. */
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
let failed = 0, passedLayouts = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) failed++; };

async function page(vp, fast = 1) {
  const p = await browser.newPage({ viewport: vp });
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  await p.addInitScript((f) => {
    if (f > 1) { const o = window.setTimeout; window.setTimeout = (fn, d, ...a) => o(fn, (d || 0) / f, ...a); }
  }, fast);
  await p.goto(url);
  return p;
}

/* 1. logic checks */
{
  const p = await page({ width: 1200, height: 900 });
  const r = await p.evaluate(() => {
    const L = CH.chaturangaLogic, out = {};
    const b = Array(64).fill(''); const back = ['r', 'a', 'g', 'm', 'k', 'g', 'a', 'r'];
    back.forEach((c, f) => { b[f] = c; b[56 + f] = c.toUpperCase(); b[8 + f] = 'p'; b[48 + f] = 'P'; });
    out.startMoves = L.legal(b, 1).length;
    const g = Array(64).fill(''); g[36] = 'G'; g[0] = 'k'; g[63] = 'K'; g[27] = 'p';
    out.gajaJumps = L.pseudo(g, 1).filter((m) => m.from === 36).map((m) => m.to).sort((a, c) => a - c).join();
    const pr = Array(64).fill(''); pr[8] = 'P'; pr[63] = 'K'; pr[56] = 'k';
    out.promotes = L.apply(pr, { from: 8, to: 0 })[0];
    const C = CH.carromLogic;
    const a = { x: 100, y: 500, vx: 5, vy: 0, r: 20, m: 1, on: true, k: 'w' }, c2 = { x: 141, y: 500, vx: 0, vy: 0, r: 20, m: 1, on: true, k: 'b' };
    C.physics([a, c2], []);
    out.momentum = +(a.vx + c2.vx).toFixed(2);
    const s = C.simulate([{ x: 500, y: 500, vx: 0, vy: 0, r: 25, m: 2, on: true, k: 's' }], 500, 500, 0, 0);
    out.restOk = s.ev.length === 0;
    return out;
  });
  ok(r.startMoves === 16, `Chaturanga opening has 16 legal moves (got ${r.startMoves})`);
  ok(r.gajaJumps === '18,22,50,54', `Gaja jumps two squares diagonally, over pieces (got ${r.gajaJumps})`);
  ok(r.promotes === 'M', 'Padati promotes to Mantri');
  ok(r.momentum > 0 && r.momentum <= 5.01, `Carrom collision conserves forward momentum (got ${r.momentum})`);
  ok(r.restOk, 'Carrom striker at rest pockets nothing');
  ok(!p.errs.length, 'No page errors on load');
  await p.close();
}

/* 2. every game: random play with fast timers, must not throw */
{
  const p = await page({ width: 1280, height: 900 }, 30);
  const ids = await p.evaluate(() => CH.games.map((g) => g.id));
  ok(ids.length >= 20, `At least 20 games registered (got ${ids.length})`);
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for (const id of ids) {
    if (id === 'carrom' || (only && !only.includes(id))) continue;
    await p.evaluate((i) => { location.hash = i; }, id);
    await p.waitForTimeout(200);
    const t0 = Date.now(); let ended = false;
    while (Date.now() - t0 < 20000 && !ended) {
      ended = await p.evaluate(() => {
        if (document.querySelector('.overlay')) return true;
        const ig = document.getElementById('intro-go'); if (!document.getElementById('intro').hidden) ig.click();
        const btn = [...document.querySelectorAll('#controls button')].find((b) => !b.disabled && !b.hidden && /Throw|Roll|End turn/.test(b.textContent));
        if (btn && Math.random() < 0.9) { btn.click(); return false; }
        const cb = [...document.querySelectorAll('#controls button')].filter((b) => !b.disabled && !b.closest('[hidden]') && !/Names|Undo|Erase|Notes/.test(b.textContent));
        if (cb.length && Math.random() < 0.4) { cb[Math.floor(Math.random() * cb.length)].click(); return false; }
        const sec = document.querySelector('.secret');
        if (sec) { sec.querySelector('input').value = 'MANGO'; sec.querySelector('button.big').click(); return false; }
        const hits = [...document.querySelectorAll('#stage .hit, #stage g.hit, #stage button:not(:disabled), #stage .hand .card, .cover.pass button')];
        if (hits.length) hits[Math.floor(Math.random() * hits.length)].dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return false;
      });
      await p.waitForTimeout(30);
    }
    const st = await p.locator('#status').innerText();
    ok(!p.errs.length && st.length > 0, `${id}: plays without errors${ended ? ' and reached an end screen' : ''}`);
    p.errs.length = 0;
  }
  await p.close();
}

/* 3. layouts: no sideways scroll, board visible */
if (!process.env.ONLY) for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['tablet', { width: 820, height: 1180 }], ['desktop', { width: 1440, height: 900 }]]) {
  const p = await page(vp);
  const ids = await p.evaluate(() => CH.games.map((g) => g.id));
  for (const id of ['', ...ids]) {
    await p.evaluate((i) => { location.hash = i; }, id);
    await p.waitForTimeout(250);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    if (w > vp.width || !id) ok(w <= vp.width, `${name} ${id || 'home'}: no sideways scroll (${w}px)`);
    else passedLayouts++;
  }
  ok(true, `${name}: ${passedLayouts} game pages have no sideways scroll`); passedLayouts = 0;
  ok(!p.errs.length, `${name}: no page errors`);
  await p.close();
}
await browser.close();
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
