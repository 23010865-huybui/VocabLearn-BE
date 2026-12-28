# VocabLearn - Backend

## 1. Giới thiệu dự án

VocabLearn là website hỗ trợ học và ghi nhớ từ vựng tiếng Anh
thông qua Flashcard, luyện tập tương tác và phương pháp
lặp lại ngắt quãng (Spaced Repetition).

Backend đảm nhiệm việc xây dựng RESTful API, xử lý nghiệp vụ
và quản lý dữ liệu của hệ thống.

## 2. Thông tin dự án

- Đơn vị thực tập: Rikkei IOC
- Trường: Đại học Phenikaa

## 3. Công nghệ sử dụng

- Node.js
- NestJS
- TypeScript
- Jest
- Oxlint
- npm

### Công nghệ dự kiến tích hợp

- MySQL
- TypeORM
- JWT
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
git clone https://github.com/23010865-huybui/VocabLearn-BE.git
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

Truy cập http://localhost:3000

Kết quả mong đợi:

```text
Hello World!
```

### Build dự án

```bash
npm run build
```

### Kiểm thử

```bash
npm run test
```

## 6. Cấu trúc thư mục

```text
VocabLearn-BE/
├── src/
│   ├── app.controller.ts
│   ├── app.controller.spec.ts
│   ├── app.module.ts
│   ├── app.service.ts
│   └── main.ts
├── test/
├── .gitignore
├── nest-cli.json
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## 7. Cơ sở dữ liệu dự kiến

- Hệ quản trị: MySQL 8.0
- Database: vocablearn_db
- Port: 3306
- Character Set: utf8mb4

Phiên bản base code hiện tại chưa tích hợp MySQL
và có thể khởi chạy độc lập.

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

Sprint 1 - Khởi tạo base code.

- Khởi tạo dự án NestJS và TypeScript.
- Thiết lập cấu trúc thư mục.
- Cấu hình Git và .gitignore.
- Khởi chạy máy chủ Backend thành công.

Các chức năng nghiệp vụ sẽ được phát triển trong
những sprint tiếp theo.