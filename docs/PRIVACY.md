# Quyền riêng tư & dữ liệu — DuDu × UTH (v0.2.0)

> **Tóm tắt một câu:** DuDu × UTH là ứng dụng desktop **local-first**. Dữ liệu học tập nằm trên máy bạn; app **không có máy chủ riêng, không telemetry, không quảng cáo**. App chỉ nói chuyện với `courses.ut.edu.vn` khi bạn đồng bộ/đăng nhập. Nếu bạn chọn **Ghi nhớ đăng nhập**, tài khoản UTH (gồm mật khẩu) được lưu **mã hoá bằng Windows DPAPI** trong thư mục dữ liệu app; nếu không chọn, mật khẩu không được lưu. Bạn có thể xoá bằng **Đăng xuất UTH** hoặc **Cài đặt**.
>
> Tài liệu này mô tả đúng bản **v2** (0.2.0, tháng 12/2026). Không còn đúng các câu v1 kiểu “không bao giờ lưu mật khẩu” / “không lưu cookie”: v2 **tuỳ chọn** lưu tài khoản đã mã hoá để tự đăng nhập, và giữ cookie phiên UTH trong partition Electron — chi tiết ở dưới.

## 1. Dữ liệu nào được xử lý, lưu ở đâu, gửi đi đâu?

| Dữ liệu | Nơi lưu | Gửi đi đâu | Ghi chú |
| --- | --- | --- | --- |
| **Tài khoản UTH** (username + password) — **chỉ khi tick Ghi nhớ đăng nhập** | `userData/uth-account.bin` — **đã mã hoá** bằng `safeStorage` (Windows DPAPI; Keychain/libsecret trên nền tảng khác) | Chỉ tới form đăng nhập `https://courses.ut.edu.vn/login/index.php` (qua `session.fetch` trong main process) | Không nằm trong snapshot/JSON xuất; không ghi log; không gửi đi đâu khác. Chỉ lưu sau khi đăng nhập thành công. Xoá khi Đăng xuất hoặc đăng nhập lại mà bỏ tick Ghi nhớ. |
| **Phiên UTH** (cookie, localStorage, cache của Moodle) | Partition Chromium `persist:uth` trong thư mục dữ liệu Electron (`userData/Partitions/uth/…`) | Chỉ `courses.ut.edu.vn` (qua `session.fetch`) | Dùng để đọc bảng điểm/lịch mà không phải đăng nhập lại. Xoá khi **Đăng xuất UTH** (`clearStorageData` + `clearCache`). |
| **Dữ liệu học tập** (môn, đầu điểm, trọng số, điểm, hạn nộp, task, ghi chú, link bài, học kỳ) | `localStorage['dudu.snapshot.v1']` (origin `dudu://app`) → Chromium profile mặc định trong `userData` | Không gửi đi đâu; chỉ hiển thị trên máy | Có trong file **Xuất JSON**. Không mã hoá. |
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

**Nơi lưu chung:** `app.getPath('userData')` — trên Windows thường là `%APPDATA%\DuDu × UTH\` (tuỳ `--user-data-dir` nếu bạn tự truyền; đổi thư mục này tách mọi dữ liệu, kể cả tài khoản đã lưu, phiên, snapshot, vị trí widget). Snapshot nằm trong Chromium **Local Storage** của origin `dudu://app`; widget và dashboard dùng chung origin này nên thấy cùng một snapshot qua `localStorage` + `storage` event. Không có đồng bộ đám mây hay backend của dự án.

## 2. Tài khoản UTH & Windows DPAPI (tuỳ chọn)

**Khi nào lưu?** Chỉ khi trong **Cài đặt → Kết nối UTH → Tài khoản UTH** bạn nhập tài khoản/mật khẩu, **giữ tick “Ghi nhớ đăng nhập”** (mặc định bật) và bấm **Đăng nhập & đồng bộ** thành công. Bỏ tick → app gọi `clearUthAccount()` sau khi đăng nhập, không lưu mật khẩu. Đăng nhập bằng **Mở cửa sổ UTH** không lưu tài khoản. Nếu hệ điều hành không hỗ trợ `safeStorage`, app **không lưu** và báo rõ (vẫn đăng nhập được bằng cửa sổ UTH). Kết quả trả về có `saved`; Cài đặt chỉ báo “đã lưu mã hoá” khi file thực sự được lưu (`saved && hasSaved`).

**Đăng nhập bằng form luôn xoá phiên cũ trước:** mỗi lần bạn nhập tài khoản/mật khẩu (kể cả **Đổi tài khoản** khi phiên cũ còn hạn), app gọi `logoutUth()` (xoá storage + cache partition `persist:uth`) rồi mới POST tới `/login/index.php` để xác minh đúng cặp mới. Vì vậy nếu nhập sai mật khẩu, phiên cũ cũng mất — bạn cần đăng nhập lại. Chỉ sau khi xác minh OK app mới lưu (nếu tick Ghi nhớ).

