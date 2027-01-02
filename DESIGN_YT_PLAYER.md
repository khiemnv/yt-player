# Thiết kế YT Player

Tài liệu thiết kế riêng cho các trang quản lý playlist và phát video.

## Triết lý thiết kế

- Giao diện Material UI, responsive và ưu tiên thao tác trực tiếp.
- Layout toàn ứng dụng dùng flex column với chiều cao viewport; header/AppBar cố định, phần body fill và các content container tự scroll.
- Trang dashboard chia rõ title bar, filter bar và content area; playlist được hiển thị bằng card grid và content cuộn riêng.
- Trang chi tiết playlist chia hai vùng: playlist panel bên trái và play area ở giữa.
- Playlist panel gồm title bar, danh sách video có scroll và row “Add video” cuối danh sách.
- Title bar playlist dùng Select để chuyển nhanh giữa các playlist; nút Edit details, Save/Clone và Add video được đặt cạnh title.
- Play area tự căn giữa player theo chiều ngang và dọc, player giữ tỷ lệ 16:9 và giới hạn kích thước.
- Footer điều khiển được căn 3 vùng: toggle playlist bên trái, transport controls ở giữa, Shuffle/Repeat bên phải.
- Accent chính của playlist/detail đồng bộ dashboard là `#5965d8`; nền trang `#f6f7fb`/`#f6f7f9`, panel `#ffffff`, border `#dfe3e8`.
- AppBar responsive chiếm full width, không shrink và body còn lại fill phần viewport còn trống.
- Khoảng cách, đường viền, bo góc và bóng nhẹ tạo phân cấp mà không làm mất tập trung vào nội dung.
- Các trạng thái loading, lỗi, danh sách rỗng và menu tác vụ được hiển thị gần ngữ cảnh sử dụng.
- Font chính là Noto Sans với Segoe UI/Arial làm font dự phòng để hỗ trợ đầy đủ ký tự tiếng Việt.

## Bố cục theo trang

### Playlist Dashboard

- Root dashboard có chiều cao đầy đủ và overflow ẩn.
- Container có chiều cao đầy đủ, dùng flex column.
- Title bar và filter bar không scroll.
- Content area `flex: 1`, `minHeight: 0`, `overflowY: auto`.
- Card grid tự co theo chiều rộng bằng `repeat(auto-fill, minmax(260px, 1fr))`.
- Create/Edit dùng chung `PlaylistFormDialog`.

### Playlist Detail

- Playlist panel desktop có chiều rộng tối đa khoảng 500px, fill chiều cao content.
- Playlist panel mobile dùng chiều cao giới hạn; danh sách bên trong tự scroll.
- Title bar cao 64px, dùng Select thay TextField để chuyển playlist.
- Danh sách item có scroll riêng; row Add video nằm cuối danh sách.
- Play area fill phần còn lại và căn player vào giữa.
- Footer controls cố định ở đáy content theo bố cục 3 vùng.

### LHL

- Root page có `height: 100%`, `minHeight: 0`, `overflowY: auto`.
- Container có chiều cao tối thiểu/full để nội dung khóa sinh cuộn trong page body.

## Quy ước triển khai

- `react-player` đang sử dụng bản stable `3.4.0`.
- ReactPlayer 3 dùng prop `src` và ref media element; các luồng thời gian dùng `currentTime`, không dùng wrapper methods `getCurrentTime()`/`seekTo()` của ReactPlayer 2.
- Giữ nguyên tích hợp `ReactPlayer` và các API/ref trong `PlaylistManager` cho đến khi có spike YouTube riêng được xác nhận.
- Không áp dụng cấu hình phụ đề hoặc thay đổi dependency player như một phần của tài liệu/thay đổi thiết kế hiện tại.
- Thời gian bắt đầu/kết thúc tiếp tục thuộc cấu hình của từng video và được xử lý bởi luồng phát hiện tại.
- Mọi thay đổi liên quan caption hoặc adapter YouTube cần kiểm tra riêng trên trình duyệt để tránh phát sinh lỗi runtime.

## Chức năng phát và lặp

### Play One

- Bấm nút Play của một video trong danh sách phát riêng video đó.
- `handlePlay(video)` đặt `queueIdx = null`, xóa queue và gán video vào `playingVideo`.
- Footer chuyển sang trạng thái Stop.
- Khi phát đơn kết thúc:
  - Nếu Repeat One hoặc Repeat All bật, player được khởi tạo lại để phát lại video.
  - Nếu cả hai repeat đều tắt, phát đơn kết thúc.

### Play All

