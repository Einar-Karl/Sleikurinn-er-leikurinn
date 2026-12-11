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
  const LANGS = ['en', 'ja', 'ko', 'zh'];
  const T = {
    en: { newGame: 'New game', rules: 'Rules', stats: 'Stats', undo: '↶ Undo', all: 'All games', close: 'Close', again: 'Play again', how: 'how to play', statsOf: 'statistics',
      h1a: 'Free games. ', h1b: 'No sign-up. No fuss.', hero: 'Thirty classic games that run right in your browser — on your phone, tablet or desktop. Pick one and start playing in one tap.',
      asia: 'Top 10 for Korea & Japan', asiaSub: 'Mahjong, Go-Stop, Go, Gomoku and other favourites — big, calm and easy to read.',
      cards: 'Top 10 card games', cardsSub: 'From solitaire classics to trick-takers and poker.', simple: 'Top 10 simple games', simpleSub: 'Puzzles, arcade favourites and board-game classics.',
      foot: 'Progress and statistics are stored only in your browser.', big: 'Large text', auto: 'Auto (adapts to you)', lvlUp: 'Level up ▲', lvlDown: 'Level down ▼', autoNow: 'now', online: 'Online — play a friend', createRoom: 'Create room', joinRoom: 'Join', roomCode: 'Room code', enterCode: 'Enter code', shareLink: 'Invite link', copy: 'Copy link', copied: 'Link copied', waitingFriend: 'Waiting for your friend to join…', connecting: 'Connecting…', connected: 'Connected! ', opponentLeft: 'Your opponent left or lost connection.', roomFull: 'That room is already full.', noRoom: 'No such room — check the code.', localOnly: 'Online server not set up — rooms work between tabs on this device only.', cancel: 'Cancel', youFirst: 'You play first', youSecond: 'You play second', rematchSent: 'New game started', oppNew: 'Your opponent started a new game.', oppTurn: 'Waiting for your opponent…' },
    ja: { newGame: '新しいゲーム', rules: 'ルール', stats: '成績', undo: '↶ 元に戻す', all: 'ゲーム一覧', close: '閉じる', again: 'もう一度', how: '遊び方', statsOf: '成績',
      h1a: '無料で遊べる。', h1b: '登録なし、インストールなし。', hero: 'ブラウザでそのまま遊べる定番ゲーム30種。スマホ・タブレット・パソコンで、ワンタップで始められます。',
      asia: '日本・韓国で人気のゲーム TOP10', asiaSub: '麻雀、花札、囲碁、五目並べなど。大きな文字で見やすく、ゆったり遊べます。',
      cards: 'トランプゲーム TOP10', cardsSub: 'ソリティアからハートやポーカーまで。', simple: 'シンプルなゲーム TOP10', simpleSub: 'パズル、アーケード、ボードゲームの定番。',
      foot: '成績や設定はお使いのブラウザにのみ保存されます。', big: '大きな文字', auto: '自動 (腕前に合わせる)', lvlUp: 'レベルアップ ▲', lvlDown: 'レベルダウン ▼', autoNow: '現在', online: 'オンライン対戦 (友だちと)', createRoom: '部屋を作る', joinRoom: '参加', roomCode: '部屋コード', enterCode: 'コードを入力', shareLink: '招待リンク', copy: 'リンクをコピー', copied: 'コピーしました', waitingFriend: '友だちの参加を待っています…', connecting: '接続中…', connected: '接続しました! ', opponentLeft: '相手が退出したか、接続が切れました。', roomFull: 'その部屋は満員です。', noRoom: '部屋が見つかりません。コードを確認してください。', localOnly: 'オンラインサーバー未設定です。この端末のタブ間でのみ遊べます。', cancel: 'キャンセル', youFirst: 'あなたが先手です', youSecond: 'あなたが後手です', rematchSent: '新しいゲームを開始しました', oppNew: '相手が新しいゲームを始めました。', oppTurn: '相手の番です…' },
    ko: { newGame: '새 게임', rules: '규칙', stats: '기록', undo: '↶ 되돌리기', all: '전체 게임', close: '닫기', again: '다시 하기', how: '게임 방법', statsOf: '기록',
      h1a: '무료 게임. ', h1b: '가입도 설치도 필요 없어요.', hero: '브라우저에서 바로 즐기는 고전 게임 30가지. 휴대폰, 태블릿, PC에서 한 번의 터치로 시작하세요.',
      asia: '한국·일본 인기 게임 TOP 10', asiaSub: '마작, 고스톱, 바둑, 오목 등. 큰 글씨로 편안하게 즐기세요.',
      cards: '카드 게임 TOP 10', cardsSub: '솔리테어부터 하트, 포커까지.', simple: '간단한 게임 TOP 10', simpleSub: '퍼즐, 아케이드, 보드게임 명작.',
      foot: '기록과 설정은 이 브라우저에만 저장됩니다.', big: '큰 글씨', auto: '자동 (실력에 맞춤)', lvlUp: '난이도 올림 ▲', lvlDown: '난이도 내림 ▼', autoNow: '현재', online: '온라인 대전 (친구와)', createRoom: '방 만들기', joinRoom: '입장', roomCode: '방 코드', enterCode: '코드 입력', shareLink: '초대 링크', copy: '링크 복사', copied: '복사했어요', waitingFriend: '친구가 들어오길 기다리는 중…', connecting: '연결 중…', connected: '연결되었습니다! ', opponentLeft: '상대방이 나갔거나 연결이 끊겼습니다.', roomFull: '방이 가득 찼습니다.', noRoom: '방을 찾을 수 없어요. 코드를 확인하세요.', localOnly: '온라인 서버가 설정되지 않아 이 기기의 탭끼리만 가능합니다.', cancel: '취소', youFirst: '당신이 선공입니다', youSecond: '당신이 후공입니다', rematchSent: '새 게임을 시작했어요', oppNew: '상대방이 새 게임을 시작했습니다.', oppTurn: '상대방 차례입니다…' },
    zh: { newGame: '新游戏', rules: '规则', stats: '统计', undo: '↶ 撤销', all: '全部游戏', close: '关闭', again: '再来一局', how: '玩法', statsOf: '统计',
      h1a: '免费游戏。', h1b: '无需注册，无需安装。', hero: '30款经典游戏，直接在浏览器中畅玩——手机、平板、电脑都可以，一键开始。',
      asia: '韩国与日本人气游戏 TOP10', asiaSub: '麻将、花斗、围棋、五子棋等——字大清晰，轻松易玩。',
      cards: '纸牌游戏 TOP10', cardsSub: '从接龙到红心大战和扑克。', simple: '简单游戏 TOP10', simpleSub: '益智、街机与经典棋类。',
      foot: '进度与统计仅保存在你的浏览器中。', big: '大字体', auto: '自动 (随水平调整)', lvlUp: '难度提升 ▲', lvlDown: '难度降低 ▼', autoNow: '当前', online: '在线对战 (与朋友)', createRoom: '创建房间', joinRoom: '加入', roomCode: '房间码', enterCode: '输入房间码', shareLink: '邀请链接', copy: '复制链接', copied: '已复制', waitingFriend: '正在等待朋友加入…', connecting: '连接中…', connected: '已连接！', opponentLeft: '对方已离开或连接中断。', roomFull: '房间已满。', noRoom: '找不到该房间，请检查房间码。', localOnly: '在线服务器未设置，仅可在本设备的标签页之间对战。', cancel: '取消', youFirst: '你先手', youSecond: '你后手', rematchSent: '已开始新一局', oppNew: '对方开始了新的一局。', oppTurn: '等待对方落子…' },
  };

  // names (all languages) for games that have no inline ja/ko fields + Chinese for everything
  const NAMES = {
    klondike: ['ソリティア', '클론다이크 솔리테어', '接龙纸牌'], spider: ['スパイダー', '스파이더 솔리테어', '蜘蛛纸牌'], freecell: ['フリーセル', '프리셀', '空当接龙'], hearts: ['ハーツ', '하트', '红心大战'], spades: ['スペード', '스페이드', '黑桃牌'],
    blackjack: ['ブラックジャック', '블랙잭', '二十一点'], crazy8: ['クレイジーエイト', '크레이지 에이트', '疯狂八'], gofish: ['ゴーフィッシュ', '고 피시', '钓鱼牌'], holdem: ['テキサスホールデム', '텍사스 홀덤', '德州扑克'], gin: ['ジンラミー', '진 러미', '金拉米'],
    '2048': ['2048', '2048', '2048'], minesweeper: ['マインスイーパー', '지뢰 찾기', '扫雷'], snake: ['スネーク', '스네이크', '贪吃蛇'], sudoku: ['ナンプレ (数独)', '스도쿠', '数独'], tetris: ['テトリス', '테트리스', '俄罗斯方块'],
    connect4: ['四目並べ', '커넥트 포', '四子棋'], tictactoe: ['三目並べ', '틱택토', '井字棋'], memory: ['神経衰弱', '카드 짝 맞추기', '记忆翻牌'], breakout: ['ブロック崩し', '벽돌 깨기', '打砖块'], reversi: ['リバーシ', '오델로', '黑白棋'],
    mahjong: [null, null, '麻将接龙'], shisen: [null, null, '四川省 (连连看)'], gostop: [null, null, '花斗 (高止)'], omok: [null, null, '五子棋'], baduk: [null, null, '围棋'], nonogram: [null, null, '数织'], sevens: [null, null, '排七'], oldmaid: [null, null, '抽乌龟'], daifugo: [null, null, '大富豪'], yut: [null, null, '尤茨游戏 (윷놀이)'],
  };
  const ZH_BLURB = {
    mahjong: '两两消除相同的自由牌，清空整个龟形牌阵。', shisen: '用不超过两次转弯的线连接相同的牌。', gostop: '韩国人最爱的花牌双人玩法，得分后选择“Go”或“Stop”。', omok: '先连成五子者获胜。', baduk: '9路或13路棋盘上的古老围棋。', nonogram: '根据数字提示还原隐藏的图案。',
    sevens: '从7开始向两边接牌，过牌太多就出局。', oldmaid: '成对弃牌，别让鬼牌留在手里。', daifugo: '用更大的牌出完手牌。含8切与革命。', yut: '投掷木棍，让四个棋子先回家。吃子可再投。',
  };
  const NAMEIDX = { ja: 0, ko: 1, zh: 2 };
  const getLang = () => { const l = store.get('lang', null); return LANGS.includes(l) ? l : 'en'; };
  const tr = k => (T[getLang()] || T.en)[k] || T.en[k];
  const gname = g => { const l = getLang(); if (l === 'en') return g.name; return (l === 'ja' && g.ja) || (l === 'ko' && g.ko) || (NAMES[g.id] && NAMES[g.id][NAMEIDX[l]]) || g.name; };
  const gblurb = g => { const l = getLang(); return (l === 'ja' && g.jaBlurb) || (l === 'ko' && g.koBlurb) || (l === 'zh' && ZH_BLURB[g.id]) || g.blurb; };
  function initBig() {
    const apply = on => { if (on) document.documentElement.dataset.big = '1'; else delete document.documentElement.dataset.big; };
    apply(!!store.get('big', false));
    const b = $('#bigBtn');
    if (b) { b.addEventListener('click', () => { const on = !document.documentElement.dataset.big; apply(on); store.set('big', on); b.setAttribute('aria-pressed', on); }); b.setAttribute('aria-pressed', !!document.documentElement.dataset.big); }
  }
  function initLang(after) {
    const b = $('#langBtn'); const names = { en: 'EN', ja: '日本語', ko: '한국어', zh: '中文' };
    document.documentElement.lang = getLang();
    if (!b) return;
    b.textContent = names[getLang()];
    b.addEventListener('click', () => { store.set('lang', LANGS[(LANGS.indexOf(getLang()) + 1) % LANGS.length]); location.reload(); });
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
    $('#newBtn').textContent = tr('newGame'); $('#rulesBtn').textContent = tr('rules'); $('#statsBtn').textContent = tr('stats'); $('#undoBtn').textContent = tr('undo'); $('.logo span:last-child').textContent = tr('all');

    let newFn = null, undoFn = null, rulesHtml = '<p>No rules written yet.</p>';
    const st = $('#st'), rt = $('#rt'), undoBtn = $('#undoBtn');
    const clock = { t0: 0, acc: 0, running: false, iv: null, el: null };
    const optVals = store.get('opt.' + id, {});

    // ---- adaptive difficulty: win twice in a row -> up one level; a loss -> down one level ----
    const autoLadders = {};
    const levelIdx = key => { const a = autoLadders[key]; const n = a.ladder.length; const v = store.get('lvl.' + id + '.' + key, null); return v == null ? Math.floor((n - 1) / 2) : clamp(v, 0, n - 1); };
    const refreshAuto = key => { const a = autoLadders[key]; if (!a || !a.sel) return; const o = [...a.sel.options].find(x => x.value === 'auto'); if (o) o.textContent = tr('auto') + ' · ' + tr('autoNow') + ': ' + a.labels[a.ladder[levelIdx(key)]]; };
    function adapt(won) {
      Object.keys(autoLadders).forEach(key => {
        if (optVals[key] !== 'auto') return; const a = autoLadders[key]; let i = levelIdx(key); const streakKey = 'win.' + id + '.' + key; let w = store.get(streakKey, 0);
        if (won) { w++; if (w >= 2 && i < a.ladder.length - 1) { i++; w = 0; toast(tr('lvlUp') + ' — ' + a.labels[a.ladder[i]], 2600); } else if (w >= 2) w = 0; }
        else { w = 0; if (i > 0) { i--; toast(tr('lvlDown') + ' — ' + a.labels[a.ladder[i]], 2600); } }
        store.set('lvl.' + id + '.' + key, i); store.set(streakKey, w); refreshAuto(key);
      });
    }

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
      option(key, label, choices, def, extra) {
        const ladder = extra && extra.ladder;
        if (ladder) { choices = choices.concat([['auto', tr('auto')]]); autoLadders[key] = { ladder, labels: Object.fromEntries(choices) }; }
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
        if (ladder) autoLadders[key].sel = sel;
        $('#opts').append(el('label', null, label + ' ', sel));
        if (ladder) refreshAuto(key);
        return sel;
      },
      opt(key) { const v = optVals[key]; if (v === 'auto' && autoLadders[key]) return autoLadders[key].ladder[levelIdx(key)]; return v; },
      rawOpt(key) { return optVals[key]; },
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
        modal({ title: title || 'You win! 🎉', html: html || '', buttons: [{ text: tr('close') }, { text: tr('again'), primary: true, onClick: () => ui.restart() }] });
      },
      lose(title, html) {
        modal({ title: title || 'Game over', html: html || '', buttons: [{ text: tr('close') }, { text: tr('again'), primary: true, onClick: () => ui.restart() }] });
      },
    };

    $('#newBtn').addEventListener('click', () => { if (ui.live) ui.record(false); newFn && newFn(); });
    undoBtn.addEventListener('click', () => undoFn && undoFn());
    undoBtn.hidden = true;
    $('#rulesBtn').addEventListener('click', () => modal({ title: gname(game) + ' — ' + tr('how'), html: rulesHtml }));
    $('#statsBtn').addEventListener('click', () => {
      const s = loadStats(id);
      const rate = s.played ? Math.round(100 * s.won / s.played) + '%' : '–';
      const cells = game.noWins
        ? [['Games', s.played], [s.bestLabel || 'Best', s.best == null ? '–' : s.best], ['', '']]
        : [['Played', s.played], ['Won', s.won], ['Win rate', rate], ['Streak', s.streak], ['Best streak', s.bestStreak], [s.bestLabel || 'Best', s.best == null ? '–' : (s.fmt === 'time' ? fmtTime(s.best) : s.best)]];
      const html = '<div class="stat-grid">' + cells.filter(c => c[0]).map(c => `<div><b>${c[1]}</b><span>${c[0]}</span></div>`).join('') + '</div>';
      modal({ title: gname(game) + ' — ' + tr('statsOf'), html, buttons: [{ text: 'Reset', onClick: () => { try { localStorage.removeItem('sel.stats.' + id); } catch (e) { /* ignore */ } toast('Statistics reset'); } }, { text: tr('close'), primary: true }] });
    });

    function load(src) {
      return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Failed to load ' + src)); document.body.append(s); });
    }
    window.Game = {};
    (async () => {
      try {
        if (game.cat === 'cards' || game.cards) await load('js/cards.js');
        for (const l of (game.libs || [])) await load('js/lib/' + l + '.js');
        if (game.net) { await load('js/net-config.js').catch(() => {}); await load('js/net.js'); document.head.append(el('style', { text: window.SEL.netCss })); }
        await load('js/games/' + id + '.js');
        if (window.__fast) window.__ui = ui; // test hook
        window.Game.start(ui);
      } catch (e) { console.error(e); root.innerHTML = '<p class="notice">Sorry — this game failed to load: ' + e.message + '</p>'; }
    })();
  }

  window.SEL = { GAMES, tr, getLang, gname, gblurb, $, $$, el, store, rand, pick, shuffle, sleep, fmtTime, clamp, toast, modal, confetti };
  document.addEventListener('DOMContentLoaded', () => {
    initTheme(); initBig(); initLang();
    if (document.body.dataset.page === 'play') bootPlay();
  });
})();
