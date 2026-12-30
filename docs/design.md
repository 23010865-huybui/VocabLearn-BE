# Mô hình dữ liệu đề xuất · Sprint 1

[Quay lại hồ sơ nghiệm thu](../SPRINT-1.md). Sơ đồ này dùng để xin duyệt trước khi viết migration. Các bảng đang chạy được mô tả riêng trong hồ sơ.

![Quan hệ chính của bài học và lịch ôn](erd.png)

## Khóa và quan hệ cần bổ sung

Giữ các quan hệ hiện tại giữa bài, đề, lựa chọn và đáp án. Sơ đồ sau tập trung vào các thay đổi. Trong giai đoạn đầu, card_id tham chiếu vocabulary.id. Các cột cùng mang PK trong một bảng tạo thành khóa ghép.

```mermaid
erDiagram
    users ||--o| learning_preferences : configures
    users ||--o{ user_topics : follows
    topics ||--o{ user_topics : attracts
    topics ||--o{ lessons : groups
    lessons ||--o{ lesson_cards : contains
    vocabulary ||--o{ lesson_cards : appears
    lessons ||--o{ quizzes : tests
    quizzes ||--o{ questions : contains
    lesson_cards ||--o{ questions : targets
    users ||--o{ study_sessions : opens
    lessons ||--o{ study_sessions : covers
    study_sessions ||--o{ quiz_attempts : includes
    users ||--o{ quiz_attempts : submits
    quizzes ||--o{ quiz_attempts : defines
    quiz_attempts ||--o{ quiz_answers : records
    questions ||--o{ quiz_answers : receives
    quiz_answers ||--o| first_grades : counts
    study_sessions ||--o{ first_grades : limits
    vocabulary ||--o{ first_grades : assessed
    users ||--o{ review_progress : tracks
    vocabulary ||--o{ review_progress : scheduled
    users {
        string id PK
        string email UK
        string status
    }
    learning_preferences {
        string user_id PK, FK
        string cefr
        int daily_goal
    }
    user_topics {
        string user_id PK, FK
        string topic_id PK, FK
    }
    questions {
        string id PK
        string quiz_id FK
        string lesson_id FK
        string card_id FK
        string question_type
    }
    quiz_attempts {
        string id PK
        string session_id FK
        string user_id FK
        string quiz_id FK
        bigint submitted_at
        int correct_count
        int graded_count
    }
    quiz_answers {
        string attempt_id PK, FK
        string question_id PK, FK
        json response
        json snapshot
        boolean correct
    }
    first_grades {
        string session_id PK, FK
        string card_id PK, FK
        string attempt_id FK
        string question_id FK
        bigint graded_at
    }
    review_progress {
        string user_id PK, FK
        string card_id PK, FK
        int memory_level
        bigint first_graded_at
        bigint due
    }
```

## Từ điển dữ liệu và ràng buộc

| Nhóm | Quy tắc |
|---|---|
| Tài khoản | status nhận active hoặc locked. Khi khóa, thu hồi phiên và từ chối truy cập. daily_goal là số nguyên dương, cefr từ A1 đến C2. |
| Nội dung | Thêm created_at, updated_at và hidden_at cho nội dung quản trị. vocabulary bổ sung phonetic và example_translation. Bài bị ẩn vẫn giữ lịch sử. |
| Câu hỏi | Cặp (lesson_id, card_id) phải có trong lesson_cards. Kiểm tra đề thuộc đúng bài. Với câu nối nhiều cặp, lưu kết quả riêng cho từng từ theo từng câu con. |
| Lượt làm | Phiên và đề phải cùng bài, người nộp phải là chủ phiên. Kiểm tra trong giao dịch trước khi ghi. submitted_at trống nghĩa là chưa nộp. |
| Câu trả lời | response chứa lựa chọn hoặc nội dung nhập. snapshot giữ đề, lựa chọn và đáp án tại lúc chấm. option_no cho phép trống với dạng nhập chữ. Không trả đáp án trước khi chấm. |
| Lần chấm đầu | FK (attempt_id, question_id) trỏ đến quiz_answers, thêm UNIQUE cho cặp này. Kiểm tra lần làm thuộc phiên và câu hỏi đúng từ. Chỉ bản ghi mới của cặp (session_id, card_id) được đổi lịch. |
| Lịch ôn | Mức từ 0 đến 5. Chỉ tạo dòng khi chấm lần đầu. Lưu thời điểm Unix mili giây, lập chỉ mục (user_id, due, card_id). |

## Minh họa khi nghiệm thu

1. A và B cùng học airport ở mức 2. A chỉ lật thẻ nên mức vẫn là 2.
2. A làm đúng lúc 08 giờ ngày 01/03, lên mức 3 và ôn ngày 08/03. B làm sai, xuống mức 1 và ôn ngày 02/03.
3. B luyện lại đúng trong phiên đó. Lưu câu trả lời nhưng giữ nguyên mức 1. Nếu gửi lại cùng lượt đã nộp, trả kết quả cũ.
4. Khi ghi lịch lỗi, hoàn tác cả điểm và câu trả lời. Mở lại lịch của A để kiểm tra hai tài khoản độc lập.

## Điểm cần mentor chốt

- Có dùng câu đầu tiên được chấm theo thứ tự câu trong phiên để cập nhật mức nhớ không?
- Nếu duyệt FR-14, tách vocabulary_senses(id PK, vocabulary_id FK, meaning, example, translation), thêm sense_id trên lesson_cards và cho câu hỏi dùng nghĩa của thẻ. Ràng buộc nghĩa phải thuộc đúng từ. Giữ lịch theo người và từ.
- Khi chuyển từ bộ mẫu, có giữ tiến độ tài khoản để đối chiếu hay bắt đầu lại sau lần chấm thật đầu tiên? Không tự gán dữ liệu khách cho tài khoản.