- Bấm Play ở footer bắt đầu phát toàn bộ danh sách.
- `startPlayAll(shuffle)` xóa phát đơn, tạo queue theo thứ tự playlist hoặc Fisher-Yates khi Shuffle bật, rồi đặt `queueIdx = 0`.
- Khi video queue kết thúc:
  - Repeat One của video bật: phát lại video hiện tại.
  - Repeat One tắt: chuyển sang video kế tiếp.
  - Hết queue:
    - Repeat All bật: quay về video đầu.
    - Repeat All tắt: kết thúc Play All.
- Footer Stop xóa phát đơn/queue và đưa player về trạng thái không phát.

### Repeat All

- Repeat All điều khiển vòng lặp cấp playlist/queue.
- Khi bật, Next ở cuối queue quay về index đầu và Previous ở đầu queue quay về index cuối.
- Khi tắt, Next bị disable ở cuối queue và Previous bị disable ở đầu queue.
- Repeat All và Repeat One là hai cấp repeat độc lập.

### Repeat One

- Repeat One được lưu trên từng video qua trường `repeate`.
- Repeat chip trong danh sách mở/tắt trạng thái của video tương ứng.
- Khi toggle Repeat của video đang phát, trạng thái được đồng bộ vào `playlist`, `playingVideo` ở Play One và `queue` ở Play All.
- Play One phát lại video hiện tại khi Repeat One hoặc Repeat All yêu cầu.
- Play All phát lại video queue hiện tại khi Repeat One bật.

### Cấu hình Start/End

- Bấm Start/End chip mở dialog “Video time”.
- Dialog dùng định dạng `HH:mm:ss`.
- End/start sai hoặc không hợp lệ làm nút Save bị disable.
- Khi dialog sửa video đang phát, nút `Current` lấy thời điểm phát hiện tại.
- `Current` chỉ bật cho video đang phát ở Play One hoặc Play All.
- Save cập nhật `startTime`/`endTime` vào bản làm việc `playlist`.
- Thời điểm player được lấy bằng `getCurrentTime()` hoặc fallback `currentTime`.

## Ma trận tương tác repeat

| Chế độ phát | Repeat One | Repeat All | Khi video kết thúc |
| --- | --- | --- | --- |
| Play One | Bật | Bất kỳ | Phát lại video |
| Play One | Tắt | Bật | Phát lại video |
| Play One | Tắt | Tắt | Dừng |
| Play All | Bật | Bất kỳ | Phát lại video hiện tại |
| Play All | Tắt | Bật | Sang video kế tiếp; cuối queue quay về đầu |
| Play All | Tắt | Tắt | Sang video kế tiếp; cuối queue kết thúc |

## Phân tích `PlaylistManager`

### Thành phần và trách nhiệm

- `PlaylistManager` là trang/quản lý trung tâm của một playlist: nạp dữ liệu playlist, quản lý danh sách video đang sửa, điều khiển phát đơn/phát toàn bộ và lưu/clone.
- `PlaylistItem` chịu hiển thị từng video, kéo thả thứ tự và các thao tác play/edit/delete.
- `VideoModal` chịu thêm/sửa URL, tiêu đề, thời gian bắt đầu/kết thúc và chế độ lặp.
- `PlaylistFormDialog` dùng chung cho Create/Edit playlist ở Dashboard và Edit details ở Playlist Detail.
- `PlaylistTitle` render title bar gồm Select chuyển playlist, nút Save/Clone, nút Edit details và các action liên quan.
- `PlayMode` cung cấp toggle playlist, prev/play-stop/next và toggle shuffle/repeat theo bố cục footer 3 vùng.
- `PlayVideoBox` bọc `ReactPlayer`, tự set source/playing/mute và chuyển trạng thái kết thúc về `PlaylistManager`.

### State chính

- `playlist`: danh sách video đang chỉnh sửa trong phiên hiện tại.
- `originalPlaylist`: dữ liệu đã lưu, dùng so sánh dirty state.
- `playingVideo`: video đang phát ở chế độ phát đơn.
- `queue` và `queueIdx`: danh sách phát toàn bộ và vị trí hiện tại.
- `repeatAll`, `shuffle`, `playing`: cấu hình play-all và trạng thái điều khiển.
- `editingIdx`, `addVideoOpen`: trạng thái form thêm/sửa.
- `showPlaylist`: bật/tắt danh sách bên trái từ footer.
- `playlistEditOpen`: điều khiển dialog Edit playlist chung.
- `allPlaylists`: danh sách dùng để render Select chuyển playlist.
- `sb`: thông báo success/error/warning.
- `playerRef`: truy cập ref của player để seek và kiểm tra thời lượng.

### Luồng chính

