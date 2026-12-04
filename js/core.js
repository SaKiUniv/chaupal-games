/* Chaupal core: game registry, portal, play view, sound, stats and shared helpers */
window.CH = (() => {
  const games = [];
  const DEAD = { dead: true };
  const CATS = [
    ['all', 'All games'], ['favs', 'Favourites'], ['race', 'Race & dice'], ['strategy', 'Strategy'], ['hunt', 'Hunt games'],
    ['seeds', 'Seed sowing'], ['skill', 'Skill'], ['cards', 'Cards'], ['street', 'Street & outdoor'], ['word', 'Word & party'], ['puzzle', 'Puzzles']
  ];
  /* per-game table themes: two background colours, a motif and a music mood */
  const MOTIF = {
    dots: '<circle cx="15" cy="15" r="2.2" fill="#fff"/><circle cx="0" cy="0" r="1.4" fill="#fff"/><circle cx="30" cy="30" r="1.4" fill="#fff"/><circle cx="0" cy="30" r="1.4" fill="#fff"/><circle cx="30" cy="0" r="1.4" fill="#fff"/>',
    jaali: '<path d="M15 0L30 15L15 30L0 15Z" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="15" cy="15" r="3" fill="none" stroke="#fff"/>',
    stars: '<path d="M15 7l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff"/><circle cx="2" cy="2" r="1" fill="#fff"/>',
    leaves: '<path d="M6 24C6 12 14 6 24 6C24 16 18 24 6 24Z" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M6 24L18 12" stroke="#fff"/>',
    paisley: '<path d="M10 24c-6-3-6-12 1-15 6-2 11 2 10 8-1 5-6 8-11 7z M21 12c3-3 6-4 8-3" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="13" cy="17" r="2" fill="#fff"/>',
    waves: '<path d="M0 10q7.5-6 15 0t15 0M0 25q7.5-6 15 0t15 0" fill="none" stroke="#fff" stroke-width="1.2"/>',
    kites: '<path d="M15 4L23 14L15 26L7 14Z" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M15 26q3 3 0 6" fill="none" stroke="#fff"/>',
    suits: '<path d="M8 4c-3 3-5 5-5 7a2.5 2.5 0 0 0 5 1 2.5 2.5 0 0 0 5-1c0-2-2-4-5-7z" fill="#fff"/><path d="M22 18l5 6-5 6-5-6z" fill="#fff"/>',
    chalk: '<path d="M0 15h30M15 0v30" stroke="#fff" stroke-width=".8" stroke-dasharray="2 3"/>'
  };
  const THEMES = {
    race: ['#8a2410', '#2a0703', 'dots', 'festive'], strategy: ['#4a2a12', '#140904', 'jaali', 'court'], hunt: ['#2b5232', '#081a0d', 'leaves', 'forest'],
    seeds: ['#6a3c16', '#1e0f04', 'paisley', 'village'], skill: ['#0d5657', '#03191a', 'waves', 'festive'], puzzle: ['#40287a', '#0f0822', 'stars', 'calm'],
    cards: ['#0f6a3c', '#02210f', 'suits', 'night'], street: ['#2f78ad', '#0b2a45', 'kites', 'street'], word: ['#7a2459', '#22061a', 'dots', 'street'],
    ludo: ['#1d58b8', '#071538', 'stars', 'festive'], carrom: ['#6b4220', '#1b0d04', 'jaali', 'village'], 'moksha-patam': ['#8a6414', '#271903', 'paisley', 'calm'],
    chaturanga: ['#6a1212', '#1a0303', 'jaali', 'court'], 'chowka-bhara': ['#155e52', '#03201b', 'paisley', 'village'], pachisi: ['#9a3412', '#2a0a02', 'dots', 'festive'],
    chess: ['#3a3f4a', '#0d0f14', 'jaali', 'court'], sudoku: ['#22406e', '#081326', 'chalk', 'calm'], '2048': ['#7a4a12', '#221304', 'dots', 'calm']
  };
  const motifURL = {};
  const themeOf = (g) => THEMES[g.id] || THEMES[g.cat] || THEMES.race;
  const CATNAME = Object.fromEntries(CATS);
  let cat = 'all', query = '', token = 0, current = null, cleanup = null, paused = false, dirty = false, ended = false;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  /* shared board finish: grain texture, sheen and soft shadow filters */
  function boardFX(parent) {
    const uid = 'fx' + Math.random().toString(36).slice(2, 7);
    const d = svg('defs', {}, parent);
    d.innerHTML = `<filter id="${uid}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".01 .16" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .17  0 0 0 0 .04  0 0 0 .25 0"/><feComposite in2="SourceGraphic" operator="in"/></filter><linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient><linearGradient id="${uid}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a4a1c"/><stop offset=".5" stop-color="#5a2a0c"/><stop offset="1" stop-color="#7a3d14"/></linearGradient><filter id="${uid}s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity=".35"/></filter>`;
    const rect = (x, y, w, h, rx, kind) => svg('rect', { x, y, width: w, height: h, rx: rx || 0, fill: kind === 'sheen' ? `url(#${uid}g)` : '#000', filter: kind === 'sheen' ? '' : `url(#${uid}t)`, 'pointer-events': 'none' }, parent);
    return { uid, grain: (x, y, w, h, rx) => rect(x, y, w, h, rx, 'grain'), sheen: (x, y, w, h, rx) => rect(x, y, w, h, rx, 'sheen'), wood: `url(#${uid}w)`, shadow: `url(#${uid}s)` };
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem('chaupal-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('chaupal-' + k, JSON.stringify(v)); } catch (e) {} }
  };
  window.addEventListener('unhandledrejection', (e) => { if (e.reason === DEAD) e.preventDefault(); });
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- sound: small synthesised effects, no audio files ---------- */
  const sound = {
    muted: store.get('muted', false), vol: store.get('fxvol', 0.8), ctx: null, bus: null, last: {},
    init() {
      if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.bus = this.ctx.createGain(); this.bus.connect(this.ctx.destination); }
      this.bus.gain.value = this.vol;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    play(name, vol = 1) {
      if (this.muted || !this.vol) return;
      const now0 = performance.now();
      if (this.last[name] && now0 - this.last[name] < 35) return;
      this.last[name] = now0;
      try {
        const c = this.init(), t = c.currentTime, out = this.bus;
        const tone = (f, f2, dur, type = 'sine', g = 0.18, at = 0) => {
          const o = c.createOscillator(), v = c.createGain();
          o.type = type; o.frequency.setValueAtTime(f, t + at);
          if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + dur);
          v.gain.setValueAtTime(0.0001, t + at); v.gain.exponentialRampToValueAtTime(g * vol, t + at + 0.01);
          v.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
          o.connect(v).connect(out); o.start(t + at); o.stop(t + at + dur + 0.02);
        };
        const noise = (dur, g = 0.2, at = 0, hp = 1200) => {
          const n = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = n.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
          const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
          f.type = 'highpass'; f.frequency.value = hp; v.gain.value = g * vol;
          s.buffer = n; s.connect(f).connect(v).connect(out); s.start(t + at);
        };
        ({
          click: () => tone(660, 0, 0.05, 'triangle', 0.12),
          move: () => tone(520, 620, 0.07, 'sine', 0.14),
          step: () => tone(380, 0, 0.04, 'triangle', 0.08),
          dice: () => { for (let i = 0; i < 5; i++) noise(0.04, 0.25, i * 0.06, 2000); },
          shells: () => { for (let i = 0; i < 6; i++) tone(1400 + Math.random() * 900, 0, 0.03, 'square', 0.04, i * 0.05); },
          capture: () => { tone(300, 90, 0.22, 'sawtooth', 0.12); noise(0.08, 0.2); },
          invalid: () => tone(150, 120, 0.14, 'square', 0.09),
          hit: () => noise(0.025, 0.35, 0, 3000),
          pocket: () => tone(240, 70, 0.25, 'sine', 0.3),
          seed: () => tone(1100 + Math.random() * 300, 0, 0.03, 'sine', 0.07),
          ladder: () => [0, 1, 2, 3].forEach((i) => tone(400 + i * 120, 0, 0.08, 'triangle', 0.1, i * 0.07)),
          snake: () => tone(700, 120, 0.5, 'sawtooth', 0.07),
          win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, 0, 0.3, 'triangle', 0.16, i * 0.11); tone(f * 2, 0, 0.18, 'sine', 0.05, i * 0.11); }); tone(1047, 0, 0.9, 'triangle', 0.12, 0.6); tone(1319, 0, 0.9, 'triangle', 0.1, 0.6); tone(1568, 0, 0.9, 'triangle', 0.1, 0.6); },
          card: () => { noise(0.05, 0.18, 0, 2500); tone(900, 500, 0.05, 'triangle', 0.04); },
          shuffle: () => { for (let i = 0; i < 9; i++) noise(0.03, 0.14, i * 0.035, 3000); },
          coin: () => { tone(1800, 0, 0.12, 'sine', 0.08); tone(2400, 0, 0.18, 'sine', 0.05, 0.04); },
          pop: () => tone(300, 900, 0.08, 'sine', 0.14),
          swish: () => noise(0.18, 0.12, 0, 800),
          thud: () => { tone(110, 50, 0.18, 'sine', 0.32); noise(0.04, 0.15, 0, 400); },
          bat: () => { noise(0.03, 0.4, 0, 1500); tone(420, 160, 0.09, 'triangle', 0.2); },
          cheer: () => { for (let i = 0; i < 14; i++) noise(0.12, 0.05, i * 0.05, 900 + Math.random() * 1500); [659, 784, 988].forEach((f, i) => tone(f, 0, 0.2, 'triangle', 0.1, 0.25 + i * 0.1)); },
          tick: () => tone(1500, 0, 0.02, 'square', 0.04),
          drop: () => { tone(500, 260, 0.12, 'sine', 0.16); noise(0.03, 0.1, 0.1, 1500); },
          merge: () => tone(440, 880, 0.1, 'triangle', 0.1),
          whoosh: () => noise(0.3, 0.1, 0, 500),
          lose: () => { [392, 370, 330, 262].forEach((f, i) => tone(f, f * 0.97, 0.38, 'triangle', 0.13, i * 0.22)); tone(131, 0, 0.9, 'sine', 0.12, 0.66); }
        }[name] || (() => {}))();
      } catch (e) {}
    }
  };


  /* ---------- background music: a small generative raga-style loop (drone, plucked melody, tabla) ---------- */
  const MOODS = {
    festive: { root: 196, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 104, perc: 1 },
    court: { root: 174.6, scale: [0, 2, 4, 6, 7, 9, 11, 12, 14], bpm: 72, perc: 0.5 },
    forest: { root: 185, scale: [0, 2, 4, 7, 9, 12, 14], bpm: 84, perc: 0.7 },
    village: { root: 207.7, scale: [0, 2, 3, 5, 7, 9, 10, 12], bpm: 92, perc: 0.8 },
    calm: { root: 164.8, scale: [0, 2, 4, 7, 9, 12], bpm: 60, perc: 0 },
    night: { root: 155.6, scale: [0, 1, 3, 5, 7, 8, 10, 12], bpm: 80, perc: 0.6 },
    street: { root: 220, scale: [0, 2, 4, 5, 7, 9, 12, 14], bpm: 122, perc: 1 }
  };
  const music = {
    on: store.get('music', false), vol: store.get('musicvol', 0.45), mood: 'festive', timer: null, next: 0, step: 0, note: 4, bus: null, drone: null,
    want(mood) { this.mood = MOODS[mood] ? mood : 'festive'; this.restart(); },
    restart() { this.stop(); if (this.on && current && !paused && !document.hidden) this.start(); },
    start() {
      try {
        const c = sound.init();
        this.bus = c.createGain(); this.bus.gain.setValueAtTime(0.0001, c.currentTime);
        this.bus.gain.exponentialRampToValueAtTime(Math.max(0.0002, this.vol * 0.5), c.currentTime + 1.5);
        this.bus.connect(c.destination);
        const M = MOODS[this.mood];
        this.drone = [0.5, 0.75, 1].map((m, i) => {
          const o = c.createOscillator(), v = c.createGain(), l = c.createOscillator(), lg = c.createGain();
          o.type = i === 1 ? 'triangle' : 'sine'; o.frequency.value = M.root * m;
          v.gain.value = [0.07, 0.035, 0.03][i];
          l.frequency.value = 0.13 + i * 0.07; lg.gain.value = 0.015; l.connect(lg).connect(v.gain);
          o.connect(v).connect(this.bus); o.start(); l.start();
          return [o, l];
        });
        this.next = c.currentTime + 0.15; this.step = 0;
        this.timer = setInterval(() => this.tick(), 90);
      } catch (e) {}
    },
    stop() {
      clearInterval(this.timer); this.timer = null;
      if (this.bus) {
        const b = this.bus, d = this.drone, c = sound.ctx;
        try { b.gain.cancelScheduledValues(c.currentTime); b.gain.setValueAtTime(b.gain.value, c.currentTime); b.gain.linearRampToValueAtTime(0, c.currentTime + 0.4); } catch (e) {}
        setTimeout(() => { try { d.forEach(([o, l]) => { o.stop(); l.stop(); }); b.disconnect(); } catch (e) {} }, 500);
        this.bus = null; this.drone = null;
      }
    },
    setVol(v) { this.vol = v; store.set('musicvol', v); if (this.bus) this.bus.gain.setTargetAtTime(Math.max(0.0002, v * 0.5), sound.ctx.currentTime, 0.1); },
    tick() {
      const c = sound.ctx; if (!c || !this.bus) return;
      const M = MOODS[this.mood], dt = 60 / M.bpm / 2;
      while (this.next < c.currentTime + 0.35) { this.beat(this.step, this.next, M); this.next += dt; this.step++; }
    },
    beat(s, t, M) {
      const c = sound.ctx, out = this.bus, b = s % 16;
      const pluck = (f, g, dur) => {
        const o = c.createOscillator(), o2 = c.createOscillator(), fl = c.createBiquadFilter(), v = c.createGain();
        o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.005;
        fl.type = 'lowpass'; fl.frequency.setValueAtTime(f * 6, t); fl.frequency.exponentialRampToValueAtTime(f * 1.2, t + dur);
        v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(fl); o2.connect(fl); fl.connect(v).connect(out);
        o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
      };
      const drum = (f0, f1, dur, g) => {
        const o = c.createOscillator(), v = c.createGain();
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(v).connect(out); o.start(t); o.stop(t + dur + 0.02);
      };
      const tap = (g) => {
        const n = c.createBuffer(1, 1200, c.sampleRate), d = n.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
        const sN = c.createBufferSource(), fl = c.createBiquadFilter(), v = c.createGain();
        fl.type = 'bandpass'; fl.frequency.value = 3200; v.gain.value = g;
        sN.buffer = n; sN.connect(fl).connect(v).connect(out); sN.start(t);
      };
      if (M.perc) {
        if (b === 0 || b === 10) drum(140, 60, 0.35, 0.32 * M.perc);
        if (b === 4 || b === 12) { drum(420, 380, 0.16, 0.12 * M.perc); tap(0.12 * M.perc); }
        if ([2, 6, 7, 14].includes(b)) tap(0.08 * M.perc);
        if (b === 15 && Math.random() < 0.5) tap(0.06 * M.perc);
      }
      const sc = M.scale;
      if (s % 2 === 0 && Math.random() < (b === 0 ? 1 : 0.62)) {
        this.note = Math.max(0, Math.min(sc.length - 1, this.note + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
        if (b === 0) this.note = [0, 2, 4][Math.floor(Math.random() * 3)] % sc.length;
        const f = M.root * 2 * Math.pow(2, sc[this.note] / 12);
        pluck(f, 0.07, M.perc ? 0.7 : 1.4);
        if (Math.random() < 0.15) pluck(f * 1.5, 0.025, 0.5);
      }
    }
  };

  /* Generic negamax with alpha-beta. api: moves(s), play(s,m), evaluate(s) from side to move, over(s) */
  function negamax(state, depth, api) {
    const nm = (s, d, a, b) => {
      if (api.over(s) || d === 0) return api.evaluate(s) * (1 + d * 0.001);
      const ms = api.moves(s);
      if (!ms.length) return api.evaluate(s) * (1 + d * 0.001);
      let v = -Infinity;
      for (const m of ms) {
        const x = -nm(api.play(s, m), d - 1, -b, -a);
        if (x > v) v = x;
        if (v > a) a = v;
        if (a >= b) break;
      }
      return v;
    };
    const ms = shuffle(api.moves(state).slice());
    let best = ms[0], bv = -Infinity;
    for (const m of ms) {
      const v = -nm(api.play(state, m), depth - 1, -Infinity, Infinity);
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  }

  const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
  function dieSVG(n) {
    if (!PIPS[n]) return `<span>${n}</span>`;
    return `<svg viewBox="0 0 100 100" width="34" height="34">${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#2b1a10"/>`).join('')}</svg>`;
  }
  function cowrieSVG(up) {
    return `<svg viewBox="0 0 30 40" width="22" height="29" aria-hidden="true"><defs><radialGradient id="cw${up}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${up ? '#fffdf4' : '#f0dcb4'}"/><stop offset="1" stop-color="${up ? '#e7d6b0' : '#b98b52'}"/></radialGradient></defs><ellipse cx="15" cy="21" rx="12" ry="17" fill="rgba(0,0,0,.25)"/><ellipse cx="15" cy="20" rx="12" ry="17" fill="url(#cw${up})" stroke="#7a5a2a" stroke-width="1.5"/>${up ? '<path d="M15 6 V34" stroke="#6b4a1c" stroke-width="3" stroke-linecap="round"/><path d="M11 11h3M11 16h3M11 21h3M11 26h3M16 13h3M16 18h3M16 23h3M16 28h3" stroke="#6b4a1c" stroke-width="1.4"/>' : '<ellipse cx="15" cy="15" rx="4" ry="5" fill="#c69a5c" opacity=".7"/><circle cx="10" cy="26" r="1.5" fill="#9b7040"/><circle cx="20" cy="27" r="1.5" fill="#9b7040"/>'}</svg>`;
  }
  /* Animated throw: flickers random faces in box, then shows the final html */
  async function tumble(ui, box, faceFn, finalHtml, kind) {
    sound.play(kind === 'shells' ? 'shells' : 'dice');
    if (!reduced()) {
      box.classList.add('rolling');
      for (let i = 0; i < 6; i++) { box.innerHTML = faceFn(); await ui.wait(60); }
      box.classList.remove('rolling');
    }
    box.innerHTML = finalHtml;
  }

  /* ---------- stats & favourites ---------- */
  const stats = () => store.get('stats', {});
  function record(id, res) {
    const s = stats(); const r = s[id] || { p: 0, w: 0, l: 0, d: 0 };
    r.p++; r[res]++; s[id] = r; store.set('stats', s);
  }
  const favs = () => store.get('favs', []);
  function toggleFav(id) {
    const f = favs(); const i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.unshift(id);
    store.set('favs', f); return i < 0;
  }
  const heart = (on) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" fill="${on ? '#e8412b' : 'none'}" stroke="${on ? '#e8412b' : 'currentColor'}" stroke-width="2"/></svg>`;

  /* ---------- portal ---------- */
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1).padEnd(6, '0').slice(0, 6), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
  };
  /* richer thumbnail: swap the flat background for a lit gradient with a rangoli dot pattern */
  const thumbCache = {};
  function thumb(g) {
    if (thumbCache[g.id]) return thumbCache[g.id];
    const id = 't' + g.id.replace(/\W/g, '');
    let t = g.thumb.replace(/<rect width="160" height="100" fill="(#[0-9a-fA-F]{3,6})"\/>/, (m, col) => {
      if (col.length === 4) col = '#' + col.slice(1).split('').map((x) => x + x).join('');
      return `<defs><radialGradient id="${id}g" cx=".5" cy=".35" r=".85"><stop offset="0" stop-color="${shade(col, 0.28)}"/><stop offset=".6" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.45)}"/></radialGradient><pattern id="${id}p" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1.6" fill="#fff" opacity=".22"/><circle cx="0" cy="0" r="1" fill="#fff" opacity=".18"/><circle cx="20" cy="20" r="1" fill="#fff" opacity=".18"/></pattern><filter id="${id}s"><feDropShadow dx="0" dy="2.5" stdDeviation="2" flood-opacity=".35"/></filter></defs><rect width="160" height="100" fill="url(#${id}g)"/><rect width="160" height="100" fill="url(#${id}p)"/><g filter="url(#${id}s)">`;
    });
    if (t !== g.thumb) t = t.replace(/<\/svg>$/, '</g></svg>');
    return (thumbCache[g.id] = t);
  }
  function card(g) {
    const fav = favs().includes(g.id), st = stats()[g.id];
    return `<div class="gcard"><a class="cardlink" href="#${g.id}"><span class="th">${thumb(g)}<span class="playbadge" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5l12 7-12 7z" fill="currentColor"/></svg></span></span><span class="tx"><b>${esc(g.name)}</b><small>${esc(g.blurb)}</small><span class="tag">${esc(CATNAME[g.cat])}</span>${st && st.w ? `<span class="tag won">Won ${st.w}</span>` : ''}</span></a><button class="fav" data-fav="${g.id}" aria-pressed="${fav}" aria-label="${fav ? 'Remove from' : 'Add to'} favourites">${heart(fav)}</button></div>`;
  }
  function score(g) {
    if (!query) return 1;
    const words = query.split(/\s+/).filter(Boolean);
    const name = g.name.toLowerCase(), aka = (g.aka || '').toLowerCase(), rest = (g.blurb + ' ' + g.region + ' ' + CATNAME[g.cat]).toLowerCase();
    let s = 0;
    for (const w of words) {
      if (name.startsWith(w)) s += 10; else if (name.includes(w)) s += 6;
      else if (aka.includes(w)) s += 4; else if (rest.includes(w)) s += 2; else return 0;
    }
    return s;
  }
  function inCat(g) { return cat === 'all' || (cat === 'favs' ? favs().includes(g.id) : g.cat === cat); }
  function renderHome() {
    $('cats').innerHTML = CATS.map(([k, n]) => `<button data-c="${k}" aria-pressed="${k === cat}">${n}${k === 'all' ? ` (${games.length})` : k === 'favs' ? ` (${favs().length})` : ''}</button>`).join('');
    const list = games.filter(inCat).map((g) => [g, score(g)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([g]) => g);
    $('grid').innerHTML = list.map(card).join('');
    $('empty').hidden = list.length > 0;
    $('empty').textContent = cat === 'favs' && !query ? 'No favourites yet. Tap the heart on any game to keep it here.' : 'No game matches that search. Try "dice", "tiger" or "seeds".';
    $('grid-title').textContent = query ? `Results for "${query}"` : CATNAME[cat];
    const rec = store.get('recent', []).map((id) => games.find((g) => g.id === id)).filter(Boolean);
    const show = !query && cat === 'all';
    $('recent-wrap').hidden = !rec.length || !show;
    $('recent').innerHTML = rec.slice(0, 5).map(card).join('');
    $('feat-wrap').hidden = !show;
    $('cat-wrap').hidden = !show;
    $('cattiles').innerHTML = CATS.filter(([k]) => !['all', 'favs'].includes(k)).map(([k, n]) => {
      const list = games.filter((g) => g.cat === k);
      return `<button class="cattile c-${k}" data-c="${k}"><b>${n}</b><span>${list.length} game${list.length > 1 ? 's' : ''}</span><small>${list.slice(0, 3).map((g) => esc(g.name)).join(', ')}</small></button>`;
    }).join('');
    document.querySelector('.hero').hidden = !show;
    $('feat').innerHTML = ['ludo', 'carrom', 'chess', 'teen-patti', 'hand-cricket', 'kite-fighting', 'drawing-guessing', 'moksha-patam', 'chowka-bhara', 'chaturanga'].map((id) => games.find((g) => g.id === id)).filter(Boolean).map(card).join('');
    const fv = favs().map((id) => games.find((g) => g.id === id)).filter(Boolean);
    $('fav-wrap').hidden = !fv.length || !show;
    $('favs').innerHTML = fv.slice(0, 5).map(card).join('');
    const s = Object.values(stats()).reduce((a, r) => ({ p: a.p + r.p, w: a.w + r.w }), { p: 0, w: 0 });
    $('mystats').textContent = s.p ? `You have finished ${s.p} game${s.p > 1 ? 's' : ''} here and won ${s.w}.` : '';
  }

  /* ---------- play view ---------- */
  function setPaused(v) {
    if (!current) return;
    paused = v;
    $('pausecover').hidden = !v;
    $('pausebtn').textContent = v ? 'Resume' : 'Pause';
    $('pausebtn').setAttribute('aria-pressed', v);
    music.restart();
    if (v) $('resume').focus({ preventScroll: true });
  }
  function celebrate(win) {
    const st = $('stage');
    if (reduced()) return;
    if (!win) { st.classList.add('lose'); setTimeout(() => st.classList.remove('lose'), 700); return; }
    const box = document.createElement('div');
    box.className = 'confetti';
    const cols = ['#ffb000', '#e8412b', '#0b5d5e', '#2e9e4f', '#fff3d6', '#c2185b'];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + '%';
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = Math.random() * 0.5 + 's';
      p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--r', (Math.random() * 720) + 'deg');
      box.appendChild(p);
    }
    st.appendChild(box);
    setTimeout(() => box.remove(), 2800);
  }
  function makeUI(g, my) {
    const alive = () => my === token;
    const stage = $('stage');
    return {
      stage, alive, store, sound,
      paused: () => paused,
      sfx: (n, v) => sound.play(n, v),
      status(t) { if (alive()) $('status').innerHTML = t; },
      turn(html) { if (alive()) { const e = $('turnbar'); e.innerHTML = html || ''; e.hidden = !html; } },
      controls(...nodes) { if (alive()) $('controls').replaceChildren(...nodes); },
      button(label, fn, cls = '') {
        const b = document.createElement('button');
        b.className = 'btn ' + cls; b.type = 'button'; b.innerHTML = label;
        b.addEventListener('click', (e) => { sound.play('click'); fn(e); });
        return b;
      },
      select(label, options, value, fn) {
        const l = document.createElement('label');
        const id = 'opt-' + label.toLowerCase().replace(/\W+/g, '-');
        l.innerHTML = `<span>${label}</span><select id="${id}">${options.map(([v, n]) => `<option value="${v}"${v == value ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
        const sel = l.querySelector('select');
        sel.addEventListener('change', async (e) => {
          const v = e.target.value;
          if (dirty && !ended && !(await confirmBox(`Changing "${label}" starts a new game. Your current game will be lost.`, 'Start new game'))) { sel.value = value; return; }
          value = v; fn(v);
        });
        return l;
      },
      html(tag, html, cls) { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; },
      wait(ms) {
        return new Promise((res, rej) => {
          const go = () => { if (!alive()) return rej(DEAD); if (paused) return setTimeout(go, 120); res(); };
          setTimeout(go, ms);
        });
      },
      tumble(box, faceFn, finalHtml, kind) { return tumble(this, box, faceFn, finalHtml, kind); },
      invalid(msg) {
        sound.play('invalid');
        if (!reduced()) { stage.classList.remove('nope'); void stage.offsetWidth; stage.classList.add('nope'); }
        if (msg) this.status(msg);
      },
      end(title, msg, forced) {
        if (!alive() || ended) return;
        ended = true;
        const res = forced || (/you win|solved|all pairs|you won/i.test(title) ? 'w' : /draw|tie/i.test(title) ? 'd' : 'l');
        if (res !== 'x' && (g.cat !== 'puzzle' || res === 'w')) record(g.id, res);
        sound.play(res === 'l' ? 'lose' : 'win');
        if (res !== 'l') setTimeout(() => sound.play('cheer'), 450);
        celebrate(res !== 'l' && res !== 'd');
        showRecord(g);
        this.turn('');
        const o = document.createElement('div');
        o.className = 'overlay';
        const r = stats()[g.id];
        o.innerHTML = `<div class="${res}"><h2>${title}</h2><p>${msg || ''}</p>${r && g.cat !== 'puzzle' && res !== 'x' ? `<p class="rec">Your record: ${r.w} won, ${r.l} lost${r.d ? `, ${r.d} drawn` : ''}</p>` : ''}</div>`;
        const b = this.button('Play again', () => openGame(g.id), 'big');
        const back = this.button('All games', () => { location.hash = ''; }, 'ghost');
        o.firstChild.append(b, ' ', back);
        setTimeout(() => { if (alive()) { stage.appendChild(o); b.focus({ preventScroll: true }); } }, reduced() ? 0 : 600);
      },
      onCleanup(fn) { const prev = cleanup; cleanup = prev ? () => { prev(); fn(); } : fn; },
      /* local multiplayer: lineup choices like ['1-4','You vs 3 computers'] or ['3-3','3 players'] ("humans-total") */
      players(choices, def) {
        const k = g.id + '-players';
        let v = String(store.get(k, def));
        if (!choices.some((c) => c[0] === v)) v = def;
        const [humans, total] = v.split('-').map(Number);
        const el = [this.select('Players', choices, v, (nv) => { store.set(k, nv); restart(false); })];
        if (humans > 1) el.push(this.button('Names', () => editNames(humans), 'ghost'));
        return { humans, total, el, multi: humans > 1 };
      },
      versus(label = 'Opponent') {
        const k = g.id + '-vs';
        const v = store.get(k, 'cpu') === 'human' ? 'human' : 'cpu';
        const el = [this.select(label, [['cpu', 'Computer'], ['human', 'Friend (same device)']], v, (nv) => { store.set(k, nv); restart(false); })];
        if (v === 'human') el.push(this.button('Names', () => editNames(2), 'ghost'));
        return { human: v === 'human', el };
      },
      /* hot-seat privacy: cover the table until the named player says they are holding the device */
      privacy(who, note) {
        return new Promise((res, rej) => {
          if (!alive()) return rej(DEAD);
          const box = document.createElement('div');
          box.className = 'cover dyn pass';
          box.innerHTML = `<div><h2>Pass to ${who}</h2><p>${note || 'Everyone else, please look away.'}</p><button class="btn big">I am ${who}, show me</button></div>`;
          stage.parentElement.appendChild(box);
          const b = box.querySelector('button');
          b.focus({ preventScroll: true });
          b.addEventListener('click', () => { box.remove(); sound.play('click'); res(); });
        });
      },
      name: (i, fallback) => (store.get('names', [])[i] || '').trim() || fallback,
      banner(html, color) {
        if (!alive()) return;
        const b = document.createElement('div');
        b.className = 'banner'; b.innerHTML = html;
        if (color) b.style.setProperty('--bc', color);
        stage.appendChild(b);
        setTimeout(() => b.remove(), reduced() ? 900 : 1500);
      }
    };
  }
  function editNames(n) {
    const box = $('namescover'), inp = $('names-in'), cur = store.get('names', []);
    inp.innerHTML = Array.from({ length: Math.max(2, n) }, (_, i) => `<label>Player ${i + 1}<input maxlength="14" value="${esc(cur[i] || '')}" placeholder="Player ${i + 1}" autocomplete="off"></label>`).join('');
    box.hidden = false; paused = true;
    inp.querySelector('input').focus();
    const done = (save) => {
      box.hidden = true; paused = false;
      if (save) {
        const v = [...inp.querySelectorAll('input')].map((x) => x.value.trim().slice(0, 14));
        store.set('names', v.concat(cur.slice(v.length)));
        if (!dirty || ended) restart(false); else $('status').innerHTML = 'Names saved. They apply from the next game.';
      }
    };
    $('names-save').onclick = () => done(true);
    $('names-cancel').onclick = () => done(false);
    inp.onkeydown = (e) => { if (e.key === 'Enter') done(true); };
  }
  function confirmBox(text, yes) {
    return new Promise((res) => {
      const d = $('confirm');
      $('confirm-text').textContent = text;
      $('confirm-yes').textContent = yes;
      d.hidden = false;
      $('confirm-no').focus();
      const done = (v) => { d.hidden = true; $('confirm-yes').onclick = $('confirm-no').onclick = null; res(v); };
      $('confirm-yes').onclick = () => done(true);
      $('confirm-no').onclick = () => done(false);
    });
  }
  function showRecord(g) {
    const r = stats()[g.id];
    $('record').innerHTML = r ? (g.cat === 'puzzle' ? `Solved ${r.w} time${r.w === 1 ? '' : 's'}` : `Your record: <b>${r.w}</b> won, <b>${r.l}</b> lost${r.d ? `, <b>${r.d}</b> drawn` : ''}`) : 'No finished games yet';
  }
  function showIntro(g) {
    const box = $('intro');
    $('intro-body').innerHTML = `<h2>${esc(g.name)}</h2>${g.how}`;
    box.hidden = false;
    paused = true;
    $('intro-go').focus({ preventScroll: true });
    $('intro-go').onclick = () => { box.hidden = true; paused = false; store.set('seen-' + g.id, 1); sound.play('click'); music.restart(); };
  }
  function openGame(id) {
    const g = games.find((x) => x.id === id);
    if (!g) return showHome();
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    document.querySelectorAll('.stagewrap > .dyn').forEach((e) => e.remove());
    token++;
    current = g; paused = false; dirty = false; ended = false;
    $('pausecover').hidden = true; $('intro').hidden = true; $('confirm').hidden = true;
    $('pausebtn').textContent = 'Pause';
    $('home').hidden = true; $('play').hidden = false;
    $('g-title').textContent = g.name;
    document.title = g.name + ' · Chaupal';
    $('how').innerHTML = `<h3>How to play</h3>${g.how}<p class="note">${esc(g.region)}${g.note ? '. ' + g.note : ''}</p>`;
    showRecord(g);
    const fav = favs().includes(g.id);
    $('favbtn').innerHTML = heart(fav) + `<span>${fav ? 'Favourite' : 'Add to favourites'}</span>`;
    $('favbtn').setAttribute('aria-pressed', fav);
    $('status').innerHTML = ''; $('controls').innerHTML = ''; $('stage').innerHTML = ''; $('turnbar').hidden = true;
    $('stage').className = 'stage';
    const th = themeOf(g);
    const pl = $('play');
    pl.style.setProperty('--tA', th[0]); pl.style.setProperty('--tB', th[1]);
    pl.style.setProperty('--mi', motifURL[th[2]] || (motifURL[th[2]] = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30' opacity='.09'>${MOTIF[th[2]].replace(/"/g, "'")}</svg>`)}")`));
    pl.dataset.game = g.id;
    document.body.classList.add('playing');
    music.want(th[3]);
    $('similar').innerHTML = shuffle(games.filter((x) => x.cat === g.cat && x.id !== g.id)).concat(shuffle(games.filter((x) => x.cat !== g.cat))).slice(0, 5).map(card).join('');
    const i = games.indexOf(g);
    $('nextgame').href = '#' + games[(i + 1) % games.length].id;
    $('nextgame').textContent = 'Next: ' + games[(i + 1) % games.length].name;
    store.set('recent', [g.id, ...store.get('recent', []).filter((x) => x !== g.id)].slice(0, 6));
    try { g.start($('stage'), makeUI(g, token)); }
    catch (e) { console.error(e); $('status').textContent = 'This game hit an error: ' + e.message; }
    if (!store.get('seen-' + g.id, 0)) showIntro(g);
    window.scrollTo(0, 0);
  }
  function showHome() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    token++; current = null; paused = false;
    document.querySelectorAll('.stagewrap > .dyn').forEach((e) => e.remove());
    music.stop();
    document.body.classList.remove('playing');
    if (document.body.classList.contains('focus')) toggleFocus(false);
    $('play').hidden = true; $('home').hidden = false;
    document.title = 'Chaupal Games';
    renderHome();
  }
  function route() {
    const id = location.hash.slice(1);
    if (id && games.some((g) => g.id === id)) openGame(id); else showHome();
  }
  function toggleFocus(on) {
    const b = document.body;
    on = on === undefined ? !b.classList.contains('focus') : on;
    b.classList.toggle('focus', on);
    $('fsbtn').textContent = on ? 'Exit full screen' : 'Full screen';
    try {
      if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (e) {}
    window.dispatchEvent(new Event('resize'));
  }
  async function restart(ask = true) {
    if (!current) return;
    if (ask && dirty && !ended && !(await confirmBox('Start a new game? Your current game will be lost.', 'New game'))) return;
    openGame(current.id);
  }
  function boot() {
    $('cats').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      cat = b.dataset.c; sound.play('click');
      if (location.hash) location.hash = ''; else renderHome();
    });
    $('cattiles').addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      cat = b.dataset.c; sound.play('click'); renderHome();
      $('grid-title').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    });
    $('surprise').addEventListener('click', () => { sound.play('click'); location.hash = games[rnd(games.length)].id; });
    $('q').addEventListener('input', (e) => {
      query = e.target.value.trim().toLowerCase();
      if (current) { location.hash = ''; } else renderHome();
    });
    document.addEventListener('click', (e) => {
      const f = e.target.closest('[data-fav]'); if (!f) return;
      e.preventDefault();
      toggleFav(f.dataset.fav); sound.play('click');
      if (current) openFavBtn(); else renderHome();
      document.querySelectorAll(`[data-fav="${f.dataset.fav}"]`).forEach((b) => { const on = favs().includes(b.dataset.fav); b.setAttribute('aria-pressed', on); b.innerHTML = heart(on); });
    });
    const openFavBtn = () => { const on = favs().includes(current.id); $('favbtn').innerHTML = heart(on) + `<span>${on ? 'Favourite' : 'Add to favourites'}</span>`; $('favbtn').setAttribute('aria-pressed', on); };
    $('favbtn').addEventListener('click', () => { toggleFav(current.id); sound.play('click'); openFavBtn(); });
    $('back').addEventListener('click', () => { location.hash = ''; });
    $('home-link').addEventListener('click', (e) => { e.preventDefault(); cat = 'all'; query = ''; $('q').value = ''; if (location.hash) location.hash = ''; else renderHome(); });
    $('restart').addEventListener('click', () => restart(true));
    $('pausebtn').addEventListener('click', () => setPaused(!paused));
    $('resume').addEventListener('click', () => setPaused(false));
    $('fsbtn').addEventListener('click', () => toggleFocus());
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('focus')) toggleFocus(false); });
    const muteBtn = $('mute'), panel = $('sndpanel');
    const showMute = () => {
      const off = sound.muted && !music.on;
      muteBtn.setAttribute('aria-pressed', !off);
      muteBtn.innerHTML = (off ? '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2"/></svg>' : '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8q3 4 0 8M18.5 5.5q5 6.5 0 13" stroke="currentColor" stroke-width="2" fill="none"/></svg>') + '<span>Sound</span>';
      $('fx-on').checked = !sound.muted; $('fx-vol').value = sound.vol;
      $('mu-on').checked = music.on; $('mu-vol').value = music.vol;
    };
    muteBtn.addEventListener('click', (e) => { e.stopPropagation(); panel.hidden = !panel.hidden; muteBtn.setAttribute('aria-expanded', !panel.hidden); sound.play('click'); });
    document.addEventListener('click', (e) => { if (!panel.hidden && !e.target.closest('.sndwrap')) { panel.hidden = true; muteBtn.setAttribute('aria-expanded', false); } });
    $('fx-on').addEventListener('change', (e) => { sound.muted = !e.target.checked; store.set('muted', sound.muted); showMute(); sound.play('click'); });
    $('fx-vol').addEventListener('input', (e) => { sound.vol = +e.target.value; store.set('fxvol', sound.vol); if (sound.bus) sound.bus.gain.value = sound.vol; });
    $('fx-vol').addEventListener('change', () => sound.play('dice'));
    $('mu-on').addEventListener('change', (e) => { music.on = e.target.checked; store.set('music', music.on); showMute(); music.restart(); });
    $('mu-vol').addEventListener('input', (e) => music.setVol(+e.target.value));
    showMute();
    $('howbtn').addEventListener('click', () => { if (current) showIntro(current); });
    $('stage').addEventListener('pointerdown', () => { dirty = true; }, true);
    document.addEventListener('keydown', (e) => {
      const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
      if (e.key === '/' && !typing) { e.preventDefault(); if (current) location.hash = ''; $('q').focus(); }
      if (!current || typing) return;
      if (e.key === 'p' || e.key === 'P') setPaused(!paused);
      if (e.key === 'm' || e.key === 'M') { sound.muted = !sound.muted; store.set('muted', sound.muted); showMute(); }
      if (e.key === 'Escape') { if (!$('sndpanel').hidden) $('sndpanel').hidden = true; else if (!$('confirm').hidden) $('confirm-no').click(); else if (document.body.classList.contains('focus')) toggleFocus(false); else if (paused && !$('pausecover').hidden) setPaused(false); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && current && !ended && dirty) setPaused(true); music.restart(); });
    window.addEventListener('hashchange', route);
    route();
  }
  return { games, register: (g) => games.push(g), boot, music, themeOf, boardFX, restart, esc, rnd, shuffle, svg, store, negamax, dieSVG, cowrieSVG, sound, DEAD, reduced };
})();
