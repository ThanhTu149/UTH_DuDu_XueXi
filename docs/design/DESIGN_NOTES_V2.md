# DuDu × UTH — Bàn giao thiết kế v2 (concept) & v2.1 (bản chốt theo triển khai)

Trang **DuDu × UTH · Nhận diện mới** (concept v2) là nguồn triển khai ban đầu; bản chốt bám theo **Figma v2.1 — DuDu × UTH · v2.1 Triển khai** (xem mục “Triển khai thực tế so với concept” cuối file). Thương hiệu dùng dấu nhân **×**. Dữ liệu trong các frame là mẫu cho học kỳ I, 2026–2027. [Trang Figma concept](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-105) · [Trang Figma v2.1](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-105)

## Nhận diện và token

| Vai trò | Token |
| --- | --- |
| Nền giấy, thẻ, viền | `#F6F4ED` · `#FFFFFF` · `#E5E8DF` |
| Chữ chính, chữ phụ | `#172C25` · `#53675F` |
| Hero, hành động chính | Xanh rừng `#123D32` · xanh đậm `#07594B` |
| Điểm nhấn | CTA hero `#DDF0AF` · nền xanh nhạt `#E4F3E8` · đĩa avatar và track `#CDEACD` · vòng trang trí `#356351` / `#76A18D` |
| Màu theo ngữ nghĩa | Hạn gấp `#FBE5D6` / `#8C3C21` · theo dõi `#F7EDD5` / `#755015` · số liệu phụ `#E8F2F4` / `#285864` · chữ GPA phụ `#514678` |
| Be Vietnam Pro | Tiêu đề trang 25 ExtraBold, hero desktop 34–38 và mobile 25 ExtraBold, tiêu đề nhóm 16–20 Bold, nội dung 11–14, số KPI desktop 26–32 và kết quả lớn 45–49 px |
| Hình học và spacing | Thẻ desktop/mobile 20 px, hero desktop 23 px, nút 12 px, chip tròn. Desktop dùng sidebar 216 px, thanh trên 86 px, lề ngang 28 px, gap 16–18 px. Mobile lề 16 px, gap 11–13 px. |

V2 chuyển sang giao diện sáng nền giấy với xanh rừng xuyên suốt dashboard và widget. Avatar Tú đeo kính xuất hiện như sticker trong hero, điều hướng và widget. Nền phẳng kết hợp các vòng đồng tâm, đĩa mint, viền trắng và vài nét lấp lánh. Dùng CSS hoặc SVG cho phần trang trí và cắt avatar tròn theo từng vị trí.

Giọng điệu là lời nhắc từ bạn học. Giữ các câu “Tối rồi, Tú ơi!”, “DuDu nhắc bạn nộp bài tập nhóm Giải tích 2” và “Đang giữ nhịp tốt” làm mẫu. Khi triển khai, lấy tên, thời điểm và hạn từ snapshot. Copy hướng người dùng đến một việc cụ thể bằng “Xem bài tập”, “Ôn lại bài giữa kỳ” và “Thử kịch bản điểm”.

## Màn hình để triển khai

| Frame | Kích thước và ảnh | Bố cục, nội dung và CTA |
| --- | --- | --- |
| [01 · Tổng quan — Desktop](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=22-105) | 1440 × 996 · [PNG](./figma/v2/01-tong-quan-desktop.png) | Sidebar trắng, tìm kiếm, chuông, đăng nhập. Hero cá nhân và nhịp tuần 6h40/8h chia cột 762/390 px. Bốn KPI 86, 8.4, 18/24 và 3 việc. Bên dưới có ba việc ưu tiên, hai điểm cần theo dõi, ba thẻ môn và mục tiêu GPA. CTA **Xem bài tập**, **Mở lịch**, **Tất cả môn**, **Thử kịch bản điểm**. |
| [02 · Widget vuông — Hai trạng thái](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=22-417) | 964 × 640 · [PNG](./figma/v2/02-widget-hai-trang-thai.png) | Board đối chiếu hai trạng thái. Dùng hai frame con bên dưới để đo cửa sổ Electron. |
| [03 · Chi tiết môn — Desktop](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=23-105) | 1440 × 923 · [PNG](./figma/v2/03-chi-tiet-mon.png) | Breadcrumb, hero Mạch điện tử với logo UTH và 7.6/10. Ba KPI điểm và trọng số. Bảng năm đầu điểm bên trái, mục tiêu và hai slider bên phải. Kịch bản mẫu đạt 8.0. CTA **Quay lại tổng quan**. |
| [04 · Mục tiêu GPA — Desktop](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=23-301) | 1440 × 923 · [PNG](./figma/v2/04-muc-tieu-gpa.png) | Hero “Thử kịch bản điểm”, ba KPI 8.4 hiện tại, 8.6 dự kiến, 8.9 mục tiêu. Sáu slider theo tín chỉ bên trái, kết quả và “Chưa lưu” bên phải. CTA **Lưu kịch bản**, **Đặt làm mục tiêu** và quay về tổng quan. |
| [05 · Tổng quan — Mobile](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=23-507) | 390 × 844 · [PNG](./figma/v2/05-tong-quan-mobile.png) | Avatar và chuông, hero có **Xem bài tập**, hai KPI, ba việc ưu tiên, hai thẻ môn. Thanh đáy năm mục **Tổng quan**, **Môn học**, **Điểm**, **Lịch**, **GPA**. |

