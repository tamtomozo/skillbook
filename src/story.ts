/**
 * 物語の台本と進み具合。会話の場面（SCENES）は、見終わるとセーブの seen に id が入る。
 * いま何幕か・次に何をするかは seen から決まる。場面を見終わったときに起きることは game.ts の endScene にある。
 * キー操作の説明は登場人物に言わせず、地の文（text）で出す。
 */
import { BOOKS, bookById } from './skills';
import { HIDEOUT_ID, LIBRARY_ID, TOWER_ID, RANK_B, RUINS, FIELD_DUNGEONS, dungeonById, rankDef, trialFor, type DungeonDef } from './dungeons';
import type { SaveData } from './state';

export const GAME_TITLE = '白紙のグリモアと失われた技書';
export const GRIMOIRE_NAME = '白紙のグリモア';

/**
 * 序章 opening: 冒頭 / blank: 白紙の本を見つける / awaken: 書庫の宝箱で本が目覚める / meet: シオリとの出会い
 * 第1幕 mem1: ひとつめの断章 / cult1・cult1win: 蒐集教団に襲われる・退ける / mem2: ふたつめの断章（隠れ家の場所）
 *       officerMeet・officerWin: 霧の谷の館で幹部ヴェルムと戦う
 * 第2幕 mem3: みっつめの断章（遺跡の封印）/ griefMeet・griefWin: 遺跡の最深部で大蒐集家グリーフと戦う
 *       fake: 写本だと分かる / drain: スキルが消えはじめる
 * 第3幕 mem4: 第五の断章（図書館の場所）/ libMeet・truth: 沈める図書館の番人と戦い、真実を知る。本の力を奪われる
 * 第4幕 despair: 静まりかえった町 / heart…: 町の人に会い、本の力を取り戻す / rally: シオリが目を覚ます
 *       popeMeet・void・voices・popeFall: 書の塔で教主オルドと戦う（void で共鳴が始まり、voices で町の人の声が届く）
 * 終章 ending・epilogue
 * legacy・legacy2・legacy3: 物語ができる前のセーブの続き（いま・ランクB以上・秘宝を入手済み）
 */
export type SceneId =
  | 'opening'
  | 'blank'
  | 'awaken'
  | 'meet'
  | 'mem1'
  | 'cult1'
  | 'cult1win'
  | 'mem2'
  | 'officerMeet'
  | 'officerWin'
  | 'mem3'
  | 'griefMeet'
  | 'griefWin'
  | 'fake'
  | 'drain'
  | 'mem4'
  | 'libMeet'
  | 'truth'
  | 'despair'
  | 'heartShop'
  | 'heartSmith'
  | 'heartPriest'
  | 'heartClerk'
  | 'heartBanker'
  | 'rally'
  | 'popeMeet'
  | 'void'
  | 'voices'
  | 'popeFall'
  | 'ending'
  | 'epilogue'
  | 'legacy'
  | 'legacy2'
  | 'legacy3';

export interface SpeakerDef {
  name: string;
  color: string;
  /** 会話の窓に出す姿。art は絵、なければ icon の絵文字（どちらもなければ地の文） */
  art?: 'hero' | 'shiori' | 'cultist' | 'officer' | 'grief' | 'pope';
  icon?: string;
}

export type SpeakerId = 'text' | 'hero' | 'voice' | 'shiori' | 'memo' | 'shop' | 'smith' | 'priest' | 'clerk' | 'banker' | 'cult' | 'officer' | 'grief' | 'guard' | 'pope' | 'master';

export const SPEAKERS: Record<SpeakerId, SpeakerDef> = {
  text: { name: '', color: '#e8dcc0' },
  hero: { name: 'あなた', color: '#ffd88a', art: 'hero' },
  voice: { name: '？？？', color: '#8fd8ff', icon: '✨' },
  shiori: { name: 'シオリ', color: '#8fd8ff', art: 'shiori' },
  memo: { name: '師匠の書きつけ', color: '#d8b890', icon: '📜' },
  shop: { name: '店主', color: '#ffb080', icon: '🏪' },
  smith: { name: '親方', color: '#ff9a70', icon: '🔨' },
  priest: { name: '神官', color: '#f0d878', icon: '⛪' },
  clerk: { name: '受付嬢', color: '#ff9ab8', icon: '🎖️' },
  banker: { name: '頭取', color: '#9fd8a0', icon: '🏦' },
  cult: { name: '教団員', color: '#c0a0e0', art: 'cultist' },
  officer: { name: 'ヴェルム', color: '#ff7a8a', art: 'officer' },
  grief: { name: 'グリーフ', color: '#e8c860', art: 'grief' },
  guard: { name: '書架の番人', color: '#8fd8c8', icon: '🗿' },
  pope: { name: 'オルド', color: '#e0b0ff', art: 'pope' },
  master: { name: '師匠', color: '#d8b890', icon: '🧓' },
};

export interface SceneDef {
  /** 背景を真っ暗にする（語りの場面） */
  dark?: boolean;
  lines: [SpeakerId, string][];
}

/** 断章が浮かぶのに要る、写した本の数 */
export const MEM_BOOKS = { mem1: 3, mem2: 7, mem3: 12, mem4: 15 } as const;
/** 古代遺跡の、封印された下り階段のある階 */
export const SEAL_FLOOR = RUINS.depths.length - 1;

/** 索引に浮かぶ「古の断章」。scene を見ると読めるようになる */
export const FRAGMENTS: { scene: SceneId; text: string; hint: string }[] = [
  { scene: 'mem1', text: '第一の断章　すべての技は一冊より出でて、万の手に渡る。', hint: `写した本が ${MEM_BOOKS.mem1} 冊になり、森の洞窟を踏破すると浮かぶ` },
  { scene: 'mem2', text: '第二の断章　器は空なるがゆえに、すべてを容れる。', hint: `写した本が ${MEM_BOOKS.mem2} 冊になると浮かぶ（蒐集教団を退け、ランク C になってから）` },
  { scene: 'mem3', text: '第三の断章　十二の技ひびくとき、底の扉は開く。', hint: `写した本が ${MEM_BOOKS.mem3} 冊になると浮かぶ（ランク B になってから）` },
  { scene: 'drain', text: '第四の断章　沈める図書館に、はじまりの頁あり。', hint: '古代遺跡の底で、何かが分かったときに浮かぶ' },
  { scene: 'mem4', text: '第五の断章　湖の底、書架の番人は頁の数を問う。', hint: `写した本が ${MEM_BOOKS.mem4} 冊になると浮かぶ（第3幕）` },
  { scene: 'truth', text: '終の断章　第零書は、ほどかれてこそ書なり。', hint: '沈める図書館の奥に刻まれている' },
];

