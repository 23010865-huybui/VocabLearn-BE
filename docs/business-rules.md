# Quy tắc nghiệp vụ trình duyệt · 05/01/2027

[Hồ sơ Sprint 1](../SPRINT-1.md) · [Thiết kế bảng và khóa](design.md)

**Trạng thái: chờ mentor duyệt.** FR-01–12 thuộc dự thảo chính. Các giá trị và cách xử lý bên dưới là phương án để thảo luận. Bản demo sáu thẻ hiện vẫn dùng đánh giá cá nhân.

## Ai sở hữu tiến độ?

| Bảng | Hiện tại | Đích đề xuất |
|---|---|---|
| flashcard_progress | Migration MySQL cũ, khóa word không xác định chủ sở hữu. API hiện tại không đọc ghi bảng này. | Giữ nguyên để đối chiếu. Kiểm tra dữ liệu, sao lưu và xin duyệt riêng trước khi bỏ. |
| guest_reviews | Bộ mẫu cho cả khách và người đăng nhập, khóa (learner, word). | Chỉ dành cho học thử. Không cộng vào thống kê chính thức. |
| review_progress | Bảng theo (user_id, card_id), chưa được API mẫu sử dụng. | Nguồn lịch chính thức sau migration. Tạo khi chấm lần đầu, không suy diễn mức nhớ từ tự đánh giá cũ. |

Trước chuyển đổi, kiểm kê từng nguồn, đối chiếu tài khoản và mã từ, báo riêng các dòng không ánh xạ được. Thử trên bản sao và so sánh số dòng trước và sau. Khi chuyển sang API chính thức, ngừng ghi dữ liệu tài khoản vào bảng khách. Nếu lỗi, quay về bản sao và phiên bản ứng dụng tương ứng.

## Một từ trong một phiên · FR-04, 05, 07, 08

1. Xem, lật, tự đánh giá và lưu sổ tay không tăng mức và không tính từ đã học. Lưu sự kiện riêng. Chỉ trả lời đã được máy chủ chấm mới tạo tiến độ.
2. Kiểm tra chủ sở hữu, bài, phiên, câu hỏi và lựa chọn. Chuẩn hóa khoảng trắng đầu cuối và chữ hoa khi dạng câu cho phép. Chấm trên máy chủ. Câu nối ghi từng cặp dưới dạng câu con, đề xuất chỉ tính một điểm cho cả nhóm khi ghép đúng tất cả.
3. Khóa lượt làm trong giao dịch. Lượt đã nộp trả lại kết quả cũ. Với lượt mới, ghi từng câu, ảnh chụp nội dung và tổng điểm. Xử lý theo thứ tự hiển thị câu. Chỉ lần chèn thành công đầu tiên của (session_id, card_id) trong first_grades mới cập nhật lịch. Khóa dòng tiến độ khi cập nhật. Nếu lỗi, hoàn tác toàn bộ.
4. Sai thì xếp vào cuối hàng luyện lại. Đúng khi luyện lại không thay đổi lịch đã ghi. Phiên khác có thể cập nhật cùng từ. Lịch lấy due <= hiện tại, sắp theo due ASC rồi card_id ASC. Từ mới chưa chấm thuộc bài học.
5. Đề xuất tính ngày bằng 24 giờ từ lúc chấm. Mốc thống kê ngày dùng giờ Việt Nam, từ 00 giờ đến trước 00 giờ hôm sau.

| Mức trước | Đúng → mức mới / số ngày | Sai → mức mới / số ngày |
|---|---|---|
| 0 | 1 / 1 | 0 / 1 |
| 1 | 2 / 3 | 0 / 1 |
| 2 | 3 / 7 | 1 / 1 |
| 3 | 4 / 14 | 2 / 1 |
| 4 | 5 / 30 | 3 / 1 |
| 5 | 5 / 30 | 4 / 1 |

**Cách đếm.** Một từ đã chấm là một cặp người và từ. Mức 0–4 đang ghi nhớ, 5 thành thạo và vẫn có hạn ôn. Tỷ lệ đúng bằng số câu đúng chia số câu đã chấm, loại lần luyện lại, mẫu số 0 hiện “Chưa có dữ liệu”. Cùng từ ở hai phiên khác nhau, một đúng một sai → một từ đã học và tỷ lệ 50%. Một phiên hoàn tất chỉ tính một lượt.

## Tài khoản và quản trị · FR-01, 09–12

- Kiểm tra quyền trên máy chủ. Đổi mật khẩu thành công thu hồi phiên cũ. Khóa quản trị chặn cả phiên đang dùng, mở khóa cho phép đăng nhập lại. Khóa chờ đăng nhập dùng locked_until riêng. IP chỉ là tín hiệu bổ sung. Không dựa vào IP để khẳng định danh tính thiết bị.
- Lọc dữ liệu theo khoảng ngày tạo trước khi đếm và phân trang. Mặc định 5 dòng, tùy chọn 10 hoặc 20. Sắp theo created_at DESC, id DESC. Trong 20 dòng khớp bộ lọc, trang 2 lấy vị trí 6–10. Trả items, page, pageSize, totalItems, totalPages. Đổi bộ lọc quay lại trang 1.
- Nội dung ẩn không được gán mới. Câu hỏi nháp chưa được dùng để chấm. Xuất bản cần đáp án hợp lệ. Giữ lịch sử sau khi sửa. Báo cáo quản trị chỉ dành cho admin.

## Phiếu quyết định

Điền kết luận và ngày duyệt khi nhận phản hồi. Ô trống chưa có nghĩa là đồng ý.

| Mã | Câu hỏi | Phương án trình duyệt | Kết luận / ngày |
|---|---|---|---|
| D01 | Cho khách học thử? | Chỉ bộ sáu thẻ mẫu | |
| D02 | Chuyển tiến độ thử? | Giữ riêng, bắt đầu lịch thật sau lần chấm đầu | |
| D03 | Từ nhiều nghĩa? | Mỗi bài chọn đúng nghĩa, lịch chung theo từ nếu duyệt FR-14 | |
| D04 | Bao nhiêu từ một bài? | Bài xuất bản cần ít nhất một thẻ, chưa giới hạn tối đa | |
| D05 | Bao nhiêu câu một đề? | Cấu hình theo bài, tối thiểu một câu hợp lệ | |
| D06 | Có điểm sàn? | Hiển thị điểm, chưa chặn bài tiếp theo | |
| D07 | Khi nào kết thúc phiên? | Nộp xong và kết thúc luyện lại hoặc chủ động kết thúc. Học tiếp dùng cùng phiên, học lại tạo phiên mới | |
| D08 | Sửa câu đã chấm? | Giữ nguyên nội dung và kết quả lúc nộp | |
| D09 | Từ bị ẩn còn ôn? | Tạm loại khỏi hàng đợi và giữ lịch sử | |
| D10 | Mục tiêu ngày? | Đếm từ chấm lần đầu theo ngày Việt Nam | |
| D11 | Ngưỡng khóa chờ? | Thảo luận mốc 5 lần sai liên tiếp và chờ 5 phút, tách giới hạn IP hiện tại | |
| D12 | Phạm vi bổ sung? | Duyệt riêng từng FR-13 đến FR-16. Hoãn FR-17, 18 | |
| D13 | Cùng từ nhiều câu? | Câu đầu được chấm quyết định mức, giữ nguyên lịch khi luyện lại | |
| D14 | Lịch ôn và điểm bài nối? | Duyệt bảng mốc trên và cách chấm một điểm mỗi nhóm nối | |
