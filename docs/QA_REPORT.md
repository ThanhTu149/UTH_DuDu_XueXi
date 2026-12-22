# QA_REPORT — DuDu × UTH v2 (QA v2)

- **Ngày review:** 23/12/2026, 01:00–01:27 (Asia/Ho_Chi_Minh). Mốc code chốt: ~01:25 (đã gồm đợt sửa P2 cuối 01:24–01:25; re-check cuối lúc 01:26–01:27).
- **Người review:** `qa-reviewer` (task-6) — read-only; chỉ ghi file này. Không commit/push.
- **Bối cảnh:** v2 (package `0.2.0`, chưa commit) trên nền Electron "DuDu × UTH": đồng bộ tin cậy/partial, `syncDiff` "Có gì mới", tài khoản UTH lưu mã hoá DPAPI + auto-login, widget quick actions/auto-sync, Tonight planner, Settings credits/tài khoản, Dashboard nhãn "Điểm TB tạm tính"/coverage/partial.
- **Ràng buộc đã tuân thủ:** **không đăng nhập UTH, không đọc/in/copy `userData/uth-account.bin` hay bất kỳ secret nào**, không điều khiển app Electron đang chạy.
- **Phạm vi:** `electron/credentials.ts`, `electron/main.ts`, `electron/preload.ts`, `electron/uth.ts`; `src/lib/{storage,syncDiff,analytics,studyPlan,uthParser,desktop}.ts`; `src/island/IslandApp.tsx` (+css); `src/screens/{Tonight,Settings,Dashboard,Grades,CourseDetail,CalendarPage,Planner,...}.tsx`; `src/App.tsx`; `src/types.ts`; `tests/*`; `scripts/{e2e-smoke,build-electron,package-app}.mjs`; `README/docs ARCHITECTURE/PRIVACY`; `package.json`.
- **Cách kiểm chứng:** đọc code; `npx tsc --noEmit`; `npx vitest run`; `npm run build`; `npm run test:e2e`; bundle hàm thuần bằng esbuild rồi chạy repro cho `mergeUthPayload`/`getAttentionItems`/`buildTonightPlan`/`buildSyncChanges`/`getLowAssessments`; đối chiếu test mới & docs. (Không chạy live UTH/DPAPI theo yêu cầu.)

## 1. Kết luận nhanh (mốc chốt 01:25, re-check 01:27)

| Mức | Còn tồn tại | Ghi chú |
| --- | --- | --- |
| **P0** | **0** | Không phát hiện. |
| **P1** | **0** | 5 lỗi P1 phát hiện trong đợt review đã được root sửa và tôi kiểm chứng lại (mục 2). |
| **P2** | **0** | 3 P2 nhỏ phát hiện ở mốc 01:23 (cross-window re-merge, message need-login ở widget, auto-login khi demo + credential cũ) đã được root sửa & tôi re-check (mục 4). |

**Kiểm chứng tự động tại mốc chốt:**

```text
npx tsc --noEmit   → 0 lỗi
npx vitest run     → 4 file, 89/89 pass
                     (analytics 27 · storage 13 · uthParser 29 · v2 20)
npm run build      → OK (tsc + vite dashboard/island + esbuild main/preload)
npm run test:e2e   → 49 assertion pass, 0 page error
```

**Lịch sử nhanh:** v1 (22/12, 69 test/37 assertion) đã được thay thế bởi báo cáo này; các lỗi v1 đã sửa trong đợt trước vẫn giữ (xem mục 7).

## 2. Lỗi P1 phát hiện trong đợt review → đã sửa → đã xác nhận

