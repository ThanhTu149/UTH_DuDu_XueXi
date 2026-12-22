# Quyền riêng tư & bảo mật — DuDu x UTH

> **Tóm tắt:** DuDu x UTH là ứng dụng desktop **local-first**. Snapshot học tập, kịch bản GPA, mốc nhắc và phiên đăng nhập UTH chỉ nằm trong thư mục dữ liệu ứng dụng trên máy bạn. Không có máy chủ của dự án, không tài khoản riêng, không analytics, không quảng cáo; app không gửi dữ liệu của bạn cho tác giả hay bên thứ ba. App **không đọc/lưu mật khẩu**, nhưng **có giữ phiên đăng nhập UTH** (cookie do Chromium quản lý trong partition `persist:uth`) để lần sau không phải đăng nhập lại — và có nút **Đăng xuất UTH** để xoá phiên. Dữ liệu **không được mã hoá** khi lưu.
>
> Áp dụng cho mã nguồn v0.1.0 (tháng 12/2026), bản Electron cho Windows x64 và bản web xem thử đi kèm.

## 1. Cam kết ngắn gọn

- **Không có backend của dự án.** Không API nào nhận dữ liệu của bạn, không cơ sở dữ liệu máy chủ, không tài khoản DuDu.
- **Không analytics, không telemetry, không quảng cáo, không bên thứ ba.** Không nhúng script/font/ảnh từ CDN; font và icon nằm trong bundle local. App không tự kiểm tra cập nhật.
- **Không đọc/lưu mật khẩu.** Bạn đăng nhập trong cửa sổ UTH; app không đọc, không ghi, không gửi mật khẩu.
- **Chỉ nói chuyện với UTH.** Mạng chỉ dùng cho `courses.ut.edu.vn`: cửa sổ đăng nhập và các request đọc dữ liệu khi bạn bấm **Đăng nhập UTH / Đồng bộ UTH** (hoặc app tự đồng bộ ngay sau khi đăng nhập thành công). Không quét nền.
- **Phiên UTH được giữ có chủ đích** trong partition `persist:uth` (cookie/phiên do Chromium quản lý). Có nút **Đăng xuất UTH** để xoá; xem mục 6 và 10.
- **Renderer được cô lập:** `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, preload whitelist, CSP, chặn điều hướng ra ngoài app.
- **Dữ liệu không mã hoá:** bảo vệ dựa vào tài khoản Windows và thư mục dữ liệu Electron. Máy dùng chung cần chú ý; xem mục 9.

## 2. Dữ liệu được xử lý

| Dữ liệu | Nguồn | Mục đích | Lưu ở đâu |
| --- | --- | --- | --- |
| Hồ sơ: tên, chữ viết tắt, học kỳ, trường, mục tiêu tín chỉ | Dữ liệu minh hoạ hoặc JSON bạn nhập; khi đồng bộ **chỉ** cập nhật học kỳ/trường (không đọc tên từ UTH; không có UI đổi tên) | Hiển thị lời chào, hồ sơ, học kỳ | `Snapshot.profile` → `localStorage['dudu.snapshot.v1']` |
| Môn học: tên, mã lớp, tín chỉ (ước tính), tiến độ, điểm hiện tại | Danh sách môn + báo cáo điểm UTH (hoặc dữ liệu mẫu) | Hiển thị môn, tính GPA, kế hoạch kéo điểm | `Snapshot.courses` |
| Đầu điểm: tên, loại, trọng số, điểm, trạng thái, hạn nộp, ghi chú | Báo cáo người dùng UTH + lịch UTH (hoặc mẫu) | Bảng điểm, radar, ưu tiên, cảnh báo | `Snapshot.courses[].assessments` |
| Deadline/lịch: tên, thời hạn, môn, mô tả | Lịch UTH và việc bạn tự thêm | Lịch & deadline, nhắc việc | `Snapshot.tasks` |
| Nhật ký học: ngày, số phút | Nút **+ Ghi 25 phút** (hoặc dữ liệu mẫu) | Nhịp học tuần, chuỗi ngày | `Snapshot.studyLog` |
| Cài đặt: GPA mục tiêu, giờ học/tuần, ngưỡng cảnh báo, bật/tắt nhắc | Bạn nhập trong Cài đặt / Planner | Cá nhân hoá tính toán, nhắc việc | `Snapshot.settings` |
| Kịch bản GPA: mục tiêu, điểm dự kiến từng môn, thời điểm lưu | Bạn kéo thanh trượt trong Planner | Mô phỏng GPA | `localStorage['dudu.planner.v1']` (riêng) |
| Mốc đã nhắc: id việc + thời điểm nhắc | Renderer của widget tự ghi khi gửi thông báo | Tránh nhắc trùng trong 12 giờ | `localStorage['dudu.notified.v1']` |
| Vị trí widget: `x` (đỉnh trái) + `centerY` (tâm dọc) | Bạn kéo widget | Mở lại đúng chỗ bạn đã đặt | `island-window.json` trong thư mục dữ liệu Electron |
| `sesskey` của phiên Moodle | HTML `/my/courses.php` lúc đồng bộ | Gọi Moodle AJAX hợp lệ | **Không lưu** — chỉ trong bộ nhớ main process của lần đồng bộ |
| Phiên đăng nhập UTH (cookie, cache) | Cửa sổ đăng nhập UTH / request tới UTH | Để không phải đăng nhập lại; dùng chung cho `session.fetch` | Partition `persist:uth` trong thư mục dữ liệu Electron — **không** nằm trong snapshot/JSON |
| File JSON xuất ra | Bạn bấm **Xuất JSON** | Backup / chuyển máy | File tải về máy bạn (không do app quản lý) |

**Không thu thập:** mật khẩu, lịch sử duyệt web, vị trí, địa chỉ IP (dự án không có server), danh bạ, dữ liệu thiết bị, số điện thoại, thông tin thanh toán, hay nội dung các trang web khác. Không có cookie nào ngoài phiên UTH trong partition riêng của app.

> **Dữ liệu minh hoạ:** ảnh chụp, bộ lọc demo và các con số mặc định (Lê Thanh Tú, 6 môn, GPA 8.4…) là **minh hoạ**, không phải bảng điểm thật. Khi bạn đồng bộ thật, dữ liệu mẫu được thay bằng dữ liệu UTH, nhưng **hồ sơ tên/chữ viết tắt vẫn giữ từ snapshot** (mặc định là “Lê Thanh Tú”, hoặc từ JSON bạn nhập) — app không đọc tên từ UTH và **không có UI đổi tên**. Người dùng tài khoản khác muốn tên đúng cần sửa `profile.name`/`profile.initials` trong JSON trước khi nhập.

## 3. Nơi lưu trữ & thời hạn

| Dữ liệu | Nơi lưu | Thời hạn |
| --- | --- | --- |
| `dudu.snapshot.v1` | `localStorage` của origin `dudu://app` (trong app) → nằm trong thư mục dữ liệu Electron | Tới khi ghi đè / khôi phục mẫu / xoá dữ liệu app |
| `dudu.planner.v1` | cùng `localStorage` | Tới khi lưu kịch bản khác, “Khôi phục dữ liệu mẫu” hoặc xoá dữ liệu app |
| `dudu.notified.v1` | cùng `localStorage` | Tới khi xoá dữ liệu app / xoá khóa (không tự dọn mốc cũ) |
| `island-window.json` | `userData` của Electron (cùng thư mục, file riêng ngoài `localStorage`) | Tới khi kéo vị trí khác, xoá file hoặc xoá dữ liệu app |
| Phiên UTH (cookie, cache) | partition `persist:uth` trong thư mục dữ liệu Electron | Tới khi **Đăng xuất UTH** hoặc xoá dữ liệu app |
| File `dudu-hoc-tap-YYYY-MM-DD.json` | Thư mục Downloads do trình duyệt/Electron quản lý | Do bạn quyết định |