export const SCENES: Record<SceneId, SceneDef> = {
  // ---------------------------------------------------------------- 序章
  opening: {
    dark: true,
    lines: [
      ['text', 'この世界では、先人の技や魔法や知恵が「スキルブック」に結晶し、読んだ者はその技を身につける。'],
      ['text', 'だれもが本を読み、技を覚えて生きている。——ただひとり、あなたを除いて。'],
      ['text', '生まれつき固有スキルを持たず、どんな本を読んでも何ひとつ覚えられない。人はあなたを「スキル無能」と呼んだ。'],
      ['text', 'そんなあなたを拾い、冒険者として育ててくれたのが師匠だった。その師匠が、三日前から目を覚まさない。'],
      ['priest', 'お師匠さまは、神殿の奥の間で眠っておられます。……これは、ただの病ではありません。技も記憶も、少しずつ抜け落ちていく呪いです。'],
      ['priest', 'わたしどもの祈りでは解けぬのです。望みがあるとすれば、どんな願いも叶えるという、まぼろしのスキルブック『第零書・アカシャ』くらいでしょう。'],
      ['hero', 'おとぎ話でもかまわない。手がかりがあるなら、探しに行く。'],
      ['text', '師匠は若いころ、まぼろしの本を追っていたという。わが家の本棚に、何か残っているかもしれない。'],
    ],
  },
  blank: {
    lines: [
      ['text', '師匠の本棚の奥に、背表紙に何も書かれていない本がささっていた。'],
      ['text', '開いてみる。どのページも、まっ白だ。'],
      ['hero', '白紙の……スキルブック？'],
      ['text', '最後のページに、師匠の字の書きつけがはさまっていた。'],
      ['memo', '『忘れられた書庫』の奥。読めぬ者にだけ、開く本がある。'],
      ['text', `『${GRIMOIRE_NAME}』を手に入れた！`],
      ['hero', '忘れられた書庫……。ギルドなら、道を知っているはずだ。'],
    ],
  },
  awaken: {
    lines: [
      ['text', '宝箱には、一冊のスキルブックが入っていた。『剣技の書・初級』——だれもが最初に読む教本だ。'],
      ['hero', '……やっぱりだめだ。文字がすべって、頭に入ってこない。'],
      ['text', 'そのとき、物かげで何かがうごめいた。本のにおいをかぎつけた魔物だ！'],
      ['text', `懐の『${GRIMOIRE_NAME}』が、ひとりでに開いた。`],
      ['voice', '——その本、かして。あなたが読めないなら、わたしが写してあげる！'],
      ['text', '『剣技の書・初級』の文字が光の帯になって、まっ白なページへ流れこんでいく。'],
      ['text', '『剣技の書・初級』が写された！ Lv1 になり、技『強打』を覚えた！'],
      ['voice', 'いまだよ！ 写した技で、やっつけて！'],
      ['text', '[1] キーか、画面下のアイコンを押すと『強打』が使える。'],
    ],
  },
  meet: {
    lines: [
      ['shiori', 'ふう……。あぶなかったね。'],
      ['hero', '本が、しゃべった……？'],
      ['shiori', '本じゃないよ。本にはさまってた、しおり。名前は……ええと、シオリでいいや。ほかのことは、思い出せないの。'],
      ['shiori', 'でも、ひとつだけ分かる。この本は空っぽの器。ほかのスキルブックを写して、あなたの力にできる。'],
      ['hero', '固有スキルがなくても？'],
      ['shiori', 'ないからだよ。余白がなければ、何も書きこめないでしょ？'],
      ['shiori', 'わたし、まぼろしの本を見つけなきゃいけない気がする。どうしてかは、忘れちゃったけど。'],
      ['hero', 'こっちも探している。師匠を助けるために。'],
      ['shiori', 'じゃあ決まり！ いろんな本を写していけば、きっと思い出せる。いっしょに行こう！'],
      ['shiori', '道に迷ったら、わたしに聞いてね。次にどうすればいいか、いっしょに考えるから。'],
      ['text', 'しおりの精霊シオリが仲間になった！ [T] キーで、次に何をするかをシオリに聞ける。'],
      ['text', '[K] キーでスキルブックを開き、SP を使うと、写した本のレベルを上げられる。持ち歩ける本は 3 冊まで。'],
      ['text', '[B] キーで、これまでに写した本の「索引」を開ける。本を手放しても、索引の記録は消えない。'],
    ],
  },
  // ---------------------------------------------------------------- 第1幕
  mem1: {
    lines: [
      ['text', `『${GRIMOIRE_NAME}』のページが、ひとりでにめくれた。何もなかったはずの紙に、うすい文字が浮かんでいる。`],
      ['shiori', '……思い出した。すこしだけ。'],
      ['shiori', 'スキルブックはね、むかしは一冊の本だったの。だれかがそれをほどいて、世界じゅうに散らした。'],
      ['hero', 'ほどいた？ どうして。'],
      ['shiori', 'そこまでは、まだ……。でも、写した本がふえるほど、文字が濃くなっていくみたい。'],
      ['shiori', 'もっと集めよう。きっと、続きが読めるようになるよ。'],
      ['text', '索引に「古の断章」が加わった。[B] キーの索引で読める。'],
    ],
  },
  cult1: {
    lines: [
      ['text', '宝箱を閉じようとしたとき、暗がりから足音が近づいてきた。ひとつではない。'],
      ['cult', 'その本を、渡してもらおう。'],
      ['hero', 'だれだ。'],
      ['cult', 'われらは蒐集教団。世の技はすべて、われらの書庫に収められるべきもの。'],
      ['cult', '……待て。その白い本、まさか「空の器」か？ これはいい。器ごと、いただく！'],
      ['shiori', '来るよ！ 気をつけて！'],
    ],
  },
  cult1win: {
    lines: [
      ['text', '黒い外套の者たちは、煙のように姿を消した。あとには、灰になった本の山が残されている。'],
      ['shiori', 'ひどい……。この本たち、力を吸いとられて、空っぽにされてる。'],
      ['hero', '本を、燃やしたのか。'],
      ['shiori', '禁術の燃料にしたんだよ。技をのこした人の、想いごと……。'],
      ['shiori', 'わたしたちが写した本は、なくならない。受け継いでいるだけだもの。あの人たちとは、ちがう。'],
      ['text', '灰の中に、一冊だけ無事な本があった。'],
    ],
  },
  mem2: {
    lines: [
      ['text', 'グリモアのページがめくれ、地図のような線が浮かびあがった。'],
      ['shiori', '見て。本の印が、いくつも集まってる。……霧の谷にある、古い館。教団の隠れ家だよ！'],
      ['hero', '奪われた本が、そこにあるのか。'],
      ['shiori', 'たぶん。……ねえ、わたし、どうしてこの場所を知ってるんだろう。ずっと昔、そこで本を読んでいた気がするの。'],
      ['hero', '行けば分かる。本を取り返そう。'],
      ['text', 'ハンターギルドから「霧の谷の館」へ行けるようになった。'],
    ],
  },
  officerMeet: {
    lines: [
      ['officer', 'ようこそ、スキル無能どの。待っていたよ。わたしはヴェルム。教団で、本の「写し」を預かる者だ。'],
      ['officer', '生まれつき技を持たぬ身。さぞ悔しかったろう？ 教主さまは、持つ者と持たぬ者の隔てをなくそうとしておられる。'],
      ['hero', '本から力を奪って、か。'],
      ['officer', 'すべてを一冊に集め、等しく分け与えるのだ。そのために、いまの持ち主からは返してもらう。それだけのこと。'],
      ['shiori', '等しくなんかない！ 奪われた人は、空っぽになっちゃうんだよ！'],
      ['officer', '……よくしゃべるしおりだ。器と一緒に、いただこう。'],
    ],
  },
  officerWin: {
    lines: [
      ['officer', 'なぜだ……。ばらばらの技の、寄せ集めごときに……。'],
      ['hero', '寄せ集めじゃない。ひとつずつ、受け継いだ技だ。'],
      ['officer', '……だが、もう遅い。大蒐集家グリーフさまが、古代遺跡の底で『まぼろしの本』を見つけられた。'],
      ['text', 'ヴェルムは外套をひるがえし、霧の中へ消えた。館の書庫には、奪われた本が残されていた。'],
      ['shiori', '古代遺跡……！ 急がなきゃ。まぼろしの本を、あの人たちに渡しちゃいけない！'],
      ['hero', '遺跡に入れるのは、ランク B のハンターだけだ。まずは昇格試験に合格しよう。'],
    ],
  },
  // ---------------------------------------------------------------- 第2幕
  mem3: {
    lines: [
      ['text', 'グリモアが低くうなり、写した本の文字がいっせいに光りだした。ページとページが、共鳴している。'],
      ['shiori', '遺跡の底には、封印があるの。たくさんの技がひびきあわないと、開かない扉。'],
      ['shiori', '……いまのわたしたちなら、開けられる。'],
      ['hero', 'シオリ？ 震えているのか。'],
      ['shiori', 'なんだか、こわいの。この先は、思い出しちゃいけないことのような気がして。'],
      ['hero', 'いっしょに行く。ひとりで思い出すことはない。'],
      ['shiori', '……うん。ありがとう。'],
    ],
  },
  griefMeet: {
    lines: [
      ['grief', 'おお、来たか、器の持ち主。見たまえ。四十年かけて追い求めた『第零書』だ。'],
      ['grief', 'だが、この本は開かぬ。集めた千の本を捧げても、ただの一頁も。……おぬしの器があれば、話は別だ。'],
      ['hero', 'どうして、そこまでして。'],
      ['grief', 'わしも、持たざる者だった。だから集めた。おぬしになら、分かるだろう。'],
      ['hero', '気持ちは分かる。でも、奪った本は、あなたに何も教えてくれなかったはずだ。'],
      ['grief', '……黙れ！ 器をよこせ！'],
    ],
  },
  griefWin: {
    lines: [
      ['grief', '……ああ。千冊そろえて、ただの一つも、身につかなんだ。'],
      ['grief', '教えてくれる者も、渡す相手も、いなかったからな……。その箱は、おぬしが開けるがいい。'],
      ['text', 'グリーフは杖を置き、ふらふらと暗がりへ去っていった。'],
      ['shiori', '……箱を開けよう。'],
    ],
  },
  fake: {
    lines: [
      ['text', '箱の中には、星をちりばめた表紙の本があった。『第零書・アカシャ』。'],
      ['hero', 'これで、師匠を助けられる……！'],
      ['text', 'ページを開く。グリモアが激しく震え、文字を写しとろうとする。——だが、文字はすぐに止まった。'],
      ['shiori', '……ちがう。'],
      ['shiori', 'これ、写しだよ。だれかが第零書をまねて書いた、写本。ほんものじゃない。'],
      ['hero', 'にせもの、なのか。'],
      ['text', 'そのとき、写本から光が抜けた。表紙の文字が、みるみる薄れていく。光は天井をすり抜け、どこか遠くへ吸いあげられていく。'],
      ['shiori', 'この本だけじゃない……。だれかが、世界じゅうの技を吸いあげてる！ 写本は、そのための目印だったんだ！'],
      ['hero', '町が心配だ。帰ろう！'],
    ],
  },
  drain: {
    lines: [
      ['text', '町は騒然としていた。'],
      ['smith', 'おかしい。きのうまで打てたはずの型が、どうしても思い出せんのだ。手が、まるで他人の手みたいでな……。'],
      ['clerk', 'ハンターのみなさんが、次々に技を使えなくなっています。本の文字が、消えていくって……。'],
      ['priest', '……お師匠さまと、同じ呪いです。技も記憶も、少しずつ抜け落ちてゆく。世界じゅうで、同じことが起きているのでしょう。'],
      ['hero', '師匠は、最初に吸われたのか。まぼろしの本を、いちばん近くまで追っていたから。'],
      ['shiori', '教主が、世界じゅうの技をひとつの場所へ集めてる。……でも、わたしたちの写した本は、消えてない。空の器の中にあるから。'],
      ['text', 'グリモアに、新しい文字が浮かぶ。「沈める図書館に、はじまりの頁あり」。'],
      ['shiori', '沈める図書館……。そこに、ぜんぶの答えがある。わたしが忘れてしまったことも、きっと。'],
    ],
  },
  // ---------------------------------------------------------------- 第3幕
  mem4: {
    lines: [
      ['text', 'グリモアの頁に、水面のような模様がゆれている。'],
      ['shiori', '見えた……。沈める図書館は、北の湖の底。むかし、賢者たちが一冊の本をほどいた場所。'],
      ['hero', '賢者？'],
      ['shiori', 'うん。……わたしも、そこにいた。ずっと、ずっと前に。'],
      ['hero', '行こう。忘れたままでいるより、きっといい。'],
      ['shiori', '……うん。あなたといっしょなら。'],
      ['text', 'ハンターギルドから「沈める図書館」へ行けるようになった。'],
    ],
  },
  libMeet: {
    lines: [
      ['guard', '器を持つ者よ。ここは、ほどかれた書の墓。'],
      ['guard', '頁の数を見せよ。その手にあるものは、奪ったものか。それとも、受けたものか。'],
      ['hero', '受けたものだ。ひとつ残らず。'],
      ['guard', 'ならば、技で示せ。'],
    ],
  },
  truth: {
    lines: [
      ['guard', '……よい。奪った技は、持ち主の手の中で錆びる。おまえの技は、どれも生きている。'],
      ['text', '石の書架が左右に開き、壁いちめんの碑文があらわれた。'],
      ['guard', '第零書は、あらゆる技の源にして、世界を書き換える災厄の技。ひとりが手にすれば、万人が手ぶらになる。世界は、それで一度滅びかけた。'],
      ['guard', '賢者たちにも、書を燃やすことはできなかった。ゆえに、ほどいた。万の頁に分け、万の人に渡した。だれもが少しずつ持てば、だれも独りじめできぬ。'],
      ['hero', 'それが、スキルブック……。じゃあ、第零書を元に戻すというのは。'],
      ['guard', '世界じゅうから、技を奪うということだ。'],
      ['shiori', '……思い出した。このグリモアは、第零書の表紙。中身をほどかれて、空っぽになった器。'],
      ['shiori', 'わたしは、さいごの頁にはさまれたしおり。だれも二度と開かないように、眠りつづけるはずだった。……わたしが、封印だったの。'],
      ['shiori', 'わたしが目を覚ましたから、教団は器を見つけた。ぜんぶ、わたしのせいで……。'],
      ['pope', 'いや、きみのおかげだよ、しおり。よくぞ器を、ここまで育ててくれた。'],
      ['text', '宙に、白い衣の影が浮かんでいた。'],
      ['pope', 'わたしはオルド。蒐集教団の教主。きみの師とは、むかし、ともに第零書を追った仲だ。'],
      ['pope', '彼は途中で引き返した。「技は分け合うものだ」とね。だから、最初に吸わせてもらった。'],
      ['hero', '師匠を、あんな目に……！'],
      ['pope', '持つ者と、持たざる者。この不公平を終わらせるには、すべてを一冊にして、わたしが配ればいい。さあ、きみの写した技も、返してもらおう。'],
      ['text', '光の奔流。グリモアの文字が頁からはがれ、吸いあげられていく！'],
      ['shiori', 'だめ……！ みんなの技が……！'],
      ['text', 'あとには、文字を失ったグリモアと、声を失ったしおりだけが残された。'],
      ['text', '写した本の力が、すべて奪われた。技もパラメタの書も、力を失っている。'],
    ],
  },
  // ---------------------------------------------------------------- 第4幕
  despair: {
    lines: [
      ['text', '町は静まりかえっていた。槌の音も、祈りの歌も、客を呼ぶ声も聞こえない。だれもが自分の技を忘れ、ぼんやりと立ちつくしている。'],
      ['hero', 'シオリ。……シオリ？'],
      ['text', 'しおりは、淡く光るだけで答えない。グリモアは、はじめて見つけた日のように、まっ白だ。'],
      ['hero', '……頁は消えた。でも、教わったことまで消えたわけじゃない。'],
      ['hero', '会いに行こう。技を渡してくれた、町のみんなに。'],
      ['text', '道具屋・武器防具屋・神殿・銀行・ハンターギルドを訪ねよう。'],
    ],
  },
  heartShop: {
    lines: [
      ['shop', 'おう……いらっしゃい、だったかな。値段をみんな忘れちまってな。いくらで売ればいいのか、さっぱりだ。'],
      ['shop', 'だが、ひとつだけ忘れてないことがある。品物ってのは、だれかの手に渡って、はじめて品物になるんだ。'],
      ['shop', 'だから、持ってけ。お代は、帰ってきてからでいい。'],
      ['hero', '本も、きっと同じですね。'],
      ['text', '「二段」の書の文字が、グリモアに戻ってきた！'],
    ],
  },
  heartSmith: {
    lines: [
      ['smith', '……打ち方を、すっかり忘れた。三十年やって、このざまだ。'],
      ['smith', 'だがな、なぜ打つのかは忘れちゃいない。おまえが、生きて帰ってくるためだ。'],
      ['smith', '手を見せてみろ。……ほら、剣だこは消えてないじゃないか。体が覚えてる。思い出せ。'],
      ['text', '剣の技の書と、剛力の書の文字が、グリモアに戻ってきた！'],
    ],
  },
  heartPriest: {
    lines: [
      ['priest', '祈りの言葉は、すべて失いました。……けれど、祈る心はここにあります。'],
      ['priest', 'お師匠さまは、よく話しておられましたよ。「あの子は読めないのではない。自分の余白を知っているだけだ」と。'],
      ['hero', '余白……。'],
      ['priest', '空いているからこそ、受け取れる。どうか、もう一度。'],
      ['text', '魔術の書と、叡智の書の文字が、グリモアに戻ってきた！'],
    ],
  },
  heartClerk: {
    lines: [
      ['clerk', '書類の読み方を、忘れてしまって……。だめですね、受付なのに。'],
      ['clerk', 'でも、あなたのことは覚えています。ランク E の、技のひとつもなかったころから、ずっと見ていましたから。'],
      ['clerk', 'だれかを守って帰ってくるたびに、少しずつ大きくなっていく背中を。'],
      ['text', '盾術の書と、堅守の書の文字が、グリモアに戻ってきた！'],
    ],
  },
  heartBanker: {
    lines: [
      ['banker', '数を、数えられなくなりました。金庫の中身が、多いのか少ないのかも分かりません。'],
      ['banker', 'ですが、借りだけは忘れません。この町がどれほど、あなたに助けられたか。'],
      ['banker', '信用とは、帳簿に書けぬもの。今こそ、お返しいたしましょう。'],
      ['text', '幸運の書の文字が、グリモアに戻ってきた！'],
    ],
  },
  rally: {
    lines: [
      ['text', '五つの光が、グリモアの上で重なった。'],
      ['shiori', '……きこえる。みんなの、声。'],
      ['hero', 'シオリ！'],
      ['shiori', '文字は吸われても、受け渡した気持ちは、ほどけないんだね。だから、もう一度写せた。'],
      ['shiori', '第零書には、これがない。ひとりで持つ本だから。'],
      ['shiori', 'オルドは「書の塔」にいる。偽の器に世界じゅうの技を詰めこんで、第零書を組み直そうとしてる。'],
      ['hero', '行こう。みんなの技を、返してもらいに。'],
      ['text', 'ハンターギルドから「書の塔」へ行けるようになった。これが最後の戦いになる。'],
    ],
  },
  popeMeet: {
    lines: [
      ['pope', '来たか。見たまえ。万の技が、いま一冊に戻る。'],
      ['hero', '偽の器に、詰めこんだだけだ。'],
      ['shiori', 'オルド。この本はね、だれも独りじめできないように、みんなでほどいたものなの。'],
      ['pope', 'みんな？ そのみんなが、わたしに何をくれた。技を持たずに生まれた子どもに、石のほかに何を投げた。'],
      ['hero', '……ここにも、持たずに生まれた者がいる。でも、投げられたのは、石だけじゃなかった。'],
      ['pope', 'ならば見せてもらおう。受け取ったという、その技を！'],
    ],
  },
  void: {
    lines: [
      ['pope', '終わりだ。第零書・全能の頁——「無」。'],
      ['text', 'すべての技が消えた。剣の重さも、呪文の響きも、何ひとつ思い出せない。'],
      ['pope', 'これが究極のひとつ。万の技は、すべてこの一頁に劣る。'],
      ['shiori', '……ひとつでは、ね。'],
      ['shiori', '思い出して。あなたが写したのは、技だけじゃないよ。'],
      ['text', 'グリモアの頁が、いっせいにめくれる。一冊、また一冊。写したすべての本が、たがいの名を呼びあう。'],
      ['shiori', 'ひびけ、万の技！'],
      ['text', '【共鳴】写したすべての本の技が、持ち歩く本や武器に関係なく使える！'],
      ['text', '[1]〜[5] で技、[G] で次の技の組に切り替わる。ちがう技を使うほど共鳴が高まり、与えるダメージが増えていく。'],
    ],
  },
  voices: {
    lines: [
      ['pope', 'なぜだ……なぜ押される！ たかが小技の寄せ集めに！'],
      ['smith', '打て！ そいつは、わしの槌だ！'],
      ['clerk', 'あなたなら、守れます！'],
      ['priest', '祈りは、届いております。'],
      ['banker', '利息をつけて、返しておやりなさい！'],
      ['shop', 'お代は、あとでいいからな！'],
      ['hero', 'ひとりで手に入れた技なんて、ひとつもない！'],
      ['text', '町の人たちの声が、グリモアに重なった。体力と MP が全回復した！'],
    ],
  },
  popeFall: {
    lines: [
      ['pope', '……空だ。万の技を集めて、わたしの中は、空のままだった。'],
      ['hero', '空なら、まだ書ける。'],
      ['pope', '……！'],
      ['shiori', '余白がなければ、何も書きこめないんだよ。'],
      ['text', '第零書がほどけていく。光の頁が塔の窓から、世界じゅうへ飛び去っていく。'],
      ['text', 'ひざをついたオルドの手もとに、一冊だけ本が残った。『剣技の書・初級』——だれもが最初に読む教本だ。'],
      ['pope', '……わたしにも、読めるだろうか。'],
      ['shiori', '読めなかったら、だれかに教えてもらえばいいよ。'],
    ],
  },
  // ---------------------------------------------------------------- 終章
  ending: {
    dark: true,
    lines: [
      ['text', '世界に、技が還っていく。槌の音が戻り、祈りの歌が戻り、市場の声が戻ってくる。'],
      ['text', 'グリモアの最後の頁に、ゆっくりと文字が浮かんだ。'],
      ['shiori', 'ねえ、題名が書いてある。……『第零書・アカシャ』。'],
      ['hero', 'まぼろしの、スキルブック……。'],
      ['shiori', 'でもね、中身は災厄の技じゃないよ。書庫で見つけた、最初の一冊。店主さんの本、親方の本、神官さんの本……。'],
      ['shiori', 'あなたが出会った技と、それを渡してくれた人の名前。ぜんぶ、書いてある。'],
      ['shiori', '世界を支配する本じゃなくて。これは、あなただけのスキルブック。'],
      ['hero', '……帰ろう。みんなのところへ。'],
    ],
  },
  epilogue: {
    lines: [
      ['text', 'わが家に、知らせが届いた。師匠が目を覚ましたのだ。'],
      ['master', '……長い夢を見ていた。おまえが、本を読んでいる夢だ。'],
      ['hero', '読めるようになったよ、師匠。'],
      ['master', '知っているとも。わしの書きつけを、読んだのだからな。'],
      ['master', 'オルドは、わしが途中で手を離してしまった友だ。……歩けるようになったら、会いに行くとしよう。'],
      ['text', 'グリモアをめくっていたシオリが、声をあげた。'],
      ['shiori', 'ねえ、見て。まだ白い頁があるよ！'],
      ['shiori', '世界には、まだだれも見つけていない「失われたスキルブック」が眠ってるんだって。'],
      ['hero', 'じゃあ、探しに行こうか。'],
      ['shiori', 'うん！ いっしょにね。'],
    ],
  },
  // ---------------------------------------------------------------- 物語ができる前のセーブ
  legacy: {
    lines: [
      ['text', 'わが家の本棚の奥で、何かが光っている。背表紙に何も書かれていない本だ。'],
      ['shiori', 'やっと見つけてくれた！ わたしはシオリ。この『白紙のグリモア』に宿る、しおりの精霊。'],
      ['shiori', 'あなたが集めてきた本は、ぜんぶこの本に写しておいたよ。'],
      ['shiori', 'どんな願いも叶えるという、まぼろしのスキルブック『第零書・アカシャ』。わたし、それを見つけなきゃいけない気がするの。'],
      ['shiori', '神殿で眠りつづけている、あなたの師匠を助けるためにも。いっしょに探そう！'],
      ['text', 'しおりの精霊シオリが仲間になった！ [T] キーで、次に何をするかをシオリに聞ける。'],
      ['text', '[B] キーで、これまでに写した本の「索引」を開ける。本を手放しても、索引の記録は消えない。'],
    ],
  },
  legacy2: {
    lines: [
      ['shiori', 'あなたの写した本を読んでいたら、いろいろ思い出したよ。スキルブックは、むかしは一冊の本だったの。だれかがほどいて、世界じゅうに散らした。'],
      ['shiori', 'その本を奪って回っている人たちがいる。蒐集教団。本から力を吸いとって、禁術の燃料にしてるの。'],
      ['shiori', '教団の大蒐集家グリーフが、古代遺跡の底で『まぼろしの本』を見つけたんだって。先を越されちゃう！'],
      ['hero', '遺跡の底へ急ごう。'],
    ],
  },
  legacy3: {
    lines: [
      ['text', '古代遺跡で手に入れた秘宝を、シオリがじっと見つめている。やがて秘宝は、星をちりばめた表紙の本に姿を変えた。'],
      ['shiori', '『第零書・アカシャ』……。ううん、ちがう。これ、写しだよ。だれかがまねて書いた、写本。ほんものじゃない。'],
      ['text', '写本から光が抜け、どこか遠くへ吸いあげられていく。'],
      ['shiori', '蒐集教団だ。本から力を奪って集めている人たち。写本は、世界じゅうの技を吸いあげるための、目印だったんだ！'],
    ],
  },
};

