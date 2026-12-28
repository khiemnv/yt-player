# yt-player

Ứng dụng web React cho playlist YouTube cá nhân, phát video theo đoạn và quản lý hoạt động chấm điểm LHL.

## Chức năng chính

### Playlist

- Tạo, sửa, tìm kiếm, sắp xếp và xóa playlist.
- Mở trang chi tiết để xem và quản lý danh sách video.
- Thêm URL YouTube, đặt tên, chọn thời điểm bắt đầu/kết thúc và tùy chọn phát lặp.
- Sắp xếp lại video bằng kéo thả, phát một video hoặc phát toàn bộ danh sách.
- Trộn thứ tự, lặp toàn bộ playlist, chuyển bài trước/sau và lưu thay đổi.
- Sao chép playlist để tạo một bản khác.
- Giao diện playlist được thiết kế theo dạng thẻ, có trạng thái rỗng, tìm kiếm và menu tác vụ rõ ràng.

### LHL

- Quản lý danh sách khóa sinh: thêm, sửa và xóa.
- Chọn tháng và theo dõi điểm trên lịch theo từng khóa sinh.
- Mở từng ngày để chấm điểm các bài tập được cấu hình theo khối.
- Xem hướng dẫn, ghi chú và lợi ích của từng bài tập trong hộp thoại thông tin.
- Trang LHL dùng bố cục trang sáng, phần tiêu đề trong suốt, nút thông tin bên cạnh tiêu đề và các vùng nội dung được phân cấp rõ ràng.

### Các trang khác

- Đăng nhập và phân quyền người dùng.
- Trang Tu Mùa Hạ (TMH) nếu tài khoản có quyền truy cập.
- Thanh điều hướng đáp ứng desktop/mobile.

## Tài liệu thiết kế

- [Thiết kế LHL](DESIGN_LHL.md)
- [Thiết kế YT Player](DESIGN_YT_PLAYER.md)

## Công nghệ

- React 19 và React Router.
- Material UI và MUI X Date Pickers.
- Redux Toolkit.
- Firebase Authentication/Firestore hoặc Firebase Emulator.
- react-player và react-dnd.

## Cài đặt

Yêu cầu Node.js và npm.

```bash
npm install
npm run dev
```

Script `dev` chạy ứng dụng với cấu hình `.env.dev`.

Tạo hoặc cập nhật file môi trường `.env`/`.env.dev` với các giá trị của Firebase project:

```dotenv
REACT_APP_API=
REACT_APP_APP_TITLE=yt-app
REACT_APP_FIREBASE_API_KEY=
REACT_APP_FIREBASE_AUTH_DOMAIN=
REACT_APP_FIREBASE_PROJECT_ID=
REACT_APP_FIREBASE_STORAGE_BUCKET=
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=
REACT_APP_FIREBASE_APP_ID=
REACT_APP_FIREBASE_MEASUREMENT_ID=
REACT_APP_USE_EMU=yes
REACT_APP_GRP=
```

Không commit khóa hoặc thông tin nhạy cảm thực tế vào repository.

## Firebase Emulator

Khởi động emulator kèm dữ liệu import/export:

```bash
firebase emulators:start --import fd_data --export-on-exit
```

## Build và deploy

```bash
npm run build
firebase login
firebase deploy --only hosting
```

Hoặc:

```bash
firebase login:add
firebase deploy --only hosting
```

## Bài tập LHL

