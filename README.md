# VocabLearn - Backend

## Quản trị · feature/admin

Dùng nhánh feature/admin ở cả hai repo cho phiên bản này. Các hướng dẫn nhánh bên dưới mô tả từng mốc trước đây. Mở http://127.0.0.1:5173 và đăng nhập bằng tài khoản quản trị để mở tổng quan. Tài khoản người học vẫn vào bộ thẻ mẫu.

1. Tạo chủ đề và từ vựng, sau đó chọn từ theo thứ tự trong bài học.
2. Soạn câu hỏi trắc nghiệm cho bài, chọn đáp án đúng. Có thể sửa hoặc ẩn. Nếu câu đã có lịch sử, hãy ẩn và tạo câu mới.
3. Tìm người học theo tên, email hoặc trạng thái. Khóa tài khoản thu hồi các phiên đăng nhập. Mở khóa yêu cầu đăng nhập lại.
4. Thống kê đếm cả nội dung ẩn và chỉ tính phiên học có finished_at. Các lượt học thử không nằm trong chỉ số này. Việc đưa bài do Admin soạn vào giao diện học viên là phần tiếp theo.

## Sprint 1 · Ưu tiên chức năng đề xuất

[Thiết kế dữ liệu, 22 phác thảo và đối chiếu FR với kiểm thử](SPRINT-1.md)

[ERD đề xuất và ràng buộc dữ liệu](docs/design.md)

1. Chốt ERD và quy tắc ôn. Hoàn thiện tài khoản, quyền và dữ liệu mẫu (FR-01, 09, 10).
2. Làm luồng chọn bài → lật thẻ → trả lời → chấm → xem lịch (FR-03, 04, 05, 07, 11). Bắt đầu bằng trắc nghiệm Anh–Việt, sau đó bổ sung các dạng còn lại.
3. Hoàn thiện thiết lập, sổ tay, thống kê cá nhân và quản trị (FR-02, 06, 08, 12). Kiểm tra luồng trên điện thoại.
4. Xin duyệt FR-13–16 trước khi triển khai. Để FR-17–18 sau phạm vi chính.


