/* Hwatu (花札) deck for Go-Stop */
(function () {
  'use strict';
  // types: G gwang(광), Y yeol(열끗/animal), T tti(띠/ribbon), P pi(피/junk), D double pi (쌍피)
  const TYPES = [
    ['G', 'T:h', 'P', 'P'],      // 1 pine: bright, red poetry ribbon
    ['Y', 'T:h', 'P', 'P'],      // 2 plum: bird, red ribbon
    ['G', 'T:h', 'P', 'P'],      // 3 cherry: bright, red ribbon
    ['Y', 'T:c', 'P', 'P'],      // 4 wisteria: cuckoo, grass ribbon
    ['Y', 'T:c', 'P', 'P'],      // 5 iris: bridge, grass ribbon
    ['Y', 'T:b', 'P', 'P'],      // 6 peony: butterflies, blue ribbon
    ['Y', 'T:c', 'P', 'P'],      // 7 bush clover: boar, grass ribbon
    ['G', 'Y', 'P', 'P'],        // 8 pampas: moon, geese
    ['Y', 'T:b', 'P', 'P'],      // 9 chrysanthemum: sake cup, blue ribbon
    ['Y', 'T:b', 'P', 'P'],      // 10 maple: deer, blue ribbon
    ['G', 'D', 'P', 'P'],        // 11 paulownia: phoenix, double pi
    ['G', 'Y', 'T', 'D'],        // 12 rain: rain man (bi-gwang), swallow, ribbon, double pi
  ];
  const FLOWER = ['🌲', '🌸', '🌷', '🌿', '🪻', '🌺', '🍀', '🌕', '🌼', '🍁', '🌳', '☔'];
  const MNAME = ['Pine', 'Plum', 'Cherry', 'Wisteria', 'Iris', 'Peony', 'Clover', 'Moon', 'Chrysanth.', 'Maple', 'Paulownia', 'Rain'];
  const DECK = [];
  TYPES.forEach((row, m) => row.forEach((t, k) => { const kind = t[0]; const sub = t.length > 1 ? t.split(':')[1] : ''; DECK.push({ id: m * 4 + k, m: m + 1, kind, sub, bird: (m === 1 || m === 3 || m === 7) && kind === 'Y' && !(m === 7 && false) }); }));
  // godori birds: Feb, Apr, Aug yeol
  DECK.forEach(c => { c.bird = c.kind === 'Y' && (c.m === 2 || c.m === 4 || c.m === 8); c.bi = c.m === 12 && c.kind === 'G'; c.pi = c.kind === 'D' ? 2 : c.kind === 'P' ? 1 : 0; });
  const LBL = { G: '光', Y: '열끗', T: '띠', P: '피', D: '쌍피' };
  function cardEl(c, o) {
    o = o || {}; const e = document.createElement('div'); e.className = 'hw k' + c.kind + (c.sub ? ' t' + c.sub : '') + (o.small ? ' sm' : '');
    e.dataset.id = c.id; e.setAttribute('aria-label', c.m + ' ' + MNAME[c.m - 1] + ' ' + LBL[c.kind]);
    e.innerHTML = '<span class="mn">' + c.m + '</span><span class="fl">' + FLOWER[c.m - 1] + '</span><span class="ty">' + (c.kind === 'T' && c.sub === 'h' ? '홍단' : c.kind === 'T' && c.sub === 'b' ? '청단' : c.kind === 'T' && c.sub === 'c' ? '초단' : LBL[c.kind]) + '</span>';
    return e;
  }
  const CSS = `.hw{--hw:var(--cw,54px);width:var(--hw);height:calc(var(--hw)*1.5);border-radius:6px;background:#fff8e7;border:2px solid #7a5b2b;color:#222;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:2px 0 3px;position:relative;box-shadow:0 1px 3px rgba(0,0,0,.5);flex:none;font-family:system-ui,"Noto Sans CJK KR","Malgun Gothic",sans-serif;cursor:default;user-select:none;-webkit-user-select:none}
  .hw .mn{font-weight:800;font-size:calc(var(--hw)*.3);line-height:1}
  .hw .fl{font-size:calc(var(--hw)*.52);line-height:1}
  .hw .ty{font-size:calc(var(--hw)*.22);font-weight:700;line-height:1;padding:1px 4px;border-radius:4px;background:#e0d5b5}
  .hw.kG{background:#fff2b0;border-color:#c79100}.hw.kG .ty{background:#ffc400}
  .hw.kY{background:#ffe0d6;border-color:#b5502d}.hw.kY .ty{background:#ff8a65}
  .hw.kT{border-color:#555}.hw.kT.th{background:#ffd6d6;border-color:#c62828}.hw.kT.th .ty{background:#e53935;color:#fff}
  .hw.kT.tb{background:#d6e6ff;border-color:#1565c0}.hw.kT.tb .ty{background:#1e88e5;color:#fff}
  .hw.kT.tc{background:#dff5d6;border-color:#2e7d32}.hw.kT.tc .ty{background:#43a047;color:#fff}
  .hw.kT:not(.th):not(.tb):not(.tc){background:#ffd6d6;border-color:#c62828}
  .hw.kD .ty{background:#bdbdbd}.hw.kD{border-style:double;border-width:4px}
  .hw.back{background:repeating-linear-gradient(45deg,#c62828 0 6px,#a01c1c 6px 12px);border-color:#fff}.hw.back *{display:none}
  .hw.sm{padding:1px 0 2px}.hw.sm .ty{display:none}
  .hw.pick{outline:3px solid #ffd54a;cursor:pointer}.hw.dim{filter:brightness(.7)}.hw.sel{transform:translateY(-12px);outline:3px solid #ffd54a}
  .hw.match{outline:3px solid #00e676;cursor:pointer;animation:hwp .8s infinite alternate}@keyframes hwp{to{box-shadow:0 0 14px 4px #00e676}}`;
  window.HW = { DECK, FLOWER, MNAME, cardEl, CSS, LBL, back(o) { const e = document.createElement('div'); e.className = 'hw back' + (o && o.small ? ' sm' : ''); return e; } };
})();
