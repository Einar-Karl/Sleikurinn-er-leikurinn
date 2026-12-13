/* Word lists for the word games (Word Search, Word Guess, Word Scramble), one block per language.
 * th: theme name -> space-separated words (Latin languages without accents, as in printed word-search books).
 * guess: answers for Word Guess (Latin: 5 letters; zh/ja/ko: four-character idioms; hi: 3 syllables; ar: 4 letters).
 * kb: on-screen keyboard rows for Latin scripts; other scripts build a letter pad from the answer plus decoys.
 * Machine-assisted lists: have a native speaker review before a paid launch. */
window.SEL_WORDS = {
  en: {
    kb: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
    th: {
      Animals: 'TIGER HORSE RABBIT EAGLE DOLPHIN MONKEY TURTLE PARROT ZEBRA PENGUIN',
      Food: 'APPLE BREAD CHEESE BANANA CARROT HONEY LEMON TOMATO COOKIE ORANGE',
      Nature: 'RIVER FOREST FLOWER CLOUD OCEAN ISLAND MEADOW SUNSET MOUNTAIN RAINBOW',
      Home: 'TABLE CHAIR PILLOW KETTLE WINDOW CARPET MIRROR CANDLE BLANKET TEAPOT',
      Travel: 'TRAIN TICKET HOTEL MAP BEACH SUITCASE CAMERA PASSPORT BRIDGE HARBOR',
      Hobbies: 'GARDENING PIANO CHESS KNITTING DANCING PAINTING SINGING READING COOKING FISHING',
    },
    guess: 'APPLE BEACH BREAD BRICK CHAIR CLOUD DANCE DREAM EAGLE EARTH FIELD FLAME FLOUR FROST FRUIT GRAPE GRASS HEART HONEY HORSE HOUSE JUICE KNIFE LEMON LIGHT MAPLE MONEY MOUSE MUSIC NIGHT OCEAN OLIVE PAINT PAPER PEACH PEARL PIANO PLANT PLATE RIVER ROBIN SALAD SAUCE SHEEP SHELL SHIRT SMILE SNAKE SPOON STONE STORM SUGAR TABLE TIGER TOAST TOWEL TRAIN TULIP WATER WHALE WHEAT WORLD BERRY CANDY CHESS CLOCK COAST CORAL CREAM DAISY FENCE GLOVE HAPPY LUCKY MAGIC MANGO MOVIE NURSE OTTER PARTY PILOT QUEEN RADIO ROYAL SCARF SKATE SLEEP SPICE STAMP SUNNY SWEET TOWER VOICE WATCH ZEBRA BAKER BENCH BLOOM CABIN CAMEL CHALK CIDER CROWN FEAST GUEST LEAFY MEDAL NOVEL ORBIT PASTA QUILT SHORE SPRING',
  },
  fr: {
    kb: ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'],
    th: {
      Animaux: 'TIGRE CHEVAL LAPIN AIGLE DAUPHIN SINGE TORTUE PERROQUET ZEBRE PINGOUIN',
      Nourriture: 'POMME PAIN FROMAGE BANANE CAROTTE MIEL CITRON TOMATE GATEAU ORANGE',
      Nature: 'RIVIERE FORET FLEUR NUAGE OCEAN ILE PRAIRIE SOLEIL MONTAGNE ETOILE',
      Maison: 'TABLE CHAISE OREILLER FENETRE TAPIS MIROIR BOUGIE THEIERE LAMPE ARMOIRE',
      Voyage: 'TRAIN BILLET HOTEL CARTE PLAGE VALISE PHOTO PASSEPORT PONT PORT',
      Loisirs: 'JARDIN PIANO ECHECS TRICOT DANSE PEINTURE CHANT LECTURE CUISINE PECHE',
    },
    guess: 'ARBRE AVION AIGLE BALLE BANDE BELLE BICHE BLANC BOTTE BRISE CALME CHAMP CHANT CHIEN COEUR CORPS COUPE CRAIE CREPE CYGNE DANSE DOIGT DOUCE ECOLE ETANG FLEUR FORET FRUIT GENOU GRAND HERBE HEURE HIBOU JAMBE JAUNE JOLIE KOALA LAMPE LAPIN LIVRE MATIN MELON MONDE MUSEE NEIGE NUAGE OCEAN OLIVE ORAGE PANDA PARFUM PECHE PETIT PIANO PLACE PLAGE PLUIE POEME POIRE POMME PORTE POULE PRUNE RADIO RADIS ROCHE ROUGE ROUTE SABLE SINGE STYLO SUCRE TABLE TAPIS TARTE TASSE TEMPS TERRE TIGRE TRAIN VACHE VAGUE VERRE VESTE VILLE ZEBRE AMOUR BATON CADRE CHOSE DINER FEUTRE FILLE FROID GLACE GRAIN LAINE LETTRE MERCI',
  },
  de: {
    kb: ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'],
    th: {
      Tiere: 'TIGER PFERD HASE ADLER DELFIN AFFE KATZE PAPAGEI ZEBRA PINGUIN',
      Essen: 'APFEL BROT KUCHEN BANANE KAROTTE HONIG ZITRONE TOMATE KEKS BUTTER',
      Natur: 'FLUSS WALD BLUME WOLKE OZEAN INSEL WIESE SONNE BERG REGENBOGEN',
      Zuhause: 'TISCH STUHL KISSEN FENSTER TEPPICH SPIEGEL KERZE DECKE LAMPE SOFA',
      Reisen: 'ZUG FAHRKARTE HOTEL KARTE STRAND KOFFER KAMERA REISEPASS HAFEN FLUGZEUG',
      Hobbys: 'GARTEN KLAVIER SCHACH STRICKEN TANZEN MALEN SINGEN LESEN KOCHEN ANGELN',
    },
    guess: 'ABEND ADLER AMSEL APFEL BIENE BIRNE BLUME BRIEF DACHS DECKE FARBE FUCHS GABEL HONIG INSEL KARTE KATZE KLANG LAMPE LIEBE MAUER MUSIK NACHT NUDEL OLIVE PFERD PLATZ REGEN REISE SALAT SCHAF SONNE SPATZ SPIEL STADT STERN STUHL STURM SUPPE TASSE TIGER TISCH TORTE TRAUM WELLE WIESE WOCHE WOLKE ZEBRA MANGO BEERE BLATT BODEN BRETT DAMPF DRACHE ERNTE FEIER FLOTE GLANZ GRUSS HERDE KAKAO KERZE KRONE LACHS MATTE MEISE MILCH NADEL PAUSE PERLE PILZE PINSEL RASEN RIESE ROSEN SAITE SEIFE SPORT TANNE TEICH TRUHE ZWERG',
  },
  es: {
    kb: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
    th: {
      Animales: 'TIGRE CABALLO CONEJO AGUILA DELFIN MONO TORTUGA LORO CEBRA PINGUINO',
      Comida: 'MANZANA PAN QUESO PLATANO ZANAHORIA MIEL LIMON TOMATE GALLETA NARANJA',
      Naturaleza: 'RIO BOSQUE FLOR NUBE OCEANO ISLA PRADO PLAYA MONTE ARCOIRIS',
      Hogar: 'MESA SILLA ALMOHADA VENTANA ALFOMBRA ESPEJO VELA MANTA LAMPARA TETERA',
      Viajes: 'TREN BILLETE HOTEL MAPA MALETA CAMARA PASAPORTE PUENTE PUERTO AVION',
      Aficiones: 'JARDIN PIANO AJEDREZ TEJER BAILE PINTURA CANTO LECTURA COCINA PESCA',
    },
    guess: 'PERRO TIGRE CEBRA OVEJA CABRA BURRO ZORRO CERDO POLLO GALLO GANSO CISNE RATON ARROZ QUESO LECHE HUEVO CARNE PASTA TARTA MANGO MELON LIMON FRESA DULCE TORTA ARBOL PLAYA NIEVE CIELO MONTE CAMPO ARENA VALLE SILLA PLATO HORNO RELOJ LLAVE LIBRO CARTA PAPEL LAPIZ RADIO PIANO BAILE CANTO JUEGO VERDE NEGRO AMIGO MADRE PADRE NIETO PRIMO CALLE PLAZA BARCO AVION COCHE VIAJE MUNDO NOCHE TARDE REINA GENTE FELIZ CALOR TAZON FALDA BOTAS GORRO NUBES PERAS ROSAS SALSA TACOS VELAS BANCO MUSEO TEATRO CLASE LUCES FAROL',
  },
  zh: {
    th: {
      '动物': '老虎 熊猫 兔子 老鹰 海豚 猴子 乌龟 鹦鹉 斑马 企鹅',
      '食物': '苹果 面包 饺子 香蕉 胡萝卜 蜂蜜 柠檬 西红柿 月饼 橙子',
      '自然': '河流 森林 鲜花 白云 大海 小岛 草原 日落 高山 彩虹',
      '家居': '桌子 椅子 枕头 水壶 窗户 地毯 镜子 蜡烛 被子 茶壶',
      '旅行': '火车 车票 酒店 地图 海滩 行李箱 相机 护照 大桥 港口',
      '爱好': '园艺 钢琴 象棋 编织 跳舞 画画 唱歌 读书 做饭 钓鱼',
    },
    guess: '一心一意 画蛇添足 守株待兔 对牛弹琴 井底之蛙 亡羊补牢 自相矛盾 半途而废 千方百计 五颜六色 七上八下 十全十美 万紫千红 风和日丽 春暖花开 山清水秀 鸟语花香 百花齐放 一帆风顺 马到成功 心想事成 万事如意 年年有余 笑口常开 学而不厌 温故知新 一日千里 胸有成竹 画龙点睛 叶公好龙 狐假虎威 卧虎藏龙 龙飞凤舞 鹤立鸡群 杯弓蛇影 指鹿为马 掩耳盗铃 刻舟求剑 拔苗助长 杞人忧天 塞翁失马 四面八方 九牛一毛 一举两得 三言两语 东张西望 大同小异 天长地久 海阔天空 水落石出 有目共睹 自由自在 欢天喜地 花好月圆 金玉满堂 安居乐业',
  },
  ja: {
    th: {
      '動物': 'トラ パンダ ウサギ ワシ イルカ サル カメ オウム シマウマ ペンギン',
      '食べ物': 'リンゴ パン オニギリ バナナ ニンジン ハチミツ レモン トマト オモチ ミカン',
      '自然': 'カワ モリ ハナ クモ ウミ シマ ソウゲン ユウヒ ヤマ ニジ',
      '家': 'ツクエ イス マクラ ヤカン マド タタミ カガミ ロウソク フトン キュウス',
      '旅行': 'デンシャ キップ ホテル チズ ハマベ カバン カメラ パスポート ハシ ミナト',
      '趣味': 'エンゲイ ピアノ ショウギ アミモノ ダンス カイガ ウタ ドクショ リョウリ ツリ',
    },
    guess: '一石二鳥 一期一会 十人十色 以心伝心 七転八起 温故知新 自業自得 花鳥風月 起承転結 喜怒哀楽 大器晩成 有言実行 一生懸命 一日一善 春夏秋冬 東西南北 異口同音 五里霧中 四苦八苦 千差万別 半信半疑 日進月歩 本末転倒 油断大敵 無病息災 家内安全 商売繁盛 一攫千金 十中八九 百発百中 二人三脚 三寒四温 晴耕雨読 天真爛漫 臨機応変 前代未聞 電光石火 単刀直入 画竜点睛 弱肉強食 適材適所 一部始終 公明正大 不老長寿 心機一転 古今東西 千載一遇 一刀両断 無我夢中 意気投合',
  },
  ko: {
    th: {
      '동물': '호랑이 판다 토끼 독수리 돌고래 원숭이 거북이 앵무새 얼룩말 펭귄',
      '음식': '사과 만두 김치 바나나 당근 비빔밥 레몬 토마토 떡국 송편',
      '자연': '강물 숲길 꽃잎 구름 바다 무지개 초원 노을 산골 폭포',
      '집': '책상 의자 베개 주전자 창문 카펫 거울 촛불 이불 찻잔',
      '여행': '기차 기차표 호텔 지도 해변 여행가방 카메라 여권 다리 항구',
      '취미': '정원 피아노 바둑 뜨개질 춤추기 그림 노래 독서 요리 낚시',
    },
    guess: '일석이조 일편단심 동문서답 우왕좌왕 이심전심 작심삼일 금상첨화 다다익선 고진감래 대기만성 유비무환 자업자득 십중팔구 백발백중 천생연분 오리무중 사필귀정 마이동풍 전화위복 역지사지 온고지신 과유불급 새옹지마 어부지리 일거양득 동고동락 박장대소 산전수전 용두사미 칠전팔기 유유상종 이구동성 권선징악 감언이설 설상가상 청출어람 인과응보 결자해지 각골난망 죽마고우 금시초문 기사회생 부전자전 안하무인 막상막하 언중유골 진퇴양난 학수고대 형설지공 화룡점정',
  },
  hi: {
    th: {
      'जानवर': 'हाथी खरगोश बंदर कछुआ तोता ज़ेबरा मोर हिरन घोड़ा बकरी',
      'खाना': 'सेब रोटी पनीर केला गाजर शहद नींबू टमाटर समोसा संतरा',
      'प्रकृति': 'नदी जंगल फूल बादल सागर टापू मैदान सूरज पहाड़ चाँद',
      'घर': 'मेज़ कुरसी तकिया केतली खिड़की दरी शीशा दीया कंबल चादर',
      'यात्रा': 'रेलगाड़ी टिकट होटल सड़क सामान कैमरा पुल नाव बंदरगाह सफ़र',
      'शौक': 'बागवानी गाना नाच शतरंज बुनाई पेंटिंग पढ़ाई रसोई कहानी संगीत',
    },
    guess: 'कमल नमक बादल सड़क मछली किताब गुलाब मकान बाजार कलम समय जंगल मंदिर बगीचा तितली गाजर मटर अनार केसर चावल सपना खुशबू पहाड़ सागर मौसम गरमी सरदी बिजली चिड़िया हिरन बकरी मुरगा शहर नगर सफर कपड़ा टमाटर खरगोश समोसा कहानी रसोई सितार तबला नारियल पतंग',
  },
  ar: {
    th: {
      'حيوانات': 'نمر حصان أرنب نسر دلفين قرد سلحفاة ببغاء حمار بطريق',
      'طعام': 'تفاح خبز جبن موز جزر عسل ليمون طماطم كعك برتقال',
      'طبيعة': 'نهر غابة زهرة غيمة بحر جزيرة مرج شمس جبل قمر',
      'بيت': 'طاولة كرسي وسادة إبريق نافذة سجادة مرآة شمعة بطانية مصباح',
      'سفر': 'قطار تذكرة فندق خريطة شاطئ حقيبة كاميرا جواز جسر ميناء',
      'هوايات': 'حديقة بيانو شطرنج حياكة رقص رسم غناء قراءة طبخ صيد',
    },
    guess: 'كتاب تفاح جبال نهار ليلة شجرة وردة زهرة سمكة قطار مطار شارع حليب قهوة ملعب مكتب كرسي سرير مطبخ نجمة غيمة رمال حصان غزال أرنب ثعلب دجاج صديق سعيد جميل كبير صغير سلام هدية لعبة رحلة شاطئ وادي نخلة رمان بطيخ خيار',
  },
};
// split a word into letters as a reader sees them (keeps Devanagari vowel signs and Korean syllables whole)
window.SEL_WORDS.split = (function () {
  let seg = null; try { seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); } catch (e) { /* old browser */ }
  return s => seg ? Array.from(seg.segment(s), x => x.segment) : Array.from(s.normalize('NFC')).reduce((a, c) => { if (/\p{M}/u.test(c) && a.length) a[a.length - 1] += c; else a.push(c); return a; }, []);
})();
// the word data for a language (falls back to English), with themes as arrays and the guess list for that language's length
window.SEL_WORDS.get = function (lang) {
  const W = window.SEL_WORDS, d = W[lang] || W.en, sp = W.split;
  const themes = Object.entries(d.th).map(([name, s]) => ({ name, words: s.split(' ') }));
  const len = { zh: 4, ja: 4, ko: 4, hi: 3, ar: 4 }[lang] || 5;
  const guess = [...new Set(d.guess.split(' '))].filter(w => sp(w).length === len);
  const letters = d.kb ? d.kb.join('').split('') : [...new Set(Object.values(d.th).join(' ').split(' ').flatMap(sp))];
  return { lang: W[lang] ? lang : 'en', themes, guess, len, kb: d.kb || null, letters, rtl: lang === 'ar' };
};