- **Thư mục dữ liệu Electron** trên Windows mặc định là `%APPDATA%\DuDu x UTH` (`app.getPath('userData')`). Đây là nơi Chromium/Electron lưu `localStorage`, partition `persist:uth` và file `island-window.json`. Nếu chạy app với `--user-data-dir=<thư mục>`, toàn bộ các dữ liệu này (kể cả vị trí widget) chuyển theo thư mục đó. App không ghi snapshot vào thư mục cài đặt.
- **Bản web xem thử** (`npm run dev` / `npm run preview`): dùng `localStorage` của origin dev/preview (ví dụ `http://127.0.0.1:5174`) — kho riêng, không chia sẻ với app Electron. Đổi cổng/origin → kho khác.
- **Không đồng bộ đám mây:** app không dùng tài khoản Google/OneDrive của bạn để lưu; nhưng nếu thư mục `%APPDATA%` hoặc Downloads của bạn được sao lưu/đồng bộ bởi phần mềm khác (OneDrive, backup Windows…), dữ liệu có thể nằm trong bản sao lưu đó — do bạn/công cụ hệ thống quyết định.
- **Không có đồng bộ nhiều máy:** muốn chuyển máy, hãy **Xuất JSON** rồi **Nhập JSON** ở máy mới (không mang theo phiên UTH và kịch bản GPA).
- **Dữ liệu bị mất** nếu bạn xoá profile Windows, xoá thư mục dữ liệu app, hoặc (với bản portable) xoá thư mục app. Hãy xuất JSON định kỳ nếu quan trọng.

