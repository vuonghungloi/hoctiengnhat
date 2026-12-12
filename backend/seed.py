"""Seed du lieu mau - chay:  python seed.py
UPSERT: chay lai se cap nhat noi dung seed vao cac dong da co theo
khoa tu nhien (khong tao trung, sua loi noi dung toi DB cu), nhung
KHONG BAO GIO ghi de du lieu nguoi dung (tien do, yeu thich,
luot thi/nghe, lich su, mat khau tai khoan thuong). Ngoai le duy
nhat: 2 tai khoan demo duoi day (nhan dien bang email @n5.local)
duoc doi ten/dat lai mat khau seed khi chay lai, de DB cu nang cap
duoc; tai khoan thuong trung ten demo thi khong bi dung vao.
Sau khi seed xong se stamp alembic head de
`flask db upgrade` chay duoc (no-op) tren DB do seed tao.
Tai khoan mau:
  adminloi / @adminloi   (ADMIN,  email admin@n5.local)
  user     / user123     (USER,   email user@n5.local)
Du lieu: 8 bai hoc N5 + 4 bai Nang cao (N4-N1) + 4 bai Giao tiep &
cong viec (N4-N1), bang chu cai gom 46+46 ky tu co ban +
dakuten/handakuten/yoon + っ/ッ (sokuon) + ー (chouon, chi Katakana)
= 211 ky tu, 100 tu vung N5 + 85 tu/cap N4-N1 (25 tu chung + 60 tu
giao tiep/cong viec), 20 mau ngu phap N5 + 6 mau/cap, 31 Kanji N5 +
12 chu/cap (kem romaji am On/Kun + vi du), 1 de thi thu N5 (20 cau),
6 bai luyen nghe (12 cau hoi).
Noi dung Nang cao viet goc trong advanced_seed_data.py va
work_vocab_data.py, romaji Kanji trong kanji_romaji_data.py; NHK World Japanese
lessons chi la tai lieu tham khao cau truc (xem README), khong sao chep.
Am thanh nghe: Web Speech API (khong co mp3).
audio_url de NULL o MVP (phat am se dung Web Speech API o frontend).
"""
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from flask_bcrypt import Bcrypt

from app import create_app
from sqlalchemy import inspect, text

from advanced_seed_data import ADVANCED_GRAMMAR, ADVANCED_KANJI, ADVANCED_VOCAB
from kanji_romaji_data import KANJI_ROMAJI
from work_vocab_data import WORK_VOCAB
from app.models import Alphabet, Exam, Grammar, Kanji, Lesson, ListeningAnswer, ListeningAttempt, ListeningExercise, ListeningOption, ListeningQuestion, Question, QuestionOption, User, Vocabulary, db

bcrypt = Bcrypt()

# ---------------------------------------------------------------- Hiragana / Katakana
# (ky tu, romaji, nhom) - thu tu chuan gojuuon, 46 ky tu co ban moi bang.
HIRAGANA_ROWS = [
    ("あ", "a", "a"), ("い", "i", "a"), ("う", "u", "a"), ("え", "e", "a"), ("お", "o", "a"),
    ("か", "ka", "k"), ("き", "ki", "k"), ("く", "ku", "k"), ("け", "ke", "k"), ("こ", "ko", "k"),
    ("さ", "sa", "s"), ("し", "shi", "s"), ("す", "su", "s"), ("せ", "se", "s"), ("そ", "so", "s"),
    ("た", "ta", "t"), ("ち", "chi", "t"), ("つ", "tsu", "t"), ("て", "te", "t"), ("と", "to", "t"),
    ("な", "na", "n"), ("に", "ni", "n"), ("ぬ", "nu", "n"), ("ね", "ne", "n"), ("の", "no", "n"),
    ("は", "ha", "h"), ("ひ", "hi", "h"), ("ふ", "fu", "h"), ("へ", "he", "h"), ("ほ", "ho", "h"),
    ("ま", "ma", "m"), ("み", "mi", "m"), ("む", "mu", "m"), ("め", "me", "m"), ("も", "mo", "m"),
    ("や", "ya", "y"), ("ゆ", "yu", "y"), ("よ", "yo", "y"),
    ("ら", "ra", "r"), ("り", "ri", "r"), ("る", "ru", "r"), ("れ", "re", "r"), ("ろ", "ro", "r"),
    ("わ", "wa", "w"), ("を", "wo", "w"),
    ("ん", "n", "n"),
]
KATAKANA_ROWS = [
    ("ア", "a", "a"), ("イ", "i", "a"), ("ウ", "u", "a"), ("エ", "e", "a"), ("オ", "o", "a"),
    ("カ", "ka", "k"), ("キ", "ki", "k"), ("ク", "ku", "k"), ("ケ", "ke", "k"), ("コ", "ko", "k"),
    ("サ", "sa", "s"), ("シ", "shi", "s"), ("ス", "su", "s"), ("セ", "se", "s"), ("ソ", "so", "s"),
    ("タ", "ta", "t"), ("チ", "chi", "t"), ("ツ", "tsu", "t"), ("テ", "te", "t"), ("ト", "to", "t"),
    ("ナ", "na", "n"), ("ニ", "ni", "n"), ("ヌ", "nu", "n"), ("ネ", "ne", "n"), ("ノ", "no", "n"),
    ("ハ", "ha", "h"), ("ヒ", "hi", "h"), ("フ", "fu", "h"), ("ヘ", "he", "h"), ("ホ", "ho", "h"),
    ("マ", "ma", "m"), ("ミ", "mi", "m"), ("ム", "mu", "m"), ("メ", "me", "m"), ("モ", "mo", "m"),
    ("ヤ", "ya", "y"), ("ユ", "yu", "y"), ("ヨ", "yo", "y"),
    ("ラ", "ra", "r"), ("リ", "ri", "r"), ("ル", "ru", "r"), ("レ", "re", "r"), ("ロ", "ro", "r"),
    ("ワ", "wa", "w"), ("ヲ", "wo", "w"),
    ("ン", "n", "n"),
]

# Am duc (dakuten), am ban duc (handakuten) va am ghep (yoon).
# Cau truc hoc tham khao cach trinh bay bang chu cai cua NHK World
# Japanese lessons (ban tieng Viet); bang ky tu/romaji la kien thuc
# chuan cua tieng Nhat, tu viet lai o day.
# group_name: dakuten / handakuten / yoon (alphabet_type van HIRAGANA/KATAKANA).
HIRAGANA_DAKUTEN = [
    ("が", "ga"), ("ぎ", "gi"), ("ぐ", "gu"), ("げ", "ge"), ("ご", "go"),
    ("ざ", "za"), ("じ", "ji"), ("ず", "zu"), ("ぜ", "ze"), ("ぞ", "zo"),
    ("だ", "da"), ("ぢ", "ji"), ("づ", "zu"), ("で", "de"), ("ど", "do"),
    ("ば", "ba"), ("び", "bi"), ("ぶ", "bu"), ("べ", "be"), ("ぼ", "bo"),
]
HIRAGANA_HANDAKUTEN = [("ぱ", "pa"), ("ぴ", "pi"), ("ぷ", "pu"), ("ぺ", "pe"), ("ぽ", "po")]
HIRAGANA_YOON = [
    ("きゃ", "kya"), ("きゅ", "kyu"), ("きょ", "kyo"),
    ("しゃ", "sha"), ("しゅ", "shu"), ("しょ", "sho"),
    ("ちゃ", "cha"), ("ちゅ", "chu"), ("ちょ", "cho"),
    ("にゃ", "nya"), ("にゅ", "nyu"), ("にょ", "nyo"),
    ("ひゃ", "hya"), ("ひゅ", "hyu"), ("ひょ", "hyo"),
    ("みゃ", "mya"), ("みゅ", "myu"), ("みょ", "myo"),
    ("りゃ", "rya"), ("りゅ", "ryu"), ("りょ", "ryo"),
    ("ぎゃ", "gya"), ("ぎゅ", "gyu"), ("ぎょ", "gyo"),
    ("じゃ", "ja"), ("じゅ", "ju"), ("じょ", "jo"),
    ("びゃ", "bya"), ("びゅ", "byu"), ("びょ", "byo"),
    ("ぴゃ", "pya"), ("ぴゅ", "pyu"), ("ぴょ", "pyo"),
]
KATAKANA_DAKUTEN = [
    ("ガ", "ga"), ("ギ", "gi"), ("グ", "gu"), ("ゲ", "ge"), ("ゴ", "go"),
    ("ザ", "za"), ("ジ", "ji"), ("ズ", "zu"), ("ゼ", "ze"), ("ゾ", "zo"),
    ("ダ", "da"), ("ヂ", "ji"), ("ヅ", "zu"), ("デ", "de"), ("ド", "do"),
    ("バ", "ba"), ("ビ", "bi"), ("ブ", "bu"), ("ベ", "be"), ("ボ", "bo"),
]
KATAKANA_HANDAKUTEN = [("パ", "pa"), ("ピ", "pi"), ("プ", "pu"), ("ペ", "pe"), ("ポ", "po")]
KATAKANA_YOON = [
    ("キャ", "kya"), ("キュ", "kyu"), ("キョ", "kyo"),
    ("シャ", "sha"), ("シュ", "shu"), ("ショ", "sho"),
    ("チャ", "cha"), ("チュ", "chu"), ("チョ", "cho"),
    ("ニャ", "nya"), ("ニュ", "nyu"), ("ニョ", "nyo"),
    ("ヒャ", "hya"), ("ヒュ", "hyu"), ("ヒョ", "hyo"),
    ("ミャ", "mya"), ("ミュ", "myu"), ("ミョ", "myo"),
    ("リャ", "rya"), ("リュ", "ryu"), ("リョ", "ryo"),
    ("ギャ", "gya"), ("ギュ", "gyu"), ("ギョ", "gyo"),
    ("ジャ", "ja"), ("ジュ", "ju"), ("ジョ", "jo"),
    ("ビャ", "bya"), ("ビュ", "byu"), ("ビョ", "byo"),
    ("ピャ", "pya"), ("ピュ", "pyu"), ("ピョ", "pyo"),
]
ALPHABET_EXTRA = [
    (HIRAGANA_DAKUTEN, "HIRAGANA", "dakuten"),
    (HIRAGANA_HANDAKUTEN, "HIRAGANA", "handakuten"),
    (HIRAGANA_YOON, "HIRAGANA", "yoon"),
    (KATAKANA_DAKUTEN, "KATAKANA", "dakuten"),
    (KATAKANA_HANDAKUTEN, "KATAKANA", "handakuten"),
    (KATAKANA_YOON, "KATAKANA", "yoon"),
]

