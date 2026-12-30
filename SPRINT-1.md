# Sprint 1 · Thiết kế dữ liệu và màn hình

**Hạn theo task IOC 05/01/2027 · Bản trình mentor duyệt**

Mở [ERD hiện tại](#erd) và [phác thảo màn hình](#screens). Dữ liệu minh họa trên màn hình là giả định. Đối chiếu với bốn sheet Chức năng, Phân tích, Lịch ôn và Kiểm thử ngày 30/12/2026.

[Xem ERD đề xuất, từ điển dữ liệu và kịch bản nghiệm thu](docs/design.md)

[22 phác thảo, bản điện thoại, trạng thái và sơ đồ luồng trong repo FE](https://github.com/23010865-huybui/VocabLearn-FE/blob/246d97eede519de3471978ed093804089f7925ac/SCREENS.md)

[Quy tắc nghiệp vụ và 14 quyết định chờ mentor duyệt](docs/business-rules.md)

## Phạm vi và khoảng trống

| Mã | Đã có trong mã nguồn | Cần hoàn thiện | Ca nghiệm thu |
|---|---|---|---|
| FR-01 | Đăng ký, đăng nhập, đăng xuất, làm mới phiên, phân quyền, chặn tài khoản bị khóa và thu hồi phiên | Đổi mật khẩu khi đăng nhập | 01–02 |
| FR-02 | Có trình độ trên từ | Hồ sơ học, mục tiêu ngày, sở thích và gợi ý bài | 03 |
| FR-03 | Có bảng từ và chủ đề | API tìm từ/nghĩa, lọc, phân trang, phiên âm, bản dịch và giao diện | 04 |
| FR-04 | Lật và tự đánh giá 6 thẻ mẫu, lưu tiến độ | Chọn bài từ DB, nghe và xử lý thiếu âm thanh, tách đánh giá khỏi điểm | 05–06 |
| FR-05 | Có bảng trắc nghiệm và lượt làm | Liên kết câu với từ, chấm trên server, lưu điểm và chống nộp trùng. Thêm điền, nối, nghe viết | 07–08 |
| FR-06 | Có notebook_entries | API lưu, bỏ lưu, tìm theo tài khoản và giao diện | 09 |
| FR-07 | Có tính hạn và luyện lại trên bộ mẫu | Dùng câu đã chấm, phân biệt phiên, tạo danh sách chỉ gồm từ đến hạn | 10–12 |
| FR-08 | Chưa có báo cáo học viên | Đếm từ duy nhất, mức nhớ, tỷ lệ đúng, tiến độ ngày | 13–14 |
| FR-09 | Kiểm tra quyền, tìm, khóa, mở khóa, thu hồi phiên | Lọc ngày tạo | 15–16 |
| FR-10 | Tạo, sửa, ẩn chủ đề, từ, bài và liên kết thẻ | Quản lý danh mục trình độ riêng | 17 |
| FR-11 | Soạn trắc nghiệm, kiểm tra đáp án, ẩn và chặn sửa câu đã chấm | Gắn từ và lưu nội dung tại lúc nộp | 18 |
| FR-12 | Dashboard đếm tài khoản, từ, bài, chủ đề, câu và phiên hoàn tất | Nối phiên học từ bài thật | 19 |

FR-13–16 là đề xuất (TC-20–24). FR-17–18 là mở rộng (TC-25–26). TC-27 kiểm tra xuyên suốt trên điện thoại. Chưa xác nhận đạt các ca Excel.

<a id="erd"></a>
## ERD

Trên nhánh feature/admin, MySQL có **19 bảng ứng dụng** theo sáu migration trong [config.ts](src/database/config.ts). Gồm [15 bảng nghiệp vụ](src/database/learning-schema.ts), [guest_reviews](src/database/guest-reviews.ts), [auth_sessions](src/database/auth-sessions.ts), flashcard_progress và [password_resets](src/database/password-resets.ts) của FR-17. Bảng kỹ thuật vocablearn_migrations được quản lý riêng. Hai bảng độc lập guest_reviews và flashcard_progress không có khóa ngoại. API mẫu dùng guest_reviews. Không suy ra số bảng SQLite từ sơ đồ MySQL.

Sơ đồ phản ánh migration hiện có. PK là khóa chính, FK là khóa ngoại, UK là khóa duy nhất. Nhiều cột PK trong cùng bảng tạo một khóa ghép. Mỗi đường nối đi từ một bản ghi cha đến 0 hoặc nhiều bản ghi con, riêng answer_keys tối đa một đáp án đúng cho mỗi câu.

```mermaid
erDiagram
    users {
        INT locked
        VARCHAR id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR display_name
        VARCHAR role
        BIGINT created_at
    }
    topics {
        INT hidden
        VARCHAR id PK
        VARCHAR name UK
    }
    vocabulary {
        INT hidden
        VARCHAR id PK
        VARCHAR word
        VARCHAR part_of_speech
        VARCHAR meaning
        TEXT example
        TEXT audio_url
        CHAR cefr
    }
    lessons {
        INT hidden
        VARCHAR id PK
        VARCHAR topic_id FK
        VARCHAR title
    }
    topics ||--o{ lessons : topic_id
    lesson_cards {
        VARCHAR lesson_id PK, FK
        VARCHAR card_id PK, FK
        INT position_no
    }
    lessons ||--o{ lesson_cards : lesson_id
    vocabulary ||--o{ lesson_cards : card_id
    notebook_entries {
        VARCHAR user_id PK, FK
        VARCHAR card_id PK, FK
        TEXT note
        BIGINT saved_at
    }
    users ||--o{ notebook_entries : user_id
    vocabulary ||--o{ notebook_entries : card_id
    review_progress {
        VARCHAR user_id PK, FK
        VARCHAR card_id PK, FK
        INT repetitions
        INT days
        DOUBLE ease
        BIGINT due
    }
    users ||--o{ review_progress : user_id
    vocabulary ||--o{ review_progress : card_id
    study_sessions {
        VARCHAR id PK
        VARCHAR user_id FK
        VARCHAR lesson_id FK
        BIGINT started_at
        BIGINT finished_at
    }
    users ||--o{ study_sessions : user_id
    lessons ||--o{ study_sessions : lesson_id
    review_events {
        VARCHAR id PK
        VARCHAR session_id FK
        VARCHAR lesson_id FK
        VARCHAR card_id FK
        INT quality
        BIGINT reviewed_at
    }
    study_sessions ||--o{ review_events : session_id
    lesson_cards ||--o{ review_events : lesson_id
    quizzes {
        VARCHAR id PK
        VARCHAR lesson_id FK
        VARCHAR title
    }
    lessons ||--o{ quizzes : lesson_id
    questions {
        INT hidden
        VARCHAR id PK
        VARCHAR quiz_id FK
        TEXT prompt
    }
    quizzes ||--o{ questions : quiz_id
    answer_options {
        VARCHAR question_id PK, FK
        INT option_no PK
        TEXT content
    }
    questions ||--o{ answer_options : question_id
    answer_keys {
        VARCHAR question_id PK, FK
        INT option_no FK
    }
    answer_options ||--o| answer_keys : question_id
    quiz_attempts {
        VARCHAR id PK
        VARCHAR user_id FK
        VARCHAR quiz_id FK
        BIGINT started_at
        BIGINT submitted_at
    }
    users ||--o{ quiz_attempts : user_id
    quizzes ||--o{ quiz_attempts : quiz_id
    quiz_answers {
        VARCHAR attempt_id PK, FK
        VARCHAR quiz_id FK
        VARCHAR question_id PK, FK
        INT option_no FK
        INT correct
    }
    quiz_attempts ||--o{ quiz_answers : attempt_id
    questions ||--o{ quiz_answers : question_id
    answer_options ||--o{ quiz_answers : question_id
    auth_sessions {
        VARCHAR id PK
        VARCHAR user_id FK
        CHAR token_hash UK
        BIGINT expires_at
    }
    users ||--o{ auth_sessions : user_id
    users ||--o| password_resets : requests
    password_resets {
        VARCHAR user_id PK, FK
        CHAR token_hash UK
        BIGINT expires_at
    }
    guest_reviews {
        VARCHAR learner PK
        VARCHAR word PK
        INT memory_level
        BIGINT due
        BIGINT retry_at
        INT revision
    }
    flashcard_progress {
        VARCHAR word PK
        INT repetitions
        INT days
        DOUBLE ease
        BIGINT due
    }
```

Các ràng buộc ghép cần giữ khi viết truy vấn

- lesson_cards duy nhất theo (lesson_id, position_no). review_events tham chiếu cả (session_id, lesson_id) và (lesson_id, card_id).
- quiz_answers tham chiếu (attempt_id, quiz_id), (question_id, quiz_id) và (question_id, option_no). answer_keys cũng trỏ tới cặp cuối.
- guest_reviews đứng riêng. Bộ mẫu trong reviews.service.ts lưu theo learner và word kể cả khi đăng nhập. review_progress dùng user_id và card_id, có repetitions, days, ease nhưng thiếu mức 0–5. Không gộp hai nguồn để tính thống kê.

## Phương án chuyển sang dữ liệu thật cần duyệt

1. Thêm users.status, bảng learning_preferences (user_id PK/FK, cefr, daily_goal) và user_topics (user_id, topic_id làm PK ghép và FK). Bổ sung thời điểm tạo, trạng thái ẩn cho nội dung, phiên âm và dịch ví dụ. Tách danh mục trình độ nếu admin cần chỉnh sửa.
2. Hiện một card_id biểu diễn một nghĩa. Nếu duyệt FR-14, giữ vocabulary.id cho từ, thêm vocabulary_senses (id PK, card_id FK, nghĩa, ví dụ, bản dịch). Liên kết thẻ và câu với đúng nghĩa. Hai bài về bank hiển thị hai nghĩa nhưng dùng chung lịch theo người và từ. Rà soát trùng và lập bảng ánh xạ trước khi di chuyển dữ liệu.
3. Gắn questions với từ, thêm loại câu và đáp án phù hợp từng loại. Gắn quiz_attempts với study_sessions, kiểm tra cùng người và bài. Lưu câu, lựa chọn, đáp án đúng và câu trả lời tại lúc chấm. Lưu vị trí thẻ vào phiên nếu duyệt FR-13.
4. Khi nộp, khóa lượt làm theo id và chủ sở hữu. Nếu đã nộp, trả kết quả đã lưu. Trong một giao dịch, ghi đáp án, điểm và cập nhật review_progress một lần theo khóa duy nhất (session_id, card_id) của bảng ghi nhận lần chấm đầu. Lỗi thì hoàn tác. Lật thẻ và tự đánh giá chỉ ghi sự kiện.
5. Thêm memory_level và first_graded_at. Đúng tăng một mức, tối đa 5, tương ứng 1, 3, 7, 14, 30 ngày. Sai giảm một mức, tối thiểu 0, luyện lại và hẹn ngày mai. Chưa chấm thì chưa đặt hạn. Lọc due <= hiện tại, sắp theo due rồi mã từ. Xác nhận với mentor quy tắc lấy câu đầu cho cùng từ trong phiên.
6. Tính ngày theo giờ Việt Nam. Đếm từ đã chấm lần đầu, mức 0–4 đang nhớ, mức 5 thành thạo. Tỷ lệ đúng bỏ lần luyện lại, mẫu số 0 hiện “Chưa có dữ liệu”. Một phiên hoàn tất là một lượt học.

<a id="screens"></a>
## Phác thảo màn hình

Phần này tóm tắt 13 màn hình chính. Xem liên kết FE đầu trang để xem đủ 22 phác thảo. Mục 14–16 là đăng ký, đổi mật khẩu và tổng quan. Mục 17–20 gồm Việt–Anh, điền từ, nối từ và nghe viết. Mục 21–22 là sửa từ và xem lại bài làm.

Luồng chính đi từ 01 → 02 → 16 → 03 → 04 → 05 → 06 → 07. Trên điện thoại xếp các vùng theo một cột và giữ nút chính ngay sau nội dung.

### 01 · Tài khoản (FR-01)

```text
│ Đăng nhập   /   Đăng ký
│ Email [             ]   Mật khẩu [       ]
│ [Đăng nhập]   [Tạo tài khoản]
│ Báo sai thông tin hoặc thời gian chờ
```

### 02 · Thiết lập học (FR-02)

```text
│ Trình độ [B1 ▾]    Mục tiêu [5] từ/ngày
│ Chủ đề [✓ Du lịch]  [  Công việc]
│ [Lưu và xem bài gợi ý]
│ Giữ lựa chọn khi mở lại
```

### 03 · Kho từ và chọn bài (FR-03, 04)

```text
│ [Tìm từ hoặc nghĩa]  [Du lịch ▾] [B1 ▾]
│ airport /ˈeəpɔːt/ · danh từ · sân bay
│ At the airport · Ở sân bay
│ [Lưu]  [Học bài Sân bay]   1 / 1
│ Không có kết quả → [Xóa bộ lọc]
```

### 04 · Flashcard (FR-04, đề xuất 13–14)

```text
│ Sân bay                         4 / 10
│               airport   [Nghe]
│ [Lật thẻ] → sân bay và ví dụ
│ [Chưa nhớ]  [Đã nhớ]  [Luyện tập]
│ Không hỗ trợ âm thanh → vẫn chuyển thẻ
```

### 05 · Luyện tập (FR-05, đề xuất 15)

```text
│ Câu 1 / 4      airport nghĩa là gì?
│ ○ Sân bay         ○ Nhà ga
│ [Tiếp theo]               [Nộp bài]
│ Chưa nhận xác nhận → [Gửi lại]
```

### 06 · Kết quả và lịch sử (FR-05, đề xuất 16)

```text
│ Sân bay     3 / 4 đúng      75%
│ Câu 2 · Đã chọn bus → Đáp án train
│ [Luyện lại lỗi]   [Xem lịch ôn]
│ Lịch sử [Ngày ▾] [Bài ▾]
```

### 07 · Ôn hôm nay (FR-07)

```text
│ 2 từ đến hạn     1 quá hạn
│ 01  train      Hôm qua
│ 02  gate       Hôm nay
│ [Bắt đầu ôn] hoặc xem hạn kế tiếp
```

### 08 · Sổ tay (FR-06)

```text
│ [Tìm trong từ đã lưu]
│ airport · sân bay        [Bỏ lưu]
│ [Xem ví dụ]   [Về kho từ]
```

### 09 · Tiến độ (FR-08)

```text
│ Hôm nay 3 / 5 từ mới    Đúng 75%
│ 12 từ đã học · 10 đang nhớ · 2 thành thạo
│ [7 ngày ▾]    [Ôn 2 từ đến hạn]
```

### 10 · Quản lý tài khoản (FR-09)

```text
│ [Tìm email] [Trạng thái ▾]
│ Học viên A    Hoạt động    [Khóa]
│ [Xác nhận] hoặc [Hủy]     [Mở khóa]
```

### 11 · Quản lý nội dung (FR-10)

```text
│ Chủ đề / Trình độ / Từ / Bài học
│ Sân bay    [Gắn từ] [Sửa] [Ẩn]
│ [Thêm mới]     [Lưu]     Báo trùng
```

### 12 · Soạn câu hỏi (FR-11)

```text
│ Bài [Sân bay]  Từ [airport]  Loại [▾]
│ Câu hỏi [       ]   Đúng [       ]
│ Nhiễu [         ]   [Thêm lựa chọn]
│ [Ẩn]  [Xuất bản] khi đủ đáp án
```

### 13 · Tổng quan quản trị (FR-12)

```text
│ 2 tài khoản     3 từ     1 bài
│ 4 phiên hoàn tất
│ [Quản lý tài khoản]  [Nội dung]
```

## Ghi chú làm việc

- Theo ghi chú thực tập, tách Git FE và BE, mỗi chức năng một nhánh, sửa lỗi dùng fix/ten-loi. Xem lại thay đổi do AI tạo, chạy test và giải thích được nghiệp vụ trước khi gửi. Không commit .env, chỉ cung cấp .env.example với giá trị mẫu.
- Dùng NestJS và kiểm tra lại trên MySQL. Với 20 bản ghi, lọc khoảng ngày tạo trước, sắp theo created_at DESC, id DESC rồi lấy 5 dòng mỗi trang. Trang 2 lấy vị trí 6–10 khi dữ liệu không đổi. Thử các dòng trùng thời gian và biên ngày. Đây là thứ tự đề xuất.
- Mentor đặt câu hỏi về khóa chờ và IP giả. Hiện có giới hạn theo IP. Đề xuất thêm thời gian chờ tăng dần theo tài khoản sau nhiều lần sai, dùng IP như tín hiệu bổ sung vì nhiều người có thể chung mạng. Không thể xác định chắc thiết bị hay IP giả chỉ từ IP. Chỉ tin thông tin chuyển tiếp từ proxy đã cấu hình. Chốt ngưỡng và thời gian với mentor, phân biệt khóa chờ với khóa quản trị.
- Trước bàn giao chuẩn bị hướng dẫn chạy, dữ liệu mẫu, tài liệu API và hướng dẫn sử dụng. Khi nộp task thiết kế, dùng liên kết cố định tới bản đã đẩy lên GitHub, kiểm tra quyền xem và ghi nhận phản hồi mentor.