## 4. Mạng & dữ liệu ra ngoài

### 4.1 Các request duy nhất

Chỉ tới `https://courses.ut.edu.vn`, thực hiện từ **main process** bằng session `persist:uth`:

| Request | Mục đích |
| --- | --- |
| Cửa sổ đăng nhập mở `https://courses.ut.edu.vn/login/index.php` | Để bạn đăng nhập; cửa sổ tự đóng khi phát hiện đã đăng nhập |
| `GET /my/courses.php` | Kiểm tra đăng nhập, lấy `sesskey`, fallback danh sách môn |
| `POST /lib/ajax/service.php?sesskey=…&info=…` với `core_course_get_enrolled_courses_by_timeline_classification` | Danh sách môn đang học (`inprogress`), có thể thử `all` |
| `POST /lib/ajax/service.php?sesskey=…&info=…` với `core_calendar_get_action_events_by_timesort` / `core_calendar_get_calendar_upcoming_view` | Sự kiện lịch/deadline |
| `GET /grade/report/user/index.php?id=<courseId>` | Bảng điểm từng môn |
| `GET /course/view.php?id=…` (nếu người dùng mở) | Link môn trong dữ liệu — chỉ mở khi bạn bấm liên kết; app không tự tải |

- **Chỉ đọc:** các request đọc dữ liệu là `GET` trang và AJAX đọc; app **không** nộp bài, không sửa điểm, không ghi dữ liệu lên UTH, không đăng nhập hộ.
- **Không quét nền:** ngoài lúc đăng nhập/đồng bộ, app không gọi mạng. Nhắc deadline chỉ đọc dữ liệu đã lưu trong máy. Không có request kiểm tra cập nhật.
- **Cửa sổ đăng nhập** là một `BrowserWindow` mở trang UTH thật: trang UTH có thể tự tải tài nguyên của trường hoặc bên thứ ba mà UTH nhúng (như khi bạn mở UTH bằng trình duyệt). App không kiểm soát nội dung đó; chính sách của UTH áp dụng cho trang của trường. Cửa sổ này sandbox, không preload, không Node.
- **Liên kết ngoài** (GitHub, Figma): chỉ mở trong trình duyệt hệ thống khi bạn bấm (`shell.openExternal`), không nhúng iframe/script từ các trang đó.
- **Không gửi dữ liệu tới tác giả hay bên thứ ba nào khác.**

## 5. Quyền & phạm vi truy cập

Đây là ứng dụng desktop, không phải trình duyệt hay tiện ích mở rộng: không có khái niệm quyền theo host.

- App chạy với quyền người dùng Windows của bạn; main process dùng Node (đọc file bundle trong `dist/`, ghi dữ liệu vào thư mục userData, mở thư mục Downloads khi bạn xuất JSON).
- **Không quét ổ đĩa, không đọc tài liệu/danh bạ/trình duyệt khác, không cài service, không đăng ký tự khởi động cùng Windows.**
- **Renderer bị cô lập:** `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`; chỉ các hàm trong `preload.ts` được phơi qua `window.dudu` (nhóm `island`, `uth`, `notify`, `onCommand`). Không có `require`/`fs` trong trang.
- **Cửa sổ đăng nhập UTH** không có preload/Node; không có cầu nối từ trang UTH vào app.
- **Điều hướng bị chặn:** widget/dashboard chỉ được ở `dudu://app/...`; mọi URL `http(s)` khác mở bằng trình duyệt hệ thống; protocol `dudu://` chỉ phục vụ file trong `dist/`, chặn path traversal.
- **CSP trong HTML:** dashboard và widget đều có `Content-Security-Policy` với `script-src 'self'` (không inline/eval, không script từ xa), `base-uri 'none'`; dashboard thêm `form-action 'none'`. (Chi tiết ở `docs/ARCHITECTURE.md` mục 3.3.)
- **Không chạy nền sau khi thoát:** thoát app là hết tiến trình; không còn nhắc deadline hay đồng bộ cho tới lần mở sau.

