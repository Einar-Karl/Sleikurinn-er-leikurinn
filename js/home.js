/* Home page: two layouts the visitor can switch between, remembered in localStorage ('sel.homeLayout').
   grid = search box + filter chips + compact icon grid of every game (default)
   rows = app-store shelves that scroll sideways + category tabs (bottom tab bar on phones)
   Also: ?layout=grid|rows, and the old anchors #cards #strategy #puzzle #arcade #asia still work. */
(function () {
  const S = window.SEL, $ = S.$, el = S.el;
  // new labels for this page; game names, category names and daily texts come from core.js
  const T = {
    en: { search: 'Find a game — e.g. solitaire, chess, sudoku', all: 'All games', solo: '🙋 Alone', cpu: '🤖 vs computer', friend: '👥 With a friend', quick: '⏱ Under 5 min', mine: '★ Your games', popular: 'Most popular', allPop: 'All games — most popular first', results: 'Results', none: 'No game matches. Try fewer filters.', clear: '✕ Clear', seeAll: 'See all ›', home: 'Home', quickRow: '⏱ Quick games — under 5 minutes', cont: 'Continue playing', online: '👥 Play a friend online', layout: 'Layout', grid: '▦ Grid', rows: '▤ Browse', fav: 'Favourite' },
    zh: { search: '查找游戏——如 纸牌、国际象棋、数独', all: '全部游戏', solo: '🙋 单人', cpu: '🤖 对战电脑', friend: '👥 和朋友', quick: '⏱ 5分钟内', mine: '★ 我的游戏', popular: '最受欢迎', allPop: '全部游戏（按人气排序）', results: '结果', none: '没有匹配的游戏，请减少筛选条件。', clear: '✕ 清除', seeAll: '查看全部 ›', home: '首页', quickRow: '⏱ 快速游戏——5分钟内', cont: '继续玩', online: '👥 和朋友在线对战', layout: '布局', grid: '▦ 网格', rows: '▤ 浏览', fav: '收藏' },
    hi: { search: 'खेल खोजें — जैसे सॉलिटेयर, शतरंज, सुडोकु', all: 'सभी खेल', solo: '🙋 अकेले', cpu: '🤖 कंप्यूटर से', friend: '👥 दोस्त के साथ', quick: '⏱ 5 मिनट से कम', mine: '★ आपके खेल', popular: 'सबसे लोकप्रिय', allPop: 'सभी खेल — सबसे लोकप्रिय पहले', results: 'परिणाम', none: 'कोई खेल नहीं मिला। कम फ़िल्टर आज़माएँ।', clear: '✕ हटाएँ', seeAll: 'सभी देखें ›', home: 'होम', quickRow: '⏱ झटपट खेल — 5 मिनट से कम', cont: 'फिर से खेलें', online: '👥 दोस्त के साथ ऑनलाइन खेलें', layout: 'लेआउट', grid: '▦ ग्रिड', rows: '▤ ब्राउज़', fav: 'पसंदीदा' },
    es: { search: 'Busca un juego: solitario, ajedrez, sudoku…', all: 'Todos', solo: '🙋 Solo', cpu: '🤖 Contra la máquina', friend: '👥 Con un amigo', quick: '⏱ Menos de 5 min', mine: '★ Tus juegos', popular: 'Más populares', allPop: 'Todos los juegos, primero los más populares', results: 'Resultados', none: 'Ningún juego coincide. Prueba con menos filtros.', clear: '✕ Quitar filtros', seeAll: 'Ver todo ›', home: 'Inicio', quickRow: '⏱ Juegos rápidos: menos de 5 minutos', cont: 'Seguir jugando', online: '👥 Juega en línea con un amigo', layout: 'Vista', grid: '▦ Cuadrícula', rows: '▤ Explorar', fav: 'Favorito' },
    ar: { search: 'ابحث عن لعبة — مثل سوليتير، شطرنج، سودوكو', all: 'كل الألعاب', solo: '🙋 وحدي', cpu: '🤖 ضد الكمبيوتر', friend: '👥 مع صديق', quick: '⏱ أقل من 5 دقائق', mine: '★ ألعابك', popular: 'الأكثر شعبية', allPop: 'كل الألعاب — الأكثر شعبية أولاً', results: 'النتائج', none: 'لا توجد لعبة مطابقة. جرّب عوامل تصفية أقل.', clear: '✕ مسح', seeAll: 'عرض الكل', home: 'الرئيسية', quickRow: '⏱ ألعاب سريعة — أقل من 5 دقائق', cont: 'تابع اللعب', online: '👥 العب مع صديق عبر الإنترنت', layout: 'طريقة العرض', grid: '▦ شبكة', rows: '▤ تصفّح', fav: 'المفضلة' },
    fr: { search: 'Chercher un jeu — ex. solitaire, échecs, sudoku', all: 'Tous les jeux', solo: '🙋 Seul', cpu: '🤖 Contre l’ordinateur', friend: '👥 Avec un ami', quick: '⏱ Moins de 5 min', mine: '★ Vos jeux', popular: 'Les plus populaires', allPop: 'Tous les jeux — les plus populaires d’abord', results: 'Résultats', none: 'Aucun jeu ne correspond. Essayez moins de filtres.', clear: '✕ Effacer', seeAll: 'Tout voir ›', home: 'Accueil', quickRow: '⏱ Jeux rapides — moins de 5 minutes', cont: 'Continuer à jouer', online: '👥 Jouer en ligne avec un ami', layout: 'Affichage', grid: '▦ Grille', rows: '▤ Parcourir', fav: 'Favori' },
    de: { search: 'Spiel suchen – z. B. Solitär, Schach, Sudoku', all: 'Alle Spiele', solo: '🙋 Allein', cpu: '🤖 Gegen den Computer', friend: '👥 Mit Freunden', quick: '⏱ Unter 5 Min.', mine: '★ Ihre Spiele', popular: 'Am beliebtesten', allPop: 'Alle Spiele – die beliebtesten zuerst', results: 'Ergebnisse', none: 'Kein Spiel gefunden. Versuchen Sie weniger Filter.', clear: '✕ Zurücksetzen', seeAll: 'Alle ansehen ›', home: 'Start', quickRow: '⏱ Schnelle Spiele – unter 5 Minuten', cont: 'Weiterspielen', online: '👥 Online mit Freunden spielen', layout: 'Ansicht', grid: '▦ Raster', rows: '▤ Stöbern', fav: 'Favorit' },
    ja: { search: 'ゲームを探す（例：ソリティア、チェス、数独）', all: 'すべて', solo: '🙋 ひとりで', cpu: '🤖 コンピューター対戦', friend: '👥 友だちと', quick: '⏱ 5分以内', mine: '★ マイゲーム', popular: '人気のゲーム', allPop: 'すべてのゲーム（人気順）', results: '検索結果', none: '該当するゲームがありません。条件を減らしてみてください。', clear: '✕ 解除', seeAll: 'すべて見る ›', home: 'ホーム', quickRow: '⏱ 5分で遊べるゲーム', cont: '続きから遊ぶ', online: '👥 友だちとオンライン対戦', layout: '表示', grid: '▦ アイコン', rows: '▤ さがす', fav: 'お気に入り' },
    ko: { search: '게임 찾기 (예: 솔리테어, 체스, 스도쿠)', all: '전체', solo: '🙋 혼자', cpu: '🤖 컴퓨터 대전', friend: '👥 친구와', quick: '⏱ 5분 이내', mine: '★ 내 게임', popular: '인기 게임', allPop: '전체 게임 (인기순)', results: '검색 결과', none: '맞는 게임이 없어요. 조건을 줄여 보세요.', clear: '✕ 초기화', seeAll: '모두 보기 ›', home: '홈', quickRow: '⏱ 5분 안에 끝나는 게임', cont: '이어서 하기', online: '👥 친구와 온라인 대전', layout: '보기', grid: '▦ 아이콘', rows: '▤ 둘러보기', fav: '즐겨찾기' }
  };
  const t = k => (T[S.getLang()] || T.en)[k] || T.en[k];

  // ---- game data: kind (Korea & Japan games folded into the kind they really are), who you play with, length, popularity ----
  const KIND = { mahjong: 'puzzle', shisen: 'puzzle', nonogram: 'puzzle', gostop: 'cards', sevens: 'cards', oldmaid: 'cards', daifugo: 'cards', omok: 'strategy', baduk: 'strategy', yut: 'strategy' };
  const KINDS = [['cards', 'navCards'], ['strategy', 'navStrategy'], ['puzzle', 'navPuzzle'], ['arcade', 'navArcade']];
  const SOLO = ['mahjong', 'shisen', 'nonogram', 'klondike', 'spider', 'freecell', 'pyramid', 'tripeaks', 'blackjack', '2048', 'minesweeper', 'snake', 'sudoku', 'tetris', 'memory', 'breakout', 'pegsolitaire', 'sliding', 'hanoi', 'lightsout', 'simon', 'bubbles', 'match3', 'stack'];
  // usually finished in about five minutes (judgement, not measured)
  const QUICK = ['snake', 'tetris', 'breakout', 'stack', 'bubbles', '2048', 'minesweeper', 'tictactoe', 'connect4', 'memory', 'lightsout', 'simon', 'blackjack', 'pyramid', 'tripeaks', 'sliding', 'hanoi', 'match3', 'crazy8', 'gofish', 'oldmaid', 'dots', 'klondike', 'shisen'];
  // rough worldwide popularity order (an assumption until the site has its own play counts)
  const POPULAR = ['klondike', 'mahjong', 'sudoku', 'chess', '2048', 'spider', 'hearts', 'tetris', 'minesweeper', 'freecell', 'match3', 'bubbles', 'connect4', 'blackjack', 'spades', 'snake', 'holdem', 'checkers', 'reversi', 'baduk', 'gostop', 'memory', 'tripeaks', 'pyramid', 'gin', 'crazy8', 'omok', 'nonogram', 'tictactoe', 'battleship'];
  const ALIAS = { klondike: 'patience klondike', mahjong: 'majong mah jong', baduk: 'igo weiqi go', omok: 'gomoku five in a row', reversi: 'othello', checkers: 'draughts', morris: 'mill muhle', holdem: 'poker', gin: 'rummy', match3: 'candy jewels bejeweled', bubbles: 'bubble pop', nonogram: 'picross griddlers', '2048': 'numbers', yut: 'yunnori' };
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const games = S.GAMES.map(g => {
    const r = POPULAR.indexOf(g.id);
    return { g, id: g.id, hue: g.hue, icon: g.icon, kind: KIND[g.id] || g.cat, asia: g.cat === 'asia', solo: SOLO.includes(g.id), online: !!g.net, quick: QUICK.includes(g.id), rank: r < 0 ? 99 : r, title: S.gname(g), blurb: S.gblurb(g) };
  });
  games.forEach(x => { x.hay = norm([x.title, x.g.name, x.blurb, x.g.blurb, ALIAS[x.id] || ''].join(' ')); });
  const byPop = (a, b) => a.rank - b.rank || a.title.localeCompare(b.title);
  const played = id => { const s = S.store.get('stats.' + id, null); return (s && s.played) || 0; };
  const favs = () => S.store.get('favs', []);
  const isFav = id => favs().includes(id);
  const toggleFav = id => { const f = favs(), i = f.indexOf(id); if (i < 0) f.unshift(id); else f.splice(i, 1); S.store.set('favs', f); };
  const mine = () => games.filter(x => played(x.id) > 0 || isFav(x.id)).sort((a, b) => (isFav(b.id) - isFav(a.id)) || played(b.id) - played(a.id) || byPop(a, b));
  const who = x => x.solo ? t('solo') : t('cpu');
  const href = x => 'play.html?g=' + x.id;
  const kindLbl = k => S.tr(KINDS.find(z => z[0] === k)[1]);

  // ---- state ----
  const OLD = { cards: 1, strategy: 1, puzzle: 1, arcade: 1, asia: 1 };
  const qs = new URLSearchParams(location.search).get('layout');
  if (qs === 'grid' || qs === 'rows') S.store.set('homeLayout', qs);
  const st = { layout: S.store.get('homeLayout', 'grid') === 'rows' ? 'rows' : 'grid', kind: 'all', who: 'any', quick: false, q: '', tab: 'home' };
  const hash = location.hash.slice(1);
  if (OLD[hash]) { st.kind = hash; st.tab = hash === 'asia' ? 'home' : hash; }

  // ---- shared bits ----
  function layoutSwitch() {
    const box = $('#layoutSw'); box.innerHTML = '';
    box.append(el('span', { class: 'h-swl', text: t('layout') + ':' }));
    [['grid', 'grid'], ['rows', 'rows']].forEach(([v, k]) => box.append(el('button', { type: 'button', class: 'h-sw', 'aria-pressed': String(st.layout === v), text: t(k), onclick: () => { if (st.layout === v) return; st.layout = v; S.store.set('homeLayout', v); render(true); } })));
  }
  function dailyBar() {
    const D = S.daily, picks = D.picks(3), done = picks.filter(id => D.done(id)).length;
    const status = '🔥 ' + D.streak() + ' ' + S.tr('streakLbl') + ' · ' + (done < picks.length ? S.tr('todayDaily') + ': ' + done + '/' + picks.length : S.tr('dailyAllDone'));
    return el('section', { class: 'h-daily', id: 'daily' },
      el('div', { class: 'h-dhead' }, el('h2', { text: '📅 ' + S.tr('daily') }), el('span', { class: 'h-dstat', text: status })),
      el('div', { class: 'h-dpicks' }, picks.map(id => { const x = games.find(z => z.id === id), ok = D.done(id); return el('a', { class: 'h-dpick' + (ok ? ' done' : ''), href: 'play.html?g=' + id + '&daily=1', style: '--h:' + x.hue }, el('span', { class: 'h-dic', text: x.icon }), el('span', { class: 'h-dnm', text: x.title }), el('span', { class: 'h-dgo', text: ok ? '✓' : '▶' })); })),
      el('details', { class: 'h-dmore' }, el('summary', { text: S.tr('moreDaily') + ' (' + (D.list.length - picks.length) + ')' }),
        el('div', { class: 'daily-chips' }, D.list.filter(id => !picks.includes(id)).map(id => { const x = games.find(z => z.id === id); return el('a', { class: 'chip', href: 'play.html?g=' + id + '&daily=1', text: x.icon + ' ' + x.title + (D.done(id) ? ' ✓' : '') }); }))));
  }
  function gtile(x) {
    const on = isFav(x.id);
    return el('div', { class: 'gcell' },
      el('a', { class: 'gtile', href: href(x), style: '--h:' + x.hue, title: x.blurb }, el('span', { class: 'gic', text: x.icon }), el('span', { class: 'gnm', text: x.title })),
      el('button', { type: 'button', class: 'gfav' + (on ? ' on' : ''), 'aria-pressed': String(on), 'aria-label': t('fav') + ': ' + x.title, title: t('fav'), text: '★', onclick: () => { toggleFav(x.id); render(); } }));
  }

  // ---- layout 1: search + filter chips + icon grid ----
  function chip(label, on, onclick, cls) { return el('button', { type: 'button', class: 'hchip' + (cls ? ' ' + cls : ''), 'aria-pressed': String(on), text: label, onclick }); }
  function viewGrid(v) {
    const top = el('div', { class: 'h-filters' });
    const input = el('input', { id: 'hq', type: 'search', placeholder: t('search'), 'aria-label': t('search'), autocomplete: 'off', value: st.q });
    input.addEventListener('input', () => { st.q = input.value; paintList(); });
    top.append(el('label', { class: 'h-search' }, el('span', { 'aria-hidden': 'true', text: '🔎' }), input));
    const chips = el('div', { class: 'h-chips' }); top.append(chips);
    const paintChips = () => {
      chips.innerHTML = '';
      chips.append(chip(t('all'), st.kind === 'all', () => { st.kind = 'all'; paintChips(); paintList(); }));
      KINDS.forEach(([k, lbl]) => chips.append(chip(S.tr(lbl), st.kind === k, () => { st.kind = st.kind === k ? 'all' : k; paintChips(); paintList(); })));
      chips.append(chip(S.tr('navAsia'), st.kind === 'asia', () => { st.kind = st.kind === 'asia' ? 'all' : 'asia'; paintChips(); paintList(); }));
      chips.append(el('span', { class: 'h-sep', 'aria-hidden': 'true' }));
      [['solo', 'solo'], ['cpu', 'cpu'], ['online', 'friend']].forEach(([w, k]) => chips.append(chip(t(k), st.who === w, () => { st.who = st.who === w ? 'any' : w; paintChips(); paintList(); }, 'b')));
      chips.append(chip(t('quick'), st.quick, () => { st.quick = !st.quick; paintChips(); paintList(); }, 'b'));
    };
    const list = el('div', { id: 'hlist' });
    const paintList = () => {
      list.innerHTML = '';
      let l = games.slice().sort(byPop);
      if (st.kind === 'asia') l = l.filter(x => x.asia); else if (st.kind !== 'all') l = l.filter(x => x.kind === st.kind);
      if (st.who === 'solo') l = l.filter(x => x.solo); else if (st.who === 'cpu') l = l.filter(x => !x.solo); else if (st.who === 'online') l = l.filter(x => x.online);
      if (st.quick) l = l.filter(x => x.quick);
      const q = norm(st.q.trim()); if (q) l = l.filter(x => x.hay.includes(q));
      const filtered = q || st.kind !== 'all' || st.who !== 'any' || st.quick;
      if (!filtered) { const my = mine(); if (my.length) list.append(el('h2', { class: 'h-h2', text: t('mine') }), el('div', { class: 'ggrid mine' }, my.map(gtile))); }
      list.append(el('h2', { class: 'h-h2' }, (filtered ? t('results') : t('allPop')) + ' ', el('span', { class: 'h-n', text: '(' + l.length + ')' }),
        filtered ? el('button', { type: 'button', class: 'h-clear', text: t('clear'), onclick: () => { st.kind = 'all'; st.who = 'any'; st.quick = false; st.q = ''; input.value = ''; paintChips(); paintList(); } }) : null));
      list.append(l.length ? el('div', { class: 'ggrid', id: 'gridAll' }, l.map(gtile)) : el('p', { class: 'h-empty', text: t('none') }));
    };
    paintChips(); v.append(top, dailyBar(), list); paintList();
  }

  // ---- layout 2: shelves + category tabs ----
  function rcard(x, badge) {
    return el('a', { class: 'rcard', href: href(x), style: '--h:' + x.hue }, el('span', { class: 'rart' }, el('span', { class: 'ric', text: x.icon }), badge ? el('span', { class: 'rbadge', text: badge }) : null), el('b', { class: 'rnm', text: x.title }), el('span', { class: 'rwho', text: who(x) }));
  }
  function shelf(title, list, more, id) {
    return el('section', { class: 'shelf', id: id || null }, el('div', { class: 'shead' }, el('h2', { text: title }), more ? el('button', { type: 'button', class: 'h-more', text: t('seeAll'), onclick: () => goTab(more) }) : null), el('div', { class: 'rail' }, list.map(x => rcard(x))));
  }
  function goTab(id) { st.tab = id; render(true); scrollTo(0, 0); }
  function tabs() {
    const items = [['home', '🏠', t('home')]].concat(KINDS.map(([k, lbl]) => { const s = S.tr(lbl), sp = s.indexOf(' '); return [k, s.slice(0, sp), s.slice(sp + 1)]; }));
    const mk = cls => el('nav', { class: cls, 'aria-label': t('all') }, items.map(([id, ic, lbl]) => el('button', { type: 'button', class: 'rtab', 'aria-current': st.tab === id ? 'page' : 'false', onclick: () => goTab(id) }, el('span', { class: 'rti', 'aria-hidden': 'true', text: ic }), el('span', { class: 'rtl', text: lbl }))));
    return [mk('rtabs top'), mk('rtabs bottom')];
  }
  function viewRows(v) {
    const [top, bottom] = tabs(); v.append(top);
    if (st.tab === 'home') {
      v.append(dailyBar());
      const my = mine(); if (my.length) v.append(shelf(t('cont'), my));
      v.append(shelf(t('popular'), games.slice().sort(byPop).slice(0, 12)));
      v.append(shelf(t('quickRow'), games.filter(x => x.quick).sort(byPop)));
      KINDS.forEach(([k]) => v.append(shelf(kindLbl(k), games.filter(x => x.kind === k).sort(byPop), k, 'shelf-' + k)));
      v.append(shelf(S.tr('asia'), games.filter(x => x.asia), null, 'shelf-asia'));
      v.append(shelf(t('online'), games.filter(x => x.online).sort(byPop)));
    } else {
      let w = 'any';
      v.append(el('h2', { class: 'h-cat', text: kindLbl(st.tab) }));
      const seg = el('div', { class: 'h-chips seg' }), grid = el('div', { class: 'rgrid' }); v.append(seg, grid);
      const paint = () => {
        seg.innerHTML = ''; [['any', t('all')], ['solo', t('solo')], ['cpu', t('cpu')], ['quick', t('quick')]].forEach(([val, lbl]) => seg.append(chip(lbl, w === val, () => { w = val; paint(); })));
        grid.innerHTML = ''; games.filter(x => x.kind === st.tab).filter(x => w === 'any' || (w === 'solo' ? x.solo : w === 'cpu' ? !x.solo : x.quick)).sort(byPop).forEach(x => grid.append(rcard(x)));
      };
      paint();
    }
    v.append(bottom);
  }

  function render(keepFocus) {
    const v = $('#homeView'), focusQ = document.activeElement && document.activeElement.id === 'hq';
    document.body.classList.toggle('lay-rows', st.layout === 'rows'); document.body.classList.toggle('lay-grid', st.layout === 'grid');
    layoutSwitch(); v.innerHTML = '';
    if (st.layout === 'rows') viewRows(v); else viewGrid(v);
    if (focusQ && !keepFocus) { const i = $('#hq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    if (st.layout === 'rows' && OLD[hash] && hash === 'asia' && !render.did) { render.did = 1; const s = $('#shelf-asia'); if (s) s.scrollIntoView(); }
  }
  S.home = { render, state: st, games };
  render();
})();