### P1-1. Mất deadline quá hạn sau sync + "deadline-removed" giả (calendar window & limit)
- **Trước:** `uth.ts` chỉ lùi lịch 1 ngày (`timesortfrom: nowSec - 86_400`), `limitnum: 50`, `aftereventid: 0` (không phân trang); `storage.ts` chỉ carry `dueAt`/task cũ khi `!calendarOk`. Repro: previous UTH có assessment + task `uth-event-*` quá hạn 3 ngày; sync kế tiếp `calendarOk=true` (event ra khỏi cửa sổ) → `dueAt` = undefined, task biến mất, `sync.changes` báo `deadline-removed` "không còn trong lịch UTH", `getAttentionItems` không còn việc quá hạn. >50 action event trong 180 ngày cũng bị cắt tương tự.
- **Đã sửa:** `electron/uth.ts:288-316` `fetchActionEventsByTimesort` phân trang `aftereventid` tối đa 12×50; `:318-343` `getCalendarEvents` dùng `now − 120 ngày … now + 180 ngày`; `src/lib/storage.ts:257-274` **luôn** carry `dueAt`/`url` (và status `upcoming` nếu `not-graded`) khi incoming thiếu; `:301-319` giữ task `uth-event-*` last-known-good, trừ khi `coveredByAssessment` (cùng môn + tên chuẩn hoá, assessment có `dueAt`/`score`/`graded`); `syncDiff` bỏ deadline cho assessment đã chấm / task đã được đại diện.
- **Xác nhận:** repro cũ (quá hạn 3 ngày, event vắng, `calendarOk=true`) → `dueAt` giữ nguyên, task cũ giữ, `changes` rỗng, attention vẫn có việc quá hạn. Test mới pass.
- **Đánh đổi đã ghi docs:** last-known-good khiến event bị UTH xoá thật vẫn còn (không có `deadline-removed` cho task độc lập) — có ghi rõ trong README/ARCHITECTURE.

### P1-2. `getAttentionItems` chọn đầu điểm weight 0 làm "điểm yếu nhất môn"
- **Trước:** `analytics.ts` vòng `weakestLow` không lọc `weight > 0`, trong khi `getLowAssessments` đã lọc. Repro: demo `mdt` + `{weight:0, score:2}` → `getLowAssessments` chỉ có Giữa kỳ 1 (6.5), nhưng attention trả `low-zero-low` "Quiz không trọng số chỉ đạt 2.0/10" và **mất `low-mdt-a1`**.
- **Đã sửa:** `src/lib/analytics.ts:303-307` chỉ xét `assessment.weight > 0`; thêm `getWeakestLowAssessments` cho widget. **Xác nhận:** attention `mdt` giờ là `low-mdt-a1` (6.5); `getLowAssessments(zero-low)` = false; test v2 pass.

### P1-3. "Đổi tài khoản" không đổi tài khoản, vẫn lưu credential chưa xác minh
- **Trước:** `uth.ts` early-return `{ok:true, message:'Phiên UTH đang hoạt động.'}` khi session còn hạn (GET `/login/index.php` bị redirect) → không thử username/password mới; `main.ts` vẫn `saveUthAccount(...)`; Settings báo đã lưu; sync vẫn dưới phiên cũ.
- **Đã sửa:** `electron/uth.ts:143-158` **luôn `await logoutUth()`** (fail nếu không xoá được) trước khi mở form/POST login, bỏ early-return; `:158-208` lấy `logintoken`, POST form, nhận diện lỗi trong body khi `response.url` rỗng, `checkUthAuth()` xác nhận; `electron/main.ts:523-541` chỉ `saveUthAccount` khi `result.ok`, trả `saved: boolean`; Settings chỉ báo "đã lưu mã hoá" khi `result.saved && info.hasSaved` (`Settings.tsx:117-124`).
- **Xác nhận:** đọc code + PRIVACY.md v2 (đã nêu rõ logout trước, mất phiên cũ nếu nhập sai); không đăng nhập live theo ràng buộc task. (Đánh đổi: nhập sai khi đổi tài khoản sẽ mất phiên cũ — docs đã ghi.)

### P1-4. Auto-login sai credential lặp lại mỗi 10 phút → nguy cơ khoá tài khoản
- **Trước:** `autoSync` không skip khi `needsLogin`; mỗi 10 phút `syncWithAutoLogin` lại `loginWithCredentials` với credential cũ; auto-login fail không có backoff.
- **Đã sửa:** `IslandApp.tsx:226-255` `autoSync` guard `busyRef || needsLoginRef`; single-flight `busyRef` dùng chung với nút tay; skip khi `source==='demo'` + `dudu.demoPinned.v1`; `replaceSnapshot` (`:125-134`) clear `needsLogin` khi nhận snapshot UTH có `syncedAt` mới; App `handleSync` dùng `syncingRef` (`App.tsx:117-147`), `handleLogin` không còn closure `syncing` cũ; Settings disable "Mở cửa sổ UTH" khi `syncing` (`Settings.tsx:336`).
- **Xác nhận:** code + test v2; autoSync fail dùng `response.message` (nêu rõ credential đã lưu sai), flag needsLogin một lần; `main.ts:503-510` `syncInFlight` gộp call song song.
- **Tồn dư nhỏ lúc chốt 01:23** (demo + credential cũ; cross-window) đã được sửa ở đợt 01:24–01:25 — xem mục 4.