## 6. Đăng nhập UTH & phiên đăng nhập

1. Khi bạn bấm **Đăng nhập UTH**, app mở một cửa sổ tại `https://courses.ut.edu.vn/login/index.php` dùng partition `persist:uth`.
2. Bạn nhập tài khoản/mật khẩu **trong trang UTH** (hoặc qua SSO của trường). App không can thiệp form, không đọc giá trị mật khẩu, không ghi log mật khẩu.
3. Khi trang rời khỏi `/login`, main gọi `checkUthAuth()` (`GET /my/courses.php`) để xác nhận đã đăng nhập; nếu đúng → cửa sổ tự đóng và app tự đồng bộ.
4. **Phiên (cookie) do Chromium quản lý** trong partition `persist:uth` và được giữ trên đĩa để lần mở app sau dùng tiếp. App không đọc giá trị cookie; nó chỉ dùng `session.fetch` với `credentials: 'include'` để trình duyệt tự gửi phiên tới `courses.ut.edu.vn`.
5. `sesskey` đọc từ HTML `/my/courses.php` chỉ nằm trong bộ nhớ main process cho các request AJAX của lần đồng bộ; không ghi vào snapshot/JSON.
6. **Đăng xuất UTH** (Cài đặt → Kết nối UTH → Đăng xuất UTH) gọi `session.clearStorageData()` + `clearCache()` trên partition `persist:uth`: xoá cookie/cache phiên UTH khỏi app. **Không** xoá snapshot điểm, kịch bản GPA hay mốc nhắc. Sau đó cần đăng nhập lại để đồng bộ tiếp.
7. Nếu bạn dùng chung máy: **Đăng xuất UTH** trước khi rời đi, hoặc xoá thư mục dữ liệu app (mục 10 — sẽ xoá cả snapshot, hãy xuất JSON trước).

> Lưu ý: phiên UTH lưu trên đĩa nghĩa là ai truy cập được tài khoản Windows của bạn (hoặc thư mục userData) có thể mở app và thấy dữ liệu/phiên đăng nhập của bạn. Đây là đánh đổi của tính năng “nhớ đăng nhập”; hãy khoá máy khi rời đi.

## 7. Chia sẻ dữ liệu

- **Không chia sẻ với tác giả hay bên thứ ba.** Không có server nhận dữ liệu, nên không có chuyện gửi ngầm để “cải thiện sản phẩm”.
- **Xuất JSON là hành động chủ động của bạn.** File chứa toàn bộ snapshot: họ tên, tên môn, điểm, deadline, nhật ký học, cài đặt. File **không mã hoá** — đừng đưa lên nơi công khai hoặc gửi cho người bạn không tin.
- **Nhập JSON** từ nguồn khác: file được kiểm tra sâu (`isSnapshot`) trước khi thay snapshot; vẫn chỉ nhập file bạn tạo/tin tưởng (xem mục 9).
- **Ảnh chụp trong repo dùng dữ liệu minh hoạ**, không phải bảng điểm thật. Nếu bạn chụp ảnh màn hình có dữ liệu đồng bộ thật để chia sẻ, hãy che tên/điểm/deadline.
- **Không bán dữ liệu, không quảng cáo, không tracker.**

## 8. Mã hoá & giới hạn bảo vệ

- **Không mã hoá khi lưu.** Snapshot, kịch bản GPA, mốc nhắc và vị trí widget là JSON đọc được trong profile Electron; file xuất JSON cũng vậy. Bảo vệ dựa vào tài khoản Windows + quyền thư mục userData.
- **Phiên UTH** do Chromium/Electron quản lý trong partition riêng; mức bảo vệ của cookie theo cơ chế lưu trữ của Chromium/Electron và tài khoản Windows. App không tự mã hoá thêm.
- **Không có mã hoá đầu cuối, không có mật khẩu mở khoá.** Đừng dùng DuDu làm nơi lưu bảng điểm chính thức hay thay thế cổng thông tin của trường.
- **Ai dùng chung tài khoản Windows có thể xem dữ liệu**: mở app, xem `localStorage` qua DevTools hoặc đọc thư mục userData. Hãy khoá máy khi rời đi; trên máy dùng chung, hãy đăng xuất UTH, xuất JSON rồi xoá dữ liệu app trước khi bàn giao.
- **Sao lưu:** dữ liệu nằm một chỗ trên máy; mất profile/thư mục dữ liệu có thể mất. Hãy **Xuất JSON** định kỳ nếu quan trọng.

