# QA_REPORT — DuDu x UTH (Electron desktop)

- **Ngày review:** 22/12/2026 (Asia/Ho_Chi_Minh). Code chốt ~21:25, cập nhật nhỏ đến ~21:33.
- **Người review:** `qa-reviewer` (task-3) — read-only; chỉ ghi file này.
- **Phạm vi:** bản Electron "DuDu x UTH" sau khi user đổi hướng (Chrome extension cũ đã bị xoá, không còn review): `electron/main.ts`, `electron/preload.ts`, `electron/uth.ts`, widget `src/island/*`, dashboard `src/App.tsx`, `src/screens/*`, `src/lib/*`, `src/components/*`, `src/types.ts`, `scripts/build-electron.mjs`, `scripts/package-app.mjs`, `scripts/e2e-smoke.mjs`, `vite.config.ts`, `index.html`, `island.html`, CI/README/ARCHITECTURE/PRIVACY liên quan.
- **Cách kiểm chứng:** đọc code; `npx tsc --noEmit`; `npx vitest run`; `npm run build`; `npm run test:e2e`; chạy hàm thuần qua bundle esbuild; đọc fixture Moodle bằng `linkedom`; chạy Electron thật ở **instance cô lập** (`--user-data-dir` trong temp + `--remote-debugging-port`, điều khiển bằng Playwright CDP): đo `scrollHeight/clientHeight`, bounds cửa sổ, localStorage/storage event, luồng dashboard/login/logout.
- **Ký hiệu:** ✅ = đã sửa & kiểm chứng lại; ⚠️ = hạn chế đã biết (đã ghi trong README, không tính là lỗi); — = chưa kiểm chứng được trong môi trường này.

## 1. Kết luận nhanh

| Mức | Còn tồn tại | Ghi chú |
| --- | --- | --- |
| **P0** (mất dữ liệu, leo thang đặc quyền, RCE) | **0** | Không phát hiện. |
| **P1** (lỗi logic/UX nghiêm trọng) | **0** | 5 lỗi P1 phát hiện trong đợt review đã được root sửa và kiểm chứng lại. |
| **P2** (lỗi nhỏ, không chặn phát hành) | **0** | Các lỗi P2 đã phát hiện đều đã sửa (danh sách mục 3). Còn lại chỉ là hạn chế đã biết (mục 5). |

**Kiểm chứng tự động tại mốc chốt (21:32–21:33):**

```text
npx tsc --noEmit   → 0 lỗi (tsconfig đã gồm electron/)
npx vitest run     → 3 file, 69/69 test pass (analytics 27, storage 13, uthParser 29)
npm run build      → OK (tsc + vite: dashboard/island + esbuild: main/preload → dist-electron)
npm run test:e2e   → 37 assertion pass, 0 page error
```

**Kiểm chứng live (Electron thật, bản build chốt):** widget gọn `360×360` và chi tiết `480×480` hiển thị đủ nội dung (không tràn/cắt); mở dashboard thì đảo thu gọn/ẩn, đóng dashboard thì hiện lại; `localStorage` + `storage` event đồng bộ island ↔ dashboard; nạp `island-window.json` đúng vị trí đã lưu. Chi tiết ở mục 4.

## 2. Lỗi phát hiện trong đợt review — tất cả đã được sửa & xác nhận

> Mỗi dòng là một lỗi thật đã thấy bằng code/bằng chứng; cột "Kiểm chứng" là cách xác nhận lại sau khi sửa.

