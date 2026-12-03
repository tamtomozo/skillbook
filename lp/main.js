/**
 * Interactive behaviors, live Canvas demos, and JA/EN i18n for the LP.
 */
(() => {
  const Art = window.SkillbookArt;
  if (!Art) return;

  const LANG_KEY = 'skillbook-hunter-lang';
  const GITHUB_PAGES_URL = 'https://tamtomozo.github.io/skillbook/';

  const I18N = {
    ja: {
      pageTitle: '白紙のグリモアと消えたスキルブック | 見下ろし型アクションRPG',
      brand: '白紙のグリモア',
      'nav.story': '物語',
      'nav.system': 'システム',
      'nav.dungeons': 'ダンジョン',
      'nav.town': '町と育成',
      'nav.controls': 'あそび方',
      'cta.playShort': 'あそぶ',
      'cta.playNow': '今すぐ冒険をはじめる',
      'cta.explore': '📖 システムを見る',
      'hero.prehead': '「才能がない」と言われても、強くなることをあきらめないRPGファンへ',
      'hero.title': '白紙のグリモアと<wbr />消えたスキルブック',
      'hero.catch': 'どんな本も読めない。だから、どんな技でも使える。',
      'hero.deck':
        '技をひとつも覚えられない「スキルゼロ」の冒険者が手にしたのは、まっ白な一冊の本。<br />集めたスキルブックを書き写せば、その技はあなたのものになる。',
      'hero.lead':
        '生まれつきの力に頼らず、自分で技を集めて組み上げる成長の手応えを味わいたいあなたへ。<br />しおりの精霊シオリと共に、幻の書を追う冒険がブラウザですぐに始まります。',
      'hero.previewLabel': '武器の切り替えプレビュー:',
      'weapon.sword': '剣',
      'weapon.staff': '杖',
      'weapon.shield': '盾',
      'badge.free': 'インストール不要・無料プレイ',
      'badge.canvas': '画像/音声ファイル不使用のCanvas描画',
      'badge.story': '序章〜第4幕＋終章の長編ストーリー',
      'story.tag': 'STORY & WORLD',
      'story.title': '「スキルゼロ」から始まる、本をめぐる冒険',
      'story.desc':
        'スキルブックを読めば剣も魔法も使える世界で、ただひとり文字が頭に入らなかったあなた。<br />師匠を救うため、白紙のグリモアに技を「写し」、失われた書を巡る壮大な旅が始まる。',
      'story.p1Title': '白紙の本とシオリとの出会い',
      'story.p1Desc':
        '家の本棚の奥で見つけた白紙の本『白紙のグリモア』。<br />忘却の書庫で目覚めた力と、しおりの精霊「シオリ」を相棒にハンター生活が始まる。',
      'story.p2Title': '蒐集教団と、古代遺跡の最深部',
      'story.p2Desc':
        'スキルブックを独占しようとする「蒐集教団」の妨害を退け、ギルドランクを E → D → C → B へ。<br />地下10階の秘宝『ゼロの書・アカシャ』に迫る。',
      'story.p3Title': '沈める図書館、そして「共鳴」',
      'story.p3Desc':
        '明かされるゼロの書の真実と、本の力を奪う教主オルドの脅威。<br />町の人々との絆で力を取り戻し、写したすべての技が共鳴する最終決戦へ。',
      'scene.tab1': '序章: 白紙の本',
      'scene.tab2': '出会い: シオリ',
      'scene.tab3': '第1幕: 蒐集教団',
      'scene.tab4': '第4幕: 共鳴',
      'story.shioriTip':
        '冒険中に迷ったら [T] キーでいつでもシオリに相談できます。<br />次の目的や未鑑定の本、余っているSPも教えてくれます！',
      'sys.tag': 'GRIMOIRE & COMBAT',
      'sys.title': '3冊のスキルブックで戦うアクション',
      'sys.desc':
        '持ち歩けるスキルブックは3冊まで。<br />剣・魔法・盾の技書と、攻撃・魔力・防御・運を伸ばす能力書の組み合わせで自分だけのビルドを組もう。',
      'sys.triggerSkill': 'スキルを発動',
      'sys.caption': '武器と技の系統を切り替えてアクションを確認',
      'school.sword': '剣技の書',
      'school.magic': '魔術の書',
      'school.shield': '盾術の書',
      'school.twin': '二段技の書',
      'flow.1title': '1. 本を集める・鑑定する',
      'flow.1desc':
        '道具屋での購入やダンジョンの宝箱から「なぞの本」を入手。<br />道具屋で鑑定して正体を解き明かそう。',
      'flow.2title': '2. EXPをSPに変えて成長',
      'flow.2desc':
        '敵を倒して得た経験値を神殿でSPに変換。<br />本のレベルを上げるほど新しい技や高いステータスが解放される。',
      'flow.3title': '3. 3冊を自由に組み替え',
      'flow.3desc':
        '手持ちは最大3冊。<br />余った本はわが家の本棚にしまい、挑むダンジョンやボスに合わせていつでも入れ替え可能。',
      'flow.4title': '4. 予備動作を見切る駆け引き',
      'flow.4desc':
        '敵は予備動作のあとに攻撃！横へ避けるか、盾スタンや無敵突進で切り返すか、見下ろしならではの緊張感。',
      'dung.tag': 'DUNGEONS & BESTIARY',
      'dung.title': '自動生成ダンジョンと個性豊かな魔物たち',
      'dung.desc':
        '入るたびに地形が変わるダンジョンに挑み、鉱脈を掘り、鍵付き宝箱や最深部のボスを攻略して高いハンターランクを目指そう。',
      'dung.forestName': '森のどうくつ',
      'dung.forestMeta': '全3階・危険度 1〜3',
      'dung.forestDesc':
        '町はずれの森に口を開けた最初の冒険地。<br />スライムやコウモリが棲み、基礎を学ぶのに最適。',
      'dung.sewerName': '地下すいろ',
      'dung.sewerMeta': '全3階・危険度 3〜5',
      'dung.sewerDesc':
        '古い町の下に広がる石造りの水路。<br />スケルトンやゴーストが出現し、中級の書や魔法銀鉱が手に入る。',
      'dung.mineName': '火山のあな',
      'dung.mineMeta': '全4階・危険度 5〜8',
      'dung.mineDesc':
        '灼熱の坑道。<br />強力なゴーレムが竜炎石を守り、希少な「二段技の書」や上級の書が眠る。',
      'dung.ruinsName': '古いいせき',
      'dung.ruinsMeta': '全10階・危険度 7〜11',
      'dung.ruinsDesc':
        'まぼろしの本が眠ると伝わる古代遺跡。<br />討伐依頼の巨大ボスや地下10階の秘宝が待ち受ける。',
      'dung.storyLabel': 'さらに物語専用ダンジョン＆昇格試験も収録：',
      'dung.sd1': '📚 わすれられた書庫',
      'dung.sd2': '🏚️ きりの谷のやかた',
      'dung.sd3': '🌊 しずむ図書館',
      'dung.sd4': '🗼 書のとう',
      'dung.sd5': '📜 昇格試験（試練の岩屋・骸骨の聖堂・巨像の間）',
      'bestiary.title': '魔物とお宝',
      'mob.slime': 'スライム',
      'mob.slimeNote': 'ぷるぷる跳びかかる',
      'mob.bat': 'コウモリ',
      'mob.batNote': '素早い急降下攻撃',
      'mob.goblin': 'ゴブリン',
      'mob.goblinNote': '牙とこん棒の戦士',
      'mob.skeleton': 'スケルトン',
      'mob.skeletonNote': '青い炎を宿す剣士',
      'mob.ghost': 'ゴースト',
      'mob.ghostNote': '火の玉を放つ幽霊',
      'mob.golem': 'ゴーレム',
      'mob.golemNote': '結晶を纏う岩石の巨人',
      'mob.pope': '教主オルド',
      'mob.popeNote': '奪った本を従える黒幕',
      'mob.chest': '伝説の宝箱',
      'mob.chestNote': '希少な上級・二段の書',
      'town.tag': 'TOWN & CRAFTING',
      'town.title': '息づく町の暮らしと、奥深い育成要素',
      'town.desc': '朝焼け・夕暮れ・夜へと移り変わる町には、冒険を支えるお店や施設がそろっている。',
      'feat.smithTitle': '鍛冶 +10 ＆ 特殊装備作成',
      'feat.smithDesc':
        'ダンジョンで掘った鉄鉱石・魔法銀鉱・竜炎石で装備を最大+10まで強化。<br />魔物素材を集めれば「吸血の剣」「霊魂の杖」「巨像の盾」など特殊効果付きの装備も作成可能！',
      'feat.shopTitle': '鑑定 ＆ 日替わり割引セール',
      'feat.shopDesc':
        '未鑑定の本を鑑定し、不要な本やダブった「予備」を売却すれば使ったSPが全額還元。<br />日ごとに35%の確率で道具屋や鍛冶屋のセールも開催。',
      'feat.guildTitle': 'ハンターギルド ＆ 討伐依頼',
      'feat.guildDesc':
        '昇格試験を突破してランクアップ！ランクB以上では古代遺跡のランダム階に棲みつく強力ボスの「討伐依頼（バウンティ）」にも挑戦できる。',
      'feat.bankTitle': '銀行の利息 ＆ 町の人の頼みごと',
      'feat.bankDesc':
        '銀行にお金を預けるとダンジョンを1階降りるたびに2%の利息が発生。<br />町の人5人の頼みごとを叶えれば、特別なスキルブックのお礼と最終戦の援護も！',
      'feat.dayTitle': '町の1日とホタルの夜',
      'feat.dayDesc':
        'ゲーム内時間で朝・昼・夕方・夜が巡り、夜は街灯やお店の灯り、池のホタルが幻想的に輝く。<br />わが家のベッドで休めば全回復＆セーブ。',
      'feat.craftTitle': '座って回復 ＆ ゼロアセット技術',
      'feat.craftDesc':
        '[X] キーでどこでも座ってHP自然回復。<br />画像ファイルも音声ファイルも一切使わず、すべてCanvasパスとWebAudioシンセサイザーで軽快に動作！',
      'ctrl.title': '🎮 基本操作',
      'ctrl.move': '移動（Shift押下で向き固定ストレイフ）',
      'ctrl.atk': '通常攻撃（長押しで連続攻撃）',
      'ctrl.skill': 'セットしたスキル発動',
      'ctrl.act': '調べる・宝箱・鉱脈・階段・お店',
      'ctrl.menu': 'スキルブック / 索引 / 装備 / アイテム',
      'ctrl.sub': '回復薬 / エーテル / 座る回復 / シオリに相談',
      'spec.title': '📋 作品概要・動作環境',
      'spec.genreLabel': 'ジャンル',
      'spec.genreVal': '見下ろし型2DアクションRPG',
      'spec.platformLabel': '対応環境',
      'spec.platformVal': 'PCモダンブラウザ（Chrome / Edge / Firefox / Safari）',
      'spec.techLabel': '開発技術',
      'spec.langLabel': '対応言語',
      'spec.langVal': '日本語 / English（ゲーム内でリアルタイム切替）',
      'spec.saveLabel': 'セーブ方式',
      'spec.saveVal': 'ブラウザ自動保存（localStorage）',
      'spec.priceLabel': 'プレイ料金',
      'spec.priceVal': '完全無料・インストール不要',
      'final.title': 'まっ白な1ページに、あなたの技を刻もう。',
      'final.sub':
        'ダウンロード不要。<br />ブラウザを開いたその瞬間から、失われたスキルブックをめぐる冒険が始まります。',
      'footer.title': '白紙のグリモアと消えたスキルブック',
      'footer.credits': '企画・開発: タムゾウ ／ 開発パートナー: Claude, Gemini',
      'dev.who': 'タムゾウ',
      'dev.more': '続きを読む',
      'dev.less': '閉じる',
      'dev.storyK': '題名と物語',
      'dev.storyTx':
        'はじめは『スキルブックハンター』という名前で、本を集めて強くなるだけのゲームでした。作りはじめて6日目に、本が1冊もない序章から終章までの物語を足し、題名も『白紙のグリモアと失われた技書』に。そのあと子どもにも読めるよう、文章をやさしい言葉とひらがな中心に書きかえて、題名も今の『消えたスキルブック』になりました。',
      'dev.sysK': '3つの系統と予備動作',
      'dev.sysTx':
        '最初は弓と「窮地の書」もありましたが、剣・魔法・盾の3つにしぼりました。剣の技「斬鉄閃」は、まわりを回る剣を最大6本まで呼ぶ技（いまの「まわるけん」）に作り替え。敵は体当たりをやめて「構え → 攻撃 → すき」の順に動くようにし、こちらの攻撃やスキルにも予備動作をつけました。当たったときの文字も、攻撃の種類と強さで変わる「ズバッ！」「ドゴォン！」のような漫画の音です。',
      'dev.dungK': 'ダンジョンと魔物',
      'dev.dungTx':
        'ダンジョンは2日目に4つに増え、ハンターランクで挑める場所が決まるようになりました。魔物はスライム・コウモリ・ゴーストをかわいく、ゴブリン・スケルトン・ゴーレムをかっこよく描き直し、こちらに気づくと頭に「！」、見失うと「？」を出して近くの仲間にも知らせます。倒れたら所持金の半分を失って町に戻るルールは、前回のセーブからやりなおすゲームオーバーに変えました。',
      'dev.townK': '町のくらし',
      'dev.townTx':
        '町の1日は現実の12分で、夜明けの5時に日付が変わります。はじめは宿屋もありましたが、回復とセーブはわが家のベッドにまとめて、宿屋はなくしました。音はファイルを使わず WebAudio でその場で作っています。効果音と足音は暗く冷たい響きに作り直し、町の昼と夜のBGMだけは、おだやかなCメジャーの曲にしました。',
      'dev.ctrlK': '操作とチュートリアル',
      'dev.ctrlTx':
        'Shift を押しながら動くと、向き（攻撃やスキルの向きも）を変えずに平行移動できます。スキルや回復薬のアイコンはクリックでも使えるようにしました。最初の洞窟「わすれられた書庫」には、ゲームを止めて操作をひとつずつ教えるチュートリアルを入れています。英語版も、ゲームの中で切り替えられます。',
      'footer.top': 'トップへ戻る',
    },
    en: {
      pageTitle: 'The Blank Grimoire & the Lost Skillbooks | Top-Down Action RPG',
      brand: 'Blank Grimoire',
      'nav.story': 'Story',
      'nav.system': 'System',
      'nav.dungeons': 'Dungeons',
      'nav.town': 'Town & Craft',
      'nav.controls': 'Controls',
      'cta.playShort': 'Play',
      'cta.playNow': 'Start Adventure Now',
      'cta.explore': '📖 Explore Systems',
      'hero.prehead': 'For RPG fans who never gave up on getting stronger, even when told they had no talent',
      'hero.title': 'The Blank Grimoire &amp;<wbr /> the Lost Skillbooks',
      'hero.catch': 'You can’t read a single book. So you can use every skill.',
      'hero.deck':
        'A "Skill-Zero" adventurer who can’t learn a single art finds one pure-white book.<br />Transcribe the Skillbooks you gather, and their arts become yours.',
      'hero.lead':
        'For those who want to feel the thrill of growing stronger by collecting and combining skills, not relying on innate talent.<br />Your quest for the phantom tome with Shiori, the bookmark fairy, begins right in your browser.',
      'hero.previewLabel': 'Weapon Preview:',
      'weapon.sword': 'Sword',
      'weapon.staff': 'Staff',
      'weapon.shield': 'Shield',
      'badge.free': 'Free to Play · No Install',
      'badge.canvas': 'Zero Image/Audio Files (Pure Canvas & WebAudio)',
      'badge.story': '4-Act Story Campaign + Postgame',
      'story.tag': 'STORY & WORLD',
      'story.title': 'An Epic of Tomes Beginning from "Skill-Zero"',
      'story.desc':
        'In a world where reading a Skillbook grants swordsmanship and magic, you alone could never grasp the words. To break your Master’s curse, transcribe lost arts onto blank pages.',
      'story.p1Title': 'The Blank Tome & Meeting Shiori',
      'story.p1Desc':
        'Discover the Blank Grimoire hidden on your bookshelf. Awaken its power inside the Forgotten Archive and team up with Shiori, the bookmark fairy.',
      'story.p2Title': 'The Collectors & Ancient Ruins Depths',
      'story.p2Desc':
        'Fend off the Collectors hoarding all Skillbooks, climb Guild Ranks E → D → C → B, and reach the 10th basement floor for the Tome of Zero: Akasha.',
      'story.p3Title': 'The Sunken Library & "Resonance"',
      'story.p3Desc':
        'Uncover the truth behind the Tome of Zero and face Leader Ordo. Reclaim your strength through bonds with the townsfolk and unleash every transcribed skill at once.',
      'scene.tab1': 'Prologue: Blank Tome',
      'scene.tab2': 'Encounter: Shiori',
      'scene.tab3': 'Act I: Collectors',
      'scene.tab4': 'Act IV: Resonance',
      'story.shioriTip':
        'Lost in an adventure? Press [T] anytime to ask Shiori for your next objective, unidentified books, or unspent SP!',
      'sys.tag': 'GRIMOIRE & COMBAT',
      'sys.title': '3-Book Loadouts & Skill Combat',
      'sys.desc':
        'Carry up to 3 Skillbooks at once. Mix Sword, Magic, and Shield skill tomes with Stat books (ATK, MAG, DEF, LCK) to craft your own build.',
      'sys.triggerSkill': 'Cast Skill',
      'sys.caption': 'Switch weapon schools to preview live combat moves',
      'school.sword': 'Sword Tomes',
      'school.magic': 'Magic Tomes',
      'school.shield': 'Shield Tomes',
      'school.twin': 'Twin-Tier Tomes',
      'flow.1title': '1. Collect & Appraise Books',
      'flow.1desc':
        'Buy novice tomes or loot Mystery Books from dungeon chests, then appraise them at the Item Shop.',
      'flow.2title': '2. Convert EXP to SP',
      'flow.2desc':
        'Turn battle EXP into SP at the Temple to level up your books and unlock stronger active & passive skills.',
      'flow.3title': '3. Swap 3 Active Tomes',
      'flow.3desc':
        'Keep 3 books equipped in your satchel and store extras on your home bookshelf to adapt to any dungeon.',
      'flow.4title': '4. Read Enemy Windups',
      'flow.4desc':
        'Foes telegraph every attack with glowing windups. Sidestep, stun with a Shield Bash, or dash through!',
      'dung.tag': 'DUNGEONS & BESTIARY',
      'dung.title': 'Procedural Dungeons & Hand-Drawn Monsters',
      'dung.desc':
        'Explore freshly generated floors every run, mine ore veins, crack locked chests, and defeat bosses to climb the Hunter Ranks.',
      'dung.forestName': 'Forest Cavern',
      'dung.forestMeta': '3 Floors · Hazard 1–3',
      'dung.forestDesc':
        'A woodland cave just outside town. Home to Slimes and Bats—perfect for rookie adventurers.',
      'dung.sewerName': 'Underground Canal',
      'dung.sewerMeta': '3 Floors · Hazard 3–5',
      'dung.sewerDesc':
        'Stone waterways beneath the old town, prowled by Skeletons and Ghosts. Drops Adept books & Mithril.',
      'dung.mineName': 'Volcanic Mine',
      'dung.mineMeta': '4 Floors · Hazard 5–8',
      'dung.mineDesc':
        'Scorching tunnels guarded by Golems protecting Dragonfire Ore, Master tomes, and Twin-Tier books.',
      'dung.ruinsName': 'Ancient Ruins',
      'dung.ruinsMeta': '10 Floors · Hazard 7–11',
      'dung.ruinsDesc':
        'Deep ruins hiding the phantom tome, Guild Bounty bosses, and the legendary treasure on B10F.',
      'dung.storyLabel': 'Plus dedicated Story Dungeons & Promotion Trials:',
      'dung.sd1': '📚 Forgotten Archive',
      'dung.sd2': '🏚️ Misty Valley Manor',
      'dung.sd3': '🌊 Sunken Library',
      'dung.sd4': '🗼 Tower of Tomes',
      'dung.sd5': '📜 Rank Trials (Trial Grotto · Bone Sanctum · Hall of Giants)',
      'bestiary.title': 'Monsters & Treasures',
      'mob.slime': 'Slime',
      'mob.slimeNote': 'Bouncy lunge attacker',
      'mob.bat': 'Bat',
      'mob.batNote': 'Swift swooping diver',
      'mob.goblin': 'Goblin',
      'mob.goblinNote': 'Bandana & club brawler',
      'mob.skeleton': 'Skeleton',
      'mob.skeletonNote': 'Blue-eyed horned knight',
      'mob.ghost': 'Ghost',
      'mob.ghostNote': 'Fireball-casting spirit',
      'mob.golem': 'Golem',
      'mob.golemNote': 'Crystal-shouldered titan',
      'mob.pope': 'Leader Ordo',
      'mob.popeNote': 'Mastermind wielding stolen tomes',
      'mob.chest': 'Legend Chest',
      'mob.chestNote': 'Holds Master & Twin-Tier tomes',
      'town.tag': 'TOWN & CRAFTING',
      'town.title': 'A Living Town & Deep Progression Systems',
      'town.desc':
        'Experience dawn, dusk, and firefly-lit nights across town shops and facilities built to support your quest.',
      'feat.smithTitle': 'Forge +10 & Boss-Material Crafting',
      'feat.smithDesc':
        'Upgrade gear to +10 with Iron, Mithril, and Dragonfire Ore, or forge unique weapons like Vampiric Sword, Soul Staff, and Colossus Shield from monster drops.',
      'feat.shopTitle': 'Appraisal & Daily Rotating Sales',
      'feat.shopDesc':
        'Appraise Mystery Books and sell spare or active books with a 100% SP refund! Watch for daily 20–30% sales across town shops.',
      'feat.guildTitle': 'Hunter Guild Trials & Bounties',
      'feat.guildDesc':
        'Clear Promotion Trials to unlock deeper dungeons, and accept Rank B+ Bounty Hunts targeting roaming bosses inside the Ancient Ruins.',
      'feat.bankTitle': 'Bank Interest & Townspeople Requests',
      'feat.bankDesc':
        'Deposit gold to earn 2% interest every dungeon floor descended. Fulfill 5 townsfolk requests for bonus Skillbooks and final-battle support!',
      'feat.dayTitle': 'Day/Night Cycle & Firefly Nights',
      'feat.dayDesc':
        'Watch the town shift through sunrise, sunset, and lantern-lit nights with fireflies by the pond. Rest in your bed at home to heal & save.',
      'feat.craftTitle': 'Sit to Heal & Zero-Asset Engine',
      'feat.craftDesc':
        'Press [X] anywhere to sit and regenerate HP. Runs blazingly fast with zero external image or sound files—pure Canvas paths and WebAudio.',
      'ctrl.title': '🎮 Controls',
      'ctrl.move': 'Move (Hold Shift to strafe with locked facing)',
      'ctrl.atk': 'Normal Attack (Hold for continuous swings)',
      'ctrl.skill': 'Cast assigned hotbar skill',
      'ctrl.act': 'Inspect · Open Chest · Mine Ore · Stairs · Shops',
      'ctrl.menu': 'Skillbooks / Codex / Gear / Inventory',
      'ctrl.sub': 'Potion / Ether / Sit to Heal / Ask Shiori',
      'spec.title': '📋 Game Info & Specs',
      'spec.genreLabel': 'Genre',
      'spec.genreVal': 'Top-Down 2D Action RPG',
      'spec.platformLabel': 'Platform',
      'spec.platformVal': 'Modern PC Browsers (Chrome / Edge / Firefox / Safari)',
      'spec.techLabel': 'Tech Stack',
      'spec.langLabel': 'Languages',
      'spec.langVal': 'Japanese / English (Instant in-game toggle)',
      'spec.saveLabel': 'Save System',
      'spec.saveVal': 'Automatic Browser Save (localStorage)',
      'spec.priceLabel': 'Price',
      'spec.priceVal': '100% Free · No Download Required',
      'final.title': 'Inscribe Your Own Legend on the Blank Page.',
      'final.sub':
        'No downloads needed. Open your browser and embark on the quest for the Lost Skillbooks right now.',
      'footer.title': 'The Blank Grimoire & the Lost Skillbooks',
      'footer.credits': 'Design & Code: Tamuzou · Dev Partners: Claude, Gemini',
      'dev.who': 'Tamuzou',
      'dev.more': 'Read more',
      'dev.less': 'Show less',
      'dev.storyK': 'Title & story',
      'dev.storyTx':
        'It began as “Skillbook Hunter”, a game that was only about collecting books to grow stronger. On day six came a full story, from a prologue that starts without a single book through to the finale, along with a new title. Later all the text was rewritten in plain words a child could read, and the title became today’s “The Blank Grimoire & the Lost Skillbooks”.',
      'dev.sysK': 'Three schools & wind-ups',
      'dev.sysTx':
        'There used to be bows and a “Book of Last Stands” too, but it came down to three: sword, magic and shield. The sword skill “Iron-Cleaving Flash” was rebuilt into one that summons up to six blades circling you (today’s Orbiting Blades). Enemies stopped simply ramming you and now go wind-up → attack → opening, and your own attacks and skills got wind-ups too. Hits pop up as comic sound effects that change with the kind and strength of the attack.',
      'dev.dungK': 'Dungeons & monsters',
      'dev.dungTx':
        'On day two the dungeons grew to four, and your Hunter rank started deciding where you may go. Slimes, bats and ghosts were redrawn to be cute; goblins, skeletons and golems to be cool. When they spot you a “!” pops over their heads, a “?” when they lose you, and they alert allies nearby. Falling in battle used to cost half your gold and send you back to town; now it’s a Game Over and you retry from your last save.',
      'dev.townK': 'Life in town',
      'dev.townTx':
        'A day in town lasts 12 real minutes, and the date changes at 5 a.m. There was an inn at first, but healing and saving moved to the bed at home and the inn was removed. Every sound is made on the spot with WebAudio, without audio files. Effects and footsteps were remade with a dark, cold tone, while the town’s day and night music became a gentle piece in C major.',
      'dev.ctrlK': 'Controls & tutorial',
      'dev.ctrlTx':
        'Hold Shift while moving to strafe without turning, so your attacks and skills keep their direction too. Skill and potion icons can also be clicked. The first cave, the Forgotten Archive, has a tutorial that pauses the game to teach the controls one at a time. And the English version can be switched on right inside the game.',
      'footer.top': 'Back to Top',
    },
  };

  const SCENES = {
    blank: {
      sprite: 'hero',
      speaker: { ja: 'あなた', en: 'You' },
      text: {
        ja: '「どの本を読んでも技が使えなかった……。<br />でもこの白紙の本なら、スキルブックを写して自分の力にできる！」',
        en: '"I could never cast a single skill from any book... Yet with this Blank Grimoire, I can transcribe Skillbooks and make them my own!"',
      },
      meta: { ja: '序章 — わが家の本棚にて', en: 'Prologue — Your Bookshelf at Home' },
    },
    shiori: {
      sprite: 'shiori',
      speaker: { ja: 'シオリ（しおりの妖精）', en: 'Shiori (Bookmark Fairy)' },
      text: {
        ja: '「わたしは シオリ！ 白紙のグリモアに はさまっていた しおりの ようせいだよ。<br />いっしょに 消えた本を さがしにいこう！」',
        en: '"I’m Shiori! The bookmark fairy tucked inside the Blank Grimoire. Let’s go find the lost Skillbooks together!"',
      },
      meta: { ja: '序章 — わすれられた書庫より帰還後', en: 'Prologue — Returning from Forgotten Archive' },
    },
    cult: {
      sprite: 'cultist',
      speaker: { ja: '蒐集教団・団員', en: 'Collector Member' },
      text: {
        ja: '「その白い本……まさか、スキルゼロにだけ開くというグリモアか！ 教団の邪魔はさせんぞ！」',
        en: '"That white tome... Could it be the Grimoire that opens only for Skill-Zero?! We won’t let you interfere with the Collectors!"',
      },
      meta: { ja: '第1幕 — ダンジョン深部の待ち伏せ', en: 'Act I — Ambush in the Dungeon Depths' },
    },
    resonance: {
      sprite: 'pope',
      speaker: { ja: '教主オルド', en: 'Leader Ordo' },
      text: {
        ja: '「奪ったはずの力が、町の者たちの想いと共鳴しているだと……！？ ありえん、白紙の本がこれほどまでとは！」',
        en: '"The power I sealed away is resonating with the hearts of the townsfolk?! Impossible—how can a blank tome shine this bright?!"',
      },
      meta: { ja: '第4幕 — 書のとう 最上階', en: 'Act IV — Top of the Tower of Tomes' },
    },
  };

  const SCHOOLS = {
    sword: {
      wtype: 'sword',
      stance: { ja: '⚔️ 剣の構え（こうげき重視）', en: '⚔️ Sword Stance (ATK Focus)' },
      title: { ja: '剣技の書（初級・中級・上級）', en: 'Tome of the Sword (Novice / Adept / Master)' },
      desc: {
        ja: '剣を装備中のみ発動可能。<br />素早い連続斬り、貫通する斬撃波、無敵の突進斬り、必殺「千のやいば」で敵陣を切り裂く！',
        en: 'Usable with Swords equipped. Tear through foes with Swift Combo, piercing Blade Waves, invulnerable Dash Slash, and Thousand Blades!',
      },
      skills: [
        { icon: '💥', ja: 'つよい一げき', en: 'Power Slash', cost: 'MP 6 · 1s', jaDesc: '力をこめて前方を広くなぎ払う重い一撃。', enDesc: 'Wide, heavy sweeping strike ahead.' },
        { icon: '🌙', ja: 'つるぎの波', en: 'Blade Wave', cost: 'MP 12 · 1s', jaDesc: '敵を貫通してまっすぐ飛ぶ斬撃波を放つ。', enDesc: 'Launch a piercing slash wave straight ahead.' },
        { icon: '🏃', ja: 'とっしんぎり', en: 'Dash Slash', cost: 'MP 14 · 3s', jaDesc: '無敵状態で前へ突進し、すれ違った敵を斬る。', enDesc: 'Charge forward invulnerably, slicing enemies.' },
        { icon: '⚔️', ja: 'ひっさつ・千のやいば', en: 'Thousand Blades', cost: 'MP 40 · 14s', jaDesc: '1.5秒間、周囲の敵を無数の刃で斬り刻む奥義。', enDesc: 'Unleash a storm of blades around you for 1.5s.' },
      ],
    },
    magic: {
      wtype: 'staff',
      stance: { ja: '🔮 魔法の構え（まりょく重視）', en: '🔮 Magic Stance (MAG Focus)' },
      title: { ja: '魔術の書（初級・中級・上級）', en: 'Tome of Magic (Novice / Adept / Master)' },
      desc: {
        ja: '杖を装備中のみ発動可能。<br />遠距離の火球や連鎖する雷撃、氷結リング、さらにHP回復「ヒール」や3秒無敵の「まほうバリア」まで自在。',
        en: 'Usable with Staves equipped. Cast Fireballs, chaining Thunder, Frost Ring, Heal, and a 3-second Magic Barrier.',
      },
      skills: [
        { icon: '☄️', ja: '火の玉', en: 'Fireball', cost: 'MP 6 · 0.5s', jaDesc: '連射できる火球を正面へ撃ち出す基本魔法。', enDesc: 'Rapidly hurl fireballs in your facing direction.' },
        { icon: '🌩️', ja: 'サンダー', en: 'Thunder', cost: 'MP 18 · 1.5s', jaDesc: '最寄りの敵に落雷させ、最大2体まで連鎖。', enDesc: 'Strike nearest foe and chain up to 2 targets.' },
        { icon: '💚', ja: 'ヒール', en: 'Heal', cost: 'MP 20 · 3s', jaDesc: '魔力に応じてHPを回復する頼もしい回復術。', enDesc: 'Restore HP scaling with your MAG stat.' },
        { icon: '⛈️', ja: 'サンダーストーム', en: 'Thunderstorm', cost: 'MP 50 · 15s', jaDesc: '周囲すべての敵に強力な雷を落とす上級魔術。', enDesc: 'Call down mighty lightning on all nearby foes.' },
      ],
    },
    shield: {
      wtype: 'shield',
      stance: { ja: '🛡️ 盾の構え（ぼうぎょ重視）', en: '🛡️ Shield Stance (DEF Focus)' },
      title: { ja: '盾術の書（初級・中級・上級）', en: 'Tome of the Shield (Novice / Adept / Master)' },
      desc: {
        ja: '盾を装備中のみ発動可能。<br />防御力に応じて威力が上がる盾バッシュ、飛び道具を2倍で跳ね返す反射の盾、聖域回復など鉄壁の戦術！',
        en: 'Usable with Shields equipped. Bash & stun scaling with DEF, reflect enemy projectiles at 2x power, and drop Healing Circles.',
      },
      skills: [
        { icon: '🛡️', ja: 'たてアタック', en: 'Shield Bash', cost: 'MP 8 · 1.2s', jaDesc: '敵を吹き飛ばし1.5秒スタン。<br />防御力が高いほど強力。', enDesc: 'Knock foes back and stun for 1.5s (DEF scaling).' },
        { icon: '🪞', ja: 'はんしゃのたて', en: 'Reflect Shield', cost: 'MP 20 · 10s', jaDesc: '4秒間、敵の飛び道具を2倍の威力で跳ね返す。', enDesc: 'Reflect enemy projectiles at double power for 4s.' },
        { icon: '✨', ja: 'いやしのわ', en: 'Healing Circle', cost: 'MP 30 · 14s', jaDesc: '足元に6秒続く聖域を作り、HP回復＆敵を押し返す。', enDesc: 'Create a 6s sanctuary that heals and repels foes.' },
        { icon: '🌟', ja: 'むてきのたて', en: 'Invincible Aegis', cost: 'MP 40 · 16s', jaDesc: '2.5秒間すべての攻撃を防ぎ、最後に衝撃波を放つ。', enDesc: 'Block all hits for 2.5s, then unleash a shockwave.' },
      ],
    },
    twin: {
      wtype: 'sword',
      stance: { ja: '⚜️ 二段状態（ステータス +15%）', en: '⚜️ Twin Stance (Stats +15%)' },
      title: { ja: '二段技の書（危険度5以上の宝箱）', en: 'Twin-Tier Tomes (Hazard 5+ Chests)' },
      desc: {
        ja: '1段目の技でそのフロア中ずっと続く「状態」に入り、対応パラメータが+15%！さらに状態中だけ撃てる超強力な2段目の大技が何度でも使える。',
        en: 'Cast Stage 1 to enter a floor-long Stance (+15% stat), unlocking repeatable Stage 2 ultimates for the entire floor!',
      },
      skills: [
        { icon: '⚜️', ja: '剣気解放 → まわるけん', en: 'Sword Aura → Orbiting Blades', cost: 'ATK +15%', jaDesc: '周囲を回転して敵を切り裂く剣を最大6本まで召喚！', enDesc: 'Summon up to 6 orbiting blades that slice foes.' },
        { icon: '💠', ja: '魔力覚醒 → メテオ', en: 'Mana Surge → Meteor', cost: 'MAG +15%', jaDesc: '近くの敵3体に巨大な隕石を落とし吹き飛ばす！', enDesc: 'Drop blazing meteors onto 3 nearby enemies.' },
        { icon: '🔰', ja: '守護の誓い → さばきのたて', en: "Guardian's Oath → Judgment", cost: 'DEF +15%', jaDesc: '光の衝撃波で周囲の敵を一斉に2秒間スタン！', enDesc: 'Light shockwave stuns all nearby foes for 2s.' },
        { icon: '🌀', ja: '共鳴（最終戦限定）', en: 'Final Resonance', cost: 'ALL BOOKS', jaDesc: '写したすべての本の技を武器を問わず切り替え使用可能に！', enDesc: 'Wield every transcribed skill regardless of weapon!' },
      ],
    },
  };

  let currentLang = detectInitialLang();
  let heroWeapon = 'sword';
  let heroPulse = 0;
  let currentScene = 'blank';
  let currentSchool = 'sword';
  let combatBurst = 0;
  let combatBurstType = 'sword';

  function detectInitialLang() {
    try {
      const p = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
      if (p === 'ja' || p === 'en') return p;
    } catch {}
    try {
      const s = localStorage.getItem(LANG_KEY);
      if (s === 'ja' || s === 'en') return s;
    } catch {}
    const nav = navigator.language || '';
    return /^en\b/i.test(nav) ? 'en' : 'ja';
  }

  function resolvePlayUrl(lang) {
    const isLocalVite =
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
      window.location.port === '5173';
    const base = isLocalVite ? '../' : GITHUB_PAGES_URL;
    return lang === 'en' ? `${base}?lang=en` : base;
  }

  function applyLang(lang) {
    currentLang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {}
    document.documentElement.lang = lang;
    const dict = I18N[lang];
    document.title = dict.pageTitle;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && dict[key] !== undefined) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key && dict[key] !== undefined) el.innerHTML = dict[key];
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('on', btn.getAttribute('data-lang') === lang);
    });

    const playHref = resolvePlayUrl(lang);
    document.querySelectorAll('.play-link').forEach((a) => {
      a.setAttribute('href', playHref);
    });

    renderScene(currentScene);
    renderSchool(currentSchool);
    fitDevTalk();
  }

  // ------------------------------------------------------------------ Scene Dialogue

  function renderScene(id) {
    currentScene = id;
    const sc = SCENES[id] || SCENES.blank;
    document.getElementById('talk-speaker').textContent = sc.speaker[currentLang];
    document.getElementById('talk-text').innerHTML = sc.text[currentLang];
    document.getElementById('talk-meta').textContent = sc.meta[currentLang];
    document.querySelectorAll('.talk-tab').forEach((btn) => {
      const active = btn.getAttribute('data-scene') === id;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  // ------------------------------------------------------------------ School Details

  function renderSchool(id) {
    currentSchool = id;
    const sc = SCHOOLS[id] || SCHOOLS.sword;
    document.getElementById('demo-stance').textContent = sc.stance[currentLang];
    const container = document.getElementById('school-details');
    container.innerHTML = `
      <div class="school-header">
        <h3>${sc.title[currentLang]}</h3>
        <p>${sc.desc[currentLang]}</p>
      </div>
      <div class="skill-cards">
        ${sc.skills
          .map(
            (s) => `
          <div class="skill-card">
            <div class="skill-card-top">
              <span class="skill-card-name">${s.icon} ${s[currentLang]}</span>
              <span class="skill-card-cost">${s.cost}</span>
            </div>
            <p>${currentLang === 'en' ? s.enDesc : s.jaDesc}</p>
          </div>`
          )
          .join('')}
      </div>
    `;
    document.querySelectorAll('.school-tab').forEach((btn) => {
      const active = btn.getAttribute('data-school') === id;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function triggerCombatDemo() {
    combatBurst = 1;
    combatBurstType = currentSchool;
  }

  // ------------------------------------------------------------------ Canvas Visibility Helper

  const visibleMap = new WeakMap();
  const visObserver = new IntersectionObserver(
    (entries) => {
      for (const e of entries) visibleMap.set(e.target, e.isIntersecting);
    },
    { threshold: 0.05 }
  );

  function watchVisibility(el) {
    visibleMap.set(el, true);
    visObserver.observe(el);
  }

  function prepCanvas(cv, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.floor(cssW * dpr);
    const ph = Math.floor(cssH * dpr);
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  // ------------------------------------------------------------------ Hero Canvas Loop

  const heroCanvas = document.getElementById('hero-canvas');
  const portraitCanvas = document.getElementById('portrait-canvas');
  const combatCanvas = document.getElementById('combat-canvas');
  const ctaCanvas = document.getElementById('cta-grimoire');
  const spriteCanvases = [...document.querySelectorAll('.sprite-cv')];

  [heroCanvas, portraitCanvas, combatCanvas, ctaCanvas, ...spriteCanvases].forEach((el) => {
    if (el) watchVisibility(el);
  });

  function drawHeroStage(t) {
    if (!heroCanvas || !visibleMap.get(heroCanvas)) return;
    const w = heroCanvas.clientWidth || 960;
    const h = heroCanvas.clientHeight || 640;
    const ctx = prepCanvas(heroCanvas, w, h);

    Art.drawNightBackdrop(ctx, w, h, t, true);

    const stageY = Math.min(h - 32, h * 0.86);
    const scale = Math.max(1.75, Math.min(2.65, h / 260));

    const pool = ctx.createRadialGradient(w / 2, stageY + 6, 8, w / 2, stageY + 6, 150);
    pool.addColorStop(0, 'rgba(255, 232, 160, 0.25)');
    pool.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(w / 2 - 160, stageY - 34, 320, 80);

    const auraColors = { sword: '#ff7a50', staff: '#8fd8ff', shield: '#ffd860' };
    const attackProg = heroPulse > 0 ? 1 - heroPulse : -1;

    ctx.save();
    ctx.translate(w / 2 - 72, stageY);
    ctx.scale(scale, scale);
    Art.drawHunter(ctx, 0, 0, {
      facing: 1,
      dir: 'down',
      walk: 0,
      moving: false,
      attack: attackProg,
      time: t,
      wtype: heroWeapon,
      auraColor: heroPulse > 0 ? auraColors[heroWeapon] : null,
    });
    ctx.restore();

    Art.drawBlankGrimoire(ctx, w / 2, stageY - 32, t, scale * 0.45);

    ctx.save();
    ctx.translate(w / 2 + 72, stageY - 40);
    ctx.scale(scale, scale);
    Art.drawShiori(ctx, 0, 0, t, -1, false);
    ctx.restore();
  }

  function drawPortrait(t) {
    if (!portraitCanvas || !visibleMap.get(portraitCanvas)) return;
    const ctx = prepCanvas(portraitCanvas, 112, 112);
    ctx.clearRect(0, 0, 112, 112);
    const sc = SCENES[currentScene] || SCENES.blank;
    ctx.save();
    if (sc.sprite === 'hero') {
      ctx.translate(56, 98);
      ctx.scale(2.1, 2.1);
      Art.drawHunter(ctx, 0, 0, { dir: 'down', time: t, wtype: 'sword' });
    } else if (sc.sprite === 'shiori') {
      ctx.translate(56, 62);
      ctx.scale(2.7, 2.7);
      Art.drawShiori(ctx, 0, 0, t, 1, false);
    } else if (sc.sprite === 'cultist') {
      ctx.translate(56, 96);
      ctx.scale(2.1, 2.1);
      Art.drawCultist(ctx, 0, 0, t, 'officer');
    } else {
      ctx.translate(56, 96);
      ctx.scale(2.0, 2.0);
      Art.drawCultist(ctx, 0, 0, t, 'pope');
    }
    ctx.restore();
  }

  function drawCombatDemo(t) {
    if (!combatCanvas || !visibleMap.get(combatCanvas)) return;
    const w = 440;
    const h = 260;
    const ctx = prepCanvas(combatCanvas, w, h);

    // Stone dungeon floor
    ctx.fillStyle = '#181424';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Torch glow in corners
    Art.glow(ctx, 44, 34, 90, '#ffb050', 0.2 + Math.sin(t * 7) * 0.04);
    Art.glow(ctx, w - 44, 34, 90, '#80b0ff', 0.16 + Math.cos(t * 5) * 0.03);

    const sc = SCHOOLS[currentSchool] || SCHOOLS.sword;
    const hx = 130;
    const hy = 178;
    const ex = 315;
    const ey = 176;

    const k = combatBurst > 0 ? 1 - combatBurst : -1;
    const auraMap = { sword: '#ff7a50', magic: '#70b8ff', shield: '#ffe070', twin: '#ff90e0' };

    // Twin-tier orbiting blades
    if (currentSchool === 'twin') {
      for (let i = 0; i < 3; i++) {
        const a = t * 3.4 + (i * Math.PI * 2) / 3;
        const bx = hx + Math.cos(a) * 58;
        const by = hy - 34 + Math.sin(a) * 26;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = '#d8f0ff';
        ctx.beginPath();
        ctx.moveTo(-2, 8);
        ctx.lineTo(0, -10);
        ctx.lineTo(2, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Hero & Shiori
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(2.15, 2.15);
    Art.drawHunter(ctx, 0, 0, {
      facing: 1,
      dir: 'side',
      moving: combatBurst <= 0,
      walk: t * 5,
      attack: k,
      time: t,
      wtype: sc.wtype,
      auraColor: auraMap[currentSchool],
    });
    ctx.restore();

    ctx.save();
    ctx.translate(hx - 48, hy - 56);
    ctx.scale(1.85, 1.85);
    Art.drawShiori(ctx, 0, 0, t, 1, false);
    ctx.restore();

    // Target monster
    ctx.save();
    ctx.translate(ex + (combatBurst > 0.3 && combatBurst < 0.7 ? 10 : 0), ey);
    ctx.scale(2.2, 2.2);
    if (currentSchool === 'magic') Art.drawGhost(ctx, 0, 0, t);
    else if (currentSchool === 'shield') Art.drawSkeleton(ctx, 0, 0, t);
    else if (currentSchool === 'twin') Art.drawGolem(ctx, 0, 0, t);
    else Art.drawSlime(ctx, 0, 0, t);
    ctx.restore();

    // Skill VFX burst
    if (combatBurst > 0) {
      const p = 1 - combatBurst;
      if (combatBurstType === 'sword' || combatBurstType === 'twin') {
        const wx = hx + 30 + p * 170;
        Art.glow(ctx, wx, hy - 36, 36, '#ffd870', 0.7 * combatBurst);
        ctx.strokeStyle = `rgba(255, 240, 170, ${combatBurst.toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(wx - 12, hy - 36, 26, -0.9, 0.9);
        ctx.stroke();
      }
      if (combatBurstType === 'magic' || combatBurstType === 'twin') {
        const fx = hx + 25 + p * 175;
        const fy = combatBurstType === 'twin' ? ey - 160 + p * 140 : hy - 38;
        Art.glow(ctx, fx, fy, 34, '#ff7a30', 0.85 * combatBurst);
        ctx.fillStyle = '#fff0a0';
        Art.circlePath(ctx, fx, fy, 9);
        ctx.fill();
      }
      if (combatBurstType === 'shield') {
        const r = 18 + p * 145;
        ctx.strokeStyle = `rgba(255, 232, 130, ${combatBurst.toFixed(2)})`;
        ctx.lineWidth = 4;
        Art.circlePath(ctx, hx + 16, hy - 32, r);
        ctx.stroke();
      }

      // Comic onomatopoeia floating text (faithful to commit 6266885!)
      if (p > 0.35) {
        ctx.save();
        ctx.font = 'bold 20px "DotGothic16", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd84a';
        ctx.strokeStyle = '#2a1204';
        ctx.lineWidth = 4;
        const label =
          combatBurstType === 'magic'
            ? currentLang === 'en' ? 'BOOM!' : 'ドゴォッ！'
            : combatBurstType === 'shield'
              ? currentLang === 'en' ? 'BASH!' : 'ガキィン！'
              : combatBurstType === 'twin'
                ? currentLang === 'en' ? 'CRIT! 148' : '会心！ 148'
                : currentLang === 'en' ? 'SLASH!' : 'ズバッ！';
        const ly = ey - 85 - (p - 0.35) * 32;
        ctx.strokeText(label, ex, ly);
        ctx.fillText(label, ex, ly);
        ctx.restore();
      }
    }
  }

  function drawBestiary(t) {
    for (const cv of spriteCanvases) {
      if (!visibleMap.get(cv)) continue;
      const ctx = prepCanvas(cv, 110, 96);
      ctx.clearRect(0, 0, 110, 96);
      const kind = cv.getAttribute('data-sprite');
      ctx.save();
      ctx.translate(55, 80);
      ctx.scale(1.85, 1.85);
      if (kind === 'slime') Art.drawSlime(ctx, 0, 0, t);
      else if (kind === 'bat') Art.drawBat(ctx, 0, 0, t);
      else if (kind === 'goblin') Art.drawGoblin(ctx, 0, 0, t);
      else if (kind === 'skeleton') Art.drawSkeleton(ctx, 0, 0, t);
      else if (kind === 'ghost') Art.drawGhost(ctx, 0, 0, t);
      else if (kind === 'golem') {
        ctx.scale(0.85, 0.85);
        Art.drawGolem(ctx, 0, 0, t);
      } else if (kind === 'pope') Art.drawCultist(ctx, 0, 0, t, 'pope');
      else if (kind === 'chest') Art.drawChest(ctx, 0, -2, 'legend', false, t);
      ctx.restore();
    }
  }

  function drawCtaGrimoire(t) {
    if (!ctaCanvas || !visibleMap.get(ctaCanvas)) return;
    const ctx = prepCanvas(ctaCanvas, 120, 90);
    ctx.clearRect(0, 0, 120, 90);
    Art.drawBlankGrimoire(ctx, 60, 46, t, 1.35);
  }

  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const t = now / 1000;

    if (heroPulse > 0) heroPulse = Math.max(0, heroPulse - dt * 1.9);
    if (combatBurst > 0) combatBurst = Math.max(0, combatBurst - dt * 1.4);

    drawHeroStage(t);
    drawPortrait(t);
    drawCombatDemo(t);
    drawBestiary(t);
    drawCtaGrimoire(t);

    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ Event Bindings

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLang(btn.getAttribute('data-lang') === 'en' ? 'en' : 'ja');
    });
  });

  document.querySelectorAll('[data-hero-weapon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      heroWeapon = btn.getAttribute('data-hero-weapon') || 'sword';
      heroPulse = 1;
      document.querySelectorAll('[data-hero-weapon]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('on', active);
        b.setAttribute('aria-selected', String(active));
      });
    });
  });

  document.querySelectorAll('.talk-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderScene(btn.getAttribute('data-scene') || 'blank');
    });
  });

  document.querySelectorAll('.school-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderSchool(btn.getAttribute('data-school') || 'sword');
      triggerCombatDemo();
    });
  });

  document.getElementById('demo-trigger-btn')?.addEventListener('click', triggerCombatDemo);

  const navToggle = document.querySelector('.nav-toggle');
  const siteNav = document.querySelector('.site-nav');
  navToggle?.addEventListener('click', () => {
    const open = siteNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  siteNav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('open');
      navToggle?.setAttribute('aria-expanded', 'false');
    });
  });

  // Scroll reveal
  const revealObs = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          revealObs.unobserve(e.target);
        }
      }
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

  // ------------------------------------------------------------------ Dev Talk（開発こぼれ話）
  // 吹き出しの本文を1行にたたみ、「続きを読む」で全文を出す。
  // 1行に収まる吹き出し（広い画面や短い文）には「続きを読む」を出さない。

  const devBubbles = Array.from(document.querySelectorAll('.dt-bubble'));
  devBubbles.forEach((bb) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dt-more';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML =
      '<span class="m" data-i18n="dev.more">続きを読む</span><span class="c" data-i18n="dev.less">閉じる</span>';
    btn.addEventListener('click', () => {
      const open = bb.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      if (!open) fitDevTalk();
    });
    bb.appendChild(btn);
    bb.classList.add('fold');
  });

  function fitDevTalk() {
    devBubbles.forEach((bb) => {
      if (bb.classList.contains('open')) return;
      const tx = bb.querySelector('.dt-tx');
      bb.querySelector('.dt-more').hidden = tx.scrollHeight <= tx.clientHeight + 1;
    });
  }

  let devFitTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(devFitTimer);
    devFitTimer = setTimeout(fitDevTalk, 150);
  });
  document.fonts?.ready.then(fitDevTalk);

  // Init
  applyLang(currentLang);
  requestAnimationFrame(loop);
})();