# Ky tu dac biet: am ngat sokuon (っ/ッ) va dau keo dai nguyen am
# chouon (ー). ー chi them cho KATAKANA: tieng Nhat viet nguyen am dai
# trong Hiragana bang ky tu nguyen am (vd おかあさん, せんせい), con
# ー la quy uoc cua Katakana (vd コーヒー). (char, romaji, group,
# alphabet_type, meaning_vi)
ALPHABET_SPECIAL = [
    ("っ", "tsu (nhỏ)", "sokuon", "HIRAGANA",
     "Âm ngắt (sokuon): gấp đôi phụ âm đứng sau, vd きって (kitte)"),
    ("ッ", "tsu (nhỏ)", "sokuon", "KATAKANA",
     "Âm ngắt (sokuon): gấp đôi phụ âm đứng sau, vd ベッド (beddo)"),
    ("ー", "chouon (kéo dài)", "chouon", "KATAKANA",
     "Dấu kéo dài nguyên âm (chouon), vd コーヒー (koohii)"),
]

# Goi y cach doc tieng Viet cho cac am kho (mac dinh = romaji).
VI_HINT = {
    "shi": "si", "chi": "chi", "tsu": "tsư", "fu": "phu",
    "su": "sư", "wo": "ô", "ji": "ji",
}

# ---------------------------------------------------------------- Bai hoc
# (title, description, lesson_type, order_number, level)
LESSONS = [
    ("Bảng chữ cái Hiragana", "46 ký tự Hiragana cơ bản, âm đục, âm bán đục và âm ghép.", "alphabet", 1, "N5"),
    ("Bảng chữ cái Katakana", "46 ký tự Katakana cơ bản, âm đục, âm bán đục và âm ghép.", "alphabet", 2, "N5"),
    ("Chào hỏi và giao tiếp", "Các câu chào hỏi, cảm ơn, xin lỗi dùng hàng ngày.", "vocabulary", 3, "N5"),
    ("Gia đình và con người", "Từ vựng về gia đình, bạn bè và con người.", "vocabulary", 4, "N5"),
    ("Số đếm và thời gian", "Số đếm 1-1000, ngày tháng và thời gian.", "vocabulary", 5, "N5"),
    # QA-07: tu vung/ngu phap/kanji N5 con lai khong thuoc chu de
    # chao hoi/gia dinh/so dem nen co bai rieng thay vi gan ep.
    ("Đời sống hằng ngày", "Từ vựng đời sống: đồ vật, nơi chốn, thiên nhiên, động từ và tính từ cơ bản.", "vocabulary", 6, "N5"),
    ("Ngữ pháp cơ bản N5", "Các mẫu ngữ pháp N5 cốt lõi: trợ từ, mong muốn, xin phép, nghĩa vụ, kinh nghiệm, lý do và so sánh.", "grammar", 7, "N5"),
    ("Kanji cơ bản N5", "Kanji N5 về thiên nhiên, vị trí và tính chất.", "kanji", 8, "N5"),
    ("Nâng cao N4", "Từ vựng, ngữ pháp và Kanji trình độ JLPT N4.", "advanced", 101, "N4"),
    ("Nâng cao N3", "Từ vựng, ngữ pháp và Kanji trình độ JLPT N3.", "advanced", 102, "N3"),
    ("Nâng cao N2", "Từ vựng, ngữ pháp và Kanji trình độ JLPT N2.", "advanced", 103, "N2"),
    ("Nâng cao N1", "Từ vựng, ngữ pháp và Kanji trình độ JLPT N1.", "advanced", 104, "N1"),
    ("Giao tiếp & công việc N4", "60 từ giao tiếp và công việc trình độ N4: họp, điện thoại, email, tăng ca, phỏng vấn.", "vocabulary", 201, "N4"),
    ("Giao tiếp & công việc N3", "60 từ giao tiếp và công việc trình độ N3: phòng ban, tiến độ, an toàn lao động, đào tạo.", "vocabulary", 202, "N3"),
    ("Giao tiếp & công việc N2", "60 từ giao tiếp và công việc trình độ N2: thương lượng, hợp đồng, doanh thu, vận hành.", "vocabulary", 203, "N2"),
    ("Giao tiếp & công việc N1", "60 từ giao tiếp và công việc trình độ N1: đối ngoại, pháp lý, tài chính, quản lý khủng hoảng.", "vocabulary", 204, "N1"),
]
ADVANCED_LESSON_ORDER = {"N4": 101, "N3": 102, "N2": 103, "N1": 104}
WORK_LESSON_ORDER = {"N4": 201, "N3": 202, "N2": 203, "N1": 204}