**Lưu thế nào?**

- `electron/credentials.ts` gọi `safeStorage.encryptStringAsync(JSON.stringify({ version: 1, username, password, savedAt }))` rồi ghi `userData/uth-account.bin` (mode `0600`). Trên **Windows**, `safeStorage` dùng **DPAPI** — khoá gắn với tài khoản Windows của bạn; trên macOS là Keychain, Linux là libsecret (nếu có).
- **Không** ghi mật khẩu ra log, thông báo lỗi, file cấu hình, snapshot, JSON xuất hay URL. Form Cài đặt gửi `username`/`password` qua IPC tới main trong bộ nhớ; main dùng chúng để POST form login UTH rồi (nếu Ghi nhớ) mã hoá lưu file. Mật khẩu không được lưu trong `localStorage`/renderer.
- Khi cần tự đăng nhập lại, main `loadUthAccount()` giải mã **trong bộ nhớ main**, dùng một lần cho `POST https://courses.ut.edu.vn/login/index.php` (Moodle `logintoken`), rồi bỏ khỏi biến cục bộ. `getUthAccountHint()` chỉ trả `{ hasSaved, username }` cho Settings — không trả mật khẩu.
- File có thể được mã hoá lại nếu `safeStorage.decryptStringAsync` báo `shouldReEncrypt`. Lỗi giải mã → coi như chưa lưu (không crash).
- Khi bạn tick **Ghi nhớ**, app **tự đăng nhập lại** khi phiên UTH hết hạn (trong `syncWithAutoLogin`) và **tự đồng bộ nền mỗi 10 phút** + ~1,2 giây sau khi mở app.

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

**Snapshot** (`dudu.snapshot.v1`) gồm: `version`, `source` (`demo`/`uth`), `syncedAt`, `profile`, `courses` (kèm toàn bộ `assessments`), `tasks`, `studyLog`, `settings`, `warnings?`, `sync?` (metadata + `changes?`), `attention?` (id đã xử lý/hoãn). Đây là dữ liệu học tập **cá nhân** — không mã hoá, đọc được bằng bất kỳ công cụ nào đọc được thư mục `userData`.

**Xuất JSON** (`Cài đặt → Dữ liệu của bạn → Xuất JSON`): tải `JSON.stringify(snapshot, null, 2)` thành `dudu-hoc-tap-YYYY-MM-DD.json`. File gồm dữ liệu học tập/hồ sơ/cài đặt/dismissals/sync; **không gồm** `uth-account.bin`, mật khẩu, cookie/phiên UTH, kịch bản GPA (`dudu.planner.v1`), mốc nhắc (`dudu.notified.v1`) hay vị trí widget. File **không mã hoá** — ai có file đọc được toàn bộ nội dung; đừng đăng công khai/commit ảnh chụp hay JSON thật.

**Nhập JSON**: đọc file, kiểm tra `isSnapshot` (ngày hợp lệ, enum, cấu trúc `sync`/`attention`…), rồi **thay toàn bộ snapshot** hiện tại. Không kiểm tra “đây có phải dữ liệu của bạn không” — chỉ nhập file bạn tin cậy. Tên/chữ viết tắt trong file sẽ thay hồ sơ hiện tại (kể cả khi đã đọc từ UTH).

**“Khôi phục dữ liệu mẫu”** (Cài đặt): xoá `dudu.planner.v1` + `dudu.notified.v1`, thay snapshot bằng dữ liệu minh hoạ, và đặt `dudu.demoPinned.v1='1'` để **tạm dừng tự đồng bộ nền** (không tự ghi đè lại bằng UTH) cho tới khi bạn chủ động **Đồng bộ UTH** (đồng bộ tay thành công sẽ xoá cờ); **không** xoá `uth-account.bin`, phiên `persist:uth`, hay `island-window.json`. Cảnh báo trước khi làm. Muốn xoá tài khoản/phiên → **Đăng xuất UTH**.

**Dữ liệu demo:** là dữ liệu minh hoạ (không phải của ai); không nhắc deadline cho demo. App vẫn thử đồng bộ nền lúc mở/mỗi 10 phút để tìm phiên UTH sẵn có — nếu chưa đăng nhập, UTH trả trang login và app giữ im lặng, không thay dữ liệu demo; form đăng nhập không tự mở. Sau khi bạn bấm **Khôi phục dữ liệu mẫu**, cờ `dudu.demoPinned.v1` làm auto-sync **bỏ qua** (không gọi mạng) cho tới khi bạn bấm **Đồng bộ UTH**.