### P1-5. Quiz vừa chấm vẫn thành task "quá hạn" + "Có gì mới" báo vừa mất vừa thêm hạn
- **Trước:** `enrichAssessmentsWithEvents` skip assessment `graded` → mất `dueAt`; `tasksFromCalendarEvents` dedupe theo `assessment.dueAt === task.dueAt` không khớp → event `close` còn trong cửa sổ thành `uth-event-*`; attention hiện task "Quá hạn" dù đã có điểm 9.0; `sync.changes` = `grade-added` + `deadline-added` + `deadline-removed`.
- **Đã sửa:** `src/lib/uthParser.ts:470` chỉ `if (a.dueAt) return a;` (gắn `dueAt` cho cả graded, giữ status `graded`); `electron/uth.ts` dedupe task theo môn + tên chuẩn hoá (không so `dueAt`); `storage.ts` `coveredByAssessment`; `syncDiff` không báo deadline cho assessment đã chấm / task represented.
- **Xác nhận:** repro cũ (điểm 9.0, close event −2h) → assessment graded vẫn có `dueAt`, `tasks=[]`, attention rỗng, `changes` chỉ còn `grade-added`; test mới pass.

## 3. P2 đã sửa & xác nhận trong đợt review

| Lỗi P2 | Sửa & xác nhận |
| --- | --- |
| Tonight: block bị cắt `… làm trước một phần` nhưng `deferred` rỗng, message/UI "Vừa đủ…/Không có việc nào bị dời" (1 việc 50′, 30′ rảnh). | `studyPlan.ts` thêm deferred `… — phần còn lại`; repro: 30′ → block 25′ + deferred 25′ + message "Có khoảng 50 phút… chỉ có 30 phút"; test v2 + e2e pass. |
| Settings save-fail (safeStorage không khả dụng/ghi lỗi) vẫn toast "Tài khoản đã được lưu mã hoá…". | `main.ts:523-541` trả `saved:false` + cảnh báo; `Settings.tsx:117-124` chỉ báo lưu khi `saved && info.hasSaved`, ngược lại "Chưa lưu được mật khẩu…". |
| `coursesUpdated` tính cả môn báo cáo rỗng; `gradesAt` cập nhật sai. | `storage.ts:329-340`: `updatedCount = coursesOk − coursesEmpty`; `gradesAt` theo updatedCount; `Settings` thêm `emptyCourseCount`; repro: 2 môn, 1 rỗng → `partial=true, coursesUpdated=1/2, failed=0`. |
| Undo snapshot 7s đè mất sync/edit mới. | `IslandApp.tsx:368-437` undo giờ chỉ áp ngược `handled/snoozed/task.completed` trên snapshot hiện tại (`AttentionUndo`), không `replaceSnapshot` snapshot cũ. |
| `syncDiff` điểm giảm vẫn ghi "đổi từ 6.5 **lên** 5.5". | `syncDiff.ts:108-114` `direction = current > before ? 'lên' : 'xuống'`. |
| Calendar fail chỉ carry `dueAt` nhưng status `not-graded` → CourseDetail "Chưa diễn ra". | `storage.ts:257-274` khi carry `old.dueAt` + status `not-graded` → set `upcoming`; test. |
| Island `needsLogin` không reset khi dashboard sync/login thành công → vẫn "Đăng nhập UTH". | `IslandApp.tsx:125-134` `replaceSnapshot` tự clear khi snapshot `uth` có `syncedAt` mới. |
| `App.handleLogin` gọi `handleSync` closure cũ (`syncing=true`) → bỏ sync sau login. | `App.tsx:117-147` dùng `syncingRef`; Settings disable login khi syncing. |
| Auto-sync sau "Khôi phục dữ liệu mẫu" ghi đè lại dữ liệu thật. | `DEMO_PIN_KEY` (`dudu.demoPinned.v1`) set ở Settings reset + ErrorBoundary reset; autoSync skip khi demo+pinned; clear khi sync thủ công thành công; copy nói rõ "tạm dừng cho tới khi bạn bấm Đồng bộ UTH". |
| PRIVACY.md vẫn v1 ("Không đọc/lưu mật khẩu", "không mã hoá") trái v2. | `PRIVACY.md` đã viết lại cho v2 (DPAPI, logout-trước, rủi ro, xoá). |
| Limit 50 action events / cửa sổ 1 ngày. | Đã gộp ở P1-1 (phân trang 12×50, −120/+180 ngày). |
| Version lệch (`preload`/`package-app` 0.1.0 vs `package.json` 0.2.0). | `preload.ts` 0.2.0; `package-app.mjs` đọc `packageJson.version`. |
| `App`/autoSync/Island syncNow need-login message bị thay bằng câu chung; Settings save lỗi. | App `notify(response.message,true)`; autoSync notice dùng `response.message`; Island `syncNow` dùng `response.message || fallback` (P2-2, đã sửa 01:24). |

