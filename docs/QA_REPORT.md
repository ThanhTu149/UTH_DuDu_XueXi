# QA_REPORT — DuDu × UTH v3 · Learning Hub (QA v3 · task-14)

- **Ngày review:** 23/12/2026 — **QA offline 02:04–02:41** + **cập nhật live UTH 14:36–14:46** (live do root chạy thật **14:27–14:34**). **Mốc code chốt:** 14:38 — working tree v3 trên nền commit v2 `8ffeb7f` (chưa commit; package `0.3.0`). 02:37–02:40: chốt offline/P2-10 (`Navigation.tsx`); 14:27–14:34: live UTH với **path mới** (state + HTML scrape); code live-path sửa lúc 14:33:20/14:33:25 (`electron/learning.ts` 63.176 B, `electron/main.ts` 22.990 B); QA chạy lại `tsc/test/E2E` lúc 14:37 và cập nhật báo cáo này.
- **Người review:** `qa-v3` (task-14) — independent QA; read-only với code, chỉ ghi file này. Không commit/push.
- **Bối cảnh:** v3 Learning Hub (chưa commit) thêm `electron/learning.ts` (clone học liệu/bài tập/quiz/thông báo), IPC `dudu:learning:*`, `mergeLearningLibrary`, 7 màn v3 (Học liệu, Bài tập, Ôn tập & Quiz, Ghi chú, Tập trung, Thông báo & Diễn đàn, Trung tâm đồng bộ), Dashboard “Tiếp tục học”, Note/Focus persistence. **Sau live 14:27–14:34:** UTH không mở các web service AJAX (`servicenotavailable`) → root thay `syncLearning` bằng `core_courseformat_get_state` + scrape HTML; code AJAX cũ đổi tên `syncLearningViaMoodleAjax` (legacy, **không dùng**); main retry auto-login tối đa 3 lần; downloader coi HTML login là `need-login`.
- **Ràng buộc đã tuân thủ:** **QA offline không gọi mạng UTH** (`courses.ut.edu.vn`), không đăng nhập, **không đọc/in `uth-account.bin`, cookie/session hay credential**; không điều khiển Electron đang chạy; không chạy `npm run package:win`; không sửa `src/tests/scripts/electron/README/design`. Live UTH **do root tự chạy 14:27–14:34**; QA không trực tiếp gọi UTH mà chỉ cập nhật từ kết quả/ảnh thật root cung cấp + đọc code live-path + chạy lại test/tsc/E2E. Trước live, QA chỉ đối chiếu **source Moodle công khai** trên GitHub (không phải UTH) để xác định API contract.
- **Phạm vi:** `electron/learning.ts`; `electron/main.ts` (luồng mới), `electron/preload.ts`, `src/lib/desktop.ts`; `src/App.tsx`; `src/lib/{learning,storage}.ts`; `src/screens/{Materials,Assignments,Review,Notes,Focus,Inbox,SyncCenter,Dashboard,Settings}.tsx`; `src/components/{Navigation,CommandPalette,ui}.tsx`; `src/lib/routes.ts`; `src/data/demoLearning.ts`; `tests/learning.test.ts`; `scripts/{e2e-smoke,screenshot}.mjs`; đối chiếu `README`, `docs/ARCHITECTURE.md`, `docs/PRIVACY.md`, `docs/design/DESIGN_NOTES_V3.md`.
- **Cách kiểm chứng:** đọc code + chạy test/build/E2E/screenshot; **harness tạm trong `%TEMP%`** bundle `electron/learning.ts` (stub `electron` + `uth`) với fixture Moodle 4.5 + bundle các hàm thuần front-end; **browser test tạm** (Chrome headless + mock desktop bridge) cho deep link, Notes Ctrl+K, Focus persistence, chặn chồng sync; **live UTH do root chạy 14:27–14:34** (1 tài khoản) — QA đọc lại code live-path 14:33, ảnh/số liệu thật và chạy lại `tsc/test/E2E` 14:37. Các script tạm **không nằm trong repo**; ảnh live nằm trong `%TEMP%` (không commit).

## 1. Kết luận nhanh (offline chốt 02:40; live UTH cập nhật 14:46)

| Mức | Còn tồn tại | Ghi chú |
| --- | --- | --- |
| **P0** | **0** | Offline: không phát hiện. Live 14:27–14:34: không crash/chặn; clone chạy xong, dữ liệu nhất quán, persistence đúng (root báo; QA không tự chạy live). |
| **P1** | **0 còn mở** | Offline (legacy AJAX): 2 P1 phát hiện 02:13 (grade bài tập + forum id/unread), root sửa 02:14, QA re-check fixture → pass. **Live P1-L1 (mới):** UTH trả `servicenotavailable` cho toàn bộ web service AJAX → path legacy không clone được trên UTH thật; root thay `syncLearning` bằng `core_courseformat_get_state` + scrape HTML (14:33), live chạy thành công. Chi tiết §6.1. |
| **P2** | **0 còn mở** | Offline: 10 P2 (kể cả P2-9/B7, P2-10 mobile-nav) đã sửa & QA re-check. **Live path mới:** chưa có P2 chặn; các **giới hạn chức năng thật** (assignment index-only, quiz attempts/timeLimit chưa clone, inbox không body/replies, modifiedAt hầu hết không có…) ghi rõ ở §6.3 — là phạm vi/giới hạn cần biết, **không tính lỗi chặn**; live-path chưa có automated test riêng. |

**Không có P0/P1/P2 nào còn mở.** **Live UTH đã chạy thật 14:27–14:34 (root thực hiện, 1 tài khoản) và clone thành công:** 8 môn, 162 học liệu, 39 bài tập, 31 quiz, 74/75 tệp local = 363,4 MB; 1 tệp 85 MB bị bỏ → `partial=true`, 1 warning; reload vẫn đủ 162/39/31. **QA không trực tiếp gọi UTH/không tự chạy live** — xem §6.

> **CẢNH BÁO PHẠM VI:** Toàn bộ **harness 96/0, browser 27/0, B7/B8, P1-1/P1-2, P2-1..P2-10** là của **QA offline (02:04–02:41)** — chúng test **legacy Moodle AJAX path** (`syncLearningViaMoodleAjax`, nay **không dùng**) + **UI/merge/front-end dùng chung**. Live path mới (`syncLearning` = `core_courseformat_get_state` + HTML scrape, code 14:33) **KHÔNG được harness cũ test**; chỉ có 1 lần live do root chạy + code review của QA. Cần bổ sung fixture/automated test cho live path (§6.3).

**Kiểm chứng tự động tại mốc chốt:**

```text
npx tsc --noEmit              → 0 lỗi (14:37, chạy lại trên code live-path 14:33; trước đó 02:39)
npm test                      → 5 file, 106/106 pass (14:37; trước đó 02:33)
                                analytics 27 · storage 13 · uthParser 29 · v2 20 · learning 17
npm run build                 → OK (QA 02:30; root rebuild `dist` 02:36:02; **sau live-path 14:33 QA chưa build lại** — root sẽ đóng gói lại)
node scripts/e2e-smoke.mjs    → 85 assertion pass, 0 page error (14:37; trước đó 02:39)
node scripts/screenshot.mjs   → OK, ghi 20 ảnh 01…20 (02:27; B7 02:29 & P2-10 02:37 chỉ sửa logic/a11y, không đổi giao diện)
Harness tạm %TEMP% (learning) → 96 check pass / 0 fail — **CHỈ legacy AJAX path** (không áp live path mới)
Browser tạm %TEMP% (UI v3)    → 27 check pass / 0 fail + B7 pass + B8 pass — UI/merge dùng chung; không test scraper live
Live UTH (root, 14:27–14:34)  → 1 lần: 8 môn / 162 học liệu / 39 bài tập / 31 quiz / 0 inbox; 74 tệp local 363,4 MB; partial 1 warning (85 MB); snapshot 112.913 ký tự, reload đủ; §6
```