## 4. Mạng: app gọi đi đâu?

- **Chỉ `https://courses.ut.edu.vn`** — do `UTH_ORIGIN` trong `electron/uth.ts` quy định cho mọi `session.fetch`:
  - `GET /login/index.php`, `POST /login/index.php` (form login + `logintoken`; chỉ khi bạn bấm đăng nhập hoặc tự đăng nhập lại bằng tài khoản đã lưu);
  - `GET /my/courses.php` (danh sách môn + `sesskey`; cũng dùng kiểm tra phiên);
  - `POST /lib/ajax/service.php?...` (Moodle AJAX: khoá học, lịch/deadline — `core_course_get_enrolled_courses_by_timeline_classification`, `core_calendar_get_action_events_by_timesort`, fallback `core_calendar_get_calendar_upcoming_view`);
  - `GET /grade/report/user/index.php?id=…` (bảng điểm từng môn);
  - `GET /user/profile.php` (tên/chữ viết tắt — best-effort);
  - trang `/course/view.php?id=…` nếu cần fallback đọc link môn.
- **Cửa sổ đăng nhập UTH** (`Mở cửa sổ UTH`) là `BrowserWindow` tải `https://courses.ut.edu.vn/login/index.php` và các trang tiếp theo — giống một trình duyệt thu nhỏ. Nội dung/tài nguyên do Moodle của trường nhúng (CSS/JS/ảnh/CDN nếu có) do trường kiểm soát, không phải app gửi đi.
- **Không** gọi mạng khi đang xem dữ liệu, Tonight, Planner, Điểm số…; không quét nền. Các lần gọi mạng chỉ xảy ra khi: (a) bạn bấm Đăng nhập/Đồng bộ; (b) tự đồng bộ nền lúc mở app (~1,2 giây) và mỗi 10 phút khi app đang chạy; (c) tự đăng nhập lại nếu có tài khoản đã lưu; (d) mở cửa sổ UTH; (e) bạn bấm một liên kết ngoài (GitHub/Figma) → mở bằng **trình duyệt hệ thống**, app không tải nội dung đó.
- **Không kiểm tra cập nhật**, không gọi GitHub API/telemetry/CDN ngoài; font và icon được bundle sẵn trong app.
- `dudu:open-external` chỉ mở URL bắt đầu bằng `https://courses.ut.edu.vn/`. Liên kết ngoài khác (GitHub, Figma trong Cài đặt) đi qua `setWindowOpenHandler` của cửa sổ — luôn mở bằng trình duyệt hệ thống, không nhúng trong app.
- **Không bật** crash reporter hay upload log; không có endpoint nhận dữ liệu. Các tệp log Chromium (nếu có) nằm cục bộ trong `userData` và không được app gửi đi.

## 5. Xoá & kiểm soát dữ liệu — bảng nhanh

