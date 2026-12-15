/* Online rooms (v2): 2–4 players per room, quick match, invites (WhatsApp / LINE / share sheet / link), names + avatars,
 * quick chat that is translated on the receiving screen, reconnect (grace period + resend of missed moves, rejoin after a
 * reload), rematch with alternating first player, room score, and "your move" alerts when the tab is in the background.
 *
 * Games call SEL.online(ui, gameId, {optKey, sel, seats, onStart, onMsg, onNew, onGone, onBack}).
 *   seats:   room size (default 2). Rooms with more seats are started by the host; the computer plays empty seats.
 *   onStart(role, info)  a game begins.  role = 1 plays first in a 2-seat room (alternates every new game);
 *                        info = {seat, seats, n, roster, gn}  (seat 0 is the host; gn = game number in this room)
 *   onMsg(d, seat)       a message another player sent with api.send(d)
 *   onNew()              the other player started a new game (2-seat rooms)
 *   onGone(role, seat)   a player left for good (closed the page or gone for 90 s)
 * Transport: Ably when the site has a key (auto-detected through /api/ably-token?check=1), otherwise BroadcastChannel
 * (tabs on one device), which is also what the automated tests use. */
(function () {
  'use strict';
  const S = window.SEL, { el, tr, store } = S;
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
  const li = () => Math.max(0, LANGS.indexOf(S.getLang ? S.getLang() : 'en'));
  // [en, zh, hi, es, ar, fr, de, ja, ko]
  const NT = {
    invite: ['👥 Invite a friend', '👥 邀请朋友', '👥 दोस्त को बुलाएँ', '👥 Invitar a un amigo', '👥 ادعُ صديقًا', '👥 Inviter un ami', '👥 Freund einladen', '👥 友だちを招待', '👥 친구 초대'],
    quickSub: ['Play someone new, right now', '马上和新朋友对战', 'अभी किसी नए खिलाड़ी से खेलें', 'Juega ahora con alguien nuevo', 'العب الآن مع شخص جديد', 'Jouez tout de suite avec quelqu’un de nouveau', 'Jetzt gegen neue Mitspieler', '今すぐ誰かと対戦', '지금 새로운 상대와 대국'],
    haveCode: ['Have a code?', '有房间号？', 'कोड है?', '¿Tienes un código?', 'لديك رمز؟', 'Vous avez un code ?', 'Code erhalten?', 'コードをお持ちですか？', '코드가 있나요?'],
    yourName: ['Your name', '你的名字', 'आपका नाम', 'Tu nombre', 'اسمك', 'Votre nom', 'Ihr Name', 'あなたの名前', '이름'],
    namePh: ['Shown to other players', '其他玩家会看到', 'दूसरे खिलाड़ियों को दिखेगा', 'Lo verán los demás', 'يظهر للاعبين الآخرين', 'Visible par les autres joueurs', 'Für Mitspieler sichtbar', '相手に表示されます', '상대에게 보여요'],
    save: ['Save', '保存', 'सहेजें', 'Guardar', 'حفظ', 'Enregistrer', 'Speichern', '保存', '저장'],
    edit: ['Change', '修改', 'बदलें', 'Cambiar', 'تغيير', 'Modifier', 'Ändern', '変更', '변경'],
    nOnline: ['{} people online in this game now', '此游戏当前在线 {} 人', 'इस खेल में अभी {} लोग ऑनलाइन', '{} personas conectadas a este juego', '{} أشخاص متصلون بهذه اللعبة الآن', '{} personnes en ligne sur ce jeu', '{} Personen gerade in diesem Spiel online', 'このゲームにいま {} 人がオンライン', '이 게임에 지금 {}명 접속 중'],
    looking: ['Looking for a player…', '正在寻找对手…', 'खिलाड़ी ढूँढ रहे हैं…', 'Buscando jugador…', 'جارٍ البحث عن لاعب…', 'Recherche d’un joueur…', 'Suche Mitspieler…', '対戦相手を探しています…', '상대를 찾는 중…'],
    lookingSub: ['If nobody comes, play the computer and try again later.', '如果暂时没人，可以先和电脑下，稍后再试。', 'अगर कोई न आए, तो कंप्यूटर से खेलें और बाद में फिर कोशिश करें।', 'Si no llega nadie, juega contra el ordenador y prueba más tarde.', 'إن لم يحضر أحد، العب ضد الكمبيوتر وحاول لاحقًا.', 'Si personne ne vient, jouez contre l’ordinateur et réessayez plus tard.', 'Kommt niemand, spielen Sie gegen den Computer und versuchen es später.', '誰も来ないときは、コンピューターと遊んで後でまた試してください。', '아무도 오지 않으면 컴퓨터와 두고 나중에 다시 시도하세요.'],
    playBot: ['Play the computer instead', '改为和电脑下', 'इसके बजाय कंप्यूटर से खेलें', 'Jugar contra el ordenador', 'العب ضد الكمبيوتر بدلًا من ذلك', 'Jouer contre l’ordinateur', 'Lieber gegen den Computer', 'コンピューターと遊ぶ', '컴퓨터와 두기'],
    share: ['Share…', '分享…', 'शेयर करें…', 'Compartir…', 'مشاركة…', 'Partager…', 'Teilen…', '共有…', '공유…'],
    inPlayers: ['Players: {} of {}', '玩家：{}/{}', 'खिलाड़ी: {} / {}', 'Jugadores: {} de {}', 'اللاعبون: {} من {}', 'Joueurs : {} sur {}', 'Spieler: {} von {}', '参加者：{}/{}', '참가자: {}/{}'],
    startNow: ['▶ Start the game', '▶ 开始游戏', '▶ खेल शुरू करें', '▶ Empezar la partida', '▶ ابدأ اللعبة', '▶ Commencer la partie', '▶ Spiel starten', '▶ ゲーム開始', '▶ 게임 시작'],
    botsFill: ['The computer plays any empty seats.', '空位由电脑来玩。', 'खाली सीटों पर कंप्यूटर खेलेगा।', 'El ordenador ocupa los asientos libres.', 'يلعب الكمبيوتر في المقاعد الفارغة.', 'L’ordinateur occupe les places libres.', 'Freie Plätze übernimmt der Computer.', '空いた席はコンピューターが担当します。', '빈 자리는 컴퓨터가 맡아요.'],
    hostWait: ['Waiting for the host to start…', '等待房主开始…', 'होस्ट के शुरू करने का इंतज़ार…', 'Esperando a que el anfitrión empiece…', 'بانتظار أن يبدأ المضيف…', 'En attente du lancement par l’hôte…', 'Warten, bis der Gastgeber startet…', 'ホストの開始を待っています…', '방장이 시작하기를 기다리는 중…'],
    weak: ['{} has a weak connection — waiting…', '{} 网络不稳定，正在等待…', '{} का कनेक्शन कमज़ोर है — इंतज़ार…', '{} tiene mala conexión; esperando…', 'اتصال {} ضعيف — بانتظاره…', 'La connexion de {} est faible — on attend…', '{} hat eine schwache Verbindung – wir warten…', '{} さんの接続が不安定です。お待ちください…', '{} 님의 연결이 약해요. 기다리는 중…'],
    back: ['{} is back!', '{} 回来了！', '{} वापस आ गए!', '¡{} ha vuelto!', 'عاد {}!', '{} est de retour !', '{} ist wieder da!', '{} さんが戻りました！', '{} 님이 돌아왔어요!'],
    joined: ['{} joined!', '{} 加入了！', '{} शामिल हुए!', '¡{} se ha unido!', 'انضم {}!', '{} a rejoint la partie !', '{} ist beigetreten!', '{} さんが参加しました！', '{} 님이 들어왔어요!'],
    left: ['{} left the game.', '{} 离开了游戏。', '{} खेल छोड़कर चले गए।', '{} ha salido de la partida.', 'غادر {} اللعبة.', '{} a quitté la partie.', '{} hat das Spiel verlassen.', '{} さんが退出しました。', '{} 님이 나갔어요.'],
    leave: ['Leave', '离开', 'छोड़ें', 'Salir', 'مغادرة', 'Quitter', 'Verlassen', '退出', '나가기'],
    chat: ['💬 Say something', '💬 说点什么', '💬 कुछ कहें', '💬 Decir algo', '💬 قل شيئًا', '💬 Dire quelque chose', '💬 Etwas sagen', '💬 ひとこと', '💬 한마디'],
    you: ['You', '你', 'आप', 'Tú', 'أنت', 'Vous', 'Sie', 'あなた', '나'],
    yourMove: ['Your move!', '轮到你了！', 'आपकी बारी!', '¡Te toca!', 'دورك!', 'À vous !', 'Sie sind dran!', 'あなたの番です！', '당신 차례!'],
    firstNow: ['{} plays first this game.', '本局 {} 先走。', 'इस बार {} पहले खेलेंगे।', 'En esta partida empieza {}.', '{} يبدأ في هذه الجولة.', '{} commence cette partie.', '{} beginnt dieses Spiel.', 'この対局は {} が先手です。', '이번 판은 {} 선공이에요.'],
    computer: ['Computer', '电脑', 'कंप्यूटर', 'Ordenador', 'الكمبيوتر', 'Ordinateur', 'Computer', 'コンピューター', '컴퓨터'],
    inviteMsg: ['Play {} with me! Room code {}', '来和我玩{}吧！房间号 {}', 'मेरे साथ {} खेलें! रूम कोड {}', '¡Juega a {} conmigo! Código de sala {}', 'العب {} معي! رمز الغرفة {}', 'Viens jouer à {} avec moi ! Code {}', 'Spiel {} mit mir! Raumcode {}', '一緒に{}で遊ぼう！ルームコード {}', '같이 {} 해요! 방 코드 {}'],
    player: ['Player', '玩家', 'खिलाड़ी', 'Jugador', 'لاعب', 'Joueur', 'Spieler', 'プレイヤー', '플레이어'],
    hostLeft: ['The host closed the room.', '房主关闭了房间。', 'होस्ट ने कमरा बंद कर दिया।', 'El anfitrión cerró la sala.', 'أغلق المضيف الغرفة.', 'L’hôte a fermé la salle.', 'Der Gastgeber hat den Raum geschlossen.', 'ホストがルームを閉じました。', '방장이 방을 닫았어요.'],
  };
  const PHRASES = [
    ['Hello! 👋', '你好！👋', 'नमस्ते! 👋', '¡Hola! 👋', 'مرحبًا! 👋', 'Bonjour ! 👋', 'Hallo! 👋', 'こんにちは！👋', '안녕하세요! 👋'],
    ['Good luck!', '祝你好运！', 'शुभकामनाएँ!', '¡Buena suerte!', 'حظًا موفقًا!', 'Bonne chance !', 'Viel Glück!', 'よろしくお願いします！', '잘 부탁해요!'],
    ['Nice move!', '好棋！', 'बढ़िया चाल!', '¡Buena jugada!', 'حركة رائعة!', 'Joli coup !', 'Schöner Zug!', 'うまい！', '좋은 수네요!'],
    ['Let me think…', '让我想想…', 'ज़रा सोचने दीजिए…', 'Déjame pensar…', 'دعني أفكر…', 'Je réfléchis…', 'Moment, ich überlege…', 'ちょっと考えます…', '잠깐 생각할게요…'],
    ['Oops!', '哎呀！', 'उफ़!', '¡Uy!', 'عفوًا!', 'Oups !', 'Hoppla!', 'おっと！', '앗!'],
    ['Well played!', '打得好！', 'बहुत अच्छा खेले!', '¡Bien jugado!', 'لعب رائع!', 'Bien joué !', 'Gut gespielt!', 'お見事！', '잘 두셨어요!'],
    ['Thank you!', '谢谢！', 'धन्यवाद!', '¡Gracias!', 'شكرًا!', 'Merci !', 'Danke!', 'ありがとう！', '감사합니다!'],
    ['Good game!', '好局！', 'अच्छा खेल रहा!', '¡Buena partida!', 'مباراة جميلة!', 'Belle partie !', 'Schönes Spiel!', 'いい勝負でした！', '좋은 게임이었어요!'],
    ['One more game?', '再来一局？', 'एक और खेल?', '¿Otra partida?', 'جولة أخرى؟', 'On en refait une ?', 'Noch eine Runde?', 'もう一局どう？', '한 판 더 할까요?'],
    ['I have to go — bye!', '我得走了，再见！', 'मुझे जाना है — अलविदा!', 'Me tengo que ir, ¡adiós!', 'يجب أن أذهب — وداعًا!', 'Je dois y aller, au revoir !', 'Ich muss los — tschüss!', 'そろそろ失礼します、またね！', '이만 가볼게요, 안녕!'],
  ];
  const EMOJI = ['👍', '😄', '😮', '😅', '❤️', '🎉'];
  const AVATARS = ['🙂', '😎', '🐼', '🐯', '🦊', '🐸', '🐵', '🌸', '⭐', '🍀', '🦁', '🐧', '🐱', '🐶', '🌻', '🎩'];
  const t = (k, ...a) => { const r = NT[k]; let s = r ? (r[li()] || r[0]) : tr(k); for (const x of a) s = s.replace('{}', x); return s; };
  const phrase = i => PHRASES[i][li()] || PHRASES[i][0];

  const cfg = () => window.SEL_NET || {};
  const forceLocal = () => new URLSearchParams(location.search).get('net') === 'local';
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const makeCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  const ss = { get(k) { try { return JSON.parse(sessionStorage.getItem('sel.' + k)); } catch (e) { return null; } }, set(k, v) { try { if (v == null) sessionStorage.removeItem('sel.' + k); else sessionStorage.setItem('sel.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
  // one id per browser tab that survives a reload, so a player who reloads gets their seat back
  const pid = (() => { let p = ss.get('pid'); if (!/^[a-z0-9]{8}$/.test(p || '')) { p = Math.random().toString(36).slice(2, 10).padEnd(8, '0'); ss.set('pid', p); } return p; })();
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
  const profile = () => { const p = store.get('profile', null) || {}; return { n: clean(p.n, 16), a: AVATARS.includes(p.a) ? p.a : AVATARS[0] }; };
  const label = p => (p && (p.a || '🙂') + ' ' + (clean(p.n, 16) || t('player'))) || t('computer');

  // ---- is an internet relay available? explicit config, else ask the site's token function once per tab ----
  let RT = null;
  const useRealtime = () => !forceLocal() && (RT === true || !!cfg().key || !!cfg().authUrl);
  async function detect() {
    if (forceLocal()) return (RT = false);
    if (cfg().key || cfg().authUrl) return (RT = true);
    if (cfg().authUrl === false) return (RT = false);
    if (RT !== null) return RT;
    if (/^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.hostname) || location.protocol === 'file:') return (RT = false); // static dev server: no functions
    const c = ss.get('rt'); if (c === 0 || c === 1) return (RT = !!c);
    try { const r = await fetch('/api/ably-token?check=1', { cache: 'no-store' }); const j = r.ok ? await r.json() : {}; RT = !!j.ok; } catch (e) { RT = false; }
    ss.set('rt', RT ? 1 : 0); return RT;
  }
  const authUrl = () => cfg().authUrl || '/api/ably-token';

  // ---- transports: open(topic, onmsg) -> { send(obj), close(), ready: Promise } ----
  function localTransport(topic, onmsg) {
    const bc = new BroadcastChannel('sel:' + topic); bc.onmessage = e => onmsg(e.data);
    return { send: m => bc.postMessage(m), close: () => bc.close(), ready: Promise.resolve() };
  }
  // Ably (https://ably.com): the official SDK loads on demand; the browser gets a short-lived token from /api/ably-token,
  // so the secret key never reaches the page. Channels are named "sel-<game>-<code>" (the token only allows "sel-*").
  const ABLY_SDK = 'https://cdn.ably.com/lib/ably.min-2.js';
  let ablyP = null;
  function ablyClient() {
    if (ablyP) return ablyP; const c = cfg();
    ablyP = new Promise((res, rej) => {
      const go = () => { try { const opts = { clientId: pid, echoMessages: false }; if (c.key) opts.key = c.key; else { opts.authUrl = authUrl(); opts.authParams = { clientId: pid }; } res(new window.Ably.Realtime(opts)); } catch (e) { rej(e); } };
      if (window.Ably) return go(); const s = document.createElement('script'); s.src = c.sdk || ABLY_SDK; s.onload = go; s.onerror = () => rej(new Error('sdk')); document.head.append(s);
    });
    ablyP.catch(() => { ablyP = null; }); return ablyP;
  }
  function realtimeTransport(topic, onmsg) {
    let ch = null, dead = false;
    const ready = ablyClient().then(cl => { ch = cl.channels.get('sel-' + topic); return ch.subscribe('msg', m => onmsg(m.data)).then(() => ch.attach()); });
    return { send: obj => { if (ch && !dead) ch.publish('msg', obj).catch(() => {}); }, close: () => { dead = true; try { ch && ch.detach(); } catch (e) { /* ignore */ } }, ready };
  }
  // Per-game lobby (Ably presence): everyone on the online screen is counted; hosts of open rooms also list their code.
  function lobby(gid) {
    let ch = null, entered = false;
    const get = async () => { const cl = await ablyClient(); ch = ch || cl.channels.get('sel-lobby-' + gid); await ch.attach(); return ch; };
    const members = async () => { const c = await get(); return c.presence.get(); };
    return {
      async list() { const m = await members(); return m.filter(x => x.data && x.data.code && x.clientId !== pid && !(x.data.n >= x.data.max)).map(x => ({ code: x.data.code, at: x.data.at, n: x.data.n || 1, max: x.data.max || 2 })).sort((a, b) => a.at - b.at); },
      async count() { const m = await members(); return new Set(m.map(x => x.clientId).concat(entered ? [pid] : [])).size; },
      async enter(d) { const c = await get(); await c.presence.enter(Object.assign({ at: Date.now() }, d || {})); entered = true; },
      async leave() { if (!entered || !ch) return; entered = false; try { await ch.presence.leave(); } catch (e) { /* ignore */ } },
    };
  }
  const open = (topic, onmsg) => (useRealtime() ? realtimeTransport : localTransport)(topic, onmsg);

  // ---- room: seats, handshake, heartbeat, ordered delivery with resend ----
  function Room(gid, max) {
    let tp = null, code = null, host = false, closed = false, mySeat = -1, started = false, gn = 0;
    let seats = []; // [{pid, n, a, last, st: 'ok' | 'weak' | 'gone'}]
    let joinT = null, hbT = null, chkT = null, lastTick = Date.now(), seq = 0;
    const log = [], got = {}, buf = {}, asked = {};
    const HB = useRealtime() ? 5000 : 2000, WEAK = HB * 2.6, GONE = 90000;
    const cb = { roster() {}, connected() {}, start() {}, msg() {}, chat() {}, weak() {}, back() {}, gone() {}, error() {} };
    const post = o => { if (!tp || closed) return; if (o.k === 'g' && room._drop > 0) { room._drop--; return; } tp.send(Object.assign({ pid }, o)); }; // _drop: tests simulate a lost message
    const me = () => { const p = profile(); return { n: p.n, a: p.a }; };
    const roster = () => seats.map(s => s && { pid: s.pid, n: s.n, a: s.a, st: s.st });
    const seatOf = p => seats.findIndex(s => s && s.pid === p);
    function setRoster(r) { const old = seats; seats = (r || []).slice(0, max).map(s => s && { pid: String(s.pid), n: clean(s.n, 16), a: AVATARS.includes(s.a) ? s.a : '🙂', st: s.st || 'ok', last: (old.find(o => o && o.pid === s.pid) || {}).last || Date.now() }); mySeat = seatOf(pid); }
    function broadcastRoster() { post({ k: 'roster', r: roster(), started, gn }); cb.roster(); }
    function start(again) { if (!host) return; if (again) gn++; started = true; post({ k: 'start', r: roster(), gn }); cb.start(gn); }
    function seen(p) {
      const i = seatOf(p); if (i < 0) return; const s = seats[i]; s.last = Date.now();
      if (s.st !== 'ok') { const was = s.st; s.st = 'ok'; if (host) broadcastRoster(); cb.back(i, was); }
    }
    function deliver(p, m) {
      const g = got[p] || 0; if (m.s <= g) return;
      if (m.s > g + 1) { (buf[p] = buf[p] || {})[m.s] = m; askResend(p, g + 1); return; }
      got[p] = m.s; hand(p, m);
      const b = buf[p]; while (b && b[got[p] + 1] !== undefined) { const x = b[got[p] + 1]; delete b[got[p] + 1]; got[p]++; hand(p, x); }
    }
    // a new game ("_new") counts only if it is newer than ours; other moves only belong to the current game
    function hand(p, m) {
      const isNew = m.d && m.d.k === '_new';
      if (isNew ? !(m.gn > gn) : m.gn !== gn) return;
      if (isNew) gn = m.gn; cb.msg(m.d, seatOf(p));
    }
    function askResend(p, from) { const now = Date.now(); if (asked[p] && now - asked[p] < 1500) return; asked[p] = now; post({ k: 'rs', to: p, from }); }
    function onraw(m) {
      if (!m || closed || m.pid === pid || (m.to && m.to !== pid)) return;
      if (host) {
        if (m.k === 'join') {
          const i = seatOf(m.pid), prof = { n: clean(m.n, 16), a: AVATARS.includes(m.a) ? m.a : '🙂' };
          if (i >= 0 && m.fresh) { got[m.pid] = 0; buf[m.pid] = {}; }
          if (i >= 0) { Object.assign(seats[i], prof); seats[i].last = Date.now(); const was = seats[i].st; seats[i].st = 'ok'; post({ k: 'welcome', to: m.pid, seat: i, r: roster(), max, started, gn }); broadcastRoster(); if (was !== 'ok' || m.fresh) cb.back(i, m.fresh ? 'gone' : was); return; }
          // a seat whose player is gone for good can be taken by someone new (2-seat rooms); otherwise the room must have room
          const free = seats.findIndex((s, k) => k > 0 && s && s.st === 'gone');
          if (!started && seats.length < max) seats.push(Object.assign({ pid: m.pid, last: Date.now(), st: 'ok' }, prof));
          else if (max === 2 && free > 0) seats[free] = Object.assign({ pid: m.pid, last: Date.now(), st: 'ok' }, prof);
          else { post({ k: 'full', to: m.pid }); return; }
          const at = seatOf(m.pid); post({ k: 'welcome', to: m.pid, seat: at, r: roster(), max, started, gn }); broadcastRoster(); cb.connected(at);
          if (max === 2 || (!started && seats.length === max)) start(started); // start as soon as the room is full
          return;
        }
        if (seatOf(m.pid) < 0 && m.k !== 'bye') { post({ k: 'who', to: m.pid }); return; } // host reloaded and lost the roster
      } else {
        if (m.k === 'welcome') { const first = mySeat < 0; if (m.max) max = m.max; setRoster(m.r); mySeat = m.seat; started = !!m.started; gn = m.gn || 0; clearInterval(joinT); joinT = null; if (first) { startBeat(); cb.connected(mySeat); } cb.roster(); return; }
        if (m.k === 'full') { if (mySeat < 0) { clearInterval(joinT); cb.error('full'); } return; }
        if (m.k === 'who') { got[m.pid] = 0; buf[m.pid] = {}; post(Object.assign({ k: 'join', fresh: 0 }, me())); return; }
        if (m.k === 'roster') { if (mySeat < 0) return; setRoster(m.r); started = !!m.started; cb.roster(); if (mySeat < 0) { cb.error('full'); } return; }
        if (m.k === 'start') { if (mySeat < 0) return; setRoster(m.r); started = true; gn = m.gn || 0; cb.start(gn); return; }
      }
      if (seatOf(m.pid) < 0) return;
      seen(m.pid);
      if (m.k === 'hb') { if (m.n > (got[m.pid] || 0)) askResend(m.pid, (got[m.pid] || 0) + 1); return; }
      if (m.k === 'bye') { drop(seatOf(m.pid)); return; }
      if (m.k === 'g') { deliver(m.pid, m); return; }
      if (m.k === 'rs') { for (const e of log) if (e.s >= m.from) post({ k: 'g', s: e.s, d: e.d, gn: e.gn }); return; }
      if (m.k === 'chat') { const i = seatOf(m.pid); if (Number.isInteger(m.i) && m.i >= 0 && m.i < PHRASES.length) cb.chat(i, phrase(m.i)); else if (Number.isInteger(m.e) && m.e >= 0 && m.e < EMOJI.length) cb.chat(i, EMOJI[m.e]); }
    }
    function drop(i) { const s = seats[i]; if (!s || s.st === 'gone') return; s.st = 'gone'; if (host) broadcastRoster(); cb.gone(i); }
    function tick() {
      const now = Date.now(); if (now - lastTick > 10000) seats.forEach(s => { if (s) s.last = now; }); // this page was asleep: give everyone a fresh start
      lastTick = now;
      seats.forEach((s, i) => { if (!s || i === mySeat || s.st === 'gone') return; if (!host && i !== 0 && seats[0] && seats[0].st === 'gone') return; const quiet = now - s.last;
        if (quiet > GONE) drop(i); else if (quiet > WEAK && s.st === 'ok') { s.st = 'weak'; cb.weak(i); } });
    }
    function beat() { post({ k: 'hb', n: seq }); }
    function startBeat() { clearInterval(hbT); clearInterval(chkT); hbT = setInterval(beat, HB); chkT = setInterval(tick, 1000); beat(); }
    const onVis = () => { if (document.visibilityState === 'visible' && tp) { lastTick = Date.now(); seats.forEach(s => { if (s && s.st !== 'gone') s.last = Math.max(s.last, Date.now() - WEAK + 1500); }); beat(); } };
    document.addEventListener('visibilitychange', onVis);
    const room = {
      cb, get code() { return code; }, get host() { return host; }, get seat() { return mySeat; }, get seats() { return roster(); }, get max() { return max; }, get started() { return started; }, get gn() { return gn; },
      set gn(v) { gn = v; },
      get humans() { return seats.filter(s => s && s.st !== 'gone').length; },
      async hostRoom(c) {
        code = c || makeCode(); host = true; mySeat = 0; seats = [Object.assign({ pid, last: Date.now(), st: 'ok' }, me())];
        tp = open(gid + '-' + code, onraw); await tp.ready; startBeat(); return code;
      },
      async join(c, fresh) {
        code = String(c).trim().toUpperCase(); host = false; tp = open(gid + '-' + code, onraw); await tp.ready; const t0 = Date.now();
        const ask = () => post(Object.assign({ k: 'join', fresh: fresh ? 1 : 0 }, me()));
        joinT = setInterval(() => { if (closed || mySeat >= 0) { clearInterval(joinT); return; } if (Date.now() - t0 > 7000) { clearInterval(joinT); cb.error('noroom'); return; } ask(); }, 800); ask();
      },
      start() { start(started); },
      send(d) { seq++; log.push({ s: seq, d, gn }); post({ k: 'g', s: seq, d, gn }); },
      restart() { start(true); },
      chat(o) { post(Object.assign({ k: 'chat' }, o)); },
      rename() { const p = me(); if (mySeat >= 0 && seats[mySeat]) Object.assign(seats[mySeat], p); if (host) broadcastRoster(); else if (mySeat >= 0) post(Object.assign({ k: 'join', fresh: 0 }, p)); },
      close() { if (closed) return; try { post({ k: 'bye' }); } catch (e) { /* ignore */ } closed = true; clearInterval(hbT); clearInterval(chkT); clearInterval(joinT); document.removeEventListener('visibilitychange', onVis); setTimeout(() => tp && tp.close(), 60); },
    };
    return room;
  }

  // ---- small helpers for the panel ----
  let bubbleBox = null;
  function bubble(who, text) {
    if (!bubbleBox || !document.body.contains(bubbleBox)) { bubbleBox = el('div', { class: 'netbubs', 'aria-live': 'polite' }); document.body.append(bubbleBox); }
    const b = el('div', { class: 'netbub' }, el('b', { text: who + ': ' }), el('span', { text }));
    bubbleBox.append(b); while (bubbleBox.children.length > 3) bubbleBox.firstChild.remove();
    setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 400); }, 4200);
  }
  let actx = null; const unlockAudio = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* no audio */ } };
  function ding() { try { if (!actx || actx.state !== 'running') return; const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; o.type = 'sine'; g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.15, actx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.35); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.4); } catch (e) { /* ignore */ } }
  let flashT = null, baseTitle = null;
  function alertTurn() {
    try { navigator.vibrate && navigator.vibrate(150); } catch (e) { /* ignore */ }
    ding(); if (!document.hidden || flashT) return; baseTitle = document.title; let on = false;
    flashT = setInterval(() => { on = !on; document.title = on ? '● ' + t('yourMove') : baseTitle; }, 1000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && flashT) { clearInterval(flashT); flashT = null; document.title = baseTitle; } });

  // ---- lobby UI + glue for a game ----
  function online(ui, gid, h) {
    const seatsNow = () => Math.max(2, Math.min(4, +(typeof h.seats === 'function' ? h.seats() : h.seats) || 2));
    let max = seatsNow(); // a guest learns the room size from the host
    let room = null, panel = null, active = false, quick = false, lob = null, pollT = null, cntT = null, editing = false;
    const score = {}; let draws = 0;
    const optKey = h.optKey, isMode = () => ui.opt(optKey) === 'online';
    const gameName = () => { const g = (S.GAMES || []).find(x => x.id === gid); return g && S.gname ? S.gname(g) : gid; };
    const link = code => { const u = new URL(location.href); u.search = ''; u.searchParams.set('g', gid); u.searchParams.set('room', code); return u.toString(); };
    const mkPanel = () => { if (!panel) { panel = el('div', { class: 'netp' }); panel.addEventListener('pointerdown', unlockAudio); ui.root.prepend(panel); } return panel; };
    const setPanel = (...kids) => mkPanel().replaceChildren(...kids.flat().filter(Boolean));
    const hidePanel = () => { if (panel) { panel.remove(); panel = null; } };
    const nameOf = i => { if (!room) return ''; const s = room.seats[i]; return i === room.seat ? t('you') : label(s); };
    const role = () => { if (!room || room.seat < 0) return 0; return max === 2 ? ((room.seat + room.gn) % 2) + 1 : room.seat + 1; };
    const info = () => room && { seat: room.seat, seats: room.seats, n: room.seats.length, roster: room.seats.map(s => s && { n: clean(s.n, 16), a: s.a, gone: s.st === 'gone' }), gn: room.gn, host: room.host };
    function remember() { if (room && room.code) ss.set('room.' + gid, { code: room.code, host: room.host, at: Date.now() }); }
    function stopTimers() { clearInterval(pollT); clearInterval(cntT); pollT = cntT = null; }
    function teardown(keepPanel) { stopTimers(); if (room) { room.close(); room = null; } if (lob) lob.leave(); active = false; quick = false; ss.set('room.' + gid, null); for (const k in score) delete score[k]; draws = 0; if (!keepPanel) hidePanel(); }
    const err = k => { const msgs = { full: tr('roomFull'), noroom: tr('noRoom'), fail: tr('opponentLeft'), host: t('hostLeft') }; return el('div', { class: 'neterr', text: msgs[k] || k }); };
    const btn = (text, onclick, cls, extra) => el('button', Object.assign({ class: 'btn ' + (cls || ''), text, onclick }, extra || {}));

    function profileRow() {
      const p = profile();
      if (!editing) return el('div', { class: 'netrow netme' }, el('span', { class: 'netav', text: p.a }), el('b', { text: p.n || t('player') }), btn('✏️ ' + t('edit'), () => { editing = true; menu(); }, 'small', { id: 'netEdit' }));
      const inp = el('input', { class: 'netname', id: 'netName', maxlength: '16', value: p.n, placeholder: t('namePh'), 'aria-label': t('yourName') });
      let pick = p.a; const grid = el('div', { class: 'netavs' }, AVATARS.map(a => { const b = btn(a, () => { pick = a; grid.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }, 'netavb' + (a === pick ? ' on' : '')); return b; }));
      const save = () => { store.set('profile', { n: clean(inp.value, 16), a: pick }); editing = false; if (room) room.rename(); menu(); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
      return el('div', { class: 'netedit' }, el('label', { class: 'netrow' }, el('b', { text: t('yourName') + ' ' }), inp), grid, el('div', { class: 'netrow' }, btn(t('save'), save, 'primary', { id: 'netSave' })));
    }
    async function count() {
      const box = ui.root.querySelector('#netCount'); if (!box || !lob) return;
      try { const n = await lob.count(); if (ui.root.contains(box)) box.textContent = '🟢 ' + t('nOnline', Math.max(1, n)); } catch (e) { /* lobby down: codes still work */ }
    }
    function menu(initial, errKey) {
      if (room) teardown(true); stopTimers();
      const rt = useRealtime();
      const input = el('input', { class: 'netin', placeholder: tr('enterCode'), maxlength: '5', 'aria-label': tr('roomCode'), autocapitalize: 'characters', value: initial || '' });
      const go = () => { if (input.value.trim().length >= 4) doJoin(input.value); };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      setPanel(profileRow(),
        rt ? el('div', { class: 'netrow' }, el('button', { class: 'btn primary big', id: 'netQuick', onclick: doQuick }, el('span', { text: '⚡ ' + tr('quickMatch') }), el('small', { text: t('quickSub') }))) : null,
        el('div', { class: 'netrow' }, btn(t('invite'), () => doHost(), rt ? '' : 'primary', { id: 'netCreate' })),
        el('div', { class: 'netrow' }, el('span', { class: 'netor', text: t('haveCode') }), input, btn(tr('joinRoom'), go, '', { id: 'netJoin' })),
        rt ? el('div', { class: 'netrooms', id: 'netRooms' }) : null,
        rt ? el('div', { class: 'netnote', id: 'netCount' }) : null,
        errKey ? err(errKey) : null, rt ? null : el('div', { class: 'netnote', text: tr('localOnly') }));
      if (rt) { if (!lob) lob = lobby(gid); lob.enter({ code: null }).then(count).catch(() => {}); fillRooms(); cntT = setInterval(() => { count(); fillRooms(true); }, 8000); }
    }
    async function fillRooms(quiet) {
      const box = ui.root.querySelector('#netRooms'); if (!box || !lob) return;
      try { const rooms = await lob.list(); if (!ui.root.contains(box)) return;
        box.replaceChildren(el('b', { text: tr('openRooms') + ': ' }), ...(rooms.length ? rooms.slice(0, 6).map(r => el('button', { class: 'btn netroom', text: r.code + (r.max > 2 ? ' ' + r.n + '/' + r.max : ''), onclick: () => doJoin(r.code) })) : [el('span', { class: 'netnote', text: tr('noOpenRooms') })]), el('button', { class: 'btn', text: '↻', 'aria-label': tr('refresh'), onclick: () => fillRooms() }));
      } catch (e) { if (!quiet) box.replaceChildren(); }
    }
    async function doQuick() {
      unlockAudio(); teardown(true); quick = true; setPanel(el('div', { class: 'netrow' }, el('span', { class: 'netspin' }), tr('connecting')));
      if (!lob) lob = lobby(gid);
      let rooms = []; try { rooms = await lob.list(); } catch (e) { /* host instead */ }
      if (rooms.length) doJoin(rooms[0].code, true); else doHost(true);
    }
    function sharePanel(code) {
      const url = link(code), text = t('inviteMsg', gameName(), code);
      const copy = btn('📋 ' + tr('copy'), async () => { try { await navigator.clipboard.writeText(url); ui.toast(tr('copied'), 1500); } catch (e) { prompt(tr('shareLink'), url); } }, '', { id: 'netCopy' });
      const wa = el('a', { class: 'btn netwa', href: 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), target: '_blank', rel: 'noopener', text: 'WhatsApp' });
      const line = el('a', { class: 'btn netline', href: 'https://line.me/R/msg/text/?' + encodeURIComponent(text + '\n' + url), target: '_blank', rel: 'noopener', text: 'LINE' });
      const native = navigator.share ? btn('📤 ' + t('share'), () => navigator.share({ title: gameName(), text, url }).catch(() => {}), '', { id: 'netShare' }) : null;
      return [el('div', { class: 'netrow' }, el('span', { text: tr('roomCode') + ': ' }), el('code', { class: 'netcode', id: 'netCode', text: code })),
        el('div', { class: 'netrow' }, native, wa, line, copy), el('div', { class: 'netnote neturl', text: url })];
    }
    function waiting() {
      if (!room) return;
      const seats = room.seats, rt = useRealtime();
      const list = max > 2 ? el('div', { class: 'netseats' }, Array.from({ length: max }, (_, i) => el('span', { class: 'netseat' + (seats[i] ? '' : ' empty'), text: seats[i] ? (i === room.seat ? label(profile()) + ' (' + t('you') + ')' : label(seats[i])) : '🤖 ' + t('computer') }))) : null;
      if (quick && room.host) {
        setPanel(el('div', { class: 'netrow' }, el('span', { class: 'netspin' }), el('b', { text: t('looking') })), list,
          el('div', { class: 'netrow netsub' }, el('span', { text: tr('roomCode') + ': ' }), el('code', { class: 'netcode sm', id: 'netCode', text: room.code })), rt ? el('div', { class: 'netnote', id: 'netCount' }) : null,
          el('div', { class: 'netnote', text: t('lookingSub') }),
          el('div', { class: 'netrow' }, max > 2 && room.humans >= 2 ? btn(t('startNow'), () => room.start(), 'primary', { id: 'netStart' }) : null, btn(t('playBot'), playBot, '', { id: 'netBot' }), btn(tr('cancel'), () => { teardown(); menu(); })));
        count(); return;
      }
      if (room.host) {
        setPanel(...sharePanel(room.code), list, max > 2 ? el('div', { class: 'netnote', text: t('inPlayers', room.humans, max) + ' · ' + t('botsFill') }) : el('div', { class: 'netnote', text: tr('waitingFriend') }),
          el('div', { class: 'netrow' }, max > 2 ? btn(t('startNow'), () => room.start(), 'primary', { id: 'netStart', disabled: room.humans < 2 ? '' : null }) : null, btn(tr('cancel'), () => { teardown(); menu(); })),
          rt ? null : el('div', { class: 'netnote', text: tr('localOnly') }));
        const sb = ui.root.querySelector('#netStart'); if (sb) sb.disabled = room.humans < 2;
      } else {
        setPanel(el('div', { class: 'netrow ok' }, el('b', { text: tr('connected') }), el('code', { class: 'netcode', text: room.code })), list, el('div', { class: 'netnote', text: t('hostWait') }), el('div', { class: 'netrow' }, btn(t('leave'), () => { teardown(); menu(); })));
      }
    }
    function playBot() {
      teardown(); const s = h.sel; const v = s && [...s.options].map(o => o.value).find(x => x !== 'online' && x !== '2p');
      if (v) { s.value = v; ui.setOpt(optKey, v); s.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    function playing(note) {
      if (!room) return;
      const seats = room.seats, mine = room.seat;
      const others = seats.map((s, i) => i).filter(i => i !== mine);
      const scoreTxt = max === 2 ? (score[mine] || 0) + ' – ' + (score[others[0]] || 0) : '';
      const who = el('div', { class: 'netrow ok netplay' },
        el('span', { class: 'netpl me', text: label(profile()) }), max === 2 ? el('b', { class: 'netscore', id: 'netScore', text: scoreTxt }) : null,
        ...others.map(i => el('span', { class: 'netpl' + (seats[i] && seats[i].st !== 'ok' ? ' weak' : ''), text: seats[i] ? label(seats[i]) + (seats[i].st === 'gone' ? ' ✖' : seats[i].st === 'weak' ? ' …' : '') : '🤖 ' + t('computer') })));
      const chatBtn = btn('💬', () => { const open = panel.querySelector('.netchat'); if (open) { open.remove(); return; } panel.append(chatSheet()); }, 'small netchatb', { id: 'netChat', title: t('chat'), 'aria-label': t('chat') });
      who.append(chatBtn);
      const sub = el('div', { class: 'netrow netsub' }, el('b', { text: '✓' }), el('code', { class: 'netcode sm', title: tr('roomCode'), text: room.code }),
        max === 2 ? el('span', { text: '· ' + (role() === 1 ? tr('youFirst') : tr('youSecond')) + ' ·' }) : null, el('button', { class: 'netlink', id: 'netLeave', text: t('leave'), onclick: () => { teardown(); menu(); } }));
      setPanel(who, sub, note ? el('div', { class: 'netnote warn', text: note }) : null);
    }
    let lastChat = 0;
    function chatSheet() {
      const say = o => { const now = Date.now(); if (now - lastChat < 1200 || !room) return; lastChat = now; room.chat(o); bubble(label(profile()), o.i != null ? phrase(o.i) : EMOJI[o.e]); const s = panel && panel.querySelector('.netchat'); if (s) s.remove(); };
      return el('div', { class: 'netchat' }, el('div', { class: 'netemo' }, EMOJI.map((e, i) => btn(e, () => say({ e: i }), 'netemob'))), el('div', { class: 'netphr' }, PHRASES.map((p, i) => btn(phrase(i), () => say({ i }), 'small netphb'))));
    }
    function begin() { active = true; remember(); if (lob) lob.leave(); stopTimers(); playing(); h.onStart(role(), info()); if (max === 2 && room.gn > 0) ui.toast(t('firstNow', nameOf(room.gn % 2 === 0 ? 0 : 1)), 2200); }
    function wire(r) {
      r.cb.connected = seat => { if (!r.host) max = r.max; if (max === 2 && r.host) return; if (!r.host) { remember(); if (max > 2 && !r.started) waiting(); } if (r.host && seat > 0) { ui.toast(t('joined', label(r.seats[seat])), 2200); alertTurn(); } };
      r.cb.roster = () => { if (!room) return; if (!active) { waiting(); if (room.host && lob && max > 2) lob.enter({ code: room.code, n: room.humans, max }).catch(() => {}); } else playing(); };
      r.cb.start = () => { quick = false; begin(); };
      r.cb.msg = (d, seat) => {
        if (d && d.k === '_new') { if (Number.isInteger(d.gn)) r.gn = d.gn; h.onNew && h.onNew(); playing(); ui.toast(tr('oppNew') + (max === 2 ? ' ' + t('firstNow', nameOf(r.gn % 2 === 0 ? 0 : 1)) : ''), 2600); return; }
        if (!active) return; h.onMsg(d, seat); if (max === 2) alertTurn();
      };
      r.cb.chat = (seat, text) => { bubble(nameOf(seat), text); try { navigator.vibrate && navigator.vibrate(60); } catch (e) { /* ignore */ } };
      r.cb.weak = seat => { if (active) playing(t('weak', nameOf(seat))); };
      r.cb.back = (seat, was) => { if (was === 'gone' && r.host && r.started) { ui.toast(t('back', nameOf(seat)), 2000); r.restart(); return; } if (active) { playing(); if (was !== 'ok') ui.toast(t('back', nameOf(seat)), 2000); } };
      r.cb.gone = seat => {
        if (!room) return;
        if (!r.host && seat === 0 && max > 2) { active = false; teardown(true); setPanel(err('host'), el('div', { class: 'netrow' }, btn(t('invite'), () => doHost()))); h.onGone && h.onGone(1, 0); return; }
        if (max === 2) { active = false; setPanel(el('div', { class: 'netrow' }, el('b', { text: tr('opponentLeft') }), r.host ? el('span', { text: ' ' + tr('waitingFriend') }) : btn(tr('createRoom'), () => { teardown(true); doHost(); }))); if (r.host) setTimeout(() => { if (room === r && !active) { const p = panel; if (p) p.append(...sharePanel(r.code)); } }, 0); h.onGone && h.onGone(r.seat === 0 ? 1 : 2, seat); return; }
        ui.toast(t('left', label(r.seats[seat])), 2600); playing(); h.onGone && h.onGone(seat + 1, seat);
      };
      r.cb.error = k => { const wasQuick = quick; teardown(true); if (wasQuick) doQuick(); else menu('', k); };
    }
    async function doHost(fromQuick, code) {
      unlockAudio(); const q = !!fromQuick; teardown(true); quick = q; max = seatsNow(); room = Room(gid, max); wire(room); setPanel(el('div', { class: 'netrow' }, el('span', { class: 'netspin' }), tr('connecting')));
      try {
        await room.hostRoom(code); remember(); waiting();
        if (useRealtime()) {
          if (!lob) lob = lobby(gid); lob.enter({ code: room.code, n: 1, max }).catch(() => {});
          // two quick-matchers hosting at the same moment: the one with the later code joins the earlier one
          if (q) pollT = setInterval(async () => { if (!room || active || !quick || room.humans > 1) return; try { const rs = await lob.list(); const better = rs.find(x => x.code < room.code); if (better) doJoin(better.code, true); else count(); } catch (e) { /* keep waiting */ } }, 4000);
        }
      } catch (e) { teardown(true); menu('', 'fail'); }
    }
    async function doJoin(code, fromQuick, fresh) {
      unlockAudio(); teardown(true); quick = !!fromQuick; room = Room(gid, 4); wire(room); setPanel(el('div', { class: 'netrow' }, el('span', { class: 'netspin' }), tr('connecting')));
      try { await room.join(code, fresh); } catch (e) { teardown(true); menu('', 'fail'); }
    }
    // results feed the room score (2-seat rooms)
    const _win = ui.win, _lose = ui.lose;
    const tally = (won, title) => { if (!active || !room) return; if (/draw|tie|stalemate|jigo/i.test(String(title || ''))) draws++; else { const i = won ? room.seat : room.seats.findIndex((s, k) => k !== room.seat); if (i >= 0) score[i] = (score[i] || 0) + 1; } if (max === 2) playing(); };
    ui.win = function (title) { tally(true, title); return _win.apply(this, arguments); };
    ui.lose = function (title) { tally(false, title); return _lose.apply(this, arguments); };
    window.addEventListener('pagehide', () => { if (room) room.close(); });
    const api = {
      get active() { return active; }, get role() { return role(); }, get seat() { return room ? room.seat : -1; }, get mode() { return isMode(); },
      get info() { return info(); }, get isHost() { return !!(room && room.host); }, get gn() { return room ? room.gn : 0; },
      send(d) { if (room && active) room.send(d); },
      newGame() { if (room && active) { room.gn = room.gn + 1; room.send({ k: '_new', gn: room.gn }); playing(); } },
      myTurn() { alertTurn(); },
      async open() {
        if (active || room) return; await detect();
        const p = new URLSearchParams(location.search), rc = p.get('room'), saved = ss.get('room.' + gid);
        if (rc && !api._used && p.get('g') === gid) { api._used = true; doJoin(rc, false, saved && saved.code === rc.toUpperCase()); return; }
        if (saved && Date.now() - saved.at < 15 * 60000 && !api._used) { api._used = true; if (saved.host) doHost(false, saved.code); else doJoin(saved.code, false, true); return; }
        menu();
      },
      close() { teardown(); },
      get _room() { return room; },
    };
    window.__ol = api; // for the automated tests
    // arriving via an invite link: switch the game to online mode
    const rc = new URLSearchParams(location.search).get('room');
    if (rc && h.sel && [...h.sel.options].some(o => o.value === 'online')) { h.sel.value = 'online'; ui.setOpt(optKey, 'online'); }
    return api;
  }
  window.SEL.online = online;
  window.SEL.netTransport = { open, useRealtime, detect, makeCode, lobby, pid };
  window.SEL.netCss = `.netp{background:var(--bg2);border:1px solid var(--line);border-radius:14px;padding:8px 10px;margin:0 auto 8px;max-width:640px;display:flex;flex-direction:column;gap:6px}
  .netlink{background:none;border:0;padding:0;color:inherit;text-decoration:underline;font:inherit;cursor:pointer}.netchatb{font-size:1.2rem;padding:2px 10px}
  .netrow{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}.netrow.ok{color:#2e7d32}
  .netp .btn.big{display:flex;flex-direction:column;align-items:center;padding:10px 22px;font-size:1.15rem;line-height:1.2}.netp .btn.big small{font-size:.78rem;font-weight:500;opacity:.9}
  .netp .btn.small{padding:4px 10px;font-size:.9rem}
  .netcode{font:800 1.5rem ui-monospace,Menlo,monospace;letter-spacing:.2em;background:var(--bg);padding:2px 12px;border-radius:8px;border:1px solid var(--line)}.netcode.sm{font-size:1rem;padding:0 6px}
  .netin,.netname{font:700 1.2rem ui-monospace,Menlo,monospace;letter-spacing:.15em;text-transform:uppercase;width:7.5em;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
  .netname{font:600 1.05rem system-ui,sans-serif;letter-spacing:0;text-transform:none;width:11em}
  .netme{font-size:1.05rem}.netav{font-size:1.6rem;line-height:1}
  .netavs{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.netavb{font-size:1.4rem;padding:2px 6px;border-radius:10px;background:var(--bg);border:2px solid transparent}.netavb.on{border-color:var(--acc,#6b3fe0)}
  .netedit{display:flex;flex-direction:column;gap:8px}
  .netrooms{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}.netroom{font-family:ui-monospace,Menlo,monospace;letter-spacing:.12em}
  .netnote{font-size:.8rem;color:var(--muted);text-align:center;overflow-wrap:anywhere}.neturl{word-break:break-all}.netnote.warn{color:#b26a00;font-weight:600;font-size:.9rem}
  .neterr{color:#c62828;text-align:center;font-weight:600}.netor{color:var(--muted)}
  .netp a.btn.netwa{background:#25d366;color:#fff;border-color:#1da851;text-decoration:none}.netp a.btn.netline{background:#06c755;color:#fff;border-color:#05a648;text-decoration:none}
  .netseats{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.netseat{background:var(--bg);border:1px solid var(--line);border-radius:999px;padding:3px 10px}.netseat.empty{opacity:.6}
  .netplay{font-size:1.05rem;gap:8px}.netpl{background:var(--bg);border-radius:999px;padding:2px 10px;border:1px solid var(--line);color:var(--ink)}.netpl.me{border-color:#2e7d32}.netpl.weak{opacity:.6}
  .netscore{font-size:1.25rem;color:var(--ink);font-variant-numeric:tabular-nums}.netsub{font-size:.8rem;color:var(--muted);gap:5px}.netcode.sm{letter-spacing:.1em}.netsub b{color:#2e7d32}
  .netchat{display:flex;flex-direction:column;gap:6px;border-top:1px dashed var(--line);padding-top:8px}.netemo,.netphr{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.netemob{font-size:1.4rem;padding:2px 8px}
  .netspin{width:16px;height:16px;border:3px solid var(--line);border-top-color:var(--acc,#6b3fe0);border-radius:50%;animation:netspin 1s linear infinite;display:inline-block}
  @keyframes netspin{to{transform:rotate(360deg)}}
  .netbubs{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(92vw,420px)}
  .netbub{background:#fff;color:#222;border-radius:16px;padding:8px 14px;box-shadow:0 4px 14px #0004;font-size:1.05rem;max-width:100%;transition:opacity .4s,transform .4s}.netbub.out{opacity:0;transform:translateY(-8px)}
  @media (prefers-reduced-motion:reduce){.netspin{animation:none}.netbub{transition:none}}`;
})();
