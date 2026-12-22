# Kiến trúc — DuDu × UTH (v2)

> Tài liệu kỹ thuật cho dev: v2 thêm gì so với v1, dữ liệu đi đâu, widget vuông được đặt/kéo/nhớ vị trí thế nào, đồng bộ tin cậy hoạt động ra sao, tài khoản UTH được lưu mã hoá thế nào và “Tối nay học gì?” được lập kế hoạch ra sao. Đối chiếu mã nguồn **v0.2.0** (tháng 12/2026) — React 19 + Vite + TypeScript + Electron 45.

- [1. Tổng quan](#1-tổng-quan)
- [2. Tiến trình, cửa sổ & vị trí widget](#2-tiến-trình-cửa-sổ--vị-trí-widget)
- [3. `dudu://app`, preload, IPC & cô lập](#3-duduapp-preload-ipc--cô-lập)
- [4. Mô hình dữ liệu v2](#4-mô-hình-dữ-liệu-v2)
- [5. Lưu trữ, validate & gộp đồng bộ tin cậy](#5-lưu-trữ-validate--gộp-đồng-bộ-tin-cậy)
- [6. Tài khoản UTH, DPAPI & tự đăng nhập](#6-tài-khoản-uth-dpapi--tự-đăng-nhập)
- [7. Widget vuông v2](#7-widget-vuông-v2)
- [8. Dashboard v2 & Cài đặt](#8-dashboard-v2--cài-đặt)
- [9. Ưu tiên, dismissals & nhắc deadline](#9-ưu-tiên-dismissals--nhắc-deadline)
- [10. “Tối nay học gì?” — Tonight planner](#10-tối-nay-học-gì--tonight-planner)
- [11. “Có gì mới trên UTH?” — syncDiff](#11-có-gì-mới-trên-uth--syncdiff)
- [12. Analytics & công thức](#12-analytics--công-thức)
- [13. Parser UTH](#13-parser-uth)
- [14. Build, kiểm thử & CI](#14-build-kiểm-thử--ci)
- [15. Quyết định thiết kế & đánh đổi](#15-quyết-định-thiết-kế--đánh-đổi)
- [16. Giới hạn kỹ thuật & nợ kỹ thuật](#16-giới-hạn-kỹ-thuật--nợ-kỹ-thuật)
- [17. Bản đồ mã nguồn](#17-bản-đồ-mã-nguồn)

## 1. Tổng quan

**DuDu × UTH** là ứng dụng desktop **Electron** (Windows x64 là nền tảng đóng gói) gồm hai giao diện dùng chung một kho dữ liệu:

1. **Widget vuông** — cửa sổ nổi, không khung, trong suốt, luôn trên cùng: **gọn 360 × 360** ↔ **chi tiết 480 × 480**; mặc định sát trái màn hình, kéo được bằng header, nhớ vị trí. Đây là **UI chính**.
2. **Dashboard** — cửa sổ đầy đủ 1440 × 960 (tối thiểu 1020 × 700), mở từ widget/tray, gồm 8 màn hình (thêm **Tối nay học gì**).

V2 giữ nguyên khung Electron/vị trí/widget của v1 và bổ sung: **nhận diện mới** (nền giấy `#F6F4ED`, xanh rừng `#123D32`/`#07594B`, CTA lime `#DDF0AF`, mint `#E4F3E8`; brand **DuDu × UTH**; sidebar “Góc học tập”; lời chào “Tối rồi, Tú ơi!” / “Khuya rồi”), **quick actions + Hoàn tác** trên widget, **Tối nay học gì?**, **“Có gì mới trên UTH?”**, **đồng bộ tin cậy theo từng nguồn**, **tín chỉ sửa được**, **lưu tài khoản UTH mã hoá DPAPI + tự đăng nhập + tự đồng bộ nền 10 phút**, và bỏ vòng sức khoẻ khỏi widget.

> **Tên gọi trong mã nguồn:** widget vẫn được gọi là `island` (`src/island/`, `IslandApp.tsx`, `island.css`, `island.html`, `islandWin`, `dudu:island:*`, `window.dudu.island`) vì là tên lịch sử từ phương án pill “Dynamic Island” v1 (chỉ còn trong `docs/design/figma/05–06` và `DESIGN_NOTES.md` để tham khảo). Giao diện v2 là **widget vuông**.

| Tầng | Công nghệ | Vai trò |
| --- | --- | --- |
| Vỏ desktop | Electron 45 (main + preload + renderer), esbuild | Cửa sổ, tray, phím tắt, protocol, IPC, phiên UTH, DPAPI, auto-sync |
| Giao diện | React 19 + TypeScript strict + CSS thuần | Widget vuông, dashboard 8 màn hình, modal, command palette |
| Theme v2 | `src/v2.css` (đè lên `src/styles.css`) + `src/island/island.css` viết lại | Nền giấy, xanh rừng, CTA lime, hero, Tonight, Settings |
| Build | Vite (`base: './'`, 2 HTML input) + esbuild | `dist/` (dashboard + widget), `dist-electron/` (main + preload CJS) |
| Logic thuần | TypeScript trong `src/lib/` | analytics, studyPlan, syncDiff, storage, parser, date, routes, desktop |
| Đọc UTH | `electron/uth.ts` + `electron/credentials.ts` + `linkedom` + Chromium `session`/`safeStorage` | Đăng nhập form/cửa sổ, tự đăng nhập, AJAX Moodle, báo cáo điểm, lịch, hồ sơ |
| Kiểm thử | Vitest + jsdom (unit), Playwright + Chrome (E2E web) | **89 unit test / 4 file**; **49 assertion E2E** |
| Điều phối | GitHub Actions | Node 22 & 24: typecheck → test → build → E2E → artifact |

**Nguyên tắc thiết kế**

1. **Local-first.** Snapshot, kịch bản GPA, mốc nhắc, vị trí widget, tài khoản đã lưu (mã hoá) và phiên UTH nằm trong thư mục dữ liệu Electron. Không có server của dự án.
2. **Một nguồn sự thật ở UI.** `App.tsx` (dashboard) và `IslandApp.tsx` (widget) mỗi bên giữ một `Snapshot`; cùng đọc/ghi `localStorage` origin `dudu://app`, nghe `storage` event của nhau. Main không giữ state snapshot (chỉ giữ vị trí widget).
3. **Logic thuần tách khỏi React/DOM.** `analytics.ts`, `studyPlan.ts`, `syncDiff.ts`, `date.ts`, `routes.ts` là hàm thuần; `uthParser.ts` chỉ nhận DOM/chuỗi, không gọi mạng.
4. **Main lo “hệ điều hành”, renderer lo “học tập”.** Đăng nhập/đọc UTH, DPAPI, vị trí widget ở main; renderer gọi qua `window.dudu`, nhận payload rồi tự gộp/lưu.
5. **Đồng bộ tin cậy.** Không xoá dữ liệu tốt gần nhất vì một nguồn lỗi; không báo “Đã đồng bộ” khi chỉ đọc được một phần.
6. **UI ưu tiên hành động.** Widget trả lời “việc gì tiếp theo?” kèm nút làm ngay; “Tối nay học gì?” chia việc vừa sức và nói rõ phần phải dời.

## 2. Tiến trình, cửa sổ & vị trí widget

```mermaid
flowchart TB
  subgraph MAIN["Electron main process (Node) — electron/main.ts"]
    Proto["dudu://app protocol → dist/"]
    IPC["ipcMain handlers"]
    WinIsland["islandWin — widget 360×360 ↔ 480×480"]
    WinDash["dashboardWin 1440×960"]
    WinLogin["loginWin 1120×820 (persist:uth)"]
    Tray["Tray + menu"]
    Shortcut["globalShortcut Alt+Shift+D"]
    Anchor["island-window.json (x, centerY)"]
    Auth["uth.ts — syncUth / loginWithCredentials / loginUth / logoutUth / checkUthAuth"]
    Creds["credentials.ts — safeStorage/DPAPI → uth-account.bin"]
    Auto["syncWithAutoLogin · syncInFlight"]
  end

  subgraph RENDERER["Renderer (sandbox, contextIsolation)"]
    Island["island.html → IslandApp.tsx (auto-sync 10′)"]
    Dash["index.html → App.tsx (8 màn hình)"]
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
  IPC --> Creds
  Anchor --> WinIsland
  WinIsland --> Anchor
  Auth <--> WinLogin
  Auth -->|"session.fetch (persist:uth)"| Moodle["courses.ut.edu.vn — Moodle AJAX + báo cáo điểm + lịch + hồ sơ"]
  Auto --> Auth
  Auto --> Creds
  Tray --> WinIsland
  Tray --> WinDash
  Shortcut --> WinIsland
  Island <-->|"localStorage dudu://app"| LS[("dudu.snapshot.v1 · dudu.planner.v1 · dudu.notified.v1")]
  Dash <--> LS

  classDef ext fill:#e4f3e8,stroke:#4e8068,color:#123d32;
  class Moodle ext;
```

**Cửa sổ** (giữ như v1, chỉ đổi tên/title)

| Cửa sổ | Kích thước | Thuộc tính chính | Mục đích |
| --- | --- | --- | --- |
| **Widget** (`islandWin`) | gọn 360 × 360 ↔ chi tiết 480 × 480 (animation ~220 ms) | `frame: false`, `transparent: true`, `alwaysOnTop` (`screen-saver`), `skipTaskbar`, mọi workspace + full-screen, `movable: true`, `hasShadow: false`, `showInactive()`; tạm ẩn khi mở dashboard/login | UI chính; mặc định sát trái, giữa dọc (`x = workArea.x + 24`); kéo được; nhớ vị trí |
| **Dashboard** (`dashboardWin`) | 1440 × 960; min 1020 × 700 | `autoHideMenuBar`, nền `#f6f4ee`, một instance; mở lại (kể cả đang minimize) → restore + nạp hash mới + focus; mở → ẩn widget; đóng → hiện lại | 8 màn hình đầy đủ |
| **Đăng nhập UTH** (`loginWin`) | 1120 × 820; min 860 × 620 | `partition: 'persist:uth'`, **không preload**, sandbox, không Node; mở `/login/index.php`; tự đóng khi phát hiện đã đăng nhập; mở → ẩn widget; đóng → hiện lại | Đăng nhập UTH trong app (không lưu tài khoản) |

Widget + dashboard dùng chung `preload.cjs`, bảo vệ bởi `secureWindow()` (mục 3.4); cửa sổ đăng nhập cố ý không áp `secureWindow` vì cần điều hướng UTH.

### 2.1 Vị trí & kích thước widget (không đổi so với v1)

Hằng số: `ISLAND_COMPACT_WIDTH/HEIGHT = 360`, `ISLAND_DETAIL_WIDTH/HEIGHT = 480`, `WINDOW_STATE_FILE = 'island-window.json'`. File trạng thái: `app.getPath('userData')/island-window.json`; chạy với `--user-data-dir` thì cả anchor, `localStorage`, `persist:uth` và `uth-account.bin` đổi theo thư mục đó.

- `defaultIslandAnchor()`: `x = workArea.x + 24`, `centerY = workArea.y + height / 2` màn hình chính.
- `loadIslandAnchor()`: đọc `{ version: 1, x, centerY }`; kiểm tra số hữu hạn + nằm trong `workArea` (x ∈ [area.x, area.x + width − 120], centerY ∈ [area.y + 40, area.y + height − 40], màn hình gần `(x + 120, centerY)`); sai → mặc định.
- `saveIslandAnchor()`: ghi sau mỗi lần kéo thật; lỗi ghi chỉ `console.warn`.
- `targetIslandBounds(expanded)`: chọn width/height; màn hình gần `(anchor.x + min(width, 360)/2, anchor.centerY)`; `x = clamp(anchor.x, area.x, area.x + area.width − width)`; `y = clamp(anchor.centerY − height/2, area.y, area.y + area.height − height)` → giữ **mép trái + tâm dọc** khi đổi cỡ.
- `islandWin.on('moved')`: bỏ qua nếu đang animation hoặc trong `ignoreMovedUntil`; cập nhật anchor từ bounds (`x`, `y + height/2`) + `saveIslandAnchor()`. **Anchor chỉ đổi khi người dùng kéo thật**, không đổi khi animate.
- `setIslandExpanded(expanded)`: lưu `islandExpanded`, gọi `animateIslandTo(expanded)`; IPC `dudu:island:set-expanded` bỏ qua tham số `height?` còn trong preload.
- `animateIslandTo(expanded)`: nội suy `x, y, width, height` trong **220 ms** (tick 16 ms, ease-out `1 − (1−t)³`), đặt `ignoreMovedUntil = now + 220 + 250`; xong → `setBounds(target)`.
- `resetIslandPosition()` (tray **Đưa widget về bên trái màn hình**): anchor = mặc định, animate tới `islandExpanded`, ghi file.

**Nhường chỗ cho workspace:** `hideIslandForWorkspace()` (gọi trong `openDashboard()` và `loginUth()`): gửi `dudu:command='collapse-island'`, `setAlwaysOnTop(false)`, `hide()`. `restoreIslandAfterWorkspace()` (khi dashboard/login `closed`): bỏ qua nếu còn dashboard/login; tạo lại widget nếu chưa có; nếu đang ẩn → bật `alwaysOnTop` + `showInactive()`. `Alt+Shift+D`/tray khi widget ẩn vẫn `showInactive()` trước khi gửi lệnh.

### 2.2 Vòng đời, tray & phím tắt

- Một phiên (single-instance lock). `app.setName('DuDu × UTH')`; Windows `app.setAppUserModelId('com.dudu.uth')`.
- `second-instance`: ưu tiên **dashboard** (restore nếu minimize → show → focus), rồi **login**, rồi **widget**.
- `whenReady`: `Menu.setApplicationMenu(null)` → `registerAppProtocol()` → `registerIpc()` → `createIslandWindow()` → đăng ký `Alt+Shift+D` (lưu `shortcutAvailable`) → `buildTray()`.
- `before-quit`: dừng timer animation, `globalShortcut.unregisterAll()`. `window-all-closed`: thoát (trừ macOS).
- Tray (v2 đổi nhãn “widget”): **Mở / thu gọn widget DuDu × UTH**, **Đưa widget về bên trái màn hình** (`resetIslandPosition`), **Mở bảng điều khiển**, **Đồng bộ UTH** (`triggerSyncFromTray`), nhãn `Phím tắt: Alt+Shift+D` / `(đang bị chiếm)`, **Thoát DuDu × UTH**. Nháy đúp tray → mở dashboard.
- `triggerSyncFromTray()`: dashboard đang mở → show/focus dashboard + `'sync'`; nếu không → bật `alwaysOnTop`, show widget nếu cần, gửi `'sync'` cho widget.
- **Tự đồng bộ nền nằm ở renderer của widget** (không phải timer main): khi `loaded` + `isDesktopApp()` → `setTimeout(autoSync, 1200)` rồi `setInterval(autoSync, 10 * 60_000)`. `autoSync` **bỏ qua** khi `busyRef` đang bận (dùng **chung cờ với nút đồng bộ tay trong widget** → không chạy chồng; nếu dashboard + widget cùng đồng bộ một payload, merge lần hai giữ `sync.changes`), khi `needsLoginRef` (đã báo cần đăng nhập — khỏi lặp auto-login sai mỗi 10 phút) hoặc khi `source==='demo'` và `localStorage['dudu.demoPinned.v1']==='1'` (vừa Khôi phục dữ liệu mẫu). Khi chạy: đặt `busyRef=true` **và** `setBusy(true)`; `requestUthSync()` → IPC → `syncWithAutoLogin()`; `ok` → `mergeUthPayload` + `saveSnapshot` (widget ghi, dashboard nhận `storage` event) + `flagNeedsLogin(false)`; `wasDemo` → notice; `need-login` khi (`source==='uth'` **hoặc** `response.autoLoginFailed`) và chưa cảnh báo → `flagNeedsLogin(true)` + notice **`response.message`** một lần; lỗi mạng **im lặng** (bấm tay mới báo); `finally busyRef=false` + `setBusy(false)`. Auto-sync **không** xoá `demoPinned`; chỉ đồng bộ tay thành công (`syncNow`/`handleSync`) mới xoá cờ. `replaceSnapshot` tự clear `needsLogin` khi nhận snapshot UTH mới hơn (`syncedAt` đổi — dashboard vừa đăng nhập/đồng bộ). **Đã sửa theo QA v2:** `syncNow` bấm tay khi `need-login` cũng dùng `response.message`; `autoLoginFailed` dừng auto-login kể cả demo không pin; `autoSync` set `busy` nên nút tay hiện “Đang xử lý…” thay vì bị bỏ qua im lặng; merge cùng `sync.at` giữ `changes`.

## 3. `dudu://app`, preload, IPC & cô lập

### 3.1 Protocol `dudu://app`

Giữ như v1: `registerSchemesAsPrivileged` (`standard`, `secure`, `supportFetchAPI`, `corsEnabled`, `stream`) → `protocol.handle('dudu', ...)` phục vụ file trong `dist/` (app.getAppPath()/dist); `/` → `index.html`; chặn path traversal (`normalize` + `startsWith(distDir + sep)` → 403); MIME theo đuôi; `cache-control: no-cache`; thiếu → 404. Widget và dashboard **cùng origin `dudu://app`** nên chung `localStorage` + `storage` event. Ảnh brand (`./brand/dudu-avatar.png`, `./brand/uth-logo.png`) được Vite copy từ `public/` sang `dist/`.

### 3.2 Preload — `window.dudu` (v2 có thêm tài khoản & mở link)

| API | Chữ ký | IPC / hành vi main |
| --- | --- | --- |
| `isElectron`, `platform`, `appVersion` | — | cờ nhận biết / nền tảng / `'0.2.0'` (khớp `package.json`) |
| `island.setExpanded(expanded, height?)` | `Promise<void>` | `dudu:island:set-expanded` → `setIslandExpanded` (bỏ qua `height`) |
| `island.openDashboard(hash?)` | `Promise<void>` | `dudu:island:open-dashboard` → `openDashboard` |
| `island.hide()` | `Promise<void>` | `dudu:island:hide` → `hide()` *(API dự phòng, UI chưa dùng)* |
| `uth.sync()` | `Promise<DesktopSyncResult>` | `dudu:uth:sync` → `syncWithAutoLogin()`, gộp qua `syncInFlight` |
| `uth.login()` | `Promise<DesktopLoginResult>` | `dudu:uth:login` → `loginUth()` (cửa sổ UTH) |
| `uth.loginWithPassword({username,password,remember?})` | `Promise<DesktopLoginResult>` | `dudu:uth:login-password` → `loginWithCredentials` (luôn `logoutUth()` xoá phiên cũ trước để xác minh đúng cặp mới); nếu ok: `remember !== false` → `saveUthAccount` → trả `{...result, saved: true}` (lỗi lưu → `ok:true, saved:false` + cảnh báo trong `message`), ngược lại `clearUthAccount()` + `saved:false` |
| `uth.account()` | `Promise<{hasSaved, username}>` | `dudu:uth:account` → `getUthAccountHint()` |
| `uth.check()` | `Promise<{loggedIn}>` | `dudu:uth:check` → `checkUthAuth()` *(UI chưa dùng)* |
| `uth.logout()` | `Promise<{ok,message}>` | `dudu:uth:logout` → `clearUthAccount()` + `logoutUth()` |
| `notify({title, body})` | `Promise<void>` | `dudu:notify` → Electron `Notification`; click → `openDashboard('#/calendar')` |
| `openExternal(url)` | `Promise<boolean>` | `dudu:open-external` → chỉ mở `https://courses.ut.edu.vn/...` bằng `shell.openExternal` |
| `onCommand(cb)` | `() => () => void` | nghe `dudu:command`: `'toggle-island'`, `'collapse-island'`, `'sync'` |

IPC main gồm các kênh trên (`dudu:island:set-expanded/open-dashboard/hide`, `dudu:uth:sync/login-password/account/login/check/logout`, `dudu:notify`, `dudu:open-external`). Lệnh `'sync'`: dashboard → `handleSync`; widget → mở rộng nếu đang gọn rồi chạy hành động chính (`Đăng nhập UTH` nếu demo/`needsLogin`, ngược lại `Đồng bộ UTH`).

### 3.3 Cô lập, điều hướng & CSP (giữ v1)

- Mọi `BrowserWindow`: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; widget/dashboard dùng preload; login không preload.
- `secureWindow` (widget + dashboard): `setWindowOpenHandler` → `http(s)` mở `shell.openExternal`, luôn deny; `will-navigate` chỉ cho `dudu://app/`, còn lại preventDefault + mở ngoài nếu `http(s)`.
- Login window được điều hướng tự do trong UTH, không cầu nối vào app; dữ liệu chỉ về qua `session.fetch`.
- `dudu://` chỉ phục vụ `dist/`; renderer không gọi mạng trực tiếp tới UTH.
- **CSP** (meta trong HTML): `index.html` — `default-src 'self' blob: data:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; base-uri 'none'; form-action 'none'`; `island.html` — `default-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'`. `unsafe-inline` cho style chỉ vì React đặt style nội tuyến; `script-src` không inline/eval.
- **Mở link UTH:** nút “Mở bài” của widget dùng `openExternal` IPC (whitelist `https://courses.ut.edu.vn/`); liên kết ngoài khác (GitHub/Figma trong Cài đặt) đi qua `setWindowOpenHandler` của `secureWindow`.

## 4. Mô hình dữ liệu v2

Định nghĩa tại [`src/types.ts`](../src/types.ts). V2 thêm:

| Kiểu / trường | Ý nghĩa |
| --- | --- |
| `Snapshot.sync?: SnapshotSync` | Trạng thái lần đồng bộ gần nhất — để UI không báo “Đã đồng bộ” khi chỉ đọc được một phần. |
| `Snapshot.attention?: AttentionDismissals` | `{ handled?: Record<id, ISO>; snoozed?: Record<id, ISO> }` — việc đã **Xong** / **Hoãn 1h** trên widget. |
| `SnapshotSync` | `{ at, partial, gradesAt: string\|null, calendarAt: string\|null, calendarOk, coursesTotal, coursesUpdated, coursesFailed, changes?: SyncChange[] }`. |
| `SyncChange` / `SyncChangeKind` | `{ id, kind, text, courseId?, courseName? }`; kind: `grade-added`, `grade-changed`, `deadline-added`, `deadline-moved`, `deadline-removed`, `course-added`, `course-removed`. |
| `UthSyncReport` | `{ at, coursesTotal, coursesOk[], coursesFailed[], coursesEmpty[], calendarOk, calendarError?, profileOk }` — gửi kèm payload để renderer biết phần nào lỗi. |
| `UthSyncPayload.report?` | báo cáo từng phần (trước đây chỉ có `courses/tasks/profile/warnings`). |
| `DesktopSyncStatus` | thêm **`'partial'`**: `synced \| partial \| need-login \| error \| cancelled \| not-desktop`. |
| `AttentionItem` | thêm `taskId?` (để “Xong” đặt `completed=true` cho task) và `url?` (link thẳng tới hoạt động UTH nếu có). |
| `DesktopLoginResult.saved?` | **mới:** chỉ luồng form — mật khẩu có thực sự được lưu mã hoá hay không; Settings chỉ báo “đã lưu mã hoá” khi `saved && info.hasSaved`. |
| `DesktopSyncResult.autoLoginFailed?` | **mới:** `need-login` nhưng đã thử tự đăng nhập bằng tài khoản đã lưu và thất bại — auto-sync dừng thử lại (kể cả khi `source==='demo'`) và bật trạng thái Đăng nhập UTH. |

Các kiểu cũ giữ nguyên: `Snapshot` (`version:1`, `source`, `syncedAt`, `profile`, `courses`, `tasks`, `studyLog`, `settings`, `warnings?`), `Course`, `Assessment`, `TaskItem`, `StudyDay`, `StudentProfile`, `Settings`. `isSnapshot` validate thêm `sync` và `attention` (mục 5.2).

## 5. Lưu trữ, validate & gộp đồng bộ tin cậy

### 5.1 Khóa lưu trữ

| Khóa / file | Nơi lưu | Nội dung | Ai ghi |
| --- | --- | --- | --- |
| `dudu.snapshot.v1` | `localStorage` origin `dudu://app` | `Snapshot` (gồm `sync?`, `attention?`) | `storage.ts` từ dashboard/widget sau merge hoặc thao tác người dùng |
| `dudu.planner.v1` | cùng `localStorage` | `{ target, scores, savedAt }` — kịch bản GPA | `Planner.tsx`; xoá khi khôi phục mẫu |
| `dudu.notified.v1` | cùng `localStorage` | `Record<itemId, epochMs>` — chống nhắc lặp 12 giờ | `IslandApp.tsx`; xoá khi khôi phục mẫu |
| `dudu.demoPinned.v1` | cùng `localStorage` | `'1'` — cờ tạm dừng tự đồng bộ nền sau **Khôi phục dữ liệu mẫu** | Settings đặt khi khôi phục; `App.handleSync` / `Island.syncNow` xoá khi đồng bộ tay thành công; `autoSync` bỏ qua khi demo + cờ |
| `island-window.json` | `userData` | `{ version: 1, x, centerY }` — anchor widget | `main.ts` |
| `uth-account.bin` | `userData` | JSON `{ version: 1, username, password, savedAt }` **đã mã hoá** bằng `safeStorage` (DPAPI…) | `credentials.ts`; xoá khi Đăng xuất / bỏ Ghi nhớ |
| `dudu:snapshot-updated` (event) | DOM (không lưu) | `CustomEvent.detail = Snapshot` | `saveSnapshot` phát; `subscribeSnapshot` nghe cùng cửa sổ |
| `storage` event | trình duyệt | — | nghe thay đổi giữa widget ↔ dashboard |

`localStorage` và `uth-account.bin` nằm trong `app.getPath('userData')` (Windows mặc định `%APPDATA%\DuDu × UTH`); đổi theo `--user-data-dir`. Không đồng bộ đám mây; không gửi server.

### 5.2 `isSnapshot` — validate sâu

Giữ toàn bộ kiểm tra v1 (ngày hợp lệ cho `syncedAt`/`dueAt`/`gradedAt`/`lastActivityAt`; `studyLog.date` đúng `YYYY-MM-DD`; enum `kind`/`status`/`tone`/`source`; khoảng `settings`, `progress` 0–100, `minutes` ≥ 0; trường tuỳ chọn đúng kiểu) và thêm:

- `sync` (nếu có): `at` ngày hợp lệ; `partial` boolean; `gradesAt`/`calendarAt` null hoặc ngày; `calendarOk` boolean; `coursesTotal/coursesUpdated/coursesFailed` số; `changes` (nếu có) là mảng object có `id`/`kind`/`text` chuỗi.
- `attention` (nếu có): `handled`/`snoozed` là map `id → ngày hợp lệ` (không bắt buộc có cả hai).
- Dùng cho cả `loadSnapshot` và **Nhập JSON**; file sai → bị từ chối, không làm vỡ dashboard.

### 5.3 `mergeUthPayload(previous, payload)` — trái tim của đồng bộ tin cậy

Với `report = payload.report`, `previousIsUth = previous.source === 'uth'`, `calendarOk = report?.calendarOk ?? true`:

1. **Tín chỉ người dùng sửa:** nếu course cũ (khi `previousIsUth`) có `creditsEstimated === false` → giữ `credits` + `creditsEstimated: false` của người dùng; ngược lại lấy tín chỉ từ payload (1 TC + `creditsEstimated=true`).
2. **Môn báo cáo rỗng bất thường:** nếu môn cũ có đầu điểm mà payload mới `assessments.length === 0` → giữ course cũ (cập nhật tên/mã cơ bản, tín chỉ theo quy tắc trên), tăng `preservedEmpty`.
3. **Mượn `dueAt`/`url` cũ (mọi lần sync):** khi có course cũ (`previousIsUth`), `carryDueFromPrevious` chạy cho **mọi** đầu điểm mới thiếu `dueAt` — kể cả `calendarOk=true` (sự kiện ra khỏi cửa sổ 120/180 ngày hoặc lịch không trả) — tìm đầu điểm cũ trùng `id`/tên chuẩn hoá, mượn `dueAt`/`url`; nếu mượn lại `dueAt` và trạng thái mới là `not-graded` → `upcoming` (tránh hiển thị nhầm “Chưa diễn ra”).
4. **Môn lỗi hoàn toàn:** `report.coursesFailed` mà chưa có trong danh sách mới → thêm lại course cũ (nếu có).
5. **Task — last-known-good:** khi `report && previousIsUth`, giữ task `uth-event-*` cũ **không còn** trong `payload.tasks` (dù lịch lỗi hay thành công, kể cả sự kiện ra khỏi cửa sổ 180 ngày), **trừ khi** `coveredByAssessment(task)`: có course trong `mergedCourses` và có đầu điểm cùng tên chuẩn hoá với `dueAt != null`, `score != null` hoặc `status === 'graded'` → task đã được đầu điểm đại diện, bỏ để không sinh “quá hạn ảo”. Task `manual-*`/không phải UTH luôn giữ; `completed` của task UTH trùng id giữ qua `previousById`; không xoá task tay.
6. **`sync` metadata:** chỉ tạo khi có `report` (payload cũ không report → giữ `previous.sync`):
   - `at = report.at || payload.syncedAt`; `partial = report.coursesFailed.length > 0 || !report.calendarOk || preservedEmpty > 0` (chú ý: `uth.ts` trả `status: 'partial'` chỉ cho failed/lịch; môn rỗng bất thường được merge tính lại thành partial → UI vẫn “Đồng bộ một phần”).
   - `updatedCount = report.coursesOk.filter((id) => !report.coursesEmpty.includes(id)).length`; `gradesAt = updatedCount > 0 ? at : previous.sync?.gradesAt ?? null`; `calendarAt = report.calendarOk ? at : previous.sync?.calendarAt ?? null`; `calendarOk`; `coursesTotal`; `coursesUpdated = updatedCount` (**không** tính môn báo cáo rỗng); `coursesFailed = report.coursesFailed.length`.
7. **“Có gì mới”:** nếu `report`, `candidate.sync` tồn tại và **`previous.source === 'uth'`** → `changes = buildSyncChanges(previous, candidate)`; nếu có → gắn `sync.changes` (tối đa 12). Lần đầu demo → UTH: không có changes. Nếu `changes` rỗng **nhưng** `previous.sync?.at === candidate.sync.at` và `previous.sync.changes` còn → giữ lại `previous.sync.changes` (cùng một payload được merge lần hai, ví dụ auto-sync island + đồng bộ tay dashboard — “Có gì mới” không bị xoá).
8. **Dọn dismissals:** tính `validIds` = id của `getAttentionItems(candidate, new Date(report?.at || payload.syncedAt), { ignoreDismissals: true })`; giữ `handled`/`snoozed` chỉ cho id còn tồn tại; không còn → xoá `attention`.
9. **Các trường khác:** `source='uth'`, `syncedAt=payload.syncedAt`, `profile` gộp, `courses` thay, `warnings` thay, `studyLog` = `[]` nếu trước là demo (kể cả phút tự ghi) còn không thì giữ; `settings` giữ.
10. **Profile:** payload có thể gồm `name`/`initials` đọc best-effort từ `/user/profile.php`; gộp đè lên profile cũ; `term`/`termLabel`/`university` như v1.

> **Hệ quả cần biết:** tín chỉ sửa trên snapshot **demo** không được mang sang lần sync thật đầu tiên (vì chưa phải `previous.source === 'uth'`) — sửa lại sau lần đầu. Lần sync đầy đủ vẫn có thể giữ **task UTH cũ** last-known-good (nếu chưa được đầu điểm đại diện), task tay, tín chỉ đã sửa và dismissals còn hợp lệ; còn **môn/đầu điểm** cũ không còn trong payload sẽ bị thay (trừ môn lỗi/rỗng).

### 5.4 Vòng đời trạng thái & quyết định ai ghi

- **Dashboard (`App.tsx`):** khởi tạo demo → `loadSnapshot` → `subscribeSnapshot`; `updateSnapshot` = state + `saveSnapshot`; `handleSync` → `requestUthSync`; `ok` (gồm `partial`) → `mergeUthPayload(snapshotRef.current, payload)` + toast `response.message`; `need-login` → modal đăng nhập; `not-desktop` → modal hướng dẫn; lỗi → toast. `onCommand('sync')` → `handleSync`. `handleLogin` → `requestUthLogin` → `handleSync`.
- **Widget (`IslandApp.tsx`):** demo → `loadSnapshot` → `loaded` → `subscribeSnapshot`; `syncNow`/`loginAndSync`/`autoSync` ghi snapshot bằng `mergeUthPayload` + `saveSnapshot` (nhờ chung origin, dashboard tự cập nhật); `needsLogin` (state + ref) điều khiển nút chính; `busyRef` chặn chồng.
- **Main không ghi snapshot**; chỉ ghi `island-window.json`, `uth-account.bin`, và (qua Electron) `localStorage`/partition của Chromium. `dudu:uth:sync` gộp mọi lời gọi song song qua `syncInFlight`.
- **Xuất/Nhập JSON:** xuất `JSON.stringify(snapshot)` → `dudu-hoc-tap-YYYY-MM-DD.json` (có thể gồm `sync`, `attention`, `changes`; **không** có `uth-account.bin`, cookie, kịch bản GPA); nhập → `JSON.parse` → `isSnapshot` → thay toàn bộ snapshot.
- **Khôi phục dữ liệu mẫu** (Cài đặt): xác nhận → xoá `dudu.planner.v1` + `dudu.notified.v1` → **đặt `dudu.demoPinned.v1='1'`** → snapshot = `buildDemoSnapshot` (không xoá phiên/tài khoản UTH, vị trí widget). Cờ pin làm auto-sync bỏ qua đến khi bạn chủ động **Đồng bộ UTH** (App `handleSync`/widget `syncNow`/`loginAndSync` thành công → xoá cờ). **ErrorBoundary** (dashboard): “Tải lại giao diện” hoặc “Khôi phục dữ liệu mẫu” — xoá snapshot + planner + notified, **cũng đặt `dudu.demoPinned.v1='1'`** rồi reload. Widget không có ErrorBoundary riêng.

## 6. Tài khoản UTH, DPAPI & tự đăng nhập

### 6.1 `electron/credentials.ts`

- **Chỉ lưu khi người dùng chọn Ghi nhớ** (form tài khoản gửi `remember`; mặc định Settings bật). Không chọn → `clearUthAccount()`; không có đường nào khác ghi file.
- `saveUthAccount(username, password)`:
  - validate không rỗng; `await safeStorage.isAsyncEncryptionAvailable()`; nếu không có → `{ ok: false, message: 'Hệ điều hành chưa hỗ trợ mã hoá an toàn — mật khẩu không được lưu…' }`.
  - payload `{ version: 1, username: username.trim(), password, savedAt }` → `safeStorage.encryptStringAsync(JSON.stringify(payload))` → ghi `userData/uth-account.bin` với mode `0o600`.
- `loadUthAccount()`: đọc file; nếu không có / `safeStorage` không khả dụng → `null`; `decryptStringAsync`; nếu `shouldReEncrypt` → ghi lại bản mã mới; `JSON.parse`, kiểm tra username/password; xoá biến plain sau khi đọc; lỗi → `null` (không ném).
- `clearUthAccount()`: `rmSync` file (bỏ qua lỗi).
- `getUthAccountHint()`: `{ hasSaved, username: account?.username ?? null }` → hiển thị “Đã lưu tài khoản {username}” trong Cài đặt (không trả password ra renderer).
- Trên Windows `safeStorage` dùng **DPAPI** (mã hoá gắn tài khoản Windows); macOS Keychain; Linux libsecret. App không tự viết mật mã; **không ghi mật khẩu ra log**, không đưa vào snapshot/JSON, không gửi đi đâu khác ngoài form login `courses.ut.edu.vn`.
- Lưu ý: `getUthAccountHint` giải mã file để lấy username (không trả password); nếu giải mã thất bại → coi như chưa lưu.

### 6.2 Các luồng đăng nhập

| Luồng | Hàm | Hành vi |
| --- | --- | --- |
| **Cửa sổ UTH** | `loginUth()` (IPC `dudu:uth:login`) | Ẩn widget; mở `BrowserWindow` `/login/index.php` partition `persist:uth`, sandbox, không preload; `did-finish-load` rời `/login` → `finishLoginIfSuccessful()` gọi `checkUthAuth()` (`GET /my/courses.php`); thành công → đóng cửa sổ, trả `logged-in`; đóng giữa chừng → `cancelled`; đang mở sẵn → focus + `cancelled`. **Không lưu tài khoản.** |
| **Form tài khoản** | `loginWithCredentials(username, password)` (IPC `dudu:uth:login-password`) | **Luôn `logoutUth()`** (xoá storage + cache `persist:uth`) trước khi làm gì tiếp — kể cả khi đang có phiên cũ (fix “Đổi tài khoản” bị bỏ qua/ lưu mật khẩu chưa xác minh). Sau đó `GET /login/index.php` → đọc `logintoken` + `action` form (`#login`/`.login-form`) → `POST` `application/x-www-form-urlencoded` (`username`, `password`, `logintoken`, `anchor` nếu có; headers Origin/Referer) → nếu còn dấu hiệu form login → đọc thông báo lỗi (`.loginerrors`, `.alert-danger`, `[data-region="login-error"]`) hoặc báo “Sai tài khoản hoặc mật khẩu”; xác nhận lại bằng `checkUthAuth()` → `logged-in`. Không còn early-return “phiên đang hoạt động”. |
| **Sau form** | IPC handler | `remember !== false` → `saveUthAccount`; lưu OK → `{...result, saved:true}`; lưu lỗi → vẫn `ok:true, saved:false` kèm cảnh báo trong `message`; `remember === false` → `clearUthAccount()` + `saved:false`. Settings nhận xong → `onSync()` + cập nhật `account()`; chỉ báo “đã lưu mã hoá” khi `result.saved && info.hasSaved`, nếu không thì “Chưa lưu được mật khẩu…”. |
| **Tự đăng nhập** | `syncWithAutoLogin()` trong main | `syncUth()` → nếu `need-login` → `loadUthAccount()`; có → `loginWithCredentials` → nếu ok → `syncUth()` lần nữa; không có tài khoản → trả `need-login`; có tài khoản nhưng đăng nhập thất bại → trả `need-login` kèm **`autoLoginFailed: true`** + message “Không tự đăng nhập được bằng tài khoản đã lưu (…): …”. Mọi đường sync (IPC, tray, auto) đều đi qua hàm này. |
| **Đăng xuất** | IPC `dudu:uth:logout` | `clearUthAccount()` + `logoutUth()` (clearStorageData + clearCache partition `persist:uth`) → `{ ok, message }`. Không xoá snapshot. |

- **Tự đồng bộ nền:** widget gọi sync sau ~1,2 s và mỗi 10 phút (mục 2.2). Qua `syncWithAutoLogin`, nếu có tài khoản đã lưu thì phiên hết hạn được tự đăng nhập lại. Auto-sync bỏ qua khi đang chờ đăng nhập hoặc demo vừa được pin; dùng chung `busyRef` với nút tay.
- **Trạng thái UI:** widget `sourceLabel` = `Dữ liệu minh hoạ` / `Đã đồng bộ` / `Đồng bộ một phần`; nút chính = `Đăng nhập UTH` khi demo/`needsLogin`, còn lại `Đồng bộ UTH`. Auto-sync chỉ hiện notice khi chuyển demo→UTH lần đầu hoặc lần đầu phát hiện phiên hết hạn (một lần, nội dung **`response.message`**); lỗi khác im lặng.

## 7. Widget vuông v2

Files: `island.html` → `src/island/main.tsx` → `IslandApp.tsx` + `island.css`. Root `.island-root is-compact` / `is-expanded`; vỏ `.island-shell` nền giấy sáng, bo 32 px, đệm trong suốt 6 px. **V2 bỏ vòng sức khoẻ khỏi cả hai trạng thái** và thêm thẻ việc tiếp theo + quick actions.

**Gọn — 360 × 360** (`.island-compact`)

1. **Header** (`.island-top`, vùng kéo, `title="Giữ và kéo để di chuyển"`): avatar Tú 36 px + **DuDu × UTH** + nhãn nguồn (màu cảnh báo nếu partial); bên phải logo UTH, grip, nút mở rộng (`aria-label="Mở rộng DuDu × UTH"`).
2. **Thẻ việc tiếp theo** (`nextAction = attention[0]`): kicker **“Quá hạn · …” / “Sắp đến hạn · …” / “Ôn lại điểm yếu”** + pill `Gấp/Cao/Chú ý`; tiêu đề, môn + detail (trừ low-score); 3 nút: **Mở bài** (nếu item có `url`), **Xem điểm** (low-score không url), **Xem chi tiết**; **Hoãn 1h**; **Xong**. Không có việc → “Đang rảnh / Không còn việc gấp!” + nút **Tối nay học gì?**.
3. **3 chỉ số** (`.island-metrics-compact`): **Điểm TB tạm tính** (`gpa10`/10 + `x/y môn có điểm`), **Nhịp tuần** (`6g40` / `8g mục tiêu`), **Chuỗi học** (`N ngày`). Không có Tín chỉ ở bản gọn; không còn Sức khoẻ/GPA hero.
4. **Quick links**: **Tối nay học gì?** → `#/tonight`; bên phải: nếu `partial` → nút “Điểm HH:mm · Lịch cập nhật/chưa cập nhật” (mở Cài đặt); nếu có `changes` → “N thay đổi mới” (mở Tổng quan); còn lại → “N quá hạn cần xử lý” / “N việc sắp tới”.
5. **Footer**: **Bảng điều khiển** (primary → `#/overview`) + **Đăng nhập/Đồng bộ UTH** (ghost, `busy` → “Đang xử lý…”).

**Chi tiết — 480 × 480** (`.island-detail`): header (avatar 40 px, logo UTH, nút thu gọn `aria-label="Thu gọn DuDu × UTH"`); **dòng Hai nguồn** khi `snapshot.sync` có: `Điểm cập nhật HH:mm` · `Lịch cập nhật HH:mm` / `chưa cập nhật`; nếu partial thêm **“Giữ dữ liệu cũ cho phần lỗi”** + nút **Xem chi tiết**; nếu có changes → nút “N thay đổi mới”; **thẻ việc tiếp theo** (như gọn); **4 chỉ số**: Điểm TB tạm tính, **Tín chỉ** (`credits/creditsGoal`; sub “ước tính — sửa trong Cài đặt” hoặc “đã xác nhận”), Nhịp tuần, Chuỗi học; **Việc ưu tiên** = `attention.slice(1, 4)` (không lặp việc hero; mỗi dòng bấm mở đúng môn/bài/điểm; rỗng → “Hết việc gấp rồi — giỏi quá!”); **Điểm cần theo dõi** = các đầu điểm dưới ngưỡng (trừ mục đang là việc hero) tối đa 2, bấm → chi tiết môn; **card Tối nay học gì?**; footer 2 nút.

**Quick actions & Hoàn tác (`markAttention`)**

- `done`: `handled[item.id] = now`; xoá khỏi `snoozed`; nếu `item.taskId` → task đó `completed = true`; notice “Đã đánh dấu xử lý — việc này sẽ không nhắc nữa.” + **Hoàn tác**.
- `snooze`: `snoozed[item.id] = now + 60 phút`; xoá khỏi `handled`; notice “Đã hoãn nhắc 1 giờ. Việc vẫn còn trong Lịch.” + **Hoàn tác**.
- `undo` **(đã sửa v2.1):** **không** khôi phục toàn bộ snapshot; `AttentionUndo` chỉ lưu `{ itemId, handled?, snoozed?, taskId?, taskCompleted? }` của riêng việc vừa thao tác và áp ngược đúng các khoá đó lên **snapshot hiện tại** + `saveSnapshot` + notice “Đã hoàn tác.” — điểm mới/tín chỉ/đồng bộ nền xảy ra trong lúc toast mở **không bị ghi đè**. Notice có undo hiện 7 giây; không undo 4,4 giây.
- Ghi chú: với đầu điểm, “Xong” chỉ ẩn khỏi ưu tiên/nhắc — không đặt `graded`/`missing`; với task, `completed` cũng làm task chuyển sang tab **Đã xong** ở Lịch. Dismissals được merge dọn khi id không còn sau đồng bộ.

**Hành vi khác**

- `Escape` → thu gọn; `dudu:command`: `'toggle-island'` đổi state; `'collapse-island'` thu gọn; `'sync'` mở rộng (nếu gọn) rồi chạy hành động chính.
- `openItem(item)`: có `item.url` → `window.dudu.openExternal(url)` (whitelist UTH) hoặc `window.open` khi web preview; không có → `openDashboard(hrefForItem)` (`#/grades` / `#/courses/:id` / `#/calendar`).
- `openDashboard(hash)`: `window.dudu?.island.openDashboard(hash)`; không có bridge → `./index.html + hash`.
- **Chế độ preview web:** thêm `web-preview` + `is-compact` trên `<html>`; CSS căn giữa khung 480×480 (gọn 360×360) trong padding; ảnh screenshot 400×400 / 520×520.
- **CSS/kéo:** `.island-top` + `.island-head` có `-webkit-app-region: drag`; nút `no-drag`; theme token mới (`--island-green #123d32`, `--island-lime #ddf0af`, `--island-mint #e4f3e8`, `--island-peach #fbe5d6`…); `prefers-reduced-motion` tắt animation.
- **Animation bounds** ở main: xem mục 2.1 (220 ms, giữ mép trái + tâm dọc; anchor không đổi nếu không kéo).

## 8. Dashboard v2 & Cài đặt

`index.html` → `src/main.tsx` (nạp `styles.css` + `v2.css`, bọc `ErrorBoundary`) → `src/App.tsx`. Hash routes (`src/lib/routes.ts`):

| Hash | View | Thành phần |
| --- | --- | --- |
| `#/overview` (hoặc rỗng) | `overview` | `Dashboard` |
| `#/tonight` | `tonight` | `Tonight` — **mới v2** |
| `#/courses` / `#/courses/:id` | `courses` / `course` | `Courses` / `CourseDetail` |
| `#/grades` | `grades` | `Grades` |
| `#/calendar` | `calendar` | `CalendarPage` |
| `#/planner` | `planner` | `Planner` |
| `#/settings` | `settings` | `SettingsScreen` |

- **Sidebar** (`Navigation.tsx`): brand avatar + **DuDu × UTH** + “Góc học tập”; 6 mục: Tổng quan, **Tối nay học gì**, Môn học, Điểm số (chấm đỏ nếu có điểm dưới ngưỡng), Lịch & deadline, Mục tiêu GPA; divider; Cài đặt. Mobile: 5 mục chính (bỏ Tối nay) + **Tôi**. Topbar: tiêu đề + ngày + tìm kiếm + **Đăng nhập/Đồng bộ UTH** + chuông + avatar.
- **Tổng quan (`Dashboard.tsx`):** hero xanh rừng: chip nguồn (`Dữ liệu minh hoạ` / `Đã đồng bộ UTH` / **`Đồng bộ một phần`**) + chip việc gấp; lời chào **“{greeting}, {Tú} ơi!”** (`Khuya rồi` <5h, `Chào buổi sáng` <11, `Chào buổi trưa` <14, `Chào buổi chiều` <18, `Tối rồi` ≥18); meta ngày · học kỳ · `x/y môn có điểm`; câu nhắc việc tiếp theo; CTA **Xem bài tập / Xem điểm yếu / Tối nay học gì?** + **Tối nay học gì?**; avatar sticker 176 px + vòng trang trí. Dưới hero: **banner vàng “Lần đồng bộ gần nhất chỉ đọc được một phần”** (nếu partial, `x/y môn`, lịch, số cảnh báo, link Cài đặt); **panel “Có gì mới trên UTH?”** (nếu `sync.changes`; tối đa 4 + “và N thay đổi khác” + link); 4 KPI: **Sức khỏe học kỳ (tham khảo)** — sub kèm `x/y môn có điểm`, `—`/“Chưa có điểm” khi chưa có GPA, có tooltip + nhãn “tham khảo”; **Điểm TB tạm tính** (mục tiêu, delta, `x/y môn có điểm`); **Tín chỉ tích luỹ** (nút **Sửa** → Cài đặt; “· tín chỉ ước tính”); **Cần chú ý**; **Việc ưu tiên** (top 3 `getAttentionItems`; mỗi môn 1 điểm yếu); **Điểm cần theo dõi** (tối đa 3 **`getWeakestLowAssessments`** — mỗi môn lấy đầu điểm yếu nhất); lưới môn; **Nhịp học tuần này** (+ **Ghi 25 phút**); CTA Planner. Footer: “Dữ liệu nằm trên máy bạn…”; tín chỉ ước tính nhắc sửa; trạng thái 2 nguồn (`Điểm cập nhật … · Lịch …`) hoặc thời điểm sync.
- **Tối nay học gì** (`Tonight.tsx`): mục 10.
- **Môn học / Chi tiết môn / Điểm số:** giữ v1; `CourseDetail`/`Grades` có nhãn “Quá hạn chưa có điểm”; `Grades` dùng **`getWeakestLowAssessments`** cho KPI **“Môn có điểm yếu”** (số môn; sub ghi tổng `allLows.length` đầu điểm dưới ngưỡng), panel **“Cần cải thiện”** (mỗi môn 1 đầu điểm yếu nhất) và **`getLowAssessments`** (weight > 0, đầy đủ mọi đầu điểm) cho bộ lọc **“Dưới ngưỡng”** + đếm `allLows.length`; CourseDetail mốc B+/A−/A, slider, giả định 8.25.
- **Lịch & deadline:** 4 tab Sắp tới / Quá hạn / Tất cả / Đã xong; `allItems = getAttentionItems(snapshot, now, { ignoreDismissals: true })` → **việc đã Hoãn/Xong vẫn hiện trong Lịch**; `toggleTask` đọc trạng thái cũ → toast “Đã đánh dấu xong việc này.” hoặc “Đã mở lại việc này.”; việc UTH trùng id giữ `completed`.
- **Mục tiêu GPA:** Planner như v1; dùng tín chỉ đã sửa; lưu `dudu.planner.v1`; “Đặt làm mục tiêu” → `settings.targetGpa`.
- **Cài đặt (`Settings.tsx`):** Mục tiêu học kỳ (GPA mục tiêu, giờ/tuần, ngưỡng, nhắc deadline); **Tín chỉ môn học** — tổng hiện tại + **mục tiêu tín chỉ** 1–200 + input từng môn 0–20 (bước 0.5), lưu ngay vào snapshot, đặt `creditsEstimated=false`; **Kết nối UTH** — trạng thái (`Đã kết nối UTH` / `Đồng bộ một phần — dữ liệu cũ vẫn được giữ` / `Đang dùng dữ liệu minh hoạ`), **Mở cửa sổ UTH**, **Đồng bộ UTH**, **Đăng xuất UTH**; khối **Tài khoản UTH** (chỉ desktop): trạng thái đã lưu/chưa lưu + username, nút **Nhập tài khoản / Đổi tài khoản**, form `Tài khoản UTH` + `Mật khẩu` + checkbox **Ghi nhớ đăng nhập** (mặc định bật) + **Đăng nhập & đồng bộ**; thông báo lưu chỉ đúng khi `result.saved && info.hasSaved`; khối **Trạng thái từng nguồn** (Điểm: giờ + `x/y môn có dữ liệu điểm` + `z môn chưa có bảng điểm` + n môn lỗi, với `z = coursesTotal − coursesUpdated − coursesFailed`; Lịch: giờ/chưa cập nhật — giữ deadline UTH cũ); hướng dẫn `npm install → npm start`; warnings; **Dữ liệu của bạn**: Xuất JSON, Nhập JSON, Khôi phục dữ liệu mẫu (xoá planner + notified + đặt `dudu.demoPinned.v1`); thông tin lưu trữ; link GitHub/Figma.
- **Command palette** (`Ctrl/⌘ K`): tìm môn/đầu điểm/deadline; tối đa 14; `Enter` mở. **Modal “Cần chú ý”**: top 6 `getAttentionItems` (đã áp dismissals). **ErrorBoundary**: tải lại / khôi phục mẫu (cũng đặt `dudu.demoPinned.v1`).
- Toast dashboard tự ẩn 4,6 giây.

## 9. Ưu tiên, dismissals & nhắc deadline

### 9.1 `getAttentionItems(snapshot, now, { ignoreDismissals? })`

Nguồn item:

- **Đầu điểm chưa chấm có `dueAt`:** `kind = status === 'missing' ? 'missing' : 'deadline'` (quá hạn chỉ suy từ thời gian **không** thành `missing`); `priority`: quá hạn hoặc ≤ 24h → `urgent`; ≤ 72h → `high`; còn lại `medium`; quá hạn → detail “Quá hạn chưa có điểm · trọng số …” (weight 0 → “không tính trọng số”); có `url` nếu assessment có.
- **Đầu điểm `missing` không có `dueAt`:** `kind: 'missing'`, `urgent`, “Chưa nộp · trọng số …”.
- **Điểm yếu:** với **mỗi môn**, chọn **một** đầu điểm đã chấm, **có `weight > 0`**, điểm `< threshold` thấp nhất (`weakestLow`) → `kind: 'low-score'`, `priority: high` nếu `< threshold − 1` else `medium`, title “{tên} chỉ đạt {score}/10”. Đầu điểm trọng số 0 không kéo GPA/không vào Radar nên cũng không được chiếm suất “điểm yếu nhất môn” (đồng bộ với `getLowAssessments`/`getWeakestLowAssessments`).
- **Task chưa xong:** `kind: 'deadline'`; quá hạn hoặc ≤ 24h → `urgent`; ≤ 72h → `high`; còn lại `medium`; `taskId` để “Xong” đặt completed; `url` nếu có.
- `handled`/`snoozed` (trừ khi `ignoreDismissals`): id trong `handled` bị loại; `snoozed[id]` bị loại khi `Date.parse(until) > now`.

**Xếp hạng `actionBucket`** (v2 — ưu tiên việc còn cứu được):

| Bucket | Loại |
| --- | --- |
| 0 | Việc có hạn **còn ≤ 24 giờ** |
| 1 | Hạn **> 24 giờ và ≤ 72 giờ** |
| 2 | Quá hạn, hoặc item không có `dueAt` (vd missing không hạn) |
| 3 | `low-score` (điểm yếu) |
| 4 | Hạn xa > 72 giờ |

Trong cùng bucket: `urgent → high → medium → low`, rồi `dueAt` tăng dần, rồi `id`. Nhờ vậy **ba việc quá hạn không chiếm suất của một bài còn 2 giờ** (test `v2.test.ts`).

### 9.2 Dismissals trên widget

`markAttention` (mục 7) ghi `snapshot.attention.handled/snoozed` (ISO); `undo` chỉ áp ngược đúng `handled`/`snoozed`/`task.completed` của item vừa thao tác trên snapshot hiện tại (không rollback toàn bộ). `getAttentionItems` mặc định áp dismissals — widget, hero/Việc ưu tiên của Dashboard, modal “Cần chú ý”, Tonight, reminders đều bỏ qua việc đã Xong/Hoãn. **Riêng `CalendarPage` truyền `{ ignoreDismissals: true }`** (rồi lọc `deadline|missing`) nên việc đã Hoãn/Xong **vẫn hiện đầy đủ trong Lịch**; với task, `completed=true` do “Xong” đặt vẫn chuyển nó sang tab **Đã xong**. `mergeUthPayload` dọn id không còn hợp lệ. `attention` được validate bởi `isSnapshot` (map id → ngày hợp lệ).

### 9.3 Nhắc deadline (`IslandApp.tsx`)

- Chỉ chạy khi có `window.dudu?.notify`, `settings.reminders` và **`snapshot.source === 'uth'`**. Chạy ngay khi effect (snapshot) chạy + mỗi 60 giây.
- `urgent` = `getAttentionItems(snapshot, now)` lọc `priority === 'urgent'`, có `dueAt`, **không** phải `low-score` (đã áp dismissals).
- **V2 sửa lỗi “3 việc cũ chặn việc mới”:** lọc `fresh = urgent.filter(now − notified[id] ≥ 12h)` **trước**, rồi mới `fresh.slice(0, 3)`; gửi `window.dudu.notify({ title: 'DuDu × UTH · sắp tới hạn', body })`; ghi `dudu.notified.v1`; không tự dọn mốc cũ.
- Main: `Notification` (`icon128.png`), click → `openDashboard('#/calendar')`.

## 10. “Tối nay học gì?” — Tonight planner

`src/lib/studyPlan.ts` (thuần) + `src/screens/Tonight.tsx` (UI, route `#/tonight`, nav **Tối nay học gì**). Không lưu vào snapshot; tính lại theo thời điểm mở trang (memo phụ thuộc `snapshot.syncedAt`, `available`) và áp dismissals qua `getAttentionItems`.

**`buildTonightPlan(snapshot, now, availableMinutes)`**

1. `available` = kẹp `[15, 600]`, làm tròn 5 phút. `buffer` = `min(20, max(5, round(available × 0.17 / 5) × 5))` (17%, bước 5). `usable = available − buffer`.
2. **Ứng viên:** `getAttentionItems(snapshot, now)` có `dueAt` hoặc `low-score` (việc không hạn, không phải điểm yếu → không vào kế hoạch); `toCandidate`: low-score → title “Ôn lại {tên}”, reason “Điểm X/10 — nên ôn lại”, 25′; việc có hạn → reason = `meta` (“Còn 2 giờ”, “Quá hạn 1 ngày”…).
3. **Ước lượng thời lượng** (`estimateStudyMinutes` — thô, chỉ là gợi ý): điểm yếu 25′; có “đăng ký/groupselect” 20′; “bài tập nhóm/thuyết trình/đồ án/báo cáo/project” 50′; “thi/cuối kỳ/giữa kỳ/kiểm tra/quiz” 40′; còn lại 30′.
4. **Thứ tự planner:** hạn còn 0–24h → 0; `low-score` → 1; 24–72h → 2; quá hạn hoặc không hạn → 3; hạn xa → 4; rồi priority, rồi `dueAt`, rồi `id`.
5. **Xếp block:** với từng ứng viên: nếu `remaining < 15` → **deferred**; nếu thời lượng vừa `remaining` → block đủ; nếu dài hơn → cắt `floor(remaining / 5) × 5` (nếu ≥ 15) thành block “**… — làm trước một phần**”, reason thêm “· còn lại làm tiếp sau”, **và thêm một mục deferred `{ id: item.id + '-rest', title: '… — phần còn lại', minutes: leftover }`**; **không dừng vòng lặp** → mọi việc sau cũng vào **deferred** (nên `deferred` phản ánh đủ phần phải dời, kể cả phần còn lại của block bị cắt). Thêm block **buffer** (“Dự phòng & nghỉ”, lý do “Để thở, hoặc bù nếu bài lâu hơn dự kiến”). `plannedMinutes` = tổng block không phải buffer; `totalDemandMinutes` = tổng thời lượng mọi ứng viên; `message` theo `deferred`/`totalDemand`/`available` (rỗng, vừa đủ, hay “Có khoảng X phút việc mà tối nay chỉ có Y phút…”).
6. **Demo ở mốc 22/12/2026 21:44, chọn 90′:** buffer 15, usable 75 → **50′ “Nộp bài tập nhóm”** + **25′ “Ôn lại Giữa kỳ 1”** + **15′ dự phòng**; các việc còn lại vào deferred (tổng cầu 460′). **Chọn 30′:** buffer 5, usable 25 → block đầu **25′** “Nộp bài tập nhóm — làm trước một phần”; `deferred` gồm **“Nộp bài tập nhóm — phần còn lại” 25′** + mọi việc sau; `plannedMinutes = 25`, `bufferMinutes = 5`; `deferred` không rỗng nên không còn thông điệp “vừa đủ” ảo (message nêu tổng cầu > 30 phút).

**UI (`Tonight.tsx`)**: tiêu đề “Tối nay học gì?” + lời chào; 4 nút 30/60/90/120 phút (mặc định **90**, `aria-pressed`); tổng kết `planned / buffer / số việc` + thông điệp; danh sách block có **giờ bắt đầu** (`now + startOffsetMinutes`, `formatTimeVN`), thời lượng, kicker (`Hạn nộp` / `Ôn lại điểm yếu` / `Dự phòng`), tiêu đề, lý do, nút **Xem chi tiết** hoặc **Mở bài** (khi block có `url`); cột **Việc nên dời** (tối đa 8 + “và N việc khác”, kèm lý do và phút); **thanh tiến độ tuần** (`getWeekStudy` / mục tiêu); ghi chú “Cách DuDu xếp…” và “Ôn đều hơn là học bù”. Kế hoạch rỗng → gợi ý nghỉ; không có việc → “Không có deadline hay điểm yếu nào đang chờ…”.

## 11. “Có gì mới trên UTH?” — syncDiff

`src/lib/syncDiff.ts` → `buildSyncChanges(previous, next)` (gọi trong `mergeUthPayload` khi `report` + `previous.source === 'uth'`; **trả `[]` khi lần đầu demo → UTH**).

- **Điểm:** so từng assessment mới với assessment cũ của cùng môn (khớp `id` hoặc tên đã chuẩn hoá bỏ dấu): có điểm mới `/10` (làm tròn 1 chữ số) → `grade-added`; điểm cũ & mới lệch `≥ 0.05` → `grade-changed` (text ghi “lên”/“xuống”).
- **Hạn của đầu điểm:** chỉ xét đầu điểm **chưa có điểm** (cả cũ lẫn mới đều `null`): cũ/mới đều có `dueAt` và lệch `> 60 giây` → `deadline-moved`; chỉ mới có → `deadline-added`; chỉ cũ có → `deadline-removed`. Đầu điểm đã có điểm (cũ hoặc mới) **không** sinh báo hạn — tránh báo “mất hạn”/“hạn mới” ngược khi quiz vừa được chấm.
- **Task UTH:** chỉ xét `id` bắt đầu `uth-event-`; bỏ qua task đã được đầu điểm đại diện (`representedByAssessment`: cùng môn, tên chuẩn hoá trùng, đầu điểm có `dueAt`/`score`/`graded`); còn lại: task mới/đổi hạn > 60s/mất → `deadline-added`/`deadline-moved`/`deadline-removed`.
- **Môn:** môn mới → `course-added`; môn cũ không còn → `course-removed`.
- Sắp theo `ORDER` (điểm mới → điểm đổi → hạn dời → hạn mới → hạn mất → môn mới → môn ẩn), khử trùng id, **tối đa 12**; lưu vào `snapshot.sync.changes`.
- **UI:** Dashboard hiện panel **“Có gì mới trên UTH?”** (tối đa 4 + “và N thay đổi khác”, badge theo loại: Điểm mới/Điểm đổi/Hạn mới/Hạn dời/Hết hạn/Môn mới/Môn ẩn, link tới môn; link “Xem chi tiết” → Cài đặt); widget hiện **“N thay đổi mới”** (gọn) hoặc nút trong dòng Hai nguồn (chi tiết); thay đổi tồn tại tới lần sync kế tiếp.

## 12. Analytics & công thức

[`src/lib/analytics.ts`](../src/lib/analytics.ts) — hàm thuần; v2 giữ công thức v1 và thêm xếp hạng/dismissals/weakestLow:

- `assessmentScore10(a)`: `score / maxScore × 10`, kẹp [0,10]; `score == null` → null.
- `courseStats(course, threshold)`: `gradedWeight`/`totalWeight`/`remainingWeight`; `score = currentScore ?? bình quân gia quyền các đầu điểm đã chấm`; `progress`; `status`: `missing` → `risk`; chưa điểm → `none`; `< threshold − 0.2` → `risk`; `< threshold + 0.5` → `watch`; còn lại `good` (ngưỡng mặc định 8.0: <7.8 / 7.8–8.4 / ≥8.5; dùng `round1(score)`).
- `computeGpa`: bình quân **có trọng số tín chỉ** trên môn `credits > 0` & có điểm (dùng tín chỉ đã sửa nếu có); `gpa10 = round1(Σ score×credits / Σ credits)`; `gpa4` = quy đổi tham khảo, làm tròn 2 chữ số; trả `credits`, `creditsWithScore`, `scoredCourses`.
- `computeHealth(snapshot, now)`: `gpa10*10 + (penalty === 0 ? 2 : −4×penalty)`, kẹp 0–100; `penalty = số đầu điểm status missing + số task chưa xong quá hạn`; chưa có GPA → 0 (UI hiện `—`/“Chưa có điểm”); **chỉ là chỉ số tham khảo trên Dashboard**, không hiển thị trên widget.
- `getLowAssessments`: **tất cả** đầu điểm `weight > 0`, đã chấm, `< threshold`, tăng dần — dùng cho bộ lọc **“Dưới ngưỡng”** ở Điểm số (đếm đủ mọi đầu điểm), badge sidebar, KPI “Dưới ngưỡng”, và làm đầu vào cho `getWeakestLowAssessments`.
- `getWeakestLowAssessments` **(mới v2):** gộp `getLowAssessments` theo `courseId`, giữ đầu điểm điểm thấp nhất mỗi môn, tăng dần — dùng cho **Radar/“Điểm cần theo dõi” Dashboard**, **widget**, **“Cần cải thiện”** và KPI **“Môn có điểm yếu”** ở Điểm số. `getAttentionItems` cũng tự chọn weakest/môn (không phụ thuộc hàm này).
- `getAttentionItems`: xem mục 9.1.
- `averageNeededForTarget(course, target)`: `(target×totalWeight − score×gradedWeight) / remainingWeight`, kẹp [0,10]; demo Mạch điện tử cần 8.4 ở phần còn lại để đạt 8.0.
- **Kế hoạch kéo điểm (CourseDetail):** `focus` = đầu điểm có trọng số, chưa chấm, sớm nhất; các đầu điểm còn lại giả định **8.25/10**: `required = (target×totalWeight − earned − 8.25×otherWeight)/focus.weight`; `forecast` tương tự; mốc B+ 7.5 / A− 8.0 / A 8.5; slider 0–10 bước 0.1; `required > 10` → “cần nhiều hơn 10.0”. Mô phỏng, không ghi đè điểm.
- **GPA Planner:** `projected = Σ(scores×credits)/Σcredits`; gợi ý +0.4 (môn <8.5) / +0.1 (8.5–9.5); mốc 8.0/8.5/8.9; mục tiêu mặc định `min(10, max(8.0, round1(gpa+0.5)))`; “Lưu kịch bản” → `localStorage['dudu.planner.v1']`; “Đặt làm mục tiêu” → `settings.targetGpa`.
- **Nhịp học:** `getWeekStudy` (7 ngày từ Thứ Hai, khóa ngày địa phương, tổng tuần, todayIndex — demo 21–27/12/2026 tổng 400′); `getStudyStreak` (hôm nay chưa ghi thì đếm từ hôm qua; demo 3); `addStudyMinutes` (cộng dồn hôm nay; UI +25′). `formatMinutesWords`, `formatDue`, `formatTimeVN`… dùng múi giờ `Asia/Ho_Chi_Minh`; `greetingFor` (v2): `<5` “Khuya rồi”, `<11` “Chào buổi sáng”, `<14` “Chào buổi trưa”, `<18` “Chào buổi chiều”, còn lại “Tối rồi”.
- **Demo ở 22/12/2026 21:44 +07:** 6 môn / 18 tín chỉ; Điểm TB 8.4 (mục tiêu 8.2); Sức khoẻ 86; `6/6 môn có điểm`; 2 đầu điểm dưới ngưỡng (Mạch điện tử Giữa kỳ 1 6.5; Vật lý Chuyên cần 7.0); item ưu tiên đầu “Nộp bài tập nhóm”; tuần 6h40/8h; chuỗi 3 ngày.

## 13. Parser UTH

[`src/lib/uthParser.ts`](../src/lib/uthParser.ts) — thuần, chạy trong main với `linkedom`, test jsdom. V2 thêm `isDeadlineCalendarEvent` dùng chung, giữ các sửa lỗi v1:

| Hàm | Ghi chú |
| --- | --- |
| `parseGradeReport(doc)` | Tìm bảng tiêu đề có “trọng số”/“điểm”/“tỷ lệ” (ưu tiên bảng có “Mục điểm”); cột trọng số, điểm, khoảng, tỷ lệ, phản hồi, đóng góp; dòng “Tổng khóa học/Tổng hợp/Course total” → `totalRows`; tên nhiều dòng. |
| `courseFromGradeReport(input)` | `assessments`; `progress`; `currentScore` **chỉ khi toàn bộ trọng số đã chấm** (`|totalWeight − gradedWeight| < 0.05`): `percent/10` hoặc `score/maxScore×10`; còn lại để trống cho analytics tự tính trên phần đã chấm. |
| `guessAssessmentKind` | Cuối kỳ/thi → `final`; giữa kỳ → `midterm`; đồ án → `project`; bài tập/báo cáo/thực hành → `assignment`; trắc nghiệm/quiz/kiểm tra/test → `quiz`; chuyên cần/điểm danh → `attendance`; còn lại `other`. |
| `cleanCourseTitle`, `termLabelFromCode` | `[HKI2627] - [mã] - Tên - Mã lớp` → `{ name, code?, term? }`; `HKI/HKII/HK1/HK2` → “Học kỳ I · 2026–2027”. |
| `parseMoodleCoursesJson`, `parseCourseLinksFromHtml` | JSON → `UthCourseLink[]`; link `/course/view.php` (nhận cả tương đối), dedupe id, giữ tên dài nhất. |
| `isDeadlineCalendarEvent(event)` | **Mới v2:** dùng chung cho task & enrich; loại `isactionevent === false`, module `course`/`category`/`user`, `eventtype === 'open'`; eventtype trống/due/close/gradingdue… vẫn nhận. |
| `tasksFromCalendarEvents(events)` | Lọc bằng helper; `timesort`/`timestart` → ISO; kind quiz/assign/“thi” → final/other; id `uth-event-…`; sort theo hạn; detail “Lịch UTH · eventtype”. |
| `enrichAssessmentsWithEvents(courses, events)` | Chỉ xét sự kiện qua `isDeadlineCalendarEvent`; khớp tên chuẩn hoá; gắn `dueAt`/`url` cho **cả đầu điểm đã chấm** (giữ nguyên `graded`, nên không thành deadline ảo) lẫn chưa chấm; **chỉ đổi `not-graded → upcoming`**, không tự đặt `missing` (kể cả quá hạn). |
| `isUsableUthCourses` | Có ≥1 môn & ≥1 đầu điểm — guard ghi đè. |

- V2 `tasksFromCalendarEvents` nhận thêm `url` từ sự kiện. **Lịch (v2.1):** `fetchActionEventsByTimesort` gọi `core_calendar_get_action_events_by_timesort` với `timesortfrom = now − 120 ngày`, `timesortto = now + 180 ngày`, `limitnum: 50`, phân trang `aftereventid` **tối đa 12 trang** (dừng khi batch < 50, hết id, id không tăng/lặp); gom theo `event.id`, fallback key tên+thời gian+course. Lý do: cửa sổ cũ chỉ lùi 1 ngày/50 event làm deadline quá hạn biến mất sau lần sync kế tiếp. `getCalendarEvents` trả `{ events, ok, error? }`; lỗi cả hai endpoint → `ok:false` + cảnh báo (merge giữ task/dueAt cũ).
- **`syncUth` dedupe task theo môn + tên:** sau `tasksFromCalendarEvents`, bỏ task nếu cùng `courseId` có đầu điểm trùng tên chuẩn hoá (kể cả đầu điểm đã chấm / dueAt lệch); không tạo task “quá hạn” riêng cho quiz đã chấm. (Merge còn lọc `coveredByAssessment` lần nữa khi giữ task cũ.)
- `fetchProfileIdentity` (trong `uth.ts`, không phải parser): `GET /user/profile.php` best-effort, đọc tên từ `.page-header-headings h3/h1/h2` hoặc `doc.title`, initials từ `.userinitials` hoặc suy từ tên; lỗi → `{}`.

## 14. Build, kiểm thử & CI

### 14.1 Script npm

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Vite dev server (dashboard + widget), host `127.0.0.1`, cổng 5174 (không Electron/UTH) |
| `npm run build` | `tsc --noEmit` → `vite build` (`dist/`: dashboard + widget) → `node scripts/build-electron.mjs` (`dist-electron/`) |
| `npm run build:electron` | Chỉ esbuild main + preload |
| `npm start` | `prestart` = `npm run build`; rồi `electron .` |
| `npm run preview` | `vite preview` 127.0.0.1:4174 |
| `npm run typecheck` / `npm test` | `tsc --noEmit` / `vitest run` (jsdom, `tests/**/*.test.ts`) |
| `npm run test:e2e` | `node scripts/e2e-smoke.mjs` — cần `dist/` + Chrome/`CHROME_PATH` |
| `npm run screenshots` | `node scripts/screenshot.mjs` — cần `dist/` + Chrome; ghi `docs/screenshots/01…11` |
| `npm run package:win` | `node scripts/package-app.mjs` — cần `dist/` + `dist-electron/`; `@electron/packager` → `release/DuDu × UTH-win32-x64/` |

### 14.2 Build pipeline & package

- `vite.config.ts`: `base: './'`; `rollupOptions.input = { dashboard: index.html, island: island.html }`; `outDir: dist`; `emptyOutDir`; test jsdom + `tests/**/*.test.ts`.
- `scripts/build-electron.mjs`: kiểm tra `dist/island.html`; xoá `dist-electron/`; esbuild `electron/main.ts` + `electron/preload.ts` → `main.cjs` + `preload.cjs` (CJS, node22, external `electron`, `linkedom`; không minify/sourcemap). `package.json main = dist-electron/main.cjs`.
- `scripts/package-app.mjs`: kiểm tra `dist/island.html` + `dist-electron/main.cjs`; packager `name/executableName: 'DuDu × UTH'`, `platform: 'win32'`, `arch: 'x64'`, `asar`, `prune`, ignore `.git/.github/docs/tests/scripts/src/README/.gitignore` → **thư mục portable** `release/DuDu × UTH-win32-x64/` (không phải installer; chưa ký số). `release/` gitignore. `appVersion: packageJson.version` (đọc động từ `package.json` — hiện `0.2.0`). **Bản 0.2.0 đã đóng gói lúc 01:28 ngày 23/12/2026** (`release/DuDu × UTH-win32-x64/DuDu × UTH.exe`, ~251 MB).
- `scripts/screenshot.mjs`: Vite preview 4174, Chrome headless; **cố định `Date` của trang về 21:44, 22/12/2026 (+07)** để ảnh + block “Tối nay” ổn định giữa các lần chạy (`FIXED_NOW`); chụp dashboard 1440×1250 (overview) / 1440×1120; **11-tonight.png** ở `#/tonight` (90′ → 50 + 25 + 15, block bắt đầu 21:44); mobile 390×844; widget preview 400×400 → 520×520 (`09`, `10`). **Ảnh 01–11 chụp lần cuối lúc 01:21:35–46 ngày 23/12/2026** (sau build 0.2.0, fixed clock 21:44).
- `scripts/e2e-smoke.mjs`: preview 4188; Chrome headless; 49 assertion: dashboard (KPI, ghi 25 phút **bền theo ngày** — đọc tổng tuần từ UI thay vì hardcode, lọc, kế hoạch kéo điểm, deadline, Planner, tìm nhanh, xuất JSON, khôi phục mẫu, modal bản web) + **widget** (Hoãn 1h ẩn việc, Hoàn tác trả lại, Xong ghi `attention.handled`, Hoàn tác khôi phục) + **Tonight** (90′ → 50+25+15; 30′ → 25′ + “làm trước một phần”). Không kiểm thử Electron/DPAPI/UTH live.
- `tests/`: `analytics.test.ts` **27**, `storage.test.ts` **13**, `uthParser.test.ts` **29**, `v2.test.ts` **20** = **89 test / 4 file**. `v2.test.ts` gồm: ưu tiên 24h vs quá hạn; merge giữ môn/điểm/deadline/credits khi partial; báo cáo rỗng; **last-known-good task & `dueAt` kể cả `calendarOk=true`**; **môn rỗng không tính `coursesUpdated`**; **đầu điểm vừa chấm → bỏ task trùng tên**; **merge cùng payload lần hai giữ `sync.changes`**; `buildSyncChanges` (lần đầu, điểm mới/đổi/hạn, không báo hạn khi vừa chấm, điểm giảm dùng “xuống”); `buildTonightPlan` (90′, 30′ + deferred phần còn lại, dismissals); `isSnapshot` sync/attention; `getLowAssessments` bỏ weight 0; **attention low lọc weight 0**; `getWeakestLowAssessments` gộp nhiều đầu điểm yếu cùng môn; **parser gắn `dueAt` cho đầu điểm đã chấm nhưng giữ `graded`**.
- `.gitignore`: `node_modules/`, `dist/`, `dist-electron/`, `release/`, …; **không** commit `uth-account.bin`, `island-window.json`, ảnh/JSON dữ liệu thật.

### 14.3 CI (`.github/workflows/ci.yml` — giữ nguyên)

- Trigger: `push main`, `pull_request`, `workflow_dispatch`; `permissions: contents: read`; concurrency.
- `ubuntu-latest`, matrix Node **22 & 24**, timeout 20′, `fail-fast: false`.
- `actions/checkout@v4` → `actions/setup-node@v4` (cache npm) → `npm ci` → **`npx tsc --noEmit`** → **`npm test`** → **`npm run build`** → **`npm run test:e2e`** → upload artifact (Node 24): `dist/` + `dist-electron/` tên `dudu-x-uth-build`, giữ 14 ngày.
- E2E dùng Chrome cài sẵn trên `ubuntu-latest` (fallback `/usr/bin/google-chrome`, `/usr/bin/chromium`); thiếu → đặt `CHROME_PATH`.
- CI **không** chạy `npm start` (không màn hình) và **không** `package:win`.

## 15. Quyết định thiết kế & đánh đổi

| Quyết định | Lý do | Đánh đổi |
| --- | --- | --- |
| Widget gọn bỏ health ring, ưu tiên **việc tiếp theo + quick actions** | Trả lời “làm gì bây giờ?” nhanh hơn là xem thêm một chỉ số; “Sức khoẻ” chỉ là tham khảo | Không còn 86/100 trên widget; người dùng muốn xem phải mở Dashboard (KPI tham khảo) |
| Quick actions ghi `attention.handled/snoozed` thay vì sửa điểm UTH; **undo từng item** | Tránh đụng dữ liệu học thuật; hoàn tác không ghi đè điểm/tín chỉ/đồng bộ mới; “Xong” với task thì `completed=true` | Dismissals là dữ liệu cục bộ, không đồng bộ giữa máy; “Xong” đầu điểm chỉ ẩn nhắc, không đánh dấu đã nộp; undo chỉ trả đúng khoá của item đó (không phải “quay lại toàn bộ”) |
| Xếp hạng 24h → 72h → quá hạn → điểm yếu → xa | Việc còn cứu được phải lên trước; quá hạn không nên đẩy bài 2 giờ ra khỏi top 3 | Quá hạn bị đẩy sau việc còn hạn; vẫn hiện trong “Quá hạn”/Lịch |
| Đồng bộ theo từng nguồn + giữ dữ liệu cũ | Mạng/Moodle lỗi một phần không được xoá điểm/deadline; “Đã đồng bộ” phải đúng | Merge phức tạp; possible stale data tới lần sync sau; UI phải giải thích partial |
| `sync.changes` so sánh UTH trước/sau | Trả lời “có gì mới?” sau mỗi lần sync | Chỉ báo từ lần thứ hai (không báo lần đầu demo→UTH); tối đa 12 thay đổi; lưu trong snapshot tới lần sau |
| Tự đăng nhập bằng tài khoản lưu mã hoá DPAPI (tuỳ chọn) | Không phải nhập lại mỗi lần mở; phiên hết hạn tự phục hồi | Mật khẩu nằm trên đĩa (đã mã hoá, gắn tài khoản Windows); cần nút Đăng xuất; không hỗ trợ nếu OS không có safeStorage |
| Chỉ lưu khi tick Ghi nhớ; mặc định bật | Cân bằng tiện lợi và kiểm soát; người dùng chủ động | Người dùng có thể vô tình lưu mật khẩu nếu không bỏ tick → cần tài liệu rõ + Đăng xuất |
| Form tài khoản `loginWithCredentials` song song với cửa sổ UTH; **luôn logout phiên cũ trước khi xác minh** | Tự đăng nhập lại được; “Đổi tài khoản” thực sự xác minh cặp mới, không lưu mật khẩu chưa kiểm chứng | Phụ thuộc form login Moodle (`logintoken`); nhập sai mật khẩu sẽ mất phiên cũ (phải đăng nhập lại); nếu UTH đổi form/SSO → fallback cửa sổ UTH |
| Tự đồng bộ nền trong widget, 10 phút/lần; **tạm dừng khi cần đăng nhập / demo vừa pin**; chung `busyRef`/`busy` với sync tay trong widget; merge cùng `sync.at` giữ `changes` | Widget luôn sống khi app mở; không lặp auto-login sai (`needsLogin` hoặc `autoLoginFailed`); không tự ghi đè dữ liệu mẫu người dùng vừa khôi phục; không chạy chồng; dashboard + widget cùng sync cùng payload vẫn giữ “Có gì mới” | Chỉ khi app mở; trễ tối đa 10 phút; lỗi im lặng (bấm tay mới báo); sau khôi phục mẫu phải bấm Đồng bộ mới quay lại dữ liệu thật; nếu Payload khác nhau giữa hai lần sync, merge vẫn theo thứ tự đến (có thể phải sync lại để thấy thay đổi) |
| Tín chỉ sửa được, `creditsEstimated=false` | Moodle không trả tín chỉ; người dùng biết số thật; GPA/Planner có căn cứ | Lần sync thật đầu tiên từ demo ghi đè 1 TC/môn; phải sửa lại; cảnh báo “tạm tính” vẫn lặp lại |
| “Tối nay học gì?” là heuristic, không lưu | Đơn giản, minh bạch, tính lại theo giờ hiện tại; nói rõ phần dời | Ước lượng thô; không phải lịch cố định; thay đổi khi mở lại |
| Theme v2 bằng `v2.css` đè lên `styles.css` | Không viết lại toàn bộ CSS v1; giữ màn cũ ổn định | Hai tầng CSS, dễ sót chi tiết; `styles.css` còn token cũ (`--primary` v1) bị đè |
| Tách `getLowAssessments` (đủ mọi đầu điểm) và `getWeakestLowAssessments` (1 điểm yếu/môn) | Radar/Cần cải thiện/widget tránh bị “ngập” bởi nhiều quiz thấp cùng môn; bộ lọc Điểm số vẫn đầy đủ để xem tất cả | KPI “Môn có điểm yếu” ≠ số đầu điểm dưới ngưỡng → UI phải ghi rõ cả hai (`x môn · y đầu điểm`); người dùng có thể thắc mắc vì sao “Cần cải thiện” ít hơn bộ lọc |
| Task UTH last-known-good; bỏ task đã được đầu điểm đại diện | Sự kiện ra khỏi cửa sổ 180 ngày hoặc lịch lỗi không làm mất deadline cũ; quiz đã chấm không sinh “quá hạn ảo”/báo mất hạn ngược | Có thể còn task cũ không còn trên lịch UTH tới khi có đầu điểm đại diện hoặc dữ liệu đổi; cần nhìn cả task + đầu điểm khi đánh giá quá hạn |
| Lịch lấy −120/+180 ngày, phân trang `aftereventid` (≤ 12×50) | Deadline quá hạn trong học kỳ không biến mất sau lần sync sau; đủ sự kiện cho kỳ dài | Nhiều request hơn (tối đa 12 lượt) khi lịch dày; phụ thuộc hành vi `aftereventid` của Moodle; vẫn fallback `upcoming_view` |
| Đầu điểm đã chấm vẫn gắn `dueAt` (giữ `graded`), rồi `syncUth` bỏ task trùng tên | Lịch sử deadline đúng; quiz vừa chấm không còn thành task “quá hạn ảo” | Task event trùng tên bị ẩn kể cả khi chưa muốn; dựa vào khớp tên chuẩn hoá (có thể gộp nhầm nếu tên trùng) |
| `openExternal` whitelist `courses.ut.edu.vn` | Giảm rủi ro mở link lạ từ dữ liệu UTH | Link UTH ngoài host này (nếu có) không mở được qua nút “Mở bài” |
| Giữ `dudu://app`, sandbox, CSP, `isSnapshot` sâu | Cùng origin cho 2 cửa sổ; giảm bề mặt tấn công | CSP `style-src 'unsafe-inline'`; vẫn phụ thuộc dữ liệu UTH đã escape |

## 16. Giới hạn kỹ thuật & nợ kỹ thuật

- **Chưa test live với tài khoản UTH thật:** form login, tự đăng nhập, parser, lịch, profile mới được kiểm chứng bằng fixture + unit/E2E web; cần một lần chạy thật. Nếu UTH đổi form login/SSO → tự đăng nhập có thể thất bại (fallback cửa sổ UTH).
- **Không xem lại đáp án:** UTH khoá review; ngoài phạm vi.
- **Tín chỉ:** tạm 1 TC/môn tới khi người dùng sửa; lần sync thật đầu tiên từ demo lấy 1 TC/môn (sửa demo không mang sang); cảnh báo “tạm tính” vẫn có trong `warnings` dù đã sửa; chưa có UI “đặt lại tất cả về ước tính”.
- **Hồ sơ:** đọc tên best-effort từ `/user/profile.php`; không đọc được → giữ tên cũ (mặc định minh hoạ); **không có UI đổi tên**; `creditsGoal` sửa được.
- **Sức khoẻ:** chỉ tham khảo; công thức nội bộ; đầu điểm quá hạn không bị trừ nếu không `missing`; bỏ khỏi widget.
- **Quick actions:** `Xong` với đầu điểm không đánh dấu đã nộp/đã chấm; dismissals cục bộ, không theo máy; bị dọn nếu id không còn sau sync. `Hoãn 1h` ẩn việc khỏi widget, hero/Việc ưu tiên Dashboard, Tonight, modal & reminders nhưng **vẫn hiện trong Lịch** (`CalendarPage` dùng `ignoreDismissals: true`); việc đã “Xong” cũng vậy, còn task thì `completed=true` đưa sang tab **Đã xong**. Hành vi nhất quán với câu “Việc vẫn còn trong Lịch” trên toast. Undo chỉ áp ngược item vừa thao tác (không phải snapshot rollback); nếu trong lúc toast mở item đã bị sync dọn, thao tác undo sẽ thêm lại đúng entry cho id đó (vô hại tới khi merge dọn tiếp).
- **Tối nay:** ước lượng thô; chỉ gồm item có `dueAt` hoặc low-score; block “làm trước một phần” không lưu tiến độ; không có lịch cố định; `now` chỉ cập nhật khi snapshot/available đổi (không tick mỗi phút — mở lại trang mới tính lại). Vòng xếp block **không dừng** khi gặp một việc dài hơn quỹ thời gian: việc đó được cắt thành block “làm trước một phần”, phần dư thành deferred `… — phần còn lại`, và mọi việc sau vẫn vào **Việc nên dời** (sửa lỗi `deferred` rỗng khi block đầu bị cắt; 30′ với một việc 50′ → block 25′ + deferred 25′ + các việc sau, message nêu thiếu thời gian thay vì “vừa đủ”).
- **Đồng bộ:** `partial` cuối cùng có thể khác `status` từ main (môn báo cáo rỗng → merge partial nhưng toast từ `uth.ts` có thể nói “Đã đồng bộ…”); `coursesUpdated` **không** tính `coursesEmpty`, còn `partial` tính `preservedEmpty`; `sync.changes` không báo lần đầu & bỏ báo hạn cho điểm đã chấm; `warnings` không lưu `profileOk`; `coursesEmpty` không lưu trong `SnapshotSync`; `calendarOk` mặc định `true` khi payload không có `report` (tương thích ngược); task UTH cũ có thể tồn tại dù không còn trong payload (last-known-good) — UI “Quá hạn” có thể hiện task cũ nếu chưa có đầu điểm đại diện.
- **Auto-sync & auth:** chỉ khi app đang chạy; trễ 10 phút; auto-sync bỏ qua khi `needsLogin` hoặc demo được pin; dùng chung `busyRef` + `busy` với nút tay **trong widget**; `needsLogin` được bật một lần bởi autoSync khi `source==='uth'` **hoặc** `autoLoginFailed` và tự tắt khi có snapshot UTH mới hơn; auto-sync chỉ hiện notice (đúng `response.message`) ở lần đầu phát hiện phiên hết hạn; `syncNow` bấm tay cũng dùng `response.message`; **mỗi lần đăng nhập form luôn `logoutUth()` trước** → nhập sai mật khẩu sẽ mất phiên cũ (cần đăng nhập lại); nếu lưu tài khoản thất bại, `main` trả `ok:true, saved:false` + cảnh báo và Settings báo “Chưa lưu được mật khẩu…” (không còn câu “đã lưu mã hoá” sai). Cờ `dudu.demoPinned.v1` được đặt bởi cả nút Khôi phục dữ liệu mẫu trong **Cài đặt** và **ErrorBoundary**. **3 P2 nhỏ của QA v2 đã được sửa sau review:** (1) merge cùng payload lần hai (`sync.at` bằng nhau) giữ `sync.changes` + auto-sync đặt `setBusy(true)`; (2) `syncNow` khi `need-login` dùng `response.message`; (3) `autoLoginFailed` dừng thử lại credential cũ kể cả khi demo không pin. QA đã re-check lúc 01:26–01:27: **0 P2 còn lại** (`docs/QA_REPORT.md` §4).
- **DPAPI:** chỉ bảo vệ theo tài khoản Windows; ai dùng được phiên Windows/userData có thể giải mã; `getUthAccountHint` giải mã file để lấy username; không có UI xoá riêng từng mục ngoài Đăng xuất; username xuất hiện trong thông báo lỗi tự đăng nhập.
- **Widget:** một anchor duy nhất (`island-window.json`), không phải mỗi màn một vị trí; `island.hide()`/`dudu:uth:check` là API dự phòng; `setExpanded` bỏ qua `height`; `Alt+Shift+D` có thể bị chiếm.
- **E2E:** 49 assertion chỉ trên bundle web + preview widget; **không** kiểm tra Electron, tray, vị trí kéo, DPAPI, form login thật, auto-sync, notifications. Chưa có E2E cho Electron/DPAPI/UTH.
- **Nền tảng:** Windows x64; macOS/Linux chưa kiểm thử; chưa ký số, chưa auto-update; `package:win` tạo thư mục portable (không phải installer); bản **0.2.0** đã đóng gói tại `release/DuDu × UTH-win32-x64/` (01:28 23/12/2026).
- **Tồn dư v2:** `greetingFor` vẫn dùng giờ địa phương của máy cho “Khuya rồi” dù format ngày dùng `Asia/Ho_Chi_Minh`; `dudu-wordmark.svg` chưa dùng trong UI; `scripts/make-icons.py` trỏ `extension/icons` cũ; `docs/QA_REPORT.md` đã là **QA v2** (89 test/49 assertion; 0 P0/P1/P2 sau re-check 01:27 — 3 P2 nhỏ đã sửa); `docs/design/DESIGN_NOTES_V2.md` phần concept giữ nguyên (phần “Triển khai thực tế” ghi khác biệt; Figma v2.1 ở `figma/v2-impl/`); `src/styles.css` còn token/theme v1 bị `v2.css` đè.
- **Bảo mật dữ liệu:** snapshot/JSON không mã hoá; tài khoản đã lưu chỉ mã hoá bằng OS (DPAPI); cookie phiên trong `persist:uth`; xem `PRIVACY.md`.
- **Một tài khoản / một học kỳ / một snapshot:** chưa hỗ trợ nhiều tài khoản (một `uth-account.bin`, một partition) hay lịch sử nhiều học kỳ.
- **Không state manager / router library:** đơn giản nhưng state lớn dần; CSS hai tầng.

## 17. Bản đồ mã nguồn

| Đường dẫn | Trách nhiệm |
| --- | --- |
| `electron/main.ts` | Vòng đời; protocol `dudu://app`; widget/dashboard/login; vị trí & kích thước widget (`island-window.json`); tray/phím tắt; IPC (sync, login-password, account, logout, openExternal, notify); `syncWithAutoLogin`; `syncInFlight` |
| `electron/preload.ts` | `contextBridge` → `window.dudu` (island, uth + `loginWithPassword`/`account`, notify, openExternal, onCommand) |
| `electron/uth.ts` | `persist:uth`; `checkUthAuth`; `loginWithCredentials` (Moodle form + logintoken, **logout phiên cũ trước**); `loginUth`; `syncUth` (report, coursesOk/Failed/Empty, calendar −120/+180 ngày + phân trang `aftereventid` ≤ 12×50, dedupe task môn+tên, profile identity); `logoutUth` |
| `electron/credentials.ts` | `saveUthAccount`/`loadUthAccount`/`clearUthAccount`/`getUthAccountHint` — safeStorage/DPAPI → `userData/uth-account.bin` |
| `src/island/IslandApp.tsx` | Widget gọn/chi tiết v2: việc tiếp theo + quick actions + **Hoàn tác từng item**; sync line/changes; auto-sync 10′ (chung `busyRef` + `setBusy`, bỏ qua khi `needsLogin`/demo pin, `autoLoginFailed` → dừng, clear `needsLogin` khi snapshot mới, notice dùng `response.message`); reminders (fresh trước slice 3); login/sync |
| `src/island/island.css` | Theme widget v2, vùng kéo, 2 state, reduced motion |
| `src/screens/Tonight.tsx` + `src/lib/studyPlan.ts` | UI & thuật toán “Tối nay học gì?” (30/60/90/120; block/deferred/buffer) |
| `src/lib/syncDiff.ts` | `buildSyncChanges` — “Có gì mới trên UTH?” (bỏ báo hạn cho điểm đã chấm, bỏ task đã được đầu điểm đại diện, “lên/xuống”) |
| `src/lib/storage.ts` | `isSnapshot` (sync/attention), load/save/subscribe, `DEMO_PIN_KEY`, `mergeUthPayload` tin cậy (giữ môn lỗi/rỗng, mượn `dueAt`/`url` khi thiếu kể cả `calendarOk=true`, task last-known-good + `coveredByAssessment`, credits đã sửa, `updatedCount`, sync metadata, changes — **giữ `changes` khi merge cùng `sync.at`**, dọn dismissals) |
| `src/lib/analytics.ts` | `computeGpa`, `computeHealth`, `getLowAssessments` (weight>0), `getWeakestLowAssessments` (1/môn), `getAttentionItems` (xếp hạng 24h→72h→quá hạn→điểm yếu→xa, weakestLow/môn weight>0, dismissals), `getWeekStudy`, `getStudyStreak`, `addStudyMinutes` |
| `src/lib/date.ts` | Định dạng ngày/giờ VN; `greetingFor` (“Khuya rồi”/“Tối rồi”/…) |
| `src/types.ts` | `Snapshot.sync/attention`, `SnapshotSync`, `SyncChange`, `UthSyncReport`, `AttentionItem.taskId/url`, `DesktopSyncStatus 'partial'`, `DesktopLoginResult.saved?`, `DesktopSyncResult.autoLoginFailed?` |
| `src/screens/Dashboard.tsx` | Hero v2, banner partial, “Có gì mới”, KPI (Điểm TB tạm tính, tín chỉ + Sửa, Sức khoẻ tham khảo + coverage), Việc ưu tiên, Điểm cần theo dõi (`getWeakestLowAssessments`), môn, nhịp học, CTA |
| `src/screens/Settings.tsx` | Mục tiêu; **Tín chỉ môn học** + mục tiêu tín chỉ; Kết nối UTH (cửa sổ/form tài khoản + Ghi nhớ, sync, logout, trạng thái từng nguồn `x/y môn có dữ liệu điểm · z môn chưa có bảng điểm`, warnings); xuất/nhập JSON; khôi phục mẫu (đặt `dudu.demoPinned.v1`); báo lưu đúng theo `result.saved` |
| `src/App.tsx` | Snapshot state, routing (gồm `tonight`), sync/login, modal, toast, command palette, ghi 25′ |
| `src/components/Navigation.tsx` | Sidebar v2 “Góc học tập”, avatar/logo, nav thêm “Tối nay học gì”, topbar, mobile nav |
| `src/components/ErrorBoundary.tsx`, `ui.tsx`, `CommandPalette.tsx` | Lỗi render + reset (khôi phục mẫu cũng đặt `dudu.demoPinned.v1`); UI primitives; Ctrl K |
| `src/screens/Courses.tsx`, `CourseDetail.tsx`, `Grades.tsx`, `CalendarPage.tsx`, `Planner.tsx` | Các màn v1 đã cập nhật theme/nhãn; `Grades`: KPI “Môn có điểm yếu” + “Cần cải thiện” dùng weakest/môn, bộ lọc “Dưới ngưỡng” đếm đủ; `CalendarPage`: `ignoreDismissals: true` |
| `src/v2.css` | Nhận diện v2: token `#F6F4ED/#123D32/#07594B/#DDF0AF/#E4F3E8`, hero, KPI, what's-new, Tonight, Settings tín chỉ/tài khoản, responsive |
| `src/data/demo.ts` | Fixture minh hoạ 6 môn / 18 TC |
| `public/brand/dudu-avatar.png`, `uth-logo.png`, `dudu-wordmark.svg` | Asset thương hiệu v2 (avatar/logo dùng trong UI; wordmark chưa dùng) |
| `scripts/build-electron.mjs`, `package-app.mjs`, `screenshot.mjs`, `e2e-smoke.mjs`, `make-icons.py` | Build/đóng gói/ảnh/E2E/icon |
| `tests/*.test.ts`, `tests/fixtures/` | 89 test: analytics 27, storage 13, uthParser 29, v2 20 |
| `docs/design/DESIGN_NOTES_V2.md`, `docs/design/figma/v2/`, `docs/design/figma/v2-impl/` | Concept v2 + mục “Triển khai thực tế so với concept”; ảnh Figma v2.1 khớp triển khai (4 frame; page node 36-105) |
| `docs/screenshots/01…11` | Ảnh thực tế v2 |
| `docs/PRIVACY.md`, `docs/QA_REPORT.md` | Quyền riêng tư v2; QA v2 (23/12/2026; re-check 01:27: 0 P0/P1/P2; 3 P2 nhỏ đã sửa) |
| `.github/workflows/ci.yml` | CI: typecheck, test, build, E2E, artifact |

Xem thêm: [README](../README.md) · [PRIVACY](./PRIVACY.md) · [DESIGN_NOTES_V2](./design/DESIGN_NOTES_V2.md).