/** 物語ができる前のセーブで、見たことにする場面（legacy だけを、続きを始めたときに見せる） */
export const LEGACY_SEEN: string[] = ['opening', 'blank', 'awaken', 'meet', 'old'];
/** legacy2・legacy3 を見たら、見たことにする場面 */
export const LEGACY2_SKIP: SceneId[] = ['mem1', 'cult1', 'cult1win', 'mem2', 'officerMeet', 'officerWin'];
export const LEGACY3_SKIP: SceneId[] = [...LEGACY2_SKIP, 'mem3', 'griefMeet', 'griefWin', 'fake'];

/** 第4幕で会いに行く町の人と、会うと力が戻る本 */
export const HEARTS: { npc: 'shop' | 'smith' | 'priest' | 'clerk' | 'banker'; scene: SceneId; place: string }[] = [
  { npc: 'smith', scene: 'heartSmith', place: '武器防具屋' },
  { npc: 'priest', scene: 'heartPriest', place: '神殿' },
  { npc: 'clerk', scene: 'heartClerk', place: 'ハンターギルド' },
  { npc: 'shop', scene: 'heartShop', place: '道具屋' },
  { npc: 'banker', scene: 'heartBanker', place: '銀行' },
];

/** その本の力を取り戻す場面 */
function heartOf(bookId: string): SceneId {
  const b = bookById(bookId);
  if (b.tier === 4) return 'heartShop';
  const key = b.school ?? b.stat?.key;
  return key === 'sword' || key === 'atk' ? 'heartSmith' : key === 'magic' || key === 'mag' ? 'heartPriest' : key === 'shield' || key === 'def' ? 'heartClerk' : 'heartBanker';
}