1. Nạp `currentPlaylist.videos`, parse JSON thành `originalPlaylist`, sau đó tạo bản làm việc có `id` nội bộ.
2. Người dùng thêm/sửa/xóa/sắp xếp video trong `playlist`.
3. `isPlaylistChanged` so sánh với `originalPlaylist`; chỉ owner mới có thể lưu, người không sở hữu thấy nút clone.
4. Chuyển playlist qua Select điều hướng sang route playlist mới và reset state phát/chỉnh sửa cũ.
5. Edit details dùng dialog chung để sửa title/dateCreated/note.
6. Phát một video đặt `queueIdx = null` và `playingVideo = video`.
7. Play-all đặt queue; shuffle tạo queue bằng Fisher-Yates; `queueIdx = 0`.
8. Khi video kết thúc, play đơn kiểm tra repeat của video; play-all chuyển sang phần tử kế tiếp hoặc lặp/restart theo `repeatAll`.
9. End time được kiểm tra trong progress/time update; đến mốc kết thúc thì dừng source và gọi callback kết thúc.
10. Lưu gửi danh sách đã bỏ `id` qua `extractVideos`; clone sao chép playlist hiện tại với danh sách làm việc mới.

### Cấu hình video hiện tại

`PlayVideoBox` đang đặt:

- source từ `video.videourl`;
- start/end trong cấu hình player hoặc props theo adapter đang dùng;
- phụ đề YouTube bằng `cc_load_policy`;
- mute ban đầu, sau đó bỏ mute khi player phát;
- progress interval để kiểm tra end time;
- callbacks pause/play/ended/progress/ready.

Khi tài liệu hoặc implementation thay đổi, cần xác nhận theo đúng API của phiên bản `react-player` đang cài đặt; source prop, ref methods và cấu hình YouTube phải thuộc cùng một major version.

## Sơ đồ use case

```mermaid
flowchart LR
    user(["Người dùng"])

    subgraph playlistPage["Trang Playlist"]
        viewList["Xem danh sách playlist"]
        searchSort["Tìm kiếm / sắp xếp playlist"]
        managePlaylist["Tạo / sửa / xóa playlist"]
        openPlaylist["Mở chi tiết playlist"]
        manageVideos["Thêm / sửa / xóa video"]
        arrangeVideos["Kéo thả / sắp xếp video"]
        configureVideo["Thiết lập thời gian bắt đầu / kết thúc / lặp"]
        playback["Phát / dừng / chuyển video"]
        modes["Trộn hoặc lặp playlist"]
        save["Lưu thay đổi"]
        clone["Sao chép playlist"]
    end

    user --> viewList
    user --> searchSort
    user --> managePlaylist
    user --> openPlaylist
    openPlaylist --> manageVideos
    openPlaylist --> arrangeVideos
    manageVideos --> configureVideo
    openPlaylist --> playback
    openPlaylist --> modes
    openPlaylist --> save
    openPlaylist --> clone
```

Các use case chính:

- Tạo, sửa, xóa, tìm kiếm và sắp xếp playlist.
- Mở playlist để quản lý danh sách video, thiết lập đoạn phát/lặp và kéo thả thứ tự.
- Phát/dừng video, phát toàn bộ playlist, chuyển bài, trộn thứ tự hoặc lặp playlist.
- Lưu thay đổi playlist và sao chép playlist.

## Sơ đồ trạng thái

```mermaid
stateDiagram-v2
    [*] --> ChuaDangNhap
    ChuaDangNhap --> DaDangNhap: Đăng nhập thành công
    DaDangNhap --> ChuaDangNhap: Đăng xuất / phiên hết hạn

    state "Phiên YT Player" as ytSession {
        [*] --> DanhSachPlaylist
        DanhSachPlaylist --> BieuMauPlaylist: Tạo / sửa playlist
        BieuMauPlaylist --> DangLuuPlaylist: Lưu
        DangLuuPlaylist --> DanhSachPlaylist: Thành công
        DangLuuPlaylist --> BieuMauPlaylist: Thất bại
        DanhSachPlaylist --> ChiTietPlaylist: Mở playlist

        ChiTietPlaylist --> DangChinhSuaVideo: Thêm / sửa video
        DangChinhSuaVideo --> ChiTietPlaylist: Lưu / hủy
        ChiTietPlaylist --> DangPhat: Play video / Play all
        DangPhat --> ChiTietPlaylist: Dừng / kết thúc
        ChiTietPlaylist --> DanhSachPlaylist: Quay lại
    }

    DaDangNhap --> ytSession
    ytSession --> ChuaDangNhap: Đăng xuất / phiên hết hạn
```
