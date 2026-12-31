import type { Database } from './database.module';
export type Command = [string, (number | string)[]];
const data = `Gia đình|Family|A1|🏡|Nói về những người thân yêu|My # lives in Hanoi.|# của tôi sống ở Hà Nội.
mother|mẹ|ˈmʌðər|👩
father|bố|ˈfɑːðər|👨
brother|anh trai|ˈbrʌðər|👦
sister|chị gái|ˈsɪstər|👧
aunt|cô, dì|ænt|👩‍🦱
uncle|chú, bác|ˈʌŋkəl|👨‍🦱
cousin|anh chị em họ|ˈkʌzən|🧑
grandmother|bà|ˈɡrænmʌðər|👵
grandfather|ông|ˈɡrænfɑːðər|👴
nephew|cháu trai|ˈnefjuː|👦

Động vật|Animals|A1|🦊|Khám phá thế giới động vật|The # is resting.|Con # đang nghỉ ngơi.
cat|mèo|kæt|🐈
dog|chó|dɔːɡ|🐕
elephant|voi|ˈelɪfənt|🐘
fox|cáo|fɑːks|🦊
tiger|hổ|ˈtaɪɡər|🐅
lion|sư tử|ˈlaɪən|🦁
horse|ngựa|hɔːrs|🐎
rabbit|thỏ|ˈræbɪt|🐇
panda|gấu trúc|ˈpændə|🐼
bear|gấu|ber|🐻

Đồ ăn|Food|A1|🍱|Gọi món và nói về bữa ăn|We had # for lunch.|Bữa trưa chúng tôi ăn #.
rice|cơm|raɪs|🍚
chicken|thịt gà|ˈtʃɪkɪn|🍗
soup|súp|suːp|🥣
bread|bánh mì|bred|🍞
fish|cá|fɪʃ|🐟
beef|thịt bò|biːf|🥩
salad|rau trộn|ˈsæləd|🥗
noodles|mì|ˈnuːdəlz|🍜
pizza|bánh pizza|ˈpiːtsə|🍕
pasta|mì Ý|ˈpɑːstə|🍝

Du lịch|Travel|A2|✈️|Từ sân bay đến điểm nghỉ chân|We walked to the #.|Chúng tôi đi bộ đến #.
airport|sân bay|ˈerpɔːrt|🛫
station|nhà ga|ˈsteɪʃən|🚉
hotel|khách sạn|hoʊˈtel|🏨
beach|bãi biển|biːtʃ|🏖️
museum|bảo tàng|mjuˈziːəm|🏛️
island|đảo|ˈaɪlənd|🏝️|We sailed to the island.|Chúng tôi đi thuyền ra đảo.
bridge|cầu|brɪdʒ|🌉
market|chợ|ˈmɑːrkɪt|🛍️
harbor|bến cảng|ˈhɑːrbər|⚓
castle|lâu đài|ˈkæsəl|🏰

Công nghệ|Technology|B1|💻|Thiết bị và cuộc sống số|Please check the #.|Vui lòng kiểm tra #.
keyboard|bàn phím|ˈkiːbɔːrd|⌨️
screen|màn hình|skriːn|🖥️
printer|máy in|ˈprɪntər|🖨️
camera|máy ảnh|ˈkæmərə|📷
network|mạng|ˈnetwɜːrk|🌐
battery|pin|ˈbætəri|🔋
software|phần mềm|ˈsɔːftwer|💾
password|mật khẩu|ˈpæswɜːrd|🔑
cable|dây cáp|ˈkeɪbəl|🔌
file|tệp|faɪl|📁

Giáo dục|Education|B1|🎓|Học tập và hoạt động ở trường|We discussed the # in class.|Chúng tôi thảo luận về # trong lớp.
assignment|bài tập được giao|əˈsaɪnmənt|📝
lecture|bài giảng|ˈlektʃər|👨‍🏫
exam|kỳ thi|ɪɡˈzæm|📄
textbook|sách giáo khoa|ˈtekstbʊk|📚
essay|bài luận|ˈeseɪ|✍️
project|dự án|ˈprɑːdʒekt|📌
chapter|chương sách|ˈtʃæptər|📖
scholarship|học bổng|ˈskɑːlərʃɪp|🎓
experiment|thí nghiệm|ɪkˈsperɪmənt|🧪
timetable|thời khóa biểu|ˈtaɪmteɪbəl|📅

Công việc|Work|B2|💼|Công việc và quản lý dự án|Please review the # before Friday.|Vui lòng xem lại # trước thứ Sáu.
contract|hợp đồng|ˈkɑːntrækt|📜
budget|ngân sách|ˈbʌdʒɪt|💰
proposal|đề xuất|prəˈpoʊzəl|📋
deadline|hạn chót|ˈdedlaɪn|⏳
schedule|lịch trình|ˈskedʒuːl|🗓️
report|báo cáo|rɪˈpɔːrt|📈
invoice|hóa đơn|ˈɪnvɔɪs|🧾
strategy|chiến lược|ˈstrætədʒi|♟️
agenda|chương trình nghị sự|əˈdʒendə|📑
forecast|dự báo|ˈfɔːrkæst|🔭

Giao tiếp|Communication|A2|💬|Động từ trong hội thoại|Please # the question.|Hãy # câu hỏi.
answer|trả lời|ˈænsər|💬
repeat|lặp lại|rɪˈpiːt|🔁
read|đọc|riːd|📖
write|viết|raɪt|✏️
translate|dịch|trænsˈleɪt|🌐
explain|giải thích|ɪkˈspleɪn|💡
ask|hỏi|æsk|❓|May I ask you something?|Tôi có thể hỏi bạn một điều không?
listen|lắng nghe|ˈlɪsən|👂|Please listen to me.|Hãy lắng nghe tôi.
speak|nói|spiːk|🗣️|I speak English.|Tôi nói tiếng Anh.
greet|chào hỏi|ɡriːt|👋|We greet our guests.|Chúng tôi chào đón khách.

Môi trường|Environment|C1|🌱|Những thách thức của tự nhiên|The article explores #.|Bài viết tìm hiểu về #.
biodiversity|đa dạng sinh học|ˌbaɪoʊdaɪˈvɜːrsəti|🦋
deforestation|nạn phá rừng|diːˌfɔːrɪˈsteɪʃən|🪵
erosion|sự xói mòn|ɪˈroʊʒən|🏜️
conservation|sự bảo tồn|ˌkɑːnsərˈveɪʃən|🌿
sustainability|tính bền vững|səˌsteɪnəˈbɪləti|♻️
contamination|sự nhiễm bẩn|kənˌtæməˈneɪʃən|☣️
reforestation|việc trồng lại rừng|riːˌfɔːrɪˈsteɪʃən|🌳
extinction|sự tuyệt chủng|ɪkˈstɪŋkʃən|🦕
drought|hạn hán|draʊt|☀️
depletion|sự cạn kiệt|dɪˈpliːʃən|🪫

Sắc thái cảm xúc|Emotions|C2|🎭|Diễn tả cảm xúc tinh tế|She felt # after the meeting.|Sau cuộc họp cô ấy cảm thấy #.
apprehensive|lo ngại|ˌæprɪˈhensɪv|😟
elated|vô cùng phấn khởi|ɪˈleɪtɪd|🤩
despondent|chán nản|dɪˈspɑːndənt|😞
bewildered|hoang mang|bɪˈwɪldərd|😵
indignant|phẫn nộ|ɪnˈdɪɡnənt|😠
exasperated|bực bội tột độ|ɪɡˈzæspəreɪtɪd|😤
disheartened|nản lòng|dɪsˈhɑːrtənd|😔
overjoyed|vui sướng tột độ|ˌoʊvərˈdʒɔɪd|🥳
uneasy|bất an|ʌnˈiːzi|😰
nostalgic|hoài niệm|nɑːˈstældʒɪk|🌅`;