# ---------------------------------------------------------------- Tu vung
# (lesson_order, japanese, hiragana, romaji, meaning_vi, word_type,
#  example_jp, example_romaji, example_vi)
# Tu doi song gan bai 6 (QA-07: khong de lesson_id NULL).
VOCAB = [
    # -- Bai 3: Chao hoi (12)
    (3, "おはようございます", "おはようございます", "ohayou gozaimasu", "Chào buổi sáng", "câu chào",
     "おはようございます。今日はいい天気ですね。", "Ohayou gozaimasu. Kyou wa ii tenki desu ne.", "Chào buổi sáng. Hôm nay thời tiết đẹp nhỉ."),
    (3, "こんにちは", "こんにちは", "konnichiwa", "Xin chào (buổi trưa/chiều)", "câu chào",
     "こんにちは、元気ですか。", "Konnichiwa, genki desu ka.", "Xin chào, bạn có khỏe không?"),
    (3, "こんばんは", "こんばんは", "konbanwa", "Chào buổi tối", "câu chào",
     "こんばんは、今日はどうでしたか。", "Konbanwa, kyou wa dou deshita ka.", "Chào buổi tối, hôm nay của bạn thế nào?"),
    (3, "おやすみなさい", "おやすみなさい", "oyasuminasai", "Chúc ngủ ngon", "câu chào",
     "もう遅いですから、おやすみなさい。", "Mou osoi desu kara, oyasuminasai.", "Đã muộn rồi, chúc ngủ ngon nhé."),
    (3, "ありがとうございます", "ありがとうございます", "arigatou gozaimasu", "Cảm ơn (lịch sự)", "câu chào",
     "手伝ってくれて、ありがとうございます。", "Tetsudatte kurete, arigatou gozaimasu.", "Cảm ơn bạn đã giúp đỡ."),
    (3, "すみません", "すみません", "sumimasen", "Xin lỗi / Làm ơn", "câu chào",
     "遅れて、すみません。", "Okurete, sumimasen.", "Xin lỗi vì đã đến muộn."),
    (3, "はい", "はい", "hai", "Vâng / Dạ / Có", "câu chào",
     "はい、そうです。", "Hai, sou desu.", "Vâng, đúng vậy."),
    (3, "いいえ", "いいえ", "iie", "Không", "câu chào",
     "いいえ、ちがいます。", "Iie, chigaimasu.", "Không, không phải vậy."),
    (3, "さようなら", "さようなら", "sayounara", "Tạm biệt", "câu chào",
     "さようなら、また明日。", "Sayounara, mata ashita.", "Tạm biệt, hẹn gặp lại ngày mai."),
    (3, "はじめまして", "はじめまして", "hajimemashite", "Rất vui được gặp bạn (lần đầu)", "câu chào",
     "はじめまして、私はアンです。", "Hajimemashite, watashi wa An desu.", "Rất vui được gặp bạn, tôi là An."),
    (3, "よろしくおねがいします", "よろしくおねがいします", "yoroshiku onegai shimasu", "Mong được giúp đỡ", "câu chào",
     "これから、よろしくおねがいします。", "Korekara, yoroshiku onegai shimasu.", "Từ giờ mong được bạn giúp đỡ."),
    (3, "じゃあ、また", "じゃあ、また", "jaa, mata", "Hẹn gặp lại nhé", "câu chào",
     "じゃあ、また明日ね。", "Jaa, mata ashita ne.", "Vậy nhé, hẹn gặp lại ngày mai."),
    # -- Bai 4: Gia dinh (14)
    (4, "私", "わたし", "watashi", "Tôi", "danh từ",
     "私は学生です。", "Watashi wa gakusei desu.", "Tôi là học sinh/sinh viên."),
    (4, "あなた", "あなた", "anata", "Bạn", "danh từ",
     "あなたは先生ですか。", "Anata wa sensei desu ka.", "Bạn có phải là giáo viên không?"),
    (4, "家族", "かぞく", "kazoku", "Gia đình", "danh từ",
     "私の家族は四人です。", "Watashi no kazoku wa yonin desu.", "Gia đình tôi có bốn người."),
    (4, "父", "ちち", "chichi", "Bố (của mình)", "danh từ",
     "父は会社員です。", "Chichi wa kaishain desu.", "Bố tôi là nhân viên công ty."),
    (4, "母", "はは", "haha", "Mẹ (của mình)", "danh từ",
     "母は料理が上手です。", "Haha wa ryouri ga jouzu desu.", "Mẹ tôi nấu ăn rất giỏi."),
    (4, "兄", "あに", "ani", "Anh trai (của mình)", "danh từ",
     "兄は大学生です。", "Ani wa daigakusei desu.", "Anh trai tôi là sinh viên đại học."),
    (4, "姉", "あね", "ane", "Chị gái (của mình)", "danh từ",
     "姉は看護師です。", "Ane wa kangoshi desu.", "Chị gái tôi là y tá."),
    (4, "弟", "おとうと", "otouto", "Em trai (của mình; của người khác: 弟さん)", "danh từ",
     "弟はまだ小学生です。", "Otouto wa mada shougakusei desu.", "Em trai tôi vẫn còn là học sinh tiểu học."),
    (4, "妹", "いもうと", "imouto", "Em gái (của mình; của người khác: 妹さん)", "danh từ",
     "妹はピアノが好きです。", "Imouto wa piano ga suki desu.", "Em gái tôi thích piano."),
    (4, "祖父", "そふ", "sofu", "Ông nội/ngoại (của mình; của người khác: おじいさん)", "danh từ",
     "祖父は八十歳です。", "Sofu wa hachijussai desu.", "Ông tôi tám mươi tuổi."),
    (4, "祖母", "そぼ", "sobo", "Bà nội/ngoại (của mình; của người khác: おばあさん)", "danh từ",
     "祖母は元気です。", "Sobo wa genki desu.", "Bà tôi vẫn khỏe."),
    (4, "友達", "ともだち", "tomodachi", "Bạn bè", "danh từ",
     "友達と映画を見ました。", "Tomodachi to eiga o mimashita.", "Tôi đã xem phim cùng bạn bè."),
    (4, "人", "ひと", "hito", "Người", "danh từ",
     "あの人は誰ですか。", "Ano hito wa dare desu ka.", "Người kia là ai vậy?"),
    (4, "子供", "こども", "kodomo", "Trẻ con", "danh từ",
     "子供が公園で遊んでいます。", "Kodomo ga kouen de asonde imasu.", "Trẻ con đang chơi ở công viên."),
    # -- Bai 5: So dem & thoi gian (20)
    (5, "一", "いち", "ichi", "Số 1", "số đếm",
     "一つください。", "Hitotsu kudasai.", "Cho tôi một cái. (Lưu ý: 一 đứng một mình đọc là ichi, nhưng 一つ khi đếm đồ vật đọc là hitotsu.)"),
    (5, "二", "に", "ni", "Số 2", "số đếm",
     "二時です。", "Niji desu.", "Bây giờ là hai giờ."),
    (5, "三", "さん", "san", "Số 3", "số đếm",
     "三人で行きました。", "Sannin de ikimashita.", "Chúng tôi đã đi ba người."),
    (5, "四", "よん", "yon", "Số 4", "số đếm",
     "四月は桜の季節です。", "Shigatsu wa sakura no kisetsu desu.", "Tháng Tư là mùa hoa anh đào. (Lưu ý: 四 khi đếm số thường đọc là yon, nhưng trong 四月 đọc là shi.)"),
    (5, "五", "ご", "go", "Số 5", "số đếm",
     "五時に会いましょう。", "Goji ni aimashou.", "Hẹn gặp nhau lúc năm giờ nhé."),
    (5, "六", "ろく", "roku", "Số 6", "số đếm",
     "六月に雨が多いです。", "Rokugatsu ni ame ga ooi desu.", "Tháng Sáu mưa nhiều."),
    (5, "七", "なな", "nana", "Số 7", "số đếm",
     "七時に起きます。", "Shichiji ni okimasu.", "Tôi thức dậy lúc bảy giờ. (Lưu ý: 七 khi đếm số thường đọc là nana, nhưng trong 七時 đọc là shichi.)"),
    (5, "八", "はち", "hachi", "Số 8", "số đếm",
     "八月は暑いです。", "Hachigatsu wa atsui desu.", "Tháng Tám trời nóng."),
    (5, "九", "きゅう", "kyuu", "Số 9", "số đếm",
     "九時に寝ます。", "Kuji ni nemasu.", "Tôi đi ngủ lúc chín giờ. (Lưu ý: 九 thường đọc là kyuu, nhưng trong 九時 đọc là ku.)"),
    (5, "十", "じゅう", "juu", "Số 10", "số đếm",
     "十時に授業があります。", "Juuji ni jugyou ga arimasu.", "Lúc mười giờ có tiết học."),
    (5, "百", "ひゃく", "hyaku", "Một trăm (100)", "số đếm",
     "この本は百円です。", "Kono hon wa hyaku en desu.", "Quyển sách này giá 100 yên."),
    (5, "千", "せん", "sen", "Một nghìn (1000)", "số đếm",
     "千円です。", "Sen en desu.", "Là 1000 yên."),
    (5, "今日", "きょう", "kyou", "Hôm nay", "danh từ",
     "今日は月曜日です。", "Kyou wa getsuyoubi desu.", "Hôm nay là thứ Hai."),
    (5, "明日", "あした", "ashita", "Ngày mai", "danh từ",
     "明日、学校に行きます。", "Ashita, gakkou ni ikimasu.", "Ngày mai tôi đến trường."),
    (5, "昨日", "きのう", "kinou", "Hôm qua", "danh từ",
     "昨日、雨が降りました。", "Kinou, ame ga furimashita.", "Hôm qua trời đã mưa."),
    (5, "今", "いま", "ima", "Bây giờ", "danh từ",
     "今、何時ですか。", "Ima, nanji desu ka.", "Bây giờ là mấy giờ?"),
    (5, "朝", "あさ", "asa", "Buổi sáng", "danh từ",
     "朝ごはんを食べます。", "Asagohan o tabemasu.", "Tôi ăn sáng."),
    (5, "夜", "よる", "yoru", "Buổi tối / Đêm", "danh từ",
     "夜は早く寝ます。", "Yoru wa hayaku nemasu.", "Buổi tối tôi đi ngủ sớm."),
    (5, "時間", "じかん", "jikan", "Thời gian / Giờ", "danh từ",
     "時間がありません。", "Jikan ga arimasen.", "Tôi không có thời gian."),
    (5, "日", "ひ", "hi", "Ngày", "danh từ",
     "日曜日は休みです。", "Nichiyoubi wa yasumi desu.", "Chủ nhật được nghỉ. (Lưu ý: 日 khi chỉ ngày/mặt trời đọc là hi, nhưng trong 日曜日 đọc là nichi — âm On.)"),
    # -- Bai 6: danh tu doi song (30)
    (6, "学生", "がくせい", "gakusei", "Học sinh, sinh viên", "danh từ",
     "私は学生です。", "Watashi wa gakusei desu.", "Tôi là học sinh/sinh viên."),
    (6, "先生", "せんせい", "sensei", "Thầy/cô giáo", "danh từ",
     "先生、質問があります。", "Sensei, shitsumon ga arimasu.", "Thưa thầy/cô, em có câu hỏi."),
    (6, "学校", "がっこう", "gakkou", "Trường học", "danh từ",
     "学校は駅の近くです。", "Gakkou wa eki no chikaku desu.", "Trường học ở gần nhà ga."),
    (6, "本", "ほん", "hon", "Sách", "danh từ",
     "この本は面白いです。", "Kono hon wa omoshiroi desu.", "Quyển sách này rất thú vị."),
    (6, "水", "みず", "mizu", "Nước", "danh từ",
     "水を飲みます。", "Mizu o nomimasu.", "Tôi uống nước."),
    (6, "山", "やま", "yama", "Núi", "danh từ",
     "あの山は高いです。", "Ano yama wa takai desu.", "Ngọn núi kia rất cao."),
    (6, "川", "かわ", "kawa", "Sông", "danh từ",
     "川で魚を釣ります。", "Kawa de sakana o tsurimasu.", "Tôi câu cá ở sông."),
    (6, "電車", "でんしゃ", "densha", "Tàu điện", "danh từ",
     "電車で学校に行きます。", "Densha de gakkou ni ikimasu.", "Tôi đi tàu điện đến trường."),
    (6, "車", "くるま", "kuruma", "Xe ô tô", "danh từ",
     "父の車は新しいです。", "Chichi no kuruma wa atarashii desu.", "Xe ô tô của bố tôi còn mới."),
    (6, "家", "いえ", "ie", "Nhà", "danh từ",
     "私の家は小さいです。", "Watashi no ie wa chiisai desu.", "Nhà tôi nhỏ."),
    (6, "部屋", "へや", "heya", "Phòng", "danh từ",
     "部屋を掃除します。", "Heya o souji shimasu.", "Tôi dọn dẹp phòng."),
    (6, "電話", "でんわ", "denwa", "Điện thoại", "danh từ",
     "電話をかけます。", "Denwa o kakemasu.", "Tôi gọi điện thoại."),
    (6, "会社", "かいしゃ", "kaisha", "Công ty", "danh từ",
     "父は会社で働いています。", "Chichi wa kaisha de hataraite imasu.", "Bố tôi làm việc ở công ty."),
    (6, "病院", "びょういん", "byouin", "Bệnh viện", "danh từ",
     "病院は駅の前です。", "Byouin wa eki no mae desu.", "Bệnh viện ở trước nhà ga."),
    (6, "店", "みせ", "mise", "Cửa hàng", "danh từ",
     "あの店でパンを買います。", "Ano mise de pan o kaimasu.", "Tôi mua bánh mì ở cửa hàng kia."),
    (6, "駅", "えき", "eki", "Nhà ga", "danh từ",
     "駅まで歩きます。", "Eki made arukimasu.", "Tôi đi bộ đến nhà ga."),
    (6, "雨", "あめ", "ame", "Mưa", "danh từ",
     "今日は雨です。", "Kyou wa ame desu.", "Hôm nay trời mưa."),
    (6, "雪", "ゆき", "yuki", "Tuyết", "danh từ",
     "冬に雪が降ります。", "Fuyu ni yuki ga furimasu.", "Mùa đông tuyết rơi."),
    (6, "海", "うみ", "umi", "Biển", "danh từ",
     "夏に海に行きます。", "Natsu ni umi ni ikimasu.", "Mùa hè tôi đi biển."),
    (6, "花", "はな", "hana", "Hoa", "danh từ",
     "この花はきれいです。", "Kono hana wa kirei desu.", "Bông hoa này rất đẹp."),
    (6, "犬", "いぬ", "inu", "Chó", "danh từ",
     "犬が好きです。", "Inu ga suki desu.", "Tôi thích chó."),
    (6, "猫", "ねこ", "neko", "Mèo", "danh từ",
     "猫はかわいいです。", "Neko wa kawaii desu.", "Mèo dễ thương."),
    (6, "魚", "さかな", "sakana", "Cá", "danh từ",
     "魚を食べます。", "Sakana o tabemasu.", "Tôi ăn cá."),
    (6, "ご飯", "ごはん", "gohan", "Cơm / Bữa ăn", "danh từ",
     "ご飯を食べましょう。", "Gohan o tabemashou.", "Cùng ăn cơm nhé."),
    (6, "お金", "おかね", "okane", "Tiền", "danh từ",
     "お金がありません。", "Okane ga arimasen.", "Tôi không có tiền."),
    (6, "春", "はる", "haru", "Mùa xuân", "danh từ",
     "春は桜が咲きます。", "Haru wa sakura ga sakimasu.", "Mùa xuân hoa anh đào nở."),
    (6, "夏", "なつ", "natsu", "Mùa hè", "danh từ",
     "夏は暑いです。", "Natsu wa atsui desu.", "Mùa hè trời nóng."),
    (6, "秋", "あき", "aki", "Mùa thu", "danh từ",
     "秋は涼しいです。", "Aki wa suzushii desu.", "Mùa thu trời mát."),
    (6, "冬", "ふゆ", "fuyu", "Mùa đông", "danh từ",
     "冬は寒いです。", "Fuyu wa samui desu.", "Mùa đông trời lạnh."),
    (6, "色", "いろ", "iro", "Màu sắc", "danh từ",
     "好きな色は青です。", "Suki na iro wa ao desu.", "Màu tôi thích là màu xanh dương."),
    # -- Bai 6: dong tu (14)
    (6, "行く", "いく", "iku", "Đi", "động từ",
     "学校に行きます。", "Gakkou ni ikimasu.", "Tôi đi đến trường."),
    (6, "来る", "くる", "kuru", "Đến", "động từ",
     "友達が来ます。", "Tomodachi ga kimasu.", "Bạn tôi sẽ đến."),
    (6, "食べる", "たべる", "taberu", "Ăn", "động từ",
     "ご飯を食べます。", "Gohan o tabemasu.", "Tôi ăn cơm."),
    (6, "飲む", "のむ", "nomu", "Uống", "động từ",
     "水を飲みます。", "Mizu o nomimasu.", "Tôi uống nước."),
    (6, "見る", "みる", "miru", "Nhìn, xem", "động từ",
     "テレビを見ます。", "Terebi o mimasu.", "Tôi xem ti vi."),
    (6, "聞く", "きく", "kiku", "Nghe, hỏi", "động từ",
     "音楽を聞きます。", "Ongaku o kikimasu.", "Tôi nghe nhạc."),
    (6, "話す", "はなす", "hanasu", "Nói chuyện", "động từ",
     "日本語を話します。", "Nihongo o hanashimasu.", "Tôi nói tiếng Nhật."),
    (6, "買う", "かう", "kau", "Mua", "động từ",
     "本を買います。", "Hon o kaimasu.", "Tôi mua sách."),
    (6, "読む", "よむ", "yomu", "Đọc", "động từ",
     "本を読みます。", "Hon o yomimasu.", "Tôi đọc sách."),
    (6, "書く", "かく", "kaku", "Viết", "động từ",
     "手紙を書きます。", "Tegami o kakimasu.", "Tôi viết thư."),
    (6, "会う", "あう", "au", "Gặp", "động từ",
     "友達に会います。", "Tomodachi ni aimasu.", "Tôi gặp bạn bè."),
    (6, "寝る", "ねる", "neru", "Ngủ", "động từ",
     "早く寝ます。", "Hayaku nemasu.", "Tôi đi ngủ sớm."),
    (6, "起きる", "おきる", "okiru", "Thức dậy", "động từ",
     "六時に起きます。", "Rokuji ni okimasu.", "Tôi thức dậy lúc sáu giờ."),
    (6, "勉強する", "べんきょうする", "benkyou suru", "Học tập", "động từ",
     "日本語を勉強します。", "Nihongo o benkyou shimasu.", "Tôi học tiếng Nhật."),
    # -- Bai 6: tinh tu (10)
    (6, "大きい", "おおきい", "ookii", "To, lớn", "tính từ",
     "この家は大きいです。", "Kono ie wa ookii desu.", "Ngôi nhà này to."),
    (6, "小さい", "ちいさい", "chiisai", "Nhỏ", "tính từ",
     "この部屋は小さいです。", "Kono heya wa chiisai desu.", "Căn phòng này nhỏ."),
    (6, "新しい", "あたらしい", "atarashii", "Mới", "tính từ",
     "新しい本を買いました。", "Atarashii hon o kaimashita.", "Tôi đã mua sách mới."),
    (6, "古い", "ふるい", "furui", "Cũ", "tính từ",
     "この家は古いです。", "Kono ie wa furui desu.", "Ngôi nhà này cũ."),
    (6, "高い", "たかい", "takai", "Cao / Đắt", "tính từ",
     "この山は高いです。", "Kono yama wa takai desu.", "Ngọn núi này cao."),
    (6, "安い", "やすい", "yasui", "Rẻ", "tính từ",
     "この店は安いです。", "Kono mise wa yasui desu.", "Cửa hàng này rẻ."),
    (6, "おいしい", "おいしい", "oishii", "Ngon", "tính từ",
     "この料理はおいしいです。", "Kono ryouri wa oishii desu.", "Món ăn này ngon."),
    (6, "忙しい", "いそがしい", "isogashii", "Bận rộn", "tính từ",
     "今日は忙しいです。", "Kyou wa isogashii desu.", "Hôm nay tôi bận."),
    (6, "楽しい", "たのしい", "tanoshii", "Vui vẻ", "tính từ",
     "旅行は楽しいです。", "Ryokou wa tanoshii desu.", "Chuyến du lịch rất vui."),
    (6, "難しい", "むずかしい", "muzukashii", "Khó", "tính từ",
     "日本語は難しいです。", "Nihongo wa muzukashii desu.", "Tiếng Nhật khó."),
]


