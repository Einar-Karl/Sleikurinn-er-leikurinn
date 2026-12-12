/* Shared data helpers for the five home-page design prototypes in /design/.
   Reads the real game manifest from js/core.js (window.SEL), so every prototype
   shows the same 47 games, translated names and working Play links. */
(function () {
  const S = window.SEL;
  // what kind of game it is (Korea & Japan games are folded into the kind they really are)
  const KIND = {
    mahjong: 'puzzle', shisen: 'puzzle', nonogram: 'puzzle', gostop: 'cards', sevens: 'cards', oldmaid: 'cards', daifugo: 'cards', omok: 'board', baduk: 'board', yut: 'board',
    strategy: 'board', cards: 'cards', puzzle: 'puzzle', arcade: 'arcade'
  };
  const KINDS = [
    { id: 'cards', name: 'Card games', short: 'Cards', icon: '🃏', hue: 150, desc: 'Solitaire, Hearts, Spades, Blackjack…' },
    { id: 'board', name: 'Board & strategy', short: 'Board', icon: '♟️', hue: 225, desc: 'Chess, Go, Checkers, Connect Four…' },
    { id: 'puzzle', name: 'Puzzles & brain', short: 'Puzzles', icon: '🧩', hue: 38, desc: 'Sudoku, Mahjong, 2048, Minesweeper…' },
    { id: 'arcade', name: 'Arcade & quick', short: 'Arcade', icon: '🕹️', hue: 285, desc: 'Tetris, Snake, Bubbles, Breakout…' }
  ];
  // who you play with
  const SOLO = ['mahjong', 'shisen', 'nonogram', 'klondike', 'spider', 'freecell', 'pyramid', 'tripeaks', 'blackjack', '2048', 'minesweeper', 'snake', 'sudoku', 'tetris', 'memory', 'breakout', 'pegsolitaire', 'sliding', 'hanoi', 'lightsout', 'simon', 'bubbles', 'match3', 'stack'];
  // done in about five minutes
  const QUICK = ['snake', 'tetris', 'breakout', 'stack', 'bubbles', '2048', 'minesweeper', 'tictactoe', 'connect4', 'memory', 'lightsout', 'simon', 'blackjack', 'pyramid', 'tripeaks', 'sliding', 'hanoi', 'match3', 'crazy8', 'gofish', 'oldmaid', 'dots', 'klondike', 'shisen'];
  // rough worldwide popularity order (assumption, not measured on this site)
  const POPULAR = ['klondike', 'mahjong', 'sudoku', 'chess', '2048', 'spider', 'hearts', 'tetris', 'minesweeper', 'freecell', 'match3', 'bubbles', 'connect4', 'blackjack', 'spades', 'snake', 'holdem', 'checkers', 'reversi', 'baduk', 'gostop', 'memory', 'tripeaks', 'pyramid', 'gin', 'crazy8', 'omok', 'nonogram', 'tictactoe', 'battleship'];
  const pop = id => { const i = POPULAR.indexOf(id); return i < 0 ? 99 : i; };
  const games = S.GAMES.map(g => Object.assign({}, g, {
    kind: KIND[g.id] || KIND[g.cat], asia: g.cat === 'asia', solo: SOLO.includes(g.id), online: !!g.net, quick: QUICK.includes(g.id),
    title: S.gname(g), blurbT: S.gblurb(g), rank: pop(g.id)
  }));
  const byPop = (a, b) => a.rank - b.rank || a.title.localeCompare(b.title);
  const played = id => { const s = S.store.get('stats.' + id, null); return s ? s.played || 0 : 0; };
  const favs = () => S.store.get('favs', []);
  const isFav = id => favs().includes(id);
  const toggleFav = id => { const f = favs(); const i = f.indexOf(id); if (i < 0) f.unshift(id); else f.splice(i, 1); S.store.set('favs', f); return i < 0; };
  const mine = () => games.filter(g => played(g.id) > 0 || isFav(g.id)).sort((a, b) => (isFav(b.id) - isFav(a.id)) || played(b.id) - played(a.id));
  const who = g => g.solo ? 'Alone' : g.online ? 'vs computer · online' : 'vs computer';
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  // search matches translated name, English name, blurb and a few extra words
  const ALIAS = { klondike: 'patience', mahjong: 'majong mah jong', baduk: 'igo weiqi', omok: 'five in a row', reversi: 'othello', checkers: 'draughts dam', morris: 'mill', holdem: 'poker', gin: 'rummy', match3: 'candy jewels bejeweled', bubbles: 'bubble pop', nonogram: 'picross griddlers', '2048': 'numbers', yut: 'yunnori' };
  const search = (q, list) => { q = norm(q.trim()); if (!q) return list; return list.filter(g => norm([g.title, g.name, g.blurbT, g.tag || '', ALIAS[g.id] || '', g.kind].join(' ')).includes(q)); };
  const href = g => '../play.html?g=' + g.id;
  window.P = { S, games, KINDS, byPop, played, favs, isFav, toggleFav, mine, who, search, href, el: S.el, $: S.$, $$: S.$$ };
})();