**Lịch sử trong đợt QA:** 02:05 baseline `103 test/5 file`, `E2E 80`; 02:13 báo 2 P1 → root sửa 02:14; 02:18–02:24 báo 8 P2 → root sửa 02:15–02:22; 02:25–02:28 QA re-check (106/85); 02:31 phát hiện P2-9/B7 → root sửa 02:29:21; 02:30–02:33 QA rebuild + re-check toàn bộ; 02:37 root sửa P2-10 → QA B8 + tsc/E2E lại 02:39, chốt offline 02:40; **14:27–14:34 root chạy live UTH** → phát hiện web service bị chặn, thay path (14:33), live clone thành công → 14:36–14:46 QA cập nhật báo cáo + chạy lại test/tsc/E2E 14:37. Chi tiết §6–§8.

## 2. P1 phát hiện → root sửa → QA re-check

> Đối chiếu API contract chuẩn của Moodle (không gọi UTH): [`mod/assign/externallib.php` — MOODLE_405_STABLE](https://raw.githubusercontent.com/moodle/moodle/MOODLE_405_STABLE/mod/assign/externallib.php), [`mod/forum/externallib.php` — MOODLE_405_STABLE](https://raw.githubusercontent.com/moodle/moodle/MOODLE_405_STABLE/mod/forum/externallib.php), [`mod/quiz/classes/external.php` — MOODLE_405_STABLE](https://raw.githubusercontent.com/moodle/moodle/MOODLE_405_STABLE/mod/quiz/classes/external.php) (và kiểm chéo `MOODLE_39_STABLE`). Đây là fixture/contract; **live UTH 14:27–14:34 xác nhận các web service này không mở (`servicenotavailable`) → legacy path không dùng được; xem §6**.
>
> **Phạm vi §2:** 2 P1 dưới đây là của **legacy Moodle AJAX path** (`syncLearningViaMoodleAjax`, giờ **không dùng**). Live UTH 14:27–14:34 cho thấy các web service AJAX **không mở** (`servicenotavailable`) → live path mới dùng `core_courseformat_get_state` + scrape HTML, **không đi qua** mapping `feedback.grade`/`discussion` cũ. Các fix P1-1/P1-2 vẫn đúng cho legacy code, nhưng **không phải bằng chứng cho live path** — xem §6.

### P1-1 — Điểm bài tập luôn `null` vì `feedback.grade` là object (không phải số)

- **Trước:** `mod_assign_get_submission_status` trả `feedback.grade` dạng **object** `{ grade: "8.50000", gradefordisplay, grader, … }` (Moodle `get_grade_structure` dùng `grade: PARAM_TEXT` bên trong object; cả 4.5 và 3.9). Code cũ `num(feedback.grade ?? submission.grade)` → `Number(object) = NaN`. `lastattempt.gradingstatus === 'graded'` vẫn cho `status='graded'`, nhưng `grade` = `null` → UI “Đã chấm · chưa có điểm”/“Chưa có điểm” thay vì 8.5/10. Fixture harness trước sửa: `{"status":"graded","grade":null,"maxGrade":10}`.
- **Đã sửa (root, 02:14):** `electron/learning.ts:454-465` đọc `feedbackGrade` object → `gradeObject.grade` (fallback `rawgrade`/`gradefordisplay`), hỗ trợ cả scalar cũ, fallback `submission.grade`; thêm `lastattempt.graded === true`.
- **QA re-check (fixture Moodle 4.5):** object `"8.50000"` → **grade 8.5**, status `graded`; scalar `7.5` → 7.5; object `"0.00000"` → **graded, grade 0** (không bị coi là chưa có); submission `submitted` + `gradingstatus: notgraded` + feedback thiếu `grade` → **submitted, grade null** (không còn “graded 0” giả).
- **Live 14:27–14:34:** **không xác nhận được** — `mod_assign_get_submission_status` cũng không mở (`servicenotavailable`); live path mới lấy điểm/`maxGrade`/status từ bảng HTML `/mod/assign/index.php` (§6.3), **không dùng mapping legacy này**.

### P1-2 — Inbox diễn đàn: sai discussion ID (dùng post id) + `unread` luôn false

- **Trước:** `mod_forum_get_forum_discussions` trả `id` = **ID bài post đầu tiên**, còn ID discussion thật ở field `discussion` (`'id' => 'Post id'`, `'discussion' => 'Discussion id'`), unread là `numunread`. Code cũ đặt `discussionId = discussion.id` → URL `discuss.php?d=<postId>` sai (404/mở nhầm thread), `mod_forum_get_discussion_posts` gọi sai id khi cần fallback; `unread` đọc `unread ?? unreadposts` → luôn false → `unreadInbox` thực tế luôn 0. Fixture: post id `9001`, discussion `8001`, `numunread: 1` → cũ ra `discussionId: "9001"`, URL `d=9001`, `unread: false`.
- **Đã sửa (root, 02:14):** `electron/learning.ts:659` `discussionId = discussion.discussion ?? discussion.id`; `:683` `rawUnread = discussion.numunread ?? discussion.unread ?? discussion.unreadposts` → `Number(rawUnread) > 0`.
- **QA re-check:** `discussionId: "8001"`, URL `https://courses.ut.edu.vn/mod/forum/discuss.php?d=8001`, `unread: true`; fallback `get_discussion_posts` nhận đúng `8002` và lấy được body; `replies=2`, `author`, `postedAt`, `kind=announcement/forum` vẫn đúng. Lưu ý: item id đổi từ `course-inbox-<postId>` → `course-inbox-<discussionId>`; `inboxRead` cũ (nếu có từ bản dev trước) sẽ không khớp — chấp nhận được vì v3 chưa phát hành.
- **Live 14:27–14:34:** **không xác nhận được** — `mod_forum_get_forum_discussions` không mở; live path mới chỉ lấy subject + link discussion (không body/replies), và 4 diễn đàn thật đều 0 thảo luận → 0 inbox (§6.3). Mapping legacy này không dùng cho live.

## 3. P2 phát hiện → root sửa → QA re-check

> 10 mục dưới đây đều **đã sửa & QA re-check pass** tại mốc chốt (B7/P2-9 sửa 02:29:21, QA chạy lại 02:31–02:32; P2-10 sửa 02:37, QA chạy lại 02:38–02:39).
>
> **Phạm vi §3:** các P2 này thuộc **QA offline** — phần lớn là UI/merge/localPath/deep-link/a11y/sync-concurrency (dùng chung cho live path), còn các mục mapping AJAX (P2-1 quiz attempts/bestGrade, P2-3 per-item AJAX warnings, P2-8 modifiedAt AJAX…) chỉ áp **legacy path**. Live path mới có giới hạn chức năng riêng ở §6.3 (không tính lỗi chặn).

| # | Lỗi (trước sửa) | Bằng chứng repro | Sửa của root + QA re-check |
| --- | --- | --- | --- |
| **P2-1** | Quiz: `num(null)=0` → attempt `inprogress` (`sumgrades: null`) thành `bestGrade: 0`; `attemptsUsed` = mọi attempt (kể cả đang làm) | Fixture quiz 402 chỉ có 1 attempt in-progress: `{"attemptsUsed":1,"bestGrade":0}`; quiz 401 có 1 finished (14/20) + 1 inprogress → attemptsUsed 2 | `num` bỏ `null/undefined/''` (`electron/learning.ts:46-50`); lọc attempt `finished/overdue` cho attemptsUsed/bestGrade (`:560`, `:514-527`). Sau: quiz 402 `attemptsUsed 0, bestGrade null`; quiz 401 `1 lượt, bestGrade 7` |
| **P2-2** | Merge chỉ giữ `localPath` top-level; **mất `localPath` tệp con trong folder & đính kèm bài tập** khi clone lại không tải được | Harness: `topLocal` giữ, `folderFileLocal`/`attachmentLocal` = undefined | `src/lib/learning.ts:258-292` giữ localPath theo URL rồi tên cho `material.files` & `attachment`; harness sau: cả 3 path giữ đúng (`303/y/old.txt`, `303/a/de.pdf`) |
| **P2-3** | Merge tin cậy theo **nguồn** nhưng chưa theo **mục**: 1 forum/assignment/quiz lỗi vẫn thay toàn bộ nguồn (mất inbox cũ…); bỏ qua `warnings` của Moodle | Harness: prev inbox 1 → per-forum error → merged inbox **0**; `sources.forums` vẫn `true` | `electron/learning.ts`: `pushApiWarnings` (`:83`, `:421`, `:543`, `:641`), mọi lỗi từng mục → `ok=false` nguồn đó (`:483`, `:566`, `:647/650`, `:675`); merge giữ nguồn cũ khi `sources.*=false`. Sau: per-forum/assignment-status/quiz-attempts lỗi → `sources.*=false`, merge giữ inbox/assignments/quizzes cũ; `warnings` → `partial` + `errors` |
| **P2-4** | Materials: deep link `#/materials/:courseId` mất khi cold reload/F5 với snapshot UTH (App khởi tạo demo trước khi `loadSnapshot` xong; ref bỏ qua effect) | Browser: F5 `#/materials/99999` → select “Lọc theo môn” = **all**; Assignments cùng cảnh đúng | `Materials.tsx:435,454-473` re-resolve khi snapshot key (`source|syncedAt|library.syncedAt`) đổi. Sau: cold reload → **99999**; B1 pass |
| **P2-5** | Notes Ctrl+K: vừa chèn markdown link vừa mở Command Palette | Browser: Ctrl+K trong body → body `[chữ liên kết](https://)` **và** palette visible=true | `App.tsx:124` bỏ qua khi `event.defaultPrevented` (Notes đã preventDefault). Sau: palette visible=false, link vẫn chèn; **E2E mới** `e2e-smoke.mjs:285` và browser pass |
| **P2-6** | Chặn chồng sync điểm ↔ clone chỉ một chiều + silent no-op; Topbar vẫn bấm được khi clone; main có 2 in-flight/auto-login riêng | Mock desktop bridge: clone pending → topbar **enabled**, bấm → `uth.sync` gọi song song (`{uth:1,learning:1}`); grade sync pending → Materials button enabled, bấm clone bị bỏ qua im lặng | `App.tsx:138-179` tách `runUthSync`; `handleSync` check `learningSyncingRef` + toast (`:165-179`), `handleLearningSync` check `syncingRef` + toast (`:235-243`); demo→clone gọi `runUthSync`; Topbar/Settings disabled `syncing || learningSyncing` (`:379`, `:395`); SyncCenter `busy` cả hai. Sau (B6): topbar disabled khi clone; clone lúc grade sync pending → toast “Đang đồng bộ điểm & lịch…” + **không** gọi `learning.sync` |
| **P2-7** | 2 tệp trùng tên trong cùng folder/đính kèm → cùng `localPath`, ghi đè mất 1 tệp | Harness: 2 `trung.txt` → cùng `202/202-folder-2005/trung.txt`; đĩa chỉ còn `"2222"` | `electron/learning.ts:170-199` thêm hậu tố `-2/-3…` khi trùng path; merge match URL trước tên (`src/lib/learning.ts:263-265, 284-286`). Sau: `trung.txt` + `trung-2.txt`, đĩa còn cả `"111"` & `"2222"`; 2 metadata đúng |
| **P2-8** | Crawler không set `modifiedAt` → Materials “Mới cập nhật”/Dashboard “Tiếp tục học” thực tế sort theo tên/downloadedAt | Code: `electron/learning.ts` không có `modifiedAt`; demo có | `electron/learning.ts:231-245` set `modifiedAt` = max `contents[].timemodified`/`module.timemodified`. Harness sau: resource `modifiedAt=iso(1797000300)`, folder lấy `iso(1797000400)` |
| **P2-9** | (Edge của fix P2-4, phát hiện 02:31) `#/materials/:id` cold reload OK, nhưng user chọn “Tất cả môn” rồi snapshot update (auto-sync/clone xong) → filter tự nhảy lại môn deep-link | Browser B7: `99999 → user chọn all → snapshot update → 99999` (FAIL trước sửa) | `Materials.tsx:437,454-473,650,888`: thêm `userTouchedCourseRef` (set khi đổi select/Đặt lại; reset khi route đổi), snapshotChanged chỉ auto-apply khi `!touched && courseId===ALL`. Sau: B7 `99999 → all → all` **PASS** |
| **P2-10** | Mobile nav ở `#/courses/:id`: class active gắn cho “Học liệu” nhưng `aria-current` không được set (vì `activeView` cũ = `'courses'` không có trong 5 mục mobile) | Code cũ `Navigation.tsx:241,250-251`; harness không cần — kiểm bằng DOM mobile 390×844 (B8) | Root sửa 02:37: `Navigation.tsx:241` `activeView = route.view === 'course' ? 'materials' : route.view`; class & `aria-current` dùng chung `activeView === n.view`. QA re-check **B8**: tại `#/courses/ktct` (390×844) chỉ 1 mục `aria-current="page"` = `Học liệu` (`href="#/materials"`, `active=true`), 0 page error; code đã đọc lại. **PASS** |

**Cải thiện thêm root làm trong lúc QA (không phải lỗi QA báo, đã đọc code lại):** chuẩn hoá URL `//host` & `/path` (`absoluteUrl` `electron/learning.ts:140`); `Content-Length > 80 MB` bỏ sớm + huỷ body (`:760-765`); tái sử dụng tệp local đủ size khi clone lại (`:734-755`, vẫn tính vào downloadedFiles/Bytes); attempt `overdue` tính finished (`:560`); `lastattempt.graded`/fallback `submission.grade` (P1-1).

## 4. Còn tồn tại & ghi nhận

### 4.1. P2 còn lại: 0 (P2-10 đã sửa 02:37 & QA re-check 02:39)

- **P2-10 (đã đóng) — Mobile nav `aria-current` khi ở chi tiết môn (`#/courses/:id`):** root sửa `src/components/Navigation.tsx:241` (`activeView = route.view === 'course' ? 'materials' : route.view`) + dùng chung `activeView === n.view` cho class và `aria-current`; QA B8 xác nhận “Học liệu” có `aria-current="page"` & class active khi ở `#/courses/ktct`. Chi tiết ở §3.
- Ghi chú thiết kế (không tính lỗi): các route ngoài 5 mục mobile (`assignments/notes/focus/inbox/sync`) không có item active — bottom-nav 5 mục theo thiết kế; riêng `course` đã map sang `materials` và có `aria-current` sau P2-10.

### 4.2. Giới hạn đã ghi docs — không tính lỗi (QA đã kiểm chứng hoặc đọc code)

- **Live path mới (sau 14:33) — giới hạn chức năng đã biết:** assignment **chỉ index** (chưa clone description/attachments/intro/openAt/cutoffAt/submittedAt); quiz **chỉ index** (chưa clone `attemptsAllowed`/`timeLimitMinutes`/`attemptsUsed`; `attemptsUsed=0`; `bestGrade`/`maxGrade`/`closeAt` từ bảng); inbox chỉ có khi diễn đàn có discussion, **không scrape body/replies/author/postedAt** (live 0 thảo luận → 0 inbox); Book/lesson/h5p/choice/glossary… metadata+link; `modifiedAt` hầu hết không có (page best-effort); 1 file 85 MB >80 MB bị bỏ → partial. Chi tiết + số liệu live ở §6.3.
- **Mất bản nháp Ghi chú khi đổi màn/F5 không hỏi confirm:** browser B2 xác nhận (draft mất, 0 dialog); `isDirty` confirm chỉ khi chuyển ghi chú/tạo mới; **README:354** đã ghi rõ “không chặn đóng app/đổi route; nhớ Ctrl S”.
- **`isSnapshot` chỉ validate cấu trúc, không validate sâu field lồng v3:** harness S5 xác nhận material thiếu `name/kind`, `library.sync` thiếu field, `note.tags` string, `material.files` string đều **pass**. Browser B4/B5: dữ liệu nhập tay kiểu này làm Materials/Command Palette throw nhưng **ErrorBoundary bắt** và hiện màn “Ơ, giao diện gặp lỗi rồi.” + nút khôi phục (không trắng trang). **PRIVACY:75, ARCHITECTURE:256** đã ghi rõ giới hạn này. Không tính lỗi.
- **Focus:** (a) phiên chỉ giữ trong `sessionStorage` cùng cửa sổ dashboard — đóng dashboard/thoát app mất phiên chưa kết thúc (README:356); (b) phút ghi `studyLog`/`endedAt` theo **ngày kết thúc** (kể cả khi F5/closed-tab làm tick hoàn tất muộn) — README:356 ghi rõ; (c) không có nhắc nền/widget reflection. Browser B3: đổi màn giữ timer; F5 paused giữ nguyên đồng hồ; F5 running tiếp tục; phiên hết hạn sau F5 tự ghi +1 `focusSession` (25′) + `studyLog` +25, xoá sessionStorage, về “Sẵn sàng”.
- **Checklist / lịch sử & đánh giá ôn / phiên đang dở không nằm trong export JSON, không bị “Khôi phục dữ liệu mẫu” xoá** (README:353–355, ARCHITECTURE:237–239/508); `dudu.assignmentChecks.v1`, `dudu.reviewRatings.v1`, `dudu.reviewHistory.v1`, `sessionStorage['dudu.focus.active.v1']`. Đã ghi docs.
- **Page/Book/…:** legacy chỉ metadata; **live path scrape text Page** (live 8/10 page có text), Book/lesson/h5p… metadata+link; không clone đề/đáp án quiz; tối đa 12 thảo luận/forum (live path chỉ lấy link discussion, không body); clone chỉ chạy khi bấm; chưa có huỷ giữa chừng (README:338–341,350,357; §6.3).
- **Clone lại tái sử dụng tệp local theo size** — nếu file mới cùng size hoặc thiếu `filesize` thì có thể dùng bản cũ; đánh đổi đã ghi ARCHITECTURE:543; tệp >80 MB không có `Content-Length` vẫn bị buffer đủ rồi mới bỏ (chặn cứng sau khi đọc, có thể tốn RAM tạm thời).
- **`ok=false` theo nguồn là biện pháp bảo thủ:** 1 mục lỗi/1 warning Moodle → cả nguồn giữ bản cũ (không áp phần thành công của nguồn đó cho tới lần sync sạch). An toàn dữ liệu, đánh đổi độ tươi; đã báo cho lead, không tính lỗi.
- **V2 widget/Island vẫn là giao diện v2** (chưa làm frame v3 11A–D), đó là phạm vi đã ghi DESIGN_NOTES_V3/README:169,357.

### 4.3. Tồn dư / khuyến nghị hardening (không tính lỗi, chưa repro hoặc ngoài phạm vi)

- **Main-level auto-login vẫn chưa gộp giữa `dudu:uth:sync` và `dudu:learning:sync`:** App dashboard đã chặn chồng, nhưng widget `IslandApp` auto-sync 10′ gọi `dudu:uth:sync` trực tiếp; `main.ts:45-46` có `syncInFlight`/`learningInFlight` riêng; nếu phiên hết hạn đúng lúc cả hai chạy, `syncWithAutoLogin` & `syncLearningWithAutoLogin` (`main.ts:460-477`) có thể cùng `logoutUth()`/login. Khuyến nghị gộp auto-login vào 1 promise chung hoặc cho 2 handler dùng chung mutex (không chặn push).
- **Cross-window ghi snapshot:** Island v2 (`IslandApp.tsx:176-178,237-239`) merge bằng `snapshotRef.current`; nếu storage event của dashboard chưa tới ngay khi clone vừa lưu `library`, một lần sync widget có thể ghi đè snapshot thiếu `library` mới (cửa sổ rất hẹp; **chưa repro**). Khuyến nghị Island đọc lại `localStorage`/merge mới nhất trước khi ghi.
- **`dudu:learning:open-local`:** đã chặn traversal đúng (`resolveLearningFile`, 9 case `..`, absolute, UNC → null); chưa `realpath` chống symlink và chưa allowlist đuôi file — `shell.openPath` mở bất kỳ file nào trong `userData/uth-materials/`. Chỉ mở file do app tải từ UTH; cân nhắc allowlist/realpath về sau.
- **`fetchQuizzes` bỏ qua `warnings` của `mod_quiz_get_user_attempts`; `fetchForumPosts` bỏ qua `warnings` của `mod_forum_get_discussion_posts`** (chỉ xử lý exception). Nếu UTH trả warning không kèm exception ở 2 call lồng này, nguồn có thể vẫn `ok=true`. Thấp.
- **`modifiedAt` cho resource nhiều tệp** đang lấy max timemodified của cả nhóm content (không per-file); đủ để sort nhưng có thể lệch nhẹ.
- **Downloads:** tối đa 4 song song (harness đo `maxActive=4`), 80 MB/tệp, 700 MB/tổng; tệp >80 MB không `Content-Length` vẫn buffer rồi bỏ; không nén/giải nén; tệp lỗi giữ metadata, không có localPath.
- **Modal** (`ui.tsx`) chưa trap focus/khôi phục focus (kế thừa v2); CommandPalette có auto-focus; Escape/aria-modal/close label có. A11y cơ bản còn lại ổn (label, aria-pressed, progressbar, aria-live, role=dialog).

## 5. Đã kiểm tra — không phát hiện lỗi

> **Phạm vi §5:** kết quả **QA offline 02:04–02:41** cho **legacy AJAX path** (`syncLearningViaMoodleAjax`) + **UI/merge/front-end dùng chung**. **KHÔNG áp cho live path mới** (`syncLearning` = state + HTML scrape) — xem §6.1–§6.3.

- **`electron/learning.ts` — course contents:** `resource` → `file` (hoặc `link` nếu không có tệp), `folder` → 1 mục `folder` + `files[]` + localPath từng tệp, `url` → `link`/`video` + `externalUrl`, `label` → `page` + description, `page`/`book` → metadata+link, module khác → metadata+link; `assign/quiz/forum` không lọt vào materials nhưng vẫn map `moduleByInstance` → URL đúng (`mod/assign/view.php?id=…`, `mod/quiz`, `mod/forum`). `url` protocol-relative `//host` & `/path` được chuẩn hoá (`absoluteUrl`). `htmlToText` an toàn, truncate 4000/1200.
- **Tải tệp:** path nằm trong `userData/uth-materials` (`resolveLearningFile` 9/9 traversal reject, 3 relative hợp lệ accept, null/undefined reject); tên file làm sạch; PDF bị trả HTML maintenance/login → **không ghi đè**, không `localPath`, warning; file khai báo >80 MB bị bỏ trước khi fetch; file thực >80 MB bị bỏ + warning; 500 → warning, file khác vẫn tải; `downloadedFiles/Bytes`, `skippedFiles`, `errors`, `partial` đúng; giới hạn tổng 700 MB (code); concurrency ≤4; tiến độ stage `courses→contents→assignments→quizzes→forums→files→done`; trùng tên có hậu tố `-2`; clone lại tái dùng file đủ size; `Content-Length` >80 MB bỏ sớm (code).
- **Bài tập:** `mod_assign_get_assignments` (cmid/duedate/allowsubmissionsfromdate/cutoffdate/grade/intro/introattachments+introfiles); `mod_assign_get_submission_status`: `new/draft/submitted/graded/unknown`, `gradingstatus`/`graded`/`feedback.grade` object|scalar|0, `submittedAt`, `maxGrade`, URL, attachment localPath. Lỗi status 1 bài → `ok=false`, warning, merge giữ assignments cũ (harness).
- **Quiz:** quizzes + attempts; `bestGrade` = max attempt finished/overdue (quy đổi sumgrades/sumgrades×maxGrade hoặc `attempt.grade`), `attemptsUsed` chỉ finished/overdue, `attemptsAllowed` 0→undefined, open/close/timeLimit, URL; lỗi attempts 1 quiz → `sources.quizzes=false`, merge giữ quiz cũ.
- **Forum/Inbox:** news→announcement, khác→forum; `discussion` id + `numunread` + `numreplies` + `userfullname` + `created` + `message`; fallback `get_discussion_posts` đúng id, `author.fullname`/`timecreated`; lỗi 1 forum/1 post → nguồn `ok=false`, merge giữ inbox cũ; `warnings` từ discussions → partial; tối đa 12/forum, 80 post fetch.
- **Merge tin cậy:** `sources.contents=false` giữ materials; `failedCourseIds` giữ materials môn lỗi, nhận môn thành công; `sources.assignments/quizzes/forums=false` giữ nguồn cũ tương ứng; lỗi từng mục → nguồn false; `localPath` top-level + files con + attachments giữ theo URL rồi tên; **không xoá** `library`, `notes`, `libraryMarks`, `focusSessions` khi sync điểm (harness S6 + test); lần đầu demo→UTH xoá v3 demo (test); `mergeUthPayload` giữ task/credits/attention v2 (test cũ 89 pass); `failedCourseIds`/`warnings`/`skippedFiles`/`sources` lưu đủ; `library.sync` số liệu khớp.
- **Read-only UTH:** code chỉ gọi các API đọc (`core_course_get_contents`, `mod_assign_get_assignments/get_submission_status`, `mod_quiz_get_quizzes_by_courses/get_user_attempts`, `mod_forum_get_forums_by_courses/get_forum_discussions/get_discussion_posts`, `GET fileurl`); **không có** call nộp bài/làm quiz/gửi tin/đánh dấu đọc trên UTH; `dudu:open-external` chỉ UTH; link ngoài mở trình duyệt hệ thống, app không tải. (Không live-verify; theo code.)
- **IPC/main/preload/App:** `dudu:learning:sync` single-flight `learningInFlight`, chỉ sender gốc nhận progress, guard destroyed; `syncLearningWithAutoLogin`: need-login → saved creds → login → thử lại 1 lần, lỗi trả need-login + username (không log password); `dudu:learning:open-local` chỉ path tương đối trong root + exists; preload bridge `learning.{sync,openLocal,onProgress}` + unsubscribe; `desktop.ts` fallback not-desktop; `handleLearningSync`: demo→`runUthSync` trước → vẫn demo thì dừng + báo; `ok && library` → merge + toast (partial = error style); need-login/not-desktop/error; `handleOpenLocal`; `learningProgress` reset trong finally; `handleSync`/`handleLearningSync` loại trừ nhau + toast; Topbar/Settings/SyncCenter disabled/busy; `dudu:learning:progress` cleanup. (Code review; main/Electron runtime không chạy.)
- **UI v3:** Materials (tìm không dấu, lọc môn/loại/trạng thái, sort, “Xem thêm”, chọn chi tiết, đọc/ghim ghi `libraryMarks`, mở local/UTH, folder files local/UTH, sync partial/errors/progress, deep link sửa đúng); Assignments (8 demo, 5 tab, search/sort, chi tiết, checklist localStorage `dudu.assignmentChecks.v1` + reload + fallback lỗi lưu + reset, attachments local, deep link đúng kể cả cold reload); Review (6 quiz demo, lọc/trạng thái, flashcard lật/tự đánh giá/kết quả/lịch sử, `dudu.reviewRatings.v1`/`dudu.reviewHistory.v1`, fallback điểm yếu, badges); Notes (tạo/sửa/xoá, Markdown preview an toàn React node, Ctrl+B/I/K/S, liên kết học liệu, confirm khi chuyển/tạo/xoá, reload còn ghi chú; `notes` trong snapshot); Focus (trên); Inbox (6 demo, lọc loại/môn/đọc, đánh dấu đọc/đọc lại, mark-all, `inboxRead`, link UTH); SyncCenter (6 nguồn, tiến độ, lỗi, dung lượng theo môn, nút busy); Dashboard “Tiếp tục học” (3 mục, bỏ folder/label/đã đọc, bookmark ưu tiên); Settings link; Sidebar 10 mục, mobile bottom nav 5 mục, 15 route; CommandPalette 9 kind/18 kết quả, Ctrl+K không còn chồng Notes; `routes.parseHash` route mới; `Settings` xuất/nhập JSON/isSnapshot.
- **isSnapshot:** demo pass; từ chối library thiếu sync/mảng, id sai kiểu, notes thiếu body, focus minutes âm, marks sai ngày (test 16/17); v3 optional tương thích snapshot v2; giới hạn sâu đã ghi docs.
- **Focus persistence chi tiết (browser):** start→running; đổi màn `notes`→`focus` vẫn chạy, timer tiếp tục (`24:59 → 24:58`); pause→F5 `24:57 → 24:57`, nút “Tiếp tục”; resume→F5 “Đang chạy”, không reset `25:00`; giả lập hết hạn sau F5 → `focusSessions 4→5`, `studyLog 485→510`, sessionStorage null, UI “Sẵn sàng”, F5 thêm lần nữa vẫn còn; 0 page error. Session key `dudu.focus.active.v1` (sessionStorage — đúng như thiết kế, không phải localStorage).
- **A11y cơ bản:** labels cho input/select, `aria-pressed` cho toggle, progressbar có min/max/now/text, toast `role=status aria-live`, lỗi sync `role=status`, modal `role=dialog aria-modal` + Escape, nút đóng có aria-label, focus CommandPalette, region headings; ngoại lệ nhỏ mobile-nav ở §4.1.
- **Không phát hiện** lỗi save/confirm/localStorage key v3 nào khác trong đợt (Notes/Assignments/Review/Focus keys đúng tên, có validate dữ liệu localStorage; checklist reset/lưu lỗi được báo; `confirm` xoá ghi chú/Focus/khôi phục mẫu có).

## 6. Live UTH (root chạy thật 14:27–14:34 23/12/2026) & giới hạn kiểm chứng

> **Live UTH ĐÃ chạy thật 1 lần lúc 14:27–14:34 ngày 23/12/2026 (giờ Việt Nam) — do ROOT thực hiện; QA không trực tiếp gọi UTH/live.** Kết quả dưới đây do root báo lại + ảnh chụp dữ liệu thật trong `%TEMP%` (không commit) + QA đọc code live-path 14:33 + QA chạy lại `tsc/test/E2E` lúc 14:37. Đây là **1 lần chạy, 1 tài khoản**, không phải bộ test live lặp lại.
>
> **QUAN TRỌNG — legacy vs live path:** toàn bộ QA offline 02:04–02:41 (106 unit, 85 E2E, harness 96/0, browser 27/0, B7/B8, P1-1/P1-2, P2-1..P2-10) test **UI/merge/front-end dùng chung** + **legacy Moodle AJAX path** (`syncLearningViaMoodleAjax`, nay **không dùng**). Live phát hiện UTH **không mở web service** → root thay `syncLearning` bằng state + HTML sau QA; **harness 96/0 KHÔNG test live path mới**. P1/P2 legacy không phải bằng chứng cho live path; live path mới hiện chỉ có 1 lần live + code review, **chưa có fixture/automated test riêng**.

### 6.1. Phát hiện lớn & thay đổi đường clone (sau QA offline)

- **P1-L1 (live):** UTH trả **`servicenotavailable`** cho các web service `core_course_get_contents`, `mod_assign_get_assignments`, `mod_quiz_get_quizzes_by_courses`, `mod_forum_get_forums_by_courses`… → **toàn bộ AJAX path legacy không clone được trên UTH thật**. Đây là lỗi chặn live đã được root xử lý trước khi live clone thành công.
- **Đường clone mới (`syncLearning`, `electron/learning.ts` 14:33:20):** `core_courseformat_get_state` cho state trang khóa học (section id/title/number; cm `id`/`name`/`module`/`url`/`uservisible`) + **scrape HTML** `/mod/assign/index.php`, `/mod/quiz/index.php`, `/mod/forum/index.php`, `/mod/page/view.php`, `/mod/folder/view.php`; tải file từ `/mod/resource/view.php`; tên tệp thật lấy từ **`Content-Disposition`** (đã fix mojibake UTF-8 latin1→utf8, `fileNameFromDisposition`/`fixHeaderEncoding`); folder lấy link `pluginfile.php`; page lấy `.box.generalbox`/`.activity-description`; assign/quiz lấy bảng `table.generaltable`; forum lấy link `discuss.php?d=`.
- **Legacy AJAX** đổi tên `syncLearningViaMoodleAjax` — giữ lại nhưng **không dùng**. **`main.ts` retry auto-login tối đa 3 lần** khi `need-login` (`syncLearningWithAutoLogin` vòng lặp 3 lần); seri hoá 2 chiều `syncInFlight` ↔ `learningInFlight` để auto-sync widget không chen auto-login; **downloader coi HTML login thay vì file → `need-login`** (`HtmlNeedLoginError`) để main đăng nhập lại rồi clone tiếp; vẫn giữ 80 MB/tệp, 700 MB/tổng, 4 song song, tái sử dụng file local đủ size, chặn `Content-Length` >80 MB.

### 6.2. Kết quả live (1 tài khoản, 14:27–14:34)

- **8 môn; 162 học liệu:** **64 file**, **4 folder**, **10 page**, **84 link**. **75 tệp** → **74 tệp local = 363,4 MB**; **1 tệp bị bỏ vì >80 MB** (“Giáo trình KTCT Mác - Lênin”, 85 MB) → **`partial=true`, 1 warning**; tệp vẫn giữ metadata + link UTH.
- **39 bài tập** — UI: **3 cần nộp / 7 quá hạn / 19 đã nộp / 10 đã chấm**. **31 quiz**. **0 thông báo** (4 diễn đàn đều 0 thảo luận; notifications rỗng).
- **3/4 folder có tệp** (tổng **11 tệp con**); 1 folder 0 tệp. **8/10 page có text**.
- **Snapshot persisted 112.913 ký tự**; reload lại vẫn đủ **162/39/31**; ảnh dữ liệu thật trong `%TEMP%` (không commit).
- **UI thật OK:** Materials warning 85 MB; Sync “hoàn tất một phần” 363,4 MB 74/75; Assignments 39; sidebar + filename tiếng Việt đúng.
- **Login/DPAPI:** `loginWithPassword` thủ công thành công, `saved=true` (DPAPI). **Auto-login retry đã kích hoạt thật 1 lần lúc 14:36** (run5: login lại thành công rồi retry, nhưng bị race auto-sync; sau khi seri hoá `syncInFlight` ↔ `learningInFlight` ở 14:37, run6 14:38 clone thành công 74/75; chưa có test tự động riêng cho retry). **`open-local` chưa bấm mở app ngoài thật.**
- **QA chạy lại 14:37 trên code 14:33:** `npm test` **106/106**, `npx tsc --noEmit` **0**, `node scripts/e2e-smoke.mjs` **85/0** (QA không tự chạy live; không build/package/screenshot mới).

### 6.3. Giới hạn thật của live path mới (đã ghi nhận; không tính lỗi chặn)

- **Bài tập — chỉ index:** **chưa clone description/attachments/intro**; không có `openAt`/`cutoffAt`/`submittedAt`; status suy từ text bảng (3 cần nộp/7 quá hạn/19 đã nộp/10 đã chấm); `grade/maxGrade` từ cột điểm; URL UTH.
- **Quiz — chỉ index:** **chưa clone `attemptsAllowed`, `timeLimitMinutes`, `attemptsUsed`** (`attemptsUsed=0`); không có `openAt`; `bestGrade`/`maxGrade`/`closeAt` từ bảng index; không có attempt thật.
- **Inbox/diễn đàn:** chỉ có nếu diễn đàn có discussion; chỉ subject + link; **không scrape body/replies/author/postedAt**; `unread=false`; live 0 discussion nên **0 item**.
- **Page/Book/khác:** Page lấy text (8/10 có text); **Book/lesson/h5p/choice/glossary… chỉ metadata/link**.
- **`modifiedAt` hầu hết không có** (chỉ page `.modified` best-effort; resource/folder/url/… không).
- **Tên tệp:** resource lấy từ `Content-Disposition` (dynamicName); folder lấy từ link text; file không có disposition có thể lệch/không đẹp; **file 85 MB >80 MB bị bỏ đúng thiết kế → partial** (vẫn metadata/link).
- **Chưa live-verify đầy đủ:** retry auto-login đến khi hoàn tất trong 1 lần bấm (run6 khởi đầu với phiên còn hạn; run5 xác nhận login lại + retry nhưng hỏng do race, đã seri hoá 14:37), `need-login` khi downloader gặp HTML login, `open-local`, logout/session flow, package 0.3.0 cuối. `core_courseformat_get_state` + HTML scrape phụ thuộc giao diện Moodle hiện hành — UTH đổi theme/version/SSO cần kiểm lại.
- **Mẫu live nhỏ:** 1 tài khoản / 1 học kỳ / 1 lần; chưa gặp quiz có attempt thật, diễn đàn có discussion, file trùng tên, folder lớn, lỗi mạng giữa chừng, HTML maintenance/Cloudflare thật.
- **Chưa có automated test/fixture cho live path mới:** 106 unit + 85 E2E hiện vẫn là test cũ + UI; harness 96/0 chỉ legacy. **Cần bổ sung** fixture `core_courseformat_get_state`, HTML assign/quiz/forum/page/folder, `Content-Disposition` UTF-8, `need-login` giữa download → chạy lại trước khi coi live path ổn định.

### 6.4. QA offline không gọi UTH — giới hạn cũ vẫn còn

- **QA offline không gọi `courses.ut.edu.vn`**, không đăng nhập, không đọc `uth-account.bin`/cookie/session; **không tự chạy live** — live 14:27–14:34 do root thực hiện. Các mục P1/P2 offline (legacy + UI) đã kiểm bằng code/fixture/demo/browser.
- **E2E của QA** vẫn chỉ trên web bundle `dist/` + preview widget (không tự động hoá Electron/tray/DPAPI); live app do root điều khiển. QA không trực tiếp xác nhận `open-local`/tray/notification/DPI thật.
- **Không chạy `npm run package:win`**; QA không xác nhận portable/asar/icon/Windows SmartScreen/package 0.3.0 mới (root sẽ đóng gói lại sau live).
- **Không chạy CI GitHub Actions**, macOS/Linux, đa màn hình/DPI, nhiều tài khoản/học kỳ, trình đọc màn hình thật, pixel-diff với Figma.
- **`isSnapshot`/nhập JSON thật** chưa test; giới hạn validate sâu như cũ (§4.2).
- **Tài liệu khác tại thời điểm QA cập nhật (14:36–14:40) vẫn ghi “chưa live-verify”** (`README.md`, `docs/ARCHITECTURE.md`, `docs/PRIVACY.md` chỉnh lần cuối trước live ~02:39 — QA không sửa các file này theo ràng buộc); root/docs cần cập nhật đồng bộ với kết quả live ở mục này.
- **Cần làm tiếp:** (1) fixture/automated test cho live path (`state`+HTML); (2) live lần 2 khi có quiz attempt/forum discussion/assignment attachment để kiểm mapping; (3) test auto-login retry 3 + `need-login` giữa download + `open-local`; (4) nếu muốn đủ tính năng: clone assignment description/attachments, quiz attempts/timeLimit, forum body/replies.
- **Giới hạn thời gian:** offline 02:04–02:41; live 14:27–14:34; QA cập nhật 14:36–14:46. Nếu root sửa code/docs tiếp sau 14:46, cần chạy lại `tsc/test/build/e2e` + fixture/live tương ứng và cập nhật báo cáo này.

## 7. Lịch sử v2 (tóm tắt — bản đầy đủ ở `git show 8ffeb7f:docs/QA_REPORT.md`)

- **v2 (23/12/2026, 01:00–01:27, task-6):** 89 test / 5 file (analytics 27, storage 13, uthParser 29, v2 20), E2E 49 assertion; 0 P0/P1/P2 còn lại sau khi root sửa 5 P1 + các P2 (deadline quá hạn/last-known-good, low weight 0, đổi tài khoản, auto-login sai credential, quiz vừa chấm; re-merge changes, Tonight deferred, credits, undo, docs…). Toàn bộ 89 test v2 vẫn pass trong v3 hiện tại (nằm trong 106/106).
- **v1 (22/12):** 69 test / 37 assertion; các lỗi đã sửa trong v1 vẫn giữ (theo báo cáo v2 trước đây).
- **v3 (đợt này):** 02:05 baseline 103 test/80 E2E → P1 02:14 → P2 02:15–02:22 → 106 test/85 E2E → P2-9/B7 02:29 → chốt tạm 02:33 → P2-10 mobile-nav 02:37 → QA re-check tsc/E2E/B8 02:38–02:39 → chốt offline 02:40 → **14:27–14:34 root chạy live UTH (path mới): web service AJAX `servicenotavailable` → thay `syncLearning` bằng state+HTML (14:33), live thành công 8 môn/162 học liệu/39 bài tập/31 quiz/74 tệp; 14:36–14:46 QA cập nhật báo cáo + chạy lại tsc/test/E2E (106/85) 14:37**. Bản v2 cũ (141 dòng) không còn hiển thị ở đây để đầu bài là trạng thái v3; nội dung đầy đủ vẫn ở `8ffeb7f`.

## 8. Lệnh & repro đã chạy (tóm tắt)

```powershell
# Tại repo (Node v24.18.0, npm 11.16.0, Chrome 159.0.8154.108, Windows; TZ Asia/Ho_Chi_Minh), offline 02:04–02:40; live-path re-check 14:37
npx tsc --noEmit               # 0 lỗi (14:37 trên code live-path 14:33; trước đó 02:39)
npm test                       # 106/106 — 5 file (analytics 27, storage 13, uthParser 29, v2 20, learning 17) (14:37; trước đó 02:33)
npm run build                  # OK — vite dashboard/island + esbuild main/preload (QA 02:30); root rebuild dist 02:36:02 sau P2-10; QA chưa build lại sau live-path 14:33
node scripts/e2e-smoke.mjs     # 85 assertion, 0 page error (14:37; trước đó 02:39)
node scripts/screenshot.mjs    # OK — ghi docs/screenshots/01…20 (02:27)

# Temp (không nằm trong repo): %TEMP%\qa-v3-notes\
# learning-harness.mjs — bundle electron/learning.ts thật (stub electron+uth) + fixture Moodle 4.5 — **LEGACY AJAX PATH** (syncLearning cũ/nay syncLearningViaMoodleAjax; KHÔNG áp live path mới state+HTML):
#   96 check PASS / 0 fail — S1 happy path (resource/folder/url/label/page/book; assignment grade object/scalar/0/ungraded;
#   quiz finished/inprogress; forum id/unread/replies/author/body/fallback; progress; sources; modifiedAt),
#   S2 resolveLearningFile (9 path xấu reject / 3 đường dẫn hợp lệ accept), S3 tải tệp (HTML maintenance, >80MB khai báo,
#   >80MB thực, 500, file ok khác vẫn tải, concurrency max=4, trùng tên → trung.txt + trung-2.txt, cả 2 nội dung còn),
#   S4 trust (contents/failedCourseIds; per-forum/per-assignment-status/per-quiz-attempts lỗi → sources.*=false → merge giữ
#   inbox/assignments/quizzes cũ; Moodle warnings → partial+errors; nested localPath folder/attachment giữ; merged inbox cũ),
#   S5 isSnapshot info (5 giới hạn đã ghi docs), S6 mergeUthPayload giữ library/notes/marks/focus.
# qa-ui-extra.mjs — Chrome headless (preview 4190): 27 check PASS / 0 fail
#   B1 Materials cold reload deep link 99999 (+ Assignments); B2 Notes Ctrl+K (palette false, link vẫn chèn);
#   B3 Focus: đổi màn, F5 paused/running, hết hạn sau F5 (+session/studyLog/UI); B6 mock desktop bridge: topbar disabled khi clone,
#   clone lúc grade sync pending → toast + không gọi learning.sync; B2/B4/B5 ghi INFO giới hạn docs (không tính fail).
# qa-deeplink-edge.mjs — B7: cold reload 99999 → user chọn all → snapshot update → all (PASS sau fix).
# qa-mobilenav.mjs — B8: viewport 390×844, #/courses/ktct → chỉ “Học liệu” có active + aria-current="page" (PASS sau P2-10);
#   0 page error. (Root báo sửa 02:37; file Navigation.tsx mtime 02:35:50; dist build 02:36:02; QA chạy 02:39.)

# Live UTH (root chạy 14:27–14:34; QA KHÔNG gọi UTH): 8 môn; 162 học liệu (64 file, 4 folder, 10 page, 84 link);
#   75 tệp → 74 local = 363,4 MB, 1 tệp 85 MB >80 MB bị bỏ → partial=true, 1 warning; 39 bài tập (3 cần nộp/7 quá hạn/
#   19 đã nộp/10 đã chấm); 31 quiz; 0 thông báo; 3/4 folder có tệp (11 tệp con); 8/10 page có text;
#   snapshot 112.913 ký tự, reload lại đủ 162/39/31; ảnh dữ liệu thật lưu %TEMP% (không commit). Chi tiết §6.
```

- Harness/browser tạm dùng `esbuild`/`playwright-core`/`vite` của repo, chạy ngoài repo; **không thêm file nào vào `tests/`/`scripts/`**.
- **File đã sửa bởi QA:** chỉ `docs/QA_REPORT.md` (offline 02:40; cập nhật live lần cuối 14:46). Ngoài ra `node scripts/screenshot.mjs` ghi lại `docs/screenshots/01…20.png` theo yêu cầu task; `npm run build` cập nhật `dist/` + `dist-electron/` (artifact sinh ra, không phải source; root rebuild/package sau P2-10 và sau live). Không sửa `src/tests/scripts/electron/README/design`; không commit/push.
- **Test mới của root trong đợt (không do QA viết):** `tests/learning.test.ts` 17 test (thêm `isSnapshot` v3 + localPath tệp con); E2E 85 assertion (thêm thư mục 3 tệp con, Focus F5 paused, Ctrl+K Notes).

*Báo cáo QA v3 — task-14 — read-only với code, chỉ ghi `docs/QA_REPORT.md`. QA offline 02:04–02:41 (legacy AJAX + UI/merge); live UTH 14:27–14:34 do root chạy thật (path mới state + HTML scrape) — QA không trực tiếp gọi UTH; live path mới cần bổ sung fixture/automated test (§6).*

## 9. Cập nhật cuối của root sau QA (14:38–14:41 ngày 23/12/2026)

- **Run6 live 14:38:** sau khi sửa nốt (a) filename Content-Disposition UTF-8 — tên tệp/localPath tiếng Việt đúng, không còn mojibake; (b) downloader gặp HTML login → `HtmlNeedLoginError` → `need-login`; (c) `syncLearningWithAutoLogin` thử auto-login tối đa **3 lần**; (d) seri hoá 2 chiều `dudu:uth:sync` ↔ `dudu:learning:sync` (tránh auto-sync widget chen auto-login), clone lại thành công: **162 học liệu, 74/75 tệp local, 363,4 MB, 39 bài tập, 31 quiz, 0 inbox; partial 1 warning (85 MB); snapshot 112.913 ký tự, reload còn đủ; 6 ảnh data thật trong %TEMP%.**
- **Run5 14:36:** xác nhận `need-login` do hết phiên giữa clone → main gọi `loginWithCredentials` thành công, retry clone; nhưng bị race auto-sync widget nên hết phiên lần nữa. Sau khi seri hoá ở (d), run6 thành công. Vì vậy "auto-login retry chưa kích hoạt" ở §6 trước đó được thay bằng kết quả này; **chưa có test tự động** cho kịch bản retry.
- **Chốt kỹ thuật 14:39:** `npx tsc --noEmit` 0; `npm test` **106/106**; `node scripts/e2e-smoke.mjs` **85 assertion / 0 page error**; `npm run build` OK; `npm run package:win` OK → `release/DuDu × UTH-win32-x64/` **0.3.0 cuối (gồm crawler HTML/state + serialization)**. QA không chạy lại live/package; bằng chứng live do root chạy trên app dev + CDP, dữ liệu thật trong userData (không commit).
- **Các giới hạn ở §6.3 vẫn đúng** (assignment index-only, quiz attempts/time-limit, inbox 0, Book/lesson metadata, modifiedAt, open-local chưa mở app ngoài thật, 1 tài khoản/1 lần, chưa fixture tự động cho live path). P0/P1/P2 còn mở: **0/0/0**.
## 10. Cập nhật sau phản hồi của Tú — bản 0.3.1 (15:10–15:24 ngày 23/12/2026, root thực hiện; QA chưa chạy lại độc lập)

**Phản hồi:** ảnh UTH cho thấy quiz “Bài tập tự học 1- Chương 2: Sứ mệnh lịch sử của GCCN (CLO1.1 và CLO1.2)” có 2 lượt (9.45 và 10.00; attempts allowed 3), nhưng DuDu Review hiện “Chưa rõ lượt · Chưa có điểm”; màn Điểm chỉ thấy các dòng “Cộng …” 0.0/1.0 ở môn Trí tuệ nhân tạo; Tú yêu cầu thêm lọc điểm theo môn.

**Nguyên nhân (đã xác minh live):**
1. `scrapeQuizzes` bản 0.3.0 chỉ đọc bảng `/mod/quiz/index.php`; bảng này của môn CNXHKH để trống cột điểm → `bestGrade`/`maxGrade`/`attemptsUsed` trống (đúng giới hạn index-only đã ghi ở §6.3). Điểm/lượt thật chỉ nằm ở `/mod/quiz/view.php` (2 rows `quizattemptsummary`, cột Điểm / 10.00). Không phải app bỏ qua dữ liệu đã clone — dữ liệu đó chưa được đọc.
2. Quiz 10/10 có trong báo cáo điểm UTH (30429: “Bài tập tự học 1…” 10.0, trọng số “-”) và trong `snapshot.courses[30429].assessments`; nhưng “Tất cả đầu điểm” lọc `a.weight <= 0` nên ẩn hết đầu điểm ngoài trọng số. Thêm nữa chưa có lọc theo môn.
3. Các dòng “Cộng TN-0710 0.0”, “Cộng 111126 1.0”, “Cộng TH-281026 1.0”… ở môn 31545 là **Calculated grade của chính UTH** (báo cáo live 31545: `Calculated grade Cộng TN-0710 | 1.92% | 0.0 | 0–10`; `Cộng 111126 1.0`; …), không phải app tính sai; quiz thật EL1-Quiz 9.4, EL2-Quiz 9.8, EL3-Quiz 10, EL4-Quiz 10… vẫn có.

**Đã sửa (0.3.1):** scrape `/mod/quiz/view.php` cho từng quiz (attempts allowed/used, best/max grade, time limit, open/close, description; fallback index); Review bỏ cảnh báo partial sai khi chỉ có tệp 85 MB bị bỏ; Grades thêm lọc môn + hiển thị đầu điểm đã chấm ngoài trọng số (“Ngoài trọng số”/“Không tính GPA”, không tính GPA); downloader tái sử dụng resource local theo thư mục.

**Kiểm chứng live 15:17:** re-clone 162 học liệu/39 bài tập/31 quiz/74/75 tệp local (363,4 MB), partial đúng 1 warning 85 MB; quiz `30429-quiz-867934` → `attemptsAllowed 3`, `attemptsUsed 2`, `bestGrade 10`, `maxGrade 10`, `openAt 2026-12-23T03:30Z`, `closeAt 2027-01-16T05:30Z`; Review row hiện **“2/3 lượt · 10/10”**; chọn lọc môn 30429 thấy **2 đầu điểm**: bài tập tự học 10.0/10 + Điểm danh 10.0/10 (Ngoài trọng số · Không tính GPA); cảnh báo partial không còn trên Review. DOM xác nhận bằng Chrome/CDP; ảnh Review thật trong `%TEMP%` (không commit).
**Kiểm thử:** `tsc` 0; unit **106/106**; E2E **88 assertion / 0 page error** (thêm 3 test lọc điểm theo môn); `npm run build` OK; package lại **0.3.1** (sau QA cũ; chưa QA độc lập lại). Assignment vẫn index-only (chưa description/attachments), inbox 0, Book/Lesson metadata — giữ nguyên như §6.3. QA cũ P0/P1/P2=0 vẫn cho phần còn lại; đợt sửa 0.3.1 do root tự test, QA chưa re-check độc lập.