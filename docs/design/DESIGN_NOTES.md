# DuDu x UTH — Ghi chú bàn giao UI

Mọi tên, lịch, học phần và điểm trong các màn hình đều là **dữ liệu minh hoạ**. Fixture dùng học kỳ I 2026–2027 và thời điểm 21:44 ngày 22/12/2026 (Asia/Ho_Chi_Minh). [File Figma](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion)

| Frame | Kích thước | PNG |
| --- | --- | --- |
| 07 · Widget vuông — Gọn | 360 × 360 | [07-widget-square-compact.png](./figma/07-widget-square-compact.png) |
| 08 · Widget vuông — Chi tiết | 480 × 480 | [08-widget-square-detail.png](./figma/08-widget-square-detail.png) |
| 01 · Tổng quan — Desktop | 1440 × 1120 | [01-overview-desktop.png](./figma/01-overview-desktop.png) |
| 02 · Chi tiết môn — Desktop | 1440 × 1100 | [02-course-desktop.png](./figma/02-course-desktop.png) |
| 03 · Tổng quan — Mobile | 390 × 844 | [03-overview-mobile.png](./figma/03-overview-mobile.png) |
| 04 · GPA Planner | 1440 × 1100 | [04-gpa-planner.png](./figma/04-gpa-planner.png) |
| 05 · Dynamic Island — Thu gọn (tham khảo) | 420 × 64 | [05-island-collapsed.png](./figma/05-island-collapsed.png) |
| 06 · Dynamic Island — Mở rộng (tham khảo) | 420 × 620 | [06-island-expanded.png](./figma/06-island-expanded.png) |

## Token và bố cục dashboard