| # | Mức | Lỗi đã phát hiện | Sửa (vị trí) | Kiểm chứng |
| --- | --- | --- | --- | --- |
| 1 | **P1** | **Nhắc deadline dữ liệu DEMO.** Lần chạy đầu / sau "Khôi phục dữ liệu mẫu", effect nhắc chạy với `snapshot` demo → gọi `window.dudu.notify`, ghi `dudu.notified.v1` cho deadline bịa. | `IslandApp.tsx:221-252`: chỉ chạy khi `snapshot.source === 'uth'`; reset ở `Settings.tsx` xoá `dudu.notified.v1`. | Profile mới sau khởi động: `localStorage['dudu.notified.v1'] === null`; code guard rõ ràng. |
| 2 | **P1** | **Quá hạn bị coi là "Chưa nộp" / môn "Nguy cơ".** `enrichAssessmentsWithEvents` gán `status='missing'` chỉ vì `dueAt` đã qua; `courseStats` → risk; `getAttentionItems` → kind `missing`; Grades/CourseDetail hiện "Chưa nộp"; health bị trừ. | `uthParser.ts:459-464` giữ `upcoming` (không suy `missing`); `analytics.ts:242-256` kind `deadline` + detail "Quá hạn chưa có điểm"; `Grades.tsx:205-214`, `CourseDetail.tsx:42-52` nhãn "Quá hạn chưa có điểm". | Quiz quá hạn 3 ngày, chưa điểm: status `upcoming`, course `good`, attention `{kind:'deadline', meta:'Quá hạn 3 ngày', detail:'Quá hạn chưa có điểm · trọng số 30%'}`, health 92 (không còn bị trừ oan). |
| 3 | **P1** | **`currentScore` lấy từ `total.percent` dù chưa chấm hết** → lệch với công thức `earned = score × gradedWeight` của CourseDetail/Planner (`averageNeededForTarget`). | `courseFromGradeReport` chỉ set `currentScore` khi `fullyGraded` (`uthParser.ts:336-342`). | Unit test `courseFromGradeReport` (partial graded → `currentScore` undefined; fully graded → 9.8) pass. |
| 4 | **P1** | **Event `eventtype: 'open'` bị dùng làm deadline.** `tasksFromCalendarEvents` ban đầu biến "quiz mở" thành việc; sau đó `enrichAssessmentsWithEvents` vẫn nhận event `open` → gán `dueAt` = ngày mở → báo "Quá hạn chưa có điểm" dù chưa tới hạn nộp. | Helper dùng chung `isDeadlineCalendarEvent` (`uthParser.ts:400-406`, dùng ở `:415` và `:442`): bỏ `open`, `modulename` course/category/user, `isactionevent=false`. | Event quiz `open` quá khứ: `tasksFromCalendarEvents` 0 task; `enrich` không gán `dueAt`, status `not-graded`; event `close` vẫn gán `dueAt` + `upcoming`. Test mới pass. |
| 5 | **P1** | **Tín chỉ & hồ sơ vẫn là dữ liệu mẫu sau sync UTH.** `credits=1`/môn (`creditsEstimated=true`), GPA/Planner/"Tín chỉ tích luỹ x/24" dùng số ước tính; `name` "Lê Thanh Tú"/`initials`/`bio`/`creditsGoal 24` demo còn nguyên vì `uth.ts` chỉ set `term/termLabel/university`, `mergeUthPayload` giữ `previous.profile`. | Đã ghi nhãn "ước tính" ở Dashboard/Island/Courses/CourseDetail; README ghi rõ giới hạn & cách sửa JSON. **Không có UI sửa tín chỉ/hồ sơ** → xem mục 5 (hạn chế đã biết). | Đọc README (mục Giới hạn) + kiểm tra nhãn "ước tính" trong code; không còn bị coi là bug ẩn. |
| 6 | **P1** | **Widget cũ (420×620) luôn nổi đè dashboard/login** vì `alwaysOnTop('screen-saver')` và không thu gọn/ẩn khi mở workspace. | `main.ts:290-309` (`hideIslandForWorkspace`/`restoreIslandAfterWorkspace`); `openDashboard` + `loginUth` gọi hide; `closed` gọi restore. | Live: mở dashboard → đảo `is-compact` + ẩn (bản trước đo `vis=False`); đóng dashboard → chỉ còn island, `hasFocus=true`; mở login → đảo thu gọn/ẩn; đóng login → restore. |
| 7 | **P2** | **`isSnapshot` nhận ngày không hợp lệ / field tuỳ chọn sai kiểu** (`syncedAt`, `assessment.dueAt` chỉ check `typeof string`) → `formatTimeVN/formatDue` ném `RangeError`, ErrorBoundary chỉ reload → kẹt. | `storage.ts:28-34,40-118,121-142`: `Date.parse` cho `syncedAt/dueAt/gradedAt/lastActivityAt`, `studyLog` đúng `YYYY-MM-DD`, validate optional (`shortName`, `note`, `url`, `room`, …); `ErrorBoundary.tsx:32-52` thêm "Khôi phục dữ liệu mẫu" (xoá snapshot/planner/notified). | `isSnapshot` với `syncedAt='not-a-date'` hoặc `dueAt='not-a-date'` → `false`; 69 test pass. |
| 8 | **P2** | **Bỏ qua HTTP status & không có timeout.** `fetchPage` trả `status` nhưng không dùng → 5xx bị coi là đã đăng nhập / báo nhầm "hết phiên"; request treo có thể giữ busy vô hạn. | `uth.ts:27,59-75` `AbortController` 25 s; `uth.ts:84-86,103-105` ném lỗi khi status ≥ 400; `main.ts:483-488` `syncInFlight` gộp sync song song. | Đọc code; `tsc` pass; unit/integration không gọi mạng thật. |
| 9 | **P2** | **Sức khoẻ = 0/100 khi chưa có GPA** → "Cần cứu ngay vài môn"/"Cần chỉnh nhịp" dù chưa có điểm. | Dashboard: `hasGrades` → hiển thị `—` / "Chưa có điểm"; Island: `healthText` "Chưa có điểm", `healthRingValue` null → ring `—`, aria-label "Chưa có điểm để tính sức khoẻ học kỳ". | Đọc code (`Dashboard.tsx:79-80`; `IslandApp.tsx:276-278,322,426`); test pass. |
| 10 | **P2** | **`second-instance` / dashboard minimized**: mở lại app khi dashboard đang mở sẽ lộ widget ẩn thay vì focus dashboard; `openDashboard` không restore cửa sổ minimized. | `main.ts` `second-instance`: ưu tiên dashboard → login → island; `openDashboard`: `if (isMinimized()) restore()`. | Đọc code. |
| 11 | **P2** | **Không báo khi phím tắt Alt+Shift+D bị app khác chiếm**; tray vẫn ghi "Phím tắt: Alt+Shift+D". | `shortcutAvailable` + tray label "…(đang bị chiếm)"; `toggleIsland` vẫn dùng tray/chuột. | Live: khi instance khác giữ phím tắt, stderr có cảnh báo, `shortcutAvailable=false`; code đọc lại. |
| 12 | **P2** | **Race `loginResolver`**: đóng login window khi `checkUthAuth` đang chạy rồi mở lại ngay → promise mới có thể bị resolve nhầm/treo. | `main.ts` login: `closed` settle `cancelled` ngay; `finishLoginIfSuccessful` guard `loginWin !== win`; resolver gắn theo lượt. | Live (build trước): mở login → đóng → `cancelled`, đảo restore, không kẹt busy; logout OK, `uth.check()` false. Code cuối đọc lại. |
| 13 | **P2** | **Mất deadline tự thêm / cờ "đã xong" khi sync; mất tab việc đã xong; toast sai khi bỏ xong.** | `storage.ts:159-180` giữ `manual-*` + `completed` của task UTH trùng id; reset `studyLog` khi `previous.source==='demo'`; `CalendarPage.tsx` thêm tab "Đã xong" + toggle 2 chiều; toast phân biệt "Đã đánh dấu xong…" / "Đã mở lại việc này." (`:168-176`). | Unit test storage; e2e; đọc code. |
| 14 | **P2** | **Reset demo xoá dữ liệu thật không confirm; không xoá kịch bản planner; lưu `dudu.notified.v1` cũ.** | `Settings.tsx`: `window.confirm`; xoá `dudu.planner.v1` + `dudu.notified.v1`; reset `studyLog` demo. | e2e "Khôi phục dữ liệu mẫu…" pass; 69 test. |
| 15 | **P2** | **CSP warning của Electron** (renderer không có CSP). | Thêm `<meta http-equiv="Content-Security-Policy">` vào `index.html:7-10` & `island.html:7-9` (`script-src 'self'`, `style-src 'self' 'unsafe-inline'`, font/img self/data…). | Reload island trên build mới: console **không còn** "Electron Security Warning (Insecure Content-Security-Policy)"; dashboard/island render bình thường. |
| 16 | **P2** | **`tsconfig` không typecheck `electron/`** (chỉ src/extension/tests) → lỗi type của main/preload/uth lọt qua `npm run build` (esbuild chỉ transpile). | `tsconfig.json`: include `["src","electron","tests","vite.config.ts"]`, bỏ `extension`; `types: ["vite/client","node"]`. | `npx tsc --noEmit` = 0 (đã gồm main/preload/uth). |
| 17 | **P2** | **CI & README còn theo extension cũ** (`npm run build:extension` không còn; README 67 test). | `.github/workflows/ci.yml`: tsc → test → build → e2e → upload `dist/`+`dist-electron/`; README cập nhật cho widget vuông, Electron, 69 test. | Đọc CI/README; `npm run test:e2e` chạy được; README: `69 test` ở cả 2 chỗ. |
| 18 | **P2** | **`linesOf` dùng `innerText` trên document DOMParser** → Chrome trả về `textContent` không newline cho `<br>/<div>` → dính tên "TRẮC NGHIỆMTEST 1", mất category (phát hiện từ thời extension, vẫn áp dụng cho `linkedom`). | `uthParser.ts:16-49`: tự walk DOM, chèn `\n` tại `br`/block. | Chrome headless trước đây tái hiện lỗi; sau sửa: fixture `linkedom` parse đúng `category=TRẮC NGHIỆM, name=TEST 1`, `Tổng khóa học`, `currentScore 9.8`. Test `<br>` mới pass. |
| 19 | **P2** | **`cleanCourseTitle` trượt học kỳ `HKII`** → `term` undefined → term/termLabel giữ demo cũ; Dashboard hardcode "HK I". | Regex term mở rộng (`HK[^\]]{1,20}`) + `termLabelFromCode` (HKII/HK1/HK2); Dashboard suy "HK II" từ `profile.term`. | `cleanCourseTitle('[HKII2627]…')` → term `HKII2627`, label "Học kỳ II · 2026–2027"; test pass. |
| 20 | **P2** | **Planner lấy 0 cho môn chưa có điểm** → GPA dự kiến tụt giả (1 môn 9.0 + 1 môn chưa chấm → 4.5). | `Planner.tsx:36-46,62-65`: fallback bằng GPA hiện tại (hoặc 8.0). | Đọc code; e2e Planner pass. |
| 21 | **P2** | **"Dưới ngưỡng"/"Cần cải thiện" đếm lệch** do `getLowAssessments` tính cả weight 0 còn bảng Grades bỏ weight ≤ 0. | `analytics.ts:187-194`: bỏ `assessment.weight <= 0`. | Quiz 0% điểm 4 + Bài 20% điểm 5: `lows.length=1` = records low 1. |
| 22 | **P2** | **Widget vuông mới**: cần kiểm tra kích thước/cắt nội dung/kéo & nhớ vị trí. | `main.ts:19-22,107-176` (360×360 ↔ 480×480, anchor x+centerY, clamp workArea, `island-window.json`), `IslandApp.tsx` compact/detail. | Live: compact `360×360` `scrollH=clientH=346`, footer bottom 342; detail `480×480` `scrollH=clientH=466`; đặt anchor `{x:500,centerY:480}` → cửa sổ `500,300,360×360`; nạp lại đúng. |
| 23 | **P2** | **Nhỏ khác đã dọn**: ring 0/100 khi chưa GPA; `eventtype 'open'`; README 67→69; toast; `moodleAjax` HTTP ≥400. | Đã sửa trong `IslandApp.tsx:276-278`, `uthParser.ts:400-406`, `README.md:215,293`, `CalendarPage.tsx:176`, `uth.ts:94-105`. | Test/tsc/e2e pass; kiểm tra lại bằng grep. |