# ---------------------------------------------------------------- Ngu phap
# (lesson_order, grammar_pattern, romaji, meaning_vi, explanation,
#  example_jp, example_romaji, example_vi)
# Mau ngu phap cot loi gan bai 7 (QA-07).
# Chu y: tro tu は doc la "wa", へ doc la "e" (khong doc "ha" / "he").
GRAMMAR = [
    (3, "～は～です", "~ wa ~ desu", "A là B (khẳng định, lịch sự)",
     "Mẫu câu cơ bản nhất: chủ ngữ + は + danh từ + です. は là trợ từ chủ đề, đọc là 'wa'.",
     "私は学生です。", "Watashi wa gakusei desu.", "Tôi là học sinh/sinh viên."),
    (3, "～は～じゃありません", "~ wa ~ ja arimasen", "A không phải là B (phủ định, lịch sự)",
     "Dạng phủ định của ～は～です. じゃありません là cách nói thân mật hơn ではありません.",
     "私は先生じゃありません。", "Watashi wa sensei ja arimasen.", "Tôi không phải là giáo viên."),
    (3, "～は～ですか", "~ wa ~ desu ka", "A có phải là B không? (câu hỏi)",
     "Thêm か vào cuối câu です để hỏi. Trả lời: はい、そうです / いいえ、ちがいます.",
     "あなたは学生ですか。", "Anata wa gakusei desu ka.", "Bạn có phải là học sinh không?"),
    (4, "N が好きです", "N ga suki desu", "Thích N",
     "が là trợ từ chỉ đối tượng của cảm xúc. Khi nói thích/ghét (好き/嫌い là tính từ đuôi な), đối tượng dùng trợ từ が, không dùng を.",
     "私は猫が好きです。", "Watashi wa neko ga suki desu.", "Tôi thích mèo."),
    (7, "N を V ます", "N o V-masu", "Làm V (N là tân ngữ)",
     "を là trợ từ chỉ tân ngữ trực tiếp của động từ, đứng sau danh từ bị tác động.",
     "本を読みます。", "Hon o yomimasu.", "Tôi đọc sách."),
    (7, "N に行きます", "N ni ikimasu", "Đi đến N",
     "に chỉ đích đến của động từ di chuyển (行く, 来る, 帰る...).",
     "学校に行きます。", "Gakkou ni ikimasu.", "Tôi đi đến trường."),
    (7, "N で V ます", "N de V-masu", "Làm V ở N / bằng N",
     "で chỉ nơi chốn diễn ra hành động hoặc phương tiện, cách thức thực hiện hành động.",
     "電車で学校に行きます。\n図書館で本を読みます。",
     "Densha de gakkou ni ikimasu.\nToshokan de hon o yomimasu.",
     "Tôi đi tàu điện đến trường. (phương tiện)\nTôi đọc sách ở thư viện. (nơi chốn)"),
    (4, "N と V ます", "N to V-masu", "Làm V cùng với N",
     "と chỉ người cùng thực hiện hành động (cùng ai đó làm gì).",
     "友達と映画を見ます。", "Tomodachi to eiga o mimasu.", "Tôi xem phim cùng bạn bè."),
    (7, "N も", "N mo", "N cũng... (tương tự)",
     "も thay cho は/が để nói 'cũng như vậy'. Dùng khi muốn đồng tình với câu trước.",
     "私も学生です。", "Watashi mo gakusei desu.", "Tôi cũng là học sinh."),
    (4, "N の N", "N no N", "N của N / N ... (sở hữu, thuộc tính)",
     "の nối hai danh từ: danh từ trước bổ nghĩa cho danh từ sau (sở hữu, xuất xứ, tính chất).",
     "私の本です。", "Watashi no hon desu.", "Đây là sách của tôi."),
    (7, "～たいです", "~tai desu", "Muốn làm... (mong muốn)",
     "Bỏ ます của động từ thể ます, thêm たいです để nói mong muốn của bản thân.",
     "日本に行きたいです。", "Nihon ni ikitai desu.", "Tôi muốn đi Nhật."),
    (3, "～てください", "~te kudasai", "Hãy làm... (nhờ vả, lịch sự)",
     "Động từ thể て + ください: nhờ người khác làm gì một cách lịch sự.",
     "ちょっと待ってください。", "Chotto matte kudasai.", "Hãy đợi một chút."),
    (7, "～てもいいですか", "~te mo ii desu ka", "... có được không? (xin phép)",
     "Động từ thể て + もいいですか: hỏi xem mình làm gì đó có được phép không.",
     "ここで写真を撮ってもいいですか。", "Koko de shashin o totte mo ii desu ka.", "Tôi chụp ảnh ở đây có được không?"),
    (7, "～ないでください", "~naide kudasai", "Xin đừng làm... (cấm, nhờ vả)",
     "Động từ thể ない + でください: yêu cầu người khác đừng làm gì.",
     "ここでタバコを吸わないでください。", "Koko de tabako o suwanaide kudasai.", "Xin đừng hút thuốc ở đây."),
    (7, "～なければなりません", "~nakereba narimasen", "Phải làm... (bắt buộc)",
     "Động từ thể ない (bỏ い, thêm ければ) + なりません: diễn tả nghĩa vụ, bắt buộc phải làm.",
     "明日までに宿題をしなければなりません。", "Ashita made ni shukudai o shinakereba narimasen.", "Tôi phải làm xong bài tập về nhà muộn nhất là ngày mai."),
    (7, "～たことがあります", "~ta koto ga arimasu", "Đã từng làm... (kinh nghiệm)",
     "Động từ thể た + ことがあります: nói về kinh nghiệm đã từng trải qua trong quá khứ.",
     "日本に行ったことがあります。", "Nihon ni itta koto ga arimasu.", "Tôi đã từng đi Nhật."),
    (3, "～ましょう", "~mashou", "Cùng làm... nhé (rủ rê)",
     "Động từ thể ます (bỏ ます, thêm ましょう): rủ người khác cùng làm gì.",
     "一緒にご飯を食べましょう。", "Issho ni gohan o tabemashou.", "Cùng ăn cơm nhé."),
    (7, "～から / ～ので", "~kara / ~node", "Vì... nên... (lý do)",
     "から và ので đều chỉ lý do. から mang sắc thái chủ quan, ので lịch sự và khách quan hơn.",
     "雨が降っていますから、傘を持って行きます。\n雨が降っているので、家にいます。",
     "Ame ga futte imasu kara, kasa o motte ikimasu.\nAme ga futte iru node, ie ni imasu.",
     "Vì trời đang mưa nên tôi mang theo ô. (から)\nVì trời đang mưa nên tôi ở nhà. (ので)"),
    (7, "N より～", "N yori ~", "... hơn N (so sánh)",
     "A は B より + tính từ: A hơn B ở điểm nào đó. B là đối tượng bị so sánh.",
     "東京は大阪より大きいです。", "Toukyou wa Oosaka yori ookii desu.", "Tokyo lớn hơn Osaka."),
    (7, "N へ行きます", "N e ikimasu", "Đi về hướng N / đi đến N",
     "へ chỉ phương hướng di chuyển, đọc là 'e'. Nghĩa gần giống に, nhưng nhấn mạnh hướng đi.",
     "日本へ行きます。", "Nihon e ikimasu.", "Tôi đi Nhật."),
]

