# Quyền riêng tư & dữ liệu — DuDu × UTH (v0.3.1, Learning Hub)

> **Tóm tắt một câu:** DuDu × UTH là ứng dụng desktop **local-first**. Dữ liệu học tập nằm trên máy bạn; app **không có máy chủ riêng, không telemetry, không quảng cáo**. App chỉ nói chuyện với `courses.ut.edu.vn` khi bạn đăng nhập/đồng bộ/clone học liệu. Nếu bạn chọn **Ghi nhớ đăng nhập**, tài khoản UTH (gồm mật khẩu) được lưu **mã hoá bằng Windows DPAPI** trong thư mục dữ liệu app; nếu không chọn, mật khẩu không được lưu. Từ **v3**, app có thể tải học liệu/bài tập về `userData/uth-materials/` và lưu ghi chú, đánh dấu, checklist, lịch sử ôn, phiên tập trung trên máy — **không upload, không nộp bài/gửi tin thay bạn**.
>
> Tài liệu này mô tả đúng bản **v3 Learning Hub** (0.3.0, 23/12/2026). Không còn đúng các câu v1 kiểu “không bao giờ lưu mật khẩu” / “không lưu cookie”: từ v2 app **tuỳ chọn** lưu tài khoản đã mã hoá để tự đăng nhập và giữ cookie phiên UTH trong partition Electron; v3 thêm **kho học liệu clone + tệp đã tải** và dữ liệu cá nhân local — chi tiết ở dưới. **Clone học liệu v3 đã được live-verify thành công với tài khoản UTH thật lúc 14:27–14:34 ngày 23/12/2026** (8 môn, 162 học liệu, 74 tệp local/363,4 MB, 39 bài tập, 31 quiz, 0 inbox; partial 1 cảnh báo do tệp 85 MB vượt hạn mức) — phạm vi dữ liệu đọc về đúng như mô tả ở đây.

## 1. Dữ liệu nào được xử lý, lưu ở đâu, gửi đi đâu?

