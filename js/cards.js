/* Shared playing-card engine: decks, card elements, drag-and-drop table, seat layout */
(function () {
  'use strict';
  const { el, shuffle } = window.SEL;
  const SUITS = ['♠', '♥', '♦', '♣']; // 0 spades,1 hearts,2 diamonds,3 clubs
  const RL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const isRed = s => s === 1 || s === 2;

  function makeDeck(decks, suits) {
    decks = decks || 1; suits = suits || [0, 1, 2, 3];
    const out = []; let id = 0;
    for (let d = 0; d < decks; d++) for (const s of suits) for (let r = 1; r <= 13; r++) out.push({ id: id++, r, s });
    return out;
  }
  function cardName(c) { return RL[c.r] + SUITS[c.s]; }

  // ---- card element ----
  function cardEl(c, up, flow) {
    const e = el('div', { class: 'card' + (flow ? ' flow' : '') + (isRed(c.s) ? ' red' : '') });
    e.dataset.id = c.id;
    e.innerHTML = '<span class="tl"><span>' + RL[c.r] + '</span><i>' + SUITS[c.s] + '</i></span><span class="mid">' + SUITS[c.s] + '</span>';
    e.setAttribute('role', 'img'); e.setAttribute('aria-label', RL[c.r] + ' of ' + ['spades', 'hearts', 'diamonds', 'clubs'][c.s]);
    if (!up) e.classList.add('down');
    return e;
  }
  function backEl(flow) { const e = el('div', { class: 'card down' + (flow ? ' flow' : '') }); return e; }

  // ---- Table: absolutely positioned cards with drag & drop ----
  class Table {
    constructor(root, o) {
      this.root = root; this.cols = o.cols; this.gap = o.gap == null ? 8 : o.gap;
      this.maxCw = o.maxCw || 92; this.ratio = 1.4;
      this.onResize = o.onResize || (() => {});
      this.els = new Map(); this.slotEls = []; this.slotRects = [];
      this.wrap = el('div', { class: 'felt' });
      this.tbl = el('div', { class: 'cardtable' });
      this.wrap.append(this.tbl); root.append(this.wrap);
      this.h = 0; this.handlers = null; this.disabled = false;
      this.measure();
      this._ro = new ResizeObserver(() => { const old = this.cw; this.measure(); if (old !== this.cw) this.onResize(); });
      this._ro.observe(this.wrap);
      this._bind();
    }
    measure() {
      const w = this.tbl.clientWidth || (this.root.clientWidth - 20) || 360;
      this.W = w;
      this.cw = Math.max(30, Math.min(this.maxCw, Math.floor((w - (this.cols + 1) * this.gap) / this.cols)));
      this.ch = Math.round(this.cw * this.ratio);
      this.tbl.style.setProperty('--cw', this.cw + 'px');
      this.small = this.cw < 52;
      this.els.forEach(e => e.classList.toggle('small', this.small));
    }
    colX(i) { // x of column i, centred
      const total = this.cols * this.cw + (this.cols - 1) * this.gap;
      return Math.round((this.W - total) / 2 + i * (this.cw + this.gap));
    }
    setHeight(h) { this.h = h; this.tbl.style.height = h + 'px'; }
    setSlots(list) {
      this.slotEls.forEach(e => e.remove()); this.slotEls = [];
      this.slotRects = list;
      list.forEach(s => {
        if (s.outline === false) return;
        const e = el('div', { class: 'slot' + (s.cls ? ' ' + s.cls : ''), text: s.label || '' });
        e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; e.dataset.slot = s.id;
        this.tbl.prepend(e); this.slotEls.push(e);
      });
    }
    // items: [{c, x, y, z, up, cls}]
    sync(items) {
      const seen = new Set();
      for (const it of items) {
        let e = this.els.get(it.c.id);
        if (!e) {
          e = cardEl(it.c, it.up);
          e.style.transition = 'none';
          e.style.left = it.x + 'px'; e.style.top = it.y + 'px';
          this.tbl.append(e); this.els.set(it.c.id, e);
          void e.offsetWidth; e.style.transition = '';
        }
        e.style.left = it.x + 'px'; e.style.top = it.y + 'px'; e.style.zIndex = it.z == null ? 1 : it.z;
        e.classList.toggle('down', !it.up);
        e.classList.toggle('small', this.small);
        e.classList.toggle('hl', !!it.hl);
        e.classList.toggle('sel', !!it.sel);
        e.classList.toggle('dim', !!it.dim);
        seen.add(it.c.id);
      }
      for (const [id, e] of this.els) if (!seen.has(id)) {
        this.els.delete(id);
        if (window.SEL && SEL.motionOn()) { e.style.pointerEvents = 'none'; e.style.transition = 'opacity .2s ease, transform .2s ease'; e.style.opacity = '0'; e.style.transform = 'scale(.7)'; setTimeout(() => e.remove(), 220); } else e.remove();
      }
    }
    clear() { this.els.forEach(e => e.remove()); this.els.clear(); }
    hintCards(ids) { ids.forEach(id => { const e = this.els.get(id); if (e) { e.classList.remove('hint'); void e.offsetWidth; e.classList.add('hint'); } }); }

    // handlers: {getGroup(id)->ids|null, onDrop(ids, slotId|null), onTap(id), onSlotTap(slotId), render()}
    enable(h) { this.handlers = h; }
    _bind() {
      const tbl = this.tbl;
      let drag = null;
      tbl.addEventListener('pointerdown', ev => {
        if (this.disabled || !this.handlers || ev.button > 0) return;
        const cardEl_ = ev.target.closest('.card');
        const slotEl = ev.target.closest('.slot');
        if (!cardEl_) {
          if (!this.handlers.onSlotTap) return;
          if (slotEl) this.handlers.onSlotTap(slotEl.dataset.slot);
          else {
            const r = tbl.getBoundingClientRect(); const x = ev.clientX - r.left, y = ev.clientY - r.top;
            const s = this.slotRects.find(s => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
            if (s) this.handlers.onSlotTap(s.id);
          }
          return;
        }
        const id = +cardEl_.dataset.id;
        const group = this.handlers.getGroup ? this.handlers.getGroup(id) : null;
        drag = { id, group, sx: ev.clientX, sy: ev.clientY, moved: false, pid: ev.pointerId, orig: null };
        if (group) {
          drag.orig = group.map(g => { const e = this.els.get(g); return { e, l: parseFloat(e.style.left), t: parseFloat(e.style.top), z: e.style.zIndex }; });
        }
        try { tbl.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        ev.preventDefault();
      });
      tbl.addEventListener('pointermove', ev => {
        if (!drag || ev.pointerId !== drag.pid) return;
        const dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) > 6 && drag.group) {
          drag.moved = true;
          drag.orig.forEach((o, i) => { o.e.classList.add('dragging'); o.e.style.zIndex = 1000 + i; });
        }
        if (drag.moved) drag.orig.forEach(o => { o.e.style.transform = `translate(${dx}px,${dy}px)`; });
      });
      const end = ev => {
        if (!drag || ev.pointerId !== drag.pid) return;
        const d = drag; drag = null;
        try { tbl.releasePointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        if (d.moved) {
          const dx = ev.clientX - d.sx, dy = ev.clientY - d.sy;
          const first = d.orig[0];
          const rect = { x: first.l + dx, y: first.t + dy, w: this.cw, h: this.ch };
          const slot = this._bestSlot(rect);
          d.orig.forEach(o => { o.e.classList.remove('dragging'); o.e.style.transition = 'none'; o.e.style.transform = ''; o.e.style.left = (o.l + dx) + 'px'; o.e.style.top = (o.t + dy) + 'px'; });
          void tbl.offsetWidth;
          d.orig.forEach(o => { o.e.style.transition = ''; });
          this.handlers.onDrop(d.group, slot ? slot.id : null);
          if (this.handlers.render) this.handlers.render();
        } else if (ev.type === 'pointerup') {
          this.handlers.onTap && this.handlers.onTap(d.id);
        }
      };
      tbl.addEventListener('pointerup', end);
      tbl.addEventListener('pointercancel', ev => { if (drag) { const d = drag; drag = null; if (d.moved && this.handlers.render) { d.orig.forEach(o => { o.e.classList.remove('dragging'); o.e.style.transform = ''; }); this.handlers.render(); } } });
    }
    _bestSlot(r) {
      let best = null, ba = 0;
      for (const s of this.slotRects) {
        if (s.drop === false) continue;
        const ox = Math.min(r.x + r.w, s.x + s.w) - Math.max(r.x, s.x);
        const oy = Math.min(r.y + r.h, s.y + s.h) - Math.max(r.y, s.y);
        if (ox > 0 && oy > 0) { const a = ox * oy; if (a > ba) { ba = a; best = s; } }
      }
      return ba > this.cw * this.ch * 0.12 ? best : null;
    }
    destroy() { this._ro.disconnect(); this.wrap.remove(); }
  }

  // ---- hand renderer (flow layout, overlapped) ----
  function renderHand(container, cards, o) {
    o = o || {};
    container.innerHTML = '';
    const W = o.width || container.clientWidth || 320;
    const cw = o.cw || Math.max(34, Math.min(76, Math.floor(W / 5.2)));
    const n = cards.length;
    const natural = cw * 0.62;
    const gapPx = o.gapBefore ? o.gapBefore.size * 14 : 0;
    const step = n > 1 ? Math.min(natural, (W - cw - 4 - gapPx) / (n - 1)) : 0;
    cards.forEach((c, i) => {
      const e = o.faceDown ? backEl(true) : cardEl(c, true, true);
      e.style.setProperty('--cw', cw + 'px');
      if (cw < 52 && !o.faceDown) e.classList.add('small');
      if (i > 0) e.style.marginLeft = (step - cw + (o.gapBefore && o.gapBefore.has(i) ? 14 : 0)) + 'px';
      if (o.vertical) { e.style.marginLeft = '0'; if (i > 0) e.style.marginTop = (-(cw * 1.4) + (o.vstep || 12)) + 'px'; }
      if (o.legal && !o.faceDown) { const ok = o.legal(c); e.classList.toggle('dim', !ok); if (ok && o.hlLegal) e.classList.add('hl'); }
      if (o.selected && o.selected.has(c.id)) e.classList.add('sel');
      if (o.onClick) e.addEventListener('click', () => o.onClick(c, e));
      container.append(e);
    });
    return cw;
  }

  // ---- 4-seat layout (s = you) ----
  function seats(root, names) {
    const felt = el('div', { class: 'felt' });
    const grid = el('div', { class: 'seats' });
    const mk = (cls, nm) => {
      const s = el('div', { class: 'seat ' + cls });
      s.append(el('div', { class: 'name', text: nm }), el('div', { class: 'hand' }), el('div', { class: 'sub' }));
      return s;
    };
    const S = { n: mk('n', names.n || 'North'), w: mk('w', names.w || 'West'), e: mk('e', names.e || 'East'), s: mk('s', names.s || 'You') };
    const c = el('div', { class: 'center' });
    const box = el('div', { class: 'trickbox' });
    const pl = {};
    ['n', 'w', 'e', 's'].forEach(k => { pl[k] = el('div', { class: 'pl ' + k }); box.append(pl[k]); });
    c.append(box);
    grid.append(S.n, S.w, c, S.e, S.s);
    const msg = el('div', { class: 'msgbar' });
    const actions = el('div', { class: 'actions' });
    felt.append(grid, msg, actions);
    root.append(felt);
    const seatObj = {};
    ['n', 'w', 'e', 's'].forEach(k => {
      seatObj[k] = { root: S[k], name: S[k].querySelector('.name'), hand: S[k].querySelector('.hand'), sub: S[k].querySelector('.sub'), play: pl[k] };
    });
    return { felt, grid, seats: seatObj, msg, actions, center: c, box };
  }
  function setPlayed(playEl, card, win) {
    playEl.innerHTML = '';
    if (!card) return;
    const e = cardEl(card, true, true);
    e.style.setProperty('--cw', '58px'); e.classList.add('small');
    if (win) e.classList.add('win');
    playEl.append(e);
  }
  function miniBacks(handEl, n, vertical, max) {
    handEl.innerHTML = '';
    const show = Math.min(n, max || 13);
    const cw = 26;
    for (let i = 0; i < show; i++) {
      const b = backEl(true); b.style.setProperty('--cw', cw + 'px');
      if (i > 0) { if (vertical) b.style.marginTop = (-(cw * 1.4) + 7) + 'px'; else b.style.marginLeft = (-cw + 9) + 'px'; }
      handEl.append(b);
    }
  }

  window.Cards = { SUITS, RL, isRed, makeDeck, cardName, cardEl, backEl, Table, renderHand, seats, setPlayed, miniBacks, shuffle };
})();