| Nhóm | Giá trị |
| --- | --- |
| Nền, mặt thẻ, chữ | `--bg #F6F4EE`, `--surface #FFFFFF`, `--ink #172033`, `--muted #687086`, `--line #E7E3D9` |
| Thương hiệu | `--primary #2D4FDF`, `--primary-strong #1E36A8`, nền hero `#172E8B`, nền chọn `#EDF2FF`, sky `#DCE8FF` |
| Trạng thái | Mint `#16C7A4` / chữ `#12694F`, hổ phách `#FFAA2B` / chữ `#8F530D`, san hô `#FF6B6B` / chữ `#A03139` |
| Typography | Be Vietnam Pro. Tiêu đề trang 28–37 px ExtraBold, tiêu đề nhóm 19–22 px Bold, nội dung 12–14 px, số KPI 23–60 px ExtraBold. Caption 9–11 px dùng cho nhãn phụ. |
| Khoảng cách và bo góc | Nhịp 4 / 8 / 12 / 16 / 24 / 32 / 48 px. Thẻ 22–24 px, hero 24–26 px, nút 12 px, badge dạng pill. Viền trong 1 px và bóng nhẹ ở các thẻ chính. |
| Icon | Nét Lucide, 16–20 px cho thao tác. Kèm chữ hoặc tên truy cập cho biểu tượng đứng riêng. [Lucide](https://lucide.dev/) |

- **Desktop** dùng sidebar 240 px và top bar 77 px. Nội dung có lề 32 px, cột chính 772 px và rail 344 px cách nhau 20 px. Màn Tổng quan có bốn KPI và lưới môn 3×2. Khi vùng nội dung hẹp, xếp rail dưới cột chính và giảm lưới thẻ theo chiều rộng.
- **Mobile** dùng lề 16 px, hai KPI nhỏ, hai việc ưu tiên hiển thị ngay và lối vào danh sách đầy đủ. Thanh năm tab bám đáy, thêm khoảng an toàn của thiết bị. Để cụm môn cuộn ngang khi có thêm thẻ. Dành vùng chạm tối thiểu 44 px cho điều hướng và nút biểu tượng.
- **Dữ liệu phiên học** dùng cột cobalt cho thời gian đã ghi và cột nhạt cho phần kế hoạch. Tổng 6 giờ 40 chỉ tính phiên đã ghi.

## Trạng thái và chuyển động

- Nút chính mặc định cobalt, hover chuyển sang chàm đậm. Nút phụ và thẻ nhấn được dùng nền xanh nhạt khi hover. Focus hiển thị viền cobalt 2 px, cách phần tử 2 px. Giữ nhãn trạng thái bằng chữ cho cảnh báo điểm và deadline.
- Hover đổi nền hoặc viền trong khoảng 150 ms. Khi kéo slider, cập nhật con số ngay và giữ núm theo con trỏ. Hỗ trợ bàn phím, đặt bước 0.1 và đọc tên môn cùng giá trị. Vòng tiến độ có thể chuyển trong 240 ms sau khi có dữ liệu. Tắt chuyển động trang trí khi người dùng bật giảm chuyển động.
- Đồng bộ có các trạng thái **Đang đồng bộ**, **Đã đồng bộ**, **Cần đăng nhập UTH** và **Thử lại**. Trong lúc tải, giữ số liệu lần gần nhất và khóa thao tác đồng bộ lặp. Khi trống, gợi ý “Chưa có điểm cho môn này” hoặc “Bạn đã xử lý hết việc ưu tiên”. Điểm chưa chấm dùng dấu gạch dài trong bảng.
- Planner hiển thị **Chưa lưu** khi có thay đổi. Sau lưu, báo **Đã lưu trên thiết bị này**. **Đặt làm mục tiêu** cập nhật mục tiêu học kỳ. Hai thao tác có phản hồi riêng. Màn hình trong Figma thể hiện trạng thái mẫu và hàng slider đang được chỉnh.

## Luồng chính và dữ liệu

1. **Tổng quan → Chi tiết môn.** Mở cảnh báo Giữa kỳ 1 hoặc thẻ Mạch điện tử để xem đầu điểm, trọng số, gợi ý học lại và lịch sắp tới. Từ việc gấp, mở bài tập đúng môn.
2. **Chi tiết môn → Thử điểm.** Điểm hiện tại Mạch điện tử là 7.6 trên 50% trọng số đã chấm. Với 8.5 ở Giữa kỳ 2 (30%) và giả định 8.25 ở cuối kỳ (20%), điểm môn đạt 8.0. Nhãn B+, A−, A là nhãn minh hoạ. Áp dụng bảng quy đổi của UTH trước khi hiển thị hệ 4.
3. **Tổng quan → GPA Planner.** CTA đi thẳng đến kịch bản 8.6. Dùng bình quân có trọng số tín chỉ, làm tròn số hiển thị ở bước cuối. Mẫu có 18 tín chỉ đang học, GPA hiện tại 8.4, dự kiến 8.6, mục tiêu kịch bản 8.9 và mục tiêu đang dùng 8.2. Với mục tiêu điểm môn vượt 10 ở phần còn lại, hiển thị mức tối đa có thể đạt.
4. **Đồng bộ → Island và dashboard.** Electron cập nhật chung ảnh chụp dữ liệu học tập lưu cục bộ. Khi luồng lấy dữ liệu thật chưa được cấu hình, hiển thị trạng thái minh hoạ hoặc hướng dẫn kết nối, đồng thời giữ kết quả lần gần nhất.

## Widget vuông · UI chính của Electron

**07 · Gọn** là trạng thái mặc định của DuDu x UTH. Widget xuất hiện bên trái màn hình và có thể kéo sang vị trí khác bằng thanh trên. **08 · Chi tiết** là mini dashboard hai cột, mở từ chevron. **Mở bảng điều khiển** đưa người dùng tới cửa sổ dashboard riêng (01–04).

| State | Canvas | Vỏ hiển thị | Nội dung |
| --- | --- | --- | --- |
| [07 · Gọn](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion?node-id=16-81) | 360 × 360 | 348 × 348, bán kính 36 px | Health, GPA, hạn gần nhất, số việc cần chú ý, chuỗi học và hai thao tác chính |
| [08 · Chi tiết](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion?node-id=16-82) | 480 × 480 | 468 × 468, bán kính 42 px | Health, GPA, ba KPI màu, ba việc ưu tiên, radar hai đầu điểm và hai thao tác chính |

- **Bố cục và thị giác.** Vùng đệm alpha 6 px cho viền và bóng. Dùng nền obsidian `#090B11` / `#131A29`, cobalt nút chính `#2B4CDA` → `#3E62F2`, ring mint `#2BE7BC` → xanh `#5A8DFF` và hổ phách cho hạn gần. Be Vietnam Pro, nội dung 11–13 px, nhãn phụ tối thiểu 10 px (9 px cho đơn vị và nhãn thời gian nhỏ). State 08 dùng hàng KPI 3 cột và lưới ưu tiên/radar 233/195 px. [Ảnh tham khảo Pinterest](./reference-pinterest.webp)
- **Đặt vị trí và thao tác.** Đề xuất vị trí ban đầu cách mép trái `workArea` 16 DIP, gần một phần ba phía trên màn hình. Ghi nhớ vị trí kéo theo màn hình. Giữ mép trái và mép trên khi đổi cỡ nếu còn chỗ, rồi giới hạn bounds theo vùng làm việc. Gắn `-webkit-app-region: drag` vào vùng kéo ở đầu widget và `no-drag` cho nút. Chevron hoặc phím Esc thu gọn state 08.
- **Dữ liệu và đồng bộ.** Hai state chia sẻ snapshot với dashboard. Mẫu dùng sức khoẻ 86/100, GPA 8.4/10, mục tiêu 8.2, tín chỉ 18/24, nhịp tuần 400/480 phút và chuỗi 3 ngày. Nút hiện **Đăng nhập UTH** với dữ liệu minh hoạ hoặc khi phiên hết hạn, chuyển thành **Đồng bộ UTH** khi đã kết nối. Giữ nhãn trạng thái theo nguồn dữ liệu và hiển thị tiến trình xử lý khi đang chạy. [IslandApp.tsx](../../src/island/IslandApp.tsx) · [island.css](../../src/island/island.css)

## Dynamic Island · Phương án pill trước đây

[05 · Thu gọn](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion?node-id=11-75) và [06 · Mở rộng](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion?node-id=11-76) là phương án pill cũ, lưu để tham khảo. Hướng triển khai hiện tại dùng widget vuông 07–08.
