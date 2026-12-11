/* Sleikurinn er leikurinn — core: game manifest, helpers, play-page shell */
(function () {
  'use strict';

  const GAMES = [
    // ---- Top 10 for Korea & Japan ----
    { id: 'mahjong', name: 'Mahjong Solitaire', ja: '麻雀ソリティア', ko: '마작 솔리테어', cat: 'asia', icon: '🀄', hue: 5, blurb: 'Match free pairs of tiles to clear the classic turtle.', jaBlurb: '同じ牌のペアを選んで消していこう。', koBlurb: '같은 패 두 개를 짝지어 모두 없애 보세요.', tag: '1 player · 1人 · 1인', libs: ['mj'] },
    { id: 'shisen', name: 'Shisen-Sho', ja: '四川省', ko: '사천성', cat: 'asia', icon: '🎴', hue: 20, blurb: 'Connect equal tiles with a path of at most two turns.', jaBlurb: '2回までの折れ線でつなげて消すパズル。', koBlurb: '두 번까지 꺾이는 선으로 연결해 없애요.', tag: '1 player · 1人 · 1인', libs: ['mj'] },
    { id: 'gostop', name: 'Go-Stop (Matgo)', ja: '花札 (ゴストップ)', ko: '고스톱 (맞고)', cat: 'asia', icon: '🌸', hue: 340, blurb: 'Korea’s favourite Hwatu game for two. Score, then call Go or Stop.', jaBlurb: '韓国の花札ゲーム。「ゴー」か「ストップ」か。', koBlurb: '화투로 즐기는 맞고. 고냐 스톱이냐!', tag: 'vs computer · 対戦 · 대전', libs: ['hwatu'] },
    { id: 'omok', net: true, name: 'Gomoku (Omok)', ja: '五目並べ', ko: '오목', cat: 'asia', icon: '⚪', hue: 35, blurb: 'Be first to line up five stones on the board.', jaBlurb: '先に5つ並べたら勝ち。', koBlurb: '먼저 다섯 알을 나란히 놓으면 승리!', tag: 'vs computer · 対戦 · 대전' },
    { id: 'baduk', net: true, name: 'Go (Baduk / Igo)', ja: '囲碁', ko: '바둑', cat: 'asia', icon: '⚫', hue: 60, blurb: 'The ancient territory game on a 9×9 or 13×13 board.', jaBlurb: '9路盤・13路盤で遊べる囲碁。', koBlurb: '9줄·13줄 바둑판에서 즐기는 바둑.', tag: 'vs computer · 対戦 · 대전' },
    { id: 'nonogram', name: 'Nonogram (Picross)', ja: 'お絵かきロジック', ko: '노노그램', cat: 'asia', icon: '🖼️', hue: 195, blurb: 'Use the number clues to reveal a hidden picture.', jaBlurb: '数字のヒントから絵を完成させよう。', koBlurb: '숫자 힌트로 숨은 그림을 완성하세요.', tag: 'logic · 論理 · 논리' },
    { id: 'sevens', name: 'Sevens', ja: '七並べ', ko: '일곱 줄 세우기', cat: 'asia', icon: '7️⃣', hue: 130, blurb: 'Build each suit outward from the 7s. Pass too often and you’re out.', jaBlurb: '7から順に並べよう。パスは3回まで。', koBlurb: '7에서 시작해 숫자를 이어 놓으세요.', tag: '3–4 players · 3〜4人 · 3~4인', cards: true },
    { id: 'oldmaid', name: 'Old Maid (Babanuki)', ja: 'ババ抜き', ko: '도둑잡기', cat: 'asia', icon: '🃏', hue: 280, blurb: 'Pair up and discard — don’t get stuck with the Joker.', jaBlurb: 'ペアを捨てて、ジョーカーを持たないように。', koBlurb: '짝을 버리고 조커만은 피하세요.', tag: '3–4 players · 3〜4人 · 3~4인', cards: true },
    { id: 'daifugo', name: 'Daifugō (Millionaire)', ja: '大富豪', ko: '대부호', cat: 'asia', icon: '👑', hue: 48, blurb: 'Shed your cards with stronger plays. 8-cut and revolution included.', jaBlurb: '強いカードで出し切ろう。8切り・革命あり。', koBlurb: '더 강한 카드를 내며 먼저 털어내세요.', tag: '4 players · 4人 · 4인', cards: true },
    { id: 'yut', name: 'Yut Nori', ja: 'ユンノリ', ko: '윷놀이', cat: 'asia', icon: '🎲', hue: 15, blurb: 'Throw the sticks and race four pieces home. Capture to throw again.', jaBlurb: '棒を投げて4つの駒をゴールへ。', koBlurb: '윷을 던져 말 네 개를 먼저 보내세요.', tag: 'vs computer · 対戦 · 대전' },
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
    { id: 'connect4', net: true, name: 'Connect Four', cat: 'simple', icon: '🔴', hue: 5, blurb: 'Line up four discs before your opponent does.', tag: '1–2 players' },
    { id: 'tictactoe', net: true, name: 'Tic-Tac-Toe', cat: 'simple', icon: '❌', hue: 330, blurb: 'The classic. Can you beat the unbeatable?', tag: '1–2 players' },
    { id: 'memory', name: 'Memory Match', cat: 'simple', icon: '🧠', hue: 170, blurb: 'Flip cards and find all the matching pairs.', tag: 'memory' },
    { id: 'breakout', name: 'Breakout', cat: 'simple', icon: '🧨', hue: 195, blurb: 'Bounce the ball, smash the bricks, keep it alive.', tag: 'arcade', noWins: true },
    { id: 'reversi', net: true, name: 'Reversi', cat: 'simple', icon: '⚫', hue: 100, blurb: 'Flank your opponent’s discs to flip them. Othello rules.', tag: 'vs computer' },
    // ---- More classics ----
    { id: 'checkers', net: true, name: 'Checkers (Draughts)', ja: 'チェッカー', ko: '체커', cat: 'more', icon: '🔴', hue: 8, blurb: 'Jump and capture, reach the far side to crown a king. Captures are compulsory.', jaBlurb: '相手の駒を飛び越えて取ろう。向こう端で王様に。取れるときは必ず取ります。', koBlurb: '상대 말을 뛰어넘어 잡고, 끝까지 가면 왕이 됩니다. 잡을 수 있으면 반드시 잡아야 해요.', tag: '1–2 players' },
    { id: 'mancala', net: true, name: 'Mancala', ja: 'マンカラ', ko: '만칼라', cat: 'more', icon: '🪨', hue: 28, blurb: 'Sow seeds around the board and collect the most in your store.', jaBlurb: 'タネをまいて、自分の倉にたくさん集めよう。', koBlurb: '씨앗을 나눠 뿌리고 내 창고에 가장 많이 모으세요.', tag: '1–2 players' },
    { id: 'pegsolitaire', name: 'Peg Solitaire', ja: 'ペグソリティア', ko: '페그 솔리테어', cat: 'more', icon: '📍', hue: 45, blurb: 'Jump pegs over each other until only one is left.', jaBlurb: '駒を飛び越えて取り、最後の1個を目指すパズル。', koBlurb: '말을 뛰어넘어 하나만 남기는 퍼즐.', tag: '1 player' },
    { id: 'pyramid', cards: true, name: 'Pyramid Solitaire', n: {"fr": "Solitaire Pyramide", "de": "Pyramiden-Solitär", "ja": "ピラミッド", "ko": "피라미드 솔리테어", "zh": "金字塔纸牌"}, b: {"fr": "Retirez les paires de cartes dont la somme fait 13 pour vider la pyramide.", "de": "Entfernen Sie Kartenpaare mit der Summe 13 und räumen Sie die Pyramide ab.", "ja": "合計13になるカードのペアを消して、ピラミッドをなくそう。", "ko": "합이 13이 되는 카드 짝을 없애 피라미드를 비우세요.", "zh": "消除点数和为13的牌对，清空金字塔。"}, cat: 'more', icon: '🔺', hue: 160, blurb: 'Remove pairs of cards that add up to 13 and clear the pyramid.', tag: '1 player' },
    { id: 'tripeaks', cards: true, name: 'TriPeaks Solitaire', n: {"fr": "Solitaire TriPeaks", "de": "TriPeaks-Solitär", "ja": "トライピークス", "ko": "트라이픽스 솔리테어", "zh": "三峰纸牌"}, b: {"fr": "Videz les trois sommets en jouant une carte juste au-dessus ou en dessous de la carte ouverte.", "de": "Räumen Sie drei Gipfel ab: spielen Sie eine Karte, die um eins höher oder niedriger ist.", "ja": "場の札より1つ大きいか小さい札を出して、3つの山を片付けよう。", "ko": "열린 카드보다 1 높거나 낮은 카드를 내어 세 봉우리를 비우세요.", "zh": "打出比明牌大1或小1的牌，清空三座山峰。"}, cat: 'more', icon: '⛰️', hue: 175, blurb: 'Clear three peaks by playing a card one higher or lower than the open card.', tag: '1 player' },
    { id: 'sliding', name: 'Sliding Puzzle', n: {"fr": "Taquin", "de": "Schiebepuzzle", "ja": "スライドパズル", "ko": "슬라이딩 퍼즐", "zh": "滑块拼图"}, b: {"fr": "Faites glisser les tuiles numérotées pour les remettre dans l’ordre.", "de": "Schieben Sie die nummerierten Kacheln in die richtige Reihenfolge.", "ja": "数字のタイルをスライドさせて順番に並べよう。", "ko": "숫자 타일을 밀어서 순서대로 맞추세요.", "zh": "滑动数字方块，使其按顺序排列。"}, cat: 'more', icon: '🔢', hue: 210, blurb: 'Slide the numbered tiles into order.', tag: 'puzzle' },
    { id: 'hanoi', name: 'Tower of Hanoi', n: {"fr": "Tours de Hanoï", "de": "Türme von Hanoi", "ja": "ハノイの塔", "ko": "하노이의 탑", "zh": "汉诺塔"}, b: {"fr": "Déplacez toute la tour sur le piquet de droite, un disque à la fois.", "de": "Bringen Sie den ganzen Turm auf den rechten Stab, Scheibe für Scheibe.", "ja": "円盤を1枚ずつ動かして、塔ごと右の棒へ移そう。", "ko": "원반을 한 개씩 옮겨 탑 전체를 오른쪽 기둥으로 옮기세요.", "zh": "每次移动一个圆盘，把整座塔移到右边的柱子。"}, cat: 'more', icon: '🗼', hue: 240, blurb: 'Move the whole tower to the right-hand peg, one disc at a time.', tag: 'puzzle' },
    { id: 'lightsout', name: 'Lights Out', n: {"fr": "Lights Out (éteignez les lumières)", "de": "Lights Out (Lichter aus)", "ja": "ライツアウト", "ko": "라이트 아웃", "zh": "关灯游戏"}, b: {"fr": "Éteignez toutes les lumières — mais chaque appui change aussi les voisines.", "de": "Schalten Sie alle Lichter aus — jeder Tipp schaltet auch die Nachbarn um.", "ja": "すべての明かりを消そう。タップすると隣も切り替わります。", "ko": "모든 불을 끄세요. 누르면 이웃한 불도 바뀝니다.", "zh": "关掉所有的灯——点击时相邻的灯也会翻转。"}, cat: 'more', icon: '💡', hue: 55, blurb: 'Turn off every light — but each tap flips its neighbours too.', tag: 'puzzle' },
    { id: 'simon', name: 'Simon Memory', n: {"fr": "Simon (mémoire)", "de": "Simon (Gedächtnis)", "ja": "サイモン (記憶ゲーム)", "ko": "사이먼 (기억력)", "zh": "西蒙记忆"}, b: {"fr": "Observez les couleurs, puis répétez de mémoire la suite qui s’allonge.", "de": "Merken Sie sich die Farben und wiederholen Sie die wachsende Folge.", "ja": "光る色を覚えて、だんだん長くなる順番を再現しよう。", "ko": "색깔 순서를 보고, 점점 길어지는 순서를 기억해 따라 하세요.", "zh": "看清颜色顺序，再凭记忆重复越来越长的序列。"}, cat: 'more', icon: '🎵', hue: 300, blurb: 'Watch the colours, then repeat the growing sequence from memory.', tag: 'memory', noWins: true },
    { id: 'dots', name: 'Dots and Boxes', n: {"fr": "Jeu des points et des boîtes", "de": "Käsekästchen", "ja": "ドットボックス", "ko": "점 잇기 상자 게임", "zh": "点点连线圈地"}, b: {"fr": "Tracez des traits, fermez des cases et gardez-en le plus. Case fermée : on rejoue.", "de": "Linien ziehen, Kästchen schließen, die meisten behalten. Wer schließt, darf nochmal.", "ja": "線を引いて箱を作り、多く取ろう。箱ができたらもう一度。", "ko": "선을 그어 상자를 완성하고 가장 많이 차지하세요. 완성하면 한 번 더.", "zh": "画线围成方格，围得最多者胜。围成方格可再走一步。"}, cat: 'more', icon: '🔲', hue: 320, blurb: 'Draw lines, close boxes and keep the most. Close a box and go again.', tag: '1–2 players' },
    { id: 'battleship', name: 'Battleship', n: {"fr": "Bataille navale", "de": "Schiffe versenken", "ja": "海戦ゲーム (バトルシップ)", "ko": "해전 게임 (배틀쉽)", "zh": "海战棋"}, b: {"fr": "Coulez la flotte ennemie cachée avant qu’elle ne trouve la vôtre.", "de": "Versenken Sie die versteckte feindliche Flotte, bevor sie Ihre findet.", "ja": "敵の艦隊が見つける前に、隠れた艦隊を撃沈しよう。", "ko": "적 함대가 내 함대를 찾기 전에 숨은 적 함대를 격침하세요.", "zh": "在敌方发现你的舰队之前，找出并击沉隐藏的敌舰。"}, cat: 'more', icon: '🚢', hue: 205, blurb: 'Hunt down the hidden enemy fleet before it finds yours.', tag: 'vs computer' },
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


  // ---- language (UI chrome only) + large text ----
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko']; // top-5 languages by speakers first, then the rest
  const T = {
    en: { newGame: 'New game', rules: 'Rules', stats: 'Stats', undo: '↶ Undo', all: 'All games', close: 'Close', again: 'Play again', how: 'how to play', statsOf: 'statistics',
      h1a: 'Free games. ', h1b: 'No sign-up. No fuss.', hero: 'Forty-one classic games that run right in your browser — on your phone, tablet or desktop. Pick one and start playing in one tap.',
      asia: 'Top 10 for Korea & Japan', asiaSub: 'Mahjong, Go-Stop, Go, Gomoku and other favourites — big, calm and easy to read.',
      cards: 'Top 10 card games', cardsSub: 'From solitaire classics to trick-takers and poker.', simple: 'Top 10 simple games', simpleSub: 'Puzzles, arcade favourites and board-game classics.',
      foot: 'Progress and statistics are stored only in your browser.', big: 'Large text', auto: 'Auto (adapts to you)', lvlUp: 'Level up ▲', lvlDown: 'Level down ▼', autoNow: 'now', online: 'Online — play a friend', createRoom: 'Create room', joinRoom: 'Join', roomCode: 'Room code', enterCode: 'Enter code', shareLink: 'Invite link', copy: 'Copy link', copied: 'Link copied', waitingFriend: 'Waiting for your friend to join…', connecting: 'Connecting…', connected: 'Connected! ', opponentLeft: 'Your opponent left or lost connection.', roomFull: 'That room is already full.', noRoom: 'No such room — check the code.', localOnly: 'Online server not set up — rooms work between tabs on this device only.', cancel: 'Cancel', youFirst: 'You play first', youSecond: 'You play second', rematchSent: 'New game started', oppNew: 'Your opponent started a new game.', oppTurn: 'Waiting for your opponent…' },
    ja: { newGame: '新しいゲーム', rules: 'ルール', stats: '成績', undo: '↶ 元に戻す', all: 'ゲーム一覧', close: '閉じる', again: 'もう一度', how: '遊び方', statsOf: '成績',
      h1a: '無料で遊べる。', h1b: '登録なし、インストールなし。', hero: 'ブラウザでそのまま遊べる定番ゲーム41種。スマホ・タブレット・パソコンで、ワンタップで始められます。',
      asia: '日本・韓国で人気のゲーム TOP10', asiaSub: '麻雀、花札、囲碁、五目並べなど。大きな文字で見やすく、ゆったり遊べます。',
      cards: 'トランプゲーム TOP10', cardsSub: 'ソリティアからハートやポーカーまで。', simple: 'シンプルなゲーム TOP10', simpleSub: 'パズル、アーケード、ボードゲームの定番。',
      foot: '成績や設定はお使いのブラウザにのみ保存されます。', big: '大きな文字', auto: '自動 (腕前に合わせる)', lvlUp: 'レベルアップ ▲', lvlDown: 'レベルダウン ▼', autoNow: '現在', online: 'オンライン対戦 (友だちと)', createRoom: '部屋を作る', joinRoom: '参加', roomCode: '部屋コード', enterCode: 'コードを入力', shareLink: '招待リンク', copy: 'リンクをコピー', copied: 'コピーしました', waitingFriend: '友だちの参加を待っています…', connecting: '接続中…', connected: '接続しました! ', opponentLeft: '相手が退出したか、接続が切れました。', roomFull: 'その部屋は満員です。', noRoom: '部屋が見つかりません。コードを確認してください。', localOnly: 'オンラインサーバー未設定です。この端末のタブ間でのみ遊べます。', cancel: 'キャンセル', youFirst: 'あなたが先手です', youSecond: 'あなたが後手です', rematchSent: '新しいゲームを開始しました', oppNew: '相手が新しいゲームを始めました。', oppTurn: '相手の番です…' },
    ko: { newGame: '새 게임', rules: '규칙', stats: '기록', undo: '↶ 되돌리기', all: '전체 게임', close: '닫기', again: '다시 하기', how: '게임 방법', statsOf: '기록',
      h1a: '무료 게임. ', h1b: '가입도 설치도 필요 없어요.', hero: '브라우저에서 바로 즐기는 고전 게임 41가지. 휴대폰, 태블릿, PC에서 한 번의 터치로 시작하세요.',
      asia: '한국·일본 인기 게임 TOP 10', asiaSub: '마작, 고스톱, 바둑, 오목 등. 큰 글씨로 편안하게 즐기세요.',
      cards: '카드 게임 TOP 10', cardsSub: '솔리테어부터 하트, 포커까지.', simple: '간단한 게임 TOP 10', simpleSub: '퍼즐, 아케이드, 보드게임 명작.',
      foot: '기록과 설정은 이 브라우저에만 저장됩니다.', big: '큰 글씨', auto: '자동 (실력에 맞춤)', lvlUp: '난이도 올림 ▲', lvlDown: '난이도 내림 ▼', autoNow: '현재', online: '온라인 대전 (친구와)', createRoom: '방 만들기', joinRoom: '입장', roomCode: '방 코드', enterCode: '코드 입력', shareLink: '초대 링크', copy: '링크 복사', copied: '복사했어요', waitingFriend: '친구가 들어오길 기다리는 중…', connecting: '연결 중…', connected: '연결되었습니다! ', opponentLeft: '상대방이 나갔거나 연결이 끊겼습니다.', roomFull: '방이 가득 찼습니다.', noRoom: '방을 찾을 수 없어요. 코드를 확인하세요.', localOnly: '온라인 서버가 설정되지 않아 이 기기의 탭끼리만 가능합니다.', cancel: '취소', youFirst: '당신이 선공입니다', youSecond: '당신이 후공입니다', rematchSent: '새 게임을 시작했어요', oppNew: '상대방이 새 게임을 시작했습니다.', oppTurn: '상대방 차례입니다…' },
    zh: { newGame: '新游戏', rules: '规则', stats: '统计', undo: '↶ 撤销', all: '全部游戏', close: '关闭', again: '再来一局', how: '玩法', statsOf: '统计',
      h1a: '免费游戏。', h1b: '无需注册，无需安装。', hero: '41款经典游戏，直接在浏览器中畅玩——手机、平板、电脑都可以，一键开始。',
      asia: '韩国与日本人气游戏 TOP10', asiaSub: '麻将、花斗、围棋、五子棋等——字大清晰，轻松易玩。',
      cards: '纸牌游戏 TOP10', cardsSub: '从接龙到红心大战和扑克。', simple: '简单游戏 TOP10', simpleSub: '益智、街机与经典棋类。',
      foot: '进度与统计仅保存在你的浏览器中。', big: '大字体', auto: '自动 (随水平调整)', lvlUp: '难度提升 ▲', lvlDown: '难度降低 ▼', autoNow: '当前', online: '在线对战 (与朋友)', createRoom: '创建房间', joinRoom: '加入', roomCode: '房间码', enterCode: '输入房间码', shareLink: '邀请链接', copy: '复制链接', copied: '已复制', waitingFriend: '正在等待朋友加入…', connecting: '连接中…', connected: '已连接！', opponentLeft: '对方已离开或连接中断。', roomFull: '房间已满。', noRoom: '找不到该房间，请检查房间码。', localOnly: '在线服务器未设置，仅可在本设备的标签页之间对战。', cancel: '取消', youFirst: '你先手', youSecond: '你后手', rematchSent: '已开始新一局', oppNew: '对方开始了新的一局。', oppTurn: '等待对方落子…' },
    fr: { newGame: 'Nouvelle partie', rules: 'Règles', stats: 'Statistiques', undo: '↶ Annuler', all: 'Tous les jeux', close: 'Fermer', again: 'Rejouer', how: 'règles du jeu', statsOf: 'statistiques',
      h1a: 'Jeux gratuits. ', h1b: 'Sans inscription. Sans tracas.', hero: 'Quarante et un jeux classiques qui se jouent directement dans votre navigateur — sur téléphone, tablette ou ordinateur. Choisissez-en un et jouez en un seul clic.',
      asia: 'Top 10 Corée & Japon', asiaSub: 'Mah-jong, Go-Stop, Go, Gomoku et autres favoris — grands, calmes et faciles à lire.',
      cards: 'Top 10 des jeux de cartes', cardsSub: 'Des solitaires classiques aux jeux de levées et au poker.', simple: 'Top 10 des jeux simples', simpleSub: 'Casse-têtes, jeux d’arcade et classiques de plateau.',
      foot: 'Votre progression et vos statistiques restent uniquement dans votre navigateur.', big: 'Grands caractères', auto: 'Auto (s’adapte à vous)', lvlUp: 'Niveau supérieur ▲', lvlDown: 'Niveau inférieur ▼', autoNow: 'actuel', online: 'En ligne — jouer avec un ami', createRoom: 'Créer un salon', joinRoom: 'Rejoindre', roomCode: 'Code du salon', enterCode: 'Saisir le code', shareLink: 'Lien d’invitation', copy: 'Copier le lien', copied: 'Lien copié', waitingFriend: 'En attente de votre ami…', connecting: 'Connexion…', connected: 'Connecté ! ', opponentLeft: 'Votre adversaire est parti ou la connexion est perdue.', roomFull: 'Ce salon est déjà complet.', noRoom: 'Salon introuvable — vérifiez le code.', localOnly: 'Serveur en ligne non configuré — les salons fonctionnent seulement entre onglets de cet appareil.', cancel: 'Annuler', youFirst: 'Vous jouez en premier', youSecond: 'Vous jouez en second', rematchSent: 'Nouvelle partie lancée', oppNew: 'Votre adversaire a lancé une nouvelle partie.', oppTurn: 'En attente de l’adversaire…' },
    de: { newGame: 'Neues Spiel', rules: 'Regeln', stats: 'Statistik', undo: '↶ Zurück', all: 'Alle Spiele', close: 'Schließen', again: 'Nochmal spielen', how: 'Spielanleitung', statsOf: 'Statistik',
      h1a: 'Kostenlose Spiele. ', h1b: 'Ohne Anmeldung. Ohne Umstände.', hero: 'Einundvierzig klassische Spiele, direkt im Browser — auf Handy, Tablet oder Computer. Spiel auswählen und mit einem Klick loslegen.',
      asia: 'Top 10 aus Korea & Japan', asiaSub: 'Mahjong, Go-Stop, Go, Gomoku und andere Lieblinge — groß, ruhig und gut lesbar.',
      cards: 'Top 10 Kartenspiele', cardsSub: 'Von Solitär-Klassikern bis zu Stichspielen und Poker.', simple: 'Top 10 einfache Spiele', simpleSub: 'Rätsel, Arcade-Favoriten und Brettspiel-Klassiker.',
      foot: 'Fortschritt und Statistik werden nur in Ihrem Browser gespeichert.', big: 'Große Schrift', auto: 'Auto (passt sich an)', lvlUp: 'Stufe hoch ▲', lvlDown: 'Stufe runter ▼', autoNow: 'aktuell', online: 'Online — mit einem Freund spielen', createRoom: 'Raum erstellen', joinRoom: 'Beitreten', roomCode: 'Raumcode', enterCode: 'Code eingeben', shareLink: 'Einladungslink', copy: 'Link kopieren', copied: 'Link kopiert', waitingFriend: 'Warte auf Ihren Freund…', connecting: 'Verbinde…', connected: 'Verbunden! ', opponentLeft: 'Ihr Gegner hat den Raum verlassen oder die Verbindung ist abgebrochen.', roomFull: 'Dieser Raum ist bereits voll.', noRoom: 'Raum nicht gefunden — bitte Code prüfen.', localOnly: 'Online-Server nicht eingerichtet — Räume funktionieren nur zwischen Tabs auf diesem Gerät.', cancel: 'Abbrechen', youFirst: 'Sie beginnen', youSecond: 'Sie sind als Zweiter dran', rematchSent: 'Neues Spiel gestartet', oppNew: 'Ihr Gegner hat ein neues Spiel gestartet.', oppTurn: 'Warte auf den Gegner…' },
  };
  // extra labels (every language): play button, header links, tooltips
  const EXTRA = {
    en: { goalLbl: 'Goal', stepsLbl: 'How to play', detailLbl: 'More details (English)', more: 'More classics', moreSub: 'Checkers, Mancala, solitaires, puzzles and memory games — calm games for one or two.', pillMore: '🎲 More classics', navMore: '🎲 More', skinLbl: 'Look', skinRetro: 'Retro', skinModern: 'Modern', skinClassic: 'Classic', skinContrast: 'High contrast', play: '▶ Play', navAsia: '🀄 Korea·Japan', navCards: '♠ Cards', navSimple: '🧩 Simple', pillCards: '♠ Top 10 card games', pillSimple: '🧩 Top 10 simple games', langLbl: 'Language', themeLbl: 'Dark / light mode', bigLbl: 'Large text', back: '← All games' },
    fr: { goalLbl: 'But du jeu', stepsLbl: 'Comment jouer', detailLbl: 'Plus de détails (anglais)', more: 'Plus de classiques', moreSub: 'Dames, Mancala, solitaires, casse-têtes et jeux de mémoire — des jeux calmes pour un ou deux.', pillMore: '🎲 Plus de classiques', navMore: '🎲 Plus', skinLbl: 'Apparence', skinRetro: 'Rétro', skinModern: 'Moderne', skinClassic: 'Classique', skinContrast: 'Contraste élevé', play: '▶ Jouer', navAsia: '🀄 Corée·Japon', navCards: '♠ Cartes', navSimple: '🧩 Simples', pillCards: '♠ Top 10 jeux de cartes', pillSimple: '🧩 Top 10 jeux simples', langLbl: 'Langue', themeLbl: 'Mode sombre / clair', bigLbl: 'Grands caractères', back: '← Tous les jeux' },
    de: { goalLbl: 'Ziel', stepsLbl: 'So wird gespielt', detailLbl: 'Mehr Details (Englisch)', more: 'Weitere Klassiker', moreSub: 'Dame, Mancala, Solitär, Rätsel und Gedächtnisspiele — ruhige Spiele für einen oder zwei.', pillMore: '🎲 Weitere Klassiker', navMore: '🎲 Mehr', skinLbl: 'Aussehen', skinRetro: 'Retro', skinModern: 'Modern', skinClassic: 'Klassisch', skinContrast: 'Hoher Kontrast', play: '▶ Spielen', navAsia: '🀄 Korea·Japan', navCards: '♠ Karten', navSimple: '🧩 Einfach', pillCards: '♠ Top 10 Kartenspiele', pillSimple: '🧩 Top 10 einfache Spiele', langLbl: 'Sprache', themeLbl: 'Dunkel / Hell', bigLbl: 'Große Schrift', back: '← Alle Spiele' },
    ja: { goalLbl: '目的', stepsLbl: '遊び方', detailLbl: 'くわしいルール (英語)', more: 'そのほかの定番', moreSub: 'チェッカー、マンカラ、ソリティア、パズル、記憶ゲーム。ゆったり遊べる一人用・二人用。', pillMore: '🎲 そのほかの定番', navMore: '🎲 その他', skinLbl: '見た目', skinRetro: 'レトロ', skinModern: 'モダン', skinClassic: 'クラシック', skinContrast: '高コントラスト', play: '▶ 遊ぶ', navAsia: '🀄 日本・韓国', navCards: '♠ トランプ', navSimple: '🧩 かんたん', pillCards: '♠ トランプゲーム TOP10', pillSimple: '🧩 シンプルなゲーム TOP10', langLbl: '言語', themeLbl: 'ダーク / ライト', bigLbl: '大きな文字', back: '← ゲーム一覧' },
    ko: { goalLbl: '목표', stepsLbl: '하는 방법', detailLbl: '자세한 규칙 (영어)', more: '더 많은 고전 게임', moreSub: '체커, 만칼라, 솔리테어, 퍼즐, 기억력 게임 — 느긋하게 즐기는 1~2인 게임.', pillMore: '🎲 더 많은 고전 게임', navMore: '🎲 더보기', skinLbl: '모양', skinRetro: '레트로', skinModern: '모던', skinClassic: '클래식', skinContrast: '고대비', play: '▶ 플레이', navAsia: '🀄 한국·일본', navCards: '♠ 카드', navSimple: '🧩 간단', pillCards: '♠ 카드 게임 TOP 10', pillSimple: '🧩 간단한 게임 TOP 10', langLbl: '언어', themeLbl: '다크 / 라이트', bigLbl: '큰 글씨', back: '← 전체 게임' },
    zh: { goalLbl: '目标', stepsLbl: '玩法', detailLbl: '更多细节（英文）', more: '更多经典', moreSub: '国际跳棋、曼卡拉、纸牌接龙、益智与记忆游戏——轻松的单人或双人游戏。', pillMore: '🎲 更多经典', navMore: '🎲 更多', skinLbl: '外观', skinRetro: '复古', skinModern: '现代', skinClassic: '经典', skinContrast: '高对比度', play: '▶ 开始', navAsia: '🀄 日韩', navCards: '♠ 纸牌', navSimple: '🧩 简单', pillCards: '♠ 纸牌游戏 TOP10', pillSimple: '🧩 简单游戏 TOP10', langLbl: '语言', themeLbl: '深色 / 浅色', bigLbl: '大字体', back: '← 全部游戏' },
  };
  Object.keys(EXTRA).forEach(l => { T[l] = Object.assign({}, EXTRA[l], T[l]); });
  const TAGS = {
    fr: { '1 player': '1 joueur', '1–2 players': '1–2 joueurs', '2–4 players': '2–4 joueurs', '3–4 players': '3–4 joueurs', '4 players': '4 joueurs', arcade: 'arcade', logic: 'logique', memory: 'mémoire', partners: 'en équipe', puzzle: 'casse-tête', 'vs 3 bots': 'contre 3 robots', 'vs 3 computers': 'contre 3 ordinateurs', 'vs computer': 'contre l’ordinateur', 'vs dealer': 'contre le croupier' },
    de: { '1 player': '1 Spieler', '1–2 players': '1–2 Spieler', '2–4 players': '2–4 Spieler', '3–4 players': '3–4 Spieler', '4 players': '4 Spieler', arcade: 'Arcade', logic: 'Logik', memory: 'Gedächtnis', partners: 'im Team', puzzle: 'Rätsel', 'vs 3 bots': 'gegen 3 Bots', 'vs 3 computers': 'gegen 3 Computer', 'vs computer': 'gegen den Computer', 'vs dealer': 'gegen den Geber' },
    ja: { '1 player': '1人', '1–2 players': '1〜2人', '2–4 players': '2〜4人', '3–4 players': '3〜4人', '4 players': '4人', arcade: 'アーケード', logic: '論理', memory: '記憶', partners: 'ペア戦', puzzle: 'パズル', 'vs 3 bots': 'CPU 3人と対戦', 'vs 3 computers': 'CPU 3人と対戦', 'vs computer': 'コンピューターと対戦', 'vs dealer': 'ディーラーと対戦' },
    ko: { '1 player': '1인', '1–2 players': '1~2인', '2–4 players': '2~4인', '3–4 players': '3~4인', '4 players': '4인', arcade: '아케이드', logic: '논리', memory: '기억력', partners: '파트너전', puzzle: '퍼즐', 'vs 3 bots': '봇 3명과 대결', 'vs 3 computers': '컴퓨터 3명과 대결', 'vs computer': '컴퓨터와 대결', 'vs dealer': '딜러와 대결' },
    zh: { '1 player': '单人', '1–2 players': '1–2人', '2–4 players': '2–4人', '3–4 players': '3–4人', '4 players': '4人', arcade: '街机', logic: '逻辑', memory: '记忆', partners: '搭档', puzzle: '益智', 'vs 3 bots': '对战3个机器人', 'vs 3 computers': '对战3个电脑', 'vs computer': '对战电脑', 'vs dealer': '对战庄家' },
  };
  const NAMES_FD = {
    mahjong: ['Mah-jong solitaire', 'Mahjong Solitär'], shisen: ['Shisen-Sho', 'Shisen-Sho'], gostop: ['Go-Stop (Matgo)', 'Go-Stop (Matgo)'], omok: ['Gomoku (Omok)', 'Gomoku (Omok)'], baduk: ['Go (Baduk)', 'Go (Baduk)'],
    nonogram: ['Nonogramme (Picross)', 'Nonogramm (Picross)'], sevens: ['Les Sept (Sevens)', 'Sevens (Siebener-Reihe)'], oldmaid: ['Vieux Garçon (Old Maid)', 'Schwarzer Peter'], daifugo: ['Daifugō (Président)', 'Daifugō (Präsident)'], yut: ['Yut Nori', 'Yut Nori'],
    checkers: ['Dames (jeu de dames)', 'Dame (Checkers)'], mancala: ['Mancala (Kalah)', 'Mancala (Kalaha)'], pegsolitaire: ['Solitaire à pions', 'Steckhalma (Solitär)'],
    klondike: ['Solitaire', 'Solitär'], spider: ['Solitaire Araignée', 'Spider-Solitär'], freecell: ['FreeCell', 'FreeCell'], hearts: ['Cœurs (Hearts)', 'Hearts (Herzspiel)'], spades: ['Pique (Spades)', 'Spades (Pik)'],
    blackjack: ['Blackjack', 'Blackjack'], crazy8: ['Huit américain', 'Mau-Mau (Crazy Eights)'], gofish: ['Pêche (Go Fish)', 'Fischen (Go Fish)'], holdem: ['Texas Hold’em', 'Texas Hold’em'], gin: ['Gin-rummy', 'Gin Rommé'],
    '2048': ['2048', '2048'], minesweeper: ['Démineur', 'Minesweeper (Minensucher)'], snake: ['Snake (Serpent)', 'Snake (Schlange)'], sudoku: ['Sudoku', 'Sudoku'], tetris: ['Tetris', 'Tetris'],
    connect4: ['Puissance 4', 'Vier gewinnt'], tictactoe: ['Morpion (3 en ligne)', 'Tic-Tac-Toe'], memory: ['Memory (paires)', 'Memory'], breakout: ['Casse-briques', 'Breakout (Ziegelbrecher)'], reversi: ['Reversi (Othello)', 'Reversi (Othello)'],
  };
  const BLURB_FD = {
    mahjong: ['Retirez les paires de tuiles libres pour vider la célèbre tortue.', 'Entfernen Sie freie Steinpaare und räumen Sie die klassische Schildkröte ab.'],
    shisen: ['Reliez deux tuiles identiques par un chemin à deux virages au plus.', 'Verbinden Sie gleiche Steine mit einer Linie mit höchstens zwei Knicken.'],
    gostop: ['Le jeu de Hwatu préféré des Coréens, à deux. Marquez, puis dites Go ou Stop.', 'Koreas beliebtes Hwatu-Spiel für zwei. Punkte sammeln, dann „Go“ oder „Stop“ sagen.'],
    omok: ['Alignez cinq pierres avant votre adversaire.', 'Bringen Sie als Erster fünf Steine in eine Reihe.'],
    baduk: ['Le jeu de territoire millénaire sur un plateau de 9×9 ou 13×13.', 'Das uralte Gebietsspiel auf einem 9×9- oder 13×13-Brett.'],
    nonogram: ['Suivez les indices chiffrés pour révéler une image cachée.', 'Mit den Zahlenhinweisen ein verstecktes Bild aufdecken.'],
    sevens: ['Construisez chaque couleur à partir des 7. Trop de passes et vous êtes éliminé.', 'Bauen Sie jede Farbe von den Siebenen aus auf. Zu oft passen und Sie scheiden aus.'],
    oldmaid: ['Formez des paires et défaussez — ne gardez pas le Joker !', 'Paare ablegen — und nicht auf dem Joker sitzen bleiben!'],
    daifugo: ['Posez vos cartes avec des combinaisons plus fortes. Coupe des 8 et révolution inclus.', 'Werden Sie Ihre Karten mit stärkeren Zügen los. Mit 8er-Schnitt und Revolution.'],
    yut: ['Lancez les bâtons et menez quatre pions à l’arrivée. Capturer permet de rejouer.', 'Würfeln Sie mit den Stäben und bringen Sie vier Figuren ins Ziel. Schlagen gibt einen Extrawurf.'],
    checkers: ['Sautez et capturez, atteignez le bord opposé pour devenir dame. La prise est obligatoire.', 'Springen und schlagen, am Ende wird der Stein zur Dame. Schlagen ist Pflicht.'], mancala: ['Semez les graines autour du plateau et gardez-en le plus dans votre réserve.', 'Säen Sie Steine rund um das Brett und sammeln Sie die meisten in Ihrem Speicher.'], pegsolitaire: ['Sautez par-dessus les pions jusqu’à n’en laisser qu’un.', 'Springen Sie über Steine, bis nur einer übrig bleibt.'],
    klondike: ['Le solitaire classique. Construisez quatre piles de l’As au Roi.', 'Der klassische Klondike. Vier Ablagestapel vom Ass bis zum König aufbauen.'],
    spider: ['Formez huit suites du Roi à l’As — en 1, 2 ou 4 couleurs.', 'Räumen Sie acht Reihen vom König bis zum Ass — mit 1, 2 oder 4 Farben.'],
    freecell: ['Toutes les cartes sont visibles. Réfléchissez et utilisez vos quatre cases libres.', 'Alle Karten liegen offen. Vorausdenken und die vier freien Zellen nutzen.'],
    hearts: ['Évitez les cœurs et la dame de pique — ou tentez le grand chelem.', 'Vermeiden Sie Herzen und die Pik-Dame — oder schießen Sie den Mond.'],
    spades: ['Annoncez vos plis et faites équipe avec le Nord contre l’Est et l’Ouest.', 'Sagen Sie Ihre Stiche an und spielen Sie mit Nord gegen Ost und West.'],
    blackjack: ['Battez le croupier en visant 21. Tirez, restez, doublez ou séparez.', 'Schlagen Sie den Geber mit 21. Karte, halten, verdoppeln oder teilen.'],
    crazy8: ['Jouez même couleur ou même valeur ; les huit sont jokers. Le premier sans cartes gagne.', 'Farbe oder Wert bedienen, Achter sind Joker. Wer zuerst keine Karten hat, gewinnt.'],
    gofish: ['Demandez des valeurs, collectez des familles de quatre. À la pêche !', 'Nach Werten fragen, Vierlinge sammeln. Ab zum Angeln!'],
    holdem: ['Un tournoi de poker sans limite contre trois robots.', 'Ein No-Limit-Pokerturnier gegen drei Bots.'],
    gin: ['Formez des combinaisons, frappez avec 10 points ou moins — ou faites gin.', 'Bilden Sie Kombinationen, klopfen Sie mit höchstens 10 Restpunkten — oder gehen Sie Gin.'],
    '2048': ['Faites glisser et fusionnez les tuiles jusqu’à 2048.', 'Kacheln verschieben und verschmelzen, bis 2048 erreicht ist.'],
    minesweeper: ['Dégagez le terrain sans toucher une mine.', 'Räumen Sie das Feld, ohne auf eine Mine zu treten.'],
    snake: ['Mangez, grandissez, et ne vous mordez pas la queue.', 'Fressen, wachsen — und nicht in den eigenen Schwanz beißen.'],
    sudoku: ['Remplissez la grille : chaque ligne, colonne et bloc contient 1 à 9.', 'Füllen Sie das Gitter: In jeder Zeile, Spalte und Box steht 1–9.'],
    tetris: ['Empilez les blocs qui tombent et complétez des lignes.', 'Fallende Blöcke stapeln und Reihen auflösen.'],
    connect4: ['Alignez quatre jetons avant votre adversaire.', 'Bringen Sie vier Steine in eine Reihe, bevor es der Gegner tut.'],
    tictactoe: ['Le classique. Saurez-vous battre l’imbattable ?', 'Der Klassiker. Können Sie den Unschlagbaren schlagen?'],
    memory: ['Retournez les cartes et trouvez toutes les paires.', 'Karten aufdecken und alle Paare finden.'],
    breakout: ['Faites rebondir la balle, cassez les briques, gardez-la en jeu.', 'Ball abprallen lassen, Steine zerschlagen, den Ball im Spiel halten.'],
    reversi: ['Encadrez les pions adverses pour les retourner. Règles de l’Othello.', 'Schließen Sie gegnerische Steine ein, um sie umzudrehen. Othello-Regeln.'],
  };

  // names (all languages) for games that have no inline ja/ko fields + Chinese for everything
  const NAMES = {
    klondike: ['ソリティア', '클론다이크 솔리테어', '接龙纸牌'], spider: ['スパイダー', '스파이더 솔리테어', '蜘蛛纸牌'], freecell: ['フリーセル', '프리셀', '空当接龙'], hearts: ['ハーツ', '하트', '红心大战'], spades: ['スペード', '스페이드', '黑桃牌'],
    blackjack: ['ブラックジャック', '블랙잭', '二十一点'], crazy8: ['クレイジーエイト', '크레이지 에이트', '疯狂八'], gofish: ['ゴーフィッシュ', '고 피시', '钓鱼牌'], holdem: ['テキサスホールデム', '텍사스 홀덤', '德州扑克'], gin: ['ジンラミー', '진 러미', '金拉米'],
    '2048': ['2048', '2048', '2048'], minesweeper: ['マインスイーパー', '지뢰 찾기', '扫雷'], snake: ['スネーク', '스네이크', '贪吃蛇'], sudoku: ['ナンプレ (数独)', '스도쿠', '数独'], tetris: ['テトリス', '테트리스', '俄罗斯方块'],
    connect4: ['四目並べ', '커넥트 포', '四子棋'], tictactoe: ['三目並べ', '틱택토', '井字棋'], memory: ['神経衰弱', '카드 짝 맞추기', '记忆翻牌'], breakout: ['ブロック崩し', '벽돌 깨기', '打砖块'], reversi: ['リバーシ', '오델로', '黑白棋'],
    checkers: [null, null, '国际跳棋'], mancala: [null, null, '曼卡拉'], pegsolitaire: [null, null, '孔明棋'], mahjong: [null, null, '麻将接龙'], shisen: [null, null, '四川省 (连连看)'], gostop: [null, null, '花斗 (高止)'], omok: [null, null, '五子棋'], baduk: [null, null, '围棋'], nonogram: [null, null, '数织'], sevens: [null, null, '排七'], oldmaid: [null, null, '抽乌龟'], daifugo: [null, null, '大富豪'], yut: [null, null, '尤茨游戏 (윷놀이)'],
  };
  const ZH_BLURB = {
    checkers: '跳吃对方棋子，走到底线升为王。能吃子时必须吃子。', mancala: '沿棋盘播撒种子，把最多的种子收进自己的仓。', pegsolitaire: '互相跳过棋子并吃掉，直到只剩一颗。',
    mahjong: '两两消除相同的自由牌，清空整个龟形牌阵。', shisen: '用不超过两次转弯的线连接相同的牌。', gostop: '韩国人最爱的花牌双人玩法，得分后选择“Go”或“Stop”。', omok: '先连成五子者获胜。', baduk: '9路或13路棋盘上的古老围棋。', nonogram: '根据数字提示还原隐藏的图案。',
    sevens: '从7开始向两边接牌，过牌太多就出局。', oldmaid: '成对弃牌，别让鬼牌留在手里。', daifugo: '用更大的牌出完手牌。含8切与革命。', yut: '投掷木棍，让四个棋子先回家。吃子可再投。',
  };
  const NAMEIDX = { ja: 0, ko: 1, zh: 2 };
  const getLang = () => { try { const q = new URLSearchParams(location.search).get('lang'); if (q && LANGS.includes(q)) { store.set('lang', q); } } catch (e) { /* ignore */ } const l = store.get('lang', null); if (LANGS.includes(l)) return l; const n = ((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase(); return LANGS.includes(n) ? n : 'en'; };
  const gtag = g => { const l = getLang(); const base = String(g.tag || '').split(' · ')[0]; return (TAGS[l] && TAGS[l][base]) || base; };
  const tr = k => (T[getLang()] || T.en)[k] || T.en[k];
  const gname = g => { const l = getLang(); if (l === 'en') return g.name; if (XN[l]) return XN[l][g.id] || g.name; if (g.n && g.n[l]) return g.n[l]; if (l === 'fr' || l === 'de') return (NAMES_FD[g.id] || [])[l === 'fr' ? 0 : 1] || g.name; return (l === 'ja' && g.ja) || (l === 'ko' && g.ko) || (NAMES[g.id] && NAMES[g.id][NAMEIDX[l]]) || g.name; };
  const gblurb = g => { const l = getLang(); if (XB[l]) return XB[l][g.id] || g.blurb; if (g.b && g.b[l]) return g.b[l]; if (l === 'fr' || l === 'de') return (BLURB_FD[g.id] || [])[l === 'fr' ? 0 : 1] || g.blurb; return (l === 'ja' && g.jaBlurb) || (l === 'ko' && g.koBlurb) || (l === 'zh' && ZH_BLURB[g.id]) || g.blurb; };
  // shared in-game labels (score bars, statistics, option names); anything not listed stays English
  const WORDS = {
    fr: { Moves: 'Coups', Score: 'Score', Best: 'Record', 'Your cards': 'Vos cartes', Tiles: 'Tuiles', Pairs: 'Paires', Level: 'Niveau', Hints: 'Indices', Computer: 'Ordinateur', You: 'Vous', Total: 'Total', Time: 'Temps', Wins: 'Victoires', Losses: 'Défaites', Draws: 'Nuls', Played: 'Parties', Won: 'Gagnées', 'Win rate': 'Taux de victoire', Streak: 'Série', 'Best streak': 'Meilleure série', Games: 'Parties', Reset: 'Réinitialiser', 'Statistics reset': 'Statistiques réinitialisées', Opponent: 'Adversaire', Lines: 'Lignes', Mines: 'Mines', Lives: 'Vies', Hand: 'Main', Chips: 'Jetons', Deck: 'Pioche', Difficulty: 'Difficulté', Size: 'Taille', 'Your score': 'Votre score', Them: 'Eux', Us: 'Nous', Passes: 'Passes', Shuffles: 'Mélanges', Filled: 'Rempli', Bankroll: 'Capital', Strength: 'Force', 'Free cells': 'Cases libres', 'Deals left': 'Donnes restantes', Stock: 'Pioche', Pegs: 'Pions', Round: 'Manche', Longest: 'Record', Speed: 'Vitesse', Discs: 'Disques', Board: 'Plateau', Boxes: 'Cases', Draw: 'Piocher', 'Lights on': 'Lumières allumées', 'Best possible': 'Minimum possible', 'Turn-overs': 'Retournements', 'Enemy ships left': 'Navires ennemis', 'Your ships left': 'Vos navires' },
    de: { Moves: 'Züge', Score: 'Punkte', Best: 'Rekord', 'Your cards': 'Ihre Karten', Tiles: 'Steine', Pairs: 'Paare', Level: 'Stufe', Hints: 'Tipps', Computer: 'Computer', You: 'Sie', Total: 'Gesamt', Time: 'Zeit', Wins: 'Siege', Losses: 'Niederlagen', Draws: 'Remis', Played: 'Gespielt', Won: 'Gewonnen', 'Win rate': 'Siegquote', Streak: 'Serie', 'Best streak': 'Beste Serie', Games: 'Spiele', Reset: 'Zurücksetzen', 'Statistics reset': 'Statistik zurückgesetzt', Opponent: 'Gegner', Lines: 'Reihen', Mines: 'Minen', Lives: 'Leben', Hand: 'Hand', Chips: 'Chips', Deck: 'Stapel', Difficulty: 'Schwierigkeit', Size: 'Größe', 'Your score': 'Ihre Punkte', Them: 'Die anderen', Us: 'Wir', Passes: 'Passen', Shuffles: 'Mischen', Filled: 'Gefüllt', Bankroll: 'Kapital', Strength: 'Stärke', 'Free cells': 'Freie Zellen', 'Deals left': 'Austeilen übrig', Stock: 'Stapel', Pegs: 'Steine', Round: 'Runde', Longest: 'Rekord', Speed: 'Tempo', Discs: 'Scheiben', Board: 'Brett', Boxes: 'Kästchen', Draw: 'Ziehen', 'Lights on': 'Lichter an', 'Best possible': 'Minimum', 'Turn-overs': 'Umdrehen', 'Enemy ships left': 'Feindliche Schiffe', 'Your ships left': 'Ihre Schiffe' },
    ja: { Moves: '手数', Score: 'スコア', Best: 'ベスト', 'Your cards': '手札', Tiles: '牌', Pairs: 'ペア', Level: 'レベル', Hints: 'ヒント', Computer: 'コンピューター', You: 'あなた', Total: '合計', Time: '時間', Wins: '勝ち', Losses: '負け', Draws: '引き分け', Played: '対戦数', Won: '勝利', 'Win rate': '勝率', Streak: '連勝', 'Best streak': '最高連勝', Games: 'ゲーム数', Reset: 'リセット', 'Statistics reset': '成績をリセットしました', Opponent: '対戦相手', Lines: 'ライン', Mines: '地雷', Lives: 'ライフ', Hand: '手札', Chips: 'チップ', Deck: '山札', Difficulty: '難易度', Size: 'サイズ', 'Your score': 'あなたの得点', Passes: 'パス', Strength: '強さ', Stock: '山札', Pegs: '駒', Round: 'ラウンド', Longest: '最長', Speed: '速さ', Discs: '円盤', Board: '盤', Boxes: '箱', Draw: '引く', 'Lights on': '点灯中', 'Best possible': '最少手数', 'Turn-overs': '山札の返し', 'Enemy ships left': '敵の艦', 'Your ships left': '味方の艦' },
    ko: { Moves: '이동', Score: '점수', Best: '최고', 'Your cards': '내 카드', Tiles: '패', Pairs: '짝', Level: '레벨', Hints: '힌트', Computer: '컴퓨터', You: '나', Total: '합계', Time: '시간', Wins: '승', Losses: '패', Draws: '무', Played: '플레이', Won: '승리', 'Win rate': '승률', Streak: '연승', 'Best streak': '최고 연승', Games: '게임 수', Reset: '초기화', 'Statistics reset': '기록을 초기화했어요', Opponent: '상대', Lines: '줄', Mines: '지뢰', Lives: '목숨', Hand: '손패', Chips: '칩', Deck: '덱', Difficulty: '난이도', Size: '크기', 'Your score': '내 점수', Passes: '패스', Strength: '실력', Stock: '덱', Pegs: '말', Round: '라운드', Longest: '최장', Speed: '속도', Discs: '원반', Board: '판', Boxes: '상자', Draw: '뽑기', 'Lights on': '켜진 불', 'Best possible': '최소 횟수', 'Turn-overs': '다시 뒤집기', 'Enemy ships left': '적 함선', 'Your ships left': '내 함선' },
    zh: { Moves: '步数', Score: '得分', Best: '最佳', 'Your cards': '你的牌', Tiles: '牌', Pairs: '对', Level: '等级', Hints: '提示', Computer: '电脑', You: '你', Total: '总计', Time: '时间', Wins: '胜', Losses: '负', Draws: '平', Played: '已玩', Won: '获胜', 'Win rate': '胜率', Streak: '连胜', 'Best streak': '最长连胜', Games: '局数', Reset: '重置', 'Statistics reset': '统计已重置', Opponent: '对手', Lines: '行数', Mines: '地雷', Lives: '生命', Hand: '手牌', Chips: '筹码', Deck: '牌堆', Difficulty: '难度', Size: '大小', 'Your score': '你的得分', Passes: '过牌', Strength: '强度', Stock: '牌堆', Pegs: '棋子', Round: '回合', Longest: '最长', Speed: '速度', Discs: '圆盘', Board: '棋盘', Boxes: '方格', Draw: '摸牌', 'Lights on': '亮着的灯', 'Best possible': '最少步数', 'Turn-overs': '翻牌次数', 'Enemy ships left': '敌舰', 'Your ships left': '我方舰' },
  };
  const lab = w => {
    const m = WORDS[getLang()]; if (!m) return w; if (m[w]) return m[w];
    const a = String(w).match(/^(.*?)( [—·] )(.*)$/); if (a) return lab(a[1]) + a[2] + lab(a[3]);
    const b = String(w).match(/^(.*?) \((easy|medium|hard)\)$/); if (b) return lab(b[1]) + ' (' + lab(b[2]) + ')';
    return w;
  };
  // extra languages (Spanish, Hindi, Arabic) live in js/lang/*.js (loaded before this file)
  const XN = {}, XB = {}, LANGNAME = { en: 'English', zh: '中文', fr: 'Français', de: 'Deutsch', ja: '日本語', ko: '한국어' };
  Object.keys(window.SEL_X || {}).forEach(l => { const x = window.SEL_X[l]; T[l] = x.T; WORDS[l] = x.WORDS; TAGS[l] = x.TAGS; XN[l] = x.N; XB[l] = x.B; LANGNAME[l] = x.name; });

  // shared difficulty words (used in every game's option labels) and daily-challenge texts
  const DIFFW = {
    en: { Easy: 'Easy', Medium: 'Medium', Hard: 'Hard', Normal: 'Normal', Strong: 'Strong', Smart: 'Smart', Slow: 'Slow', Fast: 'Fast', Difficulty: 'Difficulty', Opponent: 'Opponent', 'Two players': 'Two players' },
    fr: { Easy: 'Facile', Medium: 'Moyen', Hard: 'Difficile', Normal: 'Normal', Strong: 'Fort', Smart: 'Malin', Slow: 'Lent', Fast: 'Rapide', Difficulty: 'Difficulté', Opponent: 'Adversaire', 'Two players': 'Deux joueurs', 'hard (unbeatable)': 'difficile (imbattable)' },
    de: { Easy: 'Leicht', Medium: 'Mittel', Hard: 'Schwer', Normal: 'Normal', Strong: 'Stark', Smart: 'Clever', Slow: 'Langsam', Fast: 'Schnell', Difficulty: 'Schwierigkeit', Opponent: 'Gegner', 'Two players': 'Zwei Spieler', 'hard (unbeatable)': 'schwer (unschlagbar)' },
    ja: { Easy: '易しい', Medium: 'ふつう', Hard: '難しい', Normal: 'ふつう', Strong: '強い', Smart: '賢い', Slow: '遅い', Fast: '速い', Difficulty: '難易度', Opponent: '相手', 'Two players': '二人用', 'hard (unbeatable)': '難しい(無敵)' },
    ko: { Easy: '쉬움', Medium: '보통', Hard: '어려움', Normal: '보통', Strong: '강함', Smart: '똑똑함', Slow: '느림', Fast: '빠름', Difficulty: '난이도', Opponent: '상대', 'Two players': '2인 플레이', 'hard (unbeatable)': '어려움(무적)' },
    zh: { Easy: '简单', Medium: '中等', Hard: '困难', Normal: '普通', Strong: '强', Smart: '聪明', Slow: '慢', Fast: '快', Difficulty: '难度', Opponent: '对手', 'Two players': '双人', 'hard (unbeatable)': '困难（不可战胜）' },
    es: { Easy: 'Fácil', Medium: 'Medio', Hard: 'Difícil', Normal: 'Normal', Strong: 'Fuerte', Smart: 'Inteligente', Slow: 'Lento', Fast: 'Rápido', Difficulty: 'Dificultad', Opponent: 'Rival', 'Two players': 'Dos jugadores', 'hard (unbeatable)': 'difícil (imbatible)' },
    hi: { Easy: 'आसान', Medium: 'मध्यम', Hard: 'कठिन', Normal: 'सामान्य', Strong: 'मज़बूत', Smart: 'चतुर', Slow: 'धीमा', Fast: 'तेज़', Difficulty: 'कठिनाई', Opponent: 'प्रतिद्वंद्वी', 'Two players': 'दो खिलाड़ी', 'hard (unbeatable)': 'कठिन (अजेय)' },
    ar: { Easy: 'سهل', Medium: 'متوسط', Hard: 'صعب', Normal: 'عادي', Strong: 'قوي', Smart: 'ذكي', Slow: 'بطيء', Fast: 'سريع', Difficulty: 'الصعوبة', Opponent: 'الخصم', 'Two players': 'لاعبان', 'hard (unbeatable)': 'صعب (لا يُهزم)' },
  };
  const DAILYT = {
    en: { daily: 'Daily challenge', dailySub: 'The same deal for everyone today. Finish it and keep your streak going.', dailyPlay: '▶ Play today’s challenge', dailyBtn: '📅 Daily challenge', dailyOff: '← Normal game', dailyBanner: 'Daily challenge · same deal for everyone today', dailyDone: 'Daily challenge complete!', streakLbl: 'day streak', doneToday: '✓ done today', notYet: 'not played yet', moreDaily: 'More daily games' },
    fr: { daily: 'Défi du jour', dailySub: 'La même donne pour tous aujourd’hui. Terminez-la et gardez votre série.', dailyPlay: '▶ Jouer le défi du jour', dailyBtn: '📅 Défi du jour', dailyOff: '← Partie normale', dailyBanner: 'Défi du jour · la même donne pour tous aujourd’hui', dailyDone: 'Défi du jour réussi !', streakLbl: 'jours de suite', doneToday: '✓ fait aujourd’hui', notYet: 'pas encore joué', moreDaily: 'Autres jeux du jour' },
    de: { daily: 'Tagesaufgabe', dailySub: 'Heute für alle dasselbe Spiel. Schaffe es und halte deine Serie am Laufen.', dailyPlay: '▶ Heutige Aufgabe spielen', dailyBtn: '📅 Tagesaufgabe', dailyOff: '← Normales Spiel', dailyBanner: 'Tagesaufgabe · heute für alle dasselbe Spiel', dailyDone: 'Tagesaufgabe geschafft!', streakLbl: 'Tage in Folge', doneToday: '✓ heute erledigt', notYet: 'noch nicht gespielt', moreDaily: 'Weitere Tagesspiele' },
    ja: { daily: '今日のチャレンジ', dailySub: '今日は全員が同じ配置です。クリアして連続記録を伸ばしましょう。', dailyPlay: '▶ 今日のチャレンジを遊ぶ', dailyBtn: '📅 今日のチャレンジ', dailyOff: '← 通常のゲーム', dailyBanner: '今日のチャレンジ · 今日は全員が同じ配置', dailyDone: '今日のチャレンジ達成！', streakLbl: '日連続', doneToday: '✓ 今日はクリア済み', notYet: 'まだ遊んでいません', moreDaily: 'ほかの今日のゲーム' },
    ko: { daily: '오늘의 도전', dailySub: '오늘은 모두가 같은 판입니다. 완료하고 연속 기록을 이어가세요.', dailyPlay: '▶ 오늘의 도전 하기', dailyBtn: '📅 오늘의 도전', dailyOff: '← 일반 게임', dailyBanner: '오늘의 도전 · 오늘은 모두 같은 판', dailyDone: '오늘의 도전 완료!', streakLbl: '일 연속', doneToday: '✓ 오늘 완료', notYet: '아직 안 함', moreDaily: '다른 오늘의 게임' },
    zh: { daily: '每日挑战', dailySub: '今天所有人玩同一局。完成它，保持连续记录。', dailyPlay: '▶ 玩今天的挑战', dailyBtn: '📅 每日挑战', dailyOff: '← 普通游戏', dailyBanner: '每日挑战 · 今天所有人同一局', dailyDone: '每日挑战完成！', streakLbl: '天连续', doneToday: '✓ 今天已完成', notYet: '今天还没玩', moreDaily: '更多每日游戏' },
    es: { daily: 'Reto diario', dailySub: 'La misma partida para todos hoy. Complétala y mantén tu racha.', dailyPlay: '▶ Jugar el reto de hoy', dailyBtn: '📅 Reto diario', dailyOff: '← Partida normal', dailyBanner: 'Reto diario · la misma partida para todos hoy', dailyDone: '¡Reto diario completado!', streakLbl: 'días seguidos', doneToday: '✓ hecho hoy', notYet: 'aún sin jugar', moreDaily: 'Más juegos diarios' },
    hi: { daily: 'रोज़ की चुनौती', dailySub: 'आज सबके लिए एक ही खेल है। इसे पूरा करें और अपनी लगातार कड़ी बनाए रखें।', dailyPlay: '▶ आज की चुनौती खेलें', dailyBtn: '📅 रोज़ की चुनौती', dailyOff: '← सामान्य खेल', dailyBanner: 'रोज़ की चुनौती · आज सबके लिए एक ही खेल', dailyDone: 'रोज़ की चुनौती पूरी!', streakLbl: 'दिन लगातार', doneToday: '✓ आज पूरा हुआ', notYet: 'अभी खेला नहीं', moreDaily: 'और रोज़ के खेल' },
    ar: { daily: 'تحدي اليوم', dailySub: 'اللعبة نفسها للجميع اليوم. أكملها واحتفظ بسلسلتك.', dailyPlay: '▶ العب تحدي اليوم', dailyBtn: '📅 تحدي اليوم', dailyOff: '← لعبة عادية', dailyBanner: 'تحدي اليوم · اللعبة نفسها للجميع اليوم', dailyDone: 'اكتمل تحدي اليوم!', streakLbl: 'أيام متتالية', doneToday: '✓ تم اليوم', notYet: 'لم تُلعب بعد', moreDaily: 'المزيد من ألعاب اليوم' },
  };
  Object.keys(DAILYT).forEach(l => { Object.assign(T[l] || (T[l] = {}), DAILYT[l]); const w = WORDS[l] || (WORDS[l] = {}); Object.assign(w, DIFFW[l]); Object.keys(DIFFW[l]).forEach(k => { w[k.charAt(0).toLowerCase() + k.slice(1)] = DIFFW[l][k].charAt(0).toLowerCase() + DIFFW[l][k].slice(1); }); });

  // ---- daily challenge: same shuffle for everybody on a given UTC day ----
  const DAILY = ['klondike', 'spider', 'freecell', 'pyramid', 'tripeaks', '2048', 'minesweeper', 'sudoku', 'nonogram', 'sliding', 'lightsout', 'memory', 'mahjong', 'shisen', 'snake', 'tetris'];
  const DAILY_OPT = { sudoku: { lv: 'medium' }, tetris: { lv: 'medium' }, lightsout: { lv: '6' } };
  const todayStr = () => window.__today || new Date().toISOString().slice(0, 10);
  const hashStr = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const dailyDays = () => { const d = store.get('daily', null); return (d && d.days) || {}; };
  const dailyDone = gid => (dailyDays()[todayStr()] || []).includes(gid);
  const dayFmt = d => d.toISOString().slice(0, 10);
  function dailyStreak() {
    const d = dailyDays(); let t = new Date(todayStr() + 'T00:00:00Z'); if (!(d[dayFmt(t)] || []).length) t = new Date(t - 864e5);
    let n = 0; while ((d[dayFmt(t)] || []).length) { n++; t = new Date(t - 864e5); } return n;
  }
  function markDaily(gid) { const d = dailyDays(), k = todayStr(); d[k] = d[k] || []; if (!d[k].includes(gid)) d[k].push(gid); store.set('daily', { days: d }); }
  const dailyPick = () => DAILY[hashStr('pick' + todayStr()) % DAILY.length];
  function initBig() {
    const apply = on => { if (on) document.documentElement.dataset.big = '1'; else delete document.documentElement.dataset.big; };
    apply(!!store.get('big', false));
    const b = $('#bigBtn');
    if (b) { b.addEventListener('click', () => { const on = !document.documentElement.dataset.big; apply(on); store.set('big', on); b.setAttribute('aria-pressed', on); }); b.setAttribute('aria-pressed', !!document.documentElement.dataset.big); }
  }
  function initSkin() {
    const th = $('#themeBtn'); if (!th) return;
    const cur = document.documentElement.dataset.skin || 'retro';
    const sel = el('select', { id: 'skinSel', class: 'icon-btn langsel', 'aria-label': tr('skinLbl'), title: tr('skinLbl') });
    [['retro', 'skinRetro'], ['modern', 'skinModern'], ['classic', 'skinClassic'], ['contrast', 'skinContrast']].forEach(([v, k]) => sel.append(el('option', { value: v, text: tr(k) })));
    sel.value = cur; sel.addEventListener('change', () => { store.set('skin', sel.value); location.reload(); });
    th.before(sel);
    // phones hide the header picker, so the home page footer carries a labelled copy
    const foot = $('.site-foot');
    if (foot) { const s2 = sel.cloneNode(true); s2.id = 'skinSel2'; s2.value = cur; s2.addEventListener('change', () => { store.set('skin', s2.value); location.reload(); }); foot.after(el('p', { class: 'skinrow' }, el('label', null, tr('skinLbl') + ': ', s2))); }
  }
  function initLang(after) {
    const b = $('#langBtn'); const names = LANGNAME;
    document.documentElement.lang = getLang(); document.documentElement.dir = getLang() === 'ar' ? 'rtl' : 'ltr';
    if (!b) return;
    // a labelled drop-down is easier for everyone than a button that cycles through six languages
    const sel = el('select', { id: 'langSel', class: 'icon-btn langsel', 'aria-label': tr('langLbl'), title: tr('langLbl') });
    LANGS.forEach(l => sel.append(el('option', { value: l, text: names[l] })));
    sel.value = getLang();
    sel.addEventListener('change', () => { store.set('lang', sel.value); location.reload(); });
    b.replaceWith(sel);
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
    (opts.buttons || [{ text: tr('close') }]).forEach(b => {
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
    document.title = gname(game) + ' — Sleikurinn er leikurinn';
    $('#gameTitle').textContent = game.icon + ' ' + gname(game);
    $('#newBtn').textContent = tr('newGame'); $('#rulesBtn').textContent = tr('rules'); $('#statsBtn').textContent = tr('stats'); $('#undoBtn').textContent = tr('undo'); $('.logo span:last-child').textContent = tr('back');

    let newFn = null, undoFn = null, rulesHtml = '<p>No rules written yet.</p>';
    const st = $('#st'), rt = $('#rt'), undoBtn = $('#undoBtn');
    const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const clock = { t0: 0, acc: 0, running: false, iv: null, el: null };
    const optVals = store.get('opt.' + id, {});
    const defs = {}, isDaily = DAILY.includes(id) && new URLSearchParams(location.search).get('daily') === '1';
    const dailyDef = key => (DAILY_OPT[id] && DAILY_OPT[id][key] != null) ? DAILY_OPT[id][key] : defs[key];
    let rng = null; const dailySeed = () => { rng = mulberry(hashStr(todayStr() + id)); };
    if (isDaily) { dailySeed(); Math.random = () => rng(); }
    if (DAILY.includes(id)) {
      $('#newBtn').after(el('a', { class: 'btn', id: 'dailyBtn', href: 'play.html?g=' + id + (isDaily ? '' : '&daily=1'), text: isDaily ? tr('dailyOff') : tr('dailyBtn') }));
      if (isDaily) $('#opts').before(el('div', { class: 'daily-banner', id: 'dailyBanner', text: '📅 ' + tr('dailyBanner') + ' · ' + todayStr() }));
    }

    // ---- adaptive difficulty: win twice in a row -> up one level; a loss -> down one level ----
    const autoLadders = {};
    const levelIdx = key => { const a = autoLadders[key]; const n = a.ladder.length; const v = store.get('lvl.' + id + '.' + key, null); return v == null ? Math.floor((n - 1) / 2) : clamp(v, 0, n - 1); };
    const refreshAuto = key => { const a = autoLadders[key]; if (!a || !a.sel) return; const o = [...a.sel.options].find(x => x.value === 'auto'); if (o) o.textContent = tr('auto') + ' · ' + tr('autoNow') + ': ' + lab(a.labels[a.ladder[levelIdx(key)]]); };
    function adapt(won) {
      Object.keys(autoLadders).forEach(key => {
        if (optVals[key] !== 'auto') return; const a = autoLadders[key]; let i = levelIdx(key); const streakKey = 'win.' + id + '.' + key; let w = store.get(streakKey, 0);
        if (won) { w++; if (w >= 2 && i < a.ladder.length - 1) { i++; w = 0; toast(tr('lvlUp') + ' — ' + lab(a.labels[a.ladder[i]]), 2600); } else if (w >= 2) w = 0; }
        else { w = 0; if (i > 0) { i--; toast(tr('lvlDown') + ' — ' + lab(a.labels[a.ladder[i]]), 2600); } }
        store.set('lvl.' + id + '.' + key, i); store.set(streakKey, w); refreshAuto(key);
      });
    }

    const ui = {
      root, game, live: false,
      onNew(fn) { newFn = isDaily ? () => { dailySeed(); fn(); } : fn; },
      restart() { newFn && newFn(); },
      setUndo(fn) { undoFn = fn; undoBtn.hidden = !fn; },
      undoEnabled(on) { undoBtn.disabled = !on; },
      status(html) { st.innerHTML = html; },
            rules(html) { rulesHtml = html; },
      css(text) { document.head.append(el('style', { text })); },
      markLive() { ui.live = true; },
      option(key, label, choices, def, extra) {
        const ladder = extra && extra.ladder;
        if (ladder) { choices = choices.concat([['auto', tr('auto')]]); autoLadders[key] = { ladder, labels: Object.fromEntries(choices) }; }
        defs[key] = def; if (optVals[key] == null) optVals[key] = def;
        const sel = el('select', { 'aria-label': label });
        choices.forEach(([v, t]) => sel.append(el('option', { value: v, text: lab(t) })));
        sel.value = String(optVals[key]);
        if (sel.value !== String(optVals[key])) sel.value = String(def);
        if (isDaily) { sel.value = String(dailyDef(key)); sel.disabled = true; }
        sel.addEventListener('change', () => {
          optVals[key] = sel.value; store.set('opt.' + id, optVals);
          if (ui.live) ui.record(false);
          newFn && newFn();
        });
        if (ladder) autoLadders[key].sel = sel;
        $('#opts').append(el('label', null, lab(label) + ' ', sel));
        if (ladder) refreshAuto(key);
        return sel;
      },
      opt(key) { if (isDaily && key in defs) return dailyDef(key); const v = optVals[key]; if (v === 'auto' && autoLadders[key]) return autoLadders[key].ladder[levelIdx(key)]; return v; },
      rawOpt(key) { return isDaily && key in defs ? dailyDef(key) : optVals[key]; },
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
        parts.forEach(([l, v]) => rt.append(el('span', { html: lab(l) + ' <b>' + v + '</b>' })));
      },
      record(won, o) {
        o = o || {}; if (isDaily) { o = Object.assign({}, o, { noAdapt: true }); if (won) markDaily(id); }
        const s = loadStats(id);
        s.played++; if (!(o && o.noAdapt)) adapt(won);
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
        if (isDaily && dailyDone(id)) html = (html || '') + '<p class="daily-won">📅 ' + esc(tr('dailyDone')) + ' 🔥 ' + dailyStreak() + ' ' + esc(tr('streakLbl')) + '</p>';
        modal({ title: title || 'You win! 🎉', html: html || '', buttons: [{ text: tr('close') }, { text: tr('again'), primary: true, onClick: () => ui.restart() }] });
      },
      lose(title, html) {
        modal({ title: title || 'Game over', html: html || '', buttons: [{ text: tr('close') }, { text: tr('again'), primary: true, onClick: () => ui.restart() }] });
      },
    };

    $('#newBtn').addEventListener('click', () => { if (ui.live) ui.record(false); newFn && newFn(); });
    undoBtn.addEventListener('click', () => undoFn && undoFn());
    undoBtn.hidden = true;
    function rulesBody() {
      const R = window.SEL_RULES, l = getLang(), r = (R && ((R[l] && R[l][id]) || (R.en && R.en[id])));
      if (!r) return rulesHtml;
      let h = '<div class="rl"><div class="rl-goal"><b>🎯 ' + esc(tr('goalLbl')) + '</b><span>' + esc(r.g) + '</span></div><h3 class="rl-h">' + esc(tr('stepsLbl')) + '</h3><ol class="rl-steps">' + r.s.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div>';
      if (rulesHtml && rulesHtml.length > 40) h += '<details class="rl-more"><summary>' + esc(tr('detailLbl')) + '</summary>' + rulesHtml + '</details>';
      return h;
    }
    $('#rulesBtn').addEventListener('click', () => modal({ title: gname(game) + ' — ' + tr('how'), html: rulesBody() }));
    $('#statsBtn').addEventListener('click', () => {
      const s = loadStats(id);
      const rate = s.played ? Math.round(100 * s.won / s.played) + '%' : '–';
      const cells = game.noWins
        ? [[lab('Games'), s.played], [lab(s.bestLabel || 'Best'), s.best == null ? '–' : s.best], ['', '']]
        : [[lab('Played'), s.played], [lab('Won'), s.won], [lab('Win rate'), rate], [lab('Streak'), s.streak], [lab('Best streak'), s.bestStreak], [lab(s.bestLabel || 'Best'), s.best == null ? '–' : (s.fmt === 'time' ? fmtTime(s.best) : s.best)]];
      const html = '<div class="stat-grid">' + cells.filter(c => c[0]).map(c => `<div><b>${c[1]}</b><span>${c[0]}</span></div>`).join('') + '</div>';
      modal({ title: gname(game) + ' — ' + tr('statsOf'), html, buttons: [{ text: lab('Reset'), onClick: () => { try { localStorage.removeItem('sel.stats.' + id); } catch (e) { /* ignore */ } toast(lab('Statistics reset')); } }, { text: tr('close'), primary: true }] });
    });

    function load(src) {
      return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Failed to load ' + src)); document.body.append(s); });
    }
    window.Game = {};
    (async () => {
      try {
        if (game.cat === 'cards' || game.cards) await load('js/cards.js');
        for (const l of (game.libs || [])) await load('js/lib/' + l + '.js');
        await load('js/rules/' + getLang() + '.js').catch(() => load('js/rules/en.js').catch(() => {}));
        if (game.net) { await load('js/net-config.js').catch(() => {}); await load('js/net.js'); document.head.append(el('style', { text: window.SEL.netCss })); }
        await load('js/games/' + id + '.js');
        if (window.__fast) window.__ui = ui; // test hook
        window.Game.start(ui);
      } catch (e) { console.error(e); root.innerHTML = '<p class="notice">Sorry — this game failed to load: ' + e.message + '</p>'; }
    })();
  }

  window.SEL = { daily: { list: DAILY, today: todayStr, pick: dailyPick, streak: dailyStreak, done: dailyDone }, GAMES, tr, getLang, gname, gblurb, gtag, $, $$, el, store, rand, pick, shuffle, sleep, fmtTime, clamp, toast, modal, confetti };
  document.addEventListener('DOMContentLoaded', () => {
    initTheme(); initBig(); initLang(); initSkin();
    if (document.body.dataset.page === 'play') bootPlay();
  });
})();