/** 教主に力を奪われている本か（第4幕。町の人に会うと戻る） */
export const sealedBook = (d: SaveData, bookId: string) => d.seen.includes('truth') && !d.seen.includes(heartOf(bookId));
/** 教主に技を吸われ、シオリが声を失っている */
export const shioriSilent = (d: SaveData) => d.seen.includes('truth') && !d.seen.includes('rally');
/** 蒐集教団が各地のダンジョンをうろついている（第3幕から、物語が終わるまで） */
export const cultRoams = (d: SaveData) => d.seen.includes('drain') && !d.seen.includes('popeFall');

/** 白紙の本が目覚めた（本を写して技を覚えられる） */
export const canRead = (d: SaveData) => d.seen.includes('awaken');
/** 序章のあいだ（シオリと出会うまで） */
export const inPrologue = (d: SaveData) => !d.seen.includes('meet');

/** 町かわが家にいるときに、ひとりでに始まる場面（序章のあと。なければ null） */
export function townScene(d: SaveData): SceneId | null {
  const seen = (id: SceneId) => d.seen.includes(id);
  // 物語ができる前のセーブ：遺跡に入れるランクなのに、第1幕を見ていない
  if (d.rank >= RANK_B && !seen('officerWin')) return d.cleared ? 'legacy3' : 'legacy2';
  const n = d.codex.length;
  if (!seen('mem1') && d.conquered.includes('forest') && n >= MEM_BOOKS.mem1) return 'mem1';
  if (seen('mem1') && !seen('mem2') && seen('cult1win') && d.rank >= 2 && n >= MEM_BOOKS.mem2) return 'mem2';
  if (seen('officerWin') && !seen('mem3') && !d.cleared && d.rank >= RANK_B && n >= MEM_BOOKS.mem3) return 'mem3';
  if (seen('fake') && !seen('drain')) return 'drain';
  if (seen('drain') && !seen('mem4') && n >= MEM_BOOKS.mem4) return 'mem4';
  if (seen('truth') && !seen('despair')) return 'despair';
  if (seen('despair') && !seen('rally') && HEARTS.every((h) => seen(h.scene))) return 'rally';
  if (seen('ending') && !seen('epilogue')) return 'epilogue';
  return null;
}