Xem [quy tắc và câu hỏi cần duyệt](docs/business-rules.md) và [ERD MySQL](SPRINT-1.md#erd).

| Ưu tiên | Phạm vi và tiêu chí kiểm tra |
|---|---|
| P0 | FR-01, 09, 10 → 03, 04 → 11, 05, 07. Học viên chọn bài, làm bài và nhận lịch ôn riêng. |
| P1 | FR-02, 06, 08, 12. Lưu thiết lập, sổ tay và đối chiếu báo cáo với lịch sử. Vẫn thuộc phạm vi chính. |
| P2 | FR-13–16. Xin duyệt học tiếp, nhiều nghĩa, gửi lại và xem bài cũ. |
| P3 | FR-17–18. Khôi phục mật khẩu và nhập Excel nếu mở rộng. |

### Cách trình bày bản thiết kế

1. Mở SPRINT-1.md của BE, phân biệt ERD hiện tại và thiết kế đề xuất. Mở SCREENS.md của FE, đi qua 16 → 03 → 04 → 05 → 06 → 07.
2. Đối chiếu ca hai người học cùng từ và gửi lại một lượt. Ghi quyết định vào bảng trong docs/business-rules.md của BE.
3. Nếu chạy thử, đăng ký rồi lật một thẻ và tải lại. Bản demo dùng tự đánh giá để đổi lịch trong guest_reviews. Thiết kế chính thức dự kiến chỉ đổi lịch sau khi máy chủ chấm bài.

Nhánh tài liệu là feature/sprint1-design, phát triển từ feature/authentication. Lệnh clone bên dưới dùng sau khi nhánh tài liệu được đẩy lên GitHub. Nếu đã có hai repo local, mở nhánh hiện có bằng `git switch feature/sprint1-design`.

## 1. Giới thiệu dự án

VocabLearn là website hỗ trợ học và ghi nhớ từ vựng tiếng Anh
thông qua Flashcard, luyện tập tương tác và phương pháp
lặp lại ngắt quãng (Spaced Repetition).

Backend đảm nhiệm việc xây dựng RESTful API, xử lý nghiệp vụ
và quản lý dữ liệu của hệ thống.

## 2. Thông tin dự án

- Đơn vị thực tập: Rikkei IOC
- Trường: Đại học Phenikaa

## Bản thử nghiệm Flashcard

Dùng Node.js 24 và chạy npm ci trong từng thư mục khi cài lần đầu.
Mở hai terminal và chạy npm run start:dev trong VocabLearn-BE và npm run dev trong VocabLearn-FE.
Mở địa chỉ Vite in ra. Vite chuyển tiếp /api đến http://127.0.0.1:3000.

Bộ mẫu có 6 từ. Sau khi xem nghĩa, chọn Đã nhớ hoặc Chưa nhớ.
Mức 0 là chưa nhớ. Trả lời đúng tăng một mức, tối đa 5.
Mức 1 đến 5 tương ứng với 1, 3, 7, 14 và 30 ngày.
Trả lời sai giảm một mức (tối thiểu 0), đưa thẻ về cuối hàng đợi và hẹn sau 24 giờ.
Lần luyện lại trước hạn chỉ xác nhận đã nhớ hoặc đưa thẻ về cuối hàng đợi.
Hệ thống ưu tiên thẻ quá hạn lâu nhất, sau đó đến thẻ mới và thẻ luyện lại.
Một phiên ôn của thẻ kết thúc khi luyện lại đúng hoặc đến hạn kế tiếp.

Tiến độ khách lưu trong guest_reviews, nhận diện bằng cookie trên trình duyệt.
Xóa cookie sẽ mất liên kết với tiến độ. Dữ liệu thử nghiệm chung cũ được giữ riêng.
React dùng Fetch API và CSS. Khi triển khai web cần cấu hình chuyển tiếp /api.

## 3. Công nghệ sử dụng

- Node.js
- NestJS
- TypeScript
- Jest
- Oxlint
- npm

### Kết nối dữ liệu

- MySQL
- TypeORM
- mysql2 và @nestjs/config

### Dự kiến tích hợp

- Passport
- Swagger

## 4. Chức năng dự kiến

- Đăng ký, đăng nhập và xác thực người dùng.
- Phân quyền User và Admin.
- Quản lý tài khoản và thông tin cá nhân.
- Quản lý chủ đề và trình độ tiếng Anh.
- Quản lý kho từ vựng.
- Quản lý bài học và Flashcard.
- Quản lý câu hỏi và bài kiểm tra.
- Chấm điểm tự động.
- Quản lý sổ tay từ vựng.
- Xây dựng thuật toán ôn tập ngắt quãng.
- Thống kê tiến độ học tập.

## 5. Hướng dẫn cài đặt và chạy dự án

### Yêu cầu môi trường

- Node.js 24.x
- npm
- Git

### Clone dự án

```bash
git clone -b feature/sprint1-design https://github.com/23010865-huybui/VocabLearn-BE.git
cd VocabLearn-BE
```

### Cài đặt thư viện

```bash
npm ci
```

### Khởi chạy dự án

```bash
npm run start:dev
```

Mở http://127.0.0.1:3000/api/cards để nhận danh sách 6 thẻ dạng JSON. Dùng giao diện Vite để học qua cùng một cookie khách.

### Build dự án

```bash
npm run build
```

### Kiểm thử

```bash
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run lint
```

## 6. Cấu trúc thư mục

```text
VocabLearn-BE/
├── SPRINT-1.md
├── docs/
├── src/
│   ├── database/
│   ├── modules/auth/
│   ├── modules/reviews/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── .gitignore
├── nest-cli.json
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## 7. Cơ sở dữ liệu

- Hệ quản trị: MySQL 8.0
- Database: vocablearn_db
- Port: 3306
- Character Set: utf8mb4

Sao chép .env.example thành .env trong thư mục backend nếu chưa có .env.
Điền DB_USER và DB_PASSWORD trên máy. Dùng tài khoản có quyền tạo bảng,
đọc và ghi trong vocablearn_db. Database này cần tồn tại trước khi chạy.
Nếu MySQL yêu cầu khóa xác thực, đặt DB_PUBLIC_KEY_PATH trỏ tới public_key.pem của đúng máy chủ MySQL. Chỉ dùng khóa công khai.
Không commit .env. Sau khi thay đổi cấu hình, khởi động lại backend.

Với DB_DRIVER=mysql, TypeORM tự chạy migration lần đầu để tạo
19 bảng ứng dụng gồm 15 bảng học tập, flashcard_progress, guest_reviews, auth_sessions và password_resets. TypeORM quản lý riêng vocablearn_migrations. synchronize được tắt.
Nếu kết nối thất bại, ứng dụng báo lỗi. Chọn DB_DRIVER=sqlite để chạy
cục bộ. Hai chế độ có dữ liệu độc lập và chưa tự chuyển tiến độ qua lại.
Kiểm thử Jest dùng SQLite trong bộ nhớ.

## 8. Quy ước quản lý mã nguồn

- main: Nhánh mã nguồn ổn định.
- feature/ten-chuc-nang: Nhánh phát triển chức năng.
- fix/ten-chuc-nang: Nhánh sửa lỗi.

Mỗi chức năng được phát triển trên một nhánh riêng.
Mã nguồn cần được kiểm tra trước khi hợp nhất.

## 9. Quy định bảo mật

- Không đưa file .env lên GitHub.
- Không lưu mật khẩu trực tiếp trong mã nguồn.
- Không đưa node_modules và dist lên GitHub.
- Kiểm tra và xác thực dữ liệu đầu vào.
- Kiểm tra quyền truy cập tại Backend khi triển khai API.

## 10. Repository Frontend

https://github.com/23010865-huybui/VocabLearn-FE

## 11. Tiến độ hiện tại

Đã triển khai API ôn tập cho khách, lưu tiến độ bằng SQLite hoặc MySQL.
Đã có tài khoản, quyền quản trị thống kê và lịch ôn riêng. Kho từ vựng vẫn dùng bộ mẫu.
Dùng cùng nhánh frontend feature/sprint1-design.

## 12. Sơ đồ dữ liệu học tập

Phần này chỉ mô tả 15 bảng học tập. Xem [đủ 19 bảng MySQL](SPRINT-1.md#erd).

Migration LearningSchema1798400001000 tạo 15 bảng khi khởi động với MySQL.
Nếu có bảng trùng tên, migration dừng trước khi tạo nhóm bảng này.
SQLite khởi tạo cấu trúc tương ứng khi mở ứng dụng.
Xem định nghĩa cột và khóa trong [learning-schema.ts](src/database/learning-schema.ts).

```mermaid
erDiagram
    topics ||--o{ lessons : contains
    lessons ||--o{ lesson_cards : includes
    vocabulary ||--o{ lesson_cards : appears_in
    users ||--o{ notebook_entries : saves
    vocabulary ||--o{ notebook_entries : describes
    users ||--o{ review_progress : tracks
    vocabulary ||--o{ review_progress : schedules
    users ||--o{ study_sessions : starts
    lessons ||--o{ study_sessions : covers
    study_sessions ||--o{ review_events : records
    lesson_cards ||--o{ review_events : reviewed
    lessons ||--o{ quizzes : tests
    quizzes ||--o{ questions : includes
    questions ||--o{ answer_options : offers
    answer_options ||--o| answer_keys : correct
    users ||--o{ quiz_attempts : submits
    quizzes ||--o{ quiz_attempts : attempted
    quiz_attempts ||--o{ quiz_answers : contains
    answer_options ||--o{ quiz_answers : selected
```

- Mỗi nghĩa của một từ có một mã thẻ riêng. Lịch ôn dùng khóa ghép user_id và card_id.
- Thời gian lưu dưới dạng mili giây Unix. Phiên có finished_at trống là phiên chưa kết thúc.
- Mỗi lần đánh giá có một mã sự kiện riêng để phân biệt lần học lại và yêu cầu gửi lại.
- Mỗi lượt làm chỉ lưu một đáp án cho mỗi câu. Câu hỏi và lượt làm phải thuộc cùng bài kiểm tra.
- API /api/cards dùng tài khoản khi đăng nhập, nếu không sẽ dùng hồ sơ khách. Dữ liệu cũ không tự chuyển cho người đăng ký đầu tiên.
  Bộ thẻ mẫu lưu tiến độ tài khoản trong guest_reviews theo khóa user:UUID.

## 13. Tài khoản và phiên đăng nhập

| API | Chức năng |
|---|---|
| POST /api/auth/register | Nhận displayName, email, password và đăng nhập ngay với vai trò user |
| POST /api/auth/login | Nhận email và password |
| GET /api/auth/me | Trả về hồ sơ hoặc user null khi học với tư cách khách |
| POST /api/auth/refresh | Cấp JWT mới cho phiên còn hiệu lực |
| POST /api/auth/logout | Thu hồi phiên hiện tại và xóa cookie |
| GET /api/auth/admin/summary | Chỉ admin được đọc tổng số tài khoản |

Dùng bcryptjs để băm mật khẩu. Đăng nhập và đăng ký giới hạn 10 yêu cầu mỗi phút
cho từng địa chỉ IP trên từng đường dẫn. JWT có hạn 15 phút. Phiên có hạn 7 ngày,
lưu bản băm của refresh token trong auth_sessions. Cookie dùng HttpOnly và SameSite Strict.
Khi phát triển, khóa JWT mặc định tạo lại lúc khởi động. Đặt JWT_SECRET trong .env
để duy trì khóa. Production cần HTTPS và khóa ngẫu nhiên từ 32 ký tự trở lên.
Không đưa khóa vào Git. API đăng ký từ chối trường role. Chưa có giao diện cấp quyền.

Kiểm thử tự động trong test/auth.e2e-spec.ts bao gồm dữ liệu không hợp lệ, email trùng,
sai mật khẩu, làm mới và thu hồi phiên, quyền admin và tách tiến độ giữa các tài khoản.

## FR-17 · Khôi phục mật khẩu trên nhánh feature/forgot-password

Dùng cùng nhánh ở FE và BE. Chọn Đăng nhập → Quên mật khẩu? → nhập email đã đăng ký → Gửi liên kết. Trên máy phát triển không có SMTP, mở liên kết mới nhất trong VocabLearn-BE/.local-mail/reset.txt. Chỉ dùng tài khoản thử trên máy riêng, không chia sẻ tệp. Nhập mật khẩu mới hai lần rồi đăng nhập lại. Liên kết chỉ dùng được một lần trong 15 phút.

- POST /api/auth/forgot-password nhận email, trả 202 dù tài khoản tồn tại hay không. Yêu cầu mới thay thế liên kết cũ.
- POST /api/auth/reset-password nhận token và password. Trả 204 khi thành công hoặc 400 nếu dữ liệu không hợp lệ. Chỉ lưu bản băm token. Đổi mật khẩu và thu hồi phiên trong cùng giao dịch.
- FRONTEND_URL mặc định http://127.0.0.1:5173. Khi triển khai, đặt NODE_ENV=production, FRONTEND_URL là địa chỉ HTTPS của FE, cấu hình SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM trong .env của BE. Cổng 465 dùng TLS, 587 dùng STARTTLS. 202 không xác nhận thư đã tới hộp thư.
- TC-25 nằm trong test/password-reset.e2e-spec.ts, chạy bằng SQLite trong bộ nhớ với thư giả.

## Tạo quản trị viên

Đặt ADMIN_EMAIL và ADMIN_PASSWORD (tối thiểu 12 ký tự, tối đa 72 byte) trong .env.admin riêng của BE hoặc biến môi trường. Không chia sẻ tệp. Chạy `npm.cmd run build` và `npm.cmd run seed:admin` trong BE. Lệnh dùng database đã cấu hình, không ghi đè mật khẩu hoặc nâng quyền người dùng trùng email. Sau khi lưu thông tin vào trình quản lý mật khẩu, có thể bỏ tệp khởi tạo khỏi máy.

API /api/admin yêu cầu phiên admin. GET overview trả số liệu. GET users nhận q, page và status (0 hoặc 1). POST users/:id/lock nhận locked dạng boolean. GET content trả danh mục. POST content/:kind tạo hoặc sửa theo id, POST content/:kind/:id/visibility nhận hidden. Các loại hỗ trợ gồm topics, vocabulary, lessons, questions.

Migration AdminFlags1798400005000 bổ sung users.locked và hidden cho bốn bảng nội dung. SQLite tự bổ sung cột tương ứng khi mở database. Không ghi mật khẩu hay bản băm vào phản hồi tài khoản.