export async function seedCatalog(db: Database) {
  if (
    (
      await db.rows(
        'SELECT version_id FROM platform_versions WHERE version_id=1',
      )
    ).length
  ) {
    await seedQuestions(db);
    return connectQuestions(db);
  }
  const commands: Command[] = [['INSERT INTO platform_versions VALUES(1)', []]];
  const prev = await db.rows('SELECT id,name FROM topics');
  const existing = await db.rows('SELECT id,word,meaning FROM vocabulary');
  for (const [i, block] of data.split('\n\n').entries()) {
    const [header, ...words] = block.split('\n');
    const [name, en, level, image, description, sample, vi] = header.split('|');
    const match = prev.find((t) => t.name === name);
    const topic = String(match?.id ?? 'topic-' + i);
    const lesson = 'unit-' + i;
    if (!match)
      commands.push([
        'INSERT INTO topics(id,name,english,level,image,description) VALUES(?,?,?,?,?,?)',
        [topic, name, en, level, image, description],
      ]);
    commands.push(
      [
        'INSERT INTO lessons(id,topic_id,title) VALUES(?,?,?)',
        [lesson, topic, name],
      ],
      [
        'INSERT INTO quizzes(id,lesson_id,title,difficulty) VALUES(?,?,?,?)',
        ['quiz-' + i, lesson, name, level],
      ],
    );
    for (const [j, line] of words.entries()) {
      const [word, meaning, ipa, icon, example, translation] = line.split('|');
      const old = existing.find(
        (v) => v.word === word && v.meaning === meaning,
      );
      const id = String(old?.id ?? 'term-' + i + '-' + j);
      if (!old)
        commands.push([
          'INSERT INTO vocabulary(id,word,meaning,ipa,image,example,translation,cefr,part_of_speech) VALUES(?,?,?,?,?,?,?,?,?)',
          [
            id,
            word,
            meaning,
            '/' + ipa + '/',
            icon,
            example ?? sample.replace('#', word),
            translation ?? vi.replace('#', meaning.split(',')[0]),
            level,
            i === 7 ? 'Động từ' : i === 9 ? 'Tính từ' : 'Danh từ',
          ],
        ]);
      commands.push([
        'INSERT INTO lesson_cards(lesson_id,card_id,position_no) VALUES(?,?,?)',
        [lesson, id, j + 1],
      ]);
    }
  }
  for (const [index, title] of [
    'Khởi đầu',
    'Chăm chỉ',
    'Nhà thám hiểm',
    'Bậc thầy',
  ].entries())
    commands.push([
      'INSERT INTO achievements(id,name,threshold,symbol) VALUES(?,?,?,?)',
      [
        'badge-' + index,
        title,
        [10, 100, 500, 1000][index],
        ['🌱', '🔥', '🧭', '🏆'][index],
      ],
    ]);
  await db.batch(commands);
  await seedQuestions(db, true);
  await connectQuestions(db);
}