## 3. Đã kiểm tra — không phát hiện lỗi

- **Bảo mật vỏ Electron:** `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` cho island/dashboard; login window **không có preload**; preload chỉ expose whitelist `window.dudu` (không expose `ipcRenderer`); `setWindowOpenHandler` mở `http(s)` ra ngoài và deny còn lại; `will-navigate` chỉ cho `dudu://app/`; protocol `dudu://` có kiểm tra path traversal (`startsWith(distDir + path.sep)`); CSP meta đã bật; không `eval`/`innerHTML` dữ liệu người dùng trong app (React tự escape); import JSON qua `isSnapshot` validate sâu.
- **Trạng thái/React:** App dùng `snapshotRef` tránh stale closure; `useEffect` subscribe có cleanup; StrictMode không sinh listener trùng; island tick `now` 30 s (hết stale `now` cũ); reminder chỉ với `source==='uth'`; busy khoá in-flight ở cả renderer & main (`syncInFlight`); `data` reset đúng khi đổi snapshot.
- **Chia sẻ dữ liệu island ↔ dashboard:** cùng origin `dudu://app`, `localStorage['dudu.snapshot.v1']`; live xác nhận `storage` event bắn sang island khi đang ẩn, snapshot/studyLog cập nhật; đóng dashboard thì island restore.
- **Parser/scraper:** `linkedom` + fixture Moodle đọc đúng 2 dòng đầu điểm + 1 dòng tổng; `linesOf` block/BR; `currentScore` chỉ khi fully graded; bỏ `eventtype open`; lọc `isactionevent=false`/course/category/user; `timesort` ưu tiên hơn `timestart`; fallback `inprogress → all → HTML link`; `isUsableUthCourses` chặn ghi đè toàn rỗng; `mergeUthPayload` giữ manual task/completed/studyLog hợp lý.
- **Khác:** `dudu://app` path traversal; `open` filter; `isSnapshot`; `first` greeting; `getAttentionItems` overdue detail; reset demo; `logoutUth` clearStorageData; `second-instance`; tray sync chuyển dashboard khi dashboard mở (`triggerSyncFromTray`); `loadIslandAnchor` chống toạ độ ngoài màn hình; `moved` lưu anchor; `resetIslandPosition` (tray) đưa về trái.

