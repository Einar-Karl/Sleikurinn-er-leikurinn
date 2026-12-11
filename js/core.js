/* Sleikurinn er leikurinn — core: game manifest, helpers, play-page shell */
(function () {
  'use strict';

  const GAMES = [
    // ---- Top 10 card games ----
    { id: 'klondike', name: 'Solitaire', cat: 'cards', icon: '🃏', hue: 150, blurb: 'Classic Klondike. Build four foundations from Ace to King.', tag: '1 player' },
    { id: 'spider', name: 'Spider Solitaire', cat: 'cards', icon: '🕷️', hue: 265, blurb: 'Clear eight runs from King to Ace — in 1, 2 or 4 suits.', tag: '1 player' },
    { id: 'freecell', name: 'FreeCell', cat: 'cards', icon: '🧊', hue: 200, blurb: 'Every deal is open. Think ahead and use your four free cells.', tag: '1 player' },
    { id: 'hearts', name: 'Hearts', cat: 'cards', icon: '♥️', hue: 350, blurb: 'Avoid hearts and the Queen of Spades — or shoot the moon.', tag: 'vs 3 computers' },
    { id: 'spades', name: 'Spades', cat: 'cards', icon: '♠️', hue: 225, blurb: 'Bid your tricks and team up with North against East & West.', tag: 'partners' },
    { id: 'blackjack', name: 'Blackjack', cat: 'cards', icon: '💰', hue: 130, blurb: 'Beat the dealer to 21. Hit, stand, double down or split.', tag: 'vs dealer' },
    { id: 'crazy8', name: 'Crazy Eights', cat: 'cards', icon: '8️⃣', hue: 30, blurb: 'Match suit or rank, eights are wild. First to empty their hand wins.', tag: '2–4 players' },
    { id: 'gofish', name: 'Go Fish', cat: 'cards', icon: '🐟', hue: 190, blurb: 'Ask for ranks, collect books of four. Gone fishing!', tag: '2–4 players' },
    { id: 'holdem', name: "Texas Hold'em", cat: 'cards', icon: '🤠', hue: 15, blurb: 'No-limit poker tournament against three bots.', tag: 'vs 3 bots' },
    { id: 'gin', name: 'Gin Rummy', cat: 'cards', icon: '🥃', hue: 45, blurb: 'Form melds, knock with 10 or less deadwood — or go gin.', tag: 'vs computer' },
    // ---- Top 10 simple games ----
    { id: '2048', name: '2048', cat: 'simple', icon: '🔢', hue: 38, blurb: 'Slide and merge tiles to reach 2048.', tag: 'puzzle' },
    { id: 'minesweeper', name: 'Minesweeper', cat: 'simple', icon: '💣', hue: 215, blurb: 'Clear the field without stepping on a mine.', tag: 'logic' },
    { id: 'snake', name: 'Snake', cat: 'simple', icon: '🐍', hue: 120, blurb: 'Eat, grow, and don’t bite your own tail.', tag: 'arcade', noWins: true },
    { id: 'sudoku', name: 'Sudoku', cat: 'simple', icon: '🧮', hue: 250, blurb: 'Fill the grid so every row, column and box has 1–9.', tag: 'logic' },
    { id: 'tetris', name: 'Tetris', cat: 'simple', icon: '🧱', hue: 285, blurb: 'Stack falling blocks and clear lines. Hold, ghost, next queue.', tag: 'arcade', noWins: true },
    { id: 'connect4', name: 'Connect Four', cat: 'simple', icon: '🔴', hue: 5, blurb: 'Line up four discs before your opponent does.', tag: '1–2 players' },
    { id: 'tictactoe', name: 'Tic-Tac-Toe', cat: 'simple', icon: '❌', hue: 330, blurb: 'The classic. Can you beat the unbeatable?', tag: '1–2 players' },
    { id: 'memory', name: 'Memory Match', cat: 'simple', icon: '🧠', hue: 170, blurb: 'Flip cards and find all the matching pairs.', tag: 'memory' },
    { id: 'breakout', name: 'Breakout', cat: 'simple', icon: '🧨', hue: 195, blurb: 'Bounce the ball, smash the bricks, keep it alive.', tag: 'arcade', noWins: true },
    { id: 'reversi', name: 'Reversi', cat: 'simple', icon: '⚫', hue: 100, blurb: 'Flank your opponent’s discs to flip them. Othello rules.', tag: 'vs computer' },
  ];

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null) e.append(kid.nodeType ? kid : document.createTextNode(kid));
    return e;
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem('sel.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('sel.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };
  const rand = n => Math.floor(Math.random() * n);
  const pick = a => a[rand(a.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const sleep = ms => new Promise(r => setTimeout(r, window.__fast ? Math.min(ms, 5) : ms));
  const fmtTime = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- theme ----
  function applyTheme(t) { document.documentElement.dataset.theme = t; }
  function initTheme() {
    let t = store.get('theme', null);
    if (!t) t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    applyTheme(t);
    const b = $('#themeBtn');
    if (b) {
      const sync = () => { b.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'; };
      sync();
      b.addEventListener('click', () => {
        const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(n); store.set('theme', n); sync();
      });
    }
  }

  // ---- toast / modal / confetti ----
  let toastT;
  function toast(msg, ms) {
    $$('.toast').forEach(t => t.remove());
    const t = el('div', { class: 'toast', role: 'status', text: msg });
    document.body.append(t);
    clearTimeout(toastT);
    toastT = setTimeout(() => t.remove(), ms || 1800);
  }
  function modal(opts) {
    const back = el('div', { class: 'modal-back' });
    const m = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' });
    if (opts.title) m.append(el('h2', { text: opts.title }));
    const body = el('div', { class: 'body' });
    if (typeof opts.html === 'string') body.innerHTML = opts.html; else if (opts.html) body.append(opts.html);
    m.append(body);
    const acts = el('div', { class: 'acts' });
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    (opts.buttons || [{ text: 'Close' }]).forEach(b => {
      acts.append(el('button', { class: 'btn' + (b.primary ? ' primary' : ''), text: b.text, onclick: () => { close(); if (b.onClick) b.onClick(); } }));
    });
    m.append(acts); back.append(m);
    back.addEventListener('click', e => { if (e.target === back) close(); });
    document.body.append(back);
    const first = $('.btn.primary', acts) || $('.btn', acts);
    if (first) first.focus();
    return close;
  }
  function confetti() {
    let c = $('#confetti');
    if (!c) { c = el('canvas', { id: 'confetti' }); document.body.append(c); }
    c.width = innerWidth; c.height = innerHeight;
    const g = c.getContext('2d');
    const cols = ['#e6317d', '#6b3fe0', '#ffd54a', '#2ecc71', '#29b6f6', '#ff7043'];
    const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: pick(cols) }));
    let f = 0;
    (function tick() {
      g.clearRect(0, 0, c.width, c.height);
      ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); g.restore(); });
      if (++f < 220) requestAnimationFrame(tick); else c.remove();
    })();
  }

  // ---- stats ----
  function loadStats(id) { return store.get('stats.' + id, { played: 0, won: 0, streak: 0, bestStreak: 0, best: null, bestLabel: '', lower: false }); }

  // ---- play page ----
  function bootPlay() {
    const id = new URLSearchParams(location.search).get('g');
    const game = GAMES.find(g => g.id === id);
    const root = $('#game');
    if (!game) { root.innerHTML = '<p class="notice">Game not found. <a href="index.html">Back to all games</a></p>'; return; }
    document.title = game.name + ' — Sleikurinn er leikurinn';
    $('#gameTitle').textContent = game.icon + ' ' + game.name;

    let newFn = null, undoFn = null, rulesHtml = '<p>No rules written yet.</p>';
    const st = $('#st'), rt = $('#rt'), undoBtn = $('#undoBtn');
    const clock = { t0: 0, acc: 0, running: false, iv: null, el: null };
    const optVals = store.get('opt.' + id, {});

    const ui = {
      root, game, live: false,
      onNew(fn) { newFn = fn; },
      restart() { newFn && newFn(); },
      setUndo(fn) { undoFn = fn; undoBtn.hidden = !fn; },
      undoEnabled(on) { undoBtn.disabled = !on; },
      status(html) { st.innerHTML = html; },
            rules(html) { rulesHtml = html; },
      css(text) { document.head.append(el('style', { text })); },
      markLive() { ui.live = true; },
      option(key, label, choices, def) {
        if (optVals[key] == null) optVals[key] = def;
        const sel = el('select', { 'aria-label': label });
        choices.forEach(([v, t]) => sel.append(el('option', { value: v, text: t })));
        sel.value = String(optVals[key]);
        if (sel.value !== String(optVals[key])) sel.value = String(def);
        sel.addEventListener('change', () => {
          optVals[key] = sel.value; store.set('opt.' + id, optVals);
          if (ui.live) ui.record(false);
          newFn && newFn();
        });
        $('#opts').append(el('label', null, label + ' ', sel));
        return sel;
      },
      opt(key) { return optVals[key]; },
      setOpt(key, v) { optVals[key] = v; store.set('opt.' + id, optVals); },
      // clock helpers: show time in the info bar
      clockEl() { if (!clock.el) { clock.el = el('span', { class: 'clk', html: '⏱ <b>0:00</b>' }); rt.prepend(clock.el); } return clock.el; },
      resetClock() { ui.stopClock(); clock.acc = 0; ui.clockEl().lastChild.textContent = '0:00'; },
      startClock() {
        if (clock.running) return; clock.running = true; clock.t0 = Date.now();
        clock.iv = setInterval(() => { ui.clockEl().lastChild.textContent = fmtTime(ui.elapsed()); }, 500);
      },
      stopClock() { if (clock.running) { clock.acc += (Date.now() - clock.t0) / 1000; clock.running = false; clearInterval(clock.iv); } if (clock.el) clock.el.lastChild.textContent = fmtTime(clock.acc); },
      elapsed() { return clock.acc + (clock.running ? (Date.now() - clock.t0) / 1000 : 0); },
      showScore(parts) { // parts: [[label,value],...]
        const keep = clock.el;
        rt.innerHTML = '';
        if (keep) rt.append(keep);
        parts.forEach(([l, v]) => rt.append(el('span', { html: l + ' <b>' + v + '</b>' })));
      },
      record(won, o) {
        o = o || {};
        const s = loadStats(id);
        s.played++;
        if (won) { s.won++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); } else s.streak = 0;
        if (o.metric != null && (o.onlyWin ? won : true)) {
          const better = s.best == null || (o.lower ? o.metric < s.best : o.metric > s.best);
          if (better) { s.best = o.metric; s.bestLabel = o.label || 'Best'; s.lower = !!o.lower; s.fmt = o.fmt || ''; }
        }
        store.set('stats.' + id, s);
        ui.live = false;
        return s;
      },
      toast, modal, confetti,
      win(title, html, o) {
        ui.stopClock && ui.stopClock();
        if (!(o && o.quiet)) confetti();
        modal({ title: title || 'You win! 🎉', html: html || '', buttons: [{ text: 'Close' }, { text: 'Play again', primary: true, onClick: () => ui.restart() }] });
      },
      lose(title, html) {
        modal({ title: title || 'Game over', html: html || '', buttons: [{ text: 'Close' }, { text: 'Play again', primary: true, onClick: () => ui.restart() }] });
      },
    };

    $('#newBtn').addEventListener('click', () => { if (ui.live) ui.record(false); newFn && newFn(); });
    undoBtn.addEventListener('click', () => undoFn && undoFn());
    undoBtn.hidden = true;
    $('#rulesBtn').addEventListener('click', () => modal({ title: game.name + ' — how to play', html: rulesHtml }));
    $('#statsBtn').addEventListener('click', () => {
      const s = loadStats(id);
      const rate = s.played ? Math.round(100 * s.won / s.played) + '%' : '–';
      const cells = game.noWins
        ? [['Games', s.played], [s.bestLabel || 'Best', s.best == null ? '–' : s.best], ['', '']]
        : [['Played', s.played], ['Won', s.won], ['Win rate', rate], ['Streak', s.streak], ['Best streak', s.bestStreak], [s.bestLabel || 'Best', s.best == null ? '–' : (s.fmt === 'time' ? fmtTime(s.best) : s.best)]];
      const html = '<div class="stat-grid">' + cells.filter(c => c[0]).map(c => `<div><b>${c[1]}</b><span>${c[0]}</span></div>`).join('') + '</div>';
      modal({ title: game.name + ' — statistics', html, buttons: [{ text: 'Reset', onClick: () => { try { localStorage.removeItem('sel.stats.' + id); } catch (e) { /* ignore */ } toast('Statistics reset'); } }, { text: 'Close', primary: true }] });
    });

    function load(src) {
      return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Failed to load ' + src)); document.body.append(s); });
    }
    window.Game = {};
    (async () => {
      try {
        if (game.cat === 'cards') await load('js/cards.js');
        await load('js/games/' + id + '.js');
        window.Game.start(ui);
      } catch (e) { console.error(e); root.innerHTML = '<p class="notice">Sorry — this game failed to load: ' + e.message + '</p>'; }
    })();
  }

  window.SEL = { GAMES, $, $$, el, store, rand, pick, shuffle, sleep, fmtTime, clamp, toast, modal, confetti };
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    if (document.body.dataset.page === 'play') bootPlay();
  });
})();