async function seedQuestions(db: Database, fresh = false) {
  if (
    (
      await db.rows(
        'SELECT version_id FROM platform_versions WHERE version_id=2',
      )
    ).length
  )
    return;
  const commands: Command[] = [['INSERT INTO platform_versions VALUES(2)', []]];
  const quizzes = await db.rows('SELECT id FROM quizzes');
  for (const [i, block] of data.split('\n\n').entries()) {
    const quiz = 'quiz-' + i;
    if (!fresh && !quizzes.some((q) => q.id === quiz)) continue;
    const words = block
      .split('\n')
      .slice(1)
      .map((x) => x.split('|'));
    for (const [j, [word, meaning, ipa]] of words.entries()) {
      const question = 'q-' + i + '-' + j;
      commands.push([
        'INSERT INTO questions(id,quiz_id,prompt,explanation) VALUES(?,?,?,?)',
        [
          question,
          quiz,
          '“' + word + '” có nghĩa là gì?',
          word + ' /' + ipa + '/ · ' + meaning,
        ],
      ]);
      for (let n = 0; n < 4; n++)
        commands.push([
          'INSERT INTO answer_options(question_id,option_no,content) VALUES(?,?,?)',
          [question, n + 1, words[(j + n) % words.length][1]],
        ]);
      commands.push([
        'INSERT INTO answer_keys(question_id,option_no) VALUES(?,1)',
        [question],
      ]);
    }
  }
  await db.batch(commands);
}

async function connectQuestions(db: Database) {
  if (
    (
      await db.rows(
        'SELECT version_id FROM platform_versions WHERE version_id=3',
      )
    ).length
  )
    return;
  const commands: Command[] = [['INSERT INTO platform_versions VALUES(3)', []]];
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++) {
      const word = data.split('\n\n')[i].split('\n')[j + 1].split('|')[0];
      commands.push([
        'INSERT INTO question_words(question_id,card_id) SELECT q.id,c.card_id FROM questions q JOIN quizzes z ON z.id=q.quiz_id JOIN lesson_cards c ON c.lesson_id=z.lesson_id JOIN vocabulary v ON v.id=c.card_id WHERE q.id=? AND v.word=? ORDER BY c.position_no LIMIT 1',
        ['q-' + i + '-' + j, word],
      ]);
    }
  await db.batch(commands);
}