/** いまの幕の題と、次にすること */
export function storyNow(d: SaveData): { chapter: string; goal: string } {
  if (inPrologue(d)) {
    const goal = canRead(d)
      ? '技を使って魔物を倒す'
      : d.seen.includes('blank')
        ? 'ギルドから「忘れられた書庫」へ向かい、奥の宝箱を開ける'
        : 'わが家にある師匠の本棚を調べる';
    return { chapter: '序章　白紙の本と最初の1ページ', goal };
  }
  const chapter = d.seen.includes('popeFall')
    ? '終章　最後の1ページ'
    : d.seen.includes('truth')
      ? '第4幕　集めた知恵の総力戦'
      : d.seen.includes('drain')
        ? '第3幕　沈める図書館の真実'
        : d.seen.includes('officerWin')
          ? '第2幕　共鳴するページと世界の異変'
          : '第1幕　失われた技を求めて';
  return { chapter, goal: nextStep(d).goal };
}

interface Step {
  /** 画面の左上に出す目的 */
  goal: string;
  /** シオリの助言 */
  advice: string;
  /** 行き先のダンジョン */
  target?: DungeonDef;
}

/** 物語を進めるための次の一歩 */
function nextStep(d: SaveData): Step {
  const seen = (id: SceneId) => d.seen.includes(id);
  const lack = (n: number) => n - d.codex.length;
  const howTo = 'ダンジョンの宝箱や道具屋で探したり、町の人の頼みごとをかなえたりしてみよう。';
  if (d.cleared) {
    if (!seen('drain')) return { goal: '町へ戻る', advice: '町のみんなが心配だよ。帰ろう！' };
    if (!seen('mem4')) {
      const n = Math.max(0, lack(MEM_BOOKS.mem4));
      return {
        goal: `写した本を ${MEM_BOOKS.mem4} 冊にする（あと ${n} 冊）`,
        advice: `「沈める図書館」がどこにあるのか、あと ${n} 冊写せば思い出せそう。${howTo}教団の人たちが各地のダンジョンをうろついているから、気をつけてね。`,
      };
    }
    if (!seen('truth')) {
      const lib = dungeonById(LIBRARY_ID)!;
      return { goal: `『${lib.name}』の奥へ行く`, advice: `ハンターギルドから『${lib.name}』へ行こう。いちばん奥で、何かが待ってる。……こわいけど、知らなきゃ。`, target: lib };
    }
    if (!seen('despair')) return { goal: '町へ戻る', advice: '' };
    if (!seen('rally')) {
      const rest = HEARTS.filter((h) => !seen(h.scene)).map((h) => h.place);
      return { goal: rest.length ? `町の人に会う（${rest.join('・')}）` : 'グリモアの光を見守る', advice: '' };
    }
    if (!seen('popeFall')) {
      const tower = dungeonById(TOWER_ID)!;
      return {
        goal: `『${tower.name}』で教主オルドを止める`,
        advice: `ハンターギルドから『${tower.name}』へ行こう。これが最後の戦い。写した本が多いほど、きっと力になるよ。いまは ${d.codex.length} 冊だね。`,
        target: tower,
      };
    }
    if (!seen('epilogue')) return { goal: 'わが家へ帰る', advice: '帰ろう。みんなが待ってる。' };
    const left = lack(BOOKS.length);
    return left > 0
      ? { goal: `まだ写していない本を集める（あと ${left} 冊）`, advice: `まだ写していない本が、あと ${left} 冊あるよ。のんびり集めていこう。「失われたスキルブック」のうわさも、そのうち聞けるかも。` }
      : { goal: '「失われたスキルブック」のうわさを待つ', advice: 'すごい、見つかっている本はぜんぶ写したね！ 「失われたスキルブック」のうわさが聞けるまで、のんびりしよう。' };
  }
  if (d.rank >= RANK_B) {
    if (!seen('mem3')) {
      const n = lack(MEM_BOOKS.mem3);
      return {
        goal: `写した本を ${MEM_BOOKS.mem3} 冊にする（あと ${Math.max(0, n)} 冊）`,
        advice: `古代遺跡の底には封印があるみたい。写した本があと ${n} 冊ふえれば、開け方を思い出せそう。${howTo}`,
      };
    }
    return {
      goal: `${RUINS.name}の最深部（地下${RUINS.depths.length}階）を目指す`,
      advice: `町の遺跡の入口から、${RUINS.name}へ行こう。いちばん奥の地下 ${RUINS.depths.length} 階に、グリーフがいるはず。しっかり準備してね。`,
      target: RUINS,
    };
  }
  const field = FIELD_DUNGEONS.find((x) => x.rank === d.rank && !d.conquered.includes(x.id));
  const toField = (x: DungeonDef): Step => ({
    goal: `『${x.name}』を踏破する`,
    advice: `ハンターギルドから『${x.name}』に行ってみよう。いちばん奥の地下 ${x.depths.length} 階にある踏破の宝箱を開ければ、昇格試験を受けられるようになるよ。`,
    target: x,
  });
  if (d.rank === 2) {
    const hideout = dungeonById(HIDEOUT_ID)!;
    if (seen('mem2') && !seen('officerWin')) {
      return {
        goal: `教団の隠れ家『${hideout.name}』へ乗りこむ`,
        advice: `ハンターギルドから『${hideout.name}』へ行こう。教団の人たちがたくさんいるはず。回復薬は足りてる？`,
        target: hideout,
      };
    }
    if (field) return toField(field);
    if (!seen('cult1win')) {
      const mine = dungeonById('mine')!;
      return {
        goal: `『${mine.name}』の奥をもう一度調べる`,
        advice: `『${mine.name}』のいちばん奥から、いやな気配がするの。もう一度、踏破の宝箱のところまで行ってみよう。`,
        target: mine,
      };
    }
    if (!seen('mem2')) {
      return {
        goal: `写した本を ${MEM_BOOKS.mem2} 冊にする（あと ${Math.max(0, lack(MEM_BOOKS.mem2))} 冊）`,
        advice: `教団の手がかりを、もう少しで思い出せそう。写した本を、あと ${Math.max(0, lack(MEM_BOOKS.mem2))} 冊ふやそう。${howTo}`,
      };
    }
  }
  if (field) return toField(field);
  const trial = trialFor(d.rank);
  return {
    goal: `昇格試験に合格して、ランク ${rankDef(d.rank + 1).name} になる`,
    advice: `ハンターギルドで昇格試験を受けられるよ。${trial?.trial ? `相手は${trial.trial.name}。しっかり準備してから挑もうね。` : ''}合格すれば、新しい場所へ行けるようになる。`,
    target: trial,
  };
}

