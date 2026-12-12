"""Romaji cho Kanji seed (79 chu: N5 31 + N4-N1 moi cap 12).

Sua loi: nut "Hien Romaji" o tab Kanji (Nang cao) khong hien gi vi
bang kanji chua co truong romaji. Du lieu o day cap cho 3 cot moi:
onyomi_romaji, kunyomi_romaji, example_romaji.

Khoa: (level, character) -> (onyomi_romaji, kunyomi_romaji,
example_romaji). Romaji Hepburn, nguyen am dai viet "ou"/"uu" nhu
phan con lai cua du an; tro tu は/へ/を trong cau vi du doc wa/e/o.
Am Kun trong (chu khong co am Kun chuan) de chuoi rong -> seed luu
NULL, giao dien hien "—".
"""

KANJI_ROMAJI = {
    # ---------------- N5 (31)
    ("N5", "日"): ("nichi / jitsu", "hi / ka", "Kyou wa nichiyoubi desu."),
    ("N5", "月"): ("getsu / gatsu", "tsuki", "Getsuyoubi wa gakkou ni ikimasu."),
    ("N5", "火"): ("ka", "hi", "Kayoubi ni nihongo o benkyou shimasu."),
    ("N5", "水"): ("sui", "mizu", "Mizu o nomimasu."),
    ("N5", "木"): ("moku / boku", "ki", "Ki no shita de yasumimasu."),
    ("N5", "金"): ("kin / kon", "kane", "Okane ga arimasen."),
    ("N5", "土"): ("do / to", "tsuchi", "Doyoubi wa yasumi desu."),
    ("N5", "山"): ("san", "yama", "Ano yama wa takai desu."),
    ("N5", "川"): ("sen", "kawa", "Kawa de sakana o tsurimasu."),
    ("N5", "田"): ("den", "ta", "Tanbo ni mizu ga arimasu."),
    ("N5", "人"): ("jin / nin", "hito", "Ano hito wa dare desu ka."),
    ("N5", "口"): ("kou / ku", "kuchi", "Kuchi o akete kudasai."),
    ("N5", "手"): ("shu", "te", "Te o araimasu."),
    ("N5", "目"): ("moku", "me", "Me ga itai desu."),
    ("N5", "耳"): ("ji", "mimi", "Mimi ga kikoemasen."),
    ("N5", "足"): ("soku", "ashi", "Ashi ga itai desu."),
    ("N5", "車"): ("sha", "kuruma", "Chichi no kuruma wa atarashii desu."),
    ("N5", "電"): ("den", "", "Densha de gakkou ni ikimasu."),
    ("N5", "上"): ("jou", "ue", "Hon wa tsukue no ue ni arimasu."),
    ("N5", "下"): ("ka / ge", "shita", "Neko wa tsukue no shita ni imasu."),
    ("N5", "中"): ("chuu", "naka", "Heya no naka ni dare mo imasen."),
    ("N5", "大"): ("dai / tai", "oo", "Kono ie wa ookii desu."),
    ("N5", "小"): ("shou", "chiisai / ko", "Kono heya wa chiisai desu."),
    ("N5", "今"): ("kon", "ima", "Ima, nanji desu ka."),
    ("N5", "新"): ("shin", "atarashii", "Atarashii hon o kaimashita."),
    ("N5", "古"): ("ko", "furui", "Kono ie wa furui desu."),
    ("N5", "時"): ("ji", "toki", "Jikan ga arimasen."),
    ("N5", "分"): ("bun / fun", "wakeru", "Gofun matte kudasai."),
    ("N5", "年"): ("nen", "toshi", "Maitoshi, sakura o mimasu."),
    ("N5", "前"): ("zen", "mae", "Eki no mae ni mise ga arimasu."),
    ("N5", "後"): ("go / kou", "ushiro / ato", "Ushiro ni kuruma ga arimasu."),
    # ---------------- N4 (12)
    ("N4", "会"): ("kai", "au", "Ashita, tomodachi ni aimasu."),
    ("N4", "社"): ("sha", "yashiro", "Chichi wa kaisha de hataraite imasu."),
    ("N4", "員"): ("in", "", "Kare wa ten'in desu."),
    ("N4", "族"): ("zoku", "", "Kazoku to ryokou ni ikimasu."),
    ("N4", "親"): ("shin", "oya / shitashii", "Oya ni tegami o kakimashita."),
    ("N4", "友"): ("yuu", "tomo", "Tomodachi to eiga o mimashita."),
    ("N4", "校"): ("kou", "", "Gakkou wa eki no chikaku desu."),
    ("N4", "教"): ("kyou", "oshieru", "Sensei ga nihongo o oshiemasu."),
    ("N4", "語"): ("go", "kataru", "Nihongo o benkyou shite imasu."),
    ("N4", "帰"): ("ki", "kaeru", "Rokuji ni ie ni kaerimasu."),
    ("N4", "始"): ("shi", "hajimeru", "Jugyou ga hajimarimashita."),
    ("N4", "終"): ("shuu", "owaru", "Shigoto ga owarimashita."),
    # ---------------- N3 (12)
    ("N3", "影"): ("ei", "kage", "Ki no kage de yasumimasu."),
    ("N3", "響"): ("kyou", "hibiku", "Oto ga yama ni hibikimashita."),
    ("N3", "増"): ("zou", "fueru", "Jinkou ga fuete imasu."),
    ("N3", "減"): ("gen", "heru", "Taijuu ga sukoshi herimashita."),
    ("N3", "環"): ("kan", "", "Kankyou o mamorimashou."),
    ("N3", "境"): ("kyou / kei", "sakai", "Kokkyou o koemashita."),
    ("N3", "技"): ("gi", "waza", "Atarashii gijutsu o manabimasu."),
    ("N3", "術"): ("jutsu", "", "Shujutsu wa seikou shimashita."),
    ("N3", "情"): ("jou / sei", "nasake", "Jouhou o atsumete imasu."),
    ("N3", "報"): ("hou", "mukuiru", "Tenki yohou o mimashita."),
    ("N3", "協"): ("kyou", "", "Kyouryoku shite shigoto o susumemasu."),
    ("N3", "努"): ("do", "tsutomeru", "Doryoku o tsuzukete imasu."),
    # ---------------- N2 (12)
    ("N2", "効"): ("kou", "kiku", "Kono kusuri wa yoku kikimasu."),
    ("N2", "率"): ("ritsu / sotsu", "hikiiru", "Seikouritsu ga agarimashita."),
    ("N2", "負"): ("fu", "makeru / ou", "Shiai ni makete shimaimashita."),
    ("N2", "担"): ("tan", "ninau", "Sekinin o ninaimasu."),
    ("N2", "策"): ("saku", "", "Taisaku o kangaete imasu."),
    ("N2", "制"): ("sei", "", "Atarashii seido ga hajimarimashita."),
    ("N2", "度"): ("do", "tabi", "Mou ichido kiite kudasai."),
    ("N2", "契"): ("kei", "chigiru", "Keiyaku o musubimashita."),
    ("N2", "約"): ("yaku", "", "Yoyaku o shimashita."),
    ("N2", "雇"): ("ko", "yatou", "Atarashii hito o yatoimashita."),
    ("N2", "需"): ("ju", "", "Juyou ga takamatte imasu."),
    ("N2", "給"): ("kyuu", "", "Mizu o kyoukyuu shimasu."),
    # ---------------- N1 (12)
    ("N1", "概"): ("gai", "", "Gaiyou o setsumei shimasu."),
    ("N1", "念"): ("nen", "", "Nen no tame kakunin shimasu."),
    ("N1", "抽"): ("chuu", "", "Chuushouteki na kangae desu."),
    ("N1", "象"): ("shou / zou", "katadoru", "Zou wa ookina doubutsu desu."),
    ("N1", "質"): ("shitsu / shichi", "", "Hinshitsu o shirabemasu."),
    ("N1", "秩"): ("chitsu", "", "Chitsujo o mamorimasu."),
    ("N1", "序"): ("jo", "", "Junjo o mamotte kudasai."),
    ("N1", "混"): ("kon", "majiru", "Mizu to abura wa mazarimasen."),
    ("N1", "沌"): ("ton", "", "Konton to shita jidai deshita."),
    ("N1", "洞"): ("dou", "hora", "Dousatsuryoku ga surudoi desu."),
    ("N1", "察"): ("satsu", "", "Yousu o kansatsu shimasu."),
    ("N1", "曖"): ("ai", "", "Aimai na henji deshita."),
}