- [02A · Gọn](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=22-421) · 360 × 360, bo 32 px, nội dung 330 px. Header có avatar, logo UTH, sáu chấm kéo và nút mở rộng. Thẻ mint chia ring sức khoẻ 86 và GPA 8.4. Deadline 23:59 màu đào, dưới là 3 việc và chuỗi 3 ngày. Hai nút cao 36 px, **Bảng điều khiển** nền xanh và **Đăng nhập UTH** nền trắng. [PNG](./figma/v2/02a-widget-gon.png)
- [02B · Chi tiết](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=22-481) · 480 × 480, bo 35 px, nội dung 448 px. Cùng header với nút thu gọn. Hero xanh rừng hiển thị 86/100, 8.4/10 và sticker. Ba KPI màu cho 18/24 tín chỉ, 6h40 tuần này và chuỗi 3 ngày. Hai cột 252/186 px cho ba việc ưu tiên và hai điểm 6.5, 7.0. CTA giống 02A. [PNG](./figma/v2/02b-widget-chi-tiet.png)
- Tham chiếu bổ sung gồm [Thành phần DuDu × UTH](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=25-105) [PNG](./figma/v2/06-thanh-phan.png) và [Nguồn ảnh thương hiệu](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-106) [PNG](./figma/v2/07-nguon-anh-thuong-hieu.png).

## Asset dùng trong code

| File | Nguồn và cách dùng |
| --- | --- |
| [public/brand/dudu-avatar.png](../../public/brand/dudu-avatar.png) | 512 × 512, xuất PNG từ [layer avatar gốc](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-107) có raster nguồn 1086 × 1086. Dùng được ở trên 2× cho avatar hero lớn nhất 208 px. |
| [public/brand/uth-logo.png](../../public/brand/uth-logo.png) | 200 × 115 PNG, byte gốc của image fill [UTH · logo gốc](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-108). Giữ tỉ lệ và nền trắng khi đặt rộng 53–76 px. |
| [public/brand/dudu-wordmark.svg](../../public/brand/dudu-wordmark.svg) | Vector đã outline từ [tiêu đề nhận diện](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=22-590), viewBox 300 × 39. Dùng làm wordmark, kèm tên truy cập khi hiển thị dưới dạng hình. |

## Thứ tự ưu tiên và UX

1. **Token, shell desktop và 01 trước.** Nối trạng thái đăng nhập, ưu tiên, nhịp tuần và liên kết tới đúng môn/bài từ snapshot. Nút đổi sang **Đồng bộ UTH** sau khi kết nối và mở lại đăng nhập khi hết phiên.
2. **02A/02B tiếp theo.** Dùng cùng dữ liệu với dashboard. Gắn vùng kéo vào header và giữ nút bấm ngoài vùng kéo. Giữ vị trí khi đổi cỡ trong giới hạn màn hình. Hỗ trợ bàn phím cho mở/thu và đưa focus sang dashboard khi bấm CTA.
3. **03, 04 rồi 05.** Điểm chưa chấm hiển thị dấu gạch dài. Slider dùng trọng số bài hoặc tín chỉ, cập nhật kết quả ngay và làm tròn ở bước hiển thị. Giữ **Lưu kịch bản** và **Đặt làm mục tiêu** là hai thao tác riêng. Mobile giữ thanh đáy dễ chạm và khoảng an toàn thiết bị.