# ---------------------------------------------------------------- Kanji
# (lesson_order, character, meaning_vi, onyomi, kunyomi, stroke_count, example)
# Am On/Kun ghi bang Katakana/Hiragana theo cach doc chuan; so net theo thu tu viet chuan.
KANJI = [
    (5, "日", "Mặt trời / ngày", "ニチ・ジツ", "ひ・か", 4, "今日は日曜日です。"),
    (5, "月", "Mặt trăng / tháng", "ゲツ・ガツ", "つき", 4, "月曜日は学校に行きます。"),
    (5, "火", "Lửa", "カ", "ひ", 4, "火曜日に日本語を勉強します。"),
    (5, "水", "Nước", "スイ", "みず", 4, "水を飲みます。"),
    (5, "木", "Cây", "モク・ボク", "き", 4, "木の下で休みます。"),
    (5, "金", "Vàng / tiền", "キン・コン", "かね", 8, "お金がありません。"),
    (5, "土", "Đất", "ド・ト", "つち", 3, "土曜日は休みです。"),
    (8, "山", "Núi", "サン", "やま", 3, "あの山は高いです。"),
    (8, "川", "Sông", "セン", "かわ", 3, "川で魚を釣ります。"),
    (8, "田", "Ruộng", "デン", "た", 5, "田んぼに水があります。"),
    (4, "人", "Người", "ジン・ニン", "ひと", 2, "あの人は誰ですか。"),
    (4, "口", "Miệng", "コウ・ク", "くち", 3, "口を開けてください。"),
    (4, "手", "Tay", "シュ", "て", 4, "手を洗います。"),
    (4, "目", "Mắt", "モク", "め", 5, "目が痛いです。"),
    (4, "耳", "Tai", "ジ", "みみ", 6, "耳が聞こえません。"),
    (4, "足", "Chân", "ソク", "あし", 7, "足が痛いです。"),
    (8, "車", "Xe", "シャ", "くるま", 7, "父の車は新しいです。"),
    (8, "電", "Điện", "デン", "", 13, "電車で学校に行きます。"),
    (8, "上", "Trên", "ジョウ", "うえ", 3, "本は机の上にあります。"),
    (8, "下", "Dưới", "カ・ゲ", "した", 3, "猫は机の下にいます。"),
    (8, "中", "Giữa / trong", "チュウ", "なか", 4, "部屋の中に誰もいません。"),
    (8, "大", "Lớn", "ダイ・タイ", "おお", 3, "この家は大きいです。"),
    (8, "小", "Nhỏ", "ショウ", "ちいさい・こ", 3, "この部屋は小さいです。"),
    (5, "今", "Bây giờ", "コン", "いま", 4, "今、何時ですか。"),
    (8, "新", "Mới", "シン", "あたらしい", 13, "新しい本を買いました。"),
    (8, "古", "Cũ", "コ", "ふるい", 5, "この家は古いです。"),
    (5, "時", "Thời gian / giờ", "ジ", "とき", 10, "時間がありません。"),
    (5, "分", "Phút / chia", "ブン・フン", "わける", 4, "五分待ってください。"),
    (5, "年", "Năm", "ネン", "とし", 6, "毎年、桜を見ます。"),
    (5, "前", "Trước", "ゼン", "まえ", 9, "駅の前に店があります。"),
    (5, "後", "Sau", "ゴ・コウ", "うしろ・あと", 9, "後ろに車があります。"),
]