/** シオリに「次は何をする？」と聞いたときの会話。where: いまいるダンジョンと階（町・わが家では null） */
export function shioriTalk(d: SaveData, where: { id: string; floor: number } | null, can: { levelUp: boolean; pray: boolean; request: boolean; fighting: boolean }): SceneDef {
  const step = nextStep(d);
  const lines: SceneDef['lines'] = [];
  if (shioriSilent(d)) return { lines: [['text', 'しおりは、淡く光るだけで答えない。'], ['hero', `……${step.goal}。いまは、それしかない。`]] };
  const here = where ? dungeonById(where.id) : undefined;
  if (can.fighting) {
    lines.push(['shiori', '話はあと！ まずは、この人たちを何とかしなきゃ！']);
  } else if (here && where && here.id === step.target?.id) {
    const left = here.depths.length - where.floor;
    const boss = here.trial ?? here.arena;
    lines.push([
      'shiori',
      left > 0
        ? `ここが目的の『${here.name}』だよ。いまは地下 ${where.floor} 階。いちばん奥まで、あと ${left} 階。下り階段を探そう！`
        : boss
          ? `${boss.name}を倒そう！`
          : here.final
            ? d.seen.includes('griefWin')
              ? 'グリーフはもういない。奥の箱を開けてみよう。'
              : 'ここがいちばん奥だよ。グリーフを止めよう！'
            : 'ここがいちばん奥だよ。どこかにある踏破の宝箱を開けよう！',
    ]);
  } else {
    lines.push(['shiori', step.advice]);
  }
  if (can.fighting) return { lines };
  if (d.cursed.length) lines.push(['shiori', `正体の分からない本を ${d.cursed.length} 冊持っているね。町の道具屋で鑑定してもらえば、写せるようになるよ。`]);
  if (can.request) lines.push(['shiori', '町の人の頼みごとを、かなえてあげられそうだよ。お店に寄ってみよう。']);
  if (can.levelUp) lines.push(['shiori', 'SP が余っているみたい。持ち歩いている本のレベルを上げられるよ。']);
  else if (can.pray) lines.push(['shiori', '経験がたまっているね。町の神殿で祈れば、SP を授かれるよ。']);
  return { lines };
}