Còn thiếu thiết kế cho các trạng thái đã kết nối, đang đồng bộ, lỗi và dữ liệu rỗng, cùng màn riêng cho Điểm số, Lịch và Cài đặt. V2 cũng chưa chỉ định điểm neo màn hình mặc định của widget.

## Triển khai thực tế so với concept

Các frame 01–05 và 02A/02B ở trên là **concept v2** trong Figma. Bản triển khai trong repo đã điều chỉnh theo review sau khi dựng thử; **ảnh thực tế** nằm ở `docs/screenshots/` (09 widget gọn, 10 widget chi tiết, 11 Tối nay học gì, 01 Tổng quan, 07 Cài đặt…). Sau review, Codex đã hoàn tất **Figma v2.1 — page [DuDu × UTH · v2.1 Triển khai](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-105)** và xuất 4 PNG vào [`figma/v2-impl/`](./figma/v2-impl/README.md): [01 Widget gọn](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-106) · [02 Widget chi tiết](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-107) · [03 Tối nay](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=37-105) · [04 Tổng quan](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=38-105). Bộ frame này đã khớp bản triển khai (không còn ring sức khoẻ, có việc tiếp theo + quick actions, 4 chỉ số, card Tối nay, panel “Có gì mới”); Codex đã kiểm tra 4 ảnh không bị cắt chữ. Bảng dưới đây đối chiếu **concept v2 gốc (01–05, 02A/02B)** với bản chạy; các khác biệt này đã được đưa vào Figma v2.1. Những khác biệt chính:

| Hạng mục | Concept Figma v2 | Triển khai thực tế |
| --- | --- | --- |
| Widget gọn (360 × 360) | 02A: thẻ mint có vòng sức khoẻ 86 + GPA 8.4; banner deadline; 3 việc cần chú ý + chuỗi 3 ngày | **Không còn health ring / hero GPA.** Ưu tiên thẻ **việc tiếp theo** (quá hạn / sắp đến hạn / ôn điểm yếu) + 3 nút nhanh **Mở bài · Hoãn 1h · Xong**; 3 chỉ số **Điểm TB tạm tính** (kèm `x/y môn có điểm`), **Nhịp tuần**, **Chuỗi học**; link **Tối nay học gì?**; dòng trạng thái đồng bộ / “N thay đổi mới”; 2 nút **Bảng điều khiển** + **Đăng nhập/Đồng bộ UTH**. |
| Widget chi tiết (480 × 480) | 02B: hero xanh rừng với sức khoẻ 86/100, GPA 8.4, sticker; 3 KPI (Tín chỉ, Tuần này, Chuỗi học); 2 cột Việc ưu tiên + Điểm cần theo dõi | **Không có hero sức khoẻ/sticker.** Thêm dòng trạng thái **Hai nguồn** (Điểm cập nhật HH:mm · Lịch cập nhật/chưa cập nhật · “Giữ dữ liệu cũ cho phần lỗi” · “N thay đổi mới”); thẻ việc tiếp theo + quick actions; 4 chỉ số: **Điểm TB tạm tính**, **Tín chỉ (ước tính)**, **Nhịp tuần**, **Chuỗi học**; **Việc ưu tiên** không lặp việc hero; **Điểm cần theo dõi**; card **Tối nay học gì?**; 2 nút như 02A. |
| “Sức khoẻ học kỳ” | Vòng 86 trong cả 02A/02B | Chỉ còn là KPI **tham khảo** trên Dashboard (nhãn “tham khảo” + tooltip); bỏ khỏi widget. Chưa có GPA thì hiển thị `—` / “Chưa có điểm”. |
| Quick actions & Hoàn tác | Chưa có trong concept | Có trên thẻ việc tiếp theo: **Mở bài / Xem chi tiết / Xem điểm**, **Hoãn 1h**, **Xong**; ghi `snapshot.attention.handled/snoozed`; toast + **Hoàn tác**. |
| Tên gọi điểm | “GPA dự kiến” | **“Điểm TB tạm tính”** (tín chỉ còn ước tính); KPI/sub hiện `x/y môn có điểm`. Tín chỉ sửa được trong **Cài đặt → Tín chỉ môn học**. |
| Màn/khối ngoài concept | Concept chưa có frame cho Tối nay học gì?, Có gì mới trên UTH?, Cài đặt tín chỉ/tài khoản, trạng thái đồng bộ một phần | Đã triển khai: `#/tonight` (chọn 30/60/90/120 phút; mặc định 90 → demo 50 + 25 + 15; việc bị hoãn; giờ bắt đầu block, lý do, nút mở); panel **“Có gì mới trên UTH?”** (tối đa 4 thay đổi); **Tín chỉ môn học** + **Tài khoản UTH** (Ghi nhớ đăng nhập — mã hoá DPAPI); banner **“Đồng bộ một phần”**; trạng thái từng nguồn; toast **Hoàn tác**. |
| Đồng bộ & thay đổi | Chưa mô tả | `snapshot.sync` = `{ at, partial, gradesAt, calendarAt, calendarOk, coursesTotal, coursesUpdated, coursesFailed, changes? }`; giữ môn cũ khi lỗi/báo cáo rỗng, giữ `dueAt` & task UTH cũ khi lịch lỗi, giữ tín chỉ đã sửa; `buildSyncChanges` so sánh UTH trước/sau; chỉ báo thay đổi khi đã có dữ liệu UTH. |
| Vị trí widget | “Chưa chỉ định điểm neo màn hình mặc định” | Mặc định sát trái, giữa dọc (`workArea.x + 24`, `centerY` giữa màn hình); kéo bằng header; nhớ `userData/island-window.json`; animation bounds 220 ms; tray **“Đưa widget về bên trái màn hình”**. |
| Khác | Sidebar concept 216 px; compact có 3 việc | Sidebar triển khai 232 px; compact chỉ 1 thẻ việc + quick actions (không phải 3 việc); mobile giữ 5 mục chính + “Tôi”. Avatar dùng `public/brand/dudu-avatar.png`, logo UTH dùng `public/brand/uth-logo.png`; `dudu-wordmark.svg` có trong assets nhưng UI dùng chữ + avatar. |