# ---------------------------------------------------------------- De thi thu
# (question_text, question_type, explanation, [(option_text, is_correct), ...])
# Moi cau co dung 1 dap an dung. Da kiem tra tung dap an:
# - 学生 = hoc sinh/sinh vien; 水 = nuoc; 猫 = meo; 電車 = tau dien;
#   食べる = an; 新しい = moi; を = tan ngu; に = dich den;
#   行きたい = muon di; 撮ってもいいですか = chup anh co duoc khong;
#   私は猫が好きです (は = tro tu chu de); 日 On = ニチ; 山 = nui;
#   水 Kun = みず; 土 = 3 net; あ = a; か = ka; シ = shi; つ = tsu.
EXAM_QUESTIONS = [
    ("「学生」の意味はどれですか。", "vocab", "学生 (がくせい) nghĩa là học sinh, sinh viên.",
     [("Học sinh, sinh viên", True), ("Thầy/cô giáo", False), ("Công ty", False), ("Bệnh viện", False)]),
    ("「水」の意味はどれですか。", "vocab", "水 (みず) nghĩa là nước.",
     [("Nước", True), ("Lửa", False), ("Núi", False), ("Sông", False)]),
    ("「ねこ」の漢字はどれですか。", "vocab", "ねこ viết bằng Kanji là 猫. 犬 là chó, 魚 là cá, 鳥 là chim.",
     [("猫", True), ("犬", False), ("魚", False), ("鳥", False)]),
    ("「でんしゃ」の意味はどれですか。", "vocab", "でんしゃ (電車) nghĩa là tàu điện.",
     [("Tàu điện", True), ("Xe ô tô", False), ("Máy bay", False), ("Xe đạp", False)]),
    ("「たべる」の意味はどれですか。", "vocab", "たべる (食べる) nghĩa là ăn.",
     [("Ăn", True), ("Uống", False), ("Ngủ", False), ("Đọc", False)]),
    ("「あたらしい」の意味はどれですか。", "vocab", "あたらしい (新しい) nghĩa là mới.",
     [("Mới", True), ("Cũ", False), ("Lớn", False), ("Nhỏ", False)]),
    ("私は学生___。", "grammar", "Mẫu ～は～です: khẳng định lịch sự, trợ từ は đọc là 'wa'.",
     [("です", True), ("ます", False), ("する", False), ("ある", False)]),
    ("本___読みます。", "grammar", "を là trợ từ chỉ tân ngữ: 本を読みます (đọc sách).",
     [("を", True), ("が", False), ("に", False), ("で", False)]),
    ("学校___行きます。", "grammar", "に chỉ đích đến của động từ di chuyển: 学校に行きます.",
     [("に", True), ("を", False), ("が", False), ("と", False)]),
    ("日本に行き___です。", "grammar", "～たいです diễn tả mong muốn: 行きたいです (muốn đi).",
     [("たい", True), ("ます", False), ("ない", False), ("ました", False)]),
    ("ここで写真を撮っ___もいいですか。", "grammar", "Thể て + もいいですか: xin phép. 撮る → 撮って.",
     [("て", True), ("た", False), ("ない", False), ("ます", False)]),
    ("私___猫が好きです。", "grammar", "は là trợ từ chủ đề: 私は猫が好きです (Tôi thích mèo).",
     [("は", True), ("を", False), ("に", False), ("で", False)]),
    ("漢字「日」の音読みはどれですか。", "kanji", "日 có âm On là ニチ (vd: 日曜日 = にちようび, Chủ nhật) và ジツ (vd: 休日 = きゅうじつ, ngày nghỉ). Lưu ý: 日本 đọc là にほん, ở đó 日 đọc là に.",
     [("ニチ", True), ("ゲツ", False), ("スイ", False), ("モク", False)]),
    ("漢字「山」の意味はどれですか。", "kanji", "山 (やま) nghĩa là núi.",
     [("Núi", True), ("Sông", False), ("Biển", False), ("Lửa", False)]),
    ("「水」の訓読みはどれですか。", "kanji", "水 có âm Kun là みず, âm On là スイ.",
     [("みず", True), ("すい", False), ("かわ", False), ("やま", False)]),
    ("漢字 nào có 3 nét?", "kanji", "土 có 3 nét; 日 và 木 có 4 nét; 車 có 7 nét.",
     [("土", True), ("日", False), ("木", False), ("車", False)]),
    ("「あ」のローマ字はどれですか。", "alphabet", "あ đọc là 'a' (hàng a: あいうえお).",
     [("a", True), ("e", False), ("i", False), ("o", False)]),
    ("ローマ字 “ka” viết bằng Hiragana là chữ nào?", "alphabet", "か là 'ka'; き = ki, く = ku, け = ke.",
     [("か", True), ("き", False), ("く", False), ("け", False)]),
    ("ローマ字 “shi” viết bằng Katakana là chữ nào?", "alphabet", "シ là 'shi'; ス = su, サ = sa, セ = se.",
     [("シ", True), ("ス", False), ("サ", False), ("セ", False)]),
    ("「つ」のローマ字はどれですか。", "alphabet", "つ đọc là 'tsu' (hàng t: た ち つ て と).",
     [("tsu", True), ("chi", False), ("su", False), ("tu", False)]),
]


# ---------------------------------------------------------------- Luyen nghe
# (lesson_order, title, description, audio_text, transcript_romaji,
#  translation_vi, difficulty, order_number,
#  [(question_text, explanation, [(option_text, is_correct), ...]), ...])
# Moi bai co 2 cau hoi, moi cau 4 phuong an, dung 1 dap an dung.
# Da kiem tra tung cau tieng Nhat va dap an:
# - おはようございます = chao buoi sang; いい天気 = thoi tiet dep;
# - 十時 = 10 gio; 五百円 = 500 yen; これをください = cho toi lay cai nay;
# - 右に曲がってください = hay re phai; 左にあります = o phia ben trai;
# - ベトナムから来ました = den tu Viet Nam; 学生 = hoc sinh/sinh vien;
# - ラーメンを一つください = cho toi 1 bat ramen; 水をください = cho toi nuoc.
# Am thanh: khong co file mp3 — frontend doc audio_text bang Web Speech API.
LISTENING = [
    (3, "Chào hỏi buổi sáng", "Hai người chào nhau vào buổi sáng và nói về thời tiết.",
     "おはようございます。今日はいい天気ですね。おはようございます。はい、とてもいい天気です。",
     "Ohayou gozaimasu. Kyou wa ii tenki desu ne. Ohayou gozaimasu. Hai, totemo ii tenki desu.",
     "“Chào buổi sáng. Hôm nay thời tiết đẹp nhỉ.” — “Chào buổi sáng. Vâng, thời tiết rất đẹp.”",
     1, 1,
     [("Hôm nay thời tiết như thế nào?",
       "Cả hai người đều nói 今日はいい天気ですね — hôm nay thời tiết đẹp.",
       [("Thời tiết rất đẹp", True), ("Trời đang mưa", False), ("Trời rất lạnh", False), ("Trời rất nóng", False)]),
      ("Hai người chào nhau vào lúc nào?",
       "おはようございます là câu chào buổi sáng.",
       [("Buổi sáng", True), ("Buổi trưa", False), ("Buổi tối", False), ("Nửa đêm", False)])]),
    (5, "Hỏi giờ", "Một người hỏi bây giờ là mấy giờ.",
     "すみません、今何時ですか。今、十時です。ありがとうございます。",
     "Sumimasen, ima nanji desu ka. Ima, juuji desu. Arigatou gozaimasu.",
     "“Xin lỗi, bây giờ là mấy giờ?” — “Bây giờ là mười giờ.” — “Cảm ơn.”",
     1, 2,
     [("Bây giờ là mấy giờ?",
       "Người kia trả lời: 今、十時です — bây giờ là mười giờ.",
       [("10 giờ", True), ("9 giờ", False), ("11 giờ", False), ("12 giờ", False)]),
      ("Người thứ nhất hỏi điều gì?",
       "今何時ですか nghĩa là ‘bây giờ là mấy giờ’.",
       [("Bây giờ là mấy giờ", True), ("Hôm nay là thứ mấy", False), ("Nhà ga ở đâu", False), ("Quyển sách này bao nhiêu tiền", False)])]),
    (3, "Mua đồ ở cửa hàng", "Một người khách hỏi giá sách rồi quyết định mua.",
     "すみません、この本はいくらですか。五百円です。じゃあ、これをください。",
     "Sumimasen, kono hon wa ikura desu ka. Gohyaku en desu. Jaa, kore o kudasai.",
     "“Xin lỗi, quyển sách này bao nhiêu tiền?” — “500 yên.” — “Vậy thì cho tôi lấy quyển này.”",
     1, 3,
     [("Quyển sách giá bao nhiêu?",
       "Người bán nói 五百円です — 500 yên.",
       [("500 yên", True), ("100 yên", False), ("1000 yên", False), ("50 yên", False)]),
      ("Cuối cùng người mua làm gì?",
       "これをください nghĩa là ‘cho tôi lấy cái này’ — người mua quyết định mua quyển sách.",
       [("Mua quyển sách", True), ("Hỏi đường", False), ("Trả lại quyển sách", False), ("Chỉ xem qua rồi đi", False)])]),
    (3, "Hỏi đường đến nhà ga", "Một người hỏi đường đến nhà ga.",
     "すみません、駅はどこですか。あの信号を右に曲がってください。駅は左にあります。",
     "Sumimasen, eki wa doko desu ka. Ano shingou o migi ni magatte kudasai. Eki wa hidari ni arimasu.",
     "“Xin lỗi, nhà ga ở đâu?” — “Hãy rẽ phải ở đèn tín hiệu kia. Nhà ga ở phía bên trái.”",
     2, 4,
     [("Nhà ga ở đâu?",
       "駅は左にあります — nhà ga ở phía bên trái (sau khi rẽ phải ở đèn tín hiệu).",
       [("Ở phía bên trái, sau khi rẽ phải ở đèn tín hiệu", True), ("Ở phía bên phải", False), ("Ở ngay trước mặt", False), ("Ở sau lưng", False)]),
      ("Người chỉ đường bảo rẽ hướng nào ở đèn tín hiệu?",
       "あの信号を右に曲がってください — hãy rẽ phải ở đèn tín hiệu kia.",
       [("Rẽ phải", True), ("Rẽ trái", False), ("Đi thẳng", False), ("Quay lại", False)])]),
    (3, "Giới thiệu bản thân", "An giới thiệu bản thân lần đầu gặp.",
     "はじめまして。私はアンです。ベトナムから来ました。学生です。よろしくおねがいします。",
     "Hajimemashite. Watashi wa An desu. Betonamu kara kimashita. Gakusei desu. Yoroshiku onegai shimasu.",
     "“Rất vui được gặp bạn. Tôi là An. Tôi đến từ Việt Nam. Tôi là học sinh/sinh viên. Mong được giúp đỡ.”",
     2, 5,
     [("An đến từ đâu?",
       "ベトナムから来ました — tôi đến từ Việt Nam.",
       [("Việt Nam", True), ("Nhật Bản", False), ("Trung Quốc", False), ("Hàn Quốc", False)]),
      ("An là gì?",
       "学生です — tôi là học sinh/sinh viên.",
       [("Học sinh/sinh viên", True), ("Giáo viên", False), ("Nhân viên công ty", False), ("Bác sĩ", False)])]),
    (3, "Đặt món ăn", "Một người khách gọi món ở quán ăn.",
     "すみません、ラーメンを一つください。はい、ラーメンを一つですね。飲み物はいかがですか。水をください。",
     "Sumimasen, raamen o hitotsu kudasai. Hai, raamen o hitotsu desu ne. Nomimono wa ikaga desu ka. Mizu o kudasai.",
     "“Xin lỗi, cho tôi một bát mì ramen.” — “Vâng, một bát ramen. Đồ uống thì sao ạ?” — “Cho tôi nước.”",
     2, 6,
     [("Người khách gọi món gì?",
       "ラーメンを一つください — cho tôi một bát mì ramen.",
       [("Một bát mì ramen", True), ("Một bát cơm", False), ("Một chiếc bánh mì", False), ("Một bát súp", False)]),
      ("Người khách uống gì?",
       "水をください — cho tôi nước.",
       [("Nước", True), ("Trà", False), ("Cà phê", False), ("Nước trái cây", False)])]),
]