## 9. Rủi ro & cách giảm thiểu

| Rủi ro | Mức độ | Giảm thiểu / hiện trạng |
| --- | --- | --- |
| Máy hoặc tài khoản Windows bị truy cập | Trung bình | Dữ liệu không mã hoá; dùng mật khẩu Windows, khoá máy, không dùng chung profile. Đăng xuất UTH + xoá userData trước khi bàn giao. |
| File JSON xuất bị chia sẻ nhầm | Trung bình | File chứa toàn bộ snapshot (kể cả tên, điểm, nhật ký); không đăng công khai. Chỉ import file từ nguồn tin cậy. |
| Nhập file JSON độc hại | Thấp | `isSnapshot` kiểm tra sâu cấu trúc (enum, kiểu, khoảng giá trị, **ngày hợp lệ** cho `syncedAt`/`dueAt`/`gradedAt`/`lastActivityAt` và `YYYY-MM-DD` cho nhật ký); text hiển thị qua React (tự escape); không `eval`, không render HTML thô; CSP chặn script ngoài; `ErrorBoundary` bắt lỗi render. Vẫn không thay thế được việc chỉ dùng file tin cậy. |
| XSS từ dữ liệu UTH | Thấp | Dữ liệu UTH chỉ được hiển thị như text trong JSX (React escape mặc định); không dùng `dangerouslySetInnerHTML`; không render HTML từ tên môn/đầu điểm; CSP `script-src 'self'`. |
| Trang UTH trong cửa sổ đăng nhập bị can thiệp | Thấp | Cửa sổ sandbox, không preload, không Node, không cầu nối vào app; dữ liệu chỉ lấy qua `session.fetch` + parser thuần; không chạy script của UTH trong dashboard/widget. |
| Path traversal qua `dudu://` | Thấp | `path.normalize` rồi kiểm tra bắt đầu bằng `distDir + path.sep`; ngoài phạm vi → 403; chỉ phục vụ `dist/`. |
| Điều hướng/link độc hại | Thấp | `will-navigate` + `setWindowOpenHandler` chặn mọi URL ngoài `dudu://app`; `http(s)` mở bằng trình duyệt hệ thống, không mở trong app. |
| Bên thứ ba cài bản build sửa đổi | Trung bình | Chỉ tải/chạy từ repo này (`npm install` → `npm start`, hoặc `npm run package:win`); đọc mã nguồn `electron/`; đừng chạy bản build lạ. |
| UTH đổi giao diện → đọc sai/thiếu | Trung bình | Parser kiểm tra cấu trúc cột, trả cảnh báo thay vì đoán bừa; không ghi đè nếu không đọc được đầu điểm nào; luôn đối chiếu bảng điểm gốc sau lần đồng bộ đầu. |
| Gửi quá nhiều request tới UTH | Thấp | Chỉ khi bạn bấm đăng nhập/đồng bộ; gọi tuần tự từng môn (1 trang báo cáo + tối đa 2 AJAX lịch + 1–2 AJAX danh sách môn); không quét nền, không tự động lặp. |
| Mất dữ liệu khi xoá profile/gỡ app | Trung bình | Xuất JSON backup định kỳ; hiểu rằng đây là kho cục bộ một máy. |
| Thông báo bị lộ nội dung trên màn hình khoá | Thấp | Nội dung thông báo gồm tên môn + tên việc; tránh dùng máy công cộng nếu không muốn lộ; tắt “Nhắc deadline” nếu cần. |
| Phụ thuộc Electron/Chromium lỗi thời | Thấp–Trung bình | Không có auto-update; cập nhật `electron`/dependency định kỳ và build lại; theo dõi bản vá Electron. |

### Những gì app **không** làm

- Không đọc/ghi mật khẩu, không gửi mật khẩu đi đâu.
- Không đọc cookie của trình duyệt khác; chỉ phiên UTH trong partition `persist:uth` của chính app.
- Không theo dõi hành vi, không gửi thông tin thiết bị, không dùng fingerprinting.
- Không tự động đăng nhập, không vượt qua xác thực, không ghi dữ liệu lên UTH.
- Không hoạt động trên trang web ngoài `courses.ut.edu.vn`.
- Không dùng thư viện phân tích, quảng cáo hay mạng xã hội.
- Không tự bật cùng Windows, không cài driver/service, không sửa registry ngoài các khóa Chromium của Electron trong userData.

## 10. Xoá & kiểm soát dữ liệu

Không có dữ liệu nào trên máy chủ để xoá. Trên máy bạn:

