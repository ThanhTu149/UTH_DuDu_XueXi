# Kiến trúc — DuDu x UTH

> Tài liệu kỹ thuật cho dev: ứng dụng desktop gồm những tiến trình nào, widget vuông được đặt/kéo/nhớ vị trí thế nào, dữ liệu đi đâu, công thức tính điểm nằm ở đâu và vì sao chọn như vậy. Đối chiếu với mã nguồn v0.1.0 (tháng 12/2026) — React 19 + Vite + TypeScript + Electron.

- [1. Tổng quan](#1-tổng-quan)
- [2. Tiến trình, cửa sổ & vị trí widget](#2-tiến-trình-cửa-sổ--vị-trí-widget)
- [3. `dudu://app`, preload, IPC & cô lập](#3-duduapp-preload-ipc--cô-lập)
- [4. Mô hình dữ liệu](#4-mô-hình-dữ-liệu)
- [5. Lưu trữ & đồng bộ trạng thái](#5-lưu-trữ--đồng-bộ-trạng-thái)
- [6. Widget vuông (renderer)](#6-widget-vuông-renderer)
- [7. Dashboard](#7-dashboard)
- [8. Logic học vụ (analytics)](#8-logic-học-vụ-analytics)
- [9. Đăng nhập & đồng bộ UTH (main process)](#9-đăng-nhập--đồng-bộ-uth-main-process)
- [10. Parser UTH](#10-parser-uth)
- [11. Nhắc deadline & thông báo](#11-nhắc-deadline--thông-báo)
- [12. Build, kiểm thử & CI](#12-build-kiểm-thử--ci)
- [13. Quyết định thiết kế & đánh đổi](#13-quyết-định-thiết-kế--đánh-đổi)
- [14. Giới hạn kỹ thuật & nợ kỹ thuật](#14-giới-hạn-kỹ-thuật--nợ-kỹ-thuật)
- [15. Bản đồ mã nguồn](#15-bản-đồ-mã-nguồn)

## 1. Tổng quan

**DuDu x UTH** là ứng dụng desktop **Electron** (Windows x64 là nền tảng đóng gói) với hai giao diện dùng chung một kho dữ liệu:

1. **Widget vuông** — cửa sổ nổi, không khung, trong suốt, luôn trên cùng: **gọn 360 × 360** ↔ **chi tiết 480 × 480**. Đây là **UI chính**, xuất hiện ngay khi mở app, neo sát trái màn hình, kéo được bằng header và nhớ vị trí.
2. **Dashboard** — cửa sổ đầy đủ 1440 × 960 (tối thiểu 1020 × 700), mở từ widget/tray, gồm 7 màn hình như một web app.

Không có backend, không có tài khoản riêng, không có cơ sở dữ liệu máy chủ.

> **Tên gọi trong mã nguồn:** widget vẫn được gọi là `island` (thư mục `src/island/`, `IslandApp.tsx`, `island.css`, `island.html`, `islandWin`, kênh IPC `dudu:island:*`, nhóm `window.dudu.island`) vì đây là tên lịch sử từ phương án pill “Dynamic Island” cũ (frame 05–06, chỉ còn để tham khảo). Giao diện hiện tại là **widget vuông**.

| Tầng | Công nghệ | Vai trò |
| --- | --- | --- |
| Vỏ desktop | Electron 45 (main + preload + renderer), esbuild | Cửa sổ, tray, phím tắt, protocol, IPC, phiên UTH |
| Giao diện | React 19 + TypeScript strict + CSS thuần (design tokens) | Widget vuông, dashboard 7 màn hình, modal, command palette |
| Build | Vite (`base: './'`, 2 HTML input) + esbuild | `dist/` (dashboard + widget), `dist-electron/` (main + preload CJS) |
| Logic thuần | TypeScript trong `src/lib/` | analytics, date, routes, storage, parser, desktop bridge |
| Đọc UTH | `electron/uth.ts` + `linkedom` + Chromium `session` | Đăng nhập, AJAX Moodle, báo cáo điểm, lịch |
| Kiểm thử | Vitest + jsdom (unit), Playwright + Chrome (E2E web) | 69 unit test / 37 assertion E2E |
| Điều phối | GitHub Actions | Node 22 & 24: typecheck → test → build → E2E → artifact |

**Nguyên tắc thiết kế**

1. **Local-first.** Snapshot, kịch bản GPA, mốc nhắc, vị trí widget và phiên UTH nằm trong thư mục dữ liệu Electron trên máy. Không có request nào tới server của dự án.
2. **Đúng một nguồn sự thật ở UI.** `App.tsx` (dashboard) và `IslandApp.tsx` (widget) mỗi bên giữ một `Snapshot`; cả hai đọc/ghi cùng `localStorage` trên origin `dudu://app` và nghe thay đổi của nhau. Main process **không** giữ state snapshot (chỉ giữ vị trí widget trong `island-window.json`).
3. **Logic thuần tách khỏi React/DOM.** `analytics.ts`, `date.ts`, `routes.ts` là hàm thuần; `uthParser.ts` chỉ nhận DOM/chuỗi, không gọi mạng — chạy được trong main process (linkedom) và test jsdom.
4. **Main lo phần “hệ điều hành”, renderer lo phần “học tập”.** Mọi việc đăng nhập/đọc UTH nằm ở main (`uth.ts`); renderer chỉ gọi qua cầu `window.dudu`, nhận payload rồi tự gộp và lưu.
5. **Hai tầng bảo vệ.** Renderer sandbox + `contextIsolation` + preload whitelist + CSP; điều hướng và protocol bị giới hạn trong app/UTH.
6. **Mềm dẻo khi đồng bộ.** AJAX Moodle là nguồn chính; có fallback đọc HTML, cảnh báo từng môn và chặn ghi đè nếu không đọc được đầu điểm nào.

## 2. Tiến trình, cửa sổ & vị trí widget

```mermaid
flowchart TB
  subgraph MAIN["Electron main process (Node) — electron/main.ts"]
    Proto["dudu://app protocol → dist/"]
    IPC["ipcMain handlers"]
    WinIsland["islandWin — widget vuông 360×360 ↔ 480×480"]
    WinDash["dashboardWin 1440×960"]
    WinLogin["loginWin 1120×820 (persist:uth)"]
    Tray["Tray + menu"]
    Shortcut["globalShortcut Alt+Shift+D"]
    Anchor["island-window.json (x, centerY)"]
    Auth["uth.ts — syncUth / loginUth / logoutUth / checkUthAuth"]
  end

  subgraph RENDERER["Renderer (sandbox, contextIsolation)"]
    Island["island.html → IslandApp.tsx"]
    Dash["index.html → App.tsx (7 màn hình)"]
    Preload["preload.cjs → contextBridge window.dudu"]
  end

  MAIN --> Proto
  Proto --> Island
  Proto --> Dash
  Island <--> Preload
  Dash <--> Preload
  Preload <--> IPC
  IPC --> WinIsland
  IPC --> WinDash
  IPC --> Auth
  Anchor --> WinIsland
  WinIsland --> Anchor
  Auth <--> WinLogin
  Auth -->|"session.fetch (persist:uth)"| Moodle["courses.ut.edu.vn — Moodle AJAX + báo cáo điểm + lịch"]
  Tray --> WinIsland
  Tray --> WinDash
  Shortcut --> WinIsland
  Island <-->|"localStorage dudu://app"| LS[("dudu.snapshot.v1 · dudu.planner.v1 · dudu.notified.v1")]
  Dash <--> LS

  classDef ext fill:#eef3ff,stroke:#7590d6,color:#172033;
  class Moodle ext;
```

**Cửa sổ**

| Cửa sổ | Kích thước | Thuộc tính chính | Mục đích |
| --- | --- | --- | --- |
| **Widget** (`islandWin`) | gọn 360 × 360 ↔ chi tiết 480 × 480 (animation ~220 ms) | `frame: false`, `transparent: true`, `alwaysOnTop` (mức `screen-saver`), `skipTaskbar`, mọi workspace + full-screen, `movable: true`, `hasShadow: false`, `showInactive()`; tạm ẩn khi mở dashboard/login | UI chính; mặc định sát trái, giữa dọc (`x = workArea.x + 24`); kéo được; nhớ vị trí |
| **Dashboard** (`dashboardWin`) | 1440 × 960; min 1020 × 700 | `autoHideMenuBar`, nền `#f6f4ee`, một instance duy nhất; mở lại (kể cả đang minimize) → restore + nạp hash mới + focus; mở → ẩn widget; đóng → hiện lại widget | 7 màn hình đầy đủ |
| **Đăng nhập UTH** (`loginWin`) | 1120 × 820; min 860 × 620 | `partition: 'persist:uth'`, **không preload**, sandbox, không Node; mở `/login/index.php`; tự đóng khi phát hiện đã đăng nhập; mở → ẩn widget; đóng → hiện lại | Đăng nhập UTH trong app |

Cả widget và dashboard đều dùng chung `preload.cjs` và được bảo vệ bởi `secureWindow()` (mục 3.4). Cửa sổ đăng nhập cố ý không áp `secureWindow` vì cần điều hướng trong `courses.ut.edu.vn`.

### 2.1 Vị trí & kích thước widget

Hằng số trong `electron/main.ts`: `ISLAND_COMPACT_WIDTH = 360`, `ISLAND_COMPACT_HEIGHT = 360`, `ISLAND_DETAIL_WIDTH = 480`, `ISLAND_DETAIL_HEIGHT = 480`, `WINDOW_STATE_FILE = 'island-window.json'`. File trạng thái nằm tại `app.getPath('userData')/island-window.json`; nếu chạy app với `--user-data-dir`, cả anchor lẫn `localStorage`/phiên UTH đều chuyển theo thư mục đó.

**Anchor** là cặp `{ x, centerY }` — toạ độ đỉnh-trái và tâm dọc của widget (không phải toạ độ tâm đầy đủ):

- `defaultIslandAnchor()`: `x = workArea.x + 24`, `centerY = workArea.y + workArea.height / 2` của màn hình chính → sát trái, giữa dọc.
- `loadIslandAnchor()`: đọc `userData/island-window.json` (dạng `{ version: 1, x, centerY }`); kiểm tra `x`/`centerY` là số hữu hạn; tìm màn hình gần điểm `(x + 120, centerY)`; yêu cầu `x` nằm trong `[area.x, area.x + area.width − 120]` và `centerY` trong `[area.y + 40, area.y + area.height − 40]`. Sai/không đọc được → trả `null` → dùng mặc định.
- `saveIslandAnchor()`: ghi JSON (tạo thư mục nếu cần) mỗi khi người dùng kéo; lỗi ghi chỉ `console.warn`, không làm hỏng app.
- `targetIslandBounds(expanded)`: chọn `width/height` theo state; chọn màn hình bằng `screen.getDisplayNearestPoint({ x: anchor.x + min(width, 360) / 2, y: anchor.centerY })`; `x = clamp(anchor.x, area.x, area.x + area.width − width)`; `y = clamp(anchor.centerY − height / 2, area.y, area.y + area.height − height)`. Nhờ vậy khi mở rộng/thu gọn, **mép trái và tâm dọc được giữ** nếu còn chỗ, và widget luôn nằm trong vùng làm việc.
- `islandWin.on('moved')`: bỏ qua nếu đang animation hoặc trong khoảng `ignoreMovedUntil` (tránh ghi nhầm vị trí trung gian do `setBounds`); ngược lại cập nhật anchor từ bounds hiện tại (`x`, `y + height/2`) và gọi `saveIslandAnchor()`. **Anchor chỉ đổi khi người dùng kéo thật** — không đổi khi animation.
- `setIslandExpanded(expanded)`: lưu `islandExpanded = expanded` rồi gọi `animateIslandTo(expanded)`. Vì anchor không bị ghi đè bởi bounds tạm, mở rộng/thu gọn luôn quay về đúng mép trái + tâm dọc ban đầu kể cả khi cửa sổ bị kẹp sát mép màn hình. IPC `dudu:island:set-expanded` hiện chỉ truyền `expanded` (tham số `height?` còn trong chữ ký preload nhưng bị bỏ qua).
- `resetIslandPosition()` (tray → **Đưa widget về bên trái màn hình**): đặt `islandAnchor = defaultIslandAnchor()`, `animateIslandTo(islandExpanded)` rồi `saveIslandAnchor()` — khôi phục vị trí mặc định mà không cần xoá file thủ công.
- `animateIslandTo(expanded)`: nội suy **cả `x`, `y`, `width`, `height`** từ bounds hiện tại về `targetIslandBounds(expanded)` trong **220 ms** (tick 16 ms, ease-out bậc 3 `1 − (1−t)³`); đặt `islandAnimating` và `ignoreMovedUntil = now + duration + 250` để bỏ qua event `moved` do chính animation; nếu đã ở đúng bounds thì bỏ qua. Kết thúc: `setBounds(target)`, xoá timer, mở cờ.
- `toggleIsland()` (phím tắt/tray): bật lại `alwaysOnTop` (`screen-saver`), nếu đang ẩn thì `showInactive()`, `focus()`, gửi `dudu:command = 'toggle-island'` để renderer đổi state.
- Ghi chú thiết kế: `docs/design/DESIGN_NOTES.md` đề xuất mặc định cách trái 16 DIP, gần 1/3 phía trên; bản triển khai dùng `+24` và giữa dọc (chênh lệch nhỏ, có chủ đích để widget cân giữa màn hình).

**Nhường chỗ cho workspace**

- `hideIslandForWorkspace()` (gọi trong `openDashboard()` và `loginUth()`): gửi `dudu:command = 'collapse-island'` cho widget, `setAlwaysOnTop(false)`, `hide()`.
- `restoreIslandAfterWorkspace()` (gọi khi dashboard/login `closed`): nếu vẫn còn `dashboardWin` hoặc `loginWin` thì không làm gì; nếu widget chưa có thì tạo lại; nếu đang ẩn thì bật `alwaysOnTop(true, 'screen-saver')` + `showInactive()`.
- Hệ quả: mở dashboard → widget thu gọn & ẩn; đóng dashboard → widget hiện lại; mở login từ widget → widget ẩn, đóng/login xong → hiện lại; mở login từ dashboard → đóng login thì widget vẫn ẩn vì dashboard còn mở.
- Lưu ý: khi widget đang bị ẩn vì dashboard/login mở, `Alt+Shift+D`/tray vẫn `showInactive()` widget trước khi gửi lệnh.

### 2.2 Vòng đời app, tray & phím tắt

- `app.requestSingleInstanceLock()` — chỉ một phiên. `app.setName('DuDu x UTH')`; Windows: `app.setAppUserModelId('com.dudu.uth')` để toast hiển thị đúng.
- `second-instance`: ưu tiên đưa **dashboard** lên (restore nếu đang minimize, show, focus); nếu không có thì **cửa sổ đăng nhập**; nếu không thì **widget** (bật `alwaysOnTop`, show nếu ẩn, focus).
- `app.whenReady()` → `Menu.setApplicationMenu(null)` → `registerAppProtocol()` → `registerIpc()` → `createIslandWindow()` → `globalShortcut.register('Alt+Shift+D', toggleIsland)` (lưu `shortcutAvailable`) → `buildTray()` → `app.on('activate')`.
- `before-quit`: dừng timer animation (`boundsTimer`), `globalShortcut.unregisterAll()`. `window-all-closed`: thoát (trừ macOS).
- Tắt dashboard không thoát app (widget vẫn là cửa sổ mở); thoát bằng tray → **Thoát DuDu x UTH** → `app.quit()`.
- Menu tray: **Mở / thu gọn đảo DuDu x UTH** (nhãn UI hiện vẫn dùng chữ “đảo”), **Đưa widget về bên trái màn hình** (`resetIslandPosition()`), **Mở bảng điều khiển**, **Đồng bộ UTH**, nhãn `Phím tắt: Alt+Shift+D` hoặc `Phím tắt: Alt+Shift+D (đang bị chiếm)` nếu đăng ký thất bại, **Thoát DuDu x UTH**. Nháy đúp tray → mở dashboard. Icon tray: `public/icon32.png` (copy vào `dist/`).
- `triggerSyncFromTray()`: dashboard đang mở → show/focus dashboard + gửi `dudu:command = 'sync'` cho dashboard; nếu không → bật `alwaysOnTop`, show widget nếu cần, gửi `'sync'` cho widget (widget tự mở rộng trước khi chạy hành động chính).
- `toggleIsland()` gửi `'toggle-island'`; `hideIslandForWorkspace()` gửi `'collapse-island'`.

## 3. `dudu://app`, preload, IPC & cô lập

### 3.1 Protocol `dudu://app`

Trước khi app sẵn sàng, main gọi `protocol.registerSchemesAsPrivileged([{ scheme: 'dudu', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }])`. Khi chạy:

- `protocol.handle('dudu', ...)` phục vụ file tĩnh từ `dist/` (`app.getAppPath()/dist`).
- `/` → `index.html`; `/<path>` → `dist/<path>`; chặn path traversal: sau `path.normalize`, đường dẫn phải nằm trong `distDir + path.sep`, nếu không → **403**.
- Trả MIME theo đuôi (`.html`, `.js`, `.css`, `.json`, `.svg`, `.png`, `.ico`, `.woff`, `.woff2`), `cache-control: no-cache`; thiếu file → 404.
- URL sử dụng: `dudu://app/island.html`, `dudu://app/index.html#/overview`, `dudu://app/index.html#/courses/mdt`…
- **Vì sao:** (1) chạy được trong app đã đóng gói asar mà không cần server; (2) widget và dashboard **cùng origin `dudu://app`** → dùng chung `localStorage` và nhận `storage` event của nhau. Nếu dùng `file://`, mỗi file có thể thành origin riêng và không chia sẻ được kho.

### 3.2 Preload — `window.dudu`

[`electron/preload.ts`](../electron/preload.ts) dùng `contextBridge.exposeInMainWorld('dudu', api)`. Renderer truy cập qua `window.dudu` (kiểu ở `src/lib/desktop.ts`).

| API | Chữ ký | IPC / hành vi main |
| --- | --- | --- |
| `isElectron` | `true` | Cờ nhận biết app desktop |
| `platform` | `process.platform` | — |
| `appVersion` | `'0.1.0'` | — |
| `island.setExpanded(expanded, height?)` | `Promise<void>` | invoke `dudu:island:set-expanded` → `setIslandExpanded(expanded)` (main **bỏ qua** `height`; kích thước do hằng số quyết định) |
| `island.openDashboard(hash?)` | `Promise<void>` | invoke `dudu:island:open-dashboard` → `openDashboard(hash)` (hash phải bắt đầu `#/`, mặc định `#/overview`) |
| `island.hide()` | `Promise<void>` | invoke `dudu:island:hide` → `islandWin?.hide()` *(API dự phòng, UI hiện chưa dùng)* |
| `uth.sync()` | `Promise<DesktopSyncResult>` | invoke `dudu:uth:sync` → `syncUth()`; các lời gọi song song dùng chung `syncInFlight` |
| `uth.login()` | `Promise<DesktopLoginResult>` | invoke `dudu:uth:login` → `loginUth()` |
| `uth.check()` | `Promise<{ loggedIn: boolean }>` | invoke `dudu:uth:check` → `checkUthAuth()` *(chưa dùng trong UI)* |
| `uth.logout()` | `Promise<{ ok: boolean; message: string }>` | invoke `dudu:uth:logout` → `logoutUth()` |
| `notify({ title, body })` | `Promise<void>` | invoke `dudu:notify` → Electron `Notification`; bấm thông báo → mở dashboard `#/calendar` |
| `onCommand(callback)` | `() => () => void` | Nghe `dudu:command`; trả hàm huỷ đăng ký |

Các `dudu:command` hiện có:

| Lệnh | Ai gửi | Renderer xử lý |
| --- | --- | --- |
| `'toggle-island'` | main: `toggleIsland()` (global shortcut, tray) | `IslandApp`: đổi `expanded` → `island.setExpanded` (mở rộng/thu gọn) |
| `'collapse-island'` | main: `hideIslandForWorkspace()` trước khi ẩn widget | `IslandApp`: `changeExpanded(false)` |
| `'sync'` | main: `triggerSyncFromTray()` → dashboard nếu đang mở, ngược lại widget | Dashboard: `handleSync()`; Widget: nếu đang gọn thì mở rộng rồi chạy hành động chính (`Đăng nhập UTH` hoặc `Đồng bộ UTH`) |

### 3.3 IPC handlers (main)

| Kênh | Hành vi |
| --- | --- |
| `dudu:island:set-expanded` | `setIslandExpanded(Boolean(expanded))` |
| `dudu:island:open-dashboard` | `openDashboard(hash)` |
| `dudu:island:hide` | `islandWin?.hide()` |
| `dudu:uth:sync` | nếu chưa có thì tạo `syncInFlight = syncUth().finally(...)` và trả cùng promise cho mọi lời gọi song song |
| `dudu:uth:login` | `loginUth()` |
| `dudu:uth:check` | `{ loggedIn: await checkUthAuth() }` (lỗi → `false`) |
| `dudu:uth:logout` | `logoutUth()` |
| `dudu:notify` | `Notification` (nếu được hỗ trợ), icon `dist/icon128.png`; click → `openDashboard('#/calendar')` |

### 3.4 Cô lập, điều hướng & CSP

- Mọi `BrowserWindow` đều `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; widget/dashboard dùng preload; login không preload.
- `secureWindow(win)` (widget + dashboard):
  - `setWindowOpenHandler`: URL `http(s)` → `shell.openExternal(url)`; luôn `{ action: 'deny' }`.
  - `will-navigate`: chỉ cho phép URL bắt đầu bằng `dudu://app/`; còn lại `event.preventDefault()`, nếu là `http(s)` thì mở bằng trình duyệt hệ thống.
- Login window được phép điều hướng tự do trong UTH (đó là cửa sổ trình duyệt thu nhỏ), nhưng không có cầu nối nào vào app; dữ liệu chỉ quay về qua `session.fetch` của main.
- `dudu://` chỉ phục vụ file trong `dist/`; không mở thư mục khác.
- Renderer không gọi mạng trực tiếp tới UTH; mọi request UTH do main thực hiện.
- **CSP trong HTML** (meta `Content-Security-Policy`):
  - `index.html`: `default-src 'self' blob: data:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; base-uri 'none'; form-action 'none'`.
  - `island.html`: `default-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'`.
  - Không inline script/eval, không script từ xa; `style-src` cần `'unsafe-inline'` cho style nội tuyến của React (thanh tiến độ, slider…). Dashboard mở `ws: wss:` để HMR của Vite hoạt động khi dev; widget chỉ `connect-src 'self'`. Font và ảnh đều từ bundle local.

## 4. Mô hình dữ liệu

Định nghĩa tại [`src/types.ts`](../src/types.ts).

| Kiểu | Trường chính | Ghi chú |
| --- | --- | --- |
| `Snapshot` | `version: 1`, `source: 'demo' \| 'uth'`, `syncedAt`, `profile`, `courses`, `tasks`, `studyLog`, `settings`, `warnings?` | Toàn bộ trạng thái ứng dụng; là đơn vị lưu trữ và xuất/nhập JSON. |
| `Course` | `id`, `code`, `name`, `shortName?`, `credits`, `creditsEstimated?`, `lecturer?`, `tone`, `currentScore?`, `progress?`, `url?`, `highlight?`, `assessments[]` | `creditsEstimated: true` khi tín chỉ do app tạm gán. `currentScore` ưu tiên hơn điểm tự tính (khi có). |
| `Assessment` | `id`, `name`, `kind`, `weight` (0–100), `score \| null`, `maxScore?`, `status`, `dueAt?`, `note?` | `kind`: `quiz`, `assignment`, `attendance`, `project`, `midterm`, `final`, `other`. `status`: `graded`, `pending`, `missing`, `upcoming`, `not-graded`. `score` cùng thang `maxScore` (mặc định 10). `missing` là **dữ liệu khai báo** (từ snapshot/JSON), không tự suy từ thời gian. |
| `TaskItem` | `id`, `courseId?`, `title`, `detail?`, `dueAt`, `kind`, `completed?` | Deadline không gắn đầu điểm. Việc tự thêm có id `manual-*`; sự kiện lịch UTH có id `uth-event-*`. |
| `StudyDay` | `date` (`YYYY-MM-DD`, giờ địa phương), `minutes` | Nhật ký học; ghi nhanh +25 phút từ Tổng quan. |
| `StudentProfile` | `name`, `initials`, `university`, `term`, `termLabel`, `creditsGoal`, `bio?` | Demo: Lê Thanh Tú / học kỳ I 2026–2027 / mục tiêu 24 tín chỉ. Sync thật chỉ cập nhật `term`, `termLabel`, `university`. |
| `Settings` | `targetGpa`, `weeklyStudyGoalMinutes`, `lowGradeThreshold`, `reminders` | Demo: 8.2 / 480 phút / 8.0 / bật. |
| `UthSyncPayload` | `source: 'uth'`, `syncedAt`, `courses`, `tasks?`, `profile?`, `warnings?` | Main trả về trong `DesktopSyncResult.payload`; renderer gộp vào snapshot. |
| `DesktopSyncResult` | `ok`, `status: 'synced' \| 'need-login' \| 'error' \| 'cancelled' \| 'not-desktop'`, `message`, `payload?` | Kết quả từ `requestUthSync()` / IPC. |
| `DesktopLoginResult` | `ok`, `status: 'logged-in' \| 'cancelled' \| 'error' \| 'not-desktop'`, `message` | Kết quả từ cửa sổ đăng nhập. |

Các trường `creditsEstimated`, `warnings`, `source` không chỉ để hiển thị: chúng là cách app thừa nhận dữ liệu chưa chắc chắn thay vì che đi.

> **`missing` vs “quá hạn chưa có điểm”:** bảng điểm Moodle không cho biết sinh viên đã nộp hay chưa. Vì vậy `enrichAssessmentsWithEvents` **không** đổi đầu điểm quá hạn thành `missing`; `getAttentionItems` vẫn tạo việc ưu tiên (`kind: 'deadline'`, `priority: 'urgent'`, `detail: 'Quá hạn chưa có điểm · …'`, `meta: 'Quá hạn …'`). Chỉ đầu điểm có `status === 'missing'` tường minh mới được xem là “Chưa nộp”.

## 5. Lưu trữ & đồng bộ trạng thái

### 5.1 Khóa lưu trữ

| Khóa / file | Nơi lưu | Nội dung | Ai đọc/ghi |
| --- | --- | --- | --- |
| `dudu.snapshot.v1` | `localStorage` origin `dudu://app` (trong app) | `Snapshot` (JSON) | `src/lib/storage.ts`; dashboard & widget |
| `dudu.planner.v1` | cùng `localStorage` | `{ target, scores, savedAt }` — kịch bản GPA | chỉ `Planner.tsx`; xoá khi “Khôi phục dữ liệu mẫu” / nút reset của ErrorBoundary |
| `dudu.notified.v1` | cùng `localStorage` | `Record<itemId, epochMs>` — chống nhắc lặp | chỉ `IslandApp.tsx` |
| `island-window.json` | `app.getPath('userData')` của Electron (file riêng ngoài `localStorage`; đổi theo `--user-data-dir`) | `{ version: 1, x, centerY }` — anchor vị trí widget | chỉ `electron/main.ts` (`loadIslandAnchor`/`saveIslandAnchor`) |
| `dudu:snapshot-updated` | DOM event (không lưu) | `CustomEvent.detail = Snapshot` | `saveSnapshot` phát; `subscribeSnapshot` nghe trong cùng cửa sổ |
| `storage` event | Trình duyệt phát khi cửa sổ khác ghi `localStorage` | — | `subscribeSnapshot` nghe để widget ↔ dashboard đồng bộ |

`localStorage` của app nằm trong thư mục dữ liệu Electron (`app.getPath('userData')`, trên Windows mặc định `%APPDATA%\DuDu x UTH`). Bản web xem thử dùng `localStorage` của origin dev/preview (kho riêng). Không có đồng bộ lên tài khoản Google/đám mây hay máy chủ nào.

### 5.2 `src/lib/storage.ts`

- `isSnapshot(value)` — **validate sâu**:
  - root: object; `version === 1`; `source` ∈ `demo|uth`; `syncedAt` là ngày hợp lệ (`Date.parse`).
  - `courses[]`: id/code/name chuỗi; `credits` số; `tone` hợp lệ; trường tuỳ chọn đúng kiểu (`shortName`, `creditsEstimated` boolean, `lecturer`, `room`, `url`, `highlight`); `currentScore` null/số; `progress` 0–100; `lastActivityAt` ngày hợp lệ; `assessments[]` đúng kiểu.
  - `assessments[]`: id/name chuỗi; `kind`/`status` trong enum; `weight` số; `score` null hoặc số; `dueAt`/`gradedAt` (nếu có) ngày hợp lệ; `note`/`url` chuỗi; `maxScore` số.
  - `tasks[]`: id/title chuỗi; `dueAt` ngày hợp lệ; `kind` trong enum nếu có; `courseId`/`detail`/`url` chuỗi nếu có; `completed` boolean nếu có.
  - `studyLog[]`: `date` đúng `YYYY-MM-DD` + parse được; `minutes` số ≥ 0.
  - `settings`: `targetGpa` 0–10; `weeklyStudyGoalMinutes > 0`; `lowGradeThreshold` 0–10; `reminders` boolean.
  - `profile`: name/initials/university/term/termLabel chuỗi; `creditsGoal` số; `bio` chuỗi nếu có.
  - `warnings` (nếu có): mảng chuỗi.
  - Dùng cho cả `loadSnapshot` và **Nhập JSON**.
- `loadSnapshot()` — đọc `localStorage`, `JSON.parse`, `isSnapshot`; lỗi/hỏng → `null` (không ném).
- `saveSnapshot(snapshot)` — ghi JSON + phát `dudu:snapshot-updated`. Nếu `localStorage` lỗi (quota…) thì ném ra để `App.tsx` hiện toast.
- `subscribeSnapshot(listener)` — nghe `storage` (cửa sổ khác) và `dudu:snapshot-updated` (cùng cửa sổ); chỉ gọi listener khi `isSnapshot` hợp lệ.
- `mergeUthPayload(previous, payload)`:
  - `source = 'uth'`, `syncedAt = payload.syncedAt`; `courses` **thay** bằng payload; `warnings` thay; `profile` gộp (`{...previous.profile, ...payload.profile}` — giữ tên hiện có).
  - `tasks`: giữ các task cũ **không** phải sự kiện UTH (id không bắt đầu `uth-event-`) và không trùng id với payload mới → deadline tự thêm (`manual-*`) không bị xoá; với task UTH trùng id, giữ `completed: true` của lần trước; cộng thêm task mới.
  - `studyLog`: nếu `previous.source === 'demo'` → `[]` (không trộn nhật ký mẫu vào dữ liệu thật, kể cả phút người dùng tự ghi khi đang ở chế độ demo); nếu đã là `uth` → giữ nguyên.
  - `settings` luôn được giữ.
- `clearSnapshot()` — gỡ khóa snapshot (API tiện ích, UI hiện không gọi).
- `fileSafeTimestamp(iso)` — tiện ích đặt tên file.

### 5.3 Vòng đời trạng thái

**Dashboard (`src/App.tsx`)**

1. Khởi tạo `useState(() => buildDemoSnapshot(new Date()))` → có giao diện ngay; sau đó `loadSnapshot()` thay thế nếu đã có snapshot.
2. `subscribeSnapshot` → cập nhật state khi widget ghi (hoặc cửa sổ khác ghi).
3. `updateSnapshot(updater)` → state + `saveSnapshot(next)` (bất đồng bộ, lỗi → toast). Mọi màn hình đi qua hàm này.
4. `handleSync()` → `requestUthSync()`:
   - `ok && payload` → `updateSnapshot(mergeUthPayload(snapshotRef.current, payload))` + toast;
   - `need-login` → mở modal “Đăng nhập UTH để đồng bộ”;
   - `not-desktop` → mở modal hướng dẫn dùng app desktop;
   - còn lại → toast lỗi.
5. `handleLogin()` → `requestUthLogin()`; thành công → toast + `handleSync()`; đóng cửa sổ giữa chừng → im lặng; lỗi → toast. `loggingIn` khoá nút lặp.
6. `onCommand('sync')` (nếu có) → `handleSync()`.

**Widget (`src/island/IslandApp.tsx`)**

- Cùng khởi tạo demo + `loadSnapshot()` + `subscribeSnapshot`; `now` cập nhật mỗi 30 giây để tính “Còn N giờ”.
- `syncNow()` → `requestUthSync()`; `ok` → `mergeUthPayload(snapshotRef.current, payload)` → `saveSnapshot(merged)` (widget **ghi** snapshot, dashboard tự cập nhật nhờ `storage` event); `need-login` → `needsLogin = true` + gợi ý; lỗi → notice.
- `loginAndSync()` → `requestUthLogin()`; `ok` → `syncNow()`; `cancelled` → không báo lỗi; khác → notice lỗi.
- `handlePrimaryAction()`: nếu `needsLogin` hoặc snapshot đang `source === 'demo'` → `loginAndSync()`; ngược lại → `syncNow()`. Nhãn nút tương ứng **Đăng nhập UTH** / **Đồng bộ UTH**.
- `busyRef` chặn gọi chồng; `changeExpanded(next)` cập nhật state + gọi `window.dudu?.island.setExpanded(next)`.

**Ai ghi snapshot?** Chỉ renderer của cửa sổ đang thao tác (dashboard khi sync/login từ dashboard; widget khi sync/login từ widget). Main trả payload, **không** ghi `localStorage`; nhờ cùng origin, cửa sổ còn lại nhận `storage` event. Main cũng **gộp** các lời gọi `dudu:uth:sync` song song (`syncInFlight`).

### 5.4 Xuất / nhập JSON, khôi phục mẫu & ErrorBoundary

- **Xuất:** `JSON.stringify(snapshot, null, 2)` → tải `dudu-hoc-tap-YYYY-MM-DD.json` (gồm hồ sơ, môn, đầu điểm, deadline, nhật ký học, cài đặt; **không** gồm kịch bản GPA, mốc nhắc hay vị trí widget).
- **Nhập:** đọc file → `JSON.parse` → `isSnapshot` (deep validate, gồm ngày hợp lệ) → **thay toàn bộ** snapshot. Không merge; không kiểm tra thêm ngoài `isSnapshot`; chỉ nhập file tin cậy. File sai → toast lỗi.
- **Khôi phục dữ liệu mẫu (Cài đặt):** hỏi xác nhận; xoá `dudu.planner.v1` **và `dudu.notified.v1`**; thay snapshot bằng `buildDemoSnapshot(new Date())` (không xoá phiên UTH, không xoá `island-window.json`).
- **ErrorBoundary** (bọc dashboard): lỗi render → màn hình “Ơ, giao diện gặp lỗi rồi.”; nút **Tải lại giao diện** và **Khôi phục dữ liệu mẫu** (xoá `dudu.snapshot.v1`, `dudu.planner.v1`, `dudu.notified.v1` rồi reload). Widget chưa có ErrorBoundary riêng.

## 6. Widget vuông (renderer)

`island.html` → `src/island/main.tsx` → `IslandApp.tsx` + `island.css` (nền trong suốt; `html, body, #root` cao 100%). Root dùng class `island-root is-compact` hoặc `island-root is-expanded`; bên trong là `.island-shell` (bo góc 36 px khi gọn / 40 px khi chi tiết; đệm trong suốt 6 px quanh vỏ cho viền + bóng).

**Gọn — 360 × 360** (`.island-compact`)
- **Header** (`.island-top`, vùng kéo `-webkit-app-region: drag`, `cursor: grab`, `title="Giữ và kéo để di chuyển"`): logo sprout + **DuDu x UTH** + `termLabel`; bên phải: chip nguồn **Đã đồng bộ** / **Dữ liệu minh hoạ**, icon grip, nút mở rộng (`Maximize2`, `aria-label="Mở rộng DuDu x UTH"`).
- **Hai thẻ**: **Sức khoẻ HK** — vòng ring + số + lời nhắn (`Đang giữ nhịp tốt` ≥ 85 / `Khá vững` ≥ 75 / `Cần chỉnh nhịp`; chưa có GPA → “Chưa có điểm”) + `credits/creditsGoal tín chỉ` (khi có tín chỉ ước tính: dấu `*` + tooltip “Số tín chỉ đang ước tính — LMS không trả về tín chỉ thật”); **GPA dự kiến** — delta `+0.2`/`0.0`/`−…` (đỏ khi âm), số GPA, mục tiêu. `IslandRing` nhận `value: number | null`: khi chưa có GPA truyền `null` → vòng rỗng, hiện `—` (bỏ `/100`), `aria-label` = “Chưa có điểm để tính sức khoẻ học kỳ”.
- **Thẻ deadline gần nhất** (`.island-next`; bấm → mở dashboard đúng màn hình): kicker `Gấp|Cao|Chú ý · <meta kiểu “Còn 3 giờ”>`, tên việc, tên môn; nếu không có → “Không có deadline gần. Thở phào nhẹ nhõm nhé!”.
- **Hai stat**: **Cần chú ý** (`important.length` việc — urgent/high) và **Chuỗi học** (`streak` ngày).
- **Footer**: **Đăng nhập UTH / Đồng bộ UTH** (khoá khi `busy`) + **Bảng điều khiển** (`LayoutDashboard`).

**Chi tiết — 480 × 480** (`.island-detail`)
- **Header** (vùng kéo): logo + tên + học kỳ; chip nguồn; grip; nút thu gọn (`Minimize2`, `aria-label="Thu gọn DuDu x UTH"`).
- **Hero**: vòng **Sức khoẻ học kỳ** (cùng `IslandRing` — chưa có GPA thì `—` + aria “Chưa có điểm để tính sức khoẻ học kỳ”) + lời nhắn + `credits/creditsGoal tín chỉ tích luỹ` (khi ước tính: “· ước tính” + tooltip); khối **GPA dự kiến** (delta, điểm, mục tiêu).
- **4 KPI** (`.island-kpis`): **Tín chỉ** (`credits/creditsGoal`), **Cần chú ý** (`important.length`), **Chuỗi học** (`streak`), **Dưới ngưỡng** (`lows.length` — số đầu điểm **có trọng số** dưới ngưỡng, từ `getLowAssessments`).
- **Grid**: cột trái **Cần xử lý ngay** (top 3 `getAttentionItems`; pill `Gấp`/`Cao`/`Chú ý`; bấm → mở dashboard); cột phải gồm **Radar điểm số** (tối đa 2 đầu điểm thấp nhất; thanh màu; bấm → chi tiết môn) và **Nhịp tuần này** (biểu đồ cột 7 ngày, tổng tuần / mục tiêu; cột hôm nay được tô; `title` từng ngày).
- **Footer**: **Đăng nhập / Đồng bộ UTH** + **Mở bảng điều khiển**.

**Hành vi & trạng thái**
- `notice` (đặt ngoài hai state, trong `.island-shell`): thông báo “Đang đọc dữ liệu từ UTH…”, kết quả sync/lỗi; tự ẩn sau 4,4 giây; `role="status"`; ẩn khi thu gọn.
- `Escape` → thu gọn. `dudu:command`: `'toggle-island'` đổi state; `'collapse-island'` thu gọn; `'sync'` mở rộng (nếu đang gọn) rồi chạy hành động chính.
- `openDashboard(hash)`: gọi `window.dudu?.island.openDashboard(hash)`; nếu không có bridge (xem thử web) → `window.location.href = './index.html' + hash`.
- `hrefForItem`: `grades` → `#/grades`; có `courseId` → `#/courses/:id`; còn lại `#/calendar`.
- Nguồn dữ liệu: `sourceLabel = 'Đã đồng bộ' | 'Dữ liệu minh hoạ'`; nút chính luôn là **Đăng nhập UTH** khi demo hoặc `needsLogin`, ngược lại **Đồng bộ UTH**.
- Nhắc deadline: xem mục 11 (`source === 'uth'`).
- **Chế độ xem thử web:** khi không có `window.dudu`, `<html>` được thêm `web-preview` và `is-compact` (khi gọn); CSS `html.web-preview` căn giữa khung 480 × 480 (gọn: 360 × 360) trong padding 20 px để chụp ảnh/preview; `openDashboard` fallback sang `./index.html#/...`; nút sync/login báo “chỉ có trong ứng dụng desktop”.
- **CSS/kéo:** `.island-top` và `.island-head` có `-webkit-app-region: drag`; nút/icon tương tác có `no-drag`. Nền vỏ dùng gradient obsidian + cobalt + mint, viền sáng mảnh, bóng đổ; `@media (prefers-reduced-motion: reduce)` tắt animation; focus-visible viền sáng 2 px.

## 7. Dashboard

`index.html` → `src/main.tsx` (bọc `ErrorBoundary`) → `src/App.tsx`; `src/screens/*`; `src/components/*`; `src/styles.css`.

**Định tuyến hash** (`src/lib/routes.ts`, không dùng thư viện router). `App.tsx` nghe `hashchange`, đặt `document.title = "<view> · DuDu x UTH"`, cuộn lên đầu.

| Hash | View | Thành phần |
| --- | --- | --- |
| `#/overview` (hoặc rỗng) | `overview` | `Dashboard` |
| `#/courses` | `courses` | `Courses` |
| `#/courses/:courseId` | `course` | `CourseDetail` |
| `#/grades` | `grades` | `Grades` |
| `#/calendar` | `calendar` | `CalendarPage` |
| `#/planner` | `planner` | `Planner` |
| `#/settings` | `settings` | `Settings` |

- Điều hướng dùng `<a href="#/...">`; hash an toàn trong `dudu://app/index.html`.
- Data đi xuống qua props; `onUpdateSnapshot`/`notify` đi lên từ `CalendarPage`, `Settings`; `Planner` nhận `onSetTargetGpa`.
- **Command palette** (`Ctrl/⌘ K`): tìm không dấu trên tên môn, mã lớp, giảng viên, tên đầu điểm, deadline; `Enter` mở kết quả đầu tiên; tối đa 14 kết quả.
- **Modal “Cần chú ý”** (chuông): `getAttentionItems`, tối đa 6. **Modal đồng bộ** khi bản web bấm Đồng bộ (`not-desktop`); **modal đăng nhập** khi `need-login`.
- **ErrorBoundary**: lỗi render → màn hình lỗi + “Tải lại giao diện” / “Khôi phục dữ liệu mẫu” (xoá snapshot, kịch bản GPA, mốc nhắc rồi reload).
- `DemoBadge` hiện khi `snapshot.source === 'demo'`; sidebar hiện trạng thái đồng bộ tương đối.
- `Dashboard`: 4 KPI (`Sức khoẻ`, `GPA dự kiến`, `Tín chỉ tích luỹ`, `Cần chú ý`), “Cần xử lý ngay”, lưới môn, radar, nhịp học (cột “Đã ghi”/“Kế hoạch”), nút **+ Ghi 25 phút** (`onLogStudy(25)`), CTA Planner (mục tiêu gợi ý `min(10, max(targetGpa, gpa + 0.2))`).
- `CalendarPage`: dải tuần (đếm việc chưa xong), “Cần xử lý ngay” theo `getAttentionItems` lọc `deadline|missing`; **4 tab**: **Sắp tới** (`dueAt ≥ now` hoặc không hạn), **Quá hạn** (`dueAt < now`), **Tất cả** (việc chưa xong), **Đã xong** (các `snapshot.tasks` có `completed: true` — kể cả việc UTH, có `id: task-<id>`). Tick trên việc tự thêm/UTH → `completed`; `toggleTask` đọc trạng thái cũ để toast phân biệt **“Đã đánh dấu xong việc này.”** / **“Đã mở lại việc này.”**; việc UTH trùng id giữ dấu đã xong khi đồng bộ lại. Task quá hạn vẫn là `kind: 'deadline'` (không suy thành `missing`).
- `CourseDetail`: bảng đầu điểm; trạng thái `Quá hạn chưa có điểm` (dueAt đã qua, chưa chấm, không phải `missing`), `Chưa nộp` (chỉ `missing`), `Sắp tới`, `Chưa diễn ra`; kế hoạch kéo điểm; lịch môn.
- `Grades`: KPI; “Cần cải thiện”; bảng đầu điểm; chưa có điểm nhưng quá hạn → nhãn “Quá hạn chưa có điểm”; `missing` → “Chưa nộp”; còn lại “Chưa có điểm”.
- `Planner`: kịch bản GPA (mục 8.5).
- `Settings`: cài đặt mục tiêu; **Kết nối UTH** (Đăng nhập / Đồng bộ / Đăng xuất — nút Đăng xuất luôn hiển thị; bản web báo “chỉ có trong ứng dụng desktop”); hướng dẫn dùng app; cảnh báo; xuất/nhập JSON; khôi phục mẫu (có xác nhận, xoá `dudu.planner.v1` + `dudu.notified.v1`); link GitHub/Figma.
- Toast tự ẩn sau 4,6 giây.

## 8. Logic học vụ (analytics)

Toàn bộ trong [`src/lib/analytics.ts`](../src/lib/analytics.ts) (định dạng ngày ở `date.ts`). Màn hình không tự tính lại.

### 8.1 Điểm đầu điểm & trạng thái môn

- `assessmentScore10(a)` — `score / maxScore × 10`, kẹp `[0, 10]`; `score == null` → `null`.
- `courseStats(course, threshold)`:
  - `gradedWeight` = tổng trọng số đầu điểm có điểm; `totalWeight` = tổng trọng số; `remainingWeight = totalWeight − gradedWeight`.
  - `score` = `course.currentScore` nếu có, ngược lại **bình quân gia quyền theo trọng số** của các đầu điểm đã chấm. Điểm chưa chấm không bị coi là 0.
  - `progress` = `course.progress` nếu có, ngược lại `round(gradedWeight / totalWeight × 100)`.
  - `nextAssessment` = đầu điểm chưa có điểm, có `dueAt`, sớm nhất.
  - `status` (dùng `round1(score)`): có đầu điểm `status === 'missing'` → `risk`; chưa có điểm → `none`; `< threshold − 0.2` → `risk`; `< threshold + 0.5` → `watch`; còn lại → `good`. Ngưỡng mặc định 8.0: `< 7.8` nguy cơ, `7.8–8.4` theo dõi, `≥ 8.5` ổn.
- `statsMap(snapshot)` — map `courseId → CourseStats` theo `settings.lowGradeThreshold`.

### 8.2 GPA

- `computeGpa(snapshot, map)` — bình quân **có trọng số tín chỉ** trên các môn có `credits > 0` và `score != null`; `gpa10 = round1(Σ score×credits / Σ credits)`; trả kèm `credits`, `creditsWithScore`, `scoredCourses`.
- `gpa4 = scale10To4(gpa10)` — bảng tham khảo: `≥9.0 → 4.0`, `≥8.5 → 3.7`, `≥8.0 → 3.5`, `≥7.0 → 3.0`, `≥6.5 → 2.5`, `≥6.0 → 2.0`, `≥5.5 → 1.5`, `≥5.0 → 1.0`, `≥4.0 → 0.7`, còn lại `0.0`. **Không phải quy chế chính thức của UTH.**
- Dữ liệu UTH: mọi môn tạm `credits = 1` + `creditsEstimated = true` → GPA thực chất là bình quân đều các môn cho tới khi có tín chỉ thật; widget hiển thị dấu `*`/“ước tính”, thẻ môn hiển thị “(ước tính)”.
- Demo ở mốc 22/12/2026 21:44 +07: GPA 8.4 trên 18 tín chỉ, mục tiêu 8.2 (test cố định).

### 8.3 Sức khoẻ, radar & việc ưu tiên

- `computeHealth(snapshot, now)` — chưa có GPA → `0` (nhưng UI **không hiển thị 0**: Dashboard hiện `—` + “Chưa có điểm”, widget hiện “Chưa có điểm”). `penalty = số đầu điểm status missing + số task chưa xong đã quá hạn`. `health = clamp(round(gpa10×10 + (penalty === 0 ? 2 : −4×penalty)), 0, 100)`. Demo: `84 + 2 = 86`. Chỉ số nội bộ, không phải thang chính thức. Đầu điểm quá hạn nhưng không khai báo `missing` **không** bị trừ ở đây.
- `getLowAssessments(snapshot)` — đầu điểm **có `weight > 0`**, đã chấm, có điểm `/10` `< threshold`, tăng dần; dùng cho **Radar điểm số**, “Cần cải thiện”, badge chấm đỏ ở sidebar, radar + KPI “Dưới ngưỡng” trên widget. Đầu điểm trọng số 0 không kéo GPA nên bị bỏ khỏi radar.
- `getAttentionItems(snapshot, now)` — gộp:
  - đầu điểm chưa chấm có `dueAt`: quá hạn hoặc `≤ 24h` → `urgent`; `≤ 72h` → `high`; còn lại → `medium`; **`kind = assessment.status === 'missing' ? 'missing' : 'deadline'`** (quá hạn chỉ suy từ thời gian **không** thành `missing`). Quá hạn → `detail` “Quá hạn chưa có điểm · trọng số X%” (hoặc “không tính trọng số”), `meta` từ `formatDue` (“Quá hạn N giờ/ngày”).
  - đầu điểm `status: 'missing'` không có `dueAt` → `kind: 'missing'`, `urgent`, “Chưa nộp · trọng số X%”.
  - đầu điểm đã chấm dưới ngưỡng → `low-score`: `high` nếu `< threshold − 1`, còn lại `medium`.
  - task chưa xong: **`kind: 'deadline'`**; quá hạn hoặc `≤ 24h` → `urgent`; `≤ 72h` → `high`; còn lại → `medium`; `meta` “Quá hạn …” nếu đã qua.
  - Sắp xếp: `urgent → high → medium → low`, rồi `dueAt` tăng dần, rồi `id`.
- `upcomingAssessments`, `upcomingDeadlines` — tập con tiện dụng; dashboard lấy top 3, `CalendarPage` lọc `deadline`/`missing`, widget lấy top 3.
- `averageNeededForTarget(course, target)` — điểm trung bình cần đạt ở phần trọng số còn lại: `(target × totalWeight − score × gradedWeight) / remainingWeight`, kẹp `[0,10]`; `null` nếu không còn trọng số / chưa có điểm. Ví dụ test: Mạch điện tử (score 7.6, đã chấm 50%, còn 50%) cần **8.4** ở phần còn lại để đạt 8.0.

### 8.4 Kế hoạch kéo điểm (CourseDetail)

`focus` = đầu điểm có trọng số, chưa chấm, sớm nhất; các đầu điểm còn lại giả định **8.25/10** (`otherAssumed`):

```text
earned   = score × gradedWeight
required = (target × totalWeight − earned − 8.25 × otherWeight) / focus.weight
forecast = (earned + assumedFocus × focus.weight + 8.25 × otherWeight) / totalWeight
```

- Mốc mục tiêu: B+ 7.5, A− 8.0, A 8.5 (nhãn minh hoạ; app không hiển thị quy đổi chữ điểm chính thức).
- Slider 0–10 (bước 0.1) điều chỉnh `assumedFocus`; `required` tạo câu “Cần 8.5 ở Giữa kỳ 2 để đạt 8.0”; nếu `required > 10` hiển thị “cần nhiều hơn 10.0”.
- Đổi mốc mục tiêu → slider đặt lại về mức cần thiết. Là mô phỏng, không ghi đè điểm thật.
- Không còn đầu điểm có trọng số → ghi chú thay cho slider.

### 8.5 GPA Planner

- `projected = Σ(scores[course] × credits) / Σ credits` trên thanh trượt (bỏ môn `credits ≤ 0`).
- Điểm gợi ý ban đầu: môn `>0` và `<8.5` cộng `0.4`; `8.5–9.5` cộng `0.1`; kẹp `[0,10]`.
- Mốc kịch bản: `[8.0, 8.5, 8.9]`; mục tiêu mặc định `min(10, max(8.0, round1(gpa + 0.5)))` (demo: 8.9); nạp lại kịch bản đã lưu nếu có.
- `gap = target − gpa10` (so với hiện tại); `missingToTarget = target − projected`; gợi ý môn nhiều tín chỉ nhất; tăng 1 điểm ở môn đó đóng góp `credits / totalCredits` vào GPA.
- **Lưu kịch bản** → `localStorage['dudu.planner.v1'] = { target, scores, savedAt }`; **Đặt làm mục tiêu** → `settings.targetGpa` (đi qua snapshot). “Đặt lại” → slider về điểm hiện tại. Trạng thái `Chưa lưu` / `Đã lưu trên thiết bị`.
- Lưu ý: kịch bản **không** nằm trong snapshot JSON; nhập JSON không khôi phục kịch bản; “Khôi phục dữ liệu mẫu” xoá kịch bản.

### 8.6 Nhịp học

- `getWeekStudy(snapshot, now)` — 7 ngày từ Thứ Hai (`startOfWeek`), khóa ngày địa phương (`localDateKey`); trả `minutes`, tổng tuần, vị trí hôm nay. Dashboard vẽ cột “Đã ghi” và cột nhạt “Kế hoạch” cho ngày tương lai chưa có log (`plannedPerDay = max(20, round(goal/7/5)×5)`); widget vẽ 7 cột, cột hôm nay tô sáng. Demo: tuần 21–27/12/2026, tổng 400 phút (150 + 250), streak 3.
- `getStudyStreak` — đếm ngày liên tiếp có phút học; hôm nay chưa ghi thì bắt đầu từ hôm qua.
- `addStudyMinutes(log, now, minutes)` — cộng dồn vào hôm nay (hoặc thêm mới), sắp theo ngày. UI hiện chỉ có nút **+ Ghi 25 phút**.
- Thời gian hiển thị dùng múi giờ `Asia/Ho_Chi_Minh`; khóa ngày nhật ký dùng giờ địa phương của máy.

## 9. Đăng nhập & đồng bộ UTH (main process)

Mã nguồn: [`electron/uth.ts`](../electron/uth.ts) + phần `loginUth`/IPC trong [`electron/main.ts`](../electron/main.ts). Main dùng `session.fromPartition('persist:uth')` cho cả cửa sổ đăng nhập và các request đọc dữ liệu.

### 9.1 Đăng nhập / đăng xuất

- `loginUth()`: nếu cửa sổ đăng nhập đang mở sẵn → focus và trả `cancelled` kèm thông báo; ngược lại gọi `hideIslandForWorkspace()` rồi mở `BrowserWindow` 1120 × 820 tại `https://courses.ut.edu.vn/login/index.php`, partition `persist:uth`, `sandbox`, không preload; lưu `loginResolver` để trả Promise.
- `did-finish-load`: nếu URL không khớp `/login(/|\.php|$)/i` → `finishLoginIfSuccessful()`: gọi `checkUthAuth()` (`GET /my/courses.php`, không phải trang login) → nếu đăng nhập được: đặt `loginWin = null`, trả `{ ok: true, status: 'logged-in' }`, đóng cửa sổ; `App.tsx`/`IslandApp.tsx` tự gọi đồng bộ tiếp. Kiểm tra `loginWin === win` để tránh settle nhầm lượt.
- Người dùng đóng cửa sổ: `closed` handler đặt `loginWin = null`, gọi `settleLogin({ ok: false, status: 'cancelled', message: 'Bạn đã đóng cửa sổ đăng nhập.' })` nếu promise còn treo, rồi `restoreIslandAfterWorkspace()`.
- `logoutUth()`: `session.clearStorageData()` + `clearCache()` trên partition `persist:uth`; trả `{ ok, message }`. **Không** xoá snapshot/`localStorage` của app. Sau khi đăng xuất, snapshot vẫn `source: 'uth'` cho tới lần đồng bộ sau (khi đó cần đăng nhập lại).
- `checkUthAuth()`: `GET /my/courses.php`; trả `!isLoginPage(page)`; lỗi mạng → `false`.

### 9.2 `syncUth()` — các bước

1. `GET /my/courses.php` bằng `uthFetch` (`session.fetch`, `credentials: 'include'`, timeout 25 giây).
   - Nếu URL cuối là trang login hoặc HTML có `logintoken` / `id="login"` → trả `need-login` với thông báo.
   - `readSesskey(html)` lấy `"sesskey":"…"`; thiếu → `need-login`.
2. **Danh sách môn** (`resolveCourseLinks`): gọi Moodle AJAX `core_course_get_enrolled_courses_by_timeline_classification` với `{ classification: 'inprogress', limit: 100, offset: 0, sort: 'fullname' }`, rồi thử `'all'`.
   - AJAX gọi `POST /lib/ajax/service.php?sesskey=…&info=<method>` với body `[{ index: 0, methodname, args }]`.
   - Nếu phải dùng `all` → cảnh báo “Không xác định được học kỳ đang học…”.
   - Nếu cả hai trả rỗng/lỗi → **fallback**: parse link `/course/view.php?id=…` từ HTML `/my/courses.php` (đã tải ở bước 1). Không có link nào → `error` “Không tìm thấy môn học nào…”.
3. **Bảng điểm từng môn** (tuần tự): `GET /grade/report/user/index.php?id=<id>` → `parseGradeReport(parseDoc(html))` → `courseFromGradeReport({ ..., credits: 1 })`; đặt `creditsEstimated = true`, `shortName` từ `cleanCourseTitle`.
   - Nếu báo cáo chuyển về trang login → `LoginRequiredError` → dừng và trả `need-login`.
   - Môn lỗi khác (HTTP ≥ 400, timeout, parse…) → cảnh báo, bỏ qua môn đó. Môn không có dòng điểm → cảnh báo.
4. Nếu không còn môn nào → `error`. Nếu `isUsableUthCourses(courses)` sai (không có đầu điểm nào) → `error` “giữ nguyên dữ liệu cũ để tránh ghi đè nhầm”. Sau đó **luôn** thêm cảnh báo “LMS không cung cấp số tín chỉ: mỗi môn đang được tạm tính 1 tín chỉ trong GPA.”
5. **Lịch** (`getCalendarEvents`): `core_calendar_get_action_events_by_timesort` với `{ timesortfrom: now − 86 400, timesortto: now + 45×86 400, aftereventid: 0, limitnum: 100, limittononsuspendedevents: true }`; fallback `core_calendar_get_calendar_upcoming_view` `{ courseid: 0, categoryid: 0 }`; cả hai lỗi → cảnh báo, vẫn lưu điểm.
6. **Gắn deadline & task**: `enrichAssessmentsWithEvents` và `tasksFromCalendarEvents(events)` dùng chung `isDeadlineCalendarEvent` (bỏ `eventtype: open`, `isactionevent=false`, module `course`/`category`/`user`); sau đó lọc bỏ task trùng tên + thời hạn với đầu điểm (tránh lặp trên lịch).
7. **Học kỳ & hồ sơ**: `term` lấy từ tên môn đầu tiên (vd `HKI2627`); `termLabelFromCode` → “Học kỳ I · 2026–2027”; `profile = { term, termLabel, university: 'UTH' }` (không đọc tên sinh viên).
8. Trả `DesktopSyncResult` `{ ok: true, status: 'synced', payload, message: 'Đã đồng bộ N môn từ UTH (M môn có điểm) · K cảnh báo nhỏ' }`.

Lỗi tổng quát → `{ ok: false, status: 'error', message: 'Không đồng bộ được UTH: …' }`.

### 9.3 Mạng, timeout & gộp request

- `uthFetch(url, init)`: bọc `session.fetch` với `AbortController`; timeout **25 giây** (`UTH_REQUEST_TIMEOUT_MS = 25_000`); timeout → lỗi “UTH phản hồi quá lâu (quá 25 giây). Kiểm tra kết nối mạng rồi thử lại.”
- `fetchPage`: `GET` với `credentials: 'include'`; `response.status >= 400` → ném lỗi “Máy chủ UTH phản hồi lỗi <status> khi mở <url>.”
- `moodleAjax`: `POST` JSON; `status >= 400` → lỗi “Moodle AJAX phản hồi lỗi <status>.”; body không phải JSON → lỗi gợi ý phiên hết hạn; `result[0].error` → lỗi từ Moodle.
- `ipcMain.handle('dudu:uth:sync')`: nếu chưa có `syncInFlight` thì gán `syncInFlight = syncUth().finally(() => { syncInFlight = null; })`; mọi lời gọi song song (từ widget/dashboard/tray) nhận cùng promise → không mở nhiều luồng fetch. Renderer cũng có cờ `busyRef` / `syncing`.
- **Vì sao gọi UTH từ main?** Không phụ thuộc CORS/DOM của trang; dùng được `session` với cookie `persist:uth`; renderer không cần quyền mạng; login là cửa sổ trình duyệt thật. Đổi lại, main có quyền Node đầy đủ nên bề mặt tấn công lớn hơn — được giảm bởi renderer sandbox + preload whitelist + điều hướng hạn chế.

### 9.4 Trạng thái & thông báo

| Tình huống | Kết quả | UI |
| --- | --- | --- |
| Chưa đăng nhập / phiên hết hạn / thiếu sesskey | `need-login` | Widget: gợi ý Đăng nhập UTH; Dashboard: modal đăng nhập |
| Đăng nhập xong | `DesktopLoginResult.logged-in` | Tự gọi sync; toast “đang đồng bộ” |
| Không có môn / không đọc được đầu điểm | `error` | Toast lỗi; snapshot cũ giữ nguyên |
| Một vài môn/lịch lỗi | `synced` + `warnings` | Toast kèm “K cảnh báo nhỏ”; Cài đặt hiện chi tiết |
| Bản web bấm Đồng bộ / Đăng nhập | `not-desktop` | Modal hướng dẫn `npm start` |

## 10. Parser UTH (`src/lib/uthParser.ts`)

Hàm thuần, không gọi mạng; chạy trong main process với `linkedom` (`parseHTML(html)` → `Document`) và trong test jsdom. Là phần được test kỹ nhất (29 test).

| Hàm | Input → Output | Ghi chú |
| --- | --- | --- |
| `parseGradeReport(doc)` | `Document` → `{ rows, totalRows }` | Tìm bảng có hàng tiêu đề chứa “trọng số”/“điểm”/“tỷ lệ”; ưu tiên bảng có “Mục điểm”. Đọc cột trọng số, điểm, khoảng, tỷ lệ, phản hồi, đóng góp; chịu được bảng thiếu cột. Dòng “Tổng khóa học / Tổng hợp / Course total” tách vào `totalRows`. Tên nhiều dòng: dòng đầu là nhóm, các dòng sau là tên. Bỏ hàng không có số liệu. |
| `courseFromGradeReport(input)` | `report` → `Course` | `assessments` từ `assessmentFromGradeRow`; `progress` = trọng số đã chấm / tổng trọng số; `tone` theo thứ tự. **`currentScore` chỉ lấy từ dòng tổng Moodle khi toàn bộ trọng số đã chấm** (`|totalWeight − gradedWeight| < 0.05`): `total.percent / 10` hoặc `total.score / maxScore × 10`; nếu còn đầu điểm chưa chấm thì để trống để `analytics` tự tính trên phần đã chấm (tránh Moodle cộng coi như 0 hoặc lệch công thức kế hoạch kéo điểm). |
| `guessAssessmentKind(name, category)` | chuỗi → `AssessmentKind` | Ưu tiên: cuối kỳ/cuối kì/thi → `final`; giữa kỳ → `midterm`; đồ án/dự án → `project`; bài tập/báo cáo/thực hành/writing → `assignment`; trắc nghiệm/quiz/kiểm tra/test → `quiz`; chuyên cần/điểm danh → `attendance`; còn lại `other`. |
| `cleanCourseTitle(fullname, fallbackCode?)` | chuỗi LMS → `{ name, code?, term? }` | Tách `[HKI2627]` (hoặc `HK…`) thành `term`; bỏ tiền tố `[học kỳ] - [mã] - `; tách mã lớp ở cuối nếu giống mã (≤ 24 ký tự, có số / chữ in hoa / `_`). Ví dụ `[HKI2627] - [012012501903] - Mạch điện tử - CNS_CS1` → tên “Mạch điện tử”, mã `CNS_CS1`. |
| `termLabelFromCode(term?)` | `HKI2627` → `Học kỳ I · 2026–2027` | Hỗ trợ `HKI/HKII/HK1/HK2`, dấu cách/gạch; sai định dạng → `undefined`. |
| `parseMoodleCoursesJson(courses, baseUrl)` | mảng JSON → `UthCourseLink[]` | `id`, `fullname`/`displayname`/`shortname`; URL `course/view.php?id=`; bỏ dấu `/` cuối base. |
| `parseCourseLinksFromHtml(doc, baseUrl)` | `Document` → `UthCourseLink[]` | Quét `a[href*="course/view.php"]` (nhận cả link tương đối không có `/` đầu); chỉ `id` số; bỏ nhãn chung (“Khóa học”…); dedupe theo `id`, giữ text dài nhất. |
| `isDeadlineCalendarEvent(event)` | sự kiện Moodle → boolean | Helper dùng chung cho cả task lẫn gắn `dueAt`: loại `isactionevent === false`, module `course`/`category`/`user`, và **`eventtype === 'open'`** (thời điểm mở quiz/assignment, không phải hạn nộp); `eventtype` trống hoặc `due`/`close`/`gradingdue`… vẫn nhận. |
| `tasksFromCalendarEvents(events)` | sự kiện Moodle → `TaskItem[]` | Lọc bằng `isDeadlineCalendarEvent` + bỏ sự kiện không tên/thời gian; `timesort`/`timestart` (giây) → ISO; kind: `quiz`, `assign`, tên chứa từ “thi” độc lập (`/(^|\s)thi(\s|$)/i`) → `final`, còn lại `other`; id `uth-event-…`; sắp theo hạn. |
| `enrichAssessmentsWithEvents(courses, events)` | gắn `dueAt` cho đầu điểm trùng tên | Chỉ xét sự kiện qua `isDeadlineCalendarEvent` (cùng bộ lọc với task — không dùng event `open`/course/category/user để gắn hạn). Chuẩn hoá tên (bỏ dấu, chữ thường); khớp `===` hoặc chứa nhau; bỏ qua đầu điểm đã có `dueAt`/đã chấm. Gán `dueAt`; **giữ nguyên “quá hạn chỉ là quá hạn”** — chỉ đổi `not-graded → upcoming`, không bao giờ tự đặt `missing` (kể cả khi đã qua hạn). |
| `isUsableUthCourses(courses)` | boolean | Có ≥ 1 môn và ≥ 1 đầu điểm — guard trước khi ghi đè snapshot. |

**Hạn chế cố hữu của scraping:** parser phụ thuộc cấu trúc DOM/JSON của Moodle UTH. Nếu UTH đổi tên cột, đổi endpoint hoặc chặn AJAX, app có thể không đọc được (cảnh báo) hoặc đọc thiếu. Tín chỉ không có trong báo cáo điểm nên luôn là ước tính. Không có cơ chế xem lại đáp án vì UTH khoá phần review.

## 11. Nhắc deadline & thông báo

Nhắc deadline nằm ở renderer của widget (`src/island/IslandApp.tsx`), không phải timer ở main hay background service:

1. `useEffect` chạy khi `snapshot` đổi; **bỏ qua** nếu không có `window.dudu?.notify` (bản web), `settings.reminders` tắt, **hoặc `snapshot.source !== 'uth'`** — dữ liệu minh hoạ không bao giờ bắn thông báo.
2. `check()` gọi `getAttentionItems(snapshot, new Date())`, lọc `priority === 'urgent'`, có `dueAt`, **không** phải `low-score` (gồm deadline đầu điểm, mục missing, task tự thêm/lịch UTH — kể cả việc quá hạn vì quá hạn vẫn là `urgent`).
3. Lấy tối đa 3 việc; đọc `localStorage['dudu.notified.v1']`; bỏ qua việc đã nhắc trong **12 giờ**; gọi `window.dudu.notify({ title: 'DuDu x UTH · sắp tới hạn', body })`; ghi mốc `Date.now()`.
4. Chạy ngay khi effect chạy, sau đó `setInterval` mỗi **60 giây**. Khi snapshot hoặc bật/tắt nhắc thay đổi, timer được tạo lại.
5. Main (`ipcMain.handle('dudu:notify')`): nếu `Notification.isSupported()` → tạo `Notification` (`icon128.png`), bấm vào → `openDashboard('#/calendar')`.

Đặc điểm: chỉ nhắc khi **app đang chạy**; thông báo có thể trễ tới ~60 giây; `dudu.notified.v1` không tự dọn mốc cũ (nhỏ, chỉ id + timestamp); đổi giờ hệ thống có thể ảnh hưởng logic 12 giờ; khi `source === 'demo'` hoặc vừa **Đăng xuất UTH** (snapshot vẫn `source: 'uth'` cho tới lần sync sau) app vẫn có thể nhắc theo dữ liệu cũ cho tới khi đồng bộ lại.

## 12. Build, kiểm thử & CI

### 12.1 Script npm

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Vite dev server (dashboard + widget xem thử), host `127.0.0.1`, cổng 5174; không có Electron/UTH |
| `npm run build` | `tsc --noEmit` → `vite build` (`dist/`: dashboard + widget) → `node scripts/build-electron.mjs` (`dist-electron/`) |
| `npm run build:electron` | Chỉ esbuild main + preload |
| `npm start` | `prestart` chạy `npm run build`; sau đó `electron .` |
| `npm run preview` | `vite preview` host 127.0.0.1, cổng 4174 (bundle web) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | `vitest run`, jsdom, `tests/**/*.test.ts` |
| `npm run test:e2e` | `node scripts/e2e-smoke.mjs` — cần `dist/` đã build + Chrome/`CHROME_PATH` |
| `npm run screenshots` | `node scripts/screenshot.mjs` — cần `dist/` + Chrome/`CHROME_PATH` |
| `npm run package:win` | `node scripts/package-app.mjs` — cần `dist/` + `dist-electron/` |

### 12.2 Build pipeline

- `vite.config.ts`: `base: './'`; `build.rollupOptions.input = { dashboard: index.html, island: island.html }`; `outDir: dist`; `emptyOutDir: true`; `test.environment = 'jsdom'`, include `tests/**/*.test.ts`.
- `scripts/build-electron.mjs`: kiểm tra `dist/island.html`; xoá `dist-electron/`; esbuild 2 entry `electron/main.ts` + `electron/preload.ts` → `dist-electron/main.cjs` + `preload.cjs`; `bundle: true`, `platform: 'node'`, `format: 'cjs'`, `target: 'node22'`, `external: ['electron', 'linkedom']`, không sourcemap, không minify. `package.json` `main = dist-electron/main.cjs`; preload path `path.join(__dirname, 'preload.cjs')`.
- `prestart` bảo đảm `npm start` luôn build lại trước khi mở app; `npm run build && npx electron .` tương đương.
- `scripts/package-app.mjs`: yêu cầu `dist/island.html` + `dist-electron/main.cjs`; `@electron/packager` với `name`/`executableName: 'DuDu x UTH'`, `platform: 'win32'`, `arch: 'x64'`, `overwrite`, `asar: true`, `prune: true`, `appVersion: '0.1.0'`, `appCopyright`; ignore `.git`, `.github`, `docs`, `tests`, `scripts`, `src`, `screenshots-temp`, `release`, `README.md`, `.gitignore`, `.map`. Output: `release/DuDu x UTH-win32-x64/DuDu x UTH.exe`.
- `scripts/screenshot.mjs`: Vite preview 4174; Chrome headless (`playwright-core`); dashboard 1440×1250 (overview) / 1440×1120; mobile 390×844; widget viewport **400 × 400** (gọn) → **520 × 520** (chi tiết); lưu `docs/screenshots/01…10`. Ảnh 09/10 là preview nền trong suốt, widget thật 360/480.
- `scripts/e2e-smoke.mjs`: Vite preview 4188; Chrome headless; thao tác dashboard: 4 KPI `86|8.4|18|3`, 3 attention rows, 6 course cards, 2 radar rows, ghi 25 phút → `7 giờ 05`, lọc, kế hoạch kéo điểm 8.5, thêm deadline, Planner (dự kiến 8.6; lưu 8.9; đặt mục tiêu), tìm nhanh, chuông, xuất JSON, khôi phục mẫu, modal đồng bộ bản web; phải không có lỗi runtime. **37 assertion.** Không kiểm thử widget/Electron.
- `tests/`: `analytics.test.ts` (27) + `storage.test.ts` (13) + `uthParser.test.ts` (29) = **69 test**; fixture HTML trong `tests/fixtures/` (gồm bảng điểm tiếng Việt và biến thể tiếng Anh `moodle-grade-report-br.html`). Các test mới bao phủ: quá hạn không suy thành `missing`, bỏ eventtype `open`, validate ngày trong `isSnapshot`, `currentScore` chỉ khi fully graded, `mergeUthPayload` giữ task/`completed`/xoá studyLog demo.
- `node_modules`/`dist`/`dist-electron`/`release` được `.gitignore` bỏ qua.

### 12.3 CI (`.github/workflows/ci.yml`)

- Trigger: `push` lên `main`, `pull_request`, `workflow_dispatch`; `permissions: contents: read`; concurrency huỷ run cũ.
- `ubuntu-latest`, matrix **Node 22 & 24**, `timeout-minutes: 20`, `fail-fast: false`.
- Step: `actions/checkout@v4` → `actions/setup-node@v4` (cache npm) → `npm ci` → `npx tsc --noEmit` → `npm test` → `npm run build` → `npm run test:e2e` → upload artifact (chỉ Node 24): `dist/` + `dist-electron/`, tên `dudu-x-uth-build`, `if-no-files-found: error`, giữ 14 ngày.
- E2E dùng Chrome cài sẵn trên `ubuntu-latest` (fallback `/usr/bin/google-chrome`, `/usr/bin/chromium`); nếu runner không có Chrome, đặt `CHROME_PATH`.
- CI **không** chạy `npm start` (không có màn hình) và **không** chạy `package:win`.

## 13. Quyết định thiết kế & đánh đổi

| Quyết định | Lý do | Đánh đổi |
| --- | --- | --- |
| Widget vuông là UI chính, dashboard là cửa sổ phụ | Luôn thấy GPA/deadline mà không chiếm màn hình; gọn 360 px, mở rộng 480 px khi cần | Cửa sổ nổi `alwaysOnTop` có thể che nội dung khác; 360 px hẹp nên chỉ hiện việc ưu tiên |
| Widget bên trái, kéo được, nhớ vị trí | Không che nội dung chính giữa màn hình; người dùng tự đặt chỗ quen mắt; tray có mục đưa về vị trí mặc định | Phải lưu/đọc `island-window.json`, clamp theo `workArea`, xử lý event `moved` khi animation; chỉ lưu một anchor |
| Mở rộng/thu gọn animate cả bounds (~220 ms), giữ mép trái & tâm dọc | Cảm giác mượt, vị trí không nhảy; luôn nằm trong màn hình | Animation dùng `setBounds` từng tick 16 ms (không phải native); cần cờ `ignoreMovedUntil` |
| Tự thu gọn + ẩn widget khi mở dashboard/login, hiện lại khi đóng | Widget không che bảng điều khiển hay trang đăng nhập; quay lại đúng nhịp làm việc sau khi đóng | Phải bật lại `alwaysOnTop` khi hiện; nếu dashboard còn mở thì widget vẫn ẩn (có chủ đích); `second-instance`/shortcut có thể hiện lại widget |
| Electron thay cho web-only | Có cửa sổ nổi, tray, phím tắt toàn cục, phiên UTH thật, chạy local | Ứng dụng nặng hơn web; cần build/đóng gói theo nền tảng; main có quyền hệ thống |
| Gọi UTH từ main process | Dùng `session`/cookie, không vướng CORS, renderer không cần mạng | Phải tự xử lý login flow, redirect, sesskey, timeout/HTTP; khó test E2E hơn |
| Cửa sổ UTH để đăng nhập | Không lưu mật khẩu; người dùng thấy trang quen thuộc; tôn trọng luồng xác thực của trường | Phụ thuộc giao diện UTH; đóng cửa sổ giữa chừng → `cancelled`; cần cửa sổ riêng, ẩn widget khi mở |
| Partition `persist:uth` | Lần sau không phải đăng nhập lại; dùng chung session giữa login và fetch | Cookie phiên nằm trên đĩa; cần nút Đăng xuất + tài liệu xoá dữ liệu |
| Custom protocol `dudu://app` | Cùng origin cho widget + dashboard → chung `localStorage`; chạy trong asar | Tự viết handler file/MIME/path guard; cần `registerSchemesAsPrivileged` trước `ready` |
| Một `Snapshot` phẳng trong `localStorage` | Đơn giản, dễ export/import, đồng bộ giữa cửa sổ qua `storage` event | Giới hạn dung lượng; ghi cả snapshot mỗi lần; merge giữa các nguồn phải viết tay |
| Main trả payload, renderer tự gộp & lưu | Main không cần biết `localStorage`/UI state; một chỗ định nghĩa merge (`storage.ts`) | Hai cửa sổ đều phải gọi đúng `mergeUthPayload` + `saveSnapshot`; widget ghi khi sync từ widget |
| Gộp sync song song bằng `syncInFlight` | Một luồng fetch tại một thời điểm; tránh ghi đè/đọc UTH trùng | Người gọi thứ hai nhận cùng kết quả; muốn thử lại phải chờ lượt trước xong |
| Timeout 25 giây + kiểm tra HTTP ≥ 400 | Không treo UI khi mạng chậm; lỗi máy chủ hiện rõ thay vì parse rỗng | Request hợp lệ chậm hơn 25 giây bị coi là lỗi; người dùng cần thử lại |
| Quá hạn **không** suy thành `missing` | Bảng điểm không nói đã nộp hay chưa; tránh vu oan “Chưa nộp” và tránh trừ sai sức khoẻ học kỳ | Cần nhãn riêng “Quá hạn chưa có điểm”; `computeHealth` không trừ cho đầu điểm quá hạn chưa khai báo `missing` |
| Bỏ eventtype `open` khỏi task | `open` chỉ là thời điểm mở quiz/assignment, không phải hạn nộp | Có thể bỏ qua một mốc mở bài mà người dùng muốn thấy; deadline `due`/`close` vẫn lấy |
| Validate sâu `isSnapshot` (gồm ngày) | File JSON nhập tay/`localStorage` hỏng không làm vỡ dashboard; `ErrorBoundary` là lớp cuối | Code validate dài; vẫn không kiểm tra mọi ràng buộc nghiệp vụ (vd weight > 100) |
| Parser dùng `linkedom` | Nhẹ, thuần JS, không cần jsdom trong main; cùng code với test | Một số API DOM đầy đủ không có; lệ thuộc cấu trúc Moodle |
| Giữ deadline tay + `completed` khi merge | Người dùng không mất việc tự thêm sau đồng bộ; tick “đã xong” không bị reset | Logic merge phức tạp hơn; việc UTH cũ biến mất nếu không còn trong lịch mới |
| Xoá `studyLog` demo khi sync thật lần đầu | Không trộn 6h40 minh hoạ vào nhật ký thật | Người dùng đã ghi phút khi còn ở chế độ demo cũng bị xoá (đã ghi rõ trong README) |
| Nhắc deadline ở renderer, `setInterval` 60 s, chỉ `source === 'uth'` | Đơn giản, dùng được `getAttentionItems` + `localStorage`; widget luôn sống; không nhắc dữ liệu ảo | Chỉ khi app chạy; trễ ~60 s; không dùng được khi app tắt (không có background service) |
| Planner lưu `localStorage` riêng | Không làm bẩn snapshot điểm thật; reset mẫu xoá riêng | Không có trong JSON xuất; khác kho với snapshot |
| `@electron/packager` thay electron-builder | Nhanh, không cấu hình installer; bản portable đơn giản | Chỉ đóng gói thư mục, không installer/auto-update/ký số |
| Không thư viện UI | Kiểm soát bản sắc thiết kế, bundle nhỏ | Tốn công CSS responsive, a11y |

## 14. Giới hạn kỹ thuật & nợ kỹ thuật

- **Chưa test live với tài khoản UTH thật.** Logic sync/parser mới được kiểm chứng bằng fixture + unit test + rà soát; cần một lần chạy thật để xác nhận cấu trúc Moodle hiện tại của UTH (tên cột, JSON lịch, redirect đăng nhập, HTTP status).
- **Không xem lại đáp án:** UTH khoá phần review; ngoài phạm vi app.
- **Tín chỉ ước tính:** `credits = 1`/môn + `creditsEstimated = true`; widget hiển thị `*` / “ước tính”; `syncUth` luôn thêm cảnh báo; chưa có UI sửa tín chỉ; GPA/Planner là bình quân tạm tính.
- **Hồ sơ chưa lấy từ UTH:** `syncUth` chỉ trả `term`, `termLabel`, `university`; tên/chữ viết tắt giữ từ snapshot trước (demo hoặc JSON đã nhập) — **không có UI đổi tên**; người dùng tài khoản khác cần sửa `profile.name`/`profile.initials` trong JSON trước khi nhập. `creditsGoal` không có UI chỉnh và không được cập nhật (mặc định 24). Nhãn “ước tính” của tín chỉ: Dashboard `· tín chỉ ước tính`, widget chi tiết `· ước tính`, widget gọn `*` + tooltip.
- **Lần sync thật đầu tiên xoá `studyLog` demo** (kể cả phút tự ghi khi đang demo) — hành vi có chủ đích, đã ghi trong README; nếu muốn giữ phải Xuất JSON trước.
- **Chưa có E2E cho Electron/UTH:** `test:e2e` chỉ chạy bundle web dashboard trong Chrome headless; không kiểm tra BrowserWindow, widget, tray, phím tắt, protocol, vị trí kéo, cửa sổ đăng nhập, notification. Unit test không bao phủ component React/island.
- **Không đóng gói/kiểm thử macOS, Linux:** `package:win` chỉ tạo bản win32-x64; chưa ký số; chưa có auto-update.
- **Nhắc deadline:** chỉ khi app chạy **và** `source === 'uth'`; `dudu.notified.v1` không dọn mốc cũ; tối đa 3 thông báo/lượt; chỉ `urgent` (≤24h/quá hạn); không nhắc điểm thấp; Focus Assist có thể chặn. Sau khi **Đăng xuất UTH**, snapshot vẫn `source: 'uth'` nên nhắc có thể tiếp tục theo dữ liệu cũ tới lần sync sau.
- **Widget:** một anchor duy nhất (`island-window.json`), không phải mỗi màn hình một vị trí; nếu màn hình đổi khiến anchor ngoài `workArea` → về mặc định; chưa có UI chọn màn hình/snap cạnh; `island.hide()` và `dudu:uth:check` là API dự phòng; `island.setExpanded(expanded, height?)` còn tham số `height` nhưng main bỏ qua; nhãn tray vẫn dùng chữ “đảo”.
- **Mặc định widget lệch nhẹ so với DESIGN_NOTES** (`+24` & giữa dọc thay vì `16` & gần 1/3 trên) — chấp nhận được, nhưng nên đồng bộ lại tài liệu thiết kế nếu muốn khớp tuyệt đối.
- **CSP dùng `style-src 'unsafe-inline'`** vì React đặt style nội tuyến cho thanh tiến độ/slider; `script-src` vẫn chỉ `'self'` (không inline/eval). `connect-src` của dashboard mở `ws: wss:` cho HMR khi dev; island chặt hơn — preview island bằng Vite dev có thể bị hạn chế HMR (không ảnh hưởng production).
- **Tồn dư nhỏ:** `scripts/make-icons.py` vẽ icon “d” cũ (chưa phải logo mầm cây đang dùng trong UI); `docs/design/DESIGN_BRIEF.md` là brief gốc kèm ghi chú lịch sử (không phải tài liệu hiện hành).
- **Bảo mật dữ liệu:** không mã hoá at-rest; dựa vào tài khoản Windows + thư mục userData.
- **Không hỗ trợ nhiều tài khoản/học kỳ:** một partition UTH, một snapshot.
- **`localStorage` đồng bộ giữa hai cửa sổ** dựa trên `storage` event; nếu ghi cùng lúc (sync từ cả hai cửa sổ) có thể “last write wins”. `syncInFlight` gộp fetch ở main nhưng hai renderer vẫn có thể cùng merge/save theo thứ tự khác nhau (hiếm).
- **Không dùng state manager / router library:** đơn giản, nhưng khi state lớn thêm có thể cần refactor.

## 15. Bản đồ mã nguồn

| Đường dẫn | Trách nhiệm |
| --- | --- |
| `electron/main.ts` | Vòng đời app; protocol `dudu://app`; cửa sổ widget/dashboard/login; vị trí & kích thước widget (`island-window.json`); tray; phím tắt; IPC; thông báo; login flow; gộp sync |
| `electron/preload.ts` | `contextBridge.exposeInMainWorld('dudu', …)` — island, uth, notify, onCommand |
| `electron/uth.ts` | Phiên `persist:uth`; `checkUthAuth`, `syncUth`, `logoutUth`; `uthFetch` (timeout 25 s, HTTP status), Moodle AJAX, báo cáo điểm, lịch; `linkedom` |
| `island.html` | Entry HTML của widget vuông |
| `index.html` | Entry HTML của dashboard |
| `src/island/main.tsx` | Mount React cho widget |
| `src/island/IslandApp.tsx` | Toàn bộ UI/state/hành vi của widget vuông + nhắc deadline |
| `src/island/island.css` | Style widget (nền tối, trong suốt, kéo cửa sổ, hai state gọn/chi tiết, responsive, reduced motion) |
| `src/App.tsx` | State snapshot dashboard, routing, sync/login, modal, toast, command palette, ghi phút học |
| `src/main.tsx` | Mount dashboard + ErrorBoundary + font/CSS |
| `src/types.ts` | Kiểu dữ liệu (Snapshot, Course, Desktop*Result, UthSyncPayload…) |
| `src/styles.css` | Design tokens + toàn bộ giao diện dashboard responsive |
| `src/screens/Dashboard.tsx` | Tổng quan, KPI, radar, nhịp học, CTA Planner |
| `src/screens/Courses.tsx` | Danh sách + lọc/tìm môn |
| `src/screens/CourseDetail.tsx` | Bảng đầu điểm, kế hoạch kéo điểm, lịch môn, nhãn quá hạn |
| `src/screens/Grades.tsx` | KPI điểm, “Cần cải thiện”, bảng đầu điểm, nhãn quá hạn |
| `src/screens/CalendarPage.tsx` | Tuần, deadline 4 tab (Sắp tới/Quá hạn/Tất cả/Đã xong), thêm deadline, tick task |
| `src/screens/Planner.tsx` | Kịch bản GPA, slider, lưu kịch bản, đặt mục tiêu |
| `src/screens/Settings.tsx` | Cài đặt, kết nối UTH (đăng nhập/đồng bộ/đăng xuất), export/import JSON, khôi phục mẫu |
| `src/components/Navigation.tsx` | Sidebar, topbar, mobile nav, brand |
| `src/components/CommandPalette.tsx` | Tìm nhanh Ctrl K |
| `src/components/ErrorBoundary.tsx` | Màn hình lỗi render + tải lại/khôi phục dữ liệu mẫu |
| `src/components/ui.tsx` | Ring, Sparkline, ProgressBar, Modal, PriorityBadge, DemoBadge… |
| `src/lib/analytics.ts` | Công thức GPA, sức khoẻ, ưu tiên, nhịp học (quá hạn không suy thành `missing`) |
| `src/lib/date.ts` | Định dạng ngày/giờ VN, tuần, streak helpers |
| `src/lib/routes.ts` | Parse hash → view |
| `src/lib/storage.ts` | `isSnapshot` sâu (gồm ngày), load/save/subscribe `localStorage`, `mergeUthPayload` |
| `src/lib/desktop.ts` | Kiểu `window.dudu`, `isDesktopApp`, `requestUthSync`, `requestUthLogin` |
| `src/lib/uthParser.ts` | Parser thuần cho Moodle (bảng điểm, tên môn, link, lịch; bỏ `open`; không suy `missing`) |
| `src/data/demo.ts` | Fixture minh hoạ có ngày tương đối |
| `scripts/build-electron.mjs` | Bundle main + preload → `dist-electron/` |
| `scripts/e2e-smoke.mjs` | E2E smoke cho bundle web dashboard |
| `scripts/package-app.mjs` | Đóng gói portable Windows x64 bằng `@electron/packager` |
| `scripts/screenshot.mjs` | Chụp ảnh docs/screenshots/01…10 (widget preview 400/520) |
| `tests/` | Vitest + jsdom: analytics (27), storage (13), uthParser (29); fixture Moodle |
| `docs/design/` | Figma exports (07–08 widget vuông; 05–06 tham khảo), `reference-pinterest.webp`, DESIGN_NOTES/BRIEF |
| `docs/screenshots/` | 01…08 dashboard/mobile, 09–10 widget preview |
| `docs/PRIVACY.md` | Quyền riêng tư & bảo mật |
| `.github/workflows/ci.yml` | CI: typecheck, test, build, E2E, artifact |

Xem thêm: [README](../README.md) · [PRIVACY](./PRIVACY.md) · [DESIGN_NOTES](./design/DESIGN_NOTES.md).