# ------------------------------------------------------------------ upsert
def _upsert(model, key, values, create_defaults=None):
    """Tim dong theo khoa tu nhien `key`; chua co thi tao, co roi thi
    cap nhat cac truong noi dung trong `values` ve gia tri seed
    (QA-03: sua loi noi dung phai toi duoc DB da seed). Tra
    (obj, created, updated). Truong khong nam trong `values` (vd
    audio_url, is_active) duoc giu nguyen khi cap nhat."""
    obj = model.query.filter_by(**key).first()
    if obj is None:
        obj = model(**key, **(create_defaults or {}), **values)
        db.session.add(obj)
        db.session.flush()
        return obj, True, False
    changed = False
    for field, value in values.items():
        if getattr(obj, field) != value:
            setattr(obj, field, value)
            changed = True
    return obj, False, changed


def _report(name, added, updated, total):
    print(f"{name}: them {added}, cap nhat {updated} (tong {total})")


def seed_listening(lesson_by_order):
    added = updated = 0
    for row in LISTENING:
        (lesson_order, title, desc, audio_text, romaji, translation,
         difficulty, order, questions) = row
        ex, created, changed = _upsert(
            ListeningExercise, {"title": title},
            {
                "lesson_id": lesson_by_order.get(lesson_order),
                "description": desc, "level": "N5",
                "audio_text": audio_text, "transcript_jp": audio_text,
                "transcript_romaji": romaji, "translation_vi": translation,
                "difficulty": difficulty, "order_number": order,
            },
            create_defaults={"is_active": True, "audio_url": None,
                             "total_questions": 0},
        )
        added += created
        updated += changed
        for text, expl, options in questions:
            q, q_created, q_changed = _upsert(
                ListeningQuestion,
                {"exercise_id": ex.id, "question_text": text},
                {"explanation": expl},
            )
            added += q_created
            updated += q_changed
            for opt_text, is_ok in options:
                _o, o_created, o_changed = _upsert(
                    ListeningOption,
                    {"question_id": q.id, "option_text": opt_text},
                    {"is_correct": is_ok},
                )
                added += o_created
                updated += o_changed
        ex.total_questions = ListeningQuestion.query.filter_by(
            exercise_id=ex.id).count()
    db.session.commit()
    _report("listening", added, updated, ListeningExercise.query.count())


def seed_users():
    # 2 tai khoan demo nhan dien bang email @n5.local:
    #   adminloi / @adminloi (ADMIN, admin@n5.local)
    #   user     / user123   (USER,  user@n5.local)
    # DB cu (ten admin cu, mat khau demo cu): chay lai seed se doi ten
    # admin -> adminloi (giu nguyen id + du lieu lien quan) va dat lai
    # mat khau demo. Chi 2 tai khoan demo nay moi bi dat lai mat khau;
    # tai khoan thuong (ke ca trung ten adminloi/user nhung khac email)
    # khong bao gio bi dung vao - truong hop do bo qua va in canh bao.
    # Mat khau chi ghi lai khi khong khop, nen seed lan 2 khong doi gi.
    from sqlalchemy import func

    def by_username(name):
        return User.query.filter(func.lower(User.username) == name).first()

    def by_email(email):
        return User.query.filter(func.lower(User.email) == email).first()

    added = updated = 0
    for username, email, password, full_name, role in [
        ("adminloi", "admin@n5.local", "@adminloi", "Quản trị viên", "ADMIN"),
        ("user", "user@n5.local", "user123", "Học viên demo", "USER"),
    ]:
        demo = by_email(email)
        name_holder = by_username(username)
        if name_holder is not None and name_holder is not demo:
            print(f"users: CANH BAO ten '{username}' da thuoc ve tai khoan "
                  f"khac ({name_holder.email}), bo qua tai khoan demo nay, "
                  "khong ghi de du lieu nguoi dung")
            continue
        if demo is None:
            db.session.add(User(
                username=username, email=email,
                password_hash=bcrypt.generate_password_hash(password).decode("utf-8"),
                full_name=full_name, role=role,
            ))
            added += 1
            continue
        changed = False
        if demo.username != username:
            demo.username = username
            changed = True
        if demo.role != role:
            demo.role = role
            changed = True
        if not bcrypt.check_password_hash(demo.password_hash, password):
            demo.password_hash = bcrypt.generate_password_hash(
                password).decode("utf-8")
            changed = True
        if changed:
            updated += 1
    db.session.commit()
    print(f"users: them {added}, cap nhat {updated} tai khoan demo "
          f"(tong {User.query.count()})")


def seed_lessons():
    added = updated = 0
    for title, desc, ltype, order, level in LESSONS:
        _obj, created, changed = _upsert(
            Lesson, {"title": title},
            {"description": desc, "lesson_type": ltype,
             "order_number": order, "level": level},
            create_defaults={"is_active": True},
        )
        added += created
        updated += changed
    db.session.commit()
    _report("lessons", added, updated, Lesson.query.count())


def seed_alphabets():
    added = updated = 0
    rows = [(char, romaji, group, atype, VI_HINT.get(romaji, romaji))
            for data, atype in ((HIRAGANA_ROWS, "HIRAGANA"),
                                (KATAKANA_ROWS, "KATAKANA"))
            for char, romaji, group in data]
    rows += [(char, romaji, group, atype, VI_HINT.get(romaji, romaji))
             for data, atype, group in ALPHABET_EXTRA
             for char, romaji in data]
    rows += [(char, romaji, group, atype, meaning)
             for char, romaji, group, atype, meaning in ALPHABET_SPECIAL]
    for char, romaji, group, atype, meaning in rows:
        _obj, created, changed = _upsert(
            Alphabet, {"character": char, "alphabet_type": atype},
            {"romaji": romaji, "meaning_vi": meaning, "group_name": group},
            create_defaults={"audio_url": None},
        )
        added += created
        updated += changed
    db.session.commit()
    _report("alphabets", added, updated, Alphabet.query.count())


