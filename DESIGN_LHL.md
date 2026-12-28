# Thiết kế LHL

Tài liệu thiết kế riêng cho trang quản lý và chấm điểm bài tập LHL.

## Triết lý thiết kế

- Giao diện Material UI, responsive và ưu tiên theo dõi dữ liệu theo tháng.
- Trang dùng nền sáng, tiêu đề trong suốt, điểm tương tác rõ ràng và bố cục lịch dễ theo dõi.
- Hướng dẫn bài tập được gom trong dialog để không làm phân tán khu vực chấm điểm.
- Các trạng thái loading, lỗi và danh sách rỗng được hiển thị gần ngữ cảnh sử dụng.
- Font chính là Noto Sans với Segoe UI/Arial làm font dự phòng để hỗ trợ đầy đủ ký tự tiếng Việt.

## Sơ đồ use case

```mermaid
flowchart LR
    user(["Người dùng / cha mẹ"])
    admin(["Quản trị viên"])

    subgraph lhlPage["Trang LHL"]
        selectMonth["Chọn tháng"]
        viewCalendar["Xem lịch và điểm khóa sinh"]
        manageStudent["Thêm / sửa / xóa khóa sinh"]
        viewGuide["Xem hướng dẫn bài tập"]
        scoreDay["Chọn ngày và chấm điểm"]
        saveScore["Lưu mask điểm theo ngày"]
        manageConfig["Quản lý cấu hình bài tập"]
        manageUsers["Quản lý người dùng"]
    end

    user --> selectMonth
    user --> viewCalendar
    user --> manageStudent
    user --> viewGuide
    user --> scoreDay
    scoreDay --> saveScore
    admin --> manageConfig
    admin --> manageUsers
    admin --> selectMonth
    admin --> viewCalendar
    admin --> manageStudent
    admin --> scoreDay
```

Các use case chính:

- Chọn tháng, xem lịch và tổng điểm của từng khóa sinh.
- Thêm, sửa hoặc xóa khóa sinh.
- Xem hướng dẫn, ghi chú và lợi ích của bài tập.
- Chọn ngày, chấm từng bài theo khối và lưu điểm.
- Quản trị viên có thể quản lý cấu hình bài tập và người dùng nếu được cấp quyền.

## Sơ đồ trạng thái

```mermaid
stateDiagram-v2
    [*] --> ChuaDangNhap
    ChuaDangNhap --> DaDangNhap: Đăng nhập thành công
    DaDangNhap --> ChuaDangNhap: Đăng xuất / phiên hết hạn

    state "Phiên LHL" as lhlSession {
        [*] --> XemLich
        XemLich --> XemHuongDan: Mở hướng dẫn
        XemHuongDan --> XemLich: Đóng hướng dẫn
        XemLich --> BieuMauKhoaSinh: Thêm / sửa khóa sinh
        BieuMauKhoaSinh --> DangLuuKhoaSinh: Lưu
        DangLuuKhoaSinh --> XemLich: Thành công
        DangLuuKhoaSinh --> BieuMauKhoaSinh: Thất bại
        BieuMauKhoaSinh --> XemLich: Hủy
        XemLich --> ChamDiemNgay: Chọn ngày
        ChamDiemNgay --> DangLuuDiem: Lưu điểm
        DangLuuDiem --> XemLich: Thành công
        DangLuuDiem --> ChamDiemNgay: Thất bại
    }

    DaDangNhap --> lhlSession
    lhlSession --> ChuaDangNhap: Đăng xuất / phiên hết hạn
```