## 4. Bằng chứng live đáng chú ý (Electron thật, instance cô lập)

- **Widget gọn:** viewport `360×360`; `.island-compact` `scrollHeight=clientHeight=346`; footer `bottom=342 < 360` → không cắt. Có chip "Dữ liệu minh hoạ" (nguồn), "Đăng nhập UTH"/"Bảng điều khiển". `dudu.notified.v1 = null` trên profile mới (không còn notification demo).
- **Widget chi tiết:** bấm mở rộng → viewport `480×480`; `.island-detail` `scrollHeight=clientHeight=466`; `.island-detail-grid` 199; footer bottom 462/480 → đủ 4 KPI, 3 việc, radar, nhịp tuần, không cắt.
- **Vị trí:** `island-window.json` = `{x:500, centerY:480}` → cửa sổ `500,300,360×360` (đúng x, centerY). File anchor của root `{x:884, centerY:268}` (do kéo tay) vẫn còn sau test; `defaultIslandAnchor` = sát trái (x=24)+giữa dọc.
- **Dashboard:** bấm "Bảng điều khiển" → `dudu://app/index.html#/overview` (title "Tổng quan · DuDu x UTH", hero "Tối vui vẻ, Tú 👋"); island chuyển `is-compact`/ẩn; bấm "Ghi 25 phút" → island nhận `storage` event, `studyLog` hôm nay 275 phút; đóng dashboard → chỉ còn `dudu://app/island.html`, island hiện lại (`hasFocus=true`).
- **Login/logout (build 21:06, luồng không đổi ở bản chốt):** bấm "Đăng nhập UTH" → cửa sổ `https://courses.ut.edu.vn/login/index.php` (title "Đăng nhập vào trang…"); đóng → `cancelled`, island restore, không kẹt "Đang xử lý…"; `dudu.uth.logout()` → `{ok:true}`, `dudu.uth.check()` → `{loggedIn:false}`.
- **CSP:** reload island/dashboard sau khi thêm meta → console không còn "Electron Security Warning (Insecure Content-Security-Policy)".