*Chú ý về cách thức chấm điểm:
1. Khóa sinh 5 tuổi thực hành bài tập Khối 1 + 2 nhưng không tính điểm, chỉ là thành phần dự thính.
2. Khối 1 + 2 được tùy duyên thực hiện bài tập 6,7 nhưng không tính điểm.
3. Trong gia đình, mỗi người ăn cơm 1 giờ khác nhau, con có mời nhưng không gắp được thức ăn thì vẫn được tính điểm.
4. Trước bữa ăn, nhà ăn bao nhiêu bữa các con mời đủ từng đấy bữa. (mời thiếu không được tính điểm)
5. Với địa phương có dịch, không ra ngoài được và không thực hiện được mục 5 cần ghi chú rõ.
6. Con đi học sớm hơn bố mẹ, trước khi đi học, cháu nhắn tin chúc bố mẹ ngày mới ăn lành qua zalo được tính điểm.
7. Thực hiện bài tập 2 muộn được tính điểm, chia 2 mức: chào luôn và chào muộn (chào luôn được 1 điểm, chào muộn được nửa điểm). Hôm nào được nửa điểm thì phụ huynh nhớ ghi chú rõ để chấm điểm được chân thực nhất.
8. Sáng ngủ dậy cần bạch Phật luôn (trước khi đánh răng).
9. Cha mẹ theo dõi để chấm điểm cho các con theo mẫu bảng của CLB La Hầu La gửi về.
10. Với các bạn có mục Cô chỉ dạy thêm về các tu tập, cha mẹ cũng bổ sung và theo dõi hàng ngày cùng các con ((phần này là công hạnh, cha mẹ theo dõi nhưng không chấm điểm).
11. Trong quá trình làm bài tập hàng ngày, các con có thể quên, cha mẹ cần đồng hành và nhắc các con.
12. Mỗi 1 bài tập hoàn thành tính 1 điểm, tối đa 1 ngày được 5 điểm

```json
[{
    "no": 0,
    "content": "Tự giác",
    "note": "Ngày chưa tự giác được tính một nửa",
    "benefit": ""
  },
  {
    "no": 1,
    "content": "Bạch Phật sau khi ngủ dậy {K1,K2,K3}",
    "note": "Khi ngủ dậy bạch 3 lần: \"Con bạch Phật, con đã ngủ dậy.\"",
    "benefit": "Các con sẽ được chư thiên, thiện thần hộ trì."
  },
  {
    "no": 2,
    "content": "Chúc ngày mới an lành {K1,K2,K3}",
    "note": "Buổi sáng ngủ dậy, các con thấy bố mẹ thì nói: \"Con chúc bố/mẹ một ngày an lành!\"",
    "benefit": "Các con sẽ được mọi người quý trọng."
  },
  {
    "no": 3,
    "content": "Mời ăn cơm {K1,K2,K3}",
    "note": "- Trước bữa ăn, nhà ăn bao nhiêu bữa các con mời đủ từng đấy bữa: \"Con mời bố mẹ ăn cơm. Em mời anh chị ăn cơm.\" (Trong gia đình có ai thì sẽ mời người đó)\n- Nếu các bạn ăn bán trú, không ăn cùng bố mẹ thì dạy con thêm bài ăn cơm ở lớp: \"Con mời cô ăn cơm, tớ mời các bạn ăn cơm.\"",
    "benefit": "Các con sẽ không bị người khác chê bai các con về các việc liên quan đến ăn uống."
  },
  {
    "no": 4,
    "content": "Gắp thức ăn cho mọi người {K1,K2,K3}",
    "note": "Trong bữa ăn, các con gắp thức ăn mời bố mẹ trước khi gắp vào bát mình.",
    "benefit": "Các con đi đến đâu cũng được người khác chia sẻ phần ăn uống cho mình, không lo sợ bị đói."
  },
  {
    "no": 5,
    "content": "Ăn cơm xong nói \"Con mời... ăn cơm, con thôi ạ\" {K1,K2,K3}",
    "note": "- Sau khi ăn cơm xong: \"Con mời ông/bà, bố/mẹ ăn cơm, con thôi ạ\", \"Em mời anh chị ăn cơm, em thôi ạ\".\n- Trước khi đi ra khỏi nhà, phải chào và xin phép: \"Con chào ông/bà, bố/mẹ, anh/chị, con xin phép đi ....\"\n- Khi về tới nhà, phải chào: \"Con chào ông/bà, bố/mẹ, anh/chị, con đã về ạ\".",
    "benefit": "Các con đi đến chỗ nào, hội chúng nào cũng được mọi người chào đón."
  },
  {
    "no": 6,
    "content": "Chủ động giúp đỡ bố mẹ làm việc nhà {K3}",
    "note": "- Các con chủ động xin bố mẹ việc nhà để làm giúp đỡ bố mẹ. Khi làm, các con khởi tâm để dẹp trừ lười biếng, báo hiếu bố mẹ.\n- Sau này, các con có thể chủ động xin các việc ở CLB La Hầu La để làm.",
    "benefit": "Các con có nhiều niềm ham thích phát triển sự nghiệp và trên con đường phát triển sự nghiệp đó, các con sẽ được nhiều người giúp đỡ. Nếu các con xin việc trong CLB để làm, các con sẽ phát triển sự nghiệp nhanh hơn, sự thành công trong sự nghiệp được tốt đẹp hơn."
  },
  {
    "no": 7,
    "content": "Tạo bất ngờ cho bố mẹ {K3}",
    "note": "- Tạo sự bất ngờ cho bố mẹ qua các việc làm có kết quả khiến bố mẹ vui.\n- Trong CLB La Hầu La, các con kể ra niềm vui, niềm hạnh phúc khi sinh hoạt trong CLB.",
    "benefit": "Sau này các con sẽ có nhân duyên được mọi người yêu quý, giúp đỡ khiến các con được thành danh thành nghiệp."
  }
]
```
