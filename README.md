<div align="center">

# 🌿 DuDu × UTH

**Widget học tập nổi cho sinh viên UTH — biết ngay việc gì cần làm tiếp theo.**

Không chỉ xem điểm: mở widget là thấy việc gần nhất, bấm **Hoãn 1h** / **Xong** ngay tại chỗ, và có một kế hoạch **Tối nay học gì?** vừa sức.

[![CI](https://github.com/ThanhTu149/UTH_DuDu_XueXi/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ThanhTu149/UTH_DuDu_XueXi/actions/workflows/ci.yml)
[![Electron](https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React 19](https://img.shields.io/badge/React-19-123D32?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933?logo=nodedotjs&logoColor=white)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-DDF0AF.svg)](LICENSE)
[![Phiên bản](https://img.shields.io/badge/phi%C3%AAn%20b%E1%BA%A3n-0.2.0-07594B.svg)](package.json)

[GitHub](https://github.com/ThanhTu149/UTH_DuDu_XueXi) · [Figma v2](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-105) · [Kiến trúc](docs/ARCHITECTURE.md) · [Quyền riêng tư](docs/PRIVACY.md)

<sub>Phiên bản <strong>0.2.0</strong> · tháng 12/2026 · Windows x64</sub>

</div>

---

<p align="center">
  <img src="docs/screenshots/09-island-collapsed.png" alt="Widget DuDu × UTH bản gọn 360 × 360: việc tiếp theo, Hoãn 1h, Xong, 3 chỉ số" width="380" />
  <br />
  <sub><strong>Widget gọn — 360 × 360.</strong> Việc tiếp theo + <strong>Mở bài · Hoãn 1h · Xong</strong>; Điểm TB tạm tính, Nhịp tuần, Chuỗi học.</sub>
  <br /><br />
  <img src="docs/screenshots/10-island-expanded.png" alt="Widget DuDu × UTH bản chi tiết 480 × 480: 4 chỉ số, Việc ưu tiên, Điểm cần theo dõi, Tối nay học gì" width="430" />
  <br />
  <sub><strong>Widget chi tiết — 480 × 480.</strong> Thêm Tín chỉ, Việc ưu tiên, Điểm cần theo dõi, card Tối nay học gì? và trạng thái Hai nguồn.</sub>
  <br />
  <sub><em>Ảnh chụp ở chế độ preview: 400 × 400 và 520 × 520; widget thật là 360 × 360 và 480 × 480.</em></sub>
</p>

## Vì sao có DuDu × UTH?

Giữa kỳ có 6 môn, mỗi môn một bảng trọng số, một rừng deadline và một câu hỏi: **“Mình đang ở đâu và cần làm gì tiếp theo?”**

**DuDu × UTH** trả lời bằng một widget vuông nổi bên trái desktop, không cần mở tab:

- **Việc tiếp theo, không phải bảng điểm dài.** Widget gọn chọn đúng một việc còn cứu được — hạn trong 24 giờ → 72 giờ → mới quá hạn → điểm yếu — rồi cho bạn **Hoãn 1h**, **Xong** hoặc mở thẳng bài trên UTH.
- **Tối nay học gì?** Chọn 30 / 60 / 90 / 120 phút; app chia thành các block có giờ bắt đầu, lý do, phần dự phòng và nói rõ việc nào nên dời.
- **Đồng bộ tin cậy.** Đọc UTH theo từng nguồn (điểm / lịch); phần lỗi được giữ nguyên dữ liệu cũ, UI ghi **“Đồng bộ một phần”** thay vì báo thành công giả. Có panel **“Có gì mới trên UTH?”** sau mỗi lần đồng bộ.
- **Ghi nhớ đăng nhập (tuỳ chọn).** Chọn **Ghi nhớ** để lưu tài khoản UTH mã hoá bằng **Windows DPAPI**; app tự đăng nhập lại khi phiên hết hạn và tự đồng bộ nền mỗi 10 phút.
- **Local-first.** Dữ liệu nằm trên máy bạn; không máy chủ của dự án, không analytics, không quảng cáo. Mạng chỉ tới `courses.ut.edu.vn`.

Lần đầu mở app là **dữ liệu minh hoạ** (6 môn, 18 tín chỉ, Điểm TB 8.4…). Kết nối UTH để thay bằng dữ liệu thật.

## Tính năng chính

### Widget vuông & desktop

| Tính năng | Bạn làm được gì |
| --- | --- |
| **Widget gọn — 360 × 360** | Header: avatar Tú, **DuDu × UTH**, nguồn dữ liệu (**Dữ liệu minh hoạ / Đã đồng bộ / Đồng bộ một phần**), logo UTH, grip kéo, nút mở rộng. **Không còn vòng sức khoẻ.** Thẻ **việc tiếp theo** (quá hạn / sắp đến hạn / ôn điểm yếu) + 3 nút nhanh **Mở bài / Xem chi tiết / Xem điểm**, **Hoãn 1h**, **Xong**. 3 chỉ số: **Điểm TB tạm tính** (kèm `x/y môn có điểm`), **Nhịp tuần**, **Chuỗi học**. Link **Tối nay học gì?**, dòng “N thay đổi mới” / “N việc sắp tới” / trạng thái đồng bộ, 2 nút **Bảng điều khiển** + **Đăng nhập / Đồng bộ UTH**. |
| **Widget chi tiết — 480 × 480** | Thêm dòng **Hai nguồn** (“Điểm cập nhật HH:mm · Lịch cập nhật/chưa cập nhật · Giữ dữ liệu cũ cho phần lỗi” + “N thay đổi mới”); 4 chỉ số **Điểm TB tạm tính · Tín chỉ (ước tính) · Nhịp tuần · Chuỗi học**; **Việc ưu tiên** (không lặp việc hero); **Điểm cần theo dõi** (mỗi môn 1 điểm yếu, bỏ mục đang là việc hero); card **Tối nay học gì?**; footer 2 nút. `Esc` hoặc nút thu gọn để về 360 × 360. |
| **Quick actions + Hoàn tác** | **Hoãn 1h**: ẩn việc khỏi widget/nhắc trong 1 giờ (vẫn còn trong Lịch). **Xong**: đánh dấu đã xử lý (với việc tự thêm/UTH trùng `taskId` thì đặt `completed = true`); việc sẽ không nhắc nữa. Cả hai ghi vào `snapshot.attention.handled/snoozed` và có toast **Hoàn tác**. Hoàn tác chỉ áp ngược đúng `handled`/`snoozed`/`task.completed` của **việc đó** trên snapshot hiện tại — không ghi đè điểm mới/tín chỉ/đồng bộ nền xảy ra trong lúc toast còn mở. |
| **Kéo, nhớ vị trí & luôn nổi** | Mặc định sát trái, giữa dọc màn hình chính (`x = workArea.x + 24`); kéo bằng header (icon grip) — vị trí lưu vào `island-window.json` trong thư mục dữ liệu app. Mở rộng/thu gọn giữ mép trái & tâm dọc, animation bounds ~220 ms, luôn kẹp trong `workArea`. Luôn nổi, hiện trên mọi workspace, không hiện trên taskbar. Tray có **“Đưa widget về bên trái màn hình”**. |
| **Nhường chỗ khi làm việc** | Mở **Bảng điều khiển** hoặc cửa sổ **Đăng nhập UTH** → widget thu gọn và tạm ẩn; đóng cửa sổ (khi không còn dashboard/login nào mở) → widget hiện lại. `Alt+Shift+D`/tray khi widget đang ẩn sẽ hiện nó lên. Lệnh **Đồng bộ UTH** từ tray: dashboard đang mở thì dashboard nhận lệnh; nếu không, widget hiện lên và xử lý. |
| **Tray & phím tắt** | `Alt+Shift+D` hoặc menu khay: mở/thu gọn widget, đưa widget về bên trái màn hình, mở bảng điều khiển, đồng bộ UTH, thoát app. Nếu phím tắt bị app khác chiếm → tray ghi “(đang bị chiếm)”. Nháy đúp icon khay để mở dashboard. Chỉ một phiên app; mở lại app sẽ focus dashboard / cửa sổ đăng nhập / widget đang có. |
| **Tự đồng bộ & tự đăng nhập** | Khi app chạy trong Electron: tự đồng bộ nền **mỗi 10 phút** và ~1,2 giây sau khi mở app. Trong widget, auto-sync dùng chung cờ `busyRef` + trạng thái `busy` (“Đang xử lý…”) với nút đồng bộ tay nên không chạy chồng; nếu dashboard và widget cùng đồng bộ một payload, merge lần hai **giữ nguyên `sync.changes`** (không mất “Có gì mới”). Nếu phiên UTH hết hạn và bạn đã chọn **Ghi nhớ đăng nhập**, app tự đăng nhập lại bằng tài khoản đã lưu (mã hoá DPAPI) rồi đồng bộ tiếp. Nếu chưa lưu tài khoản (và đang ở dữ liệu UTH), widget báo **một lần** khi phát hiện phiên hết hạn — auto-sync và nút đồng bộ tay đều hiện `response.message` — đổi nút chính thành **Đăng nhập UTH** và **tạm dừng tự đồng bộ** (không lặp auto-login sai mỗi 10 phút) cho tới khi đăng nhập/đồng bộ thành công. Nếu tự đăng nhập bằng credential cũ thất bại (`autoLoginFailed`), auto-sync cũng dừng thử lại và bật trạng thái **Đăng nhập UTH** — kể cả khi đang ở dữ liệu demo chưa “ghim”. Sau **Khôi phục dữ liệu mẫu**, tự đồng bộ tạm dừng cho tới khi bạn chủ động **Đồng bộ UTH** (cờ `dudu.demoPinned.v1`). Lỗi mạng khi tự đồng bộ được giữ im lặng; bấm tay sẽ báo rõ. |
| **Nhắc deadline** | Khi app đang chạy **và** dữ liệu là thật (`source === 'uth'`), mỗi 60 giây kiểm tra việc gấp (quá hạn hoặc ≤ 24 giờ), gửi thông báo desktop; lọc việc đã nhắc trong 12 giờ **trước khi** lấy 3 việc đầu, nên 3 việc cũ không chặn bài còn 2 giờ. Bấm thông báo mở lịch. Bật/tắt trong Cài đặt. Dữ liệu minh hoạ không bắn thông báo. |
| **Tài khoản UTH tuỳ chọn** | Trong **Cài đặt → Kết nối UTH**: nhập tài khoản + mật khẩu, tick **Ghi nhớ đăng nhập** (mặc định bật) để lưu mã hoá cục bộ bằng Windows DPAPI (`userData/uth-account.bin`), hoặc bỏ tick để không lưu. Cũng có **Mở cửa sổ UTH** để đăng nhập trực tiếp. **Đăng xuất UTH** xoá cả tài khoản đã lưu lẫn phiên/cookie. |

### Dashboard đầy đủ

| Màn hình | Bạn làm được gì |
| --- | --- |
| **Tổng quan** | Hero xanh rừng với avatar Tú, lời chào **“Tối rồi, Tú ơi!”** (sau 0h: “Khuya rồi”), banner việc gấp + CTA **Xem bài tập** / **Tối nay học gì?**; **Sức khoẻ học kỳ (tham khảo; sub kèm `x/y môn có điểm`)**, **Điểm TB tạm tính**, **Tín chỉ tích luỹ** (nút **Sửa** → Cài đặt), **Cần chú ý**; **Việc ưu tiên** (tối đa 3; mỗi môn 1 điểm yếu); **Điểm cần theo dõi** (tối đa 3; mỗi môn lấy điểm yếu nhất); lưới 6 môn; **Nhịp học tuần này** + **+ Ghi 25 phút**; CTA **Thử kịch bản điểm**. Khi đồng bộ một phần: banner vàng + link chi tiết. Khi có thay đổi: panel **“Có gì mới trên UTH?”** (tối đa 4 thay đổi + link). |
| **Tối nay học gì** (`#/tonight`) | Chọn **30 / 60 / 90 / 120 phút** (mặc định 90). Kế hoạch gồm các block có giờ bắt đầu (tính từ bây giờ), thời lượng, lý do và nút **Xem chi tiết / Mở bài**; có block **Dự phòng & nghỉ**; cột **Việc nên dời** kèm lý do (gồm cả mục **“… — phần còn lại”** khi một block bị cắt vì không đủ giờ, rồi mới tới các việc sau); thanh tiến độ mục tiêu tuần; câu giải thích cách xếp (ưu tiên việc còn hạn trong 24 giờ, rồi điểm yếu, rồi việc xa hơn). |
| **Môn học** | Tìm theo tên môn / mã lớp / giảng viên; lọc trạng thái **Ổn · Theo dõi · Nguy cơ · Chưa có điểm**; xem điểm hiện tại, tiến độ trọng số và đầu điểm sắp tới. |
| **Chi tiết môn** | Bảng đầu điểm (loại, trọng số, điểm /10, trạng thái, ghi chú); tóm tắt trọng số đã có / còn lại; **Kế hoạch kéo điểm** (mốc B+ 7.5 / A− 8.0 / A 8.5, slider, giả định các đầu điểm còn lại 8.25); nhãn “Quá hạn chưa có điểm”; lịch sắp tới của môn. |
| **Điểm số** | KPI **GPA hiện tại**, **Môn có điểm yếu** (số môn; sub ghi tổng số đầu điểm dưới ngưỡng), **Đã chấm**, **Chưa có điểm**; **Cần cải thiện** (mỗi môn chỉ hiện đầu điểm yếu nhất); bảng tất cả đầu điểm có lọc **Tất cả · Dưới ngưỡng · Đã chấm · Chưa có điểm** — bộ lọc “Dưới ngưỡng” vẫn đếm **đủ mọi đầu điểm** dưới ngưỡng, không gộp theo môn. |
| **Lịch & deadline** | Dải 7 ngày; 4 tab **Sắp tới · Quá hạn · Tất cả · Đã xong**; gom deadline từ đầu điểm, lịch UTH, việc tự thêm; **Thêm deadline**; tick hoàn thành → sang **Đã xong** (toast “Đã đánh dấu xong việc này.” / “Đã mở lại việc này.”). |
| **Mục tiêu GPA** (GPA Planner) | Kéo thanh trượt 0–10 cho từng môn (bước 0.1), mốc kịch bản 8.0 / 8.5 / 8.9; xem Điểm TB dự kiến, khoảng cách mục tiêu; **Lưu kịch bản** trên thiết bị và **Đặt làm mục tiêu**; gợi ý môn nhiều tín chỉ nhất. |
| **Cài đặt** | Mục tiêu học kỳ + nhắc deadline; **Tín chỉ môn học** (sửa từng môn 0–20, mục tiêu tín chỉ 1–200) + nhãn đã xác nhận/ước tính; **Kết nối UTH** (Mở cửa sổ UTH, Đồng bộ, Đăng xuất, form tài khoản + Ghi nhớ, trạng thái từng nguồn, cảnh báo); **Xuất / Nhập JSON**; khôi phục dữ liệu mẫu. |
| **Tìm nhanh** | `Ctrl K` / `⌘ K`: tìm môn, đầu điểm, deadline (khớp không dấu); `Enter` mở kết quả đầu tiên. |
| **Responsive** | Dashboard có sidebar; màn nhỏ dùng bottom nav (5 mục chính + “Tôi”). |

> **Mẹo:** đầu điểm chưa chấm hiện `—`, không bị coi là 0 điểm. Trạng thái môn: có đầu điểm `missing` → **Nguy cơ**; dưới `ngưỡng − 0.2` → **Nguy cơ**; dưới `ngưỡng + 0.5` → **Theo dõi**; còn lại → **Ổn**. **Quá hạn chỉ suy từ thời gian không bị coi là “Chưa nộp”** — vẫn là việc gấp với nhãn “Quá hạn chưa có điểm”. Radar/“Điểm cần theo dõi”, “Cần cải thiện” và widget chỉ xét đầu điểm **có trọng số > 0** và **mỗi môn lấy đúng đầu điểm yếu nhất** (`getWeakestLowAssessments`); riêng danh sách đầy đủ ở Điểm số vẫn giữ mọi đầu điểm dưới ngưỡng. Khi chưa có GPA, Sức khoẻ hiện `—` / “Chưa có điểm”.

## Ảnh chụp màn hình

Ảnh tạo bằng `npm run screenshots` từ bản build giao diện (cùng bundle React chạy trong app; ảnh widget chụp ở chế độ preview nền trong suốt; script cố định thời điểm **21:44, 22/12/2026** để ảnh và block “Tối nay” ổn định). **Lần chụp cuối: 01:21:35–46 ngày 23/12/2026** (sau bản build 0.2.0). Ảnh concept v2 nằm trong [docs/design/figma/v2](docs/design/figma/v2); bộ frame **Figma v2.1** khớp bản triển khai nằm trong [docs/design/figma/v2-impl](docs/design/figma/v2-impl).

![Tổng quan DuDu × UTH](docs/screenshots/01-dashboard.png)

| Môn học | Chi tiết môn & kế hoạch kéo điểm |
| --- | --- |
| ![Môn học](docs/screenshots/02-courses.png) | ![Chi tiết môn](docs/screenshots/03-course-detail.png) |
| **Điểm số** | **Lịch & deadline** |
| ![Điểm số](docs/screenshots/04-grades.png) | ![Lịch & deadline](docs/screenshots/05-calendar.png) |
| **Mục tiêu GPA** | **Cài đặt — tín chỉ & tài khoản UTH** |
| ![Mục tiêu GPA](docs/screenshots/06-gpa-planner.png) | ![Cài đặt](docs/screenshots/07-settings.png) |

### Tối nay học gì?

![Tối nay học gì — 90 phút: 50 phút deadline, 25 phút ôn điểm yếu, 15 phút dự phòng](docs/screenshots/11-tonight.png)

<p align="center">
  <img src="docs/screenshots/08-mobile-dashboard.png" width="300" alt="Tổng quan trên màn hình nhỏ" />
  <br />
  <sub>Tổng quan trên màn hình nhỏ (390 × 844)</sub>
</p>

## Thiết kế & cảm hứng

V2 chuyển sang **nhận diện xanh rừng trên nền giấy ấm**: nền `#F6F4ED`, chữ `#172C25`, hero/hành động chính xanh rừng `#123D32` / `#07594B`, CTA lime `#DDF0AF`, nền xanh nhạt `#E4F3E8`, avatar Tú đeo kính như sticker và logo UTH. Sidebar đổi phụ đề thành **“Góc học tập”**; lời chào **“Tối rồi, Tú ơi!”** (sau 0h: “Khuya rồi”). Hướng đi lấy cảm hứng từ widget nổi desktop và [ảnh tham khảo người dùng gửi](docs/design/reference-pinterest.webp); thiết kế v2 được vẽ cùng **Codex** trong Figma.

| Hạng mục | Giá trị |
| --- | --- |
| Figma v2 | [DuDu × UTH · Nhận diện mới](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-105) |
| Ảnh concept v2 | [Tổng quan desktop](docs/design/figma/v2/01-tong-quan-desktop.png) · [Widget hai trạng thái](docs/design/figma/v2/02-widget-hai-trang-thai.png) ([gọn](docs/design/figma/v2/02a-widget-gon.png) / [chi tiết](docs/design/figma/v2/02b-widget-chi-tiet.png)) · [Chi tiết môn](docs/design/figma/v2/03-chi-tiet-mon.png) · [Mục tiêu GPA](docs/design/figma/v2/04-muc-tieu-gpa.png) · [Mobile](docs/design/figma/v2/05-tong-quan-mobile.png) · [Thành phần](docs/design/figma/v2/06-thanh-phan.png) · [Nguồn ảnh thương hiệu](docs/design/figma/v2/07-nguon-anh-thuong-hieu.png) |
| Figma v2.1 (khớp triển khai) | [DuDu × UTH · v2.1 Triển khai](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-105) · Ảnh: [Widget gọn](docs/design/figma/v2-impl/01-widget-gon-v21.png) · [Widget chi tiết](docs/design/figma/v2-impl/02-widget-chi-tiet-v21.png) · [Tối nay học gì?](docs/design/figma/v2-impl/03-tonight-v21.png) · [Tổng quan](docs/design/figma/v2-impl/04-tong-quan-v21.png) · [node & README](docs/design/figma/v2-impl/README.md). Codex đã kiểm tra 4 ảnh không cắt chữ. |
| Tài liệu thiết kế | [DESIGN_NOTES_V2.md](docs/design/DESIGN_NOTES_V2.md) — concept + mục **“Triển khai thực tế so với concept”** (widget bỏ ring sức khoẻ, thêm quick actions, Tonight, Có gì mới, Settings tín chỉ/tài khoản…) |
| Asset | [dudu-avatar.png](public/brand/dudu-avatar.png) (sticker Tú), [uth-logo.png](public/brand/uth-logo.png), [dudu-wordmark.svg](public/brand/dudu-wordmark.svg) |
| Bản v1 (lưu trữ) | [DESIGN_NOTES.md](docs/design/DESIGN_NOTES.md) + `docs/design/figma/01…08` — pill Dynamic Island v1 và nhận diện cũ, không còn dùng trong app |

> **Concept ≠ bản triển khai.** Ảnh concept v2 (02A/02B) có vòng sức khoẻ; bản chạy thực tế **bỏ health ring khỏi widget** để ưu tiên việc tiếp theo + quick actions; widget gọn chỉ có 1 thẻ việc, không phải 3. Màn **Tối nay học gì?**, panel **Có gì mới trên UTH?**, form tín chỉ/tài khoản và trạng thái đồng bộ một phần chưa có trong concept v2. Sau review, **Figma v2.1** (`docs/design/figma/v2-impl`) đã bổ sung 4 frame khớp bản triển khai: widget gọn, widget chi tiết (không ring, có việc tiếp theo + quick actions), Tối nay học gì? và Tổng quan (có “Có gì mới trên UTH?”). Danh sách đầy đủ ở [DESIGN_NOTES_V2.md](docs/design/DESIGN_NOTES_V2.md).

## Kiến trúc nhanh

```text
Electron main (Node)                              Electron renderer (Chromium, sandbox)
┌──────────────────────────────┐   IPC + preload  ┌────────────────────────────────────┐
│ dudu://app protocol · tray   │◀────────────────▶│ Widget (island.html, React 19)      │
│ widget 360×360 ↔ 480×480     │                  │  việc tiếp theo · Hoãn/Xong · auto  │
│ uth.ts · credentials.ts      │                  │ Dashboard (index.html, 8 màn hình)  │
│ syncInFlight · auto-login    │                  │ Tonight · Có gì mới · Settings      │
│ island-window.json (vị trí)  │                  │ window.dudu → contextBridge         │
│ uth-account.bin (DPAPI)      │                  │ localStorage dùng chung origin      │
└──────────────┬───────────────┘                  └────────────────────────────────────┘
               │ fetch (phiên UTH) + form login
               ▼
   courses.ut.edu.vn (Moodle)  ·  linkedom parse HTML
```

- **Electron 45 + React 19 + Vite + TypeScript strict**; không backend, không tài khoản riêng, không state manager.
- **Main process** lo cửa sổ/widget, tray, phím tắt, protocol `dudu://app`, IPC, đăng nhập UTH (cửa sổ hoặc tài khoản), lưu tài khoản DPAPI, đồng bộ + gộp `syncInFlight`, tự đăng nhập lại.
- **Renderer** lo giao diện + gộp snapshot: widget (`src/island/`) và dashboard (`src/App.tsx`, 8 màn hình gồm `Tonight`); tự đồng bộ nền 10 phút chạy trong widget (luôn sống khi app mở).
- **Widget & dashboard dùng chung origin `dudu://app`** → chung `localStorage`; snapshot JSON gồm `courses`, `tasks`, `studyLog`, `settings`, `profile`, `warnings`, `sync?`, `attention?`.
- **Widget không tự quyết định “việc gì tiếp theo”** — `src/lib/analytics.ts` xếp hạng, `src/lib/studyPlan.ts` lập kế hoạch tối, `src/lib/syncDiff.ts` so sánh thay đổi UTH, `src/lib/storage.ts` gộp đồng bộ tin cậy.

Chi tiết luồng dữ liệu, DPAPI, merge từng phần, quick actions, Tonight planner, công thức và quyết định thiết kế: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Cấu trúc thư mục

```text
.
├── electron/                 # Tiến trình Electron (TypeScript → dist-electron/*.cjs)
│   ├── main.ts               # Widget/dashboard/login, tray, phím tắt, IPC, vị trí widget, sync
│   ├── preload.ts            # contextBridge → window.dudu (island, uth, account, openExternal…)
│   ├── uth.ts                # Phiên persist:uth, login form/cửa sổ, sync + report, profile, logout
│   └── credentials.ts        # Lưu tài khoản UTH mã hoá safeStorage/DPAPI → userData/uth-account.bin
├── src/
│   ├── island/               # Widget vuông: IslandApp.tsx, island.css (tên thư mục lịch sử)
│   ├── screens/              # Dashboard, Tonight, Courses, CourseDetail, Grades, CalendarPage, Planner, Settings
│   ├── components/           # Navigation, CommandPalette, ErrorBoundary, ui
│   ├── lib/                  # analytics, studyPlan, syncDiff, storage, uthParser, date, routes, desktop
│   ├── data/demo.ts          # Dữ liệu minh hoạ (6 môn, 18 tín chỉ)
│   ├── App.tsx / main.tsx    # Dashboard + entry (styles.css + v2.css)
│   ├── types.ts / styles.css # Kiểu dữ liệu; CSS nền tảng v1
│   └── v2.css                # Nhận diện v2: nền giấy, xanh rừng, CTA lime, hero, Tonight, Settings…
├── index.html / island.html  # Hai input của Vite (dashboard / widget)
├── public/brand/             # dudu-avatar.png, uth-logo.png, dudu-wordmark.svg
├── scripts/                  # build-electron, e2e-smoke, package-app, screenshot, make-icons
├── tests/                    # analytics, storage, uthParser, v2 (Vitest + jsdom) + fixtures
├── docs/
│   ├── ARCHITECTURE.md · PRIVACY.md · QA_REPORT.md
│   ├── design/               # DESIGN_NOTES_V2.md (concept + thực tế), figma/v2/ (concept), figma/v2-impl/ (v2.1), ảnh v1 lưu trữ
│   └── screenshots/          # 01…11 ảnh thực tế v2
├── .github/workflows/ci.yml
├── package.json · vite.config.ts · tsconfig.json · LICENSE
```

## Bắt đầu nhanh

**Yêu cầu:** Windows 10/11 x64 (trọng tâm và là nền tảng đóng gói), **Node.js ≥ 20** + npm, một phiên desktop có màn hình. Lần đầu `npm install` sẽ tải Electron (khá nặng); cần mạng.

```bash
npm install
npm start
```

`npm start` tự chạy `prestart` = `npm run build` (typecheck → Vite build dashboard + widget → esbuild main/preload) rồi mở Electron. Bạn **không cần** mở trình duyệt. **Widget vuông DuDu × UTH** xuất hiện sát mép trái, giữa theo chiều dọc màn hình chính — kéo bằng header để đặt chỗ khác, vị trí được nhớ cho lần sau.

**Kết nối UTH lần đầu (chọn 1 trong 2 cách):**

1. **Nhập tài khoản trong app (khuyến nghị):** mở **Bảng điều khiển → Cài đặt → Kết nối UTH → Nhập tài khoản**. Nhập tài khoản/mật khẩu UTH, giữ tick **Ghi nhớ đăng nhập** (mặc định bật), bấm **Đăng nhập & đồng bộ**. App đăng nhập, lưu tài khoản mã hoá DPAPI (nếu chọn Ghi nhớ) và tự đồng bộ. Không tick Ghi nhớ → mật khẩu không được lưu.
2. **Mở cửa sổ UTH:** bấm **Mở cửa sổ UTH** (trong Cài đặt hoặc trên widget khi còn dữ liệu minh hoạ); đăng nhập như trên web trong cửa sổ UTH — xong cửa sổ tự đóng và app tự đồng bộ. Cách này không lưu tài khoản.

Sau đó app **tự đồng bộ nền mỗi 10 phút** và tự đăng nhập lại khi phiên hết hạn (nếu đã lưu tài khoản). Muốn đồng bộ ngay: bấm **Đồng bộ UTH** trên widget/topbar/Cài đặt hoặc menu khay.

**Điều khiển nhanh:**

| Thao tác | Cách làm |
| --- | --- |
| Mở rộng / thu gọn widget | Nút mở rộng/thu gọn trên widget, `Alt+Shift+D`, hoặc menu khay → **Mở / thu gọn widget DuDu × UTH**; `Esc` để thu gọn |
| Di chuyển / đặt lại widget | Kéo bằng vùng header (cạnh icon grip); tray → **Đưa widget về bên trái màn hình** để về mặc định |
| Mở dashboard | Nút **Bảng điều khiển** trên widget, menu khay, hoặc nháy đúp icon khay — widget tạm ẩn; đóng dashboard → widget hiện lại |
| Tối nay học gì? | Link trên widget gọn, card trên widget chi tiết, hero dashboard, hoặc sidebar → **Tối nay học gì** (`#/tonight`) |
| Hoãn / Xong một việc | Ngay trên thẻ việc tiếp theo của widget: **Hoãn 1h** hoặc **Xong**; bấm **Hoàn tác** trên toast để trả lại |
| Đổi tín chỉ | **Cài đặt → Tín chỉ môn học** (từng môn 0–20 · mục tiêu tín chỉ 1–200) |
| Đăng xuất UTH | **Cài đặt → Kết nối UTH → Đăng xuất UTH** — xoá tài khoản đã lưu + phiên UTH, **không** xoá snapshot |
| Thoát app | Menu khay → **Thoát DuDu × UTH** (đóng dashboard không thoát app) |

> **App phải đang chạy** thì mới đồng bộ, tự đồng bộ nền và nhắc deadline được. Không có tiến trình nền nào sau khi thoát. Widget mặc định ở màn hình chính; vị trí đã lưu không hợp lệ (rút màn hình, đổi độ phân giải…) → về mặc định.

**Chạy và kiểm thử:**

```bash
npm run dev            # Chỉ xem giao diện web: http://127.0.0.1:5174 (+ /island.html) — không có UTH
npm run build          # typecheck + Vite build (dashboard + widget) + build:electron → dist/ & dist-electron/
npm run preview        # Xem thử bundle web (không phải app Electron)
npm test               # Vitest (jsdom) — 89 test / 4 file
npm run test:e2e       # Playwright + Chrome headless — 49 assertion trên bundle dist/
npm run typecheck      # tsc --noEmit
npm run screenshots    # Chụp lại ảnh docs/screenshots/01…11
```

`npm run dev`/`npm run preview` chỉ là bản **xem thử giao diện** (dữ liệu minh hoạ, form tài khoản ẩn); mọi tính năng UTH/DPAPI chỉ có trong app Electron.

### Đóng gói bản Windows

```bash
npm run build
npm run package:win
# → release/DuDu × UTH-win32-x64/  (bản portable, chạy "DuDu × UTH.exe")
```

`@electron/packager` đóng gói `win32-x64`, `asar: true`, kèm `dist/` + `dist-electron/`; `appVersion` lấy động từ `package.json`; chạy script khi chưa build sẽ báo lỗi. **Bản 0.2.0 đã đóng gói portable lúc 01:28 ngày 23/12/2026** tại `release/DuDu × UTH-win32-x64/` (`release/` nằm trong gitignore). Bản portable **chưa ký số** — Windows SmartScreen có thể cảnh báo lần đầu. macOS/Linux chưa được kiểm thử.

## Đăng nhập & đồng bộ UTH

Toàn bộ việc gọi UTH nằm ở **main process** (`electron/uth.ts`, `electron/credentials.ts`) với phiên riêng `session.fromPartition('persist:uth')`.

| Bước | Cách làm | Ghi chú |
| --- | --- | --- |
| 1. Đăng nhập | (a) Form **Tài khoản UTH** trong Cài đặt → `loginWithCredentials` (Moodle form login + `logintoken`); hoặc (b) **Mở cửa sổ UTH** (`BrowserWindow` tại `/login/index.php`). | Form nhập có thể chọn **Ghi nhớ** → lưu mã hoá DPAPI; không chọn → không lưu. Cửa sổ UTH không lưu tài khoản. Mật khẩu không ghi log, không vào snapshot. |
| 2. Danh sách môn | `GET /my/courses.php` lấy `sesskey`; Moodle AJAX `core_course_get_enrolled_courses_by_timeline_classification` (`inprogress` rồi `all`); fallback đọc link `/course/view.php?id=…` trong HTML. | Ưu tiên `inprogress`; nếu phải dùng `all` → cảnh báo. |
| 3. Bảng điểm từng môn | `GET /grade/report/user/index.php?id=<courseId>` → `parseGradeReport` (bảng “Mục điểm”) → `courseFromGradeReport`; tạm 1 tín chỉ/môn. | Môn lỗi → ghi vào `coursesFailed`, cảnh báo, **giữ dữ liệu cũ**; báo cáo rỗng bất thường → giữ môn cũ, tính là partial, **không tính vào `coursesUpdated`**; môn thiếu dòng điểm → cảnh báo. |
| 4. Lịch / deadline | `core_calendar_get_action_events_by_timesort` với `timesortfrom = now − 120 ngày`, `timesortto = now + 180 ngày`; phân trang `aftereventid` tối đa **12 trang × 50 event** (dừng khi trang < 50 / hết id / lặp id); fallback `core_calendar_get_calendar_upcoming_view`. | Chỉ nhận sự kiện deadline (bỏ `open`, course/category/user, `isactionevent=false`); gắn `dueAt`/`url` cho đầu điểm trùng tên (kể cả đầu điểm **đã chấm** — giữ status `graded` nên không thành deadline ảo) nhưng **không** tự đánh dấu “Chưa nộp”. Task trùng môn + tên với một đầu điểm (kể cả đã chấm) bị loại khỏi `tasks` (không tạo task “quá hạn” riêng). Lịch lỗi → `calendarOk=false`; task UTH cũ (`uth-event-*`) được giữ **last-known-good** nếu không còn trong lần đọc mới (lịch lỗi / ra khỏi cửa sổ) và **chưa được đầu điểm cùng tên đại diện**. Đầu điểm mới thiếu `dueAt` (kể cả `calendarOk=true`) được mượn `dueAt`/`url` cũ (và `not-graded` → `upcoming`). |
| 5. Hồ sơ | Cố gắng đọc tên/chữ viết tắt từ `/user/profile.php` (best-effort); học kỳ từ tên môn. | Không đọc được → giữ tên cũ; không có UI đổi tên. |
| 6. Gộp & lưu | Main trả `payload` + `report`; renderer gọi `mergeUthPayload` rồi lưu `localStorage['dudu.snapshot.v1']`. | Ghi `snapshot.sync` = `{ at, partial, gradesAt, calendarAt, calendarOk, coursesTotal, coursesUpdated, coursesFailed, changes? }`; `coursesUpdated` = số môn thực sự đọc được (không tính môn báo cáo rỗng). UI chỉ báo “Đã đồng bộ” khi **không** partial; partial → **“Đồng bộ một phần”** + banner/chi tiết từng nguồn. |
| 7. Tự đăng nhập & tự đồng bộ | `syncWithAutoLogin`: nếu `syncUth()` trả `need-login` và có tài khoản đã lưu → `loginWithCredentials` → thử sync lại; nếu tự đăng nhập thất bại → trả `need-login` kèm `autoLoginFailed: true` (message nêu lý do). Widget tự gọi sync sau ~1,2 giây và mỗi **10 phút**; chung `busyRef`/`busy` với nút tay trong widget, bỏ qua khi đang chờ đăng nhập hoặc demo đã “ghim”; merge lần hai cùng payload (`sync.at`) giữ `sync.changes`. | Lỗi tự đồng bộ nền được giữ im lặng; bấm tay mới báo rõ. Không lưu tài khoản (khi `source==='uth'`) → báo **một lần** khi phiên hết hạn (dùng `response.message`), bật trạng thái **Đăng nhập UTH**, dừng auto-sync; tự tắt trạng thái đó khi có snapshot UTH mới hơn (đăng nhập/đồng bộ từ dashboard). `autoLoginFailed` (credential cũ sai) cũng bật **Đăng nhập UTH** & dừng auto-sync, kể cả khi đang demo không pin. |
| 8. Đăng xuất | `logoutUth()` xoá storage + cache partition `persist:uth`; `clearUthAccount()` xoá `uth-account.bin`. | Không xoá snapshot. Lần sync sau cần đăng nhập lại. |

**Đồng bộ một phần — giữ dữ liệu tốt gần nhất**

- Môn `coursesFailed` → giữ nguyên course cũ; môn có báo cáo rỗng bất thường (cũ có đầu điểm, mới rỗng) → giữ course cũ và tính partial (không tính vào `coursesUpdated`).
- **Task UTH last-known-good:** khi đã có dữ liệu UTH, task `uth-event-*` cũ không còn trong lần đọc mới (kể cả `calendarOk=true`: ra khỏi cửa sổ 180 ngày, bị bỏ khỏi lịch) được giữ lại, **trừ khi** đã có đầu điểm cùng tên (cùng môn) đại diện — có `dueAt`, có điểm hoặc `graded`; nhờ vậy không sinh “quá hạn ảo” khi quiz đã được chấm. Task tự thêm (`manual-*`) luôn được giữ; dấu `completed` của task UTH trùng id được giữ.
- **Đầu điểm thiếu `dueAt`:** kể cả khi `calendarOk=true` (sự kiện ra khỏi cửa sổ / lịch không trả), đầu điểm mới được mượn `dueAt`/`url` của đầu điểm cũ cùng `id`/tên; nếu `status = not-graded` → `upcoming`. Không làm mất hạn cũ và không báo “mất hạn” ảo.
- Tín chỉ người dùng đã sửa (`creditsEstimated=false`) được giữ khi đồng bộ lại (với snapshot đã là UTH).
- `partial = coursesFailed > 0 || !calendarOk || giữ môn rỗng`. `gradesAt`/`calendarAt` chỉ cập nhật cho nguồn thành công (grades cần ≥ 1 môn cập nhật thật); nguồn lỗi giữ mốc cũ; `coursesUpdated` = số môn đọc được thật (trừ `coursesEmpty`).
- Trạng thái `partial`: widget ghi **“Đồng bộ một phần”** + “Giữ dữ liệu cũ cho phần lỗi”; Dashboard có banner; Cài đặt có khối **Trạng thái từng nguồn** (“Điểm: cập nhật HH:mm · x/y môn **có dữ liệu điểm** · z môn **chưa có bảng điểm** · n môn lỗi”; “Lịch: cập nhật / chưa cập nhật — giữ deadline UTH cũ”).
- **“Có gì mới trên UTH?”** (`buildSyncChanges`): so snapshot UTH trước/sau → điểm mới, điểm đổi (ghi rõ lên/xuống), hạn dời, hạn mới, hạn mất, môn mới, môn ẩn; lưu tối đa 12 thay đổi trong `sync.changes`; Dashboard hiện 4 + link, widget hiện “N thay đổi mới”. Không báo thêm/hết hạn cho đầu điểm **đã có điểm** (cũ hoặc mới) và bỏ qua task đã được đầu điểm đại diện — tránh báo ngược khi quiz vừa được chấm. **Không báo khi lần đầu chuyển demo → UTH** (`previous.source !== 'uth'`).

**Lưu tài khoản UTH (tuỳ chọn)**

- Chỉ lưu khi bạn tick **Ghi nhớ đăng nhập** trong form tài khoản (mặc định bật) và đăng nhập thành công. Bỏ tick → `clearUthAccount()` xoá bản đã lưu.
- Mỗi lần đăng nhập bằng form (kể cả **Đổi tài khoản** khi phiên cũ còn hạn), app **luôn xoá phiên UTH cũ trước** (`logoutUth()`) rồi mới POST để xác minh đúng cặp tài khoản/mật khẩu mới; chỉ lưu khi xác minh thành công. Nếu sai mật khẩu, phiên cũ cũng đã bị xoá — bạn cần đăng nhập lại.
- Kết quả trả về có `saved` (boolean); Cài đặt chỉ báo “Tài khoản đã được lưu mã hoá…” khi `saved && info.hasSaved` — nếu OS không hỗ trợ mã hoá hoặc ghi file lỗi thì báo “Chưa lưu được mật khẩu…” thay vì báo nhầm.
- File `userData/uth-account.bin` chứa JSON `{ version, username, password, savedAt }` **đã mã hoá** bằng `safeStorage.encryptStringAsync` (Windows DPAPI; Keychain trên macOS; libsecret trên Linux). Khoá gắn với tài khoản Windows của bạn. File quyền `0600`; không nằm trong snapshot, không xuất JSON, không gửi đi đâu khác ngoài form đăng nhập `courses.ut.edu.vn`.
- Nếu hệ điều hành không hỗ trợ mã hoá an toàn, app **không lưu** mật khẩu và báo rõ; vẫn đăng nhập được bằng cửa sổ UTH. Đăng xuất xoá bản lưu + phiên.

> **Không còn đúng câu “không bao giờ lưu mật khẩu”.** Nếu bạn chọn Ghi nhớ, mật khẩu **được lưu cục bộ, mã hoá DPAPI** để tự đăng nhập lại. Nếu không chọn, không lưu. Chi tiết và cách xoá: [docs/PRIVACY.md](docs/PRIVACY.md).

## Giới hạn & điều cần biết

- **Chưa có xác nhận “live” với tài khoản UTH thật.** Parser bảng điểm/tên môn/lịch, form login và luồng đồng bộ được kiểm thử bằng fixture + unit test (89 test) và rà soát; repo **chưa ghi nhận một lần chạy live với tài khoản UTH thật**. Hãy đối chiếu vài đầu điểm với bảng điểm gốc sau lần đồng bộ đầu; UTH đổi giao diện Moodle → app cảnh báo/giữ dữ liệu cũ thay vì ghi đè bừa.
- **Không xem lại được đáp án/bài review.** UTH khoá phần review; app chỉ đọc bảng điểm tổng hợp.
- **Tín chỉ vẫn là ước tính cho tới khi bạn sửa.** Moodle không trả tín chỉ thật → app tạm 1 TC/môn, đánh dấu `creditsEstimated=true` (“ước tính”/`*`). Sửa trong **Cài đặt → Tín chỉ môn học** (0–20 TC/môn, mục tiêu 1–200) sẽ đặt `creditsEstimated=false`; các lần đồng bộ sau giữ giá trị đã sửa. Lưu ý: lần đồng bộ thật **đầu tiên** từ snapshot minh hoạ sẽ lấy 1 TC/môn (tín chỉ sửa trên dữ liệu demo không được mang sang) — sửa lại sau lần đầu. Cảnh báo “tạm tính 1 tín chỉ” vẫn xuất hiện trong `warnings` mỗi lần sync.
- **Hồ sơ tên:** app cố gắng đọc tên/chữ viết tắt thật từ `/user/profile.php` (best-effort); không đọc được thì giữ tên trong snapshot (mặc định minh hoạ “Lê Thanh Tú”). **Không có UI đổi tên** — muốn tên khác hãy sửa `profile.name`/`profile.initials` trong JSON trước khi nhập.
- **Dữ liệu minh hoạ:** tên, điểm, lịch, deadline trong ảnh và demo là **minh hoạ** (học kỳ I 2026–2027, mốc 22/12/2026 21:44), trừ vài chi tiết KTCT ghi trong `src/data/demo.ts`. Không nhắc deadline cho dữ liệu minh hoạ.
- **“Sức khoẻ học kỳ” chỉ là chỉ số tham khảo** (Dashboard có nhãn “tham khảo” + tooltip; sub kèm `x/y môn có điểm`), không phải điểm chính thức; **đã bỏ khỏi widget**. Khi chưa có GPA → `—`/“Chưa có điểm”. Công thức: `gpa10×10 + 2` nếu không có việc trễ, trừ `4` mỗi đầu điểm `missing`/task quá hạn.
- **“Kế hoạch kéo điểm”** giả định các đầu điểm còn lại 8.25/10; GPA Planner chỉ mô phỏng, không phải cam kết. **GPA thang 4** chỉ tham khảo, không phải quy chế UTH.
- **“Tối nay học gì?” là gợi ý.** Ước lượng thời lượng thô (điểm yếu 25′, bài nhóm/báo cáo 50′, thi/kiểm tra 40′, mặc định 30′); mặc định 90 phút → demo 50′ deadline + 25′ ôn điểm yếu + 15′ dự phòng; chọn 30 phút → chỉ nhận 25′ và ghi rõ **“làm trước một phần”**, phần còn lại (25′) thành mục **“… — phần còn lại”** trong **Việc nên dời** cùng mọi việc sau (không còn “vừa đủ” ảo). Kế hoạch tính lại theo thời điểm mở trang; không lưu vào snapshot; việc đã **Hoãn/Xong** không được đưa vào.
- **Quick actions chỉ ảnh hưởng việc ưu tiên, không sửa điểm UTH.** “Xong” với đầu điểm chỉ ẩn khỏi nhắc (không đánh dấu đã chấm/đã nộp); với task (tự thêm hoặc UTH trùng `taskId`) thì đặt `completed=true` — việc đó cũng chuyển sang tab **Đã xong**. “Hoãn 1h” ẩn việc 1 giờ (vẫn hiện trong Lịch). Cả hai bị lọc bỏ khi lần đồng bộ sau không còn việc tương ứng; **Hoàn tác** chỉ trả lại đúng `handled`/`snoozed`/`task.completed` của việc vừa thao tác (không ghi đè thay đổi khác trong lúc toast mở).
- **GPA Planner lưu riêng:** `localStorage['dudu.planner.v1']`, không nằm trong JSON xuất; “Khôi phục dữ liệu mẫu” xoá kịch bản GPA + mốc nhắc rồi thay snapshot bằng demo, **đặt `dudu.demoPinned.v1=1` để tạm dừng tự đồng bộ nền** cho tới khi bạn chủ động **Đồng bộ UTH** (giữ phiên/tài khoản UTH, vị trí widget). Nút “Khôi phục dữ liệu mẫu” ở màn lỗi (ErrorBoundary) **cũng đặt cờ này** (xoá snapshot/planner/notified + pin rồi tải lại).
- **Lần đồng bộ thật đầu tiên xoá `studyLog` demo** (kể cả phút tự ghi khi còn demo); các lần sau giữ nhật ký. Deadline tự thêm và dấu `completed` của việc UTH trùng id được giữ.
- **Nhắc deadline cần app đang chạy + dữ liệu thật (`source === 'uth'`) + bật Nhắc deadline.** Kiểm tra 60 giây/lần; chỉ `urgent` có `dueAt`, không phải điểm yếu; lọc 12 giờ trước rồi mới lấy tối đa 3 việc; bấm thông báo mở Lịch. Sau **Đăng xuất UTH** snapshot vẫn mang cờ `uth` tới lần sync sau nên có thể còn nhắc dữ liệu cũ.
- **Tự đồng bộ nền chỉ chạy khi app mở** (widget còn sống) và trong Electron; lần đầu sau ~1,2 giây, sau đó 10 phút/lần. Tự đồng bộ **tạm dừng** khi đã báo cần đăng nhập (chờ bạn bấm Đăng nhập UTH), khi tự đăng nhập bằng credential cũ thất bại (`autoLoginFailed`), hoặc khi dữ liệu demo vừa được “ghim” bằng Khôi phục dữ liệu mẫu (chờ bạn bấm Đồng bộ UTH; đồng bộ tay thành công sẽ xoá cờ). Tắt app → không đồng bộ, không nhắc. Đóng dashboard không thoát app.
- **Widget:** mặc định sát trái, giữa dọc màn hình chính; chỉ lưu một anchor (`island-window.json` trong `userData`; đổi theo `--user-data-dir`), không phải mỗi màn hình một vị trí; màn hình đổi → có thể về mặc định. `Alt+Shift+D` có thể bị app khác chiếm (tray ghi “đang bị chiếm”).
- **Lưu mật khẩu bằng DPAPI:** chỉ an toàn trong phạm vi tài khoản Windows của bạn; ai dùng được phiên Windows đó có thể đọc/giải mã. Nếu chọn Ghi nhớ, mật khẩu nằm trên đĩa (đã mã hoá) — máy dùng chung hãy **Đăng xuất UTH** hoặc bỏ Ghi nhớ. Không có UI xem/xoá riêng từng mục ngoài Đăng xuất & Cài đặt.
- **Chưa hỗ trợ nhiều tài khoản/học kỳ:** một tài khoản đã lưu, một partition `persist:uth`, một snapshot.
- **Nền tảng & phân phối:** Windows x64; macOS/Linux chưa kiểm thử; bản portable chưa ký số, chưa có auto-update. `package:win` đọc `version` từ `package.json`, tạo thư mục portable trong `release/` (gitignore), không tạo installer cài đặt; bản **0.2.0** đã đóng gói tại `release/DuDu × UTH-win32-x64/` (01:28 23/12/2026).
- **Chưa có E2E cho vỏ Electron/DPAPI/UTH live.** `npm run test:e2e` kiểm thử bundle web dashboard + preview widget (49 assertion, bền theo ngày: đọc tổng tuần từ UI thay vì hardcode “6h40”); không tự động hoá Electron, tray, vị trí kéo, DPAPI, đăng nhập UTH thật. Các phần đó cần kiểm thử thủ công.
- **Bản web chỉ để xem thử:** không đăng nhập/đồng bộ được; form tài khoản ẩn; bấm Đồng bộ mở hướng dẫn dùng app.
- **`docs/QA_REPORT.md` là báo cáo QA v2** (23/12/2026; **0 P0, 0 P1, 0 P2 còn lại** sau re-check 01:26–01:27). 3 P2 nhỏ phát hiện ở mốc 01:23 đã được root sửa: (1) merge cùng payload lần hai giữ `sync.changes` + auto-sync đặt `setBusy(true)`; (2) `syncNow` khi cần đăng nhập dùng `response.message`; (3) `autoLoginFailed` dừng thử lại credential cũ kể cả khi demo. Xem `docs/QA_REPORT.md` §4 (báo cáo v1 cũ 69 test/37 assertion đã được thay thế).

## Bảo mật & quyền riêng tư

- **Local-first:** snapshot, kịch bản GPA, mốc nhắc, vị trí widget, tài khoản đã lưu (mã hoá) và phiên UTH nằm trong thư mục dữ liệu Electron trên máy bạn. Không server dự án, không analytics/telemetry/quảng cáo.
- **Tài khoản UTH tuỳ chọn, mã hoá DPAPI:** chỉ lưu khi tick **Ghi nhớ**; file `uth-account.bin` được `safeStorage` mã hoá theo tài khoản Windows, quyền `0600`, **không** nằm trong snapshot/JSON, **không** gửi đi đâu khác ngoài `courses.ut.edu.vn`; xoá khi **Đăng xuất UTH** hoặc khi đăng nhập lại mà bỏ tick Ghi nhớ. Không chọn Ghi nhớ → mật khẩu không được lưu.
- **Phiên UTH** (cookie/cache) do Chromium giữ trong partition `persist:uth` để không phải đăng nhập lại; Đăng xuất UTH xoá partition + tài khoản đã lưu.
- **Mạng chỉ tới UTH:** đăng nhập, `/my/courses.php`, `/lib/ajax/service.php`, `/grade/report/user/index.php`, `/user/profile.php`. Không quét nền ngoài các lần đồng bộ (tự động 10 phút hoặc bấm tay). Không kiểm tra cập nhật. Link môn/bài chỉ mở qua `dudu:open-external` với URL `https://courses.ut.edu.vn/...`.
- **Renderer cô lập:** `contextIsolation`, `sandbox`, không Node; preload whitelist; CSP `script-src 'self'`; chặn điều hướng ngoài `dudu://app`; cửa sổ đăng nhập UTH không preload/Node.
- **Không mã hoá snapshot / JSON xuất:** snapshot là JSON đọc được trong `userData`; JSON xuất chứa dữ liệu học tập + hồ sơ (không chứa mật khẩu, cookie, tài khoản đã lưu) nhưng **không mã hoá** — cẩn thận khi chia sẻ. Tài khoản đã lưu chỉ được mã hoá bởi OS (DPAPI), không nằm trong snapshot.
- **Giới hạn DPAPI:** bảo vệ gắn với tài khoản Windows; ai truy cập được phiên Windows/userData có thể giải mã. Máy dùng chung: đăng xuất UTH trước khi rời đi.

Chi tiết đầy đủ (dữ liệu nào được đọc/lưu ở đâu, DPAPI, cookie, xoá thế nào, rủi ro): **[docs/PRIVACY.md](docs/PRIVACY.md)**.

## Kiểm thử & CI

```bash
npm run typecheck    # tsc --noEmit (src, electron, tests, vite.config.ts)
npm test             # Vitest + jsdom — 89 test / 4 file
npm run build        # typecheck + Vite build dashboard/widget + esbuild main/preload
npm run test:e2e     # Playwright + Chrome headless — 49 assertion trên bundle dist/
npm run screenshots  # Chụp ảnh docs/screenshots/01…11 (cần Chrome/CHROME_PATH)
```

- **Unit test** (`tests/`): `analytics.test.ts` (27 — GPA, sức khoẻ, ưu tiên, nhịp học, streak, kế hoạch điểm, lọc theo môn), `storage.test.ts` (13 — `isSnapshot` gồm ngày, `mergeUthPayload` giữ task/completed/nhật ký), `uthParser.test.ts` (29 — bảng điểm Moodle, tên môn, link, lịch, bỏ `open`, quá hạn không `missing`), `v2.test.ts` (20 — thứ tự ưu tiên 24h vs quá hạn; merge một phần giữ dữ liệu cũ/credits; last-known-good task & `dueAt` kể cả `calendarOk=true`; môn rỗng không tính `coursesUpdated`; đầu điểm vừa chấm bỏ task trùng tên; **merge cùng payload lần hai giữ `sync.changes`**; `buildSyncChanges` không báo hạn khi vừa chấm + điểm giảm dùng “xuống”; `buildTonightPlan` 90′/30′/dismissed + deferred phần còn lại; `isSnapshot` sync/attention; bỏ tín chỉ 0; `getWeakestLowAssessments` gộp nhiều đầu điểm yếu cùng môn; parser gắn `dueAt` cho đầu điểm đã chấm nhưng giữ `graded`).
- **E2E smoke** (`scripts/e2e-smoke.mjs`): Vite preview từ `dist/`, Chrome headless; 49 assertion: KPI, ghi 25 phút (bền theo ngày), lọc môn, kế hoạch kéo điểm, thêm deadline, Planner, tìm nhanh, xuất JSON, khôi phục mẫu, modal bản web, **widget Hoãn 1h / Xong / Hoàn tác** (chặn việc cũ, lưu `attention`, khôi phục), **Tối nay học gì** (50+25+15; 30′ → 25′ “làm trước một phần”). Cần Chrome/`CHROME_PATH`. Không kiểm thử Electron/DPAPI/UTH live.
- **Kiểm chứng hiện tại (v2):** `npx tsc --noEmit` pass; `npm test` **89/89** (4 file: 27 + 13 + 29 + 20); `npm run build` OK; `npm run test:e2e` **49/49**; `npm run screenshots` tạo 01…11; package 0.2.0 lúc 01:28 23/12/2026.
- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): `ubuntu-latest`, Node **22 & 24**; `npm ci` → `npx tsc --noEmit` → `npm test` → `npm run build` → `npm run test:e2e`; upload `dist/` + `dist-electron/` từ Node 24 (14 ngày). CI không chạy `npm start`/`package:win`.

**Kiểm thử thủ công khi có tài khoản UTH:** `npm start` → kéo widget / khởi động lại kiểm tra nhớ vị trí → mở rộng → **Hoãn 1h** → **Hoàn tác** → **Xong** → **Tối nay học gì?** đổi 30/60/90/120 → **Cài đặt** sửa tín chỉ → nhập tài khoản + Ghi nhớ → đối chiếu bảng điểm → kiểm tra “Có gì mới”/“Đồng bộ một phần”/KPI **Môn có điểm yếu** → Đăng xuất → xác nhận không còn `uth-account.bin`/phiên.

## Đóng góp & lời cảm ơn

- **Thiết kế Figma v2 & v2.1:** [Codex](https://openai.com/codex/) cùng vẽ nhận diện **DuDu × UTH** và các frame v2 trong [Figma](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-105); bàn giao tại [docs/design/DESIGN_NOTES_V2.md](docs/design/DESIGN_NOTES_V2.md). Bộ frame **v2.1** khớp bản triển khai (widget gọn/chi tiết, Tối nay, Tổng quan) nằm ở [docs/design/figma/v2-impl](docs/design/figma/v2-impl). Cảm ơn vì những buổi “kéo thước” kiên nhẫn!
- **Tác giả & triển khai:** Lê Thanh Tú (UTH).
- **Cảm hứng:** widget nổi desktop, ảnh tham khảo [Pinterest](docs/design/reference-pinterest.webp) người dùng gửi; sổ học tập giấy ấm.
- **Công nghệ:** Electron, React, Vite, TypeScript, esbuild, Vitest, Playwright, linkedom, Lucide, Fontsource.

Muốn đóng góp? Fork repo, tạo nhánh, giữ dữ liệu minh hoạ (đừng commit ảnh/JSON có dữ liệu cá nhân thật hay `uth-account.bin`/cookie), chạy `npm run typecheck && npm test && npm run build && npm run test:e2e` rồi mở pull request.

> DuDu × UTH là dự án học tập cá nhân, **không liên kết chính thức** với Trường Đại học Giao thông Vận tải TP.HCM (UTH). Hãy dùng tài khoản của chính bạn, tôn trọng quy định của nhà trường và không lạm dụng việc đọc dữ liệu UTH.

**Giấy phép:** MIT © 2026 Lê Thanh Tú — xem [LICENSE](LICENSE).

<p align="center"><sub>Học có kế hoạch, đỡ lo hơn. Chúc bạn một học kỳ nhẹ nhàng 🌿</sub></p>