## 4. P2 phát hiện ở mốc 01:23 → đã được root sửa & re-check (P2 còn lại = 0)

> Sau khi tôi chốt báo cáo lần đầu (01:23), root đã sửa nốt 3 P2 dưới đây. Tôi đọc lại code + test mới, chạy lại `tsc`/`vitest`/`build`/`e2e` lúc 01:26–01:27 và repro lại merge 2 lần — xác nhận đã hết. **P2 còn tồn tại: 0.**

### P2-1. Re-merge cùng payload làm mất `sync.changes`; autoSync không set `busy` → nút tay bị bỏ qua im lặng
- **Trước:** `m1 = mergeUthPayload(prev, payload)` → `sync.changes = ['grade-changed']`; `m2 = mergeUthPayload(m1, payload)` → `changes = []` (dữ liệu còn lại giống hệt). Island autoSync + sync tay ở dashboard có thể cùng nhận một payload từ `syncInFlight` rồi merge 2 lần → "Có gì mới" mất. AutoSync đặt `busyRef` nhưng không `setBusy` → nút widget vẫn enabled nhưng bấm bị return im lặng.
- **Đã sửa:** `src/lib/storage.ts:355-362` — nếu `buildSyncChanges` lần 2 rỗng **và** `previous.sync?.at === candidate.sync.at` **và** `previous.sync.changes?.length` → giữ `previous.sync.changes`; `src/island/IslandApp.tsx:231-232,257-259` autoSync `setBusy(true)`/`finally setBusy(false)`; test mới `tests/v2.test.ts:265` "merge cùng một payload lần hai vẫn giữ 'Có gì mới' của lần đầu".
- **Re-check:** repro `m1 changes=['grade-changed']` → `m2 changes=['grade-changed']` (trước sửa `[]`); `v2.test.ts` 20 test, tổng 89/89 pass; code autoSync setBusy đã đọc lại.

### P2-2. Widget: `syncNow` khi need-login dùng câu chung, bỏ `response.message`
- **Trước:** `IslandApp.tsx:182-185` luôn `setNotice('Phiên UTH đã hết hạn — bấm Đăng nhập UTH nhé.')` → mất lý do cụ thể khi auto-login saved account thất bại.
- **Đã sửa:** `src/island/IslandApp.tsx:182-185` → `setNotice({ text: response.message || 'Phiên UTH đã hết hạn — bấm Đăng nhập UTH nhé.' })`; đọc lại code xác nhận.

### P2-3. AutoSync ở trạng thái demo + credential cũ sai vẫn thử login lại mỗi 10 phút
- **Trước:** `IslandApp.tsx:241` chỉ `flagNeedsLogin(true)` khi `snapshotRef.current.source === 'uth'` → snapshot `demo` (không pin) + `uth-account.bin` cũ/sai: auto-sync 10 phút/lần vẫn POST login fail, không set needsLogin → lần sau thử tiếp.
- **Đã sửa:** `src/types.ts:173` thêm `DesktopSyncResult.autoLoginFailed?: boolean`; `electron/main.ts:441-447` set `autoLoginFailed: true` khi auto-login bằng tài khoản đã lưu thất bại; `src/island/IslandApp.tsx:242-254` flag `needsLogin` + notice **một lần** khi `source === 'uth' || response.autoLoginFailed`; demo không có tài khoản lưu vẫn im lặng; `autoSync` guard `needsLoginRef` (`:227`) nên lần sau không thử nữa.
- **Re-check:** đọc code types/main/IslandApp; luồng demo + `autoLoginFailed` giờ dừng sau lần đầu. (Không login live theo ràng buộc.)