| Dữ liệu | Nơi lưu | Gửi đi đâu | Ghi chú |
| --- | --- | --- | --- |
| **Tài khoản UTH** (username + password) — **chỉ khi tick Ghi nhớ đăng nhập** | `userData/uth-account.bin` — **đã mã hoá** bằng `safeStorage` (Windows DPAPI; Keychain/libsecret trên nền tảng khác) | Chỉ tới form đăng nhập `https://courses.ut.edu.vn/login/index.php` (qua `session.fetch` trong main process) | Không nằm trong snapshot/JSON xuất; không ghi log; không gửi đi đâu khác. Chỉ lưu sau khi đăng nhập thành công. Xoá khi Đăng xuất hoặc đăng nhập lại mà bỏ tick Ghi nhớ. |
| **Phiên UTH** (cookie, localStorage, cache của Moodle) | Partition Chromium `persist:uth` trong thư mục dữ liệu Electron (`userData/Partitions/uth/…`) | Chỉ `courses.ut.edu.vn` (qua `session.fetch`) | Dùng để đọc bảng điểm/lịch mà không phải đăng nhập lại. Xoá khi **Đăng xuất UTH** (`clearStorageData` + `clearCache`). |
| **Dữ liệu học tập** (môn, đầu điểm, trọng số, điểm, hạn nộp, task, link bài, học kỳ) | `localStorage['dudu.snapshot.v1']` (origin `dudu://app`) → Chromium profile mặc định trong `userData` | Không gửi đi đâu; chỉ hiển thị trên máy | Có trong file **Xuất JSON**. Không mã hoá. |
| **Kho học liệu clone (metadata)** — học liệu, bài tập, quiz, thông báo/diễn đàn, mô tả, URL, `localPath` tương đối, `sync` (lỗi/nguồn) | `snapshot.library` trong `dudu.snapshot.v1` | Không (dữ liệu được **đọc về** từ UTH khi bạn bấm đồng bộ học liệu) | Có trong **Xuất JSON** (kèm mô tả/URL/nội dung thông báo đã clone). Không chứa bản thân tệp. Không mã hoá. |
| **Tệp học liệu đã tải** — resource, tệp trong thư mục (clone live không tạo đính kèm bài tập) | `userData/uth-materials/<courseId>/<materialId>/<tên an toàn>` | Không upload; chỉ tải **từ** URL tệp do Moodle trả về qua phiên UTH | **Không** nằm trong snapshot/JSON. Không mã hoá. Mở qua OS; **không** bị xoá khi Đăng xuất/Khôi phục mẫu — xoá tay khi thoát app. |
| **Ghi chú học tập** (tiêu đề, nội dung Markdown, môn/học liệu liên kết, `tags`, `review`) | `snapshot.notes` | Không | Có trong **Xuất JSON**. Không ghi ngược UTH. |
| **Đánh dấu học liệu / inbox** — đã đọc, đã ghim, thông báo đã đọc | `snapshot.libraryMarks.read/bookmarks/inboxRead` | Không | Có trong **Xuất JSON**. Local-only; không ghi ngược UTH. Đánh dấu “chưa đọc” cũng sửa `library.inbox[i].unread` cục bộ. |
| **Phiên tập trung** (Pomodoro đã hoàn tất) | `snapshot.focusSessions` + phút cộng vào `snapshot.studyLog` | Không | Có trong **Xuất JSON**. **Không** ghi ngược UTH. |
| **Checklist bài tập** (3 gợi ý mặc định + tick) | `localStorage['dudu.assignmentChecks.v1']` | Không | **Không** nằm trong snapshot/JSON. Không ghi ngược UTH; không bị “Khôi phục dữ liệu mẫu” xoá. |
| **Đánh giá thẻ ôn đang dở** | `localStorage['dudu.reviewRatings.v1']` | Không | `cardId → 'again'\|'hard'\|'good'`; **không** nằm trong snapshot/JSON; xoá khi làm mới lượt. |
| **Lịch sử phiên ôn** (tối đa 12) | `localStorage['dudu.reviewHistory.v1']` | Không | `{ at, total, remembered, review, durationMin }`; **không** nằm trong snapshot/JSON; có nút xoá lịch sử. |
| **Phiên Pomodoro đang chạy/tạm dừng** | `sessionStorage['dudu.focus.active.v1']` (cùng cửa sổ dashboard) | Không | Mất khi đóng dashboard/thoát app; **không** nằm trong snapshot/JSON. |
| **Hồ sơ hiển thị** (tên, chữ viết tắt, trường, học kỳ, mục tiêu tín chỉ) | Trong snapshot | Không | Tên/chữ viết tắt đọc best-effort từ `/user/profile.php`; không đọc được thì giữ tên hiện có. |
| **Cài đặt & cá nhân hoá** (GPA mục tiêu, giờ/tuần, ngưỡng cảnh báo, nhắc deadline, tín chỉ từng môn, mục tiêu tín chỉ) | Trong snapshot | Không | Tín chỉ bạn sửa có `creditsEstimated=false` để được giữ qua các lần đồng bộ. |
| **Trạng thái đồng bộ & thay đổi** (`sync`: mốc giờ, partial, trạng thái nguồn, `changes`) | Trong snapshot | Không | Chỉ metadata; không chứa credential. |
| **Dismissals** (việc đã **Xong**/**Hoãn 1h** trên widget) | `snapshot.attention.handled/snoozed` (id + thời điểm ISO) | Không | Cục bộ; bị dọn khi việc không còn sau đồng bộ. |
| **Nhật ký học** (số phút theo ngày) | Trong snapshot | Không | Lần đồng bộ thật đầu tiên thay bằng bảng học thật (nhật ký demo bị xoá). |
| **Kịch bản GPA** (điểm thử từng môn, mục tiêu) | `localStorage['dudu.planner.v1']` | Không | Không nằm trong JSON xuất; xoá khi “Khôi phục dữ liệu mẫu”. |
| **Mốc nhắc deadline** (id việc → epoch ms) | `localStorage['dudu.notified.v1']` | Không | Chống nhắc lặp trong 12 giờ; xoá khi “Khôi phục dữ liệu mẫu”. |
| **Cờ tạm dừng tự đồng bộ** (`'1'`) | `localStorage['dudu.demoPinned.v1']` | Không | Đặt khi bạn bấm **Khôi phục dữ liệu mẫu** để auto-sync không ghi đè lại bằng UTH; xoá khi bạn chủ động **Đồng bộ UTH** thành công. |
| **Vị trí widget** (`x`, `centerY`) | `userData/island-window.json` | Không | Chỉ toạ độ; xoá để về mặc định. |
| **Tệp log/kỹ thuật của Electron** | Thư mục `userData` (nếu Chromium ghi) | Không tự động gửi | App **không bật** crash reporting/telemetry; không có server nhận log. Không ghi mật khẩu ra log. |
| **Thông báo desktop** (tiêu đề, nội dung việc) | Hàng đợi thông báo của hệ điều hành | Không ra ngoài máy | Tạo bởi Electron `Notification` khi app đang chạy; bấm → mở Lịch. |

**Không thu thập:** mã thiết bị, vị trí, danh bạ, lịch sử duyệt web, số liệu phân tích hành vi, quảng cáo, fingerprint, tài khoản dự án. Không bán/chia sẻ dữ liệu.

**Nơi lưu chung:** `app.getPath('userData')` — trên Windows live 23/12 là `%APPDATA%\dudu-x-uth\` (tuỳ `--user-data-dir` nếu bạn tự truyền; đổi thư mục này tách mọi dữ liệu, kể cả tài khoản đã lưu, phiên, snapshot, tệp đã tải, vị trí widget). Snapshot và các khoá local-only nằm trong Chromium **Local Storage** của origin `dudu://app` (phiên Pomodoro đang chạy ở **sessionStorage**); widget và dashboard dùng chung origin này nên thấy cùng một snapshot qua `localStorage` + `storage` event. **Tệp học liệu đã tải** nằm riêng trong `userData/uth-materials/` (không nằm trong localStorage/snapshot). Không có đồng bộ đám mây hay backend của dự án.

## 2. Tài khoản UTH & Windows DPAPI (tuỳ chọn)

**Khi nào lưu?** Chỉ khi trong **Cài đặt → Kết nối UTH → Tài khoản UTH** bạn nhập tài khoản/mật khẩu, **giữ tick “Ghi nhớ đăng nhập”** (mặc định bật) và bấm **Đăng nhập & đồng bộ** thành công. Bỏ tick → app gọi `clearUthAccount()` sau khi đăng nhập, không lưu mật khẩu. Đăng nhập bằng **Mở cửa sổ UTH** không lưu tài khoản. Nếu hệ điều hành không hỗ trợ `safeStorage`, app **không lưu** và báo rõ (vẫn đăng nhập được bằng cửa sổ UTH). Kết quả trả về có `saved`; Cài đặt chỉ báo “đã lưu mã hoá” khi file thực sự được lưu (`saved && hasSaved`).

**Đăng nhập bằng form luôn xoá phiên cũ trước:** mỗi lần bạn nhập tài khoản/mật khẩu (kể cả **Đổi tài khoản** khi phiên cũ còn hạn), app gọi `logoutUth()` (xoá storage + cache partition `persist:uth`) rồi mới POST tới `/login/index.php` để xác minh đúng cặp mới. Vì vậy nếu nhập sai mật khẩu, phiên cũ cũng mất — bạn cần đăng nhập lại. Chỉ sau khi xác minh OK app mới lưu (nếu tick Ghi nhớ).

**Lưu thế nào?**

- `electron/credentials.ts` gọi `safeStorage.encryptStringAsync(JSON.stringify({ version: 1, username, password, savedAt }))` rồi ghi `userData/uth-account.bin` (mode `0600`). Trên **Windows**, `safeStorage` dùng **DPAPI** — khoá gắn với tài khoản Windows của bạn; trên macOS là Keychain, Linux là libsecret (nếu có).
- **Không** ghi mật khẩu ra log, thông báo lỗi, file cấu hình, snapshot, JSON xuất hay URL. Form Cài đặt gửi `username`/`password` qua IPC tới main trong bộ nhớ; main dùng chúng để POST form login UTH rồi (nếu Ghi nhớ) mã hoá lưu file. Mật khẩu không được lưu trong `localStorage`/renderer.
- Khi cần tự đăng nhập lại, main `loadUthAccount()` giải mã **trong bộ nhớ main**, dùng một lần cho `POST https://courses.ut.edu.vn/login/index.php` (Moodle `logintoken`), rồi bỏ khỏi biến cục bộ. `getUthAccountHint()` chỉ trả `{ hasSaved, username }` cho Settings — không trả mật khẩu.
- File có thể được mã hoá lại nếu `safeStorage.decryptStringAsync` báo `shouldReEncrypt`. Lỗi giải mã → coi như chưa lưu (không crash).
- Khi bạn tick **Ghi nhớ**, app **tự đăng nhập lại** khi phiên UTH hết hạn (trong `syncWithAutoLogin`) và **tự đồng bộ nền mỗi 10 phút** + ~1,2 giây sau khi mở app.

**Clone học liệu v3 dùng chung cơ chế trên:** `syncLearningWithAutoLogin` đọc tài khoản đã lưu để tự đăng nhập lại khi phiên hết hạn rồi thử clone — **tối đa 3 lần** vì phiên UTH rất ngắn (~60 giây) và có thể hết giữa chừng; nếu login thất bại → trả `need-login` (không có cờ `autoLoginFailed`, không lưu thêm credential). Clone chỉ chạy khi bạn bấm **Đồng bộ học liệu**, không chạy nền theo auto-sync 10 phút. Việc clone dùng cùng partition `persist:uth`; không tạo cookie/tài khoản mới.

**Xoá thế nào?**

- **Đăng xuất UTH** (`Cài đặt → Kết nối UTH → Đăng xuất UTH`): `clearUthAccount()` xoá `uth-account.bin` **và** `logoutUth()` xoá storage/cache partition `persist:uth` → không còn tự đăng nhập, không còn phiên, không còn cookie. **Snapshot không bị xoá.**
- Đăng nhập lại bằng form mà **bỏ tick Ghi nhớ**: `clearUthAccount()` xoá bản đã lưu.
- Xoá tay `userData/uth-account.bin` khi app đã thoát: tương đương xoá tài khoản đã lưu (phiên cookie có thể còn tới khi hết hạn/đăng xuất).
- Không có “đăng xuất mọi thiết bị” phía UTH từ trong app — đây là thao tác cục bộ.

**DPAPI bảo vệ tới đâu?**

- Mã hoá gắn với **tài khoản Windows** đang dùng: người/malware chạy dưới cùng tài khoản Windows (hoặc có quyền đọc `userData`) có thể giải mã file. DPAPI không chống được kẻ đã chiếm quyền tài khoản Windows, keylogger, hay người xem được màn hình khi bạn gõ mật khẩu.
- Đây là bảo vệ “at rest” hợp lý cho dữ liệu cục bộ, **không phải** két an toàn tuyệt đối. Máy dùng chung/phòng lab: **bỏ tick Ghi nhớ** hoặc **Đăng xuất UTH** trước khi rời máy; khóa Windows.
- Trên Windows, mode `0600` không phải cơ chế bảo vệ chính (DPAPI + quyền thư mục người dùng mới là chính). `username` đã lưu hiện trong Cài đặt và có thể xuất hiện trong thông báo lỗi tự đăng nhập (ví dụ “Không tự đăng nhập được bằng tài khoản đã lưu (…)”); mật khẩu thì không.
- Nếu bạn dùng **Xuất JSON** để chia sẻ/backup: file **không chứa** tài khoản đã lưu, mật khẩu hay cookie. Nó vẫn chứa dữ liệu học tập + hồ sơ + cài đặt — xem mục 3.

## 3. Snapshot & file Xuất JSON

**Snapshot** (`dudu.snapshot.v1`) gồm: `version` (**vẫn là `1`**), `source` (`demo`/`uth`), `syncedAt`, `profile`, `courses` (kèm toàn bộ `assessments`), `tasks`, `studyLog`, `settings`, `warnings?`, `sync?` (metadata + `changes?`), `attention?` (id đã xử lý/hoãn); **v3 thêm** `library?` (metadata clone: học liệu/bài tập/quiz/thông báo + `sync`), `notes?`, `libraryMarks?`, `focusSessions?`. Đây là dữ liệu học tập **cá nhân** — không mã hoá, đọc được bằng bất kỳ công cụ nào đọc được thư mục `userData`. **Tệp học liệu đã tải** nằm riêng trong `userData/uth-materials/`, không nằm trong snapshot.

**Xuất JSON** (`Cài đặt → Dữ liệu của bạn → Xuất JSON`): tải `JSON.stringify(snapshot, null, 2)` thành `dudu-hoc-tap-YYYY-MM-DD.json`. File gồm dữ liệu học tập/hồ sơ/cài đặt/dismissals/sync; **v3 thêm** `library` metadata (mô tả, URL, nội dung thông báo/diễn đàn đã clone, `localPath` tương đối, `skippedFiles`), `notes` (tiêu đề + nội dung ghi chú), `libraryMarks`, `focusSessions`, `studyLog`. File **không gồm**: bản thân **tệp đã tải** trong `uth-materials/`, `uth-account.bin`, mật khẩu, cookie/phiên UTH, kịch bản GPA (`dudu.planner.v1`), mốc nhắc (`dudu.notified.v1`), checklist bài tập (`dudu.assignmentChecks.v1`), đánh giá/lịch sử ôn (`dudu.reviewRatings.v1`, `dudu.reviewHistory.v1`), phiên tập trung đang dở (`dudu.focus.active.v1`) hay vị trí widget. File **không mã hoá** — ai có file đọc được toàn bộ nội dung, kể cả ghi chú riêng và thông báo lớp; đừng đăng công khai/commit ảnh chụp hay JSON thật.

**Nhập JSON**: đọc file, kiểm tra `isSnapshot` (ngày hợp lệ, enum, cấu trúc `sync`/`attention`; **v3** kiểm tra `notes`, `libraryMarks`, `focusSessions`, `library` ở mức cấu trúc — không validate sâu trường lồng), rồi **thay toàn bộ snapshot** hiện tại. Không kiểm tra “đây có phải dữ liệu của bạn không” — chỉ nhập file bạn tin cậy. Tên/chữ viết tắt trong file sẽ thay hồ sơ hiện tại (kể cả khi đã đọc từ UTH). Nhập JSON **không** xoá/khôi phục tệp đã tải hay các khoá local-only (checklist, lịch sử/đánh giá ôn, phiên đang chạy); `localPath` trong file có thể trỏ tới tệp không tồn tại trên máy này (app báo không tìm thấy). File snapshot v2 không có trường v3 vẫn hợp lệ.

**“Khôi phục dữ liệu mẫu”** (Cài đặt): xoá `dudu.planner.v1` + `dudu.notified.v1`, thay snapshot bằng dữ liệu minh hoạ (v3: kèm 18 học liệu/8 bài tập/6 quiz/6 inbox/3 ghi chú/4 phiên tập trung minh hoạ), và đặt `dudu.demoPinned.v1='1'` để **tạm dừng tự đồng bộ nền** (không tự ghi đè lại bằng UTH) cho tới khi bạn chủ động **Đồng bộ UTH** (đồng bộ tay thành công sẽ xoá cờ); **không** xoá `uth-account.bin`, phiên `persist:uth`, hay `island-window.json`. **V3 hiện cũng không xoá:** tệp trong `userData/uth-materials/`, checklist `dudu.assignmentChecks.v1`, lịch sử/đánh giá ôn `dudu.reviewHistory.v1`/`dudu.reviewRatings.v1`, phiên đang dở `sessionStorage['dudu.focus.active.v1']`. Cảnh báo trước khi làm. Muốn xoá tài khoản/phiên → **Đăng xuất UTH**; muốn xoá tệp/local-only → xem mục 5. Nút “Khôi phục dữ liệu mẫu” ở màn lỗi (`ErrorBoundary`) cũng không xoá các tệp/khoá này.

**Dữ liệu demo:** là dữ liệu minh hoạ (không phải của ai); không nhắc deadline cho demo. Kho v3 demo (18 học liệu, 8 bài tập, 6 quiz, 6 thông báo, 3 ghi chú, 4 phiên tập trung) cũng là fixture, không có tệp local. App vẫn thử đồng bộ nền (điểm/lịch) lúc mở/mỗi 10 phút để tìm phiên UTH sẵn có — nếu chưa đăng nhập, UTH trả trang login và app giữ im lặng, không thay dữ liệu demo; form đăng nhập không tự mở. **Clone không tự chạy** cho tới khi bạn bấm **Đồng bộ học liệu**; khi đó, nếu còn demo, app đồng bộ môn/điểm trước rồi mới clone. Sau khi bạn bấm **Khôi phục dữ liệu mẫu**, cờ `dudu.demoPinned.v1` làm auto-sync **bỏ qua** (không gọi mạng) cho tới khi bạn bấm **Đồng bộ UTH**.

## 4. Mạng: app gọi đi đâu?

- **Chỉ `https://courses.ut.edu.vn`** — do `UTH_ORIGIN` trong `electron/uth.ts` quy định cho các `session.fetch` trong app:
  - `GET /login/index.php`, `POST /login/index.php` (form login + `logintoken`; chỉ khi bạn bấm đăng nhập hoặc tự đăng nhập lại bằng tài khoản đã lưu);
  - `GET /my/courses.php` (danh sách môn + `sesskey`; cũng dùng kiểm tra phiên);
  - `POST /lib/ajax/service.php?...` (Moodle AJAX đọc dữ liệu):
    - v2: `core_course_get_enrolled_courses_by_timeline_classification`, `core_calendar_get_action_events_by_timesort`, fallback `core_calendar_get_calendar_upcoming_view`;
    - **v3 clone:** AJAX đọc **`core_courseformat_get_state`** (state course index), rồi **scrape HTML** `/mod/assign/index.php`, `/mod/quiz/index.php`, `/mod/forum/index.php`, `/mod/forum/view.php`, `/mod/page/view.php`, `/mod/folder/view.php`. Các web service `core_course_get_contents`, `mod_assign_*`, `mod_quiz_*`, `mod_forum_*` **không mở** trên UTH (`servicenotavailable`); code AJAX cũ `syncLearningViaMoodleAjax` còn trong repo nhưng **không được gọi** (không tạo request);
  - `GET /grade/report/user/index.php?id=…` (bảng điểm từng môn);
  - `GET /user/profile.php` (tên/chữ viết tắt — best-effort);
  - trang `/course/view.php?id=…` nếu cần fallback đọc link môn;
  - **v3 tải tệp:** resource: `GET /mod/resource/view.php?id=…` (redirect tới `https://courses.ut.edu.vn/pluginfile.php/…`); folder: các link `pluginfile.php` trong `/mod/folder/view.php`; dùng `session.fetch` của partition `persist:uth`; response được ghi vào `userData/uth-materials/`; tên tệp lấy từ `Content-Disposition`.
- **Cửa sổ đăng nhập UTH** (`Mở cửa sổ UTH`) là `BrowserWindow` tải `https://courses.ut.edu.vn/login/index.php` và các trang tiếp theo — giống một trình duyệt thu nhỏ. Nội dung/tài nguyên do Moodle của trường nhúng (CSS/JS/ảnh/CDN nếu có) do trường kiểm soát, không phải app gửi đi.
- **Không** gọi mạng khi đang xem dữ liệu, Tonight, Planner, Điểm số, Học liệu đã clone, Ghi chú, Ôn tập, Tập trung hay mở tệp local…; không quét nền. Các lần gọi mạng chỉ xảy ra khi: (a) bạn bấm Đăng nhập/Đồng bộ; (b) tự đồng bộ nền **điểm + lịch** lúc mở app (~1,2 giây) và mỗi 10 phút khi app đang chạy; (c) tự đăng nhập lại nếu có tài khoản đã lưu; (d) mở cửa sổ UTH; (e) bạn bấm **Đồng bộ học liệu** (clone + tải tệp, không tự chạy nền); (f) bạn bấm một liên kết ngoài (GitHub/Figma, hoặc `externalUrl` của học liệu) → mở bằng **trình duyệt hệ thống**, app không tải nội dung đó.
- **Không kiểm tra cập nhật**, không gọi GitHub API/telemetry/CDN ngoài; font và icon được bundle sẵn trong app.
- `dudu:open-external` chỉ mở URL bắt đầu bằng `https://courses.ut.edu.vn/`. Các liên kết ngoài khác (GitHub, Figma trong Cài đặt, link `target="_blank"` của học liệu — kể cả **`externalUrl`** nếu có từ demo/nhập JSON; clone live chỉ lưu link UTH cho module `url`, không lấy đích ngoài) đi qua `setWindowOpenHandler` của cửa sổ — luôn mở bằng trình duyệt hệ thống, không nhúng trong app; trang đích do bên thứ ba kiểm soát và có chính sách riêng khi bạn bấm mở.
- **Không bật** crash reporter hay upload log; không có endpoint nhận dữ liệu. Các tệp log Chromium (nếu có) nằm cục bộ trong `userData` và không được app gửi đi.

## 5. Xoá & kiểm soát dữ liệu — bảng nhanh

| Muốn xoá | Cách làm | Kết quả |
| --- | --- | --- |
| Tài khoản đã lưu + phiên UTH | **Cài đặt → Kết nối UTH → Đăng xuất UTH** | Xoá `uth-account.bin` + storage/cache `persist:uth`. Snapshot còn. Hết tự đăng nhập. |
| Chỉ tài khoản đã lưu (giữ phiên tới khi hết hạn) | Xoá `userData/uth-account.bin` khi app đã thoát, hoặc đăng nhập lại bỏ tick Ghi nhớ | Không còn tự đăng nhập; cookie phiên cũ có thể còn tới khi hết hạn/đăng xuất. |
| Chỉ phiên/cookie UTH | **Đăng xuất UTH** (app không có nút “xoá phiên, giữ tài khoản”) | Xoá cả tài khoản đã lưu; snapshot còn. |
| Dữ liệu học tập + cài đặt + dismissals | **Cài đặt → Khôi phục dữ liệu mẫu** (hoặc xoá `dudu.snapshot.v1` trong Local Storage khi app thoát) | Snapshot về dữ liệu minh hoạ (v3 kèm học liệu/ghi chú/phiên demo); kịch bản GPA + mốc nhắc bị xoá; tài khoản/phiên/vị trí widget còn; **không xoá** tệp `uth-materials/`, checklist, lịch sử/đánh giá ôn hay phiên đang dở. |
| **Tệp học liệu đã tải** | Thoát app → xoá thư mục `userData/uth-materials/` (app **không có nút xoá**; Đăng xuất/Khôi phục mẫu/ErrorBoundary **không** xoá) | Mất các tệp local; metadata `library` + `localPath` vẫn còn tới khi đồng bộ lại/khôi phục mẫu → bấm “Mở bản local” sẽ báo không tìm thấy. |
| Ghi chú học tập | Xoá từng ghi chú trong **Ghi chú** (có xác nhận, không hoàn tác) hoặc **Khôi phục dữ liệu mẫu** (thay cả snapshot bằng ghi chú demo) | Ghi chú bị xoá khỏi `snapshot.notes`; không ảnh hưởng UTH. |
| Đánh dấu đã đọc / ghim / inbox đã đọc | Bỏ đánh dấu/bỏ ghim trong **Học liệu**; bật “chưa đọc” trong **Thông báo**; hoặc **Khôi phục dữ liệu mẫu** | Xoá key tương ứng trong `snapshot.libraryMarks`. |
| Phiên tập trung đã ghi | Chưa có UI xoá riêng từng phiên; **Khôi phục dữ liệu mẫu** thay `focusSessions` + `studyLog` bằng bản demo, hoặc xoá snapshot | Mất lịch sử phiên/nhật ký theo snapshot; dữ liệu UTH không đổi. |
| Checklist bài tập | Chưa có nút xoá tất cả; xoá `localStorage['dudu.assignmentChecks.v1']` (khi app thoát) hoặc xoá `userData` | Checklist về trống; lần mở bài tập sau seed lại 3 gợi ý mặc định. Không ảnh hưởng snapshot/UTH. |
| Đánh giá / lịch sử ôn | **Làm mới lượt ôn** (xoá đánh giá đang dở), nút **Xoá lịch sử ôn** trong Ôn tập, hoặc xoá `dudu.reviewRatings.v1`/`dudu.reviewHistory.v1` | Mất đánh giá/lịch sử ôn; không ảnh hưởng ghi chú hay snapshot. |
| Phiên Pomodoro đang chạy | Đóng dashboard/thoát app (mất, không ghi) hoặc bấm **Kết thúc** để ghi | Phiên chưa kết thúc không vào `studyLog`/`focusSessions`. |
| Kịch bản GPA | “Khôi phục dữ liệu mẫu” hoặc xoá `dudu.planner.v1` | Về mặc định. |
| Mốc nhắc deadline | “Khôi phục dữ liệu mẫu” hoặc xoá `dudu.notified.v1` | Có thể nhắc lại các việc trong 12 giờ tới. |
| Cờ tạm dừng tự đồng bộ sau khôi phục mẫu | Bấm **Đồng bộ UTH** thành công, hoặc xoá `dudu.demoPinned.v1` | Auto-sync chạy lại bình thường (có thể ghi đè dữ liệu demo bằng UTH nếu còn phiên). |
| Vị trí widget | Tray → **Đưa widget về bên trái màn hình** hoặc xoá `island-window.json` khi app thoát | Về mặc định sát trái, giữa dọc. |
| **Tất cả** dữ liệu app | Thoát app → xoá thư mục `userData` (`%APPDATA%\dudu-x-uth\` trên Windows; tuỳ `--user-data-dir`) hoặc gỡ cài đặt + xoá dữ liệu | Mất snapshot, tài khoản, phiên, kịch bản, vị trí, **tệp `uth-materials/`, checklist, lịch sử/đánh giá ôn**. **Xuất JSON trước nếu cần giữ** (JSON không gồm tệp/checklist/history). |
| Dữ liệu phía UTH | Không do app quản lý | App chỉ đọc; không sửa/xoá điểm, không đăng xuất mọi thiết bị, không xoá tài khoản UTH. |

> **Lưu ý:** **Đăng xuất UTH không xoá snapshot** — dữ liệu học tập đã đồng bộ vẫn còn trên máy và vẫn hiển thị (cờ `source: 'uth'`). Từ v3, Đăng xuất **cũng không xoá** tệp đã tải trong `uth-materials/`, ghi chú, đánh dấu, checklist, lịch sử/đánh giá ôn hay phiên tập trung; muốn xoá tệp phải xoá tay thư mục (bảng trên). Nếu muốn bỏ cả dữ liệu học tập, dùng **Khôi phục dữ liệu mẫu** hoặc xoá `userData` (lưu ý các mục tệp/local-only vẫn cần xoá tay). Sau khi Đăng xuất, app có thể vẫn nhắc deadline cũ tới lần đồng bộ kế tiếp cho tới khi snapshot được thay/khôi phục mẫu.

## 6. Bảo mật kỹ thuật (tóm tắt)

- **Renderer cô lập:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; chỉ `preload.cjs` phơi bày `window.dudu` với danh sách hàm cố định (không expose `ipcRenderer` thô, không `fs`, không `shell`); cửa sổ đăng nhập UTH **không** preload/Node.
- **IPC có kiểm tra:** main kiểm tra tham số (vd `openExternal` chỉ `https://courses.ut.edu.vn/`); `dudu:uth:sync` gộp lời gọi qua `syncInFlight`; `dudu:learning:sync` gộp qua `learningInFlight`; `login-password` validate rỗng. **`dudu:learning:open-local`** chỉ nhận đường dẫn tương đối; main `path.resolve` trong `userData/uth-materials/`, bắt buộc `full.startsWith(root + sep)`, kiểm tra tồn tại rồi mới `shell.openPath` — renderer không mở được đường dẫn tuỳ ý. **`dudu:learning:sync`** chỉ trả kết quả; không nhận URL/tham số từ renderer.
- **CSP:** `index.html` và `island.html` khoá `script-src 'self'`, `connect-src` chỉ self (widget) / self+ws (dev), `base-uri 'none'`, `form-action 'none'`; không `eval`/inline script. `style-src 'unsafe-inline'` chỉ để React đặt style động.
- **Protocol riêng:** `dudu://app` chỉ phục vụ file trong `dist/` (chặn path traversal); `will-navigate` chặn điều hướng ngoài, mở link http(s) qua trình duyệt hệ thống.
- **File tài khoản:** mã hoá bằng OS (`safeStorage`), mode `0600`, không log/không snapshot; xoá khi Đăng xuất/bỏ Ghi nhớ; `loadUthAccount` không ném lỗi chi tiết ra UI.
- **Tệp tải về & ghi chú:** tên tệp được làm sạch ký tự cấm/giới hạn 130 ký tự; thư mục đích cố định trong `userData/uth-materials/`; tệp không được app thực thi, chỉ mở bằng ứng dụng mặc định OS; không giải nén, không mã hoá. Phản hồi HTML nghi trang đăng nhập bị từ chối thay vì ghi đè; giới hạn 80 MB/tệp, 700 MB/tổng. **Không có cơ chế xoá/tự dọn tệp** — người dùng xoá tay khi thoát app.
- **Ghi chú & preview:** nội dung Markdown được dựng thành **React node**, không dùng `innerHTML`/`dangerouslySetInnerHTML`; link chỉ chấp nhận `https?:`, `mailto:` hoặc `#`; HTML/script trong ghi chú được hiển thị như văn bản. Ghi chú chỉ nằm trong snapshot, không gửi đi đâu.
- **Snapshot & JSON xuất:** **không mã hoá** — bảo vệ bằng quyền tài khoản Windows trên `userData`; từ v3 JSON còn gồm metadata học liệu, mô tả/nội dung thông báo, ghi chú, đánh dấu, phiên tập trung (không gồm tệp/checklist/history) — khi chia sẻ file/ảnh, hãy tự kiểm tra nội dung.
- **Giới hạn còn lại:** app không chống được malware/keylogger/người dùng chung phiên Windows; mật khẩu có thể nằm trong bộ nhớ tiến trình khi đang đăng nhập; thông báo desktop hiện nội dung việc trên màn hình khoá (tuỳ cài đặt Windows); dữ liệu UTH đọc về có thể chứa thông tin cá nhân khác (tên, mã lớp, giảng viên, nội dung thông báo, tệp học liệu, ghi chú) — hãy cẩn thận khi xuất JSON/chụp màn hình chia sẻ. Tệp/snapshot vẫn đọc được bởi ai có quyền truy cập `userData`.
- **Phụ thuộc UTH — đã live-verify 23/12/2026 (14:27–14:34):** clone thật 8 môn, 162 học liệu, 74 tệp local (363,4 MB), 39 bài tập, 31 quiz, 0 inbox; partial 1 cảnh báo (1 tệp 85 MB vượt hạn mức); snapshot 112.913 ký tự persisted, reload còn. Do UTH không mở web service `core_course_get_contents`/`mod_*`, app dùng `core_courseformat_get_state` + scrape HTML (giới hạn dữ liệu chi tiết: xem README/ARCH). Nếu trường đổi cấu trúc/SSO/HTML, app có thể lỗi/partial và giữ dữ liệu cũ. Live do root chạy; QA report đang cập nhật mục live. Đây là dự án cá nhân, **không liên kết chính thức** với UTH.

## 7. Trẻ em, thay đổi, liên hệ

- Công cụ hướng tới sinh viên UTH; không cố ý thu thập dữ liệu trẻ em, không có đăng ký tài khoản riêng, không bán dữ liệu.
- Chính sách này là tài liệu kỹ thuật của repo mã nguồn mở; nếu hành vi lưu trữ/đọc dữ liệu thay đổi, tài liệu + `ARCHITECTURE.md` sẽ được cập nhật cùng mã nguồn. Kiểm tra `git log`/`package.json` để biết phiên bản bạn đang chạy.
- Câu hỏi/báo lỗi về dữ liệu: mở issue tại [github.com/ThanhTu149/UTH_DuDu_XueXi/issues](https://github.com/ThanhTu149/UTH_DuDu_XueXi/issues) — **không dán** mật khẩu, cookie, `uth-account.bin`, ảnh/JSON có dữ liệu thật.

**Tài liệu liên quan:** [README](../README.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN_NOTES_V3](./design/DESIGN_NOTES_V3.md) · [DESIGN_NOTES_V2](./design/DESIGN_NOTES_V2.md).