| Muốn xoá gì | Cách làm |
| --- | --- |
| Thay snapshot bằng dữ liệu mẫu | **Cài đặt → Dữ liệu của bạn → Khôi phục dữ liệu mẫu** (có xác nhận): thay snapshot bằng demo, **xoá kịch bản GPA** và **mốc nhắc** đã lưu; không xoá phiên UTH, không xoá vị trí widget |
| Xoá phiên đăng nhập UTH (giữ snapshot) | **Cài đặt → Kết nối UTH → Đăng xuất UTH** |
| Xoá toàn bộ dữ liệu của app | Thoát app → xoá thư mục dữ liệu Electron: trên Windows mặc định `%APPDATA%\DuDu x UTH` (gồm snapshot, kịch bản GPA, mốc nhắc, vị trí widget, phiên UTH, cache) |
| Xoá riêng kịch bản GPA | **Khôi phục dữ liệu mẫu**, hoặc DevTools của dashboard → Console: `localStorage.removeItem('dudu.planner.v1')` |
| Xoá riêng mốc nhắc | DevTools Console: `localStorage.removeItem('dudu.notified.v1')` |
| Đặt lại vị trí widget | Menu khay → **Đưa widget về bên trái màn hình** (ghi đè `island-window.json` bằng vị trí mặc định); hoặc thoát app → xoá `island-window.json` trong thư mục dữ liệu Electron → mở lại app |
| Xoá riêng snapshot (giữ kịch bản/mốc nhắc) | DevTools Console: `localStorage.removeItem('dudu.snapshot.v1')` rồi khởi động lại app (app quay về dữ liệu mẫu) |
| Xoá dữ liệu bản web xem thử | DevTools → Application → Local Storage → xoá các khóa `dudu.*` của origin dev/preview |
| Xoá file đã xuất | Xoá `dudu-hoc-tap-*.json` trong thư mục Downloads |
| Gỡ ứng dụng | Bản portable: xoá thư mục `release/DuDu x UTH-win32-x64/` (hoặc thư mục đã giải nén). Chạy từ source: xoá thư mục repo sau khi `npm install` (hoặc giữ lại). Nhớ xoá thêm thư mục dữ liệu Electron nếu muốn sạch hoàn toàn. |

**Trước khi xoá**, hãy **Xuất JSON** nếu muốn giữ snapshot. Lưu ý: nhập lại JSON chỉ khôi phục snapshot, không khôi phục kịch bản GPA, mốc nhắc hay phiên UTH.

## 11. Trẻ vị thành niên & người dùng khác

- App dành cho sinh viên UTH tự nguyện sử dụng với tài khoản của chính mình. Không dùng để thu thập dữ liệu của người khác.
- Dữ liệu minh hoạ trong repo dùng tên “Lê Thanh Tú” và điểm mẫu; không phải dữ liệu của người khác.
- Khi đăng ảnh/JSON lên issue, hãy dùng dữ liệu minh hoạ hoặc che thông tin cá nhân — **không đính kèm file JSON thật, ảnh có tên/điểm, hay cookie/phiên UTH**.

## 12. Thay đổi chính sách & liên hệ

- Chính sách này mô tả đúng mã nguồn v0.1.0. Nếu hành vi dữ liệu thay đổi (thêm backend, analytics, quyền hệ thống, gửi dữ liệu ra ngoài, bỏ `persist:uth`…), thay đổi phải được cập nhật trong file này và `README.md` trước khi phát hành.
- Phát hiện lỗ hổng hoặc sai lệch giữa chính sách và mã nguồn: mở issue tại [github.com/ThanhTu149/UTH_DuDu_XueXi](https://github.com/ThanhTu149/UTH_DuDu_XueXi) (không đính kèm dữ liệu cá nhân thật). Với lỗ hổng nhạy cảm, hãy liên hệ tác giả qua GitHub trước khi công bố.
- Chính sách này **không phải** tư vấn pháp lý; yêu cầu về dữ liệu cá nhân theo quy định của trường/địa phương do người dùng tự đánh giá.

> **Miễn trừ:** DuDu x UTH là dự án học tập cá nhân, **không liên kết chính thức** với Trường Đại học Giao thông Vận tải TP.HCM (UTH). Hãy dùng tài khoản của chính bạn, tôn trọng quy định của nhà trường và không lạm dụng việc đọc dữ liệu UTH.

Xem thêm: [README](../README.md) · [Kiến trúc](./ARCHITECTURE.md).