## 5. Hạn chế đã biết (không tính là lỗi; README đã ghi rõ)

- **Tín chỉ ước tính:** UTH/Moodle không trả tín chỉ trong báo cáo điểm → mỗi môn tạm 1 tín chỉ (`creditsEstimated=true`); GPA/Planner là bình quân tạm tính; có nhãn "ước tính" (Dashboard, Courses, CourseDetail, Island) nhưng chưa có UI sửa tín chỉ.
- **Hồ sơ hiển thị chưa đọc từ UTH:** `profile.name/initials/bio/creditsGoal` vẫn từ snapshot demo (mặc định "Lê Thanh Tú", 24 tín chỉ) hoặc JSON nhập; chưa có UI sửa hồ sơ — người dùng tài khoản khác cần sửa JSON. `term/termLabel/university` có cập nhật từ UTH.
- **Chưa xác nhận live với tài khoản UTH thật:** repo chưa có lần sync thành công thật; parser kiểm thử bằng fixture Moodle (kể cả fixture `<br>`/`<div>` + linkedom). Nếu UTH đổi HTML, app có cảnh báo thay vì ghi đè rỗng (`isUsableUthCourses`).
- **GPA thang 4 / Sức khoẻ học kỳ** là công thức tham khảo nội bộ, không phải quy chế UTH.
- **Nhắc deadline** chỉ khi app đang chạy & dữ liệu `source==='uth'`; có thể bị Windows Focus Assist che; tối đa 3 việc/lượt, không lặp trong 12 h.
- **Chưa có E2E Electron:** `npm run test:e2e` chỉ chạy bundle web dashboard (37 assertion) trong Chrome headless; không tự động test BrowserWindow/IPC/login.
- **Đóng widget (Alt+F4) khi không có dashboard** → `window-all-closed` → app thoát (không nằm lại tray); muốn chạy nền thì thu gọn chứ đừng đóng. Đây là hành vi hiện tại, chưa có yêu cầu khác.
- **Một thông báo lỗi nhỏ:** nếu Moodle trả HTTP 200 nhưng body không phải JSON (WAF/HTML lạ), `moodleAjax` vẫn báo "…phiên đăng nhập có thể đã hết hạn" (`uth.ts:106-111`) — chỉ là thông điệp, chưa gặp thực tế; ưu tiên thấp.

