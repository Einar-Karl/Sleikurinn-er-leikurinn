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
    { id: '2048', name: '2048', cat: 'puzzle', icon: '🔢', hue: 38, blurb: 'Slide and merge tiles to reach 2048.', tag: 'puzzle' },
    { id: 'minesweeper', name: 'Minesweeper', cat: 'puzzle', icon: '💣', hue: 215, blurb: 'Clear the field without stepping on a mine.', tag: 'logic' },
    { id: 'snake', name: 'Snake', cat: 'arcade', icon: '🐍', hue: 120, blurb: 'Eat, grow, and don’t bite your own tail.', tag: 'arcade', noWins: true },
    { id: 'sudoku', name: 'Sudoku', cat: 'puzzle', icon: '🧮', hue: 250, blurb: 'Fill the grid so every row, column and box has 1–9.', tag: 'logic' },
    { id: 'tetris', name: 'Tetris', cat: 'arcade', icon: '🧱', hue: 285, blurb: 'Stack falling blocks and clear lines. Hold, ghost, next queue.', tag: 'arcade', noWins: true },
    { id: 'connect4', net: true, name: 'Connect Four', cat: 'strategy', icon: '🔴', hue: 5, blurb: 'Line up four discs before your opponent does.', tag: '1–2 players' },
    { id: 'tictactoe', net: true, name: 'Tic-Tac-Toe', cat: 'strategy', icon: '❌', hue: 330, blurb: 'The classic. Can you beat the unbeatable?', tag: '1–2 players' },
    { id: 'memory', name: 'Memory Match', cat: 'puzzle', icon: '🧠', hue: 170, blurb: 'Flip cards and find all the matching pairs.', tag: 'memory' },
    { id: 'breakout', name: 'Breakout', cat: 'arcade', icon: '🧨', hue: 195, blurb: 'Bounce the ball, smash the bricks, keep it alive.', tag: 'arcade', noWins: true },
    { id: 'reversi', net: true, name: 'Reversi', cat: 'strategy', icon: '⚫', hue: 100, blurb: 'Flank your opponent’s discs to flip them. Othello rules.', tag: 'vs computer' },
    // ---- More classics ----
    { id: 'checkers', net: true, name: 'Checkers (Draughts)', ja: 'チェッカー', ko: '체커', cat: 'strategy', icon: '🔴', hue: 8, blurb: 'Jump and capture, reach the far side to crown a king. Captures are compulsory.', jaBlurb: '相手の駒を飛び越えて取ろう。向こう端で王様に。取れるときは必ず取ります。', koBlurb: '상대 말을 뛰어넘어 잡고, 끝까지 가면 왕이 됩니다. 잡을 수 있으면 반드시 잡아야 해요.', tag: '1–2 players' },
    { id: 'mancala', net: true, name: 'Mancala', ja: 'マンカラ', ko: '만칼라', cat: 'strategy', icon: '🪨', hue: 28, blurb: 'Sow seeds around the board and collect the most in your store.', jaBlurb: 'タネをまいて、自分の倉にたくさん集めよう。', koBlurb: '씨앗을 나눠 뿌리고 내 창고에 가장 많이 모으세요.', tag: '1–2 players' },
    { id: 'pegsolitaire', name: 'Peg Solitaire', ja: 'ペグソリティア', ko: '페그 솔리테어', cat: 'puzzle', icon: '📍', hue: 45, blurb: 'Jump pegs over each other until only one is left.', jaBlurb: '駒を飛び越えて取り、最後の1個を目指すパズル。', koBlurb: '말을 뛰어넘어 하나만 남기는 퍼즐.', tag: '1 player' },
    { id: 'pyramid', cards: true, name: 'Pyramid Solitaire', n: {"fr": "Solitaire Pyramide", "de": "Pyramiden-Solitär", "ja": "ピラミッド", "ko": "피라미드 솔리테어", "zh": "金字塔纸牌"}, b: {"fr": "Retirez les paires de cartes dont la somme fait 13 pour vider la pyramide.", "de": "Entfernen Sie Kartenpaare mit der Summe 13 und räumen Sie die Pyramide ab.", "ja": "合計13になるカードのペアを消して、ピラミッドをなくそう。", "ko": "합이 13이 되는 카드 짝을 없애 피라미드를 비우세요.", "zh": "消除点数和为13的牌对，清空金字塔。"}, cat: 'cards', icon: '🔺', hue: 160, blurb: 'Remove pairs of cards that add up to 13 and clear the pyramid.', tag: '1 player' },
    { id: 'tripeaks', cards: true, name: 'TriPeaks Solitaire', n: {"fr": "Solitaire TriPeaks", "de": "TriPeaks-Solitär", "ja": "トライピークス", "ko": "트라이픽스 솔리테어", "zh": "三峰纸牌"}, b: {"fr": "Videz les trois sommets en jouant une carte juste au-dessus ou en dessous de la carte ouverte.", "de": "Räumen Sie drei Gipfel ab: spielen Sie eine Karte, die um eins höher oder niedriger ist.", "ja": "場の札より1つ大きいか小さい札を出して、3つの山を片付けよう。", "ko": "열린 카드보다 1 높거나 낮은 카드를 내어 세 봉우리를 비우세요.", "zh": "打出比明牌大1或小1的牌，清空三座山峰。"}, cat: 'cards', icon: '⛰️', hue: 175, blurb: 'Clear three peaks by playing a card one higher or lower than the open card.', tag: '1 player' },
    { id: 'sliding', name: 'Sliding Puzzle', n: {"fr": "Taquin", "de": "Schiebepuzzle", "ja": "スライドパズル", "ko": "슬라이딩 퍼즐", "zh": "滑块拼图"}, b: {"fr": "Faites glisser les tuiles numérotées pour les remettre dans l’ordre.", "de": "Schieben Sie die nummerierten Kacheln in die richtige Reihenfolge.", "ja": "数字のタイルをスライドさせて順番に並べよう。", "ko": "숫자 타일을 밀어서 순서대로 맞추세요.", "zh": "滑动数字方块，使其按顺序排列。"}, cat: 'puzzle', icon: '🔢', hue: 210, blurb: 'Slide the numbered tiles into order.', tag: 'puzzle' },
    { id: 'hanoi', name: 'Tower of Hanoi', n: {"fr": "Tours de Hanoï", "de": "Türme von Hanoi", "ja": "ハノイの塔", "ko": "하노이의 탑", "zh": "汉诺塔"}, b: {"fr": "Déplacez toute la tour sur le piquet de droite, un disque à la fois.", "de": "Bringen Sie den ganzen Turm auf den rechten Stab, Scheibe für Scheibe.", "ja": "円盤を1枚ずつ動かして、塔ごと右の棒へ移そう。", "ko": "원반을 한 개씩 옮겨 탑 전체를 오른쪽 기둥으로 옮기세요.", "zh": "每次移动一个圆盘，把整座塔移到右边的柱子。"}, cat: 'puzzle', icon: '🗼', hue: 240, blurb: 'Move the whole tower to the right-hand peg, one disc at a time.', tag: 'puzzle' },
    { id: 'lightsout', name: 'Lights Out', n: {"fr": "Lights Out (éteignez les lumières)", "de": "Lights Out (Lichter aus)", "ja": "ライツアウト", "ko": "라이트 아웃", "zh": "关灯游戏"}, b: {"fr": "Éteignez toutes les lumières — mais chaque appui change aussi les voisines.", "de": "Schalten Sie alle Lichter aus — jeder Tipp schaltet auch die Nachbarn um.", "ja": "すべての明かりを消そう。タップすると隣も切り替わります。", "ko": "모든 불을 끄세요. 누르면 이웃한 불도 바뀝니다.", "zh": "关掉所有的灯——点击时相邻的灯也会翻转。"}, cat: 'puzzle', icon: '💡', hue: 55, blurb: 'Turn off every light — but each tap flips its neighbours too.', tag: 'puzzle' },
    { id: 'simon', name: 'Simon Memory', n: {"fr": "Simon (mémoire)", "de": "Simon (Gedächtnis)", "ja": "サイモン (記憶ゲーム)", "ko": "사이먼 (기억력)", "zh": "西蒙记忆"}, b: {"fr": "Observez les couleurs, puis répétez de mémoire la suite qui s’allonge.", "de": "Merken Sie sich die Farben und wiederholen Sie die wachsende Folge.", "ja": "光る色を覚えて、だんだん長くなる順番を再現しよう。", "ko": "색깔 순서를 보고, 점점 길어지는 순서를 기억해 따라 하세요.", "zh": "看清颜色顺序，再凭记忆重复越来越长的序列。"}, cat: 'puzzle', icon: '🎵', hue: 300, blurb: 'Watch the colours, then repeat the growing sequence from memory.', tag: 'memory', noWins: true },
    { id: 'dots', name: 'Dots and Boxes', n: {"fr": "Jeu des points et des boîtes", "de": "Käsekästchen", "ja": "ドットボックス", "ko": "점 잇기 상자 게임", "zh": "点点连线圈地"}, b: {"fr": "Tracez des traits, fermez des cases et gardez-en le plus. Case fermée : on rejoue.", "de": "Linien ziehen, Kästchen schließen, die meisten behalten. Wer schließt, darf nochmal.", "ja": "線を引いて箱を作り、多く取ろう。箱ができたらもう一度。", "ko": "선을 그어 상자를 완성하고 가장 많이 차지하세요. 완성하면 한 번 더.", "zh": "画线围成方格，围得最多者胜。围成方格可再走一步。"}, cat: 'strategy', icon: '🔲', hue: 320, blurb: 'Draw lines, close boxes and keep the most. Close a box and go again.', tag: '1–2 players' },
    { id: 'battleship', name: 'Battleship', n: {"fr": "Bataille navale", "de": "Schiffe versenken", "ja": "海戦ゲーム (バトルシップ)", "ko": "해전 게임 (배틀쉽)", "zh": "海战棋"}, b: {"fr": "Coulez la flotte ennemie cachée avant qu’elle ne trouve la vôtre.", "de": "Versenken Sie die versteckte feindliche Flotte, bevor sie Ihre findet.", "ja": "敵の艦隊が見つける前に、隠れた艦隊を撃沈しよう。", "ko": "적 함대가 내 함대를 찾기 전에 숨은 적 함대를 격침하세요.", "zh": "在敌方发现你的舰队之前，找出并击沉隐藏的敌舰。"}, cat: 'strategy', icon: '🚢', hue: 205, blurb: 'Hunt down the hidden enemy fleet before it finds yours.', tag: 'vs computer' },
    { id: 'bubbles', name: 'Bubble Shooter', n: {"fr": "Bubble Shooter (bulles)", "de": "Bubble Shooter", "ja": "バブルシューター", "ko": "버블 슈터", "zh": "泡泡龙"}, b: {"fr": "Visez, tirez et éclatez les groupes de trois bulles de même couleur ou plus.", "de": "Zielen, schießen und Gruppen von drei oder mehr gleichfarbigen Blasen platzen lassen.", "ja": "狙って撃ち、同じ色を3つ以上そろえて消そう。", "ko": "조준해서 쏘고 같은 색 3개 이상을 터뜨리세요.", "zh": "瞄准发射，三个或更多同色泡泡相连即可消除。"}, cat: 'arcade', icon: '🫧', hue: 200, blurb: 'Aim, shoot and pop groups of three or more matching bubbles.', tag: 'arcade' },
    { id: 'match3', name: 'Gem Swap (Match-3)', n: {"fr": "Échange de gemmes (3 en ligne)", "de": "Edelstein-Tausch (Match-3)", "ja": "マッチ3パズル", "ko": "매치3 퍼즐", "zh": "三消游戏"}, b: {"fr": "Échangez deux gemmes voisines pour en aligner trois ou plus avant la fin des coups.", "de": "Tauschen Sie benachbarte Steine und bilden Sie Reihen aus drei oder mehr, bevor die Züge ausgehen.", "ja": "となりの宝石を入れ替えて3つ以上そろえよう。手数が切れる前に目標点を目指して。", "ko": "이웃한 보석을 바꿔 3개 이상 줄을 맞추세요. 이동 횟수가 끝나기 전에 목표 점수를 달성!", "zh": "交换相邻宝石，连成三个或更多，在步数用完前达到目标分数。"}, cat: 'puzzle', icon: '💎', hue: 320, blurb: 'Swap neighbouring gems to line up three or more before the moves run out.', tag: 'puzzle' },
    { id: 'stack', name: 'Stack Tower', n: {"fr": "Tour d’empilement", "de": "Turm stapeln", "ja": "タワースタック", "ko": "타워 쌓기", "zh": "叠塔"}, b: {"fr": "Touchez pour poser chaque bloc pile sur la tour : ce qui dépasse est coupé.", "de": "Tippen Sie, um jeden Block genau auf den Turm zu setzen – Überstand wird abgeschnitten.", "ja": "タイミングよくタップしてブロックを積もう。はみ出した部分は切り落とされます。", "ko": "타이밍 맞춰 탭해 블록을 쌓으세요. 튀어나온 부분은 잘려 나갑니다.", "zh": "看准时机点击落下方块，超出的部分会被切掉。"}, cat: 'arcade', icon: '🧱', hue: 25, blurb: 'Tap to drop each block exactly on the tower — the overhang is cut off.', tag: 'arcade', noWins: true },
    { id: 'chess', net: true, name: 'Chess', n: {"fr": "Échecs", "de": "Schach", "ja": "チェス", "ko": "체스", "zh": "国际象棋"}, b: {"fr": "Le grand jeu de stratégie contre l’ordinateur, avec toutes les règles.", "de": "Das klassische Strategiespiel gegen den Computer – mit allen Regeln.", "ja": "全ルール対応のチェス。コンピューターと対戦します。", "ko": "모든 규칙을 갖춘 클래식 체스. 컴퓨터와 대결하세요.", "zh": "完整规则的国际象棋，与电脑对弈。"}, cat: 'strategy', icon: '♟️', hue: 240, blurb: 'The classic strategy game against the computer, with all the rules.', tag: 'vs computer' },
    { id: 'morris', name: 'Nine Men’s Morris', n: {"fr": "Moulin (Marelle)", "de": "Mühle", "ja": "ナイン・メンズ・モリス (ミル)", "ko": "아홉 말 모리스 (밀)", "zh": "九子棋 (磨坊棋)"}, b: {"fr": "Alignez trois pions (un moulin) pour retirer les pions adverses.", "de": "Bilden Sie Dreierreihen (Mühlen), um gegnerische Steine zu entfernen.", "ja": "3つ並べて「ミル」を作り、相手の駒を取ろう。", "ko": "세 개를 한 줄로 만들어(밀) 상대 말을 제거하세요.", "zh": "排成三子一线（成磨）即可吃掉对方棋子。"}, cat: 'strategy', icon: '⭕', hue: 30, blurb: 'Make rows of three, called mills, to remove your opponent’s pieces.', tag: 'vs computer' },
    { id: 'hex', name: 'Hex', n: {"fr": "Hex", "de": "Hex", "ja": "ヘックス", "ko": "헥스", "zh": "六贯棋 (Hex)"}, b: {"fr": "Reliez vos deux côtés du plateau par une chaîne ininterrompue — pas de match nul.", "de": "Verbinden Sie Ihre beiden Brettseiten mit einer lückenlosen Kette – ein Remis gibt es nicht.", "ja": "自分の2辺をつなぐ連続した線を作ろう。引き分けはありません。", "ko": "내 쪽 두 변을 끊김 없이 이으세요. 무승부는 없습니다.", "zh": "用不间断的棋链连接己方两条边，不会出现平局。"}, cat: 'strategy', icon: '⬡', hue: 170, blurb: 'Join your two sides of the board with an unbroken chain — no draws possible.', tag: 'vs computer' },
    { id: 'wordguess', name: 'Word Guess', n: {"fr": "Mot mystère", "de": "Wörter raten", "ja": "四字熟語当て", "ko": "사자성어 맞히기", "zh": "猜成语"}, b: {"fr": "Trouvez le mot caché en six essais. Vert = bien placé, jaune = mal placé.", "de": "Finden Sie das versteckte Wort in sechs Versuchen. Grün = richtige Stelle, Gelb = andere Stelle.", "ja": "6回以内に隠れた四字熟語を当てよう。緑は位置も正解、黄色は文字だけ正解。", "ko": "여섯 번 안에 숨은 사자성어를 맞혀 보세요. 초록은 자리까지 정답, 노랑은 글자만 정답.", "zh": "六次之内猜出隐藏的成语。绿色＝位置正确，黄色＝字对位置不对。"}, cat: 'words', icon: '🟩', hue: 140, blurb: 'Find the hidden word in six tries. Green = right place, yellow = wrong place.', tag: '1 player', libs: ["words"] },
    { id: 'wordsearch', name: 'Word Search', n: {"fr": "Mots mêlés", "de": "Wortsuche", "ja": "ことば探し", "ko": "낱말 찾기", "zh": "找词游戏"}, b: {"fr": "Retrouvez tous les mots cachés dans la grille — six thèmes, trois tailles.", "de": "Finden Sie alle versteckten Wörter im Buchstabengitter – sechs Themen, drei Größen.", "ja": "文字の中に隠れた言葉を全部見つけよう。テーマは6種類、大きさは3段階。", "ko": "글자판 속에 숨은 낱말을 모두 찾아보세요. 주제 6가지, 크기 3단계.", "zh": "在字母方阵中找出所有隐藏的词语。六个主题，三种大小。"}, cat: 'words', icon: '🔍', hue: 200, blurb: 'Find all the hidden words in the letter grid — six themes, three sizes.', tag: '1 player', libs: ["words"] },
    { id: 'scramble', name: 'Word Scramble', n: {"fr": "Mots mélangés", "de": "Buchstabensalat", "ja": "熟語ならべかえ", "ko": "사자성어 순서 맞추기", "zh": "成语重组"}, b: {"fr": "Remettez les lettres mélangées dans le bon ordre. Huit mots par manche.", "de": "Bringen Sie die durcheinandergeratenen Buchstaben in die richtige Reihenfolge. Acht Wörter pro Runde.", "ja": "バラバラになった字を正しい順に並べて四字熟語を完成させよう。1回8問。", "ko": "뒤섞인 글자를 바른 순서로 놓아 사자성어를 완성하세요. 한 판에 8문제.", "zh": "把打乱的字按正确顺序排好，拼出成语。每轮八题。"}, cat: 'words', icon: '🔤', hue: 270, blurb: 'Put the mixed-up letters back in the right order. Eight words a round.', tag: '1 player', libs: ["words"] },
    { id: 'dice', name: 'Yacht Dice', n: {"fr": "Yams (Yacht)", "de": "Yacht-Würfel", "ja": "ヨットダイス", "ko": "요트 다이스", "zh": "快艇骰子"}, b: {"fr": "Lancez cinq dés jusqu’à trois fois et remplissez 13 cases. Battez l’ordinateur !", "de": "Bis zu dreimal fünf Würfel werfen und 13 Felder füllen. Schlagen Sie den Computer!", "ja": "5個のサイコロを3回まで振って13の役を埋めよう。コンピューターに勝てるかな？", "ko": "주사위 5개를 세 번까지 굴려 13칸을 채우세요. 컴퓨터를 이겨 보세요!", "zh": "五颗骰子最多掷三次，填满13个格子。打败电脑！"}, cat: 'words', icon: '🎲', hue: 25, blurb: 'Roll five dice up to three times and fill 13 boxes. Beat the computer!', tag: 'vs computer' },
    { id: 'backgammon', net: true, name: 'Backgammon', n: {"fr": "Backgammon", "de": "Backgammon (Tric-Trac)", "ja": "バックギャモン", "ko": "백개먼", "zh": "双陆棋"}, b: {"fr": "Le grand jeu de course : lancez les dés et rentrez vos 15 pions le premier.", "de": "Das uralte Wettrennspiel: Würfeln und als Erster alle 15 Steine nach Hause bringen.", "ja": "サイコロを振って15個の駒を先にゴールさせる、古くからのすごろく型ゲーム。", "ko": "주사위를 굴려 말 15개를 먼저 집으로 보내는 오래된 경주 게임.", "zh": "古老的竞速棋：掷骰子，率先把15个棋子全部带回家。"}, cat: 'strategy', icon: '🎲', hue: 25, blurb: 'The ancient race game: roll the dice and bring all 15 checkers home first.', tag: 'vs computer' },
    { id: 'ludo', net: true, name: 'Ludo', n: {"fr": "Petits chevaux (Ludo)", "de": "Mensch ärgere dich nicht (Ludo)", "ja": "ルドー", "ko": "루도", "zh": "飞行棋（鲁多）"}, b: {"fr": "La course de dés familiale : faites le tour avec vos quatre pions et rentrez-les.", "de": "Das Familien-Würfelspiel: Bringen Sie Ihre vier Figuren einmal herum und ins Ziel.", "ja": "家族で楽しむサイコロ競走。4つの駒を一周させてゴールへ。", "ko": "온 가족 주사위 경주. 말 네 개를 한 바퀴 돌려 집으로 보내세요.", "zh": "全家都爱的骰子竞速棋：让四个棋子绕一圈回家。"}, cat: 'words', icon: '🎯', hue: 355, blurb: 'The family dice race: bring your four pieces round the board and home.', tag: '2–4 players' },
    { id: 'dominoes', name: 'Dominoes', n: {"fr": "Dominos", "de": "Domino", "ja": "ドミノ", "ko": "도미노", "zh": "多米诺骨牌"}, b: {"fr": "Associez les nombres et videz votre main le premier. Dominos classiques contre l’ordinateur.", "de": "Augenzahlen anlegen und als Erster die Hand leeren. Klassisches Domino gegen den Computer.", "ja": "同じ数をつなげて先に手牌をなくそう。コンピューターと遊ぶ定番ドミノ。", "ko": "같은 숫자를 이어 붙여 먼저 손패를 비우세요. 컴퓨터와 하는 클래식 도미노.", "zh": "按点数接龙，先出完手牌。与电脑对战经典摸牌多米诺。"}, cat: 'strategy', icon: '🁫', hue: 40, blurb: 'Match the numbers and empty your hand first. Classic draw dominoes against the computer.', tag: 'vs computer' },
    { id: 'xiangqi', net: true, name: 'Chinese Chess (Xiangqi)', n: {"fr": "Échecs chinois (Xiangqi)", "de": "Chinesisches Schach (Xiangqi)", "ja": "中国象棋（シャンチー）", "ko": "장기 (중국 상치)", "zh": "中国象棋"}, b: {"fr": "Le jeu préféré de la Chine : canons, éléphants et un général dans son palais.", "de": "Chinas Lieblingsspiel: Kanonen, Elefanten und ein General in seinem Palast.", "ja": "中国で一番人気の盤ゲーム。砲、象、宮殿の中の将。", "ko": "중국 국민 게임: 포, 상, 궁 안의 장군.", "zh": "中国人最爱的棋：炮、象，以及守在九宫里的将帅。"}, cat: 'asia', icon: '🐘', hue: 5, blurb: 'China’s favourite board game: cannons, elephants and a general in his palace.', tag: 'vs computer' },
    { id: 'shogi', net: true, name: 'Shogi (Japanese Chess)', n: {"fr": "Shogi (échecs japonais)", "de": "Shogi (Japanisches Schach)", "ja": "将棋", "ko": "쇼기 (일본 장기)", "zh": "将棋（日本象棋）"}, b: {"fr": "Les échecs japonais : les pièces prises changent de camp et peuvent être parachutées.", "de": "Japans Schach: Geschlagene Steine wechseln die Seite und können wieder eingesetzt werden.", "ja": "取った駒を自分の駒として打てる、日本の伝統ゲーム。コンピューターと対局。", "ko": "잡은 말을 내 말로 다시 놓을 수 있는 일본의 장기.", "zh": "日本的象棋：吃掉的棋子归你所有，还能打回棋盘。"}, cat: 'asia', icon: '☗', hue: 35, blurb: 'Japan’s chess: captured pieces change sides and can be dropped back into play.', tag: 'vs computer' },
    { id: 'golf', name: 'Golf Solitaire', n: {"fr": "Réussite Golf", "de": "Golf-Solitär", "ja": "ゴルフ・ソリティア", "ko": "골프 솔리테어", "zh": "高尔夫纸牌"}, b: {"fr": "Videz sept colonnes avec des cartes d’un de plus ou de moins. Rapide et reposant.", "de": "Sieben Spalten abräumen mit Karten, die eins höher oder niedriger sind. Schnell und entspannend.", "ja": "1つ上か下のカードを出して7列を片付けよう。手軽でのんびり。", "ko": "하나 크거나 작은 카드를 내서 일곱 열을 비우세요. 빠르고 편안해요.", "zh": "打出比明牌大一或小一的牌，清空七列。轻松快速。"}, cat: 'cards', icon: '⛳', hue: 110, blurb: 'Clear seven columns by playing cards one higher or lower. Quick and relaxing.', tag: '1 player' },
    { id: 'euchre', name: 'Euchre', n: {"fr": "Euchre", "de": "Euchre", "ja": "ユーカー", "ko": "유커", "zh": "尤克牌"}, b: {"fr": "Jeu de levées rapide en équipe : vous et Nord contre l’autre paire.", "de": "Schnelles Partnerspiel mit Bauern als Trumpf: Sie und Nord gegen das Computer-Paar.", "ja": "パートナーと組む速いトリックゲーム。あなたと北で相手ペアに挑みます。", "ko": "파트너와 함께하는 빠른 트릭 게임: 당신과 북 vs 컴퓨터 팀.", "zh": "节奏明快的搭档纸牌：你和北家对战另一对电脑。"}, cat: 'cards', icon: '🃏', hue: 210, blurb: 'Fast partner card game with bowers: you and North against the computer pair.', tag: 'partners' },
    { id: 'cribbage', name: 'Cribbage', n: {"fr": "Cribbage", "de": "Cribbage", "ja": "クリベッジ", "ko": "크리비지", "zh": "克里比奇"}, b: {"fr": "Le classique des pubs : comptez quinze, paires et suites jusqu’à 121.", "de": "Der Kneipenklassiker: Fünfzehner, Paare und Folgen zählen bis 121.", "ja": "パブの定番カードゲーム。15、ペア、ランを数えて121点を目指そう。", "ko": "펍의 고전 카드 게임: 15, 페어, 런을 세어 121점까지 달리세요.", "zh": "经典酒馆纸牌：数十五、对子和顺子，率先到121分。"}, cat: 'cards', icon: '🪵', hue: 30, blurb: 'The classic pub card game: count fifteens, pairs and runs to race to 121.', tag: 'vs computer' },
    { id: 'skat', name: 'Skat', n: {"fr": "Skat", "de": "Skat", "ja": "スカート", "ko": "스카트", "zh": "斯卡特"}, b: {"fr": "Le grand jeu de cartes allemand : enchérissez, prenez le skat et faites 61 points contre deux adversaires.", "de": "Deutschlands großes Kartenspiel: reizen, Skat aufnehmen und 61 Augen gegen zwei Gegner holen.", "ja": "ドイツの国民的カードゲーム。ビッドしてスカートを取り、2人を相手に61点を目指そう。", "ko": "독일의 대표 카드 게임: 비드하고 스카트를 가져와 두 상대에게 61점을 따내세요.", "zh": "德国最受欢迎的纸牌：叫分、拿底牌，对抗两名对手拿到61点。"}, cat: 'cards', icon: '♣️', hue: 0, blurb: 'Germany’s great card game: bid, take the skat and win 61 card points against two opponents.', tag: 'vs computer' },
    { id: 'rummy', name: 'Indian Rummy', n: {"fr": "Rami indien", "de": "Indisches Rommé", "ja": "インディアン・ラミー", "ko": "인디언 러미", "zh": "印度拉米"}, b: {"fr": "Le rami à 13 cartes joué en Inde : formez des suites pures et impures avec jokers et déclarez le premier.", "de": "13-Karten-Rommé wie in Indien: reine und unreine Folgen mit Jokern bilden und zuerst ansagen.", "ja": "インド式の13枚ラミー。ジョーカーで純粋・非純粋な順子を作り、先に宣言しよう。", "ko": "인도식 13장 러미: 조커로 순수·비순수 시퀀스를 만들고 먼저 선언하세요.", "zh": "印度式13张拉米：用百搭组成纯顺子和非纯顺子，率先宣布胡牌。"}, cat: 'cards', icon: '🀄', hue: 320, blurb: '13-card rummy as played in India: build pure and impure sequences with jokers and declare first.', tag: 'vs computer' },
    { id: 'jigsaw', name: 'Jigsaw Puzzle', n: {"fr": "Puzzle", "de": "Puzzle", "ja": "ジグソーパズル", "ko": "직소 퍼즐", "zh": "拼图"}, b: {"fr": "Des puzzles paisibles de 9, 16 ou 36 pièces. Glissez chaque pièce à sa place.", "de": "Ruhige Bildpuzzles mit 9, 16 oder 36 Teilen. Ziehen Sie jedes Teil an seinen Platz.", "ja": "9・16・36ピースののんびりパズル。ピースを正しい場所へドラッグ。", "ko": "9, 16, 36조각의 편안한 그림 퍼즐. 조각을 제자리로 끌어 놓으세요.", "zh": "9、16或36块的轻松拼图。把每块拖到正确位置。"}, cat: 'puzzle', icon: '🧩', hue: 190, blurb: 'Calm picture puzzles in 9, 16 or 36 pieces. Drag each piece into place.', tag: 'puzzle' },
    { id: 'carrom', name: 'Carrom', n: {"fr": "Carrom", "de": "Carrom", "ja": "キャロム", "ko": "캐롬", "zh": "克朗棋"}, b: {"fr": "Le jeu de pichenette préféré d’Asie du Sud : empochez vos pions et la reine rouge avant l’ordinateur.", "de": "Das beliebte Schnippspiel Südasiens: Versenken Sie Ihre Steine und die rote Dame vor dem Computer.", "ja": "南アジアで大人気のはじき遊び。コンピューターより先に自分のコマと赤いクイーンを入れよう。", "ko": "남아시아의 인기 튕기기 게임: 컴퓨터보다 먼저 내 말과 빨간 퀸을 넣으세요.", "zh": "南亚最受欢迎的弹子游戏：抢在电脑之前把你的棋子和红皇后打进袋。"}, cat: 'arcade', icon: '🎯', hue: 30, blurb: 'South Asia’s favourite flicking game: pocket your coins and the red queen before the computer.', tag: 'vs computer' },
    { id: 'snakes', net: true, name: 'Snakes & Ladders', n: {"fr": "Serpents et échelles", "de": "Schlangen und Leitern", "ja": "へびとはしご", "ko": "뱀과 사다리", "zh": "蛇梯棋"}, b: {"fr": "La course classique de 1 à 100 : grimpez aux échelles, évitez les serpents.", "de": "Das klassische Rennen von 1 bis 100: Leitern hoch, Schlangen meiden.", "ja": "1から100までの定番すごろく。はしごを登り、へびを避けよう。", "ko": "1부터 100까지 달리는 고전 게임. 사다리는 오르고 뱀은 피하세요.", "zh": "经典的1到100竞速：爬梯子，躲蛇。"}, cat: 'words', icon: '🐍', hue: 95, blurb: 'The classic race from 1 to 100: climb the ladders, dodge the snakes.', tag: '2–4 players' },
    { id: 'chinesecheckers', net: true, name: 'Chinese Checkers', n: {"fr": "Dames chinoises", "de": "Halma (Sternhalma)", "ja": "チャイニーズチェッカー", "ko": "다이아몬드 게임", "zh": "跳棋"}, b: {"fr": "Faites sauter vos dix billes de l’autre côté de l’étoile avant l’ordinateur.", "de": "Springen Sie mit Ihren zehn Kugeln über den Stern, bevor der Computer es tut.", "ja": "10個のビー玉を、コンピューターより先に星の反対側まで跳ばそう。", "ko": "구슬 10개를 컴퓨터보다 먼저 별의 반대편으로 옮기세요.", "zh": "在电脑之前把你的十颗弹珠跳到星形棋盘对面。"}, cat: 'strategy', icon: '🌟', hue: 205, blurb: 'Hop your ten marbles across the star before the computer does.', tag: 'vs computer' },
    { id: 'koikoi', name: 'Koi-Koi', n: {"fr": "Koi-Koi (hanafuda)", "de": "Koi-Koi (Hanafuda)", "ja": "花札 こいこい", "ko": "화투 코이코이", "zh": "花札：Koi-Koi"}, b: {"fr": "Le jeu de cartes à fleurs du Japon : associez les mois, formez des combinaisons, puis tentez Koi-Koi.", "de": "Japans Blumenkartenspiel: Monate paaren, Wertungen bilden und dann mit Koi-Koi alles riskieren.", "ja": "月を合わせて役を作り、「こいこい」で勝負を続けるか決める花札の定番。", "ko": "같은 달끼리 맞춰 족보를 만들고, 코이코이로 승부를 이어 갈지 정하는 일본 화투 게임.", "zh": "日本花札游戏：配对月份，凑成役，再决定要不要喊Koi-Koi赌一把。"}, cat: 'asia', icon: '🎴', hue: 330, blurb: 'Japan’s flower-card game: match the months, make scoring sets, then risk it all with Koi-Koi.', tag: 'vs computer' },
    { id: 'escoba', name: 'Escoba', n: {"fr": "Escoba", "de": "Escoba", "ja": "エスコバ", "ko": "에스코바", "zh": "扫十五 (Escoba)"}, b: {"fr": "Le jeu de cartes préféré des Espagnols : prenez des cartes qui font 15 et balayez la table.", "de": "Spaniens Lieblingskartenspiel: Karten zu 15 zusammenrechnen und den Tisch abräumen.", "ja": "合計15になる札を取って場を一掃する、スペインで人気のカードゲーム。", "ko": "합이 15가 되게 카드를 가져와 바닥을 싹 쓸어 가는 스페인 인기 카드 게임.", "zh": "西班牙最受欢迎的纸牌游戏：凑成15吃牌，把桌面扫空。"}, cat: 'cards', icon: '🪙', hue: 45, blurb: 'Spain’s favourite card game: take cards that add up to 15 and sweep the table.', tag: 'vs computer' },
    { id: 'kakuro', name: 'Kakuro', n: {"fr": "Kakuro", "de": "Kakuro", "ja": "カックロ", "ko": "가쿠로", "zh": "数和 (Kakuro)"}, b: {"fr": "Des mots croisés en chiffres : remplissez chaque bloc de chiffres différents dont la somme vaut l’indice.", "de": "Ein Kreuzworträtsel mit Zahlen: Jeder Block bekommt verschiedene Ziffern, deren Summe der Vorgabe entspricht.", "ja": "数字のクロスワード。各列に違う数字を入れ、合計をヒントの数にしよう。", "ko": "숫자로 하는 십자말풀이. 각 줄에 서로 다른 숫자를 넣어 합이 힌트가 되게 하세요.", "zh": "数字版的填字游戏：每一段都填不同的数字，使总和等于提示。"}, cat: 'puzzle', icon: '➕', hue: 175, blurb: 'A crossword with numbers: fill each run with different digits that add up to the clue.', tag: 'logic' },
    { id: 'bridges', name: 'Bridges', n: {"fr": "Ponts (Hashi)", "de": "Brücken (Hashi)", "ja": "橋をかけろ", "ko": "다리 놓기 (하시)", "zh": "数桥"}, b: {"fr": "Reliez les îles par des ponts : chacune en reçoit exactement autant que son nombre.", "de": "Verbinden Sie die Inseln mit Brücken: Jede braucht genau so viele, wie ihre Zahl sagt.", "ja": "島を橋でつなごう。どの島も数字と同じ本数の橋が必要です。", "ko": "다리로 섬을 이으세요. 섬마다 숫자만큼 다리가 있어야 합니다.", "zh": "用桥连接岛屿：每个岛的桥数要正好等于它的数字。"}, cat: 'puzzle', icon: '🌉', hue: 200, blurb: 'Join the islands with bridges: each island needs exactly as many as its number.', tag: 'logic' },
    { id: 'bingo', name: 'Bingo', n: {"fr": "Bingo", "de": "Bingo", "ja": "ビンゴ", "ko": "빙고", "zh": "宾果"}, b: {"fr": "Cochez les numéros tirés et criez BINGO avant les trois autres joueurs.", "de": "Kreuzen Sie die gezogenen Zahlen an und rufen Sie BINGO vor den drei anderen.", "ja": "呼ばれた数字に印をつけ、ほかの3人より先にビンゴ！", "ko": "불린 숫자를 표시하고 다른 세 명보다 먼저 빙고를 외치세요.", "zh": "圈出叫到的号码，抢在另外三位玩家之前喊BINGO。"}, cat: 'words', icon: '🎱', hue: 285, blurb: 'Mark the called numbers and shout BINGO before the other three players.', tag: 'vs 3 computers' },
    { id: 'codebreaker', name: 'Code Breaker', n: {"fr": "Casse-code", "de": "Code knacken", "ja": "コードブレイカー", "ko": "코드 브레이커", "zh": "猜颜色密码"}, b: {"fr": "Percez le code de couleurs caché grâce aux indices donnés après chaque essai.", "de": "Knacken Sie den verborgenen Farbcode mit den Hinweisstiften nach jedem Versuch.", "ja": "毎回のヒントを手がかりに、隠れた色のコードを当てよう。", "ko": "매번 받는 힌트로 숨겨진 색 코드를 풀어 보세요.", "zh": "根据每次猜测后的提示钉，破解隐藏的颜色密码。"}, cat: 'puzzle', icon: '🔐', hue: 260, blurb: 'Crack the hidden colour code using the clue pegs after each guess.', tag: 'logic' },
    { id: 'teenpatti', name: 'Teen Patti', n: {"fr": "Teen Patti", "de": "Teen Patti", "ja": "ティーンパティ", "ko": "틴 파티", "zh": "三张牌 (Teen Patti)"}, b: {"fr": "Le jeu de trois cartes indien, avec des jetons fictifs : misez à l’aveugle ou à vue, couchez-vous ou demandez l’abattage.", "de": "Indiens Drei-Karten-Spiel mit Spielchips: blind oder offen setzen, aussteigen oder aufdecken lassen.", "ja": "インドの3枚ポーカー（チップは遊び用）。伏せたまま賭けるか、見て賭けるか、降りるか、ショーを求めるか。", "ko": "게임용 칩으로 하는 인도의 3장 포커. 패를 안 보고 걸지, 보고 걸지, 접을지, 쇼를 요청할지 고르세요.", "zh": "印度的三张牌游戏（游戏筹码）：蒙着下注或看牌下注、弃牌，或要求比牌。"}, cat: 'cards', icon: '🪷', hue: 15, blurb: 'India’s three-card game for play chips: bet blind or seen, pack, or ask for a show.', tag: 'vs 3 bots' },
    { id: 'yukon', name: 'Yukon Solitaire', n: {"fr": "Solitaire Yukon", "de": "Yukon-Patience", "ja": "ユーコン（ソリティア）", "ko": "유콘 솔리테어", "zh": "育空纸牌"}, b: {"fr": "Comme le Solitaire, sans talon : déplacez n’importe quelle carte visible avec tout ce qu’elle porte.", "de": "Wie Solitär ohne Stapel: Jede offene Karte darf mit allem, was darauf liegt, umziehen.", "ja": "山札のないソリティア。表向きのカードは、上に重なったカードごと動かせます。", "ko": "더미가 없는 솔리테어. 앞면 카드는 위에 쌓인 카드와 함께 옮길 수 있어요.", "zh": "类似经典接龙但没有牌堆：任何翻开的牌都能连同上面的牌一起移动。"}, cat: 'cards', icon: '🏔️', hue: 185, blurb: 'Like Solitaire with no stock: move any face-up card together with everything on top of it.', tag: '1 player' },
    { id: 'killersudoku', name: 'Killer Sudoku', n: {"fr": "Killer Sudoku", "de": "Killer-Sudoku", "ja": "キラー数独", "ko": "킬러 스도쿠", "zh": "杀手数独"}, b: {"fr": "Un sudoku avec des sommes : les cages en pointillés indiquent le total de leurs chiffres.", "de": "Sudoku mit Summen: Die gepunkteten Käfige verraten, was ihre Ziffern ergeben.", "ja": "合計つきの数独。点線のケージが数字の合計を教えてくれます。", "ko": "합이 있는 스도쿠. 점선 칸막이가 안의 숫자 합을 알려 줍니다.", "zh": "带求和的数独：虚线笼子告诉你里面数字的总和。"}, cat: 'puzzle', icon: '🔢', hue: 150, blurb: 'Sudoku with sums: dotted cages tell you what their digits add up to.', tag: 'logic' },
    { id: 'hidato', name: 'Hidato', n: {"fr": "Hidato", "de": "Hidato", "ja": "ヒダト", "ko": "히다토", "zh": "数字连线（Hidato）"}, b: {"fr": "Reliez 1 au dernier nombre : chaque nombre touche le suivant, même en diagonale.", "de": "Verbinden Sie 1 mit der letzten Zahl: Jede Zahl berührt die nächste, auch schräg.", "ja": "1から最後の数までつなごう。次の数字は斜めも含めて隣にあります。", "ko": "1부터 마지막 숫자까지 이으세요. 다음 숫자는 대각선을 포함해 바로 옆에 있습니다.", "zh": "把1连到最后一个数：每个数都挨着下一个数，斜着也算。"}, cat: 'puzzle', icon: '🔗', hue: 190, blurb: 'Connect 1 to the last number: each number touches the next one, even diagonally.', tag: 'logic' },
    { id: 'shikaku', name: 'Shikaku', n: {"fr": "Shikaku", "de": "Shikaku", "ja": "四角に切れ", "ko": "시카쿠", "zh": "数方"}, b: {"fr": "Découpez la grille en rectangles : chacun contient un nombre égal à sa taille.", "de": "Teilen Sie das Gitter in Rechtecke: Jedes enthält eine Zahl, die seiner Größe entspricht.", "ja": "マス目を長方形に分けよう。数字はその長方形のマスの数です。", "ko": "격자를 직사각형으로 나누세요. 각 직사각형의 숫자는 그 칸 수와 같습니다.", "zh": "把网格分成长方形：每块里有一个数，正好等于它的大小。"}, cat: 'puzzle', icon: '🟦', hue: 210, blurb: 'Divide the grid into rectangles: each holds one number, equal to its size.', tag: 'logic' },
    { id: 'baghchal', name: 'Tigers & Goats', n: {"fr": "Tigres et chèvres", "de": "Tiger und Ziegen", "ja": "トラとヤギ", "ko": "호랑이와 염소", "zh": "虎羊棋"}, b: {"fr": "Le Bagh-Chal du Népal et de l’Inde : 4 tigres chassent, 20 chèvres tentent de les bloquer.", "de": "Bagh-Chal aus Nepal und Indien: 4 Tiger jagen, 20 Ziegen versuchen, sie einzusperren.", "ja": "ネパールとインドのバグチャル。4頭のトラが狩りをし、20頭のヤギが閉じ込めようとします。", "ko": "네팔과 인도의 바그찰. 호랑이 4마리가 사냥하고 염소 20마리가 가두려 합니다.", "zh": "来自尼泊尔和印度的“巴格查尔”：4只老虎捕猎，20只羊设法困住它们。"}, cat: 'strategy', icon: '🐯', hue: 30, blurb: 'Bagh-Chal from Nepal and India: 4 tigers hunt, 20 goats try to trap them.', tag: 'vs computer' },
    { id: 'andarbahar', name: 'Andar Bahar', n: {"fr": "Andar Bahar", "de": "Andar Bahar", "ja": "アンダー・バハー", "ko": "안다르 바하르", "zh": "安达巴哈"}, b: {"fr": "Le jeu de cartes rapide de l’Inde : la carte jumelle tombera-t-elle dedans ou dehors ?", "de": "Indiens schnelles Glücksspiel mit Karten: Landet die passende Karte innen oder außen?", "ja": "インドの手軽な運試しカード。同じ数のカードは内側と外側のどちらに出る?", "ko": "인도의 빠른 행운 카드 게임. 짝이 맞는 카드는 안쪽일까 바깥쪽일까?", "zh": "印度的快速运气纸牌游戏：配对的牌会落在里面还是外面？"}, cat: 'cards', icon: '🃏', hue: 0, blurb: 'India’s quick card game of luck: will the matching card land inside or outside?', tag: 'vs dealer' },
    { id: 'oichokabu', name: 'Oicho-Kabu', n: {"fr": "Oicho-Kabu", "de": "Oicho-Kabu", "ja": "おいちょかぶ", "ko": "오이초카부", "zh": "欧伊乔卡布"}, b: {"fr": "Le jeu japonais de cartes à fleurs : approchez-vous plus de 9 que le croupier — seul le dernier chiffre compte.", "de": "Japans Blumenkartenspiel: Kommen Sie näher an 9 als der Geber – nur die letzte Ziffer zählt.", "ja": "親より9に近づけよう。数えるのは下一桁だけ。", "ko": "딜러보다 9에 가깝게! 끝자리 숫자만 셉니다.", "zh": "日本花牌游戏：比庄家更接近9——只看个位数。"}, cat: 'asia', icon: '🌸', hue: 345, blurb: 'Japan’s flower-card game: get closer to 9 than the dealer — only the last digit counts.', tag: 'vs dealer' },
    { id: 'bingo90', name: 'Bingo 90', n: {"fr": "Bingo 90", "de": "Bingo 90", "ja": "ビンゴ90", "ko": "빙고 90", "zh": "90球宾果"}, b: {"fr": "Le bingo à 90 boules d’Espagne, du Royaume-Uni et d’Allemagne : d’abord une ligne, puis le carton plein.", "de": "Das 90-Kugel-Bingo aus Spanien, Großbritannien und Deutschland: erst eine Reihe, dann die volle Karte.", "ja": "スペイン・イギリス・ドイツで人気の90球ビンゴ。まず1列、次にカード全部!", "ko": "스페인·영국·독일의 90볼 빙고. 먼저 한 줄, 그다음 카드 전체!", "zh": "西班牙、英国和德国流行的90球宾果：先连一行，再填满整张卡。"}, cat: 'words', icon: '🎟️', hue: 355, blurb: 'The 90-ball bingo of Spain, Britain and Germany: first a line, then the full card.', tag: 'vs 3 bots' },
    { id: 'brisca', name: 'Brisca', n: {"fr": "Brisca", "de": "Brisca", "ja": "ブリスカ", "ko": "브리스카", "zh": "布里斯卡"}, b: {"fr": "Le jeu de plis préféré des Espagnols, avec le jeu de 40 cartes : remportez les as et les trois.", "de": "Spaniens beliebtestes Stichspiel mit 40 Karten: Holen Sie sich Asse und Dreien.", "ja": "スペインで大人気の40枚トリックゲーム。エースと3を取ろう。", "ko": "스페인 사람들이 가장 좋아하는 40장 트릭 게임. 에이스와 3을 따내세요.", "zh": "西班牙最受欢迎的40张牌吃墩游戏：赢下A和3。"}, cat: 'cards', icon: '🗡️', hue: 25, blurb: 'Spain’s favourite trick game with the 40-card deck: win the aces and threes.', tag: 'vs computer' },
    { id: 'chinchon', name: 'Chinchón', n: {"fr": "Chinchón", "de": "Chinchón", "ja": "チンチョン", "ko": "친촌", "zh": "钦琼"}, b: {"fr": "Le rami espagnol avec le jeu de 40 cartes : faites des brelans et des suites, puis fermez la manche.", "de": "Spanisches Rommé mit 40 Karten: Sätze und Reihen bilden, dann die Runde schließen.", "ja": "スペインの40枚ラミー。セットと順番をそろえてラウンドを閉じよう。", "ko": "40장 스페인 러미. 세트와 연속을 만들고 라운드를 닫으세요.", "zh": "用40张西班牙牌玩的拉米：组成刻子和顺子，然后收局。"}, cat: 'cards', icon: '🍷', hue: 5, blurb: 'Spanish rummy with the 40-card deck: make sets and runs, then close the round.', tag: 'vs computer' },
    { id: 'schafkopf', name: 'Schafkopf', n: {"fr": "Schafkopf", "de": "Schafkopf", "ja": "シャーフコップ", "ko": "샤프코프", "zh": "羊头牌"}, b: {"fr": "Le classique bavarois : 4 joueurs, cartes allemandes, Sauspiel avec partenaire secret, Wenz et Solo.", "de": "Der bayerische Klassiker: 4 Spieler, Blatt mit Eichel und Gras, Sauspiel mit geheimem Partner, Wenz und Solo.", "ja": "バイエルンの定番。4人、ドイツ式カード、秘密のパートナーと組むザウシュピール、ヴェンツ、ソロ。", "ko": "바이에른의 고전. 4인, 독일식 카드, 비밀 파트너와 하는 자우슈필, 벤츠, 솔로.", "zh": "巴伐利亚经典：4人、德国纸牌，有暗伙伴的“猪局”、“温茨”和“独奏”。"}, cat: 'cards', icon: '🐑', hue: 95, blurb: 'Bavaria’s classic: 4 players, German cards, Sauspiel with a secret partner, Wenz and Solo.', tag: 'vs 3 computers' },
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
  if (window.__fast) document.documentElement.dataset.fast = '1'; if (window.__motion) document.documentElement.dataset.motion = '1';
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
      h1a: 'Free games. ', h1b: 'No sign-up. No fuss.', hero: '{n} classic games that run right in your browser — on your phone, tablet or desktop. Pick one and start playing in one tap.',
      asia: 'Top 10 for Korea & Japan', asiaSub: 'Mahjong, Go-Stop, Go, Gomoku and other favourites — big, calm and easy to read.',
      cards: 'Top 10 card games', cardsSub: 'From solitaire classics to trick-takers and poker.', simple: 'Top 10 simple games', simpleSub: 'Puzzles, arcade favourites and board-game classics.',
      foot: 'Progress and statistics are stored only in your browser.', big: 'Large text', auto: 'Auto (adapts to you)', lvlUp: 'Level up ▲', lvlDown: 'Level down ▼', autoNow: 'now', online: 'Online — play a friend', createRoom: 'Create room', joinRoom: 'Join', roomCode: 'Room code', enterCode: 'Enter code', shareLink: 'Invite link', copy: 'Copy link', copied: 'Link copied', waitingFriend: 'Waiting for your friend to join…', connecting: 'Connecting…', connected: 'Connected! ', opponentLeft: 'Your opponent left or lost connection.', roomFull: 'That room is already full.', noRoom: 'No such room — check the code.', localOnly: 'Online server not set up — rooms work between tabs on this device only.', cancel: 'Cancel', youFirst: 'You play first', youSecond: 'You play second', rematchSent: 'New game started', oppNew: 'Your opponent started a new game.', oppTurn: 'Waiting for your opponent…' },
    ja: { newGame: '新しいゲーム', rules: 'ルール', stats: '成績', undo: '↶ 元に戻す', all: 'ゲーム一覧', close: '閉じる', again: 'もう一度', how: '遊び方', statsOf: '成績',
      h1a: '無料で遊べる。', h1b: '登録なし、インストールなし。', hero: 'ブラウザでそのまま遊べる定番ゲーム{n}種。スマホ・タブレット・パソコンで、ワンタップで始められます。',
      asia: '日本・韓国で人気のゲーム TOP10', asiaSub: '麻雀、花札、囲碁、五目並べなど。大きな文字で見やすく、ゆったり遊べます。',
      cards: 'トランプゲーム TOP10', cardsSub: 'ソリティアからハートやポーカーまで。', simple: 'シンプルなゲーム TOP10', simpleSub: 'パズル、アーケード、ボードゲームの定番。',
      foot: '成績や設定はお使いのブラウザにのみ保存されます。', big: '大きな文字', auto: '自動 (腕前に合わせる)', lvlUp: 'レベルアップ ▲', lvlDown: 'レベルダウン ▼', autoNow: '現在', online: 'オンライン対戦 (友だちと)', createRoom: '部屋を作る', joinRoom: '参加', roomCode: '部屋コード', enterCode: 'コードを入力', shareLink: '招待リンク', copy: 'リンクをコピー', copied: 'コピーしました', waitingFriend: '友だちの参加を待っています…', connecting: '接続中…', connected: '接続しました! ', opponentLeft: '相手が退出したか、接続が切れました。', roomFull: 'その部屋は満員です。', noRoom: '部屋が見つかりません。コードを確認してください。', localOnly: 'オンラインサーバー未設定です。この端末のタブ間でのみ遊べます。', cancel: 'キャンセル', youFirst: 'あなたが先手です', youSecond: 'あなたが後手です', rematchSent: '新しいゲームを開始しました', oppNew: '相手が新しいゲームを始めました。', oppTurn: '相手の番です…' },
    ko: { newGame: '새 게임', rules: '규칙', stats: '기록', undo: '↶ 되돌리기', all: '전체 게임', close: '닫기', again: '다시 하기', how: '게임 방법', statsOf: '기록',
      h1a: '무료 게임. ', h1b: '가입도 설치도 필요 없어요.', hero: '브라우저에서 바로 즐기는 고전 게임 {n}가지. 휴대폰, 태블릿, PC에서 한 번의 터치로 시작하세요.',
      asia: '한국·일본 인기 게임 TOP 10', asiaSub: '마작, 고스톱, 바둑, 오목 등. 큰 글씨로 편안하게 즐기세요.',
      cards: '카드 게임 TOP 10', cardsSub: '솔리테어부터 하트, 포커까지.', simple: '간단한 게임 TOP 10', simpleSub: '퍼즐, 아케이드, 보드게임 명작.',
      foot: '기록과 설정은 이 브라우저에만 저장됩니다.', big: '큰 글씨', auto: '자동 (실력에 맞춤)', lvlUp: '난이도 올림 ▲', lvlDown: '난이도 내림 ▼', autoNow: '현재', online: '온라인 대전 (친구와)', createRoom: '방 만들기', joinRoom: '입장', roomCode: '방 코드', enterCode: '코드 입력', shareLink: '초대 링크', copy: '링크 복사', copied: '복사했어요', waitingFriend: '친구가 들어오길 기다리는 중…', connecting: '연결 중…', connected: '연결되었습니다! ', opponentLeft: '상대방이 나갔거나 연결이 끊겼습니다.', roomFull: '방이 가득 찼습니다.', noRoom: '방을 찾을 수 없어요. 코드를 확인하세요.', localOnly: '온라인 서버가 설정되지 않아 이 기기의 탭끼리만 가능합니다.', cancel: '취소', youFirst: '당신이 선공입니다', youSecond: '당신이 후공입니다', rematchSent: '새 게임을 시작했어요', oppNew: '상대방이 새 게임을 시작했습니다.', oppTurn: '상대방 차례입니다…' },
    zh: { newGame: '新游戏', rules: '规则', stats: '统计', undo: '↶ 撤销', all: '全部游戏', close: '关闭', again: '再来一局', how: '玩法', statsOf: '统计',
      h1a: '免费游戏。', h1b: '无需注册，无需安装。', hero: '{n}款经典游戏，直接在浏览器中畅玩——手机、平板、电脑都可以，一键开始。',
      asia: '韩国与日本人气游戏 TOP10', asiaSub: '麻将、花斗、围棋、五子棋等——字大清晰，轻松易玩。',
      cards: '纸牌游戏 TOP10', cardsSub: '从接龙到红心大战和扑克。', simple: '简单游戏 TOP10', simpleSub: '益智、街机与经典棋类。',
      foot: '进度与统计仅保存在你的浏览器中。', big: '大字体', auto: '自动 (随水平调整)', lvlUp: '难度提升 ▲', lvlDown: '难度降低 ▼', autoNow: '当前', online: '在线对战 (与朋友)', createRoom: '创建房间', joinRoom: '加入', roomCode: '房间码', enterCode: '输入房间码', shareLink: '邀请链接', copy: '复制链接', copied: '已复制', waitingFriend: '正在等待朋友加入…', connecting: '连接中…', connected: '已连接！', opponentLeft: '对方已离开或连接中断。', roomFull: '房间已满。', noRoom: '找不到该房间，请检查房间码。', localOnly: '在线服务器未设置，仅可在本设备的标签页之间对战。', cancel: '取消', youFirst: '你先手', youSecond: '你后手', rematchSent: '已开始新一局', oppNew: '对方开始了新的一局。', oppTurn: '等待对方落子…' },
    fr: { newGame: 'Nouvelle partie', rules: 'Règles', stats: 'Statistiques', undo: '↶ Annuler', all: 'Tous les jeux', close: 'Fermer', again: 'Rejouer', how: 'règles du jeu', statsOf: 'statistiques',
      h1a: 'Jeux gratuits. ', h1b: 'Sans inscription. Sans tracas.', hero: '{n} jeux classiques qui se jouent directement dans votre navigateur — sur téléphone, tablette ou ordinateur. Choisissez-en un et jouez en un seul clic.',
      asia: 'Top 10 Corée & Japon', asiaSub: 'Mah-jong, Go-Stop, Go, Gomoku et autres favoris — grands, calmes et faciles à lire.',
      cards: 'Top 10 des jeux de cartes', cardsSub: 'Des solitaires classiques aux jeux de levées et au poker.', simple: 'Top 10 des jeux simples', simpleSub: 'Casse-têtes, jeux d’arcade et classiques de plateau.',
      foot: 'Votre progression et vos statistiques restent uniquement dans votre navigateur.', big: 'Grands caractères', auto: 'Auto (s’adapte à vous)', lvlUp: 'Niveau supérieur ▲', lvlDown: 'Niveau inférieur ▼', autoNow: 'actuel', online: 'En ligne — jouer avec un ami', createRoom: 'Créer un salon', joinRoom: 'Rejoindre', roomCode: 'Code du salon', enterCode: 'Saisir le code', shareLink: 'Lien d’invitation', copy: 'Copier le lien', copied: 'Lien copié', waitingFriend: 'En attente de votre ami…', connecting: 'Connexion…', connected: 'Connecté ! ', opponentLeft: 'Votre adversaire est parti ou la connexion est perdue.', roomFull: 'Ce salon est déjà complet.', noRoom: 'Salon introuvable — vérifiez le code.', localOnly: 'Serveur en ligne non configuré — les salons fonctionnent seulement entre onglets de cet appareil.', cancel: 'Annuler', youFirst: 'Vous jouez en premier', youSecond: 'Vous jouez en second', rematchSent: 'Nouvelle partie lancée', oppNew: 'Votre adversaire a lancé une nouvelle partie.', oppTurn: 'En attente de l’adversaire…' },
    de: { newGame: 'Neues Spiel', rules: 'Regeln', stats: 'Statistik', undo: '↶ Zurück', all: 'Alle Spiele', close: 'Schließen', again: 'Nochmal spielen', how: 'Spielanleitung', statsOf: 'Statistik',
      h1a: 'Kostenlose Spiele. ', h1b: 'Ohne Anmeldung. Ohne Umstände.', hero: '{n} klassische Spiele, direkt im Browser — auf Handy, Tablet oder Computer. Spiel auswählen und mit einem Klick loslegen.',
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
    return msgT(w); // anything else: the in-game message table (js/lang/msgs.js)
  };
  // in-game messages (status line, toasts, result dialogs): exact or template match against js/lang/msgs.js, otherwise unchanged
  let msgIdx = null;
  const msgT = s => {
    const lang = getLang(); if (lang === 'en' || typeof s !== 'string' || !s || !window.SEL_MSG) return s;
    const M = window.SEL_MSG, k = M.order.indexOf(lang); if (k < 0) return s;
    if (!msgIdx) { msgIdx = { exact: new Map(), tpl: [] }; M.rows.forEach(r => { if (r[0].includes('{}')) msgIdx.tpl.push([new RegExp('^' + r[0].replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\}/g, '([\\s\\S]+?)') + '$'), r]); else msgIdx.exact.set(r[0], r); }); }
    const col = txt => { const plain = txt.replace(/<[^>]*>/g, '').trim().toLowerCase(); const whole = M.col.find(c => c[0] === plain); if (whole) return txt.replace(/>([^<]+)</, '>' + whole[k + 1] + '<').replace(/^[^<]+$/, whole[k + 1]); return txt.replace(/\b(red|white|black|yellow|blue)\b/gi, w => (M.col.find(c => c[0] === w.toLowerCase()) || [0, w, w, w, w, w, w, w, w])[k + 1]); };
    const one = t => { const e = msgIdx.exact.get(t); if (e) return e[k + 1]; for (const [re, r] of msgIdx.tpl) { const m = t.match(re); if (m) { let i = 0; return r[k + 1].replace(/\{\}/g, () => col(m[++i])); } } return null; };
    const wrap = s.match(/^<p>([\s\S]*)<\/p>$/); const t = one(s) ?? (wrap ? (() => { const r = one(wrap[1]); return r == null ? null : '<p>' + r + '</p>'; })() : null);
    return t == null ? s : t;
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
    en: { daily: 'Daily challenge', dailySub: 'The same deal for everyone today. Finish it and keep your streak going.', dailyPlay: '▶ Play today’s challenge', dailyBtn: '📅 Daily challenge', dailyOff: '← Normal game', dailyBanner: 'Daily challenge · same deal for everyone today', dailyDone: 'Daily challenge complete!', streakLbl: 'day streak', doneToday: '✓ done today', notYet: 'not played yet', moreDaily: 'More daily games', share: 'Share', copied: 'Copied — paste it anywhere', lbBtn: '🏆 Today’s top 10', lbTitle: 'Today’s top 10', lbNick: 'Your name', lbSubmit: '🏆 Submit score', lbSent: 'Score submitted', lbEmpty: 'No scores yet — be the first!', lbFail: 'Could not reach the leaderboard' },
    fr: { daily: 'Défi du jour', dailySub: 'La même donne pour tous aujourd’hui. Terminez-la et gardez votre série.', dailyPlay: '▶ Jouer le défi du jour', dailyBtn: '📅 Défi du jour', dailyOff: '← Partie normale', dailyBanner: 'Défi du jour · la même donne pour tous aujourd’hui', dailyDone: 'Défi du jour réussi !', streakLbl: 'jours de suite', doneToday: '✓ fait aujourd’hui', notYet: 'pas encore joué', moreDaily: 'Autres jeux du jour', share: 'Partager', copied: 'Copié — collez-le où vous voulez', lbBtn: '🏆 Top 10 du jour', lbTitle: 'Top 10 du jour', lbNick: 'Votre nom', lbSubmit: '🏆 Envoyer le score', lbSent: 'Score envoyé', lbEmpty: 'Aucun score pour l’instant — soyez le premier !', lbFail: 'Classement inaccessible' },
    de: { daily: 'Tagesaufgabe', dailySub: 'Heute für alle dasselbe Spiel. Schaffe es und halte deine Serie am Laufen.', dailyPlay: '▶ Heutige Aufgabe spielen', dailyBtn: '📅 Tagesaufgabe', dailyOff: '← Normales Spiel', dailyBanner: 'Tagesaufgabe · heute für alle dasselbe Spiel', dailyDone: 'Tagesaufgabe geschafft!', streakLbl: 'Tage in Folge', doneToday: '✓ heute erledigt', notYet: 'noch nicht gespielt', moreDaily: 'Weitere Tagesspiele', share: 'Teilen', copied: 'Kopiert — überall einfügen', lbBtn: '🏆 Heutige Top 10', lbTitle: 'Heutige Top 10', lbNick: 'Dein Name', lbSubmit: '🏆 Punktzahl senden', lbSent: 'Punktzahl gesendet', lbEmpty: 'Noch keine Ergebnisse — sei der Erste!', lbFail: 'Bestenliste nicht erreichbar' },
    ja: { daily: '今日のチャレンジ', dailySub: '今日は全員が同じ配置です。クリアして連続記録を伸ばしましょう。', dailyPlay: '▶ 今日のチャレンジを遊ぶ', dailyBtn: '📅 今日のチャレンジ', dailyOff: '← 通常のゲーム', dailyBanner: '今日のチャレンジ · 今日は全員が同じ配置', dailyDone: '今日のチャレンジ達成！', streakLbl: '日連続', doneToday: '✓ 今日はクリア済み', notYet: 'まだ遊んでいません', moreDaily: 'ほかの今日のゲーム', share: '共有', copied: 'コピーしました。好きな場所に貼り付けてください', lbBtn: '🏆 今日のトップ10', lbTitle: '今日のトップ10', lbNick: 'お名前', lbSubmit: '🏆 スコアを送る', lbSent: 'スコアを送信しました', lbEmpty: 'まだスコアがありません。一番乗りになりましょう！', lbFail: 'ランキングに接続できません' },
    ko: { daily: '오늘의 도전', dailySub: '오늘은 모두가 같은 판입니다. 완료하고 연속 기록을 이어가세요.', dailyPlay: '▶ 오늘의 도전 하기', dailyBtn: '📅 오늘의 도전', dailyOff: '← 일반 게임', dailyBanner: '오늘의 도전 · 오늘은 모두 같은 판', dailyDone: '오늘의 도전 완료!', streakLbl: '일 연속', doneToday: '✓ 오늘 완료', notYet: '아직 안 함', moreDaily: '다른 오늘의 게임', share: '공유', copied: '복사했습니다. 원하는 곳에 붙여넣으세요', lbBtn: '🏆 오늘의 TOP 10', lbTitle: '오늘의 TOP 10', lbNick: '이름', lbSubmit: '🏆 점수 보내기', lbSent: '점수를 보냈습니다', lbEmpty: '아직 점수가 없습니다. 첫 번째가 되세요!', lbFail: '순위표에 연결할 수 없습니다' },
    zh: { daily: '每日挑战', dailySub: '今天所有人玩同一局。完成它，保持连续记录。', dailyPlay: '▶ 玩今天的挑战', dailyBtn: '📅 每日挑战', dailyOff: '← 普通游戏', dailyBanner: '每日挑战 · 今天所有人同一局', dailyDone: '每日挑战完成！', streakLbl: '天连续', doneToday: '✓ 今天已完成', notYet: '今天还没玩', moreDaily: '更多每日游戏', share: '分享', copied: '已复制，可粘贴到任何地方', lbBtn: '🏆 今日前10名', lbTitle: '今日前10名', lbNick: '你的名字', lbSubmit: '🏆 提交成绩', lbSent: '成绩已提交', lbEmpty: '还没有成绩，来当第一名吧！', lbFail: '无法连接排行榜' },
    es: { daily: 'Reto diario', dailySub: 'La misma partida para todos hoy. Complétala y mantén tu racha.', dailyPlay: '▶ Jugar el reto de hoy', dailyBtn: '📅 Reto diario', dailyOff: '← Partida normal', dailyBanner: 'Reto diario · la misma partida para todos hoy', dailyDone: '¡Reto diario completado!', streakLbl: 'días seguidos', doneToday: '✓ hecho hoy', notYet: 'aún sin jugar', moreDaily: 'Más juegos diarios', share: 'Compartir', copied: 'Copiado: pégalo donde quieras', lbBtn: '🏆 Top 10 de hoy', lbTitle: 'Top 10 de hoy', lbNick: 'Tu nombre', lbSubmit: '🏆 Enviar puntuación', lbSent: 'Puntuación enviada', lbEmpty: 'Aún no hay puntuaciones: ¡sé el primero!', lbFail: 'No se pudo conectar con la clasificación' },
    hi: { daily: 'रोज़ की चुनौती', dailySub: 'आज सबके लिए एक ही खेल है। इसे पूरा करें और अपनी लगातार कड़ी बनाए रखें।', dailyPlay: '▶ आज की चुनौती खेलें', dailyBtn: '📅 रोज़ की चुनौती', dailyOff: '← सामान्य खेल', dailyBanner: 'रोज़ की चुनौती · आज सबके लिए एक ही खेल', dailyDone: 'रोज़ की चुनौती पूरी!', streakLbl: 'दिन लगातार', doneToday: '✓ आज पूरा हुआ', notYet: 'अभी खेला नहीं', moreDaily: 'और रोज़ के खेल', share: 'साझा करें', copied: 'कॉपी हो गया, कहीं भी चिपकाएँ', lbBtn: '🏆 आज के टॉप 10', lbTitle: 'आज के टॉप 10', lbNick: 'आपका नाम', lbSubmit: '🏆 स्कोर भेजें', lbSent: 'स्कोर भेज दिया गया', lbEmpty: 'अभी कोई स्कोर नहीं, पहले बनें!', lbFail: 'लीडरबोर्ड से जुड़ नहीं सका' },
    ar: { daily: 'تحدي اليوم', dailySub: 'اللعبة نفسها للجميع اليوم. أكملها واحتفظ بسلسلتك.', dailyPlay: '▶ العب تحدي اليوم', dailyBtn: '📅 تحدي اليوم', dailyOff: '← لعبة عادية', dailyBanner: 'تحدي اليوم · اللعبة نفسها للجميع اليوم', dailyDone: 'اكتمل تحدي اليوم!', streakLbl: 'أيام متتالية', doneToday: '✓ تم اليوم', notYet: 'لم تُلعب بعد', moreDaily: 'المزيد من ألعاب اليوم', share: 'مشاركة', copied: 'تم النسخ، الصقه في أي مكان', lbBtn: '🏆 أفضل 10 اليوم', lbTitle: 'أفضل 10 اليوم', lbNick: 'اسمك', lbSubmit: '🏆 أرسل النتيجة', lbSent: 'تم إرسال النتيجة', lbEmpty: 'لا نتائج بعد، كن الأول!', lbFail: 'تعذّر الاتصال بلوحة الصدارة' },
  };
  Object.keys(DAILYT).forEach(l => { Object.assign(T[l] || (T[l] = {}), DAILYT[l]); const w = WORDS[l] || (WORDS[l] = {}); Object.assign(w, DIFFW[l]); Object.keys(DIFFW[l]).forEach(k => { w[k.charAt(0).toLowerCase() + k.slice(1)] = DIFFW[l][k].charAt(0).toLowerCase() + DIFFW[l][k].slice(1); }); });

  // ---- daily challenge: same shuffle for everybody on a given UTC day ----
  const DAILY = ['wordguess', 'wordsearch', 'klondike', 'spider', 'freecell', 'pyramid', 'tripeaks', '2048', 'minesweeper', 'sudoku', 'nonogram', 'sliding', 'lightsout', 'memory', 'mahjong', 'shisen', 'snake', 'tetris', 'battleship', 'simon'];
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
  function markDaily(gid) { const d = dailyDays(), k = todayStr(); d[k] = d[k] || []; if (!d[k].includes(gid)) { d[k].push(gid); track('daily', { game: gid }); } store.set('daily', { days: d }); }
  const dailyPick = () => DAILY[hashStr('pick' + todayStr()) % DAILY.length];
  // three featured challenges per day (distinct, stable for the UTC day); the rest stay one tap away
  const dailyPicks = (n) => { const out = [dailyPick()]; let k = 0; while (out.length < Math.min(n || 3, DAILY.length)) { const g = DAILY[hashStr('pick' + k++ + todayStr()) % DAILY.length]; if (!out.includes(g)) out.push(g); } return out; };

  // ---- daily leaderboard (optional: needs Upstash Redis behind api/scores.js) ----
  const LB_LOWER = ['wordguess', 'wordsearch', 'freecell', 'pyramid', 'nonogram', 'sliding', 'lightsout', 'mahjong', 'shisen', 'sudoku', 'memory', 'minesweeper'];
  const LB_TIME = ['wordsearch', 'freecell', 'nonogram', 'mahjong', 'shisen', 'sudoku', 'memory', 'minesweeper'];
  const BEST_CEL = ['snake', 'tetris', 'breakout', 'simon', 'blackjack'];
  const SCORE_DAILY = ['snake', 'tetris', '2048', 'simon'];
  // leaderboard: served by the /api/scores function on this site (see api/scores.js); switched on with SEL_NET.scores
  const lbCfg = () => { const n = window.SEL_NET; if (!n || !n.scores) return null; return { url: typeof n.scores === 'string' ? n.scores : '/api/scores' }; };
  // ---- trophy room: totals, streaks, medals (all from this browser's saved stats) ----
  function trophyData() {
    const per = GAMES.map(g => { const st = store.get('stats.' + g.id, null); return { id: g.id, played: st ? st.played : 0, won: st ? st.won : 0 }; });
    const days = dailyDays(), keys = Object.keys(days).filter(k => (days[k] || []).length).sort();
    let best = 0, run = 0, prev = null; keys.forEach(k => { const t = Date.parse(k + 'T00:00:00Z'); run = (prev !== null && t - prev === 864e5) ? run + 1 : 1; prev = t; best = Math.max(best, run); });
    const played = per.reduce((a, x) => a + x.played, 0), won = per.reduce((a, x) => a + x.won, 0), kinds = per.filter(x => x.played > 0).length, tripleDay = keys.some(k => days[k].length >= 3);
    const medals = [
      { id: 'first', icon: '🥇', have: Math.min(won, 1), need: 1 }, { id: 'wins25', icon: '🏆', have: Math.min(won, 25), need: 25 }, { id: 'explorer', icon: '🧭', have: Math.min(kinds, 10), need: 10 },
      { id: 'streak3', icon: '🔥', have: Math.min(best, 3), need: 3 }, { id: 'streak7', icon: '🌟', have: Math.min(best, 7), need: 7 }, { id: 'triple', icon: '🎩', have: tripleDay ? 3 : Math.min(keys.reduce((m, k) => Math.max(m, days[k].length), 0), 3), need: 3 },
    ].map(m => Object.assign(m, { earned: m.have >= m.need, name: tr('m_' + m.id), desc: tr('m_' + m.id + 'D') }));
    return { played, won, kinds, streak: dailyStreak(), best, days, per, medals };
  }
  function checkMedals() {
    const have = store.get('medals', []), now = trophyData().medals.filter(m => m.earned), fresh = now.filter(m => !have.includes(m.id));
    if (fresh.length) { store.set('medals', now.map(m => m.id)); fresh.forEach((m, i) => track('medal', { medal: m.id })), fresh.forEach((m, i) => setTimeout(() => toast('🏅 ' + tr('newMedal') + ': ' + m.icon + ' ' + m.name, 4200), 900 + i * 400)); }
    return fresh;
  }
  const ADST = {
    en: { consentText: 'We would like to show ads to keep the games free. Ads may use cookies. You can say no and still play everything.', consentYes: 'Accept ads', consentNo: 'No thanks', consentPriv: 'Privacy', consentSet: 'Ad choices', adLbl: 'Advertisement' },
    zh: { consentText: '我们希望展示广告以保持游戏免费。广告可能使用 Cookie。你可以拒绝,仍可畅玩所有游戏。', consentYes: '接受广告', consentNo: '不用了', consentPriv: '隐私', consentSet: '广告选择', adLbl: '广告' },
    hi: { consentText: 'खेलों को मुफ़्त रखने के लिए हम विज्ञापन दिखाना चाहते हैं। विज्ञापन कुकीज़ का उपयोग कर सकते हैं। आप मना कर सकते हैं और फिर भी सब कुछ खेल सकते हैं।', consentYes: 'विज्ञापन स्वीकारें', consentNo: 'नहीं, धन्यवाद', consentPriv: 'गोपनीयता', consentSet: 'विज्ञापन विकल्प', adLbl: 'विज्ञापन' },
    es: { consentText: 'Nos gustaría mostrar anuncios para mantener los juegos gratis. Los anuncios pueden usar cookies. Puedes decir que no y seguir jugando a todo.', consentYes: 'Aceptar anuncios', consentNo: 'No, gracias', consentPriv: 'Privacidad', consentSet: 'Opciones de anuncios', adLbl: 'Publicidad' },
    ar: { consentText: 'نود عرض إعلانات لإبقاء الألعاب مجانية. قد تستخدم الإعلانات ملفات تعريف الارتباط. يمكنك الرفض ومواصلة اللعب بكل شيء.', consentYes: 'قبول الإعلانات', consentNo: 'لا، شكرًا', consentPriv: 'الخصوصية', consentSet: 'خيارات الإعلانات', adLbl: 'إعلان' },
    fr: { consentText: 'Nous aimerions afficher des publicités pour garder les jeux gratuits. Elles peuvent utiliser des cookies. Vous pouvez refuser et jouer à tout quand même.', consentYes: 'Accepter les pubs', consentNo: 'Non merci', consentPriv: 'Confidentialité', consentSet: 'Choix publicitaires', adLbl: 'Publicité' },
    de: { consentText: 'Wir möchten Werbung zeigen, damit die Spiele kostenlos bleiben. Werbung kann Cookies nutzen. Sie können ablehnen und trotzdem alles spielen.', consentYes: 'Werbung erlauben', consentNo: 'Nein danke', consentPriv: 'Datenschutz', consentSet: 'Werbe-Einstellungen', adLbl: 'Werbung' },
    ja: { consentText: 'ゲームを無料で提供するため、広告を表示したいと考えています。広告はCookieを使うことがあります。断っても、すべて遊べます。', consentYes: '広告を許可', consentNo: '許可しない', consentPriv: 'プライバシー', consentSet: '広告の設定', adLbl: '広告' },
    ko: { consentText: '게임을 무료로 유지하기 위해 광고를 표시하려고 합니다. 광고는 쿠키를 사용할 수 있습니다. 거절하셔도 모든 게임을 즐기실 수 있습니다.', consentYes: '광고 허용', consentNo: '괜찮습니다', consentPriv: '개인정보', consentSet: '광고 설정', adLbl: '광고' },
  };
  Object.keys(ADST).forEach(l => Object.assign(T[l] || (T[l] = {}), ADST[l]));
  // ---- ads (off until js/site-config.js says ads.enabled) + consent banner. No ad script, cookie or layout space before consent. ----
  const consent = () => store.get('consent', null);
  function adSlot(where, host, mode) {
    const a = (window.SEL_SITE || {}).ads; if (!a || !a.enabled || !a.client || !(a.slots || {})[where] || consent() !== 'all' || !host) return;
    if (document.querySelector('.adslot[data-where="' + where + '"]')) return;
    const box = el('div', { class: 'adslot', 'data-where': where, role: 'complementary', 'aria-label': tr('adLbl') }, el('small', { text: tr('adLbl') }));
    const ins = el('ins', { class: 'adsbygoogle', style: 'display:block', 'data-ad-client': a.client, 'data-ad-slot': a.slots[where], 'data-ad-format': 'auto', 'data-full-width-responsive': 'true' }); box.append(ins);
    host[mode || 'append'](box);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* ad blockers etc. must never break a game */ }
  }
  function placeAds() {
    const page = document.body.dataset.page;
    if (page === 'home') adSlot('home', $('#cards'), 'before');
    if (page === 'play') adSlot('play', $('main.wrap'), 'append');
  }
  function showConsent() {
    const old = $('#consentBar'); if (old) old.remove();
    const set = v => { store.set('consent', v); const b = $('#consentBar'); if (b) b.remove(); if (v === 'all') loadAds(); else document.querySelectorAll('.adslot').forEach(x => x.remove()); };
    const bar = el('div', { id: 'consentBar', class: 'consent', role: 'dialog', 'aria-label': tr('consentSet') },
      el('p', { text: tr('consentText') + ' ' }, el('a', { href: (document.body.dataset.page === 'play' || document.body.dataset.page === 'home' ? '' : '') + 'privacy.html', text: tr('consentPriv') })),
      el('div', { class: 'consent-btns' }, el('button', { class: 'btn primary', id: 'consentYes', text: tr('consentYes'), onclick: () => set('all') }), el('button', { class: 'btn', id: 'consentNo', text: tr('consentNo'), onclick: () => set('necessary') })));
    document.body.append(bar);
  }
  function loadAds() {
    const a = (window.SEL_SITE || {}).ads; if (!a || !a.enabled || consent() !== 'all') return;
    if (!document.querySelector('script[data-sel-ads]')) { const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.dataset.selAds = '1'; s.src = a.src || ('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(a.client)); document.head.append(s); }
    placeAds();
  }
  async function initAds() {
    if (!window.SEL_SITE) await new Promise(r => { const q = document.createElement('script'); q.src = 'js/site-config.js'; q.onload = q.onerror = r; document.head.append(q); });
    const a = (window.SEL_SITE || {}).ads; if (!a || !a.enabled || !a.client) return;
    const foot = $('.site-foot'); if (foot) foot.append(' · ', el('a', { href: '#', id: 'consentLink', text: tr('consentSet'), onclick: e => { e.preventDefault(); showConsent(); } }));
    if (consent() === null && a.consent !== 'off') showConsent(); else if (a.consent === 'off' && consent() === null) { store.set('consent', 'all'); loadAds(); } else loadAds();
  }
  // ---- optional privacy-friendly analytics (Plausible-style script; configured in js/site-config.js) ----
  const evq = [];
  function track(name, props) { try { if (typeof window.plausible === 'function') window.plausible(name, props ? { props } : undefined); else if ((window.SEL_SITE || {}).analytics) evq.push([name, props]); } catch (e) { /* analytics must never break a game */ } }
  async function initAnalytics() {
    if (!window.SEL_SITE) await new Promise(r => { const q = document.createElement('script'); q.src = 'js/site-config.js'; q.onload = q.onerror = r; document.head.append(q); });
    const a = (window.SEL_SITE || {}).analytics; if (!a || !a.src || document.querySelector('script[data-sel-analytics]')) return;
    window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
    const sc = document.createElement('script'); sc.defer = true; sc.src = a.src; if (a.domain) sc.dataset.domain = a.domain; sc.dataset.selAnalytics = '1'; document.head.append(sc);
    evq.splice(0).forEach(e => track(e[0], e[1]));
  }
  // ---- save code: progress (stats, daily streak, medals, settings) as a text code to copy to another device — no account, nothing uploaded ----
  const SAVET = {
    en: { saveTitle: 'Save your progress', saveHint: 'Playing on a new phone or cleared your browser? Copy this code (or download the file) and paste it on the other device.', saveCopy: 'Copy save code', saveDl: 'Download file', saveRestore: 'Restore', savePh: 'Paste a save code here', saveCopied: 'Save code copied', saveDone: 'Progress restored', saveBad: 'That save code is not valid', saveAsk: 'Replace the progress on this device with the saved one?' },
    zh: { saveTitle: '保存你的进度', saveHint: '换了新手机或清除了浏览器?复制此代码(或下载文件),在另一台设备上粘贴即可。', saveCopy: '复制存档码', saveDl: '下载文件', saveRestore: '恢复', savePh: '在此粘贴存档码', saveCopied: '存档码已复制', saveDone: '进度已恢复', saveBad: '存档码无效', saveAsk: '用存档替换这台设备上的进度吗?' },
    hi: { saveTitle: 'अपनी प्रगति सहेजें', saveHint: 'नया फ़ोन है या ब्राउज़र साफ़ किया? यह कोड कॉपी करें (या फ़ाइल डाउनलोड करें) और दूसरे डिवाइस पर पेस्ट करें।', saveCopy: 'सेव कोड कॉपी करें', saveDl: 'फ़ाइल डाउनलोड करें', saveRestore: 'बहाल करें', savePh: 'यहाँ सेव कोड पेस्ट करें', saveCopied: 'सेव कोड कॉपी हो गया', saveDone: 'प्रगति बहाल हो गई', saveBad: 'यह सेव कोड मान्य नहीं है', saveAsk: 'इस डिवाइस की प्रगति को सहेजी हुई प्रगति से बदलें?' },
    es: { saveTitle: 'Guarda tu progreso', saveHint: '¿Móvil nuevo o navegador borrado? Copia este código (o descarga el archivo) y pégalo en el otro dispositivo.', saveCopy: 'Copiar código', saveDl: 'Descargar archivo', saveRestore: 'Restaurar', savePh: 'Pega aquí un código de guardado', saveCopied: 'Código copiado', saveDone: 'Progreso restaurado', saveBad: 'Ese código no es válido', saveAsk: '¿Reemplazar el progreso de este dispositivo por el guardado?' },
    ar: { saveTitle: 'احفظ تقدمك', saveHint: 'هاتف جديد أو مسحت المتصفح؟ انسخ هذا الرمز (أو نزّل الملف) والصقه على الجهاز الآخر.', saveCopy: 'نسخ رمز الحفظ', saveDl: 'تنزيل الملف', saveRestore: 'استعادة', savePh: 'الصق رمز الحفظ هنا', saveCopied: 'تم نسخ الرمز', saveDone: 'تمت استعادة التقدم', saveBad: 'رمز الحفظ غير صالح', saveAsk: 'استبدال التقدم على هذا الجهاز بالمحفوظ؟' },
    fr: { saveTitle: 'Sauvegardez votre progression', saveHint: 'Nouveau téléphone ou navigateur vidé ? Copiez ce code (ou téléchargez le fichier) et collez-le sur l’autre appareil.', saveCopy: 'Copier le code', saveDl: 'Télécharger le fichier', saveRestore: 'Restaurer', savePh: 'Collez ici un code de sauvegarde', saveCopied: 'Code copié', saveDone: 'Progression restaurée', saveBad: 'Ce code n’est pas valide', saveAsk: 'Remplacer la progression de cet appareil par celle sauvegardée ?' },
    de: { saveTitle: 'Fortschritt sichern', saveHint: 'Neues Handy oder Browser geleert? Kopieren Sie diesen Code (oder laden Sie die Datei herunter) und fügen Sie ihn auf dem anderen Gerät ein.', saveCopy: 'Code kopieren', saveDl: 'Datei herunterladen', saveRestore: 'Wiederherstellen', savePh: 'Sicherungscode hier einfügen', saveCopied: 'Code kopiert', saveDone: 'Fortschritt wiederhergestellt', saveBad: 'Dieser Code ist ungültig', saveAsk: 'Fortschritt auf diesem Gerät durch den gesicherten ersetzen?' },
    ja: { saveTitle: '記録を保存', saveHint: '機種変更やブラウザの消去に備えて、このコードをコピー(またはファイルを保存)し、別の端末に貼り付けてください。', saveCopy: 'コードをコピー', saveDl: 'ファイルを保存', saveRestore: '復元', savePh: 'ここに保存コードを貼り付け', saveCopied: 'コードをコピーしました', saveDone: '記録を復元しました', saveBad: '保存コードが正しくありません', saveAsk: 'この端末の記録を保存した記録で置き換えますか?' },
    ko: { saveTitle: '기록 저장', saveHint: '새 폰으로 바꾸거나 브라우저를 비웠나요? 이 코드를 복사하거나 파일을 내려받아 다른 기기에 붙여 넣으세요.', saveCopy: '저장 코드 복사', saveDl: '파일 내려받기', saveRestore: '복원', savePh: '여기에 저장 코드를 붙여 넣으세요', saveCopied: '저장 코드를 복사했습니다', saveDone: '기록을 복원했습니다', saveBad: '저장 코드가 올바르지 않습니다', saveAsk: '이 기기의 기록을 저장된 기록으로 바꿀까요?' },
  };
  Object.keys(SAVET).forEach(l => Object.assign(T[l] || (T[l] = {}), SAVET[l]));
  const SAVE_SKIP = /^sel\.(consent|medals_seen)$/;
  const b64e = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0)));
  const sum = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function saveExport() {
    const data = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('sel.') && !SAVE_SKIP.test(k)) data[k] = localStorage.getItem(k); } } catch (e) { /* storage blocked */ }
    const body = b64e(JSON.stringify({ v: 1, at: Date.now(), data })); return 'SEL1.' + body + '.' + sum(body);
  }
  function saveImport(code) {
    try {
      const m = String(code || '').trim().match(/^SEL1\.([A-Za-z0-9_-]+)\.([a-z0-9]+)$/); if (!m || sum(m[1]) !== m[2]) return { ok: false };
      const o = JSON.parse(b64d(m[1])); if (!o || o.v !== 1 || typeof o.data !== 'object') return { ok: false };
      const keys = Object.keys(o.data).filter(k => /^sel\.[\w.-]+$/.test(k) && !SAVE_SKIP.test(k) && typeof o.data[k] === 'string'); keys.forEach(k => localStorage.setItem(k, o.data[k]));
      return { ok: true, keys: keys.length };
    } catch (e) { return { ok: false }; }
  }
  function initBig() {
    const apply = on => { if (on) document.documentElement.dataset.big = '1'; else delete document.documentElement.dataset.big; };
    apply(!!store.get('big', false));
    const b = $('#bigBtn');
    if (b) { b.addEventListener('click', () => { const on = !document.documentElement.dataset.big; apply(on); store.set('big', on); b.setAttribute('aria-pressed', on); }); b.setAttribute('aria-pressed', !!document.documentElement.dataset.big); }
  }
  const SKINS = [['retro', 'skinRetro'], ['modern', 'skinModern'], ['classic', 'skinClassic'], ['contrast', 'skinContrast'], ['arcade', 'skinArcade'], ['sakura', 'skinSakura'], ['casino', 'skinCasino']];
  const SKIN_ICON = { retro: '🕹️', modern: '✨', classic: '📜', contrast: '◐', arcade: '👾', sakura: '🌸', casino: '🎰' };
  const lookLabel = v => { const lb = $('#lookBtn'); if (lb) { lb.textContent = '🎨 ' + SKIN_ICON[v]; lb.title = tr('skinLbl') + ': ' + tr(SKINS.find(x => x[0] === v)[1]); lb.setAttribute('aria-label', lb.title); } };
  // switches the look instantly (no reload): swaps the skin stylesheet and lets every picker follow
  function applySkin(v) {
    if (!SKINS.some(x => x[0] === v)) return;
    document.documentElement.dataset.skin = v; store.set('skin', v);
    document.querySelectorAll('link[href*="css/skin-"]').forEach(l => l.remove());
    if (v !== 'modern') { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = (document.querySelector('link[href$="css/style.css"]') || { getAttribute: () => 'css/style.css' }).getAttribute('href').replace('style.css', 'skin-' + v + '.css'); document.head.append(l); }
    document.querySelectorAll('.skinsel').forEach(s => { s.value = v; });
    lookLabel(v); window.dispatchEvent(new CustomEvent('sel-skin', { detail: v }));
  }
  function initSkin() {
    const th = $('#themeBtn'); if (!th) return;
    const cur = document.documentElement.dataset.skin || 'retro';
    const mk = id => { const s = el('select', { id, class: 'icon-btn langsel skinsel', 'aria-label': tr('skinLbl'), title: tr('skinLbl') }); SKINS.forEach(([v, k]) => s.append(el('option', { value: v, text: tr(k) }))); s.value = cur; s.addEventListener('change', () => applySkin(s.value)); return s; };
    th.before(mk('skinSel'));
    // one tap cycles through every look (also on phones, where the drop-down is hidden)
    const lb = el('button', { class: 'icon-btn', id: 'lookBtn', onclick: () => { const c = document.documentElement.dataset.skin || 'retro'; applySkin(SKINS[(SKINS.findIndex(x => x[0] === c) + 1) % SKINS.length][0]); } }); th.before(lb); lookLabel(cur);
    // the home page footer carries a labelled copy
    const foot = $('.site-foot');
    if (foot) foot.after(el('p', { class: 'skinrow' }, el('label', null, tr('skinLbl') + ': ', mk('skinSel2'))));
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
    msg = msgT(msg);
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
  // ---------- motion, sound and celebration ----------
  const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const motionOn = () => !reducedMotion() && (!window.__fast || !!window.__motion);
  let actx = null;
  const soundOn = () => store.get('sound', true) !== false;
  function tone(freq, t0, dur, type, vol) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + t0;
      o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .12, t + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + .05);
    } catch (e) { /* audio is optional */ }
  }
  function playSound(kind) {
    if (!soundOn()) return;
    if (kind === 'win') { [523, 659, 784, 1047].forEach((f, k) => tone(f, k * .11, .28)); [784, 988, 1175].forEach(f => tone(f, .5, .7, 'sine', .08)); }
    else if (kind === 'best') [659, 880, 1175].forEach((f, k) => tone(f, k * .1, .3));
    else if (kind === 'lose') [392, 330, 262].forEach((f, k) => tone(f, k * .16, .35, 'sine', .1));
  }
  // confetti: two cannons from the bottom corners plus a shower from the top
  function confetti(mode) {
    if (reducedMotion()) return;
    let c = $('#confetti');
    if (!c) { c = el('canvas', { id: 'confetti' }); document.body.append(c); }
    const W = c.width = innerWidth, H = c.height = innerHeight, g = c.getContext('2d');
    const cols = ['#e6317d', '#6b3fe0', '#ffd54a', '#2ecc71', '#29b6f6', '#ff7043', '#ffffff'];
    const small = mode === 'small', ps = [], mk = (x, y, ang, sp) => ({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, s: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .35, c: cols[Math.floor(Math.random() * cols.length)], shape: Math.floor(Math.random() * 3), ph: Math.random() * 6, life: 0 });
    const cannon = Math.round((small ? 28 : 80)), shower = small ? 0 : 70;
    for (let k = 0; k < cannon; k++) { ps.push(mk(W * .04, H + 6, -Math.PI / 2 + .55 + (Math.random() - .5) * .45, (H / 45) * (.6 + Math.random() * .7))); ps.push(mk(W * .96, H + 6, -Math.PI / 2 - .55 + (Math.random() - .5) * .45, (H / 45) * (.6 + Math.random() * .7))); }
    for (let k = 0; k < shower; k++) { const q = mk(Math.random() * W, -20 - Math.random() * H * .6, Math.PI / 2, 1.5 + Math.random() * 2.5); q.vx = (Math.random() - .5) * 2; ps.push(q); }
    const MAXL = small ? 130 : 230; let alive = true;
    (function tick() {
      g.clearRect(0, 0, W, H); let n = 0;
      ps.forEach(p => {
        if (p.life > MAXL || p.y > H + 40) return; n++; p.life++;
        p.vy += .22; p.vx *= .992; p.vy *= .992; p.x += p.vx + Math.sin(p.life * .1 + p.ph) * .6; p.y += p.vy; p.r += p.vr;
        g.save(); g.globalAlpha = Math.min(1, (MAXL - p.life) / 30); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
        if (p.shape === 0) g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); else if (p.shape === 1) { g.beginPath(); g.arc(0, 0, p.s / 2.4, 0, 6.3); g.fill(); } else g.fillRect(-p.s / 6, -p.s, p.s / 3, p.s * 2);
        g.restore();
      });
      if (n && alive) requestAnimationFrame(tick); else c.remove();
    })();
  }
  let lastCel = 0;
  // kind: 'win' (big), 'best' (new personal best), 'small'
  function celebrate(kind) {
    const now = Date.now(); if (now - lastCel < 1500) return; lastCel = now;
    playSound(kind === 'best' ? 'best' : 'win');
    const old = $('#celebrate'); if (old) old.remove();
    const b = el('div', { id: 'celebrate', 'aria-hidden': 'true' }, el('span', { class: 'cel-ring' }), el('span', { class: 'cel-emoji', text: kind === 'best' ? '🏅' : '🏆' }));
    document.body.append(b); setTimeout(() => b.remove(), 1900);
    const game = $('#game'); if (game && motionOn()) { game.classList.remove('won'); void game.offsetWidth; game.classList.add('won'); setTimeout(() => game.classList.remove('won'), 1500); }
    confetti(kind === 'win' ? 'full' : 'small');
  }
  function sadShake() {
    playSound('lose'); const game = $('#game'); if (!game || !motionOn()) return;
    game.classList.remove('shake'); void game.offsetWidth; game.classList.add('shake'); setTimeout(() => game.classList.remove('shake'), 600);
  }
  // pop-in for board cells / stones / tiles that changed since the last render (works with games that rebuild their DOM)
  function initMotion(root) {
    if (!window.MutationObserver) return;
    const sigs = new Map();
    const sigOf = n => n.nodeName + '|' + String(n.getAttribute('class') || '') + '|' + (n.textContent || '').slice(0, 14) + '|' + String(n.getAttribute('style') || '').slice(0, 80);
    const pathOf = n => { const a = []; while (n && n !== root) { const q = n.parentElement; if (!q) return null; a.push(Array.prototype.indexOf.call(q.children, n)); n = q; } return a.reverse().join('/'); };
    const okEl = k => { if (!(k instanceof Element) || k.closest('svg,canvas,.cardtable,[data-nopop],#confetti')) return false; const r = k.getBoundingClientRect(); if (r.width > 170 || r.height > 170 || !r.width) return false; const cs = getComputedStyle(k); return cs.position !== 'absolute' && cs.position !== 'fixed'; };
    const pop = k => k.animate([{ transform: 'scale(.55)', opacity: .25 }, { transform: 'scale(1.14)', opacity: 1, offset: .55 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'ease-out', composite: 'add' });
    new MutationObserver(muts => {
      if (!motionOn()) return;
      const targets = new Set(); muts.forEach(m => { if (m.target.nodeType === 1 && (m.addedNodes.length || m.removedNodes.length)) targets.add(m.target); else if (m.target.nodeType === 3 && m.target.parentElement) targets.add(m.target.parentElement); });
      const hit = [];
      targets.forEach(P => {
        if (P !== root && !root.contains(P)) return; const key = P === root ? '' : pathOf(P); if (key == null) return;
        const kids = Array.from(P.children), now = kids.map(sigOf), prev = sigs.get(key); sigs.set(key, now);
        if (!kids.length) { const ls = 'L' + key, v = P.nodeName + '|' + (P.textContent || ''); const pv = sigs.get(ls); sigs.set(ls, v); if (pv !== undefined && pv !== v && P !== root && okEl(P)) hit.push(P); return; }
        if (!prev) return;
        const ch = []; kids.forEach((k, ix) => { if (prev[ix] !== now[ix]) ch.push(k); });
        if (ch.length && ch.length <= 6 && ch.length <= Math.max(3, kids.length * .4)) ch.forEach(k => { if (okEl(k)) hit.push(k); });
      });
      hit.slice(0, 12).forEach(pop);
    }).observe(root, { childList: true, subtree: true });
  }
  // slide animation for games with keyed tiles: elements carry data-k; rebuild() re-creates them
  function flipRender(container, rebuild) {
    const first = new Map(); if (motionOn()) container.querySelectorAll('[data-k]').forEach(e => first.set(e.dataset.k, e.getBoundingClientRect()));
    rebuild(); if (!first.size) return;
    container.querySelectorAll('[data-k]').forEach(e => {
      const f = first.get(e.dataset.k); if (!f) return; const l = e.getBoundingClientRect(), dx = f.left - l.left, dy = f.top - l.top;
      if (Math.abs(dx) + Math.abs(dy) > 2) e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }
  const SOUNDT = {
    en: 'Sound', fr: 'Son', de: 'Ton', ja: '音', ko: '소리', zh: '声音', es: 'Sonido', hi: 'ध्वनि', ar: 'الصوت',
  };
  Object.keys(SOUNDT).forEach(l => { (T[l] || (T[l] = {})).soundLbl = SOUNDT[l]; });
  // ---- strings added with Ably quick match, extra looks, trophy room, multi-daily ----
  const EXTRA2 = {
    en: { quickMatch: 'Quick match', openRooms: 'Open rooms', noOpenRooms: 'No open rooms right now', refresh: 'Refresh', skinArcade: 'Arcade', skinSakura: 'Sakura', skinCasino: 'Casino', todayDaily: 'Today’s challenges', dailyAllDone: 'All of today’s challenges done — well played!', trophyRoom: 'Trophy room', navTrophy: '🏆 Trophies', tPlayed: 'Games played', tWon: 'Games won', tStreak: 'Day streak', tBest: 'Best streak', tCal: 'Last 5 weeks — days you played a daily challenge', tMedals: 'Medals', tEarned: 'Earned', tLocked: 'Locked', tFavs: 'Most played', tNone: 'Nothing yet — go and play a game!', newMedal: 'New medal', tNoteLocal: 'Saved only in this browser.',
      m_first: 'First win', m_firstD: 'Win any game.', m_wins25: 'Winner', m_wins25D: 'Win 25 games.', m_explorer: 'Explorer', m_explorerD: 'Play 10 different games.', m_streak3: 'Three in a row', m_streak3D: 'Play the daily challenge 3 days in a row.', m_streak7: 'Week warrior', m_streak7D: 'Play the daily challenge 7 days in a row.', m_triple: 'Hat trick', m_tripleD: 'Finish 3 daily challenges in one day.' },
    fr: { quickMatch: 'Partie rapide', openRooms: 'Salles ouvertes', noOpenRooms: 'Aucune salle ouverte pour le moment', refresh: 'Actualiser', skinArcade: 'Arcade', skinSakura: 'Sakura', skinCasino: 'Casino', todayDaily: 'Défis du jour', dailyAllDone: 'Tous les défis du jour sont faits — bravo !', trophyRoom: 'Salle des trophées', navTrophy: '🏆 Trophées', tPlayed: 'Parties jouées', tWon: 'Parties gagnées', tStreak: 'Jours d’affilée', tBest: 'Meilleure série', tCal: '5 dernières semaines — jours où vous avez joué un défi', tMedals: 'Médailles', tEarned: 'Obtenue', tLocked: 'À gagner', tFavs: 'Les plus joués', tNone: 'Rien pour l’instant — lancez une partie !', newMedal: 'Nouvelle médaille', tNoteLocal: 'Enregistré uniquement dans ce navigateur.',
      m_first: 'Première victoire', m_firstD: 'Gagnez une partie.', m_wins25: 'Gagnant', m_wins25D: 'Gagnez 25 parties.', m_explorer: 'Explorateur', m_explorerD: 'Jouez à 10 jeux différents.', m_streak3: 'Trois d’affilée', m_streak3D: 'Jouez le défi du jour 3 jours de suite.', m_streak7: 'Semaine parfaite', m_streak7D: 'Jouez le défi du jour 7 jours de suite.', m_triple: 'Triplé', m_tripleD: 'Terminez 3 défis du jour en une journée.' },
    de: { quickMatch: 'Schnellspiel', openRooms: 'Offene Räume', noOpenRooms: 'Gerade keine offenen Räume', refresh: 'Aktualisieren', skinArcade: 'Spielhalle', skinSakura: 'Sakura', skinCasino: 'Casino', todayDaily: 'Heutige Herausforderungen', dailyAllDone: 'Alle heutigen Herausforderungen geschafft — gut gespielt!', trophyRoom: 'Trophäenraum', navTrophy: '🏆 Trophäen', tPlayed: 'Gespielte Spiele', tWon: 'Gewonnene Spiele', tStreak: 'Tage in Folge', tBest: 'Beste Serie', tCal: 'Letzte 5 Wochen — Tage mit Tagesaufgabe', tMedals: 'Medaillen', tEarned: 'Erhalten', tLocked: 'Gesperrt', tFavs: 'Am meisten gespielt', tNone: 'Noch nichts — spielen Sie ein Spiel!', newMedal: 'Neue Medaille', tNoteLocal: 'Nur in diesem Browser gespeichert.',
      m_first: 'Erster Sieg', m_firstD: 'Gewinnen Sie ein Spiel.', m_wins25: 'Gewinner', m_wins25D: 'Gewinnen Sie 25 Spiele.', m_explorer: 'Entdecker', m_explorerD: 'Spielen Sie 10 verschiedene Spiele.', m_streak3: 'Drei in Folge', m_streak3D: 'Spielen Sie die Tagesaufgabe 3 Tage hintereinander.', m_streak7: 'Wochenheld', m_streak7D: 'Spielen Sie die Tagesaufgabe 7 Tage hintereinander.', m_triple: 'Hattrick', m_tripleD: 'Schließen Sie 3 Tagesaufgaben an einem Tag ab.' },
    ja: { quickMatch: 'クイックマッチ', openRooms: '参加できる部屋', noOpenRooms: '今は参加できる部屋がありません', refresh: '更新', skinArcade: 'アーケード', skinSakura: 'さくら', skinCasino: 'カジノ', todayDaily: '今日のチャレンジ', dailyAllDone: '今日のチャレンジをすべてクリアしました。お見事!', trophyRoom: 'トロフィールーム', navTrophy: '🏆 トロフィー', tPlayed: '遊んだ回数', tWon: '勝った回数', tStreak: '連続日数', tBest: '最長連続', tCal: '直近5週間 — デイリーに挑戦した日', tMedals: 'メダル', tEarned: '獲得', tLocked: '未獲得', tFavs: 'よく遊ぶゲーム', tNone: 'まだ記録がありません。ゲームを遊んでみましょう!', newMedal: '新しいメダル', tNoteLocal: 'このブラウザにのみ保存されます。',
      m_first: '初勝利', m_firstD: 'どれかのゲームで勝つ。', m_wins25: '勝利の達人', m_wins25D: '25回勝つ。', m_explorer: '探検家', m_explorerD: '10種類のゲームを遊ぶ。', m_streak3: '3日連続', m_streak3D: 'デイリーチャレンジを3日連続で遊ぶ。', m_streak7: '1週間皆勤', m_streak7D: 'デイリーチャレンジを7日連続で遊ぶ。', m_triple: 'ハットトリック', m_tripleD: '1日で3つのデイリーチャレンジをクリアする。' },
    ko: { quickMatch: '빠른 대전', openRooms: '참가 가능한 방', noOpenRooms: '지금은 열린 방이 없습니다', refresh: '새로고침', skinArcade: '아케이드', skinSakura: '벚꽃', skinCasino: '카지노', todayDaily: '오늘의 도전', dailyAllDone: '오늘의 도전을 모두 완료했습니다. 잘하셨어요!', trophyRoom: '트로피 방', navTrophy: '🏆 트로피', tPlayed: '플레이한 게임', tWon: '이긴 게임', tStreak: '연속 일수', tBest: '최고 연속', tCal: '최근 5주 — 일일 도전을 한 날', tMedals: '메달', tEarned: '획득', tLocked: '미획득', tFavs: '가장 많이 한 게임', tNone: '아직 기록이 없습니다. 게임을 해 보세요!', newMedal: '새 메달', tNoteLocal: '이 브라우저에만 저장됩니다.',
      m_first: '첫 승리', m_firstD: '아무 게임이나 이기기.', m_wins25: '승리의 달인', m_wins25D: '25번 이기기.', m_explorer: '탐험가', m_explorerD: '서로 다른 게임 10개 하기.', m_streak3: '3일 연속', m_streak3D: '일일 도전을 3일 연속 하기.', m_streak7: '일주일 개근', m_streak7D: '일일 도전을 7일 연속 하기.', m_triple: '해트트릭', m_tripleD: '하루에 일일 도전 3개 완료하기.' },
    zh: { quickMatch: '快速匹配', openRooms: '可加入的房间', noOpenRooms: '目前没有开放的房间', refresh: '刷新', skinArcade: '街机', skinSakura: '樱花', skinCasino: '赌场', todayDaily: '今日挑战', dailyAllDone: '今天的挑战全部完成——干得漂亮!', trophyRoom: '奖杯室', navTrophy: '🏆 奖杯', tPlayed: '已玩局数', tWon: '获胜局数', tStreak: '连续天数', tBest: '最长连续', tCal: '最近5周——完成每日挑战的日子', tMedals: '奖章', tEarned: '已获得', tLocked: '未解锁', tFavs: '玩得最多', tNone: '还没有记录——去玩一局吧!', newMedal: '新奖章', tNoteLocal: '仅保存在此浏览器中。',
      m_first: '首次获胜', m_firstD: '赢得任意一局游戏。', m_wins25: '常胜将军', m_wins25D: '赢得25局。', m_explorer: '探索者', m_explorerD: '玩10种不同的游戏。', m_streak3: '连续三天', m_streak3D: '连续3天参加每日挑战。', m_streak7: '一周全勤', m_streak7D: '连续7天参加每日挑战。', m_triple: '帽子戏法', m_tripleD: '一天内完成3个每日挑战。' },
    es: { quickMatch: 'Partida rápida', openRooms: 'Salas abiertas', noOpenRooms: 'Ahora no hay salas abiertas', refresh: 'Actualizar', skinArcade: 'Arcade', skinSakura: 'Sakura', skinCasino: 'Casino', todayDaily: 'Retos de hoy', dailyAllDone: '¡Todos los retos de hoy completados! Bien jugado.', trophyRoom: 'Sala de trofeos', navTrophy: '🏆 Trofeos', tPlayed: 'Partidas jugadas', tWon: 'Partidas ganadas', tStreak: 'Días seguidos', tBest: 'Mejor racha', tCal: 'Últimas 5 semanas: días con reto diario', tMedals: 'Medallas', tEarned: 'Conseguida', tLocked: 'Bloqueada', tFavs: 'Más jugados', tNone: 'Todavía nada: ¡juega una partida!', newMedal: 'Nueva medalla', tNoteLocal: 'Se guarda solo en este navegador.',
      m_first: 'Primera victoria', m_firstD: 'Gana cualquier juego.', m_wins25: 'Ganador', m_wins25D: 'Gana 25 partidas.', m_explorer: 'Explorador', m_explorerD: 'Juega a 10 juegos distintos.', m_streak3: 'Tres seguidos', m_streak3D: 'Juega el reto diario 3 días seguidos.', m_streak7: 'Semana perfecta', m_streak7D: 'Juega el reto diario 7 días seguidos.', m_triple: 'Triplete', m_tripleD: 'Completa 3 retos diarios en un día.' },
    hi: { quickMatch: 'त्वरित मैच', openRooms: 'खुले कमरे', noOpenRooms: 'अभी कोई खुला कमरा नहीं है', refresh: 'ताज़ा करें', skinArcade: 'आर्केड', skinSakura: 'साकुरा', skinCasino: 'कैसीनो', todayDaily: 'आज की चुनौतियाँ', dailyAllDone: 'आज की सभी चुनौतियाँ पूरी — बहुत बढ़िया!', trophyRoom: 'ट्रॉफी कक्ष', navTrophy: '🏆 ट्रॉफ़ियाँ', tPlayed: 'खेले गए खेल', tWon: 'जीते गए खेल', tStreak: 'लगातार दिन', tBest: 'सबसे लंबी लड़ी', tCal: 'पिछले 5 हफ़्ते — जिन दिनों दैनिक चुनौती खेली', tMedals: 'पदक', tEarned: 'मिला', tLocked: 'बंद', tFavs: 'सबसे ज़्यादा खेले', tNone: 'अभी कुछ नहीं — कोई खेल खेलें!', newMedal: 'नया पदक', tNoteLocal: 'केवल इसी ब्राउज़र में सहेजा जाता है।',
      m_first: 'पहली जीत', m_firstD: 'कोई भी खेल जीतें।', m_wins25: 'विजेता', m_wins25D: '25 खेल जीतें।', m_explorer: 'खोजी', m_explorerD: '10 अलग-अलग खेल खेलें।', m_streak3: 'लगातार तीन', m_streak3D: 'दैनिक चुनौती लगातार 3 दिन खेलें।', m_streak7: 'पूरा सप्ताह', m_streak7D: 'दैनिक चुनौती लगातार 7 दिन खेलें।', m_triple: 'हैट-ट्रिक', m_tripleD: 'एक ही दिन में 3 दैनिक चुनौतियाँ पूरी करें।' },
    ar: { quickMatch: 'مباراة سريعة', openRooms: 'الغرف المفتوحة', noOpenRooms: 'لا توجد غرف مفتوحة الآن', refresh: 'تحديث', skinArcade: 'أركيد', skinSakura: 'ساكورا', skinCasino: 'كازينو', todayDaily: 'تحديات اليوم', dailyAllDone: 'أنهيت كل تحديات اليوم — أحسنت!', trophyRoom: 'غرفة الكؤوس', navTrophy: '🏆 الكؤوس', tPlayed: 'الألعاب الملعوبة', tWon: 'الألعاب الفائزة', tStreak: 'أيام متتالية', tBest: 'أفضل سلسلة', tCal: 'آخر 5 أسابيع — أيام لعبت فيها التحدي اليومي', tMedals: 'الميداليات', tEarned: 'تم الحصول عليها', tLocked: 'مقفلة', tFavs: 'الأكثر لعبًا', tNone: 'لا شيء بعد — العب لعبة!', newMedal: 'ميدالية جديدة', tNoteLocal: 'تُحفظ في هذا المتصفح فقط.',
      m_first: 'أول فوز', m_firstD: 'اربح أي لعبة.', m_wins25: 'الفائز', m_wins25D: 'اربح 25 لعبة.', m_explorer: 'المستكشف', m_explorerD: 'العب 10 ألعاب مختلفة.', m_streak3: 'ثلاثة أيام متتالية', m_streak3D: 'العب التحدي اليومي 3 أيام متتالية.', m_streak7: 'أسبوع كامل', m_streak7D: 'العب التحدي اليومي 7 أيام متتالية.', m_triple: 'ثلاثية', m_tripleD: 'أنهِ 3 تحديات يومية في يوم واحد.' },
  };
  Object.keys(EXTRA2).forEach(l => Object.assign(T[l] || (T[l] = {}), EXTRA2[l]));
  // ---- easier categories (strategy / puzzle / arcade) ----
  const CATS = {"en": {"cards": "Card games", "cardsSub": "From solitaire classics to trick-takers and poker.", "strategy": "Strategy & board games", "strategySub": "Chess, Connect 4, Hex, Checkers and other games where you think ahead.", "puzzle": "Puzzles & brain games", "puzzleSub": "Sudoku, 2048, Match-3 and other calm games to think and relax.", "arcade": "Arcade & quick games", "arcadeSub": "Bubble shooter, Tetris, Snake and other games for a few quick minutes.", "navStrategy": "♟ Strategy", "navPuzzle": "🧩 Puzzles", "navArcade": "🕹 Arcade", "pillCards": "♠ Card games", "pillStrategy": "♟ Strategy games", "pillPuzzle": "🧩 Puzzle games", "pillArcade": "🕹 Arcade games", "words": "Word & dice games", "wordsSub": "Word Guess, Word Search, Word Scramble and Yacht Dice — gentle games for every day.", "navWords": "🔤 Words", "pillWords": "🔤 Word & dice games"}, "zh": {"cards": "纸牌游戏", "cardsSub": "从接龙到红心大战和扑克。", "strategy": "策略与棋类游戏", "strategySub": "国际象棋、四子棋、六贯棋、跳棋等需要动脑筋的游戏。", "puzzle": "益智解谜游戏", "puzzleSub": "数独、2048、三消等轻松动脑的游戏。", "arcade": "街机与休闲小游戏", "arcadeSub": "泡泡龙、俄罗斯方块、贪吃蛇等几分钟就能玩的游戏。", "navStrategy": "♟ 策略", "navPuzzle": "🧩 益智", "navArcade": "🕹 街机", "pillCards": "♠ 纸牌游戏", "pillStrategy": "♟ 策略棋类", "pillPuzzle": "🧩 益智游戏", "pillArcade": "🕹 街机游戏", "words": "文字与骰子游戏", "wordsSub": "猜成语、找词、成语重组和快艇骰子——每天都能玩的轻松游戏。", "navWords": "🔤 文字", "pillWords": "🔤 文字与骰子"}, "hi": {"cards": "ताश के खेल", "cardsSub": "क्लासिक सॉलिटेयर से लेकर ट्रिक-टेकिंग और पोकर तक।", "strategy": "रणनीति और बोर्ड गेम", "strategySub": "शतरंज, कनेक्ट 4, हेक्स, चेकर्स और आगे की सोचने वाले खेल।", "puzzle": "पहेलियाँ और दिमागी खेल", "puzzleSub": "सुडोकू, 2048, मैच-3 और आराम से सोचने वाले खेल।", "arcade": "आर्केड और झटपट खेल", "arcadeSub": "बबल शूटर, टेट्रिस, स्नेक और कुछ मिनट के खेल।", "navStrategy": "♟ रणनीति", "navPuzzle": "🧩 पहेली", "navArcade": "🕹 आर्केड", "pillCards": "♠ ताश के खेल", "pillStrategy": "♟ रणनीति खेल", "pillPuzzle": "🧩 पहेली खेल", "pillArcade": "🕹 आर्केड खेल", "words": "शब्द और पासे के खेल", "wordsSub": "शब्द पहचानो, शब्द खोज, उलझे अक्षर और याट डाइस — रोज़ खेलने के आसान खेल।", "navWords": "🔤 शब्द", "pillWords": "🔤 शब्द और पासे"}, "es": {"cards": "Juegos de cartas", "cardsSub": "Desde solitarios clásicos hasta juegos de bazas y póquer.", "strategy": "Estrategia y juegos de tablero", "strategySub": "Ajedrez, Cuatro en raya, Hex, Damas y otros juegos para pensar con antelación.", "puzzle": "Rompecabezas y juegos mentales", "puzzleSub": "Sudoku, 2048, Match-3 y otros juegos tranquilos para pensar y relajarse.", "arcade": "Arcade y juegos rápidos", "arcadeSub": "Bubble shooter, Tetris, Snake y otros para unos minutos.", "navStrategy": "♟ Estrategia", "navPuzzle": "🧩 Puzzles", "navArcade": "🕹 Arcade", "pillCards": "♠ Juegos de cartas", "pillStrategy": "♟ Juegos de estrategia", "pillPuzzle": "🧩 Rompecabezas", "pillArcade": "🕹 Juegos arcade", "words": "Juegos de palabras y dados", "wordsSub": "Adivina la palabra, sopa de letras, palabras revueltas y Generala: juegos tranquilos para cada día.", "navWords": "🔤 Palabras", "pillWords": "🔤 Palabras y dados"}, "ar": {"cards": "ألعاب الورق", "cardsSub": "من السوليتير الكلاسيكي إلى ألعاب الحيل والبوكر.", "strategy": "الاستراتيجية وألعاب الطاولة", "strategySub": "الشطرنج وأربعة في صف وهيكس والداما وألعاب أخرى تحتاج إلى التفكير المسبق.", "puzzle": "الألغاز وألعاب الذكاء", "puzzleSub": "سودوكو و2048 وماتش-3 وألعاب هادئة أخرى للتفكير والاسترخاء.", "arcade": "ألعاب الأركيد والألعاب السريعة", "arcadeSub": "قاذف الفقاعات وتتريس والثعبان وألعاب لبضع دقائق.", "navStrategy": "♟ استراتيجية", "navPuzzle": "🧩 ألغاز", "navArcade": "🕹 أركيد", "pillCards": "♠ ألعاب الورق", "pillStrategy": "♟ ألعاب الاستراتيجية", "pillPuzzle": "🧩 ألعاب الألغاز", "pillArcade": "🕹 ألعاب الأركيد", "words": "ألعاب الكلمات والنرد", "wordsSub": "خمّن الكلمة والبحث عن الكلمات وترتيب الحروف ونرد اليخت — ألعاب هادئة لكل يوم.", "navWords": "🔤 كلمات", "pillWords": "🔤 الكلمات والنرد"}, "fr": {"cards": "Jeux de cartes", "cardsSub": "Des solitaires classiques aux jeux de levées et au poker.", "strategy": "Stratégie et jeux de plateau", "strategySub": "Échecs, Puissance 4, Hex, Dames et autres jeux où l’on réfléchit à l’avance.", "puzzle": "Casse-tête et jeux de réflexion", "puzzleSub": "Sudoku, 2048, Match-3 et autres jeux calmes pour réfléchir et se détendre.", "arcade": "Arcade et jeux rapides", "arcadeSub": "Bubble shooter, Tetris, Snake et autres jeux pour quelques minutes.", "navStrategy": "♟ Stratégie", "navPuzzle": "🧩 Casse-tête", "navArcade": "🕹 Arcade", "pillCards": "♠ Jeux de cartes", "pillStrategy": "♟ Jeux de stratégie", "pillPuzzle": "🧩 Casse-tête", "pillArcade": "🕹 Jeux d’arcade", "words": "Jeux de mots et de dés", "wordsSub": "Mot mystère, mots mêlés, mots mélangés et Yams — des jeux tranquilles pour chaque jour.", "navWords": "🔤 Mots", "pillWords": "🔤 Mots et dés"}, "de": {"cards": "Kartenspiele", "cardsSub": "Von Solitär-Klassikern bis zu Stichspielen und Poker.", "strategy": "Strategie & Brettspiele", "strategySub": "Schach, Vier gewinnt, Hex, Dame und andere Spiele zum Vorausdenken.", "puzzle": "Rätsel & Denkspiele", "puzzleSub": "Sudoku, 2048, Match-3 und andere ruhige Spiele zum Nachdenken und Entspannen.", "arcade": "Arcade & Spiele für zwischendurch", "arcadeSub": "Bubble Shooter, Tetris, Snake und andere Spiele für ein paar Minuten.", "navStrategy": "♟ Strategie", "navPuzzle": "🧩 Rätsel", "navArcade": "🕹 Arcade", "pillCards": "♠ Kartenspiele", "pillStrategy": "♟ Strategiespiele", "pillPuzzle": "🧩 Rätselspiele", "pillArcade": "🕹 Arcade-Spiele", "words": "Wort- & Würfelspiele", "wordsSub": "Wörter raten, Wortsuche, Buchstabensalat und Yacht-Würfel – entspannte Spiele für jeden Tag.", "navWords": "🔤 Wörter", "pillWords": "🔤 Wort- & Würfelspiele"}, "ja": {"cards": "トランプゲーム", "cardsSub": "ソリティアからハートやポーカーまで。", "strategy": "ストラテジー・ボードゲーム", "strategySub": "チェス、四目並べ、ヘックス、チェッカーなど、先を読むゲーム。", "puzzle": "パズル・頭の体操", "puzzleSub": "数独、2048、マッチ3など、のんびり考えるゲーム。", "arcade": "アーケード・ミニゲーム", "arcadeSub": "バブルシューター、テトリス、スネークなど、数分で遊べるゲーム。", "navStrategy": "♟ 戦略", "navPuzzle": "🧩 パズル", "navArcade": "🕹 アーケード", "pillCards": "♠ トランプゲーム", "pillStrategy": "♟ 戦略ゲーム", "pillPuzzle": "🧩 パズルゲーム", "pillArcade": "🕹 アーケードゲーム", "words": "ことば・サイコロゲーム", "wordsSub": "四字熟語当て、ことば探し、熟語ならべかえ、ヨットダイス — 毎日気軽に遊べるゲーム。", "navWords": "🔤 ことば", "pillWords": "🔤 ことば・サイコロ"}, "ko": {"cards": "카드 게임", "cardsSub": "솔리테어부터 하트, 포커까지.", "strategy": "전략·보드게임", "strategySub": "체스, 사목, 헥스, 체커 등 앞을 내다보는 게임.", "puzzle": "퍼즐·두뇌 게임", "puzzleSub": "스도쿠, 2048, 매치3 등 느긋하게 생각하는 게임.", "arcade": "아케이드·간단 게임", "arcadeSub": "버블 슈터, 테트리스, 스네이크 등 몇 분이면 즐기는 게임.", "navStrategy": "♟ 전략", "navPuzzle": "🧩 퍼즐", "navArcade": "🕹 아케이드", "pillCards": "♠ 카드 게임", "pillStrategy": "♟ 전략 게임", "pillPuzzle": "🧩 퍼즐 게임", "pillArcade": "🕹 아케이드 게임", "words": "낱말·주사위 게임", "wordsSub": "사자성어 맞히기, 낱말 찾기, 순서 맞추기, 요트 다이스 — 매일 가볍게 즐기는 게임.", "navWords": "🔤 낱말", "pillWords": "🔤 낱말·주사위"}};
  Object.keys(CATS).forEach(l => Object.assign(T[l] || (T[l] = {}), CATS[l]));
  function initSound() {
    const big = $('#bigBtn'); if (!big || $('#soundBtn')) return;
    const b = el('button', { class: 'icon-btn', id: 'soundBtn', type: 'button' }); const paint = () => { b.textContent = soundOn() ? '🔊' : '🔇'; b.title = b.ariaLabel = tr('soundLbl'); b.setAttribute('aria-pressed', String(soundOn())); };
    b.addEventListener('click', () => { store.set('sound', !soundOn()); paint(); if (soundOn()) playSound('best'); }); paint(); big.before(b);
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
    track('play', { game: id });
    // search engines should index the static game page, not the app shell
    { const c = document.createElement('link'); c.rel = 'canonical'; c.href = new URL('g/' + getLang() + '/' + id + '.html', location.href).href; document.head.append(c); }
    $('#newBtn').textContent = tr('newGame'); $('#rulesBtn').textContent = tr('rules'); $('#statsBtn').textContent = tr('stats'); $('#undoBtn').textContent = tr('undo'); $('.logo span:last-child').textContent = tr('back');

    let newFn = null, undoFn = null, rulesHtml = '<p>No rules written yet.</p>';
    const st = $('#st'), rt = $('#rt'), undoBtn = $('#undoBtn');
    const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const clock = { t0: 0, acc: 0, running: false, iv: null, el: null };
    const optVals = store.get('opt.' + id, {});
    const defs = {}, isDaily = DAILY.includes(id) && new URLSearchParams(location.search).get('daily') === '1';
    const dailyDef = key => (DAILY_OPT[id] && DAILY_OPT[id][key] != null) ? DAILY_OPT[id][key] : defs[key];
    let lastRes = null, rng = null; const dailySeed = () => { rng = mulberry(hashStr(todayStr() + id)); };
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
      restart() { endTok++; newFn && newFn(); },
      setUndo(fn) { undoFn = fn; undoBtn.hidden = !fn; },
      undoEnabled(on) { undoBtn.disabled = !on; },
      status(html) { st.innerHTML = msgT(html); },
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
        o = o || {};
        if (o.metric != null && (won || !o.onlyWin)) lastRes = { metric: o.metric, label: o.label || 'Best', fmt: o.fmt || '' };
        if (isDaily) {
          o = Object.assign({}, o, { noAdapt: true });
          if (o.metric == null && won && ui.elapsed() > 0) Object.assign(o, { metric: Math.round(ui.elapsed()), lower: true, label: 'Best time', fmt: 'time' });
          if (won || (o.metric != null && SCORE_DAILY.includes(id))) markDaily(id);
        }
        const s = loadStats(id);
        s.played++; if (!(o && o.noAdapt)) adapt(won);
        if (won) { s.won++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); } else s.streak = 0;
        if (o.metric != null && (o.onlyWin ? won : true)) {
          const better = s.best == null || (o.lower ? o.metric < s.best : o.metric > s.best);
          if (better && s.best != null && BEST_CEL.includes(id) && o.metric > 0) setTimeout(() => celebrate('best'), 200);
          if (better) { s.best = o.metric; s.bestLabel = o.label || 'Best'; s.lower = !!o.lower; s.fmt = o.fmt || ''; }
        }
        store.set('stats.' + id, s);
        if (won) track('win', { game: id }); try { checkMedals(); } catch (e) { /* never block a result */ }
        ui.live = false;
        return s;
      },
      toast, modal, confetti: () => celebrate('win'),
      win(title, html, o) {
        ui.stopClock && ui.stopClock();
        const my = ++endTok; if (!(o && o.quiet)) celebrate('win');
        later(my, () => endModal(title || 'You win! 🎉', html, true), 950);
      },
      lose(title, html) { const my = ++endTok; sadShake(); later(my, () => endModal(title || 'Game over', html, false), 450); },
    };
    let endTok = 0;
    const later = (my, fn, ms) => { if (window.__fast || !motionOn()) { fn(); return; } setTimeout(() => { if (my === endTok) fn(); }, ms); };

    const fmtRes = r => r.fmt === 'time' ? fmtTime(r.metric) : r.metric;
    function shareData() {
      let t = '🍭 ' + gname(game) + (isDaily ? ' · 📅 ' + todayStr() : '');
      if (lastRes) t += '\n' + lab(lastRes.label) + ': ' + fmtRes(lastRes);
      if (isDaily) t += '\n🔥 ' + dailyStreak() + ' ' + tr('streakLbl');
      return { text: t, url: location.origin + location.pathname.replace(/[^/]*$/, '') + 'play.html?g=' + id + (isDaily ? '&daily=1' : '') + '&lang=' + getLang() };
    }
    async function doShare() {
      const d = shareData();
      try { if (navigator.share) { await navigator.share(d); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(d.text + '\n' + d.url); toast(tr('copied')); } catch (e) { toast(d.url, 6000); }
    }
    async function showBoard() {
      let body;
      try {
        const r = await fetch(lbCfg().url + '?game=' + encodeURIComponent(id) + '&day=' + todayStr() + '&dir=' + (LB_LOWER.includes(id) ? 'asc' : 'desc'));
        if (!r.ok) throw new Error('http ' + r.status);
        const rows = await r.json(), fmt = v => LB_TIME.includes(id) ? fmtTime(v) : v;
        body = rows.length ? el('ol', { class: 'lb-list' }, ...rows.map(x => el('li', null, el('b', { text: x.nick }), ' ', el('span', { text: String(fmt(x.score)) })))) : el('p', { text: tr('lbEmpty') });
      } catch (e) { body = el('p', { text: tr('lbFail') }); }
      modal({ title: '🏆 ' + gname(game) + ' · ' + todayStr(), html: body });
    }
    async function submitScore(nick) {
      nick = String(nick || '').trim().slice(0, 16); if (!nick || !lastRes) return; store.set('nick', nick);
      try { const r = await fetch(lbCfg().url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day: todayStr(), game: id, nick, score: lastRes.metric, lower: LB_LOWER.includes(id) }) }); if (!r.ok) throw new Error('http ' + r.status); toast(tr('lbSent')); showBoard(); } catch (e) { toast(tr('lbFail')); }
    }
    function endModal(title, html, isWin) {
      title = msgT(title); const wrap = el('div'); wrap.innerHTML = msgT(html || '');
      const done = isDaily && dailyDone(id), buttons = [{ text: tr('close') }];
      if (done) wrap.append(el('p', { class: 'daily-won', text: '📅 ' + tr('dailyDone') + ' 🔥 ' + dailyStreak() + ' ' + tr('streakLbl') }));
      if (isWin || done) buttons.push({ text: '📤 ' + tr('share'), onClick: doShare });
      if (done && lastRes && lbCfg()) { const inp = el('input', { class: 'lb-nick', maxlength: '16', value: store.get('nick', ''), 'aria-label': tr('lbNick') }); wrap.append(el('label', { class: 'lb-row' }, tr('lbNick') + ' ', inp)); buttons.push({ text: tr('lbSubmit'), onClick: () => submitScore(inp.value) }); }
      buttons.push({ text: tr('again'), primary: true, onClick: () => ui.restart() });
      modal({ title, html: wrap, buttons });
    }

    $('#newBtn').addEventListener('click', () => { endTok++; if (ui.live) ui.record(false); newFn && newFn(); });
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
        if (isDaily) { if (!window.SEL_NET) await load('js/net-config.js').catch(() => {}); if (lbCfg()) $('#dailyBtn').after(el('button', { class: 'btn', id: 'lbBtn', text: tr('lbBtn'), onclick: showBoard })); }
        await load('js/games/' + id + '.js');
        if (window.__fast) window.__ui = ui; // test hook
        initMotion(root);
        window.Game.start(ui);
      } catch (e) { console.error(e); root.innerHTML = '<p class="notice">Sorry — this game failed to load: ' + e.message + '</p>'; }
    })();
  }

  window.SEL = { msg: s => msgT(s), lab: s => lab(s), save: { export: saveExport, import: saveImport }, track, trophies: { data: trophyData, check: checkMedals }, applySkin, flipRender, celebrate, motionOn, daily: { list: DAILY, today: todayStr, pick: dailyPick, picks: dailyPicks, streak: dailyStreak, done: dailyDone }, GAMES, tr, getLang, gname, gblurb, gtag, $, $$, el, store, rand, pick, shuffle, sleep, fmtTime, clamp, toast, modal, confetti };
  document.addEventListener('DOMContentLoaded', () => {
    initTheme(); initBig(); initLang(); initSkin(); initSound(); initAnalytics(); initAds();
    if (document.body.dataset.page === 'play') bootPlay();
  });
})();
