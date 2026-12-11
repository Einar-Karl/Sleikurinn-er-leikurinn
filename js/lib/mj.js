/* Mahjong tile faces shared by Mahjong Solitaire and Shisen-Sho */
(function () {
  'use strict';
  const NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  // 36 faces: 27 suit tiles, 4 winds, 3 dragons, flowers (key F), seasons (key S)
  const FACES = [];
  for (let i = 1; i <= 9; i++) FACES.push({ k: 'c' + i, top: NUM[i], bot: '萬', col: '#c62828' });
  for (let i = 1; i <= 9; i++) FACES.push({ k: 'd' + i, top: String(i), bot: '●', col: '#1565c0' });
  for (let i = 1; i <= 9; i++) FACES.push({ k: 'b' + i, top: String(i), bot: '竹', col: '#2e7d32' });
  [['東', '#222'], ['南', '#222'], ['西', '#222'], ['北', '#222']].forEach((w, i) => FACES.push({ k: 'w' + i, top: w[0], bot: '', col: w[1], big: 1 }));
  FACES.push({ k: 'r0', top: '中', bot: '', col: '#c62828', big: 1 }, { k: 'r1', top: '發', bot: '', col: '#2e7d32', big: 1 }, { k: 'r2', top: '白', bot: '', col: '#1565c0', big: 1, box: 1 });
  const FLOWERS = ['梅', '蘭', '菊', '竹'], SEASONS = ['春', '夏', '秋', '冬'];
  // faceFor(key, variant) -> descriptor for rendering; flowers/seasons share one key per group
  function face(key, v) {
    if (key === 'F') return { k: 'F', top: FLOWERS[v % 4], bot: '花', col: '#ad1457', big: 0 };
    if (key === 'S') return { k: 'S', top: SEASONS[v % 4], bot: '季', col: '#ef6c00', big: 0 };
    return FACES.find(f => f.k === key);
  }
  function tileHTML(key, v) {
    const f = face(key, v);
    return '<i style="color:' + f.col + '" class="' + (f.big ? 'big' : '') + (f.box ? ' box' : '') + '">' + f.top + '</i>' + (f.bot ? '<b style="color:' + f.col + '">' + f.bot + '</b>' : '');
  }
  const CSS = `.mjt{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:6px;background:linear-gradient(160deg,#fffdf5,#efe6c8);border:1px solid #b9a979;box-shadow:2px 3px 0 #8d7a49,3px 5px 6px rgba(0,0,0,.35);cursor:pointer;user-select:none;-webkit-user-select:none;font-family:"Noto Sans CJK JP","Noto Sans JP","Hiragino Sans","Yu Gothic",system-ui,sans-serif;line-height:1;transition:transform .12s,opacity .2s,filter .2s}
  .mjt i{font-style:normal;font-weight:800;font-size:calc(var(--tw)*.46)}
  .mjt i.big{font-size:calc(var(--tw)*.7)}
  .mjt i.box{border:2px solid currentColor;padding:0 .12em;font-size:calc(var(--tw)*.5)}
  .mjt b{font-size:calc(var(--tw)*.3);margin-top:2px}
  .mjt.blocked{filter:brightness(.78) saturate(.7);cursor:default}
  .mjt.sel{outline:3px solid #ffb300;transform:translateY(-3px);z-index:999!important}
  .mjt.hint{outline:3px solid #00c853;animation:mjh .5s 4 alternate}
  @keyframes mjh{to{transform:translateY(-4px)}}
  .mjt.gone{opacity:0;pointer-events:none;transform:scale(.6)}`;
  window.MJ = { FACES, face, tileHTML, CSS };
})();