/** 封印された階段を調べたとき */
export function sealTalk(d: SaveData): SceneDef {
  const n = MEM_BOOKS.mem3 - d.codex.length;
  return {
    lines: [
      ['text', '下り階段は、光る文字の壁に閉ざされている。'],
      ['shiori', n > 0 ? `もっとたくさんの技がひびきあわないと、開かないみたい。写した本が ${MEM_BOOKS.mem3} 冊あれば……。あと ${n} 冊だよ。` : 'もう少しで思い出せそうなの。いったん、町に戻ってみよう。'],
    ],
  };
}

/** 物語の進み具合で変わる、町の人のひとこと（なければ空） */
export function townLine(d: SaveData, npc: 'shop' | 'smith' | 'priest' | 'clerk' | 'banker'): string {
  const seen = (id: SceneId) => d.seen.includes(id);
  if (inPrologue(d)) return '';
  if (seen('epilogue')) {
    return {
      shop: '店主「値札を見るたび、ありがたくて泣けてくるぜ。お代？ もう、もらったさ。」',
      smith: '親方「忘れてみて分かった。技ってのは、ありがたいもんだ。」',
      priest: '神官「お師匠さまは、今朝も庭を歩いておられましたよ。」',
      clerk: '受付嬢「オルドという方が、教本を抱えて訪ねてこられました。読み方を教えてほしい、って。」',
      banker: '頭取「世界一の信用をお持ちの方に、当行からは何も申し上げることはございません。」',
    }[npc];
  }
  if (seen('rally')) {
    return {
      shop: '店主「お代は、帰ってきてからでいい。だから、帰ってこいよ。」',
      smith: '親方「思い出せた分で、打てるだけ打ってやる。行ってこい。」',
      priest: '神官「言葉はなくとも、祈っております。」',
      clerk: '受付嬢「書の塔は、ここから出発できます。……いってらっしゃい。」',
      banker: '頭取「貸しも借りも、どうかご無事で清算させてくださいませ。」',
    }[npc];
  }
  if (seen('drain')) {
    return {
      shop: '店主「売り物の本の字が、朝より薄くなってる気がするんだ……。」',
      smith: '親方「体が覚えてるぶんだけは、まだ打てる。だが、いつまでもつか。」',
      priest: '神官「同じ眠りにつく方が、ひとり、またひとりと。……どうか、お師匠さまを。」',
      clerk: '受付嬢「技を失ったハンターの方が増えています。頼れるのは、あなただけかもしれません。」',
      banker: '頭取「金勘定の技まで忘れてしまっては、商いになりません。笑いごとではございませんな。」',
    }[npc];
  }
  if (seen('officerWin')) {
    return {
      shop: '店主「遺跡のほうへ、黒い外套の連中が向かったって話だ。気をつけろよ。」',
      smith: '親方「遺跡の底へ行くなら、半端な装備じゃ帰ってこられんぞ。」',
      priest: '神官「お師匠さまが、うわごとで『それは写しだ』と……。何のことでしょう。」',
      clerk: '受付嬢「霧の谷の館の件、お見事でした。奪われた本は、持ち主のもとへお返ししています。」',
      banker: '頭取「大蒐集家グリーフ。かつては、当行いちばんのお客さまでした。」',
    }[npc];
  }
  if (seen('cult1win')) {
    return {
      shop: '店主「黒い外套の連中が、本を全部売れってしつこいんだ。断ったがな。」',
      smith: '親方「蒐集教団だと？ 人の技を横取りする連中に、打ってやる剣はねえ。」',
      priest: '神官「技を奪われた本は、祈りにも応えません。なんとむごいことを。」',
      clerk: '受付嬢「蒐集教団に本を奪われたという届け出が、増えているんです。」',
      banker: '頭取「本を担保に、という申し出が急に増えました。妙な話です。」',
    }[npc];
  }
  return '';
}

/** 索引に写した本の数と、本の総数 */
export function codexCount(d: SaveData): { n: number; all: number } {
  return { n: d.codex.length, all: BOOKS.length };
}