### Ghi chú docs (đã xử lý)
- README/ARCHITECTURE đã được docs-writer cập nhật **89 test (v2 20), 0 P2 còn lại**; các ghi chú cũ về `appVersion 0.1.0`, `island.html color-scheme: dark`, thư mục `release/` v1 cũ và "QA_REPORT bản v1" đã được root/docs xử lý. `release/` chỉ còn bản 0.2.0 lúc 01:28 23/12/2026.
- Các "tồn dư v2" đã được docs ghi nhận (không tính lỗi): `greetingFor` dùng giờ máy; `make-icons.py` đường dẫn cũ; `styles.css` token v1 bị `v2.css` đè; `docs/design/...`; `dudu-wordmark.svg` chưa dùng trong UI.

## 5. Đã kiểm tra — không phát hiện lỗi

- **Merge tin cậy:** môn `coursesFailed` → giữ course cũ; báo cáo rỗng bất thường → giữ course cũ + `preservedEmpty` → partial; `calendarOk=false` → giữ `dueAt`/`url` + task cũ; `calendarOk=true` thiếu event/dueAt → carry dueAt/task (last-known-good); `creditsEstimated=false` được giữ; task `manual-*` + `completed` của `uth-event-*` trùng id được giữ; `studyLog` demo bị reset lần sync thật đầu, các lần sau giữ; `sync` metadata (`partial`, `gradesAt`, `calendarAt`, `calendarOk`, `coursesTotal/Updated/Failed`, `changes`) tính đúng; re-merge cùng payload giữ `changes` (P2-1 đã sửa); prune `attention.handled/snoozed` theo `validIds` (ignoreDismissals); `isSnapshot` validate `sync` + `attention` + ngày + optional fields. Đã đối chiếu 13 test `storage.test.ts` + 20 test `v2.test.ts`.
- **syncDiff:** không báo lần đầu demo→UTH; `grade-added/changed` (đúng chiều lên/xuống), `deadline-moved/added/removed`, `course-added/removed`, task changes; bỏ deadline cho assessment graded / task represented; dedupe id; sort + tối đa 12. Đã kiểm tra chéo repro P1-1/P1-5 (sau sửa: `deadline-removed` không còn ảo, chỉ còn `grade-added`/`grade-changed`).
- **Analytics/priority:** bucket future ≤24h → ≤72h → overdue/no-due → low-score → far; 3 việc quá hạn không chiếm suất việc còn 2 giờ (test); `getLowAssessments` weight>0 & low attention 1/môn weight>0; `handled/snoozed` lọc đúng; `CalendarPage` dùng `ignoreDismissals:true` nên "Hoãn 1h" vẫn hiện trong Lịch (đúng toast); reminder lọc "fresh" 12h **trước** khi slice 3; reminder chỉ source `uth`.
- **Island quick actions:** `Xong` → `handled` (+ `completed` cho task), `Hoãn 1h` → `snoozed` + hết hạn sau 60′; `undo` delta (P2 đã sửa); `openItem` dùng `dudu.open-external` (chỉ `https://courses.ut.edu.vn/...`) hoặc route nội bộ; `nextAction`/`restAttention`/`lows` nhất quán; `needsLogin` clear khi snapshot mới; autoSync skip pinned demo/needsLogin; `DEMO_PIN_KEY` xoá khi sync thủ công thành công; `Settings`/`ErrorBoundary` reset đặt pin.
- **Tonight/studyPlan:** clamps 15–600′; buffer ~17% (5–20′); ưu tiên 24h → low-score → 24–72h → overdue/no-due → far; partial block + phần còn lại vào `deferred`; dismissed/completed bị loại; 0 việc → message nghỉ + không block rỗng; low-score title/summary đúng; link course/grade/calendar/external đúng. (Không còn lỗi P1/P2 đã biết ngoài ghi chú `now` stale đã ghi docs.)
- **Settings/account/credits:** password state không log/không vào snapshot; `remember=false` → `clearUthAccount`; save fail → `saved:false`, toast đúng; `credits` 0–20 → `creditsEstimated=false`, merge giữ; `creditsGoal` 1–200; `logout` xoá account + partition; account hint username.
- **Auth/DPAPI (theo code, không login/không đọc file):** `safeStorage.isAsyncEncryptionAvailable/encryptStringAsync/decryptStringAsync`; file `userData/uth-account.bin` mã hoá, mode `0600`; không log/không vào snapshot/JSON; `shouldReEncrypt` re-write; `loginWithCredentials` logout trước, `logintoken`, POST đúng origin UTH, xử lý `response.url` rỗng bằng body, xác nhận `checkUthAuth`; `syncWithAutoLogin` chỉ thử khi `need-login` & có saved; `dudu:open-external` chỉ UTH; IPC whitelist; contextIsolation/sandbox/nodeIntegration false; login window không preload; CSP; `dudu://app` path guard.
- **Dashboard:** nhãn "Điểm TB tạm tính", coverage `x/y môn có điểm`, "tín chỉ ước tính", partial banner + "Có gì mới" (4 + link), external links mở đúng qua `_blank`→`shell.openExternal`, footer mốc `Điểm cập nhật … · Lịch …`, health copy; nhãn `creditsEstimated` ở Courses/CourseDetail/Island; sửa tín chỉ trong Settings có hiệu lực & được giữ sau sync.