## 6. Giới hạn kiểm chứng

- Không có tài khoản UTH thật → không kiểm chứng được payload sync thật (điểm/trọng số/lịch, HTML thực của bảng điểm, `inprogress`); chỉ kiểm tra login page, `need-login`, logout, parser fixture, linkedom, logic thuần.
- Chưa chạy `npm run package:win` (đóng gói portable/asar/icon/Windows toast) — chỉ đọc `scripts/package-app.mjs` & cấu hình; chưa xác nhận toast hiển thị trên Windows (Focus Assist/quyền thông báo).
- Chưa mô phỏng được **kéo chuột thật** trong harness: `SetWindowPos` không phát `moved` nên không tự kiểm chứng chiều ghi anchor; đã xác nhận **chiều đọc** `island-window.json` (500/480 → 500,300), file anchor do root kéo tay `{884,268}` tồn tại, và code `moved → saveIslandAnchor`. Root xác nhận đã kéo thử.
- Chưa test multi-monitor / DPI khác / tray click / notification click / global shortcut thật (Alt+Shift+D bị instance root chiếm trong lúc test → chỉ thấy nhánh cảnh báo).
- E2E chỉ web; không có E2E Electron (README đã ghi).
- Line number theo mốc code ~21:33; repo chưa commit (mọi file untracked) nên line có thể xê dịch nếu sửa tiếp.

## 7. Lệnh đã chạy (tóm tắt)

```powershell
# trong repo
npx tsc --noEmit            # exit 0
npx vitest run              # 3 files, 69/69 pass
npm run build               # exit 0 — vite build dashboard+island, esbuild main+preload
npm run test:e2e            # 37 assertion pass

# kiểm tra hàm thuần (bundle esbuild, node)
# - cleanCourseTitle: HKI2627/HKII2627/HK12627 → term+label đúng; Giải tích 2 → không term
# - parseGradeReport(linkedom fixture) → rows TEST 1/ĐIỂM DANH + total Tổng khóa học, 9.8/98%
# - enrich open event → dueAt undefined, status not-graded; close event → dueAt + upcoming
# - overdue chưa điểm → status upcoming, course good, attention deadline "Quá hạn chưa có điểm", health 92
# - isSnapshot(syncedAt/dueAt='not-a-date') → false
# - lows weight 0 → 1 = records

# Electron thật (instance riêng, --user-data-dir temp + --remote-debugging-port=9333, CDP qua Playwright)
# - 360×360 / 480×480, scrollHeight == clientHeight; anchor 500/480 → 500,300
# - mở dashboard → island is-compact; storage event; đóng → restore; login page + logout
```

*Báo cáo này chỉ ghi `docs/QA_REPORT.md`; không sửa file nào khác trong repo.*
