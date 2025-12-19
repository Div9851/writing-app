-- サンプル問題データ
INSERT INTO questions (japanese_text, english_text) VALUES
  ('私はペンを持っています。', 'I have a pen.'),
  ('彼女は学生です。', 'She is a student.'),
  ('私たちは公園に行きます。', 'We go to the park.'),
  ('彼は本を読んでいます。', 'He is reading a book.'),
  ('それは美しい花です。', 'It is a beautiful flower.'),
  ('私は毎日英語を勉強します。', 'I study English every day.'),
  ('彼らは友達です。', 'They are friends.'),
  ('私は犬が好きです。', 'I like dogs.'),
  ('彼女は料理が上手です。', 'She is good at cooking.'),
  ('今日は晴れています。', 'It is sunny today.');

-- 各問題の初期進捗レコードを作成
INSERT INTO user_progress (question_id, easiness_factor, interval, repetitions, next_review_date)
SELECT 
  id,
  2.5,
  0,
  0,
  CURRENT_TIMESTAMP
FROM questions;