Ảnh thực tế: `docs/screenshots/09-island-collapsed.png` (widget 360 × 360 trong khung preview 400 × 400), `10-island-expanded.png` (480 × 480 trong khung 520 × 520), `11-tonight.png`, `01-dashboard.png`, `07-settings.png` (và 02–06, 08).

**Figma v2.1 — bản vẽ theo triển khai** (dùng để đối chiếu khi làm tiếp; concept v2 ở trên vẫn giữ để tham khảo lịch sử):

| Frame v2.1 (Figma) | Ảnh | Nội dung |
| --- | --- | --- |
| 01 · Widget gọn · [node 36-106](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-106) | [`01-widget-gon-v21.png`](./figma/v2-impl/01-widget-gon-v21.png) | 360 × 360; không health ring; thẻ việc tiếp theo + **Hoãn 1h / Xong**; 3 chỉ số Điểm TB tạm tính, Nhịp tuần, Chuỗi học; link Tối nay; 2 nút Bảng điều khiển / Đăng nhập UTH. |
| 02 · Widget chi tiết · [node 36-107](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-107) | [`02-widget-chi-tiet-v21.png`](./figma/v2-impl/02-widget-chi-tiet-v21.png) | 480 × 480; thêm Tín chỉ, Việc ưu tiên, Điểm cần theo dõi, card Tối nay; không hero sức khoẻ. |
| 03 · Tối nay học gì? · [node 37-105](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=37-105) | [`03-tonight-v21.png`](./figma/v2-impl/03-tonight-v21.png) | 90 phút → 50′ deadline + 25′ ôn điểm yếu + 15′ dự phòng; Việc nên dời; giờ bắt đầu block. |
| 04 · Tổng quan · [node 38-105](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=38-105) | [`04-tong-quan-v21.png`](./figma/v2-impl/04-tong-quan-v21.png) | Hero, panel “Có gì mới trên UTH?”, 4 KPI (Sức khoẻ tham khảo, Điểm TB tạm tính, Tín chỉ, Cần chú ý), Việc ưu tiên, Điểm cần theo dõi. |

Figma v2.1 vẫn chưa có frame riêng cho Điểm số, Lịch & deadline, Cài đặt (tín chỉ/tài khoản) và các trạng thái đồng bộ một phần; ảnh thực tế của các màn đó ở `docs/screenshots/`.
