<div align="center">

# 🌱 DuDu x UTH

**Widget học tập nổi cho sinh viên UTH — sống bên trái desktop, không cần mở tab.**

Nhìn một lần là biết GPA, môn nào cần cứu, deadline nào sắp tới và cần thêm bao nhiêu điểm để chạm mục tiêu.

[![CI](https://github.com/ThanhTu149/UTH_DuDu_XueXi/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ThanhTu149/UTH_DuDu_XueXi/actions/workflows/ci.yml)
[![Electron](https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React 19](https://img.shields.io/badge/React-19-2D4FDF?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933?logo=nodedotjs&logoColor=white)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-2D4FDF.svg)](LICENSE)

[GitHub](https://github.com/ThanhTu149/UTH_DuDu_XueXi) · [Figma](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion) · [Kiến trúc](docs/ARCHITECTURE.md) · [Quyền riêng tư](docs/PRIVACY.md)

</div>

---

<p align="center">
  <img src="docs/screenshots/09-island-collapsed.png" alt="Widget DuDu x UTH — gọn 360 × 360: sức khoẻ học kỳ, GPA, deadline gần nhất" width="380" />
  <br />
  <sub><strong>Widget gọn — 360 × 360.</strong> Sức khoẻ học kỳ, GPA, deadline gần nhất và hai thao tác chính.</sub>
  <br /><br />
  <img src="docs/screenshots/10-island-expanded.png" alt="Widget DuDu x UTH — chi tiết 480 × 480: 4 KPI, việc ưu tiên, radar điểm, nhịp tuần" width="430" />
  <br />
  <sub><strong>Widget chi tiết — 480 × 480.</strong> Bốn KPI, việc cần xử lý ngay, radar điểm số và nhịp học tuần.</sub>
  <br />
  <sub><em>Ảnh chụp ở chế độ preview nền trong suốt: 400 × 400 và 520 × 520; widget thật là 360 × 360 và 480 × 480.</em></sub>
</p>

## Vì sao có DuDu x UTH?

Giữa kỳ có 6 môn, mỗi môn một bảng trọng số, một rừng deadline và một câu hỏi duy nhất: **“Mình đang ở đâu và cần làm gì tiếp theo?”**

**DuDu x UTH** trả lời câu hỏi đó ngay trên desktop, không cần mở trình duyệt hay tab nào:

- **Widget vuông luôn nổi** ở sát mép trái màn hình — gọn chỉ 360 × 360 đã đủ sức khoẻ học kỳ, GPA, deadline gần nhất và chuỗi học; bấm mở rộng thành 480 × 480 để xem 4 KPI, việc ưu tiên, radar điểm và nhịp tuần. Kéo bằng thanh trên để đặt chỗ bạn thích — app nhớ vị trí đó cho lần sau.
- **Một cửa sổ dashboard đầy đủ** khi cần nhìn sâu: Tổng quan, Môn học, Chi tiết môn + kế hoạch kéo điểm, Điểm số, Lịch & deadline, Mục tiêu GPA, Cài đặt.
- **Đăng nhập UTH ngay trong app** — cửa sổ UTH quen thuộc mở ra để bạn đăng nhập; xong app tự đồng bộ điểm, trọng số và deadline.
- **Local-first** — dữ liệu nằm trên máy bạn. Không tài khoản riêng, không máy chủ, không quảng cáo, không analytics.

Lần đầu mở app, bạn sẽ thấy **dữ liệu minh hoạ** (sức khoẻ 86, GPA 8.4, 6 môn…). Đăng nhập UTH để thay bằng dữ liệu thật của bạn.

## Tính năng chính

### Widget vuông & desktop

| Tính năng | Bạn làm được gì |
| --- | --- |
| **Widget gọn — 360 × 360** | Header (logo, tên, học kỳ, chip nguồn **Dữ liệu minh hoạ / Đã đồng bộ**, grip kéo, nút mở rộng); hai thẻ **Sức khoẻ HK** (vòng 86/100) và **GPA dự kiến** (8.4/10, chênh so với mục tiêu); thẻ **deadline gần nhất** (nhãn Gấp/Cao/Chú ý · “Còn 3 giờ” · tên việc · môn — bấm để mở đúng màn hình); hai stat **Cần chú ý** và **Chuỗi học**; hai nút **Đăng nhập / Đồng bộ UTH** và **Bảng điều khiển**. |
| **Widget chi tiết — 480 × 480** | Header + hero **Sức khoẻ học kỳ** / **GPA dự kiến**; 4 KPI **Tín chỉ · Cần chú ý · Chuỗi học · Dưới ngưỡng**; **Cần xử lý ngay** (tối đa 3 việc); **Radar điểm số** (tối đa 2 đầu điểm có trọng số dưới ngưỡng) và **Nhịp tuần này** (biểu đồ 7 ngày, tổng tuần / mục tiêu); footer **Đăng nhập / Đồng bộ UTH** + **Mở bảng điều khiển**. `Esc` hoặc nút thu gọn để quay về 360 × 360. |
| **Kéo, nhớ vị trí & luôn nổi** | Mặc định neo sát trái, giữa theo chiều dọc (`x = workArea.x + 24`); kéo bằng vùng header (icon grip) — vị trí được ghi vào `island-window.json` trong thư mục dữ liệu app và khôi phục lần sau. Mở rộng/thu gọn giữ mép trái & tâm dọc, animation bounds ~220 ms, luôn kẹp trong vùng làm việc của màn hình. Luôn nổi trên cửa sổ khác (kể cả toàn màn hình), hiện trên mọi workspace, không hiện trên taskbar. |
| **Nhường chỗ khi làm việc** | Mở **Bảng điều khiển** hoặc cửa sổ **Đăng nhập UTH** → widget thu gọn và tạm ẩn; đóng cửa sổ đó (khi không còn dashboard/login nào mở) → widget hiện lại. `Alt+Shift+D` hoặc menu tray khi widget đang ẩn sẽ hiện nó lên. Lệnh **Đồng bộ UTH** từ tray: dashboard đang mở thì dashboard nhận lệnh; nếu không, widget hiện lên và xử lý. |
| **Tray & phím tắt** | `Alt+Shift+D` hoặc menu khay hệ thống: mở/thu gọn widget, **đưa widget về bên trái màn hình**, mở bảng điều khiển, đồng bộ UTH, thoát app. Nếu phím tắt bị app khác chiếm, mục phím tắt trong tray ghi “(đang bị chiếm)”; vẫn dùng tray được. Nháy đúp icon khay để mở dashboard. Chỉ cho phép một phiên app chạy; mở lại app sẽ focus dashboard/cửa sổ đăng nhập/widget đang có. |
| **Nhắc deadline** | Khi app đang chạy **và** dữ liệu là thật (`source === 'uth'`), mỗi 60 giây kiểm tra việc gấp (quá hạn hoặc còn ≤ 24 giờ), gửi **thông báo desktop** tối đa 3 việc mỗi lượt, không lặp lại trong 12 giờ; bấm thông báo mở lịch. Bật/tắt trong **Cài đặt → Nhắc deadline**. Dữ liệu minh hoạ không bao giờ bắn thông báo. |
| **Đăng nhập / Đăng xuất UTH** | Mở cửa sổ UTH để đăng nhập bằng tài khoản của bạn; app tự phát hiện đăng nhập thành công và tự đồng bộ. **Cài đặt** có nút **Đăng xuất UTH** để xoá phiên khỏi app (không xoá snapshot). |

### Dashboard đầy đủ

| Màn hình | Bạn làm được gì |
| --- | --- |
| **Tổng quan** | Sức khoẻ học kỳ, GPA dự kiến so với mục tiêu, tín chỉ tích luỹ, số việc cần chú ý; “Cần xử lý ngay” (tối đa 3 việc); lưới 6 môn học; **Radar điểm số**; nhịp học tuần này + chuỗi ngày học; nút **+ Ghi 25 phút**; lối tắt sang GPA Planner. |
| **Môn học** | Tìm theo tên môn / mã lớp / giảng viên; lọc trạng thái **Ổn · Theo dõi · Nguy cơ · Chưa có điểm**; xem điểm hiện tại, tiến độ trọng số và đầu điểm sắp tới. |
| **Chi tiết môn** | Bảng đầy đủ đầu điểm (loại, trọng số, điểm /10, trạng thái, ghi chú); tóm tắt trọng số đã có / còn lại; **Kế hoạch kéo điểm**: chọn mốc B+ · 7.5, A− · 8.0, A · 8.5, kéo thanh trượt cho đầu điểm sắp tới và xem mức cần đạt / điểm dự kiến; lịch sắp tới của môn. |
| **Điểm số** | KPI GPA, số đầu điểm dưới ngưỡng, đã chấm / chưa có điểm; danh sách “Cần cải thiện”; bảng tất cả đầu điểm có lọc **Tất cả · Dưới ngưỡng · Đã chấm · Chưa có điểm**; giải thích ngưỡng cảnh báo. |
| **Lịch & deadline** | Dải 7 ngày trong tuần; danh sách **Sắp tới · Quá hạn · Tất cả · Đã xong**; gom deadline từ đầu điểm, lịch UTH và việc tự thêm; **Thêm deadline** (tiêu đề, môn, hạn nộp, ghi chú); tick hoàn thành việc → chuyển sang tab **Đã xong**, tick lại để mở (toast báo “Đã đánh dấu xong việc này.” / “Đã mở lại việc này.”). |
| **Mục tiêu GPA** (GPA Planner) | Kéo thanh trượt 0–10 cho từng môn (bước 0.1), chọn mốc kịch bản 8.0 / 8.5 / 8.9; xem GPA dự kiến, khoảng cách tới mục tiêu, mức tăng so với hiện tại; **Lưu kịch bản** trên thiết bị và **Đặt làm mục tiêu** học kỳ; gợi ý môn nhiều tín chỉ nhất. |
| **Cài đặt** | GPA mong muốn, mục tiêu giờ học mỗi tuần, ngưỡng cảnh báo điểm (6.5–9.0), bật/tắt nhắc deadline; **Kết nối UTH**: Đăng nhập UTH · Đồng bộ UTH · Đăng xuất UTH, trạng thái lần đồng bộ gần nhất và cảnh báo; **Xuất JSON / Nhập JSON**; khôi phục dữ liệu mẫu. |
| **Tìm nhanh** | `Ctrl K` / `⌘ K` để tìm môn, đầu điểm, deadline; `Enter` mở kết quả đầu tiên; tìm không dấu vẫn khớp. |
| **Responsive** | Cửa sổ dashboard có bố cục sidebar; màn nhỏ dùng bottom navigation và lưới KPI 2 cột. |

> **Mẹo:** đầu điểm chưa chấm hiển thị dấu `—`, không bị coi là 0 điểm. Trạng thái môn suy ra từ ngưỡng cảnh báo trong Cài đặt: có đầu điểm “Chưa nộp” → **Nguy cơ**; dưới `ngưỡng − 0.2` → **Nguy cơ**; dưới `ngưỡng + 0.5` → **Theo dõi**; còn lại → **Ổn** (ngưỡng mặc định 8.0: nguy cơ < 7.8, theo dõi 7.8–8.4, ổn ≥ 8.5). **Quá hạn (chỉ suy từ thời gian) không bị coi là “Chưa nộp”** — app vẫn tạo việc gấp, hiện ở tab Quá hạn và ghi nhãn “Quá hạn chưa có điểm” ở bảng điểm/chi tiết môn. Radar / “Cần cải thiện” chỉ xét đầu điểm có **trọng số > 0**. Khi chưa có GPA nào, “Sức khoẻ học kỳ” hiển thị `—` / “Chưa có điểm” thay vì 0 (vòng sức khoẻ trên widget hiện `—`, bỏ `/100`, aria “Chưa có điểm để tính sức khoẻ học kỳ”).

## Ảnh chụp màn hình

Ảnh được tạo bằng `npm run screenshots` từ bản build giao diện (cùng bundle React chạy trong app; ảnh widget chụp ở chế độ preview nền trong suốt). Ảnh Figma gốc nằm trong [docs/design/figma](docs/design/figma).

![Tổng quan DuDu x UTH](docs/screenshots/01-dashboard.png)

| Môn học | Chi tiết môn & kế hoạch kéo điểm |
| --- | --- |
| ![Môn học](docs/screenshots/02-courses.png) | ![Chi tiết môn](docs/screenshots/03-course-detail.png) |
| **Điểm số** | **Lịch & deadline** |
| ![Điểm số](docs/screenshots/04-grades.png) | ![Lịch & deadline](docs/screenshots/05-calendar.png) |
| **Mục tiêu GPA** | **Cài đặt** |
| ![Mục tiêu GPA](docs/screenshots/06-gpa-planner.png) | ![Cài đặt](docs/screenshots/07-settings.png) |

<p align="center">
  <img src="docs/screenshots/08-mobile-dashboard.png" width="300" alt="Tổng quan trên màn hình nhỏ" />
  <br />
  <sub>Tổng quan trên màn hình nhỏ (390 × 844)</sub>
</p>

## Thiết kế & cảm hứng

Giao diện được vẽ trước trong Figma cùng **Codex**, rồi mới triển khai bằng React + Electron. Hướng hiện tại là **một khối vuông lớn bo tròn** nằm bên trái màn hình, lấy cảm hứng từ widget nổi trên desktop và [ảnh tham khảo người dùng gửi](docs/design/reference-pinterest.webp). Tinh thần thiết kế: **giấy ấm, mực chàm, xanh cobalt** cho dashboard; **vỏ obsidian, ánh mint – cobalt** cho widget — gần gũi như một cuốn sổ học tập, đủ bình tĩnh để không tạo áp lực, đủ rõ để hành động.

| Hạng mục | Giá trị |
| --- | --- |
| File thiết kế | [DuDu x UTH — Learning Companion (Figma)](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion) |
| Widget vuông (hiện hành) | [Gọn — 360 × 360](docs/design/figma/07-widget-square-compact.png) · [Chi tiết — 480 × 480](docs/design/figma/08-widget-square-detail.png) |
| Dashboard | [Tổng quan desktop](docs/design/figma/01-overview-desktop.png) · [Chi tiết môn](docs/design/figma/02-course-desktop.png) · [Tổng quan mobile](docs/design/figma/03-overview-mobile.png) · [GPA Planner](docs/design/figma/04-gpa-planner.png) |
| Phương án cũ (tham khảo) | [Dynamic Island thu gọn](docs/design/figma/05-island-collapsed.png) · [Dynamic Island mở rộng](docs/design/figma/06-island-expanded.png) — pill 420 px, không còn dùng trong app |
| Ảnh cảm hứng | [reference-pinterest.webp](docs/design/reference-pinterest.webp) — người dùng gửi |
| Tài liệu thiết kế | [DESIGN_NOTES.md](docs/design/DESIGN_NOTES.md) (bàn giao UI, gồm widget vuông) · [DESIGN_BRIEF.md](docs/design/DESIGN_BRIEF.md) (brief dashboard ban đầu, có ghi chú lịch sử) |
| Màu dashboard | Nền giấy `#F6F4EE`, chữ mực `#172033`, card trắng `#FFFFFF`, cobalt `#2D4FDF` / `#1E36A8`; mint `#16C7A4` (ổn), hổ phách `#FFAA2B` (để ý), san hô `#FF6B6B` (gấp). |
| Màu widget | Nền obsidian `#090B11` / vùng bắt sáng `#131A29`, thẻ `#121725`, viền cobalt nhạt; cobalt nút chính `#2B4CDA` → `#3E62F2`; ring mint `#2BE7BC` → xanh `#5A8DFF`; hổ phách cho hạn gần; bo góc 36 px (gọn) / 40 px (chi tiết), đệm alpha 6 px cho viền/bóng; chữ `#F2F5FC` / phụ `#AEBBD2`. |
| Chữ & icon | [Be Vietnam Pro](https://fonts.google.com/specimen/Be+Vietnam+Pro) + JetBrains Mono (số/nhãn nhỏ), đóng gói qua `@fontsource`; icon nét [Lucide](https://lucide.dev/). |
| Nguyên tắc | Thẻ bo tròn lớn, viền mảnh, bóng mềm; trạng thái luôn có nhãn chữ (không chỉ dựa vào màu); tôn trọng `prefers-reduced-motion`; focus rõ ràng; vùng kéo `-webkit-app-region: drag` ở header, nút `no-drag`; hover/transition ~150 ms. |

> Tất cả frame Figma 01–08 đều đã dùng thương hiệu **DuDu x UTH**. Ảnh trong `docs/screenshots/` là bản triển khai thực tế; một vài con số minh hoạ có thể lệch nhẹ giữa hai bản.
>
> **Về tên gọi:** mã nguồn vẫn dùng tên `island` cho widget (`src/island/`, `IslandApp.tsx`, `island.css`, `island.html`, `islandWin`, `dudu:island:*`) vì đây là tên lịch sử từ phương án Dynamic Island cũ. Sản phẩm hiện tại là **widget vuông bên trái**.

## Kiến trúc nhanh

```text
Electron main (Node)                              Electron renderer (Chromium, sandbox)
┌──────────────────────────────┐   IPC + preload  ┌────────────────────────────────────┐
│ dudu://app protocol · tray   │◀────────────────▶│ WidgetApp (island.html, React 19)   │
│ global shortcut · cửa sổ     │                  │ 360×360 ↔ 480×480, kéo & nhớ vị trí │
│ uth.ts (session persist:uth)│                  │ Dashboard (index.html, 7 màn hình)  │
│ syncInFlight · triggerSync   │                  │ window.dudu → contextBridge         │
│ island-window.json (vị trí)  │                  │ localStorage dùng chung origin      │
└──────────────┬───────────────┘                  └────────────────────────────────────┘
               │ fetch (phiên đăng nhập UTH)
               ▼
   courses.ut.edu.vn (Moodle)  ·  linkedom parse HTML
```

- **Electron 45 + React 19 + Vite + TypeScript strict**; không backend, không tài khoản riêng, không state manager.
- **Main process** lo “phần desktop”: cửa sổ widget vuông (360 × 360 / 480 × 480, neo trái, kéo được, nhớ vị trí), dashboard, cửa sổ đăng nhập UTH, tray, phím tắt toàn cục, protocol `dudu://app`, IPC, gộp lời gọi đồng bộ và toàn bộ việc gọi UTH.
- **Preload** phơi một API nhỏ qua `contextBridge` (`window.dudu`); renderer không có Node, `contextIsolation` + `sandbox` đều bật.
- **Widget và dashboard dùng chung origin `dudu://app`** → dùng chung `localStorage`, nên snapshot, kịch bản GPA và trạng thái được đồng bộ giữa hai cửa sổ.
- **Toàn bộ trạng thái là một `Snapshot`** (môn, đầu điểm, deadline, nhật ký học, cài đặt, hồ sơ); logic tính toán thuần nằm ở `src/lib/analytics.ts`; parser Moodle thuần ở `src/lib/uthParser.ts`. Vị trí widget là dữ liệu cục bộ riêng của main process (`userData/island-window.json`), không nằm trong snapshot.

Chi tiết sơ đồ luồng dữ liệu, giao thức IPC, thuật toán vị trí/kích thước widget, công thức tính điểm, parser UTH và lý do của từng quyết định: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Cấu trúc thư mục

```text
.
├── electron/                 # Tiến trình Electron (TypeScript → dist-electron/*.cjs)
│   ├── main.ts               # Widget/dashboard/login, tray, phím tắt, protocol, IPC, vị trí widget
│   ├── preload.ts            # contextBridge → window.dudu (island, uth, notify, onCommand)
│   └── uth.ts                # Phiên persist:uth, đăng nhập/đăng xuất, đồng bộ Moodle
├── src/                      # Renderer React
│   ├── island/               # Widget vuông: IslandApp.tsx, island.css, main.tsx (tên thư mục lịch sử)
│   ├── screens/              # Dashboard, Courses, CourseDetail, Grades, CalendarPage, Planner, Settings
│   ├── components/           # Navigation, CommandPalette, ErrorBoundary, ui (Ring, Sparkline, Modal…)
│   ├── lib/                  # analytics, date, desktop (bridge), routes, storage, uthParser
│   ├── data/demo.ts          # Dữ liệu minh hoạ (6 môn, 18 tín chỉ)
│   ├── App.tsx / main.tsx    # Dashboard + entry
│   ├── types.ts              # Course, Assessment, Snapshot, Desktop*Result, UthSyncPayload…
│   └── styles.css            # Design tokens + giao diện dashboard responsive
├── index.html                # Dashboard (Vite input)
├── island.html               # Widget vuông (Vite input)
├── scripts/
│   ├── build-electron.mjs    # esbuild main + preload → dist-electron/
│   ├── e2e-smoke.mjs         # E2E smoke bằng Playwright + Chrome headless (bản web)
│   ├── package-app.mjs       # @electron/packager → release/DuDu x UTH-win32-x64/
│   └── screenshot.mjs        # Chụp ảnh docs/screenshots/01…10
├── tests/                    # Vitest + jsdom: analytics, storage, uthParser + fixtures
├── docs/
│   ├── ARCHITECTURE.md       # Kiến trúc & luồng dữ liệu
│   ├── PRIVACY.md            # Quyền riêng tư & bảo mật
│   ├── design/               # DESIGN_NOTES/BRIEF, reference-pinterest.webp, figma/ (01–04, 07–08; 05–06 tham khảo)
│   └── screenshots/          # 01…08 dashboard/mobile, 09–10 widget (preview 400/520)
├── public/                   # icon32/icon128.png, favicon.svg (dùng cho cửa sổ & tray)
├── .github/workflows/ci.yml
├── package.json · vite.config.ts · tsconfig.json · LICENSE
```

## Bắt đầu nhanh

**Yêu cầu:** Windows 10/11 x64 (trọng tâm và là nền tảng đóng gói), **Node.js ≥ 20** + npm, một phiên desktop có màn hình. Lần đầu `npm install` sẽ tải Electron (khá nặng); cần mạng.

```bash
npm install
npm start
```

`npm start` tự chạy `prestart` = `npm run build` (typecheck → Vite build dashboard + widget → esbuild main/preload) rồi mở Electron. Bạn **không cần** mở trình duyệt. **Widget vuông DuDu x UTH** xuất hiện sát mép trái, giữa theo chiều dọc màn hình chính — kéo bằng header để đặt chỗ khác, vị trí sẽ được nhớ cho lần sau.

**Lần đầu sử dụng:**

1. Trên widget gọn, bấm nút **mở rộng** (mũi tên chéo ở góc phải header) → bấm **Đăng nhập UTH** (hoặc mở **Bảng điều khiển → Cài đặt → Kết nối UTH**).
2. Widget tạm ẩn; một **cửa sổ UTH** hiện ra tại `courses.ut.edu.vn`. Đăng nhập bằng tài khoản của bạn như bình thường — mật khẩu chỉ nhập trong cửa sổ UTH, không đi qua app.
3. Đăng nhập xong cửa sổ tự đóng, app **tự đồng bộ** điểm, trọng số, lịch; dữ liệu minh hoạ được thay bằng dữ liệu thật. Widget hiện lại (trừ khi dashboard còn mở). Lần sau chỉ cần bấm **Đồng bộ UTH** trên widget hoặc trong Cài đặt. Đóng cửa sổ đăng nhập giữa chừng → không có gì thay đổi.

**Điều khiển nhanh:**

| Thao tác | Cách làm |
| --- | --- |
| Mở rộng / thu gọn widget | Nút mở rộng/thu gọn trên widget, `Alt+Shift+D`, hoặc menu khay → **Mở / thu gọn đảo DuDu x UTH**; `Esc` để thu gọn |
| Di chuyển widget | Kéo bằng vùng header (cạnh icon grip); thả ở đâu, app nhớ ở đó (`island-window.json`) |
| Đặt lại vị trí widget | Menu khay → **Đưa widget về bên trái màn hình** (hoặc xoá `island-window.json` khi app tắt) |
| Mở dashboard | Nút **Bảng điều khiển** / **Mở bảng điều khiển** trên widget, menu khay, hoặc nháy đúp icon khay — widget tạm ẩn; đóng dashboard → widget hiện lại |
| Đồng bộ UTH | Nút trên widget, trên topbar dashboard, trong Cài đặt, hoặc menu khay → **Đồng bộ UTH** (dashboard đang mở thì dashboard chạy lệnh; nếu không, widget hiện lên và chạy) |
| Thoát app | Menu khay → **Thoát DuDu x UTH** (đóng cửa sổ dashboard không thoát app — widget vẫn ở đó) |
| Đăng xuất UTH | **Cài đặt → Kết nối UTH → Đăng xuất UTH** (xoá phiên UTH khỏi app, không xoá snapshot điểm) |

> **App phải đang chạy** thì mới đồng bộ và nhắc deadline được. Không có tiến trình nền nào sau khi thoát. Widget mặc định ở màn hình chính; nếu vị trí đã lưu không còn hợp lệ (rút màn hình, đổi độ phân giải…), app quay về vị trí mặc định.

**Chạy và kiểm thử:**

```bash
npm run dev            # Chỉ xem giao diện trên trình duyệt: http://127.0.0.1:5174 (+ /island.html) — không có UTH
npm run build          # typecheck + Vite build (dashboard + widget) + build:electron → dist/ & dist-electron/
npm run preview        # Xem thử bundle web (không phải app Electron)
npm test               # Vitest (jsdom) — 69 test logic
npm run test:e2e       # Playwright + Chrome headless trên bundle dist/ — cần Chrome hoặc CHROME_PATH
npm run typecheck      # tsc --noEmit
npm run screenshots    # Chụp lại ảnh docs/screenshots/01…10 (cần Chrome/CHROME_PATH)
```

`npm run dev`/`npm run preview` chỉ là bản **xem thử giao diện** (dữ liệu minh hoạ, không đăng nhập/đồng bộ được); mọi tính năng UTH chỉ có trong app Electron.

### Đóng gói bản Windows

```bash
npm run build
npm run package:win
# → release/DuDu x UTH-win32-x64/DuDu x UTH.exe  (portable, không cần cài)
```

`@electron/packager` đóng gói `win32-x64`, `asar: true`, kèm `dist/` + `dist-electron/`; chạy script khi chưa build sẽ báo lỗi. Bản portable **chưa ký số** — Windows SmartScreen có thể cảnh báo lần đầu. macOS/Linux chưa được kiểm thử (code Electron không phụ thuộc Windows ở phần giao diện, nhưng đường đóng gói chỉ có `package:win`).

## Đăng nhập & đồng bộ UTH

Toàn bộ việc gọi UTH diễn ra ở **main process** (`electron/uth.ts`), dùng chung một phiên Chromium riêng: `session.fromPartition('persist:uth')`. Cửa sổ đăng nhập và các request đọc dữ liệu dùng chung phiên đó, nên bạn chỉ cần đăng nhập một lần.

| Bước | Cách làm | Ghi chú |
| --- | --- | --- |
| 1. Đăng nhập | Cửa sổ Electron mở `https://courses.ut.edu.vn/login/index.php` với partition `persist:uth` | Bạn đăng nhập như trên web. App không đọc/lưu mật khẩu. Khi trang rời `/login`, app gọi `checkUthAuth` (`GET /my/courses.php`); thành công → tự đóng cửa sổ & tự đồng bộ. Đóng cửa sổ giữa chừng → trạng thái `cancelled`. Widget tạm ẩn khi cửa sổ đăng nhập/dashboard mở. |
| 2. Danh sách môn | `GET /my/courses.php` (lấy `sesskey`), rồi Moodle AJAX `core_course_get_enrolled_courses_by_timeline_classification` với `{ classification: 'inprogress', limit: 100, offset: 0, sort: 'fullname' }`, sau đó thử `all` | Ưu tiên `inprogress` để không trộn môn học kỳ cũ. Nếu phải dùng `all` → có cảnh báo. Fallback: đọc link `/course/view.php?id=…` trong HTML `/my/courses.php`. |
| 3. Bảng điểm | Với mỗi môn: `GET /grade/report/user/index.php?id=<courseId>`, parse bảng “Mục điểm” bằng `linkedom` | Đọc trọng số, điểm, khoảng điểm, tỷ lệ, phản hồi, đóng góp; dòng “Tổng khóa học” tách riêng. Môn lỗi → cảnh báo và bỏ qua, các môn khác vẫn tiếp tục. |
| 4. Lịch / deadline | `core_calendar_get_action_events_by_timesort` (từ hôm qua đến +45 ngày, tối đa 100) → fallback `core_calendar_get_calendar_upcoming_view` | Chỉ dùng **sự kiện deadline** (bỏ `eventtype: open`, sự kiện `isactionevent=false`, module `course`/`category`/`user`) — cùng một helper `isDeadlineCalendarEvent` cho cả task lẫn gắn `dueAt`; sự kiện còn lại thành việc riêng, gắn `dueAt` cho đầu điểm trùng tên nhưng **không** tự đổi quá hạn thành “Chưa nộp”. Lỗi lịch → vẫn lưu điểm, kèm cảnh báo. |
| 5. Gộp & lưu | Main trả payload; renderer gọi `mergeUthPayload` rồi lưu `localStorage['dudu.snapshot.v1']` | Giữ **cài đặt**, **deadline tự thêm** và dấu “đã xong” của việc UTH trùng id; thay danh sách môn/đầu điểm. Lần đồng bộ thật **đầu tiên** từ snapshot minh hoạ sẽ xoá nhật ký học mẫu (tránh trộn số liệu ảo); các lần sau giữ nhật ký của bạn. Cảnh báo hiện ở **Cài đặt → Ghi chú lần đồng bộ gần nhất**. |
| 6. Tín chỉ | Moodle/UTH không trả tín chỉ trong báo cáo điểm → app tạm gán **1 tín chỉ/môn** và đặt `creditsEstimated = true` | Thẻ môn hiển thị “(ước tính)”; GPA và Planner vì thế là bình quân tạm tính cho tới khi có tín chỉ thật. |
| 7. Đăng xuất | **Cài đặt → Đăng xuất UTH** → `logoutUth()` xoá storage + cache của partition `persist:uth` | Không xoá snapshot điểm; lần đồng bộ sau sẽ cần đăng nhập lại. |

**Trạng thái và lỗi thường gặp**

- `need-login`: chưa đăng nhập / phiên hết hạn / không đọc được `sesskey` → widget gợi ý **Đăng nhập UTH**; dashboard mở modal đăng nhập.
- `error`: không tìm thấy môn, không đọc được đầu điểm nào (`isUsableUthCourses` chặn ghi đè để giữ dữ liệu cũ), hoặc lỗi mạng — kèm thông báo cụ thể.
- `synced`: có payload; cảnh báo (nếu có) được lưu vào `snapshot.warnings` (luôn có cảnh báo tín chỉ ước tính).
- Các lời gọi đồng bộ song song được **gộp** ở main (`syncInFlight`): chỉ một luồng fetch chạy tại một thời điểm; widget/dashboard cũng khoá nút khi đang bận.
- Mỗi request UTH có **timeout 25 giây** (`AbortController`); HTTP status ≥ 400 báo lỗi riêng (“Máy chủ UTH phản hồi lỗi…”, “Moodle AJAX phản hồi lỗi…”); lỗi mạng khi kiểm tra phiên (`checkUthAuth`) được coi là chưa đăng nhập.
- Khi một môn không đọc được bảng điểm, app vẫn lưu các môn còn lại và ghi cảnh báo; khi không đọc được **bất kỳ đầu điểm nào**, app giữ nguyên dữ liệu cũ thay vì ghi đè bằng dữ liệu rỗng.

> **Vì sao cần đăng nhập bằng cửa sổ UTH?** Vì app đọc dữ liệu bằng chính phiên đăng nhập của bạn, không dùng mật khẩu. Cửa sổ UTH là một `BrowserWindow` riêng, sandbox, không có preload/Node; sau khi đăng nhập, main process mới dùng phiên đó để gọi AJAX và tải báo cáo điểm.

## Giới hạn & điều cần biết

- **Chưa có xác nhận “live” với tài khoản UTH thật.** Parser bảng điểm, tên môn và lịch được kiểm thử bằng fixture Moodle + unit test (69 test), và luồng đồng bộ đã được rà soát; nhưng repo **chưa ghi nhận một lần chạy live với tài khoản UTH thật**. Hãy đối chiếu vài đầu điểm với bảng điểm gốc sau lần đồng bộ đầu tiên; nếu UTH đổi giao diện Moodle, app có thể đọc thiếu và sẽ hiện cảnh báo thay vì ghi đè bừa.
- **Tín chỉ là ước tính.** Moodle/UTH có thể không trả tín chỉ thật: mỗi môn tạm tính **1 tín chỉ** với `creditsEstimated = true`; thẻ môn ghi “(ước tính)”, Dashboard ghi “· tín chỉ ước tính”, widget chi tiết ghi “· ước tính” còn widget gọn thêm dấu `*` kèm tooltip. Chưa có giao diện sửa tín chỉ; GPA/Planner vì thế chỉ tham khảo cho tới khi có số tín chỉ chính xác.
- **Không xem lại được đáp án/bài review.** Trên UTH, phần review bài kiểm tra bị khoá nên app chỉ đọc được bảng điểm tổng hợp; không có chức năng xem câu hỏi hay đáp án đã làm.
- **Hồ sơ hiển thị chưa được đọc từ UTH.** Bản đồng bộ hiện cập nhật học kỳ và trường (`term`, `termLabel`, `university`), nhưng **tên/chữ viết tắt** vẫn lấy từ snapshot (mặc định là hồ sơ minh hoạ “Lê Thanh Tú”, hoặc từ JSON bạn nhập) — **không có UI đổi tên**. Người dùng tài khoản khác muốn tên đúng cần sửa `profile.name`/`profile.initials` trong file JSON trước khi nhập. Mục tiêu tín chỉ `creditsGoal` cũng chưa có UI chỉnh (mặc định 24).
- **Dữ liệu minh hoạ.** Toàn bộ tên, điểm, lịch, deadline trong ảnh chụp và dữ liệu mẫu là **minh hoạ** (fixture học kỳ I 2026–2027, thời điểm 22/12/2026), trừ vài chi tiết môn Kinh tế chính trị Mác – Lênin được ghi chú trong `src/data/demo.ts`. Không dùng để đối chiếu điểm thật. App **không nhắc deadline** cho dữ liệu minh hoạ (`source === 'demo'`).
- **GPA thang 4 chỉ để tham khảo.** Hàm quy đổi 10 → 4 trong `src/lib/analytics.ts` không phải quy chế chính thức của UTH; hãy đối chiếu bảng quy đổi của trường trước khi dùng cho giấy tờ.
- **“Sức khoẻ học kỳ” là chỉ số nội bộ** (thang 0–100, suy ra từ GPA và số việc chưa nộp/quá hạn), không phải chỉ tiêu chính thức. Khi chưa có GPA, chỉ số này hiển thị `—` / “Chưa có điểm” (vòng trên widget: `—`, không có `/100`, aria “Chưa có điểm để tính sức khoẻ học kỳ”); đầu điểm quá hạn nhưng không khai báo `missing` **không** bị trừ điểm sức khoẻ. “Kế hoạch kéo điểm” giả định các đầu điểm còn lại đạt **8.25/10** và chỉ xét đầu điểm có trọng số sắp tới gần nhất; GPA Planner chỉ mô phỏng theo thanh trượt, không phải cam kết điểm.
- **GPA Planner lưu riêng.** Kịch bản nằm ở `localStorage['dudu.planner.v1']`, **không** nằm trong file JSON xuất snapshot; nhập JSON không khôi phục kịch bản. “Đặt làm mục tiêu” mới ghi vào `settings.targetGpa` của snapshot. “Khôi phục dữ liệu mẫu” xoá kịch bản GPA đã lưu **và mốc nhắc** (`dudu.notified.v1`), rồi thay snapshot bằng dữ liệu minh hoạ.
- **Đồng bộ lại & nhật ký học.** Deadline tự thêm được giữ sau đồng bộ; dấu “đã xong” của việc UTH trùng id được giữ. Tuy nhiên lần đồng bộ thật **đầu tiên** từ snapshot demo sẽ xoá toàn bộ `studyLog` (kể cả phút bạn tự ghi trước đó) — hãy Xuất JSON nếu muốn giữ. Việc UTH cũ không còn trong lịch mới sẽ biến mất khỏi `tasks`.
- **Nhắc deadline cần app đang chạy và dữ liệu thật.** Kiểm tra mỗi 60 giây trong renderer của widget; chỉ nhắc việc gấp (quá hạn hoặc ≤ 24 giờ), tối đa 3 việc/lượt, không lặp trong 12 giờ; không nhắc điểm thấp; **không nhắc khi đang dùng dữ liệu minh hoạ** (`source !== 'uth'`). Thông báo có thể bị Windows Focus Assist che. Không có nhắc khi app đã thoát. Sau khi **Đăng xuất UTH**, snapshot vẫn mang cờ `uth` tới lần đồng bộ sau nên nhắc có thể tiếp tục theo dữ liệu cũ.
- **Vị trí widget.** Mặc định sát trái, giữa dọc màn hình chính; chỉ lưu **một** vị trí (`island-window.json` trong `userData`: `x` + `centerY`; nếu chạy với `--user-data-dir`, file cũng nằm theo thư mục đó), không phải mỗi màn hình một vị trí. Nếu màn hình thay đổi khiến vị trí cũ nằm ngoài `workArea`, app quay về mặc định. Muốn đặt lại: menu khay → **Đưa widget về bên trái màn hình**. Chưa có UI chọn màn hình hay snap cạnh; kéo bằng vùng header. `Alt+Shift+D` có thể bị app khác chiếm — khi đó tray ghi “(đang bị chiếm)” và bạn vẫn dùng tray được.
- **Widget tự ẩn khi mở dashboard/login.** Đây là chủ đích để không che nội dung; đóng dashboard/login (khi không còn cửa sổ công việc nào mở) widget mới hiện lại. Đóng dashboard không thoát app.
- **Chỉ một học kỳ / một tài khoản tại một thời điểm.** Snapshot hiện tại là một học kỳ; chưa có lịch sử nhiều học kỳ, chưa có đồng bộ nhiều máy (dùng xuất–nhập JSON để chuyển máy). Chưa hỗ trợ nhiều tài khoản UTH cùng lúc (chung partition `persist:uth`).
- **Nền tảng.** Đóng gói và kiểm thử trên **Windows x64**; macOS/Linux chưa kiểm thử. App không có auto-update, chưa ký số.
- **Chưa có E2E cho vỏ Electron/UTH.** `npm run test:e2e` kiểm thử bundle web của dashboard bằng Chrome headless (37 assertion); chưa tự động hoá cửa sổ Electron, widget, tray, phím tắt, vị trí kéo hay đăng nhập UTH thật. Các phần đó cần kiểm thử thủ công.
- **Trạng thái web chỉ để xem thử.** `npm run dev` / `npm run preview` không đăng nhập/đồng bộ được; bấm **Đồng bộ UTH** sẽ mở hướng dẫn dùng app desktop.

## Bảo mật & quyền riêng tư

- **Local-first:** snapshot, kịch bản GPA, mốc nhắc, vị trí widget và phiên UTH chỉ nằm trong thư mục dữ liệu ứng dụng trên máy bạn. Không có server của dự án, không analytics, không telemetry, không quảng cáo.
- **Không có tiến trình nền ngoài app:** không cài service, không đăng ký tự khởi động cùng Windows, không ghi vào hệ thống ngoài thư mục dữ liệu Electron. Gỡ app khỏi máy bằng cách xoá thư mục cài/đóng gói.
- **Chỉ gọi UTH khi bạn yêu cầu:** các request tới `courses.ut.edu.vn` chỉ xảy ra khi bạn bấm Đăng nhập / Đồng bộ (hoặc app tự đồng bộ ngay sau khi đăng nhập thành công). Không quét nền. Các request đọc dữ liệu chỉ là `GET` trang báo cáo + AJAX đọc; không sửa gì trên UTH.
- **Mật khẩu không đi qua app:** bạn đăng nhập trong cửa sổ UTH; app không đọc/lưu mật khẩu. **Phiên đăng nhập** (cookie do Chromium quản lý) được giữ lại trong partition `persist:uth` để lần sau không phải đăng nhập lại — có nút **Đăng xuất UTH** để xoá phiên.
- **Renderer được cô lập:** `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`; chỉ API trong `preload.ts` được phơi qua `contextBridge` (`window.dudu`). Cửa sổ đăng nhập UTH không có preload/Node. Điều hướng ngoài `dudu://app` bị chặn; link `http(s)` mở bằng trình duyệt hệ thống.
- **CSP trong HTML:** dashboard và widget đều có thẻ `Content-Security-Policy` riêng — `script-src 'self'`, không inline/eval, không script từ xa; `base-uri 'none'`; dashboard thêm `form-action 'none'` và chỉ mở `connect-src 'self' ws: wss:` (cho HMR khi dev), widget chặt hơn (`connect-src 'self'`, không `blob:`). Font/ảnh đều từ bundle local.
- **Không mã hoá khi lưu:** snapshot là JSON đọc được trong thư mục dữ liệu Electron; file xuất JSON cũng vậy. Ai dùng chung tài khoản Windows có thể xem dữ liệu — xem [docs/PRIVACY.md](docs/PRIVACY.md) để biết cách xoá và các giới hạn.

Chi tiết đầy đủ (dữ liệu nào được đọc, lưu ở đâu, phiên UTH, xoá thế nào, rủi ro và cách giảm thiểu): **[docs/PRIVACY.md](docs/PRIVACY.md)**.

## Kiểm thử & CI

```bash
npm run typecheck    # tsc --noEmit (src, electron, tests, vite.config.ts)
npm test             # Vitest + jsdom — 69 test
npm run build        # typecheck + Vite build dashboard/widget + esbuild main/preload
npm run test:e2e     # Playwright + Chrome headless — 37 assertion trên bundle dist/
npm run screenshots  # Chụp ảnh docs/screenshots/01…10 (cần Chrome/CHROME_PATH)
```

- **Unit test** (`tests/`): `analytics.test.ts` (27 — GPA, sức khoẻ, thứ tự ưu tiên, nhịp học, streak, kế hoạch điểm), `storage.test.ts` (13 — validate `isSnapshot` sâu gồm ngày, `mergeUthPayload` giữ deadline tay/completed/nhật ký), `uthParser.test.ts` (29 — bảng điểm Moodle, tên môn, link khóa học, lịch sự kiện/kỳ học, bỏ `open`, quá hạn không `missing`). Dùng fixture HTML trong `tests/fixtures/`.
- **E2E smoke** (`scripts/e2e-smoke.mjs`): dựng Vite preview từ `dist/`, mở Chrome headless bằng `playwright-core`, kiểm tra 37 điểm: KPI, ghi 25 phút, lọc môn, kế hoạch kéo điểm, thêm deadline, GPA Planner, tìm nhanh, xuất JSON, khôi phục mẫu, modal đồng bộ bản web. Cần Chrome cài sẵn hoặc `CHROME_PATH`.
- **Kiểm tra kiểu:** TypeScript strict, `tsc --noEmit` phủ `src`, `electron`, `tests`, `vite.config.ts`.
- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): `ubuntu-latest`, ma trận **Node 22 & 24**; `npm ci` → `npx tsc --noEmit` → `npm test` → `npm run build` → `npm run test:e2e`; upload artifact `dist/` + `dist-electron/` từ job Node 24 (giữ 14 ngày). CI không chạy `npm start` (không có màn hình) và không đóng gói bản Windows.

**Kiểm thử thủ công khi có tài khoản UTH:** `npm start` → quan sát widget ở mép trái → kéo thử & khởi động lại để kiểm tra nhớ vị trí → mở rộng → **Đăng nhập UTH** → đối chiếu vài đầu điểm với bảng điểm gốc → thêm deadline & tick “Đã xong” → lưu kịch bản GPA → xuất/nhập JSON → thử **Đăng xuất UTH** → bật nhắc deadline và chờ thông báo → `Alt+Shift+D`, menu tray, đóng dashboard (app vẫn chạy) → Thoát từ tray.

## Đóng góp & lời cảm ơn

- **Thiết kế Figma:** [Codex](https://openai.com/codex/) đã cùng vẽ các frame thiết kế trong [file Figma](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa/DuDu-x-UTH-%E2%80%94-Learning-Companion) — gồm cả widget vuông 07–08 — và ghi chú bàn giao trong [docs/design](docs/design). Cảm ơn vì những buổi “kéo thước” kiên nhẫn!
- **Tác giả & triển khai:** Lê Thanh Tú (UTH).
- **Công nghệ:** Electron, React, Vite, TypeScript, esbuild, Vitest, Playwright, linkedom, Lucide, Fontsource; cảm hứng thị giác từ sổ học tập giấy ấm, widget nổi desktop và ảnh tham khảo Pinterest của người dùng.

Muốn đóng góp? Fork repo, tạo nhánh, giữ dữ liệu minh hoạ (đừng commit ảnh/JSON có dữ liệu cá nhân thật hay cookie/phiên UTH), chạy `npm run typecheck && npm test && npm run build && npm run test:e2e` rồi mở pull request.

> DuDu x UTH là dự án học tập cá nhân, **không liên kết chính thức** với Trường Đại học Giao thông Vận tải TP.HCM (UTH). Hãy dùng tài khoản của chính bạn, tôn trọng quy định của nhà trường và không lạm dụng việc đọc dữ liệu UTH.

**Giấy phép:** MIT © 2026 Lê Thanh Tú — xem [LICENSE](LICENSE).

<p align="center"><sub>Học có kế hoạch, đỡ lo hơn. Chúc bạn một học kỳ nhẹ nhàng 🌱</sub></p>