def seed_vocabulary(lesson_by_order):
    added = updated = 0
    rows = [(lesson_by_order.get(order), "N5", jp, hira, roma, meaning,
             wtype, ex_jp, ex_roma, ex_vi)
            for order, jp, hira, roma, meaning, wtype, ex_jp, ex_roma, ex_vi
            in VOCAB]
    for level, words in ADVANCED_VOCAB.items():
        lesson_id = lesson_by_order.get(ADVANCED_LESSON_ORDER[level])
        rows += [(lesson_id, level, jp, hira, roma, meaning, wtype,
                  ex_jp, ex_roma, ex_vi)
                 for jp, hira, roma, meaning, wtype, ex_jp, ex_roma, ex_vi
                 in words]
    for level, words in WORK_VOCAB.items():
        lesson_id = lesson_by_order.get(WORK_LESSON_ORDER[level])
        rows += [(lesson_id, level, jp, hira, roma, meaning, wtype,
                  ex_jp, ex_roma, ex_vi)
                 for jp, hira, roma, meaning, wtype, ex_jp, ex_roma, ex_vi
                 in words]
    for (lesson_id, level, jp, hira, roma, meaning, wtype,
         ex_jp, ex_roma, ex_vi) in rows:
        _obj, created, changed = _upsert(
            Vocabulary, {"japanese": jp, "level": level},
            {"lesson_id": lesson_id, "hiragana": hira, "romaji": roma,
             "meaning_vi": meaning, "word_type": wtype,
             "example_jp": ex_jp, "example_romaji": ex_roma,
             "example_vi": ex_vi},
            create_defaults={"audio_url": None},
        )
        added += created
        updated += changed
    db.session.commit()
    _report("vocabulary", added, updated, Vocabulary.query.count())


def seed_grammar(lesson_by_order):
    added = updated = 0
    rows = [(lesson_by_order.get(order), "N5", pattern, roma, meaning,
             expl, ex_jp, ex_roma, ex_vi)
            for order, pattern, roma, meaning, expl, ex_jp, ex_roma, ex_vi
            in GRAMMAR]
    for level, patterns in ADVANCED_GRAMMAR.items():
        lesson_id = lesson_by_order.get(ADVANCED_LESSON_ORDER[level])
        rows += [(lesson_id, level, pattern, roma, meaning, expl,
                  ex_jp, ex_roma, ex_vi)
                 for pattern, roma, meaning, expl, ex_jp, ex_roma, ex_vi
                 in patterns]
    for (lesson_id, level, pattern, roma, meaning, expl,
         ex_jp, ex_roma, ex_vi) in rows:
        _obj, created, changed = _upsert(
            Grammar, {"grammar_pattern": pattern, "level": level},
            {"lesson_id": lesson_id, "romaji": roma, "meaning_vi": meaning,
             "explanation": expl, "example_jp": ex_jp,
             "example_romaji": ex_roma, "example_vi": ex_vi},
        )
        added += created
        updated += changed
    db.session.commit()
    _report("grammar", added, updated, Grammar.query.count())


def seed_kanji(lesson_by_order):
    added = updated = 0
    rows = [(lesson_by_order.get(order), "N5", char, meaning, onyomi,
             kunyomi, strokes, example)
            for order, char, meaning, onyomi, kunyomi, strokes, example
            in KANJI]
    for level, items in ADVANCED_KANJI.items():
        lesson_id = lesson_by_order.get(ADVANCED_LESSON_ORDER[level])
        rows += [(lesson_id, level, char, meaning, onyomi, kunyomi,
                  strokes, example)
                 for char, meaning, onyomi, kunyomi, strokes, example
                 in items]
    for (lesson_id, level, char, meaning, onyomi, kunyomi,
         strokes, example) in rows:
        on_roma, kun_roma, ex_roma = KANJI_ROMAJI.get(
            (level, char), ("", "", ""))
        _obj, created, changed = _upsert(
            Kanji, {"character": char, "level": level},
            {"lesson_id": lesson_id, "meaning_vi": meaning,
             "onyomi": onyomi or None, "kunyomi": kunyomi or None,
             "onyomi_romaji": on_roma or None,
             "kunyomi_romaji": kun_roma or None,
             "stroke_count": strokes, "example": example,
             "example_romaji": ex_roma or None},
            create_defaults={"audio_url": None},
        )
        added += created
        updated += changed
    db.session.commit()
    _report("kanji", added, updated, Kanji.query.count())


def seed_exams():
    added = updated = 0
    exam, created, changed = _upsert(
        Exam, {"title": "Đề thi thử N5 — Tổng hợp"},
        {"description": "20 câu trắc nghiệm tổng hợp từ vựng, ngữ pháp, "
                        "Kanji và bảng chữ cái N5. Điểm đạt: 60/100.",
         "duration_minutes": 30, "pass_score": 60},
        create_defaults={"is_active": True, "total_questions": 0},
    )
    added += created
    updated += changed
    for text, qtype, expl, options in EXAM_QUESTIONS:
        q, q_created, q_changed = _upsert(
            Question, {"exam_id": exam.id, "question_text": text},
            {"question_type": qtype, "explanation": expl, "points": 1},
            create_defaults={"audio_url": None},
        )
        added += q_created
        updated += q_changed
        for opt_text, is_ok in options:
            _o, o_created, o_changed = _upsert(
                QuestionOption,
                {"question_id": q.id, "option_text": opt_text},
                {"is_correct": is_ok},
            )
            added += o_created
            updated += o_changed
    exam.total_questions = Question.query.filter_by(exam_id=exam.id).count()
    db.session.commit()
    _report("exams", added, updated, Exam.query.count())


def stamp_alembic_head():
    """QA-04: DB do seed tao bang create_all() khong co alembic_version
    nen `flask db upgrade` se chay migration tu dau va loi "table
    alphabets already exists". Schema sau create_all() (+ cot level bo
    sung) dung bang schema o migration head, nen stamp head la dung.
    An toan khi da stamp roi (no-op) va voi Postgres (dung engine cua
    app). Loi stamp khong lam hong seed: chi canh bao."""
    try:
        from flask_migrate import stamp
        directory = os.path.join(
            os.path.abspath(os.path.dirname(__file__)), "migrations")
        stamp(directory=directory, revision="head")
        print("alembic: da stamp head (flask db upgrade se la no-op)")
    except Exception as exc:  # noqa: BLE001 - seed van dung duoc
        print(f"alembic: CANH BAO khong stamp duoc ({exc}); "
              "hay chay `flask db stamp head` thu cong")


def ensure_level_columns():
    """DB cu (chua chay flask db upgrade) thieu cot level: tu bo sung de
    chay seed.py truc tiep van duoc. Migration 5aa4825de48c la cach chuan
    khi deploy; ham nay chi la duong tat an toan cho may local cu."""
    inspector = inspect(db.engine)
    tables = set(inspector.get_table_names())
    for table in ("vocabulary", "grammar", "kanji"):
        if table not in tables:
            continue
        columns = {c["name"] for c in inspector.get_columns(table)}
        if "level" not in columns:
            with db.engine.begin() as conn:
                conn.execute(text(
                    f"ALTER TABLE {table} ADD COLUMN level VARCHAR(10) "
                    "NOT NULL DEFAULT 'N5'"
                ))
                conn.execute(text(
                    f"CREATE INDEX IF NOT EXISTS ix_{table}_level ON {table} (level)"
                ))
            print(f"{table}: da bo sung cot level (mac dinh N5)")


def ensure_kanji_romaji_columns():
    """DB cu (truoc migration b7c9d2e41a05) thieu 3 cot romaji cua
    kanji: tu bo sung de chay seed.py truc tiep van duoc va romaji toi
    duoc DB da seed. Migration la cach chuan khi deploy."""
    inspector = inspect(db.engine)
    if "kanji" not in set(inspector.get_table_names()):
        return
    columns = {c["name"] for c in inspector.get_columns("kanji")}
    for column, ddl_type in (("onyomi_romaji", "VARCHAR(100)"),
                             ("kunyomi_romaji", "VARCHAR(100)"),
                             ("example_romaji", "TEXT")):
        if column not in columns:
            with db.engine.begin() as conn:
                conn.execute(text(
                    f"ALTER TABLE kanji ADD COLUMN {column} {ddl_type}"
                ))
            print(f"kanji: da bo sung cot {column}")


def main():
    app = create_app()
    with app.app_context():
        db.create_all()
        ensure_level_columns()
        ensure_kanji_romaji_columns()
        seed_users()
        seed_lessons()
        lesson_by_order = {l.order_number: l.id for l in Lesson.query.all()}
        seed_alphabets()
        seed_vocabulary(lesson_by_order)
        seed_grammar(lesson_by_order)
        seed_kanji(lesson_by_order)
        seed_exams()
        seed_listening(lesson_by_order)
        stamp_alembic_head()
        print("--- KET QUA ---")
        print("users:", User.query.count())
        print("lessons:", Lesson.query.count())
        print("alphabets:", Alphabet.query.count(),
              "(HIRAGANA:", Alphabet.query.filter_by(alphabet_type="HIRAGANA").count(),
              "KATAKANA:", Alphabet.query.filter_by(alphabet_type="KATAKANA").count(), ")")
        for name, model in (("vocabulary", Vocabulary), ("grammar", Grammar),
                            ("kanji", Kanji)):
            by_level = {lv: model.query.filter_by(level=lv).count()
                        for lv in ("N5", "N4", "N3", "N2", "N1")}
            print(f"{name}:", model.query.count(), by_level)
        print("exams:", Exam.query.count())
        print("questions:", Question.query.count())
        print("question_options:", QuestionOption.query.count())
        print("listening_exercises:", ListeningExercise.query.count())
        print("listening_questions:", ListeningQuestion.query.count())
        print("listening_options:", ListeningOption.query.count())
        print("listening_attempts:", ListeningAttempt.query.count())


if __name__ == "__main__":
    main()