## 6. Giới hạn kiểm chứng

- **Không đăng nhập UTH / không đọc `uth-account.bin` / không secret** theo yêu cầu task → không thể xác nhận live: POST login thật, lưu/giải mã DPAPI trên máy, auto-login thành công, HTML UTH thật, `inprogress` thật. Các phần này xác nhận bằng code + unit test + docs; root ghi nhận UTH trả 403 tạm thời khi test app thật (rate limit), không phải lỗi logic.
- **Không chạy/điều khiển Electron thật** trong đợt này (app đang mở có thể là của root); E2E chỉ trên bundle web + preview widget (49 assertion). Tray/kéo widget/DPAPI/notification/form login/auto-sync chưa có E2E tự động (docs đã ghi).
- Không chạy `npm run package:win`; chỉ đọc `package-app.mjs`/docs. Chưa kiểm tra bản portable/asar/icon/Windows toast/DPAPI trên bản đóng gói.
- Không kiểm tra đa màn hình/DPI khác, macOS/Linux, nhiều tài khoản/học kỳ.
- Một số hành vi là đánh đổi có chủ đích & đã ghi docs (không tính lỗi): task UTH last-known-good (event bị xoá thật vẫn giữ); `partial` merge có thể khác `status` main; `coursesEmpty` không lưu trong `SnapshotSync`; `calendarOk` mặc định true khi payload không có report; `now` Tonight chỉ refresh khi snapshot/available đổi; form login luôn logout phiên cũ.
- Line number theo mốc code ~01:25; repo chưa commit (untracked) nên có thể xê dịch.

## 7. Lịch sử v1 (tóm tắt — đã thay bằng v2)

- 22/12/2026, v1 Electron widget vuông: 69 test/37 assertion. Đã phát hiện & root sửa: notification demo; overdue→missing; event `open`; `currentScore` fully-graded; widget đè dashboard/login; `isSnapshot` ngày; HTTP status/timeout; health 0; second-instance/minimized; shortcut; login resolver race; merge task/studyLog; tab Đã xong; reset confirm; CSP; tsconfig electron; CI/README; `linesOf` block/BR; HKII; Planner; low weight-0; ring; README 67→69; toast. Toàn bộ đã xác nhận lại trong v1 và vẫn còn trong v2 (trừ các thay đổi v2 nêu trên).

## 8. Lệnh & repro đã chạy (tóm tắt)

```powershell
npx tsc --noEmit     # 0 lỗi
npx vitest run       # 89/89 pass — analytics 27, storage 13, uthParser 29, v2 20
npm run build        # OK — vite dashboard/island + esbuild main/preload
npm run test:e2e     # 49 assertion pass, 0 page error

# bundle esbuild (node) — repro đã chạy:
#  P1-1: previous UTH có dueAt quá hạn 3 ngày + task uth-event-old; payload calendarOk=true thiếu event
#        → sau sửa: dueAt giữ, task giữ, changes không còn deadline-removed; trước sửa: mất dueAt/task + deadline-removed
#  P1-2: mdt + {weight:0,score:2} → trước: attention low-zero-low, mất low-mdt-a1; sau: low-mdt-a1
#  P1-5: quiz graded 9.0 + close event −2h → trước: task uth-event-12 "Quá hạn", changes added+removed;
#        sau: assessment dueAt giữ, tasks=[], attention=[], changes=[grade-added]
#  Tonight: 1 task 50′ + 30′ → block 25′ + deferred 25′ + message "Có khoảng 50 phút…"
#  empty report: 2 môn, 1 rỗng → partial=true, coursesUpdated=1/2, failed=0, course cũ giữ 4 assessments
#  merge 2 lần cùng payload: trước sửa m2=[]; sau sửa m1=['grade-changed'] → m2=['grade-changed'] (đã xác nhận)
```

*Báo cáo này chỉ ghi `docs/QA_REPORT.md`; không sửa file nào khác, không commit/push.*