| Muốn xoá | Cách làm | Kết quả |
| --- | --- | --- |
| Tài khoản đã lưu + phiên UTH | **Cài đặt → Kết nối UTH → Đăng xuất UTH** | Xoá `uth-account.bin` + storage/cache `persist:uth`. Snapshot còn. Hết tự đăng nhập. |
| Chỉ tài khoản đã lưu (giữ phiên tới khi hết hạn) | Xoá `userData/uth-account.bin` khi app đã thoát, hoặc đăng nhập lại bỏ tick Ghi nhớ | Không còn tự đăng nhập; cookie phiên cũ có thể còn tới khi hết hạn/đăng xuất. |
| Chỉ phiên/cookie UTH | **Đăng xuất UTH** (app không có nút “xoá phiên, giữ tài khoản”) | Xoá cả tài khoản đã lưu; snapshot còn. |
| Dữ liệu học tập + cài đặt + dismissals | **Cài đặt → Khôi phục dữ liệu mẫu** (hoặc xoá `dudu.snapshot.v1` trong Local Storage khi app thoát) | Snapshot về dữ liệu minh hoạ; kịch bản GPA + mốc nhắc bị xoá; tài khoản/phiên/vị trí widget còn. |
| Kịch bản GPA | “Khôi phục dữ liệu mẫu” hoặc xoá `dudu.planner.v1` | Về mặc định. |
| Mốc nhắc deadline | “Khôi phục dữ liệu mẫu” hoặc xoá `dudu.notified.v1` | Có thể nhắc lại các việc trong 12 giờ tới. |
| Cờ tạm dừng tự đồng bộ sau khôi phục mẫu | Bấm **Đồng bộ UTH** thành công, hoặc xoá `dudu.demoPinned.v1` | Auto-sync chạy lại bình thường (có thể ghi đè dữ liệu demo bằng UTH nếu còn phiên). |
| Vị trí widget | Tray → **Đưa widget về bên trái màn hình** hoặc xoá `island-window.json` khi app thoát | Về mặc định sát trái, giữa dọc. |
| **Tất cả** dữ liệu app | Thoát app → xoá thư mục `userData` (`%APPDATA%\DuDu × UTH\`) hoặc gỡ cài đặt + xoá dữ liệu | Mất snapshot, tài khoản, phiên, kịch bản, vị trí. **Xuất JSON trước nếu cần giữ.** |
| Dữ liệu phía UTH | Không do app quản lý | App chỉ đọc; không sửa/xoá điểm, không đăng xuất mọi thiết bị, không xoá tài khoản UTH. |

> **Lưu ý:** **Đăng xuất UTH không xoá snapshot** — dữ liệu học tập đã đồng bộ vẫn còn trên máy và vẫn hiển thị (cờ `source: 'uth'`). Nếu muốn bỏ cả dữ liệu học tập, dùng **Khôi phục dữ liệu mẫu** hoặc xoá `userData`. Sau khi Đăng xuất, app có thể vẫn nhắc deadline cũ tới lần đồng bộ kế tiếp cho tới khi snapshot được thay/khôi phục mẫu.

## 6. Bảo mật kỹ thuật (tóm tắt)

- **Renderer cô lập:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; chỉ `preload.cjs` phơi bày `window.dudu` với danh sách hàm cố định (không expose `ipcRenderer` thô, không `fs`, không `shell`); cửa sổ đăng nhập UTH **không** preload/Node.
- **IPC có kiểm tra:** main kiểm tra tham số (vd `openExternal` chỉ `https://courses.ut.edu.vn/`); `dudu:uth:sync` gộp lời gọi qua `syncInFlight`; `login-password` validate rỗng.
- **CSP:** `index.html` và `island.html` khoá `script-src 'self'`, `connect-src` chỉ self (widget) / self+ws (dev), `base-uri 'none'`, `form-action 'none'`; không `eval`/inline script. `style-src 'unsafe-inline'` chỉ để React đặt style động.
- **Protocol riêng:** `dudu://app` chỉ phục vụ file trong `dist/` (chặn path traversal); `will-navigate` chặn điều hướng ngoài, mở link http(s) qua trình duyệt hệ thống.
- **File tài khoản:** mã hoá bằng OS (`safeStorage`), mode `0600`, không log/không snapshot; xoá khi Đăng xuất/bỏ Ghi nhớ; `loadUthAccount` không ném lỗi chi tiết ra UI.
- **Snapshot & JSON xuất:** **không mã hoá** — bảo vệ bằng quyền tài khoản Windows trên `userData`; khi chia sẻ file/ảnh, hãy tự kiểm tra nội dung.
- **Giới hạn còn lại:** app không chống được malware/keylogger/người dùng chung phiên Windows; mật khẩu có thể nằm trong bộ nhớ tiến trình khi đang đăng nhập; thông báo desktop hiện nội dung việc trên màn hình khoá (tuỳ cài đặt Windows); dữ liệu UTH đọc về có thể chứa thông tin cá nhân khác (tên, mã lớp, giảng viên, ghi chú) — hãy cẩn thận khi xuất JSON/chụp màn hình chia sẻ.
- **Phụ thuộc UTH:** app đọc HTML/AJAX của Moodle UTH; nếu trường đổi cấu trúc/SSO, app có thể lỗi và giữ dữ liệu cũ. Đây là dự án cá nhân, **không liên kết chính thức** với UTH.

## 7. Trẻ em, thay đổi, liên hệ

- Công cụ hướng tới sinh viên UTH; không cố ý thu thập dữ liệu trẻ em, không có đăng ký tài khoản riêng, không bán dữ liệu.
- Chính sách này là tài liệu kỹ thuật của repo mã nguồn mở; nếu hành vi lưu trữ/đọc dữ liệu thay đổi, tài liệu + `ARCHITECTURE.md` sẽ được cập nhật cùng mã nguồn. Kiểm tra `git log`/`package.json` để biết phiên bản bạn đang chạy.
- Câu hỏi/báo lỗi về dữ liệu: mở issue tại [github.com/ThanhTu149/UTH_DuDu_XueXi/issues](https://github.com/ThanhTu149/UTH_DuDu_XueXi/issues) — **không dán** mật khẩu, cookie, `uth-account.bin`, ảnh/JSON có dữ liệu thật.

**Tài liệu liên quan:** [README](../README.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN_NOTES_V2](./design/DESIGN_NOTES_V2.md).
