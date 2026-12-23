<div align="center">

# 🌿 DuDu × UTH

**Widget học tập nổi + Learning Hub cho sinh viên UTH — biết ngay việc gì cần làm tiếp theo, và có cả kho học liệu để học tiếp.**

Không chỉ xem điểm: mở widget là thấy việc gần nhất, bấm **Hoãn 1h** / **Xong** ngay tại chỗ, có kế hoạch **Tối nay học gì?** vừa sức — và từ bản v3, có thể clone học liệu, bài tập, quiz, thông báo UTH về máy để học, ôn, ghi chú và tập trung ngay trong app.

[![CI](https://github.com/ThanhTu149/UTH_DuDu_XueXi/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ThanhTu149/UTH_DuDu_XueXi/actions/workflows/ci.yml)
[![Electron](https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React 19](https://img.shields.io/badge/React-19-123D32?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933?logo=nodedotjs&logoColor=white)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-DDF0AF.svg)](LICENSE)
[![Phiên bản](https://img.shields.io/badge/phi%C3%AAn%20b%E1%BA%A3n-0.3.1-07594B.svg)](package.json)

[GitHub](https://github.com/ThanhTu149/UTH_DuDu_XueXi) · [Figma v3 · Learning Hub](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=41-105) · [Kiến trúc](docs/ARCHITECTURE.md) · [Quyền riêng tư](docs/PRIVACY.md)

<sub>Phiên bản <strong>0.3.1</strong> · tháng 12/2026 · Windows x64</sub>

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

## v3 Learning Hub — từ widget đến cả kho học tập

**Bản 0.3.1 (23/12/2026)** nâng dashboard thành **Learning Hub**: ngoài widget vuông và “Tối nay học gì?”, bạn có thể clone học liệu, bài tập, quiz và thông báo UTH về máy, rồi học — ôn — ghi chú — tập trung ngay trong app.

- **Sidebar 10 mục:** Bàn học hôm nay (thay nhãn cũ “Tổng quan”) · Học liệu · Bài tập · Ôn tập & Quiz · Ghi chú · Tập trung · Thông báo & Diễn đàn · Lịch & deadline · Điểm số · Trung tâm đồng bộ, cộng **Cài đặt**. Mobile rút gọn: Bàn học, Học liệu, Ôn tập, Lịch, Điểm, Tôi.
- **Học liệu:** Thư viện theo môn + section; tìm/lọc môn/loại/trạng thái đọc/sắp xếp; panel chi tiết; mở bản local nếu đã tải hoặc mở trên UTH; đánh dấu đã đọc + ghim (lưu trên máy); ghi chú liên kết; **Xem thêm**.
- **Bài tập:** danh sách + chi tiết; 5 tab **Tất cả / Cần nộp / Quá hạn / Đã nộp / Đã chấm**; hạn, trọng số, điểm; mô tả; tệp đính kèm (mở local nếu có); checklist cá nhân trên máy; mở bài nộp trên UTH.
- **Ôn tập & Quiz:** quiz UTH (lượt làm, điểm, thời lượng, trạng thái) + **Ôn nhanh** bằng thẻ từ ghi chú (chưa có ghi chú thì gợi ý từ đầu điểm yếu); lật thẻ, tự đánh giá **Chưa nhớ / Còn lưỡng lự / Đã nhớ**, xem kết quả và ôn lại thẻ khó.
- **Ghi chú:** soạn Markdown, xem trước an toàn; liên kết môn/học liệu; tạo thẻ ôn; lưu trong snapshot. **Tập trung:** Pomodoro 25/50 phút gắn bài tập/học liệu/tự do, có tạm dừng, kết thúc sớm (chỉ ghi nếu ≥ 1 phút thực) và ghi vào nhật ký học.
- **Thông báo & Diễn đàn:** hộp thư clone từ UTH (thông báo/forum), lọc, xem chi tiết, đánh dấu đã đọc/chưa đọc trên máy, mở UTH để trả lời. **Trung tâm đồng bộ:** trạng thái 6 nguồn, tiến độ clone, cảnh báo, dung lượng local theo môn; hai nút **Đồng bộ học liệu** và **Đồng bộ điểm & lịch**.
- **Tìm nhanh `Ctrl K`:** tìm thêm học liệu, bài tập, quiz, ghi chú, thông báo (tối đa 18 kết quả). Chi tiết môn có thanh link **Học liệu môn / Bài tập & hạn nộp / Ôn tập & Quiz**.

> **Cập nhật 0.3.1 (23/12/2026, sau phản hồi của Tú):** quiz giờ được đọc thêm từ trang `/mod/quiz/view.php` để lấy **lượt đã làm / số lần cho phép / điểm cao nhất / thời lượng / thời gian mở–đóng** (live: “Bài tập tự học 1 – Chương 2…” hiện **2/3 lượt · 10/10** thay vì “Chưa rõ lượt · Chưa có điểm”). **Điểm số** có thêm **lọc theo môn** và hiển thị cả đầu điểm đã chấm **ngoài trọng số** (chip “Không tính GPA”) — chọn môn Chủ nghĩa xã hội khoa học sẽ thấy bài tập tự học 10/10. Các dòng “Cộng TN-0710 0.0”, “Cộng 111126 1.0”… ở môn Trí tuệ nhân tạo là **Calculated grade của chính UTH** (đã đối chiếu báo cáo điểm live), không phải app bỏ qua điểm. E2E **88 assertion**, unit 106; phát hành **0.3.1**.
> **Bản phát hành 0.3.1:** [DuDu-x-UTH-v0.3.1-win-x64-portable.zip](release/DuDu-x-UTH-v0.3.1-win-x64-portable.zip) — 73 tệp, 173.617.804 bytes, SHA256 `7D4C7F67483BD55D6F20E5C0556B3BFB579A3136BEF82E725DEEF9E499B2DBF3`; ASAR 60.217.851 bytes / EXE 250.922.496 bytes (đóng gói 15:24 ngày 23/12/2026; đã gồm fix quiz attempts + lọc điểm).

> **Trạng thái kiểm chứng (23/12/2026):** các luồng v3 được kiểm thử **offline** bằng fixture/demo (unit 106 + E2E web 88 assertion) và **đã live-verify thành công với tài khoản UTH thật lúc 14:27–14:34 ngày 23/12/2026**: 8 môn, 162 học liệu, 74 tệp local (363,4 MB), 39 bài tập, 31 quiz, 0 thông báo; partial 1 cảnh báo do 1 tệp 85 MB vượt hạn mức. Cơ chế clone là `core_courseformat_get_state` + scrape HTML (UTH không mở web service `core_course_get_contents`/`mod_*`). Các concept **widget v3, mobile chuyên sâu, Lịch/Bảng điểm/Hồ sơ v3** (frame 11–12, 14–16) chưa triển khai; app vẫn dùng widget và màn v2 cho các phần đó. Xem [mục Giới hạn](#giới-hạn--điều-cần-biết) và [Thiết kế](#thiết-kế--cảm-hứng).

Ảnh v3: [Học liệu](docs/screenshots/12-hoc-lieu.png) · [Bài tập](docs/screenshots/13-bai-tap.png) · [Ôn tập & Quiz](docs/screenshots/14-on-tap.png) · [Ghi chú](docs/screenshots/15-ghi-chu.png) · [Tập trung](docs/screenshots/16-tap-trung.png) · [Thông báo & Diễn đàn](docs/screenshots/17-thong-bao.png) · [Trung tâm đồng bộ](docs/screenshots/18-trung-tam-dong-bo.png) · [Mobile Học liệu](docs/screenshots/19-mobile-hoc-lieu.png) · [Mobile Tập trung](docs/screenshots/20-mobile-tap-trung.png).

## Vì sao có DuDu × UTH?

Giữa kỳ có 6 môn, mỗi môn một bảng trọng số, một rừng deadline và một câu hỏi: **“Mình đang ở đâu và cần làm gì tiếp theo?”**

**DuDu × UTH** trả lời bằng một widget vuông nổi bên trái desktop, không cần mở tab:

- **Việc tiếp theo, không phải bảng điểm dài.** Widget gọn chọn đúng một việc còn cứu được — hạn trong 24 giờ → 72 giờ → mới quá hạn → điểm yếu — rồi cho bạn **Hoãn 1h**, **Xong** hoặc mở thẳng bài trên UTH.
- **Tối nay học gì?** Chọn 30 / 60 / 90 / 120 phút; app chia thành các block có giờ bắt đầu, lý do, phần dự phòng và nói rõ việc nào nên dời.
- **Đồng bộ tin cậy.** Đọc UTH theo từng nguồn (điểm / lịch); phần lỗi được giữ nguyên dữ liệu cũ, UI ghi **“Đồng bộ một phần”** thay vì báo thành công giả. Có panel **“Có gì mới trên UTH?”** sau mỗi lần đồng bộ.
- **Learning Hub (v3).** Clone học liệu, bài tập, quiz, thông báo về máy; thư viện có tìm/lọc, ghi chú Markdown, thẻ ôn, Pomodoro và hộp thư — dữ liệu cá nhân (ghi chú, đánh dấu, checklist, phiên tập trung) chỉ nằm trên máy, không ghi ngược UTH.
- **Ghi nhớ đăng nhập (tuỳ chọn).** Chọn **Ghi nhớ** để lưu tài khoản UTH mã hoá bằng **Windows DPAPI**; app tự đăng nhập lại khi phiên hết hạn và tự đồng bộ nền (điểm/lịch) mỗi 10 phút.
- **Local-first.** Dữ liệu nằm trên máy bạn; không máy chủ của dự án, không analytics, không quảng cáo. Mạng của app chỉ tới `courses.ut.edu.vn` (liên kết ngoài mở bằng trình duyệt hệ thống).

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
| **Tự đồng bộ & tự đăng nhập** | Khi app chạy trong Electron: tự đồng bộ nền **điểm + lịch mỗi 10 phút** và ~1,2 giây sau khi mở app (**clone học liệu không tự động**). Trong widget, auto-sync dùng chung cờ `busyRef` + trạng thái `busy` (“Đang xử lý…”) với nút đồng bộ tay nên không chạy chồng; nếu dashboard và widget cùng đồng bộ một payload, merge lần hai **giữ nguyên `sync.changes`** (không mất “Có gì mới”). Nếu phiên UTH hết hạn và bạn đã chọn **Ghi nhớ đăng nhập**, app tự đăng nhập lại bằng tài khoản đã lưu (mã hoá DPAPI) rồi đồng bộ tiếp. Nếu chưa lưu tài khoản (và đang ở dữ liệu UTH), widget báo **một lần** khi phát hiện phiên hết hạn — auto-sync và nút đồng bộ tay đều hiện `response.message` — đổi nút chính thành **Đăng nhập UTH** và **tạm dừng tự đồng bộ** (không lặp auto-login sai mỗi 10 phút) cho tới khi đăng nhập/đồng bộ thành công. Nếu tự đăng nhập bằng credential cũ thất bại (`autoLoginFailed`), auto-sync cũng dừng thử lại và bật trạng thái **Đăng nhập UTH** — kể cả khi đang ở dữ liệu demo chưa “ghim”. Sau **Khôi phục dữ liệu mẫu**, tự đồng bộ tạm dừng cho tới khi bạn chủ động **Đồng bộ UTH** (cờ `dudu.demoPinned.v1`). Lỗi mạng khi tự đồng bộ được giữ im lặng; bấm tay sẽ báo rõ. |
| **Nhắc deadline** | Khi app đang chạy **và** dữ liệu là thật (`source === 'uth'`), mỗi 60 giây kiểm tra việc gấp (quá hạn hoặc ≤ 24 giờ), gửi thông báo desktop; lọc việc đã nhắc trong 12 giờ **trước khi** lấy 3 việc đầu, nên 3 việc cũ không chặn bài còn 2 giờ. Bấm thông báo mở lịch. Bật/tắt trong Cài đặt. Dữ liệu minh hoạ không bắn thông báo. |
| **Tài khoản UTH tuỳ chọn** | Trong **Cài đặt → Kết nối UTH**: nhập tài khoản + mật khẩu, tick **Ghi nhớ đăng nhập** (mặc định bật) để lưu mã hoá cục bộ bằng Windows DPAPI (`userData/uth-account.bin`), hoặc bỏ tick để không lưu. Cũng có **Mở cửa sổ UTH** để đăng nhập trực tiếp. **Đăng xuất UTH** xoá cả tài khoản đã lưu lẫn phiên/cookie. |

### Learning Hub v3 — các màn mới

| Màn hình | Bạn làm được gì |
| --- | --- |
| **Học liệu** (`#/materials`, theo môn `#/materials/:courseId`) | Thư viện theo môn → section; tìm theo tên tệp/chương/từ khoá (không dấu); lọc môn, loại (PDF, Slide, Word, Bảng, ZIP, Video, Liên kết, Trang, Sách, Thư mục…), trạng thái **Chưa đọc / Đã đọc / Đã ghim**; sắp xếp **Mới cập nhật / Tên A–Z / Theo môn**; trang đầu 8 mục + **Xem thêm**. Panel chi tiết: mô tả, ghi chú liên kết, **Mở bản local** (nếu `localPath`), **Mở trên UTH** / **Mở liên kết**, **Đánh dấu đã đọc**, **Ghim**; thư mục có mục **Tệp trong thư mục** (mở local/UTH từng tệp con). Có trạng thái clone/partial/tiến độ. Đọc/ghim ghi `snapshot.libraryMarks.read/bookmarks` (local-only). |
| **Bài tập** (`#/assignments`, theo môn `#/assignments/:courseId`) | Danh sách + chi tiết; 5 tab **Tất cả / Cần nộp / Quá hạn / Đã nộp / Đã chấm**; tìm kiếm, lọc môn, sắp xếp hạn gần nhất / hạn xa nhất / tên A–Z; hạn (kể cả “Chưa có hạn”), trạng thái & điểm từ UTH, trọng số (và điểm dự phòng khi thiếu) lấy từ đầu điểm trùng tên trong bảng điểm môn; mô tả; tệp đính kèm (**Mở local** nếu đã tải). Checklist cá nhân 3 gợi ý mặc định, lưu `localStorage['dudu.assignmentChecks.v1']`, **không ghi UTH**; **Mở bài nộp trên UTH**; **Thêm vào Tối nay** mở `#/tonight`. |
| **Ôn tập & Quiz** (`#/review`) | Danh sách quiz UTH kèm lượt đã hoàn tất/điểm/thời lượng/trạng thái, lọc môn/trạng thái, tìm kiếm; **Ôn nhanh** bằng thẻ từ ghi chú bật ôn (chưa có thì 6 đầu điểm yếu): lật thẻ, **Chưa nhớ / Còn lưỡng lự / Đã nhớ**, kết quả phiên, lịch sử 12 lượt, ôn lại thẻ khó, khôi phục đánh giá đang dở. Lưu `dudu.reviewRatings.v1` + `dudu.reviewHistory.v1`, **không** ghi snapshot/studyLog. |
| **Ghi chú** (`#/notes`) | 3 cột danh sách – soạn thảo – học liệu liên kết; tìm/lọc môn; toolbar Markdown (đậm, nghiêng, tiêu đề, danh sách, link; `Ctrl B/I/K`), xem trước bằng React node (không `innerHTML`), `Ctrl S` lưu; chọn môn + liên kết học liệu; bật/tắt thẻ ôn; cảnh báo thay đổi chưa lưu khi chuyển ghi chú/tạo mới; xoá có xác nhận. Lưu `snapshot.notes` (`title`, `body`, `courseId?`, `materialId?`, `tags?`, `review?`, `createdAt`, `updatedAt`). |
| **Tập trung** (`#/focus`) | Pomodoro **25/50 phút** gắn bài tập đang mở / học liệu chưa đọc / tự do; đồng hồ theo timestamp, tạm dừng/tiếp tục, kết thúc sớm có xác nhận (chỉ ghi nếu ≥ 1 phút thực), hết giờ tự ghi; lưu `snapshot.studyLog` + `snapshot.focusSessions` (`id, label, courseId?, materialId?, taskId?, minutes, startedAt, endedAt, source: 'pomodoro'`); nhật ký tuần + phiên gần đây. Phiên đang chạy được giữ khi đổi màn/F5 trong cùng cửa sổ (`sessionStorage['dudu.focus.active.v1']`), không sống qua lần mở app mới. |
| **Thông báo & Diễn đàn** (`#/inbox`) | Hộp thư từ `snapshot.library.inbox` (announcement/forum); lọc loại, môn, trạng thái đọc; tìm kiếm; chi tiết; **Mở trên UTH**; **Trả lời trên UTH**; đánh dấu đã đọc/chưa đọc lưu `snapshot.libraryMarks.inboxRead` (local-only); **Đánh dấu tất cả đã đọc**; đếm chưa đọc bằng `isInboxUnread` / `getUnreadInbox`. |
| **Trung tâm đồng bộ** (`#/sync`, link từ Cài đặt) | 6 nguồn: Học liệu, Bài tập, Quiz, Thông báo & diễn đàn, Bảng điểm, Lịch & deadline; **Đồng bộ học liệu** (clone) và **Đồng bộ điểm & lịch**; tiến độ stage/message/done/total; cảnh báo lần clone gần nhất; dung lượng local theo môn; ghi chú quyền riêng tư. |

> Màn cũ vẫn truy cập được qua hash: `#/tonight`, `#/courses`, `#/courses/:id` (chi tiết môn), `#/planner`, `#/settings`; **Tối nay học gì?** và **Mục tiêu GPA** không còn nằm trong sidebar nhưng vẫn mở từ link/CTA. Chi tiết môn có thanh link **Học liệu môn / Bài tập & hạn nộp / Ôn tập & Quiz**.

### Bàn học hôm nay & các màn kế thừa

| Màn hình | Bạn làm được gì |
| --- | --- |
| **Bàn học hôm nay** (`#/overview`, nhãn cũ “Tổng quan”) | Hero xanh rừng với avatar Tú, lời chào **“Tối rồi, Tú ơi!”** (sau 0h: “Khuya rồi”), banner việc gấp + CTA **Xem bài tập** / **Tối nay học gì?**; **Sức khoẻ học kỳ (tham khảo; sub kèm `x/y môn có điểm`)**, **Điểm TB tạm tính**, **Tín chỉ tích luỹ** (nút **Sửa** → Cài đặt), **Cần chú ý**; **Việc ưu tiên** (tối đa 3; mỗi môn 1 điểm yếu); **Điểm cần theo dõi** (tối đa 3; mỗi môn lấy điểm yếu nhất); lưới 6 môn; **Nhịp học tuần này** + **+ Ghi 25 phút**; CTA **Thử kịch bản điểm**. **v3 thêm panel “Tiếp tục học”** (tối đa 3 học liệu chưa đọc, ưu tiên đã ghim; kèm số học liệu chưa đọc / bài tập / quiz; **Mở thư viện**) và banner việc gấp. Khi đồng bộ một phần: banner vàng + link chi tiết. Khi có thay đổi: panel **“Có gì mới trên UTH?”** (tối đa 4 thay đổi + link). |
| **Tối nay học gì** (`#/tonight`) | Chọn **30 / 60 / 90 / 120 phút** (mặc định 90). Kế hoạch gồm các block có giờ bắt đầu (tính từ bây giờ), thời lượng, lý do và nút **Xem chi tiết / Mở bài**; có block **Dự phòng & nghỉ**; cột **Việc nên dời** kèm lý do (gồm cả mục **“… — phần còn lại”** khi một block bị cắt vì không đủ giờ, rồi mới tới các việc sau); thanh tiến độ mục tiêu tuần; câu giải thích cách xếp (ưu tiên việc còn hạn trong 24 giờ, rồi điểm yếu, rồi việc xa hơn). |
| **Môn học** | Tìm theo tên môn / mã lớp / giảng viên; lọc trạng thái **Ổn · Theo dõi · Nguy cơ · Chưa có điểm**; xem điểm hiện tại, tiến độ trọng số và đầu điểm sắp tới. |
| **Chi tiết môn** (`#/courses/:id`) | Bảng đầu điểm (loại, trọng số, điểm /10, trạng thái, ghi chú); tóm tắt trọng số đã có / còn lại; **Kế hoạch kéo điểm** (mốc B+ 7.5 / A− 8.0 / A 8.5, slider, giả định các đầu điểm còn lại 8.25); nhãn “Quá hạn chưa có điểm”; lịch sắp tới của môn; **v3 thêm thanh link Học liệu môn / Bài tập & hạn nộp / Ôn tập & Quiz**. |
| **Điểm số** | KPI **GPA hiện tại**, **Môn có điểm yếu** (số môn; sub ghi tổng số đầu điểm dưới ngưỡng), **Đã chấm**, **Chưa có điểm**; **Cần cải thiện** (mỗi môn chỉ hiện đầu điểm yếu nhất); bảng tất cả đầu điểm có lọc **Tất cả · Dưới ngưỡng · Đã chấm · Chưa có điểm** — bộ lọc “Dưới ngưỡng” vẫn đếm **đủ mọi đầu điểm** dưới ngưỡng, không gộp theo môn. |
| **Lịch & deadline** | Dải 7 ngày; 4 tab **Sắp tới · Quá hạn · Tất cả · Đã xong**; gom deadline từ đầu điểm, lịch UTH, việc tự thêm; **Thêm deadline**; tick hoàn thành → sang **Đã xong** (toast “Đã đánh dấu xong việc này.” / “Đã mở lại việc này.”). |
| **Mục tiêu GPA** (GPA Planner) | Kéo thanh trượt 0–10 cho từng môn (bước 0.1), mốc kịch bản 8.0 / 8.5 / 8.9; xem Điểm TB dự kiến, khoảng cách mục tiêu; **Lưu kịch bản** trên thiết bị và **Đặt làm mục tiêu**; gợi ý môn nhiều tín chỉ nhất. |
| **Cài đặt** | Mục tiêu học kỳ + nhắc deadline; **Tín chỉ môn học** (sửa từng môn 0–20, mục tiêu tín chỉ 1–200) + nhãn đã xác nhận/ước tính; **Kết nối UTH** (Mở cửa sổ UTH, Đồng bộ, **Trung tâm đồng bộ**, Đăng xuất, form tài khoản + Ghi nhớ, trạng thái từng nguồn, cảnh báo); **Xuất / Nhập JSON**; khôi phục dữ liệu mẫu. |
| **Tìm nhanh** | `Ctrl K` / `⌘ K`: tìm môn, đầu điểm, deadline, **học liệu, bài tập, quiz, ghi chú, thông báo** (khớp không dấu); tối đa 18 kết quả; `Enter` mở kết quả đầu tiên. Khi chưa gõ gì hiện danh sách điều hướng nhanh. |
| **Responsive** | Sidebar 10 mục + Cài đặt; màn nhỏ dùng bottom nav **Bàn học · Học liệu · Ôn tập · Lịch · Điểm · Tôi**. Ảnh mobile v3: [Học liệu](docs/screenshots/19-mobile-hoc-lieu.png), [Tập trung](docs/screenshots/20-mobile-tap-trung.png). |

> **Mẹo:** đầu điểm chưa chấm hiện `—`, không bị coi là 0 điểm. Trạng thái môn: có đầu điểm `missing` → **Nguy cơ**; dưới `ngưỡng − 0.2` → **Nguy cơ**; dưới `ngưỡng + 0.5` → **Theo dõi**; còn lại → **Ổn**. **Quá hạn chỉ suy từ thời gian không bị coi là “Chưa nộp”** — vẫn là việc gấp với nhãn “Quá hạn chưa có điểm”. Radar/“Điểm cần theo dõi”, “Cần cải thiện” và widget chỉ xét đầu điểm **có trọng số > 0** và **mỗi môn lấy đúng đầu điểm yếu nhất** (`getWeakestLowAssessments`); riêng danh sách đầy đủ ở Điểm số vẫn giữ mọi đầu điểm dưới ngưỡng. Khi chưa có GPA, Sức khoẻ hiện `—` / “Chưa có điểm”.

## Ảnh chụp màn hình

Ảnh tạo bằng `npm run screenshots` từ bản build giao diện (cùng bundle React chạy trong app; ảnh widget chụp ở chế độ preview nền trong suốt; script cố định thời điểm **21:44, 22/12/2026** để ảnh và block “Tối nay” ổn định). **Bộ ảnh v3 (01–20) được chụp lại ngày 23/12/2026 từ bundle 0.3.0**: ảnh 01–11 chụp lại với sidebar/nhãn mới (riêng 01 và 08 mobile có panel “Tiếp tục học”); 12–20 là các màn v3. Ảnh concept v2 nằm trong [docs/design/figma/v2](docs/design/figma/v2); bộ frame **Figma v2.1** khớp bản triển khai ở [docs/design/figma/v2-impl](docs/design/figma/v2-impl); concept v3 ở [docs/design/figma/v3](docs/design/figma/v3).

![Bàn học hôm nay — DuDu × UTH](docs/screenshots/01-dashboard.png)

| Môn học | Chi tiết môn & kế hoạch kéo điểm |
| --- | --- |
| ![Môn học](docs/screenshots/02-courses.png) | ![Chi tiết môn](docs/screenshots/03-course-detail.png) |
| **Điểm số** | **Lịch & deadline** |
| ![Điểm số](docs/screenshots/04-grades.png) | ![Lịch & deadline](docs/screenshots/05-calendar.png) |
| **Mục tiêu GPA** | **Cài đặt — tín chỉ & tài khoản UTH** |
| ![Mục tiêu GPA](docs/screenshots/06-gpa-planner.png) | ![Cài đặt](docs/screenshots/07-settings.png) |

### Learning Hub v3

| Học liệu | Bài tập |
| --- | --- |
| ![Học liệu — thư viện theo môn, panel chi tiết và đánh dấu đã đọc](docs/screenshots/12-hoc-lieu.png) | ![Bài tập — danh sách, bộ lọc và chi tiết kèm checklist](docs/screenshots/13-bai-tap.png) |
| **Ôn tập & Quiz** | **Ghi chú** |
| ![Ôn tập & Quiz — quiz UTH và thẻ ôn nhanh](docs/screenshots/14-on-tap.png) | ![Ghi chú — danh sách, soạn Markdown và học liệu liên kết](docs/screenshots/15-ghi-chu.png) |
| **Tập trung** | **Thông báo & Diễn đàn** |
| ![Tập trung — Pomodoro 25/50 phút gắn việc và nhật ký tuần](docs/screenshots/16-tap-trung.png) | ![Thông báo & Diễn đàn — hộp thư lọc được và chi tiết](docs/screenshots/17-thong-bao.png) |
| **Trung tâm đồng bộ** | **Mobile — Học liệu & Tập trung** |
| ![Trung tâm đồng bộ — 6 nguồn, tiến độ clone, cảnh báo và dung lượng local](docs/screenshots/18-trung-tam-dong-bo.png) | <img src="docs/screenshots/19-mobile-hoc-lieu.png" width="200" alt="Học liệu trên mobile 390 × 844" /> <img src="docs/screenshots/20-mobile-tap-trung.png" width="200" alt="Tập trung trên mobile 390 × 844" /> |

### Tối nay học gì?

![Tối nay học gì — 90 phút: 50 phút deadline, 25 phút ôn điểm yếu, 15 phút dự phòng](docs/screenshots/11-tonight.png)

<p align="center">
  <img src="docs/screenshots/08-mobile-dashboard.png" width="300" alt="Tổng quan trên màn hình nhỏ" />
  <br />
  <sub>Bàn học hôm nay trên màn hình nhỏ (390 × 844)</sub>
</p>

## Thiết kế & cảm hứng

V2 chuyển sang **nhận diện xanh rừng trên nền giấy ấm**: nền `#F6F4ED`, chữ `#172C25`, hero/hành động chính xanh rừng `#123D32` / `#07594B`, CTA lime `#DDF0AF`, nền xanh nhạt `#E4F3E8`, avatar Tú đeo kính như sticker và logo UTH. Sidebar đổi phụ đề thành **“Góc học tập”**; lời chào **“Tối rồi, Tú ơi!”** (sau 0h: “Khuya rồi”). **V3 Learning Hub** nối tiếp nhận diện đó: thẻ trắng viền `#E5E8DF`, bo thẻ 20, danh sách + panel chi tiết, thư viện theo môn/section, trạng thái màu đi kèm nhãn chữ; vẫn dùng avatar Tú, logo UTH và font Be Vietnam Pro. Hướng đi lấy cảm hứng từ widget nổi desktop và [ảnh tham khảo người dùng gửi](docs/design/reference-pinterest.webp); thiết kế v2 được vẽ cùng **Codex** trong Figma, v3 được vẽ trong Figma page **DuDu × UTH · v3 Learning Hub**.

| Hạng mục | Giá trị |
| --- | --- |
| Figma v2 | [DuDu × UTH · Nhận diện mới](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-105) |
| Ảnh concept v2 | [Tổng quan desktop](docs/design/figma/v2/01-tong-quan-desktop.png) · [Widget hai trạng thái](docs/design/figma/v2/02-widget-hai-trang-thai.png) ([gọn](docs/design/figma/v2/02a-widget-gon.png) / [chi tiết](docs/design/figma/v2/02b-widget-chi-tiet.png)) · [Chi tiết môn](docs/design/figma/v2/03-chi-tiet-mon.png) · [Mục tiêu GPA](docs/design/figma/v2/04-muc-tieu-gpa.png) · [Mobile](docs/design/figma/v2/05-tong-quan-mobile.png) · [Thành phần](docs/design/figma/v2/06-thanh-phan.png) · [Nguồn ảnh thương hiệu](docs/design/figma/v2/07-nguon-anh-thuong-hieu.png) |
| Figma v2.1 (khớp triển khai) | [DuDu × UTH · v2.1 Triển khai](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=36-105) · Ảnh: [Widget gọn](docs/design/figma/v2-impl/01-widget-gon-v21.png) · [Widget chi tiết](docs/design/figma/v2-impl/02-widget-chi-tiet-v21.png) · [Tối nay học gì?](docs/design/figma/v2-impl/03-tonight-v21.png) · [Tổng quan](docs/design/figma/v2-impl/04-tong-quan-v21.png) · [node & README](docs/design/figma/v2-impl/README.md). Codex đã kiểm tra 4 ảnh không cắt chữ. |
| **Figma v3 — Learning Hub** | [DuDu × UTH · v3 Learning Hub](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=41-105) — **23 frame**: 01 tổng quan, 02 học liệu, 03 chi tiết môn, 04 bài tập, 05/05B ôn tập & kết quả, 06 ghi chú, 07 tập trung, 08 inbox, 09 tìm kiếm, 10 trung tâm đồng bộ, 11A–D widget, 12A–C mobile, 13 thành phần & trạng thái, 14 lịch, 15 bảng điểm, 16 hồ sơ. Ảnh PNG 1× + node ID trong [docs/design/figma/v3/README.md](docs/design/figma/v3/README.md) |
| Tài liệu thiết kế v3 | [DESIGN_NOTES_V3.md](docs/design/DESIGN_NOTES_V3.md) — kiến trúc thông tin, danh mục frame, ánh xạ dữ liệu UTH → UI, trạng thái và thứ tự triển khai |
| Tài liệu thiết kế v2 | [DESIGN_NOTES_V2.md](docs/design/DESIGN_NOTES_V2.md) — concept + mục **“Triển khai thực tế so với concept”** (widget bỏ ring sức khoẻ, thêm quick actions, Tonight, Có gì mới, Settings tín chỉ/tài khoản…) |
| Asset | [dudu-avatar.png](public/brand/dudu-avatar.png) (sticker Tú), [uth-logo.png](public/brand/uth-logo.png), [dudu-wordmark.svg](public/brand/dudu-wordmark.svg) |
| Bản v1 (lưu trữ) | [DESIGN_NOTES.md](docs/design/DESIGN_NOTES.md) + `docs/design/figma/01…08` — pill Dynamic Island v1 và nhận diện cũ, không còn dùng trong app |

> **Concept ≠ bản triển khai.** Ảnh concept v2 (02A/02B) có vòng sức khoẻ; bản chạy thực tế **bỏ health ring khỏi widget** để ưu tiên việc tiếp theo + quick actions; widget gọn chỉ có 1 thẻ việc, không phải 3. Màn **Tối nay học gì?**, panel **Có gì mới trên UTH?**, form tín chỉ/tài khoản và trạng thái đồng bộ một phần chưa có trong concept v2. Sau review, **Figma v2.1** (`docs/design/figma/v2-impl`) đã bổ sung 4 frame khớp bản triển khai: widget gọn, widget chi tiết (không ring, có việc tiếp theo + quick actions), Tối nay học gì? và Tổng quan (có “Có gì mới trên UTH?”). Danh sách đầy đủ ở [DESIGN_NOTES_V2.md](docs/design/DESIGN_NOTES_V2.md).
>
> **Concept v3 ≠ bản triển khai.** Phạm vi đã làm: các màn **01–10** và **một phần 13** (thành phần/trạng thái), cùng link mobile; khác biệt xem bên dưới. Các frame **11A–D** (widget v3: việc tiếp theo, học liệu mới, đang tập trung, đồng bộ một phần), **12A–C** (mobile chuyên sâu) và **14–16** (Lịch & deadline, Bảng điểm, Hồ sơ) là **concept/đề xuất** — app hiện vẫn dùng **widget v2** và màn **Lịch/Điểm số/Cài đặt (Tôi)** của v2, chưa redesign theo v3. Khác biệt triển khai đã biết: (a) màn **Tập trung** chưa phản chiếu lên widget (11C là concept); (b) **“Tạo thẻ từ đoạn chọn”** chỉ bật cờ `review` cho ghi chú — thẻ hiện dùng tiêu đề + toàn bộ nội dung ghi chú, không tách riêng đoạn bôi đen; (c) ghi chú chưa có UI sửa `tags` (giữ nguyên tags cũ nếu có); (d) checklist bài tập là 3 gợi ý cố định, chỉ tick được, không thêm/xoá mục; (e) **“Thêm vào Tối nay”** chỉ mở `#/tonight`, không tạo mục riêng; (f) Trung tâm đồng bộ chưa có huỷ giữa chừng/retry riêng từng nguồn; tiến độ hiển thị bằng progress bar; (g) mọi thay đổi của UTH đều chỉ đọc — không có luồng nộp bài, làm quiz hay gửi phản hồi trong app. Ảnh thực tế: `docs/screenshots/01…20`.

## Kiến trúc nhanh

```text
Electron main (Node)                              Electron renderer (Chromium, sandbox)
┌──────────────────────────────┐   IPC + preload  ┌────────────────────────────────────┐
│ dudu://app protocol · tray   │◀────────────────▶│ Widget (island.html, React 19)      │
│ widget 360×360 ↔ 480×480     │                  │  việc tiếp theo · Hoãn/Xong · auto  │
│ uth.ts · credentials.ts      │                  │ Learning Hub (index.html, React 19) │
│ learning.ts · auto-login     │                  │  10 mục sidebar · 15 route · Ctrl K │
│ island-window.json (vị trí)  │                  │ window.dudu → contextBridge         │
│ uth-account.bin (DPAPI)      │                  │ localStorage dùng chung origin      │
│ userData/uth-materials/      │                  │ localStorage + sessionStorage keys   │
└──────────────┬───────────────┘                  └────────────────────────────────────┘
               │ fetch (persist:uth) · form login · Moodle AJAX · tải tệp
               ▼
   courses.ut.edu.vn (Moodle)  ·  linkedom parse HTML
```

- **Electron 45 + React 19 + Vite + TypeScript strict**; không backend, không tài khoản riêng, không state manager.
- **Main process** lo cửa sổ/widget, tray, phím tắt, protocol `dudu://app`, IPC, đăng nhập UTH (cửa sổ hoặc tài khoản), lưu tài khoản DPAPI, đồng bộ + gộp `syncInFlight`, tự đăng nhập lại — và từ v3, **clone học liệu** (`electron/learning.ts`): Moodle AJAX, tải tệp về `userData/uth-materials/`, mở tệp local qua OS.
- **Renderer** lo giao diện + gộp snapshot: widget (`src/island/`) và dashboard Learning Hub (`src/App.tsx`, 10 mục sidebar + các màn cũ); tự đồng bộ **điểm/lịch** nền 10 phút chạy trong widget. **Clone học liệu là thao tác chủ động** — không tự chạy nền.
- **Widget & dashboard dùng chung origin `dudu://app`** → chung `localStorage`; snapshot JSON gồm `courses`, `tasks`, `studyLog`, `settings`, `profile`, `warnings`, `sync?`, `attention?`, và từ v3: `library?` (metadata clone), `notes?`, `libraryMarks?`, `focusSessions?`.
- **Widget không tự quyết định “việc gì tiếp theo”** — `src/lib/analytics.ts` xếp hạng, `src/lib/studyPlan.ts` lập kế hoạch tối, `src/lib/syncDiff.ts` so sánh thay đổi UTH, `src/lib/storage.ts` gộp đồng bộ tin cậy; `src/lib/learning.ts` lọc/tìm/gộp kho học liệu, `getContinueMaterials`, `getReviewCards`, inbox chưa đọc.
- **Dữ liệu cá nhân tách khỏi dữ liệu UTH:** ghi chú, đánh dấu đọc/ghim/`inboxRead`, checklist bài tập, lịch sử & đánh giá ôn tập, phiên tập trung nằm trên máy và **không ghi ngược UTH**.

Chi tiết luồng dữ liệu, DPAPI, merge từng phần, quick actions, Tonight planner, công thức và quyết định thiết kế: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Cấu trúc thư mục

```text
.
├── electron/                 # Tiến trình Electron (TypeScript → dist-electron/*.cjs)
│   ├── main.ts               # Widget/dashboard/login, tray, phím tắt, IPC (gồm dudu:learning:*), vị trí widget, sync
│   ├── preload.ts            # contextBridge → window.dudu (island, uth, learning, openExternal…)
│   ├── uth.ts                # Phiên persist:uth, login form/cửa sổ, sync + report, profile, logout; export helper cho learning.ts
│   ├── learning.ts           # v3: clone học liệu/bài tập/quiz/inbox + tải tệp → userData/uth-materials/
│   └── credentials.ts        # Lưu tài khoản UTH mã hoá safeStorage/DPAPI → userData/uth-account.bin
├── src/
│   ├── island/               # Widget vuông: IslandApp.tsx, island.css (tên thư mục lịch sử)
│   ├── screens/              # Dashboard, Materials, Assignments, Review, Notes, Focus, Inbox, SyncCenter (v3);
│   │                         # Tonight, Courses, CourseDetail, Grades, CalendarPage, Planner, Settings + CSS từng màn
│   ├── components/           # Navigation, CommandPalette, ErrorBoundary, ui
│   ├── lib/                  # analytics, studyPlan, syncDiff, storage, uthParser, learning, date, routes, desktop
│   ├── data/demo.ts          # Dữ liệu minh hoạ (6 môn, 18 tín chỉ) + lắp library/notes/focus demo
│   ├── data/demoLearning.ts  # Fixture v3: 18 học liệu, 8 bài tập, 6 quiz, 6 inbox, 3 ghi chú, 4 phiên tập trung
│   ├── App.tsx / main.tsx    # Learning Hub + entry (styles.css + v2.css + v3.css)
│   ├── types.ts / styles.css # Kiểu dữ liệu; CSS nền tảng v1
│   ├── v2.css                # Nhận diện v2: nền giấy, xanh rừng, CTA lime, hero, Tonight, Settings…
│   └── v3.css                # Nhận diện v3: Learning Hub, thư viện, ghi chú, tập trung, inbox, sync…
├── index.html / island.html  # Hai input của Vite (dashboard / widget)
├── public/brand/             # dudu-avatar.png, uth-logo.png, dudu-wordmark.svg
├── scripts/                  # build-electron, e2e-smoke, package-app, screenshot, make-icons
├── tests/                    # analytics, storage, uthParser, v2, learning (Vitest + jsdom) + fixtures
├── docs/
│   ├── ARCHITECTURE.md · PRIVACY.md · QA_REPORT.md
│   ├── design/               # DESIGN_NOTES_V3.md (Learning Hub), figma/v3/ (23 PNG + README), DESIGN_NOTES_V2, figma/v2, figma/v2-impl, ảnh v1 lưu trữ
│   └── screenshots/          # 01…20 ảnh thực tế v3 (01–11 v2/v3 cập nhật, 12–20 màn mới + mobile)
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

Sau đó app **tự đồng bộ nền mỗi 10 phút** (điểm + lịch) và tự đăng nhập lại khi phiên hết hạn (nếu đã lưu tài khoản). Muốn đồng bộ ngay: bấm **Đồng bộ UTH** trên widget/topbar/Cài đặt, **Đồng bộ điểm & lịch** ở Trung tâm đồng bộ, hoặc menu khay.

**Clone học liệu (v3, chạy tay):** mở **Trung tâm đồng bộ** (`#/sync`, hoặc Cài đặt → Kết nối UTH → Trung tâm đồng bộ) → **Đồng bộ học liệu**. Nếu đang ở dữ liệu minh hoạ, app đồng bộ môn & điểm trước rồi mới clone. Quá trình đọc học liệu, bài tập, quiz, thông báo/diễn đàn và tải tệp về `userData/uth-materials/`; không tự nộp bài, không gửi tin, không ghi ngược UTH. Clone **không chạy nền tự động** — bấm lại khi cần cập nhật.

**Điều khiển nhanh:**

| Thao tác | Cách làm |
| --- | --- |
| Mở rộng / thu gọn widget | Nút mở rộng/thu gọn trên widget, `Alt+Shift+D`, hoặc menu khay → **Mở / thu gọn widget DuDu × UTH**; `Esc` để thu gọn |
| Di chuyển / đặt lại widget | Kéo bằng vùng header (cạnh icon grip); tray → **Đưa widget về bên trái màn hình** để về mặc định |
| Mở dashboard | Nút **Bảng điều khiển** trên widget, menu khay, hoặc nháy đúp icon khay — widget tạm ẩn; đóng dashboard → widget hiện lại |
| Tối nay học gì? | Link trên widget gọn, card trên widget chi tiết, hero dashboard, hoặc `#/tonight` |
| Học liệu / Bài tập / Ôn tập / Ghi chú / Tập trung / Thông báo | Sidebar 10 mục (mobile: bottom nav **Bàn học · Học liệu · Ôn tập · Lịch · Điểm · Tôi**); `Ctrl K` tìm nhanh trong mọi dữ liệu trên máy |
| Clone học liệu UTH | **Trung tâm đồng bộ → Đồng bộ học liệu** (hoặc nút đồng bộ trong Học liệu / Bài tập / Ôn tập / Thông báo) — cần đang đăng nhập UTH |
| Tạo ghi chú / thẻ ôn | **Ghi chú → + Ghi chú mới**; bật **Ôn nhanh** hoặc bôi đen rồi **Tạo thẻ từ đoạn chọn**; `Ctrl S` lưu |
| Bắt đầu Pomodoro | **Tập trung** → chọn 25/50 phút, gắn bài tập/học liệu hoặc tự do → **Bắt đầu**; phiên được giữ khi đổi màn/F5 trong cùng cửa sổ, kết thúc sớm cần xác nhận |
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
npm test               # Vitest (jsdom) — 106 test / 5 file
npm run test:e2e       # Playwright + Chrome headless — 88 assertion trên bundle dist/
npm run typecheck      # tsc --noEmit
npm run screenshots    # Chụp lại ảnh docs/screenshots/01…20
```

`npm run dev`/`npm run preview` chỉ là bản **xem thử giao diện** (dữ liệu minh hoạ, form tài khoản ẩn); mọi tính năng UTH/DPAPI chỉ có trong app Electron.

### Đóng gói bản Windows

```bash
npm run build
npm run package:win
# → release/DuDu × UTH-win32-x64/  (bản portable, chạy "DuDu × UTH.exe")
```

`@electron/packager` đóng gói `win32-x64`, `asar: true`, kèm `dist/` + `dist-electron/`; `appVersion` lấy động từ `package.json`; chạy script khi chưa build sẽ báo lỗi. **Bản 0.3.0 (Learning Hub) đã đóng gói portable** tại `release/DuDu × UTH-win32-x64/` (`release/` nằm trong gitignore) — bản cuối **đóng gói lúc 14:39 ngày 23/12** sau crawler HTML/state & serialization sync (`npm run build && npm run package:win`) — đã gồm live path. Bản portable **chưa ký số** — Windows SmartScreen có thể cảnh báo lần đầu. macOS/Linux chưa được kiểm thử.

## Đăng nhập & đồng bộ UTH

Toàn bộ việc gọi UTH nằm ở **main process** (`electron/uth.ts`, `electron/credentials.ts`, và từ v3 `electron/learning.ts`) với phiên riêng `session.fromPartition('persist:uth')`. Bảng dưới là luồng **điểm + lịch** (v2, vẫn chạy tự động); **clone học liệu v3** ở mục riêng bên dưới.

| Bước | Cách làm | Ghi chú |
| --- | --- | --- |
| 1. Đăng nhập | (a) Form **Tài khoản UTH** trong Cài đặt → `loginWithCredentials` (Moodle form login + `logintoken`); hoặc (b) **Mở cửa sổ UTH** (`BrowserWindow` tại `/login/index.php`). | Form nhập có thể chọn **Ghi nhớ** → lưu mã hoá DPAPI; không chọn → không lưu. Cửa sổ UTH không lưu tài khoản. Mật khẩu không ghi log, không vào snapshot. |
| 2. Danh sách môn | `GET /my/courses.php` lấy `sesskey`; Moodle AJAX `core_course_get_enrolled_courses_by_timeline_classification` (`inprogress` rồi `all`); fallback đọc link `/course/view.php?id=…` trong HTML. | Ưu tiên `inprogress`; nếu phải dùng `all` → cảnh báo. |
| 3. Bảng điểm từng môn | `GET /grade/report/user/index.php?id=<courseId>` → `parseGradeReport` (bảng “Mục điểm”) → `courseFromGradeReport`; tạm 1 tín chỉ/môn. | Môn lỗi → ghi vào `coursesFailed`, cảnh báo, **giữ dữ liệu cũ**; báo cáo rỗng bất thường → giữ môn cũ, tính là partial, **không tính vào `coursesUpdated`**; môn thiếu dòng điểm → cảnh báo. |
| 4. Lịch / deadline | `core_calendar_get_action_events_by_timesort` với `timesortfrom = now − 120 ngày`, `timesortto = now + 180 ngày`; phân trang `aftereventid` tối đa **12 trang × 50 event** (dừng khi trang < 50 / hết id / lặp id); fallback `core_calendar_get_calendar_upcoming_view`. | Chỉ nhận sự kiện deadline (bỏ `open`, course/category/user, `isactionevent=false`); gắn `dueAt`/`url` cho đầu điểm trùng tên (kể cả đầu điểm **đã chấm** — giữ status `graded` nên không thành deadline ảo) nhưng **không** tự đánh dấu “Chưa nộp”. Task trùng môn + tên với một đầu điểm (kể cả đã chấm) bị loại khỏi `tasks` (không tạo task “quá hạn” riêng). Lịch lỗi → `calendarOk=false`; task UTH cũ (`uth-event-*`) được giữ **last-known-good** nếu không còn trong lần đọc mới (lịch lỗi / ra khỏi cửa sổ) và **chưa được đầu điểm cùng tên đại diện**. Đầu điểm mới thiếu `dueAt` (kể cả `calendarOk=true`) được mượn `dueAt`/`url` cũ (và `not-graded` → `upcoming`). |
| 5. Hồ sơ | Cố gắng đọc tên/chữ viết tắt từ `/user/profile.php` (best-effort); học kỳ từ tên môn. | Không đọc được → giữ tên cũ; không có UI đổi tên. |
| 6. Gộp & lưu | Main trả `payload` + `report`; renderer gọi `mergeUthPayload` rồi lưu `localStorage['dudu.snapshot.v1']`. | Ghi `snapshot.sync` = `{ at, partial, gradesAt, calendarAt, calendarOk, coursesTotal, coursesUpdated, coursesFailed, changes? }`; `coursesUpdated` = số môn thực sự đọc được (không tính môn báo cáo rỗng). UI chỉ báo “Đã đồng bộ” khi **không** partial; partial → **“Đồng bộ một phần”** + banner/chi tiết từng nguồn. Với dữ liệu UTH đã có, đồng bộ điểm/lịch **không đụng** `library`, `notes`, `libraryMarks`, `focusSessions`; riêng lần **demo → UTH đầu tiên** xoá các trường v3 demo để không trộn. |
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

### Clone học liệu UTH (v3 Learning Hub)

`electron/learning.ts` (`syncLearning(onProgress)`) clone **học liệu, bài tập, quiz, thông báo & diễn đàn** trong phạm vi tài khoản đang đăng nhập. **Cơ chế đã xác minh live 23/12/2026:** UTH **không mở** các web service `core_course_get_contents`, `mod_assign_*`, `mod_quiz_*`, `mod_forum_*` (trả `servicenotavailable`). Bản đang dùng dựng cấu trúc môn từ AJAX **`core_courseformat_get_state`** (state course index: section/cmid/tên/loại/URL) rồi **scrape HTML** các trang index; các hàm AJAX cũ vẫn còn trong code (`syncLearningViaMoodleAjax`) nhưng **không được gọi**. Phiên UTH rất ngắn (~60 giây): nếu gặp trang login giữa chừng (kể cả khi tải tệp) → `need-login`; main tự đăng nhập lại bằng tài khoản đã lưu và thử lại **tối đa 3 lần**. IPC: `dudu:learning:sync`, `dudu:learning:open-local`; tiến độ: event `dudu:learning:progress`.

| Bước | Cách làm | Ghi chú |
| --- | --- | --- |
| 1. Môn & phiên | `GET /my/courses.php` → `sesskey`; `resolveCourseLinks` (AJAX `inprogress`/`all`, fallback link khoá học). | Chưa đăng nhập → `need-login`; không có môn → `error`. |
| 2. Cấu trúc môn | AJAX `core_courseformat_get_state` `{ courseid }` → section + cm (cmid, tên, loại, URL); bỏ mục `visible/uservisible=false`. | Môn lỗi → `failedCourseIds`; môn khác vẫn tiếp tục. |
| 3. Học liệu | `resource` → `file` (tải qua `/mod/resource/view.php` → redirect `pluginfile.php`); `folder` → `folder` + tệp con (scrape `/mod/folder/view.php`); `page` → text từ `.box.generalbox`/`.activity-description`, `modifiedAt` từ `.modified`; `url` → `link`/`video` (metadata + link UTH); `label`/`lesson`/`vpl`/`attendance`/`googlemeet`/`groupselect`/`choice`… → `link` metadata. | `book`/`lesson`/`h5p`… chỉ metadata/link; không lấy body; không lưu đích ngoài (`externalUrl`) cho `url`. Page text tối đa 4000 ký tự. |
| 4. Bài tập | Scrape `/mod/assign/index.php?id=<courseId>` (bảng `table.generaltable`): tên, chủ đề, hạn, trạng thái nộp, điểm; `url` từ course index. | **Không** có `description`/`attachments`/`submittedAt`; trạng thái suy từ text (live: 3 cần nộp, 7 quá hạn, 19 đã nộp, 10 đã chấm / 39). |
| 5. Quiz | Scrape `/mod/quiz/index.php?id=<courseId>` để lấy danh sách; với **từng quiz** mở `/mod/quiz/view.php?id=<cmid>` → `attemptsAllowed`, bảng `quizattemptsummary` (lượt đã làm + điểm từng lần, cao nhất), `timeLimitMinutes`, `openAt`/`closeAt`, mô tả. Index chỉ còn là fallback. | 0.3.1: live quiz “Bài tập tự học 1…” → **2/3 lượt · 10/10**; không xem đề/đáp án (live: 31 quiz). |
| 6. Thông báo & diễn đàn | Scrape `/mod/forum/index.php`; chỉ forum có số thảo luận > 0 mới mở `/mod/forum/view.php` và lấy link `discuss.php?d=` (tối đa 12/forum) → subject/id/url; `kind` theo tên forum. | Không có body/replies/author/ngày; `unread = false`; forum 0 thảo luận bị bỏ (live: 4 diễn đàn 0 thảo luận, notifications rỗng → **0 inbox**). |
| 7. Tải tệp | Resource qua `view.php` (redirect pluginfile); folder lấy link `pluginfile.php`; `fileName` lấy từ **`Content-Disposition`** (fallback tên module; đã sửa mojibake UTF-8) → `userData/uth-materials/<courseId>/<materialId>/<tên an toàn>`. | Tối đa **80 MB/tệp**, **700 MB/tổng**, **4** tải song song; phản hồi HTML login giữa chừng → `need-login` (không ghi đè); tệp quá cỡ bị bỏ + cảnh báo; **clone lại tái sử dụng tệp local đã đủ dung lượng**. Live: 75 tệp cần tải → 74 lưu, 1 tệp 85 MB bị bỏ. |
| 8. Gộp & lưu | Renderer nhận `library` → `mergeLearningLibrary(previous, incoming)` → `snapshot.library`; `snapshot.library.sync` lưu `partial`, `errors`, `sources`, `failedCourseIds`, `skippedFiles`, số tệp/byte. | Nguồn lỗi/partial giữ dữ liệu cũ; file đã tải trước đó giữ `localPath`; **không xoá** ghi chú, bookmark, `inboxRead`, phiên tập trung. Live: **162 học liệu, 39 bài tập, 31 quiz, 0 inbox; partial 1 cảnh báo**; snapshot 112.913 ký tự persisted, reload còn. |

**Kết quả live (23/12/2026, 14:27–14:34; ảnh dữ liệu thật ở `%TEMP%`, không commit):** 8 môn; **162 học liệu** = 64 `file` + 4 `folder` + 10 `page` + 84 `link`; **75 tệp** cần tải → **74 tệp local = 363,4 MB (381.060.782 bytes)**; 1 tệp **85 MB** “Giáo trình KTCT Mác - Lênin” vượt hạn mức → bỏ qua, vẫn còn metadata + link UTH → clone **partial với 1 warning**; **39 bài tập** (3 cần nộp · 7 quá hạn · 19 đã nộp · 10 đã chấm); **31 quiz**; **0 thông báo**; 3/4 folder có tệp (11 tệp con; 1 folder 0 tệp), 8/10 page có nội dung (2 rỗng). File nằm `%APPDATA%\dudu-x-uth\uth-materials\<courseId>\<materialId>\...`; `fileName`/`localPath` tiếng Việt đúng.

**Không ghi ngược UTH:** clone chỉ đọc state/HTML và tải tệp; không có lệnh nộp bài, làm quiz, gửi phản hồi, đánh dấu đã đọc trên UTH hay xoá dữ liệu. Nút **Mở bài nộp trên UTH**, **Trả lời trên UTH**, **Mở trên UTH** chỉ mở trang gốc trong trình duyệt hệ thống. **Không tự chạy nền:** clone chỉ xảy ra khi bạn bấm đồng bộ học liệu; tự đồng bộ 10 phút của widget vẫn chỉ là điểm + lịch.

## Giới hạn & điều cần biết

- **Đã live-verify với tài khoản UTH thật (23/12/2026, 14:27–14:34):** clone thật **8 môn, 162 học liệu, 74 tệp local (363,4 MB), 39 bài tập, 31 quiz, 0 inbox**; snapshot 112.913 ký tự được lưu và còn sau reload; partial 1 cảnh báo (1 tệp 85 MB vượt hạn mức). Ngoài live, các luồng vẫn có kiểm thử offline bằng fixture/demo + unit test (106) + E2E web (88 assertion). QA report đang cập nhật mục live; tài liệu này ghi nhận theo log chạy live của root. UTH đổi giao diện Moodle/SSO hoặc bảo trì → app báo lỗi/partial và giữ dữ liệu cũ thay vì ghi đè bừa.
- **Giới hạn dữ liệu do UTH không mở web service:** `core_course_get_contents`, `mod_assign_*`, `mod_quiz_*`, `mod_forum_*` trả `servicenotavailable`, nên app dùng `core_courseformat_get_state` + scrape HTML. Từ **0.3.1**, quiz đã lấy thêm attempts/điểm/thời lượng từ `/mod/quiz/view.php`; **vẫn chưa có** `description`/`attachments` của assignment; inbox chỉ có nếu diễn đàn có thảo luận (live: 4 diễn đàn 0 thảo luận, notifications rỗng → 0 mục), không có body/replies; **Page** lấy text từ `.box.generalbox`/`.activity-description`, còn **Book/lesson/h5p…** chỉ metadata/link; `modifiedAt` không có cho hầu hết mục (file dùng `downloadedAt`, page có “Sửa đổi lần cuối” nếu có); module `url` chỉ metadata + link UTH (không lưu đích ngoài). Live: 3/4 folder có tệp (11 tệp con; 1 folder 0 tệp), 8/10 page có nội dung (2 rỗng).
- **Clone v3 chỉ đọc; không thay bạn làm bài.** Không có luồng nộp bài, làm quiz, gửi tin hay đánh dấu đã đọc trên UTH. **Không xem đề/đáp án quiz** — 0.3.1 đọc metadata + bảng lượt làm/điểm từ trang quiz, không có nội dung câu hỏi. **Book/lesson/h5p** chỉ metadata/link. Clone **không tự chạy nền** — chỉ khi bấm đồng bộ học liệu, cần app desktop đang chạy.
- **Tải tệp có giới hạn:** tối đa **80 MB/tệp**, **700 MB/tổng**, 4 tải song song; quá giới hạn hoặc tải lỗi → tệp bị bỏ, vẫn giữ metadata UTH và ghi cảnh báo (`skippedFiles`/`errors`); live: 75 tệp cần tải → 74 lưu, 1 tệp **85 MB** “Giáo trình KTCT Mác - Lênin” bị bỏ → partial 1 warning. Phản hồi HTML login giữa chừng được coi là hết phiên, không ghi đè tệp thật. **Phiên UTH rất ngắn (~60 giây):** nếu `need-login` giữa chừng, main tự đăng nhập lại bằng tài khoản đã lưu và thử lại **tối đa 3 lần**; sau đó vẫn lỗi → báo `need-login`. UTH bảo trì/Cloudflare → lỗi toàn bộ hoặc `partial`; **kho cũ được giữ** (lỗi toàn bộ: không cập nhật `library`; partial: `mergeLearningLibrary` giữ phần nguồn/môn lỗi + `localPath` cũ). Kiểm tra dung lượng trong **Trung tâm đồng bộ**.
- **Mở tệp local phụ thuộc desktop + hệ điều hành:** nút **Mở bản local** gọi OS mở tệp bằng ứng dụng mặc định; cần app desktop và máy có ứng dụng đọc được định dạng đó. Nếu tệp đã bị xoá/di chuyển hoặc không có `localPath`, app báo không tìm thấy. App **không giải nén ZIP**, không mở sẵn PDF nội bộ và không mã hoá tệp đã tải.
- **Dữ liệu v3 & “Khôi phục dữ liệu mẫu”:** thao tác này thay snapshot bằng bộ demo (kể cả học liệu/ghi chú/phiên tập trung minh hoạ) nhưng hiện **không xoá** các tệp đã tải trong `userData/uth-materials/`, checklist bài tập (`dudu.assignmentChecks.v1`), lịch sử/đánh giá ôn tập (`dudu.reviewHistory.v1`, `dudu.reviewRatings.v1`) hay phiên tập trung đang dở (`sessionStorage['dudu.focus.active.v1']`). Muốn xoá tệp đã tải: thoát app rồi xoá thư mục `userData/uth-materials/`; xem [PRIVACY.md](docs/PRIVACY.md).
- **Ghi chú & thẻ ôn:** “Tạo thẻ từ đoạn chọn” bật `review` cho **cả ghi chú**; thẻ hiện là tiêu đề + toàn bộ nội dung, không tách riêng đoạn bôi đen. Ghi chú chưa có UI sửa `tags` (giữ nguyên tags cũ nếu có). Cảnh báo thay đổi chưa lưu chỉ khi chuyển ghi chú/tạo mới — **không** chặn đóng app/đổi route; nhớ `Ctrl S`. Thẻ ôn/lịch sử ôn **không** cộng vào `studyLog` và không nằm trong JSON xuất.
- **Checklist bài tập:** 3 gợi ý cố định, chỉ tick/bỏ tick/“Đánh dấu đã xong”; không thêm/xoá/sửa mục. Lưu riêng `localStorage['dudu.assignmentChecks.v1']`, không nằm trong snapshot/JSON xuất, không ghi ngược UTH — trạng thái nộp/điểm vẫn lấy từ UTH.
- **Tập trung:** phiên đang chạy/chờ lưu trong `sessionStorage['dudu.focus.active.v1']` — giữ khi đổi màn hoặc F5 **trong cùng cửa sổ dashboard**, mất khi đóng dashboard/thoát app (phiên chưa kết thúc không được ghi). Không có nhắc nền, không phản chiếu lên widget (11C là concept); phút ghi vào `studyLog` ngày kết thúc. Kết thúc sớm < 1 phút không ghi; từ 1 phút ghi làm tròn phút thực.
- **Màn v3 chưa có trong concept/app:** Lịch & deadline, Điểm số, Hồ sơ (Cài đặt) **vẫn là màn v2**; widget vẫn v2; mobile chỉ responsive cơ bản (bottom nav), chưa có các màn chuyên sâu 12A–C. Trung tâm đồng bộ chưa có huỷ giữa chừng/retry riêng từng nguồn.
- **Không xem lại được đáp án/bài review.** UTH khoá phần review; app chỉ đọc bảng điểm tổng hợp.
- **Tín chỉ vẫn là ước tính cho tới khi bạn sửa.** Moodle không trả tín chỉ thật → app tạm 1 TC/môn, đánh dấu `creditsEstimated=true` (“ước tính”/`*`). Sửa trong **Cài đặt → Tín chỉ môn học** (0–20 TC/môn, mục tiêu 1–200) sẽ đặt `creditsEstimated=false`; các lần đồng bộ sau giữ giá trị đã sửa. Lưu ý: lần đồng bộ thật **đầu tiên** từ snapshot minh hoạ sẽ lấy 1 TC/môn (tín chỉ sửa trên dữ liệu demo không được mang sang) — sửa lại sau lần đầu. Cảnh báo “tạm tính 1 tín chỉ” vẫn xuất hiện trong `warnings` mỗi lần sync.
- **Hồ sơ tên:** app cố gắng đọc tên/chữ viết tắt thật từ `/user/profile.php` (best-effort); không đọc được thì giữ tên trong snapshot (mặc định minh hoạ “Lê Thanh Tú”). **Không có UI đổi tên** — muốn tên khác hãy sửa `profile.name`/`profile.initials` trong JSON trước khi nhập.
- **Dữ liệu minh hoạ:** tên, điểm, lịch, deadline trong ảnh và demo là **minh hoạ** (học kỳ I 2026–2027, mốc 22/12/2026 21:44), trừ vài chi tiết KTCT ghi trong `src/data/demo.ts`. Không nhắc deadline cho dữ liệu minh hoạ.
- **“Sức khoẻ học kỳ” chỉ là chỉ số tham khảo** (Dashboard có nhãn “tham khảo” + tooltip; sub kèm `x/y môn có điểm`), không phải điểm chính thức; **đã bỏ khỏi widget**. Khi chưa có GPA → `—`/“Chưa có điểm”. Công thức: `gpa10×10 + 2` nếu không có việc trễ, trừ `4` mỗi đầu điểm `missing`/task quá hạn.
- **“Kế hoạch kéo điểm”** giả định các đầu điểm còn lại 8.25/10; GPA Planner chỉ mô phỏng, không phải cam kết. **GPA thang 4** chỉ tham khảo, không phải quy chế UTH.
- **“Tối nay học gì?” là gợi ý.** Ước lượng thời lượng thô (điểm yếu 25′, bài nhóm/báo cáo 50′, thi/kiểm tra 40′, mặc định 30′); mặc định 90 phút → demo 50′ deadline + 25′ ôn điểm yếu + 15′ dự phòng; chọn 30 phút → chỉ nhận 25′ và ghi rõ **“làm trước một phần”**, phần còn lại (25′) thành mục **“… — phần còn lại”** trong **Việc nên dời** cùng mọi việc sau (không còn “vừa đủ” ảo). Kế hoạch tính lại theo thời điểm mở trang; không lưu vào snapshot; việc đã **Hoãn/Xong** không được đưa vào.
- **Quick actions chỉ ảnh hưởng việc ưu tiên, không sửa điểm UTH.** “Xong” với đầu điểm chỉ ẩn khỏi nhắc (không đánh dấu đã chấm/đã nộp); với task (tự thêm hoặc UTH trùng `taskId`) thì đặt `completed=true` — việc đó cũng chuyển sang tab **Đã xong**. “Hoãn 1h” ẩn việc 1 giờ (vẫn hiện trong Lịch). Cả hai bị lọc bỏ khi lần đồng bộ sau không còn việc tương ứng; **Hoàn tác** chỉ trả lại đúng `handled`/`snoozed`/`task.completed` của việc vừa thao tác (không ghi đè thay đổi khác trong lúc toast mở).
- **GPA Planner lưu riêng:** `localStorage['dudu.planner.v1']`, không nằm trong JSON xuất; “Khôi phục dữ liệu mẫu” xoá kịch bản GPA + mốc nhắc rồi thay snapshot bằng demo, **đặt `dudu.demoPinned.v1=1` để tạm dừng tự đồng bộ nền** cho tới khi bạn chủ động **Đồng bộ UTH** (giữ phiên/tài khoản UTH, vị trí widget). Nút “Khôi phục dữ liệu mẫu” ở màn lỗi (ErrorBoundary) **cũng đặt cờ này** (xoá snapshot/planner/notified + pin rồi tải lại).
- **Lần đồng bộ thật đầu tiên xoá `studyLog` demo** (kể cả phút tự ghi khi còn demo) **và xoá `library`, `notes`, `libraryMarks`, `focusSessions` demo** để không trộn với dữ liệu thật; các lần sau giữ nhật ký/ghi chú/đánh dấu/phiên. Deadline tự thêm và dấu `completed` của việc UTH trùng id được giữ. File đã tải trong `userData/uth-materials/` không bị xoá bởi bước này.
- **Nhắc deadline cần app đang chạy + dữ liệu thật (`source === 'uth'`) + bật Nhắc deadline.** Kiểm tra 60 giây/lần; chỉ `urgent` có `dueAt`, không phải điểm yếu; lọc 12 giờ trước rồi mới lấy tối đa 3 việc; bấm thông báo mở Lịch. Sau **Đăng xuất UTH** snapshot vẫn mang cờ `uth` tới lần sync sau nên có thể còn nhắc dữ liệu cũ.
- **Tự đồng bộ nền chỉ chạy khi app mở** (widget còn sống) và trong Electron; lần đầu sau ~1,2 giây, sau đó 10 phút/lần. Tự đồng bộ **tạm dừng** khi đã báo cần đăng nhập (chờ bạn bấm Đăng nhập UTH), khi tự đăng nhập bằng credential cũ thất bại (`autoLoginFailed`), hoặc khi dữ liệu demo vừa được “ghim” bằng Khôi phục dữ liệu mẫu (chờ bạn bấm Đồng bộ UTH; đồng bộ tay thành công sẽ xoá cờ). Tắt app → không đồng bộ, không nhắc. Đóng dashboard không thoát app.
- **Widget:** mặc định sát trái, giữa dọc màn hình chính; chỉ lưu một anchor (`island-window.json` trong `userData`; đổi theo `--user-data-dir`), không phải mỗi màn hình một vị trí; màn hình đổi → có thể về mặc định. `Alt+Shift+D` có thể bị app khác chiếm (tray ghi “đang bị chiếm”).
- **Lưu mật khẩu bằng DPAPI:** chỉ an toàn trong phạm vi tài khoản Windows của bạn; ai dùng được phiên Windows đó có thể đọc/giải mã. Nếu chọn Ghi nhớ, mật khẩu nằm trên đĩa (đã mã hoá) — máy dùng chung hãy **Đăng xuất UTH** hoặc bỏ Ghi nhớ. Không có UI xem/xoá riêng từng mục ngoài Đăng xuất & Cài đặt.
- **Chưa hỗ trợ nhiều tài khoản/học kỳ:** một tài khoản đã lưu, một partition `persist:uth`, một snapshot.
- **Nền tảng & phân phối:** Windows x64; macOS/Linux chưa kiểm thử; bản portable chưa ký số, chưa có auto-update. `package:win` đọc `version` từ `package.json`, tạo thư mục portable trong `release/` (gitignore), không tạo installer cài đặt; bản **0.3.0 (Learning Hub)** portable tại `release/DuDu × UTH-win32-x64/` — bản 02:38 ngày 23/12 **chưa gồm crawler HTML/state mới** (live 14:27); sẽ được đóng gói lại sau khi chốt (`npm run build && npm run package:win`).
- **Chưa có E2E cho vỏ Electron/DPAPI/UTH live.** `npm run test:e2e` kiểm thử bundle web dashboard + preview widget (**88 assertion**, gồm v3: Học liệu, Bài tập + checklist, Ôn tập, Ghi chú, Tập trung — kể cả tạm dừng rồi F5 khôi phục đúng đồng hồ, Thông báo, Trung tâm đồng bộ, Ctrl K tìm học liệu/quiz/ghi chú; bền theo ngày); không tự động hoá Electron, tray, vị trí kéo, DPAPI, đăng nhập UTH thật hay clone thật. Clone thật đã được root chạy tay ngày 23/12 (14:27–14:34), **không** phải một phần của E2E tự động; các phần vỏ Electron/DPAPI vẫn cần kiểm thử thủ công.
- **Bản web chỉ để xem thử:** không đăng nhập/đồng bộ/clone được; form tài khoản ẩn; bấm đồng bộ học liệu mở hướng dẫn dùng app desktop.
- **QA v3 (23/12/2026): 0 P0, 0 P1, 0 P2** — 2 P1 Moodle (điểm bài tập dạng object, discussion ID/unread) đã sửa & QA re-check; 9 P2 đã sửa/re-check; P2-10 (`aria-current` mobile nav) sửa nốt lúc 02:37. Chi tiết, repro và lịch sử ở [docs/QA_REPORT.md](docs/QA_REPORT.md) (QA cập nhật nốt mục P2-10 fixed). **Live UTH đã chạy thật thành công lúc 14:27–14:34 ngày 23/12/2026** (root xác nhận; QA report đang cập nhật mục live). Tài liệu này không thay thế QA report.

## Bảo mật & quyền riêng tư

- **Local-first:** snapshot, kịch bản GPA, mốc nhắc, vị trí widget, tài khoản đã lưu (mã hoá), phiên UTH, **kho học liệu clone + tệp đã tải (`userData/uth-materials/`)**, ghi chú, đánh dấu đọc/ghim/`inboxRead`, checklist, lịch sử/đánh giá ôn và phiên tập trung nằm trên máy bạn. Không server dự án, không analytics/telemetry/quảng cáo.
- **Dữ liệu v3 là cục bộ:** ghi chú (`snapshot.notes`), đánh dấu (`snapshot.libraryMarks`), phiên tập trung (`snapshot.focusSessions` + `studyLog`) nằm trong snapshot; checklist (`dudu.assignmentChecks.v1`), lịch sử/đánh giá ôn (`dudu.reviewHistory.v1`, `dudu.reviewRatings.v1`) nằm trong `localStorage`; phiên đang chạy ở `sessionStorage['dudu.focus.active.v1']`. Không gửi/ghi ngược UTH; **Đăng xuất UTH không xoá** các dữ liệu này.
- **Tệp học liệu đã tải:** nằm trong `userData/uth-materials/<courseId>/<materialId>/<tên an toàn>` (clone live không tạo đính kèm bài tập; tối đa 80 MB/tệp, 700 MB/tổng); **không mã hoá**, mở qua ứng dụng mặc định của OS bằng `shell.openPath`, không upload. **Đăng xuất UTH / “Khôi phục dữ liệu mẫu” không xoá tệp đã tải** — muốn xoá, thoát app rồi xoá thư mục `userData/uth-materials/` (xem bảng ở PRIVACY).
- **Tài khoản UTH tuỳ chọn, mã hoá DPAPI:** chỉ lưu khi tick **Ghi nhớ**; file `uth-account.bin` được `safeStorage` mã hoá theo tài khoản Windows, quyền `0600`, **không** nằm trong snapshot/JSON, **không** gửi đi đâu khác ngoài `courses.ut.edu.vn`; xoá khi **Đăng xuất UTH** hoặc khi đăng nhập lại mà bỏ tick Ghi nhớ. Không chọn Ghi nhớ → mật khẩu không được lưu.
- **Phiên UTH** (cookie/cache) do Chromium giữ trong partition `persist:uth` để không phải đăng nhập lại; Đăng xuất UTH xoá partition + tài khoản đã lưu.
- **Mạng chủ yếu tới UTH:** đăng nhập, `/my/courses.php`, `/lib/ajax/service.php`, `/grade/report/user/index.php`, `/user/profile.php`; từ v3 clone thêm AJAX `core_courseformat_get_state` (state course index) và **scrape HTML** `/mod/assign/index.php`, `/mod/quiz/index.php`, `/mod/forum/index.php`, `/mod/forum/view.php`, `/mod/page/view.php`, `/mod/folder/view.php`; tải tệp qua `/mod/resource/view.php` (redirect tới `pluginfile.php`) và link `pluginfile.php` của folder. Các web service `core_course_get_contents`, `mod_assign_*`, `mod_quiz_*`, `mod_forum_*` **không mở** trên UTH (`servicenotavailable`) — code AJAX cũ (`syncLearningViaMoodleAjax`) còn nhưng không dùng. Tự đồng bộ 10 phút chỉ điểm/lịch; clone học liệu chỉ khi bấm. Không kiểm tra cập nhật. `dudu:open-external` chỉ mở URL `https://courses.ut.edu.vn/...`; link học liệu `target="_blank"` (kể cả `externalUrl` nếu có từ demo/nhập JSON) mở bằng **trình duyệt hệ thống**, app không tải nội dung đó.
- **Renderer cô lập:** `contextIsolation`, `sandbox`, không Node; preload whitelist; CSP `script-src 'self'`; chặn điều hướng ngoài `dudu://app`; cửa sổ đăng nhập UTH không preload/Node. `dudu:learning:open-local` chỉ nhận đường dẫn tương đối, `resolve` và kiểm tra vẫn nằm trong `userData/uth-materials/` trước khi mở; không cho renderer mở đường dẫn tuỳ ý.
- **Không mã hoá snapshot / JSON xuất:** snapshot là JSON đọc được trong `userData`; JSON xuất chứa dữ liệu học tập + hồ sơ + **dữ liệu v3** (`library` metadata kèm mô tả/URL/nội dung thông báo đã clone, `notes`, `libraryMarks`, `focusSessions`, `studyLog`) nhưng **không** chứa mật khẩu, cookie, tài khoản đã lưu, **bản thân tệp đã tải**, checklist, lịch sử/đánh giá ôn hay phiên đang chạy. File **không mã hoá** — cẩn thận khi chia sẻ. Tài khoản đã lưu chỉ được mã hoá bởi OS (DPAPI), không nằm trong snapshot.
- **Giới hạn DPAPI:** bảo vệ gắn với tài khoản Windows; ai truy cập được phiên Windows/userData có thể giải mã. Máy dùng chung: đăng xuất UTH trước khi rời đi.

Chi tiết đầy đủ (dữ liệu nào được đọc/lưu ở đâu, DPAPI, cookie, xoá thế nào, rủi ro): **[docs/PRIVACY.md](docs/PRIVACY.md)**.

## Kiểm thử & CI

```bash
npm run typecheck    # tsc --noEmit (src, electron, tests, vite.config.ts)
npm test             # Vitest + jsdom — 106 test / 5 file
npm run build        # typecheck + Vite build dashboard/widget + esbuild main/preload
npm run test:e2e     # Playwright + Chrome headless — 88 assertion trên bundle dist/
npm run screenshots  # Chụp ảnh docs/screenshots/01…20 (cần Chrome/CHROME_PATH)
```

- **Unit test** (`tests/`): `analytics.test.ts` (27 — GPA, sức khoẻ, ưu tiên, nhịp học, streak, kế hoạch điểm, lọc theo môn), `storage.test.ts` (13 — `isSnapshot` gồm ngày, `mergeUthPayload` giữ task/completed/nhật ký), `uthParser.test.ts` (29 — bảng điểm Moodle, tên môn, link, lịch, bỏ `open`, quá hạn không `missing`), `v2.test.ts` (20 — thứ tự ưu tiên 24h vs quá hạn; merge một phần giữ dữ liệu cũ/credits; last-known-good task & `dueAt` kể cả `calendarOk=true`; môn rỗng không tính `coursesUpdated`; đầu điểm vừa chấm bỏ task trùng tên; **merge cùng payload lần hai giữ `sync.changes`**; `buildSyncChanges` không báo hạn khi vừa chấm + điểm giảm dùng “xuống”; `buildTonightPlan` 90′/30′/dismissed + deferred phần còn lại; `isSnapshot` sync/attention; bỏ tín chỉ 0; `getWeakestLowAssessments` gộp nhiều đầu điểm yếu cùng môn; parser gắn `dueAt` cho đầu điểm đã chấm nhưng giữ `graded`), **`learning.test.ts` (17 — fixture kho học liệu demo, `isSnapshot` v3, counts/Continue/Review/Inbox, helper bài tập–quiz, `mergeLearningLibrary` giữ nguồn/môn lỗi + `localPath` kể cả tệp con thư mục/tệp đính kèm, `mergeUthPayload` xoá dữ liệu demo khi sang thật)**.
- **E2E smoke** (`scripts/e2e-smoke.mjs`): Vite preview từ `dist/`, Chrome headless; **88 assertion**: KPI, ghi 25 phút (bền theo ngày), lọc môn, kế hoạch kéo điểm, thêm deadline, Planner, tìm nhanh, xuất JSON, khôi phục mẫu, modal bản web, **widget Hoãn 1h / Xong / Hoàn tác**, **Tối nay học gì** (50+25+15; 30′ → 25′ “làm trước một phần”); **v3:** Học liệu (tìm/lọc, đánh dấu đã đọc, thư mục 3 tệp con), Bài tập (checklist riêng), Ôn tập (lật thẻ → kết quả), Ghi chú (tạo → reload còn), Tập trung (chạy, tạm dừng → **F5 khôi phục, giữ nguyên đồng hồ**), Thông báo (đã đọc, mark-all), Trung tâm đồng bộ (6 nguồn, modal bản web), Ctrl K tìm học liệu/quiz/ghi chú. Cần Chrome/`CHROME_PATH`. Không kiểm thử Electron/DPAPI/UTH live/clone thật. **Live clone đã chạy tay 14:27–14:34 ngày 23/12** (xem Giới hạn).
- **Kiểm chứng hiện tại (v3, 23/12/2026):** `npx tsc --noEmit` pass; `npm test` **106/106** (5 file: 27 + 13 + 29 + 20 + 17); `npm run test:e2e` **88/88**; `npm run build` OK; `npm run screenshots` tạo 01…20; package **0.3.0** portable tại `release/DuDu × UTH-win32-x64/` (bản cuối đóng gói 14:39 sau crawler HTML/state & serialization sync). **Live UTH đã pass 14:27–14:34 ngày 23/12/2026** — xem chi tiết ở Giới hạn.
- **QA v3** ([docs/QA_REPORT.md](docs/QA_REPORT.md)): **0 P0, 0 P1, 0 P2** — 2 P1 Moodle đã sửa & QA re-check, 9 P2 đã sửa/re-check, P2-10 (`aria-current` mobile nav) sửa nốt 02:37. QA cập nhật nốt mục P2-10 fixed; **live UTH đã chạy thật 14:27–14:34 ngày 23/12** (QA report đang cập nhật mục live).
- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): `ubuntu-latest`, Node **22 & 24**; `npm ci` → `npx tsc --noEmit` → `npm test` → `npm run build` → `npm run test:e2e`; upload `dist/` + `dist-electron/` từ Node 24 (14 ngày). CI không chạy `npm start`/`package:win`.

**Kiểm thử thủ công khi có tài khoản UTH:** `npm start` → kéo widget / khởi động lại kiểm tra nhớ vị trí → mở rộng → **Hoãn 1h** → **Hoàn tác** → **Xong** → **Tối nay học gì?** đổi 30/60/90/120 → **Cài đặt** sửa tín chỉ → nhập tài khoản + Ghi nhớ → đối chiếu bảng điểm → kiểm tra “Có gì mới”/“Đồng bộ một phần”/KPI **Môn có điểm yếu** → **Trung tâm đồng bộ → Đồng bộ học liệu** → đối chiếu số học liệu/bài tập/quiz/thông báo, mở thử một tệp local, mở UTH, lưu ghi chú + thẻ ôn, chạy thử Pomodoro, đánh dấu đã đọc; ngắt mạng giữa chừng để xem `partial`/giữ dữ liệu cũ → Đăng xuất → xác nhận không còn `uth-account.bin`/phiên (file đã tải vẫn còn — xoá tay nếu muốn).

## Đóng góp & lời cảm ơn

- **Thiết kế Figma v2 & v2.1:** [Codex](https://openai.com/codex/) cùng vẽ nhận diện **DuDu × UTH** và các frame v2 trong [Figma](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=20-105); bàn giao tại [docs/design/DESIGN_NOTES_V2.md](docs/design/DESIGN_NOTES_V2.md). Bộ frame **v2.1** khớp bản triển khai (widget gọn/chi tiết, Tối nay, Tổng quan) nằm ở [docs/design/figma/v2-impl](docs/design/figma/v2-impl). Cảm ơn vì những buổi “kéo thước” kiên nhẫn!
- **Thiết kế Figma v3 — Learning Hub:** page [DuDu × UTH · v3 Learning Hub](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=41-105) với **23 frame**; ảnh bàn giao + node ID tại [docs/design/figma/v3/README.md](docs/design/figma/v3/README.md), ghi chú thiết kế tại [DESIGN_NOTES_V3.md](docs/design/DESIGN_NOTES_V3.md). Phạm vi triển khai và khác biệt concept ghi ở mục **Thiết kế & cảm hứng**.
- **Tác giả & triển khai:** Lê Thanh Tú (UTH).
- **Cảm hứng:** widget nổi desktop, ảnh tham khảo [Pinterest](docs/design/reference-pinterest.webp) người dùng gửi; sổ học tập giấy ấm.
- **Công nghệ:** Electron, React, Vite, TypeScript, esbuild, Vitest, Playwright, linkedom, Lucide, Fontsource.

Muốn đóng góp? Fork repo, tạo nhánh, giữ dữ liệu minh hoạ (đừng commit ảnh/JSON có dữ liệu cá nhân thật hay `uth-account.bin`/cookie), chạy `npm run typecheck && npm test && npm run build && npm run test:e2e` rồi mở pull request.

> DuDu × UTH là dự án học tập cá nhân, **không liên kết chính thức** với Trường Đại học Giao thông Vận tải TP.HCM (UTH). Hãy dùng tài khoản của chính bạn, tôn trọng quy định của nhà trường và không lạm dụng việc đọc dữ liệu UTH.

**Giấy phép:** MIT © 2026 Lê Thanh Tú — xem [LICENSE](LICENSE).

<p align="center"><sub>Học có kế hoạch, đỡ lo hơn. Chúc bạn một học kỳ nhẹ nhàng 🌿</sub></p>
