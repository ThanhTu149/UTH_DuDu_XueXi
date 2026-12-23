# DuDu × UTH · Learning Hub v3

Trang mới gồm **23 frame chỉnh sửa được**, trong đó có bốn widget xuất riêng, ba màn mobile và bảng trạng thái. Các ảnh PNG 1× dùng đúng kích thước frame. Các màn dùng mốc minh hoạ **21:44, thứ Ba 22/12/2026**, Tú, học kỳ I 2026–2027. [Trang Figma](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=41-105)

Demo trong repo xác nhận sáu môn: Kinh tế chính trị Mác – Lênin, Mạch điện tử, Giải tích 2, Vật lý đại cương, Lập trình web và Tiếng Anh B1. Hai môn còn lại trong phạm vi tám môn được đánh dấu **chờ đối chiếu**, chưa gán tên, tín chỉ hay điểm. Điểm TB 8.4/10, mục tiêu 8.2, 18/24 tín chỉ, 6g40/8g tuần và chuỗi 3 ngày là số liệu mẫu kế thừa. Học liệu, nội dung diễn đàn, dung lượng và trạng thái đồng bộ là fixture thiết kế. Thẻ ôn nhanh lấy ví dụ từ ghi chú cá nhân.

## Kiến trúc thông tin và luồng chính

- **Bàn học hôm nay** dẫn tới việc gần hạn, học liệu đang đọc và kế hoạch **Tối nay học gì?** từ v2.1. **Học liệu** và **Bài tập** có danh sách toàn kỳ và panel chi tiết. Từ môn học, Thư viện giữ section, các tab còn lại dùng danh sách đã lọc theo môn.
- **Ôn tập & Quiz** đặt lịch quiz UTH cạnh ôn nhanh cá nhân. **Ghi chú** mở cạnh học liệu, cho phép tạo thẻ từ vùng chọn. **Tập trung** có timer riêng, widget phản chiếu cùng phiên, nhật ký nhận phút thực tế khi xác nhận kết thúc.
- **Thông báo & Diễn đàn** đọc bản đã đồng bộ và mở thread gốc để phản hồi. **Lịch & deadline**, **Bảng điểm** và **Hồ sơ** bổ sung tra cứu theo thời gian, trọng số môn và dữ liệu hồ sơ. **Ctrl K** tìm trong dữ liệu trên thiết bị. **Trung tâm đồng bộ** thuộc Cài đặt / Học liệu UTH, theo dõi tiến độ và lỗi theo nguồn.

Giữ nền giấy `#F6F4ED`, thẻ trắng, viền `#E5E8DF`, xanh rừng `#123D32`, xanh nút `#07594B`, lime `#DDF0AF` và mint `#E4F3E8`. Avatar Tú và logo UTH dùng asset của v2. Dùng Be Vietnam Pro, tiêu đề trang desktop 34 ExtraBold, tiêu đề khối 20, body 12–14, lưới khoảng cách 8, bo thẻ 20 và nút 11–12. Mục tương tác có vùng nhận bấm ít nhất 40 px desktop, 44 px mobile. Màu trạng thái đi cùng nhãn chữ. Trên mobile, danh sách và panel chi tiết xếp dọc hoặc mở bằng sheet, giữ tiêu chí lọc khi quay lại.

## Danh mục frame

| Frame Figma | Node ID | Kích thước | PNG 1× |
| --- | --- | --- | --- |
| [01 · Tổng quan v3 — Bàn học hôm nay](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=43-338) | `43:338` | 1440 × 1120 | [01-tong-quan-v3.png](./figma/v3/01-tong-quan-v3.png) |
| [02 · Học liệu — Thư viện](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=41-106) | `41:106` | 1440 × 1120 | [02-hoc-lieu-v3.png](./figma/v3/02-hoc-lieu-v3.png) |
| [03 · Chi tiết môn — Học liệu](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=42-105) | `42:105` | 1440 × 1120 | [03-chi-tiet-mon-v3.png](./figma/v3/03-chi-tiet-mon-v3.png) |
| [04 · Bài tập — Hạn nộp và chi tiết](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=41-408) | `41:408` | 1440 × 1120 | [04-bai-tap-v3.png](./figma/v3/04-bai-tap-v3.png) |
| [05 · Ôn tập & Quiz — Ôn nhanh](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=42-359) | `42:359` | 1440 × 1120 | [05-on-tap-quiz-v3.png](./figma/v3/05-on-tap-quiz-v3.png) |
| [05B · Ôn nhanh — Kết quả phiên](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=42-628) | `42:628` | 1440 × 1120 | [05b-ket-qua-on-v3.png](./figma/v3/05b-ket-qua-on-v3.png) |
| [06 · Ghi chú — Soạn và tạo thẻ](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=42-880) | `42:880` | 1440 × 1120 | [06-ghi-chu-v3.png](./figma/v3/06-ghi-chu-v3.png) |
| [07 · Tập trung — Phiên học](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=41-730) | `41:730` | 1440 × 1120 | [07-tap-trung-v3.png](./figma/v3/07-tap-trung-v3.png) |
| [08 · Thông báo & Diễn đàn — Inbox](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=42-1168) | `42:1168` | 1440 × 1120 | [08-thong-bao-dien-dan-v3.png](./figma/v3/08-thong-bao-dien-dan-v3.png) |
| [09 · Tìm kiếm toàn cục — Ctrl K](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=43-616) | `43:616` | 1440 × 1120 | [09-tim-kiem-v3.png](./figma/v3/09-tim-kiem-v3.png) |
| [10 · Trung tâm đồng bộ — Học liệu UTH](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=43-105) | `43:105` | 1440 × 1120 | [10-trung-tam-dong-bo-v3.png](./figma/v3/10-trung-tam-dong-bo-v3.png) |
| [11 · Widget v3 — Bốn trạng thái](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-105) | `44:105` | 1820 × 632 | [11-widget-v3.png](./figma/v3/11-widget-v3.png) |
| [11A · Widget — Việc tiếp theo](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-111) | `44:111` | 360 × 360 | [11a-widget-viec-tiep-theo-v3.png](./figma/v3/11a-widget-viec-tiep-theo-v3.png) |
| [11B · Widget — Học liệu mới](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-176) | `44:176` | 480 × 480 | [11b-widget-hoc-lieu-moi-v3.png](./figma/v3/11b-widget-hoc-lieu-moi-v3.png) |
| [11C · Widget — Đang tập trung](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-267) | `44:267` | 360 × 360 | [11c-widget-focus-v3.png](./figma/v3/11c-widget-focus-v3.png) |
| [11D · Widget — Đồng bộ một phần](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-323) | `44:323` | 480 × 480 | [11d-widget-dong-bo-mot-phan-v3.png](./figma/v3/11d-widget-dong-bo-mot-phan-v3.png) |
| [12A · Mobile — Học liệu](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-409) | `44:409` | 390 × 844 | [12a-mobile-hoc-lieu-v3.png](./figma/v3/12a-mobile-hoc-lieu-v3.png) |
| [12B · Mobile — Chi tiết môn · Học liệu](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-532) | `44:532` | 390 × 844 | [12b-mobile-chi-tiet-mon-v3.png](./figma/v3/12b-mobile-chi-tiet-mon-v3.png) |
| [12C · Mobile — Tập trung](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-647) | `44:647` | 390 × 844 | [12c-mobile-tap-trung-v3.png](./figma/v3/12c-mobile-tap-trung-v3.png) |
| [13 · Thành phần & trạng thái v3](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=44-732) | `44:732` | 1440 × 1120 | [13-thanh-phan-trang-thai-v3.png](./figma/v3/13-thanh-phan-trang-thai-v3.png) |
| [14 · Lịch & deadline — Tuần học](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=45-105) | `45:105` | 1440 × 1120 | [14-lich-deadline-v3.png](./figma/v3/14-lich-deadline-v3.png) |
| [15 · Bảng điểm — Trọng số và điểm tạm](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=45-352) | `45:352` | 1440 × 1120 | [15-bang-diem-v3.png](./figma/v3/15-bang-diem-v3.png) |
| [16 · Hồ sơ — Học kỳ và dữ liệu local](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa?node-id=45-617) | `45:617` | 1440 × 1120 | [16-ho-so-v3.png](./figma/v3/16-ho-so-v3.png) |

## Ánh xạ dữ liệu UTH → UI

Trường bên dưới là **hợp đồng dữ liệu đề xuất**, cần đối chiếu với bản đồng bộ thật trước khi cố định adapter. Tách dữ liệu nguồn, dữ liệu cá nhân và metadata bản lưu theo `accountId + termId`. Dùng ID nguồn ổn định thay cho tiêu đề để nối deep link và tránh nhân đôi khi đồng bộ.

| Tính năng | Trường nguồn và trường local cần có | Cách dùng trong UI |
| --- | --- | --- |
| Bàn học / thay đổi | `courseId`, `entityKind`, `entityId`, `changeKind`, `changedAt`, `lastOpenedAt`, đọc/chưa đọc, mức ưu tiên | Sắp theo hạn còn hiệu lực, sau đó điểm yếu. Tiếp tục học dựa vào mục đang đọc hoặc mục mới chưa đọc. So sánh hai bản đồng bộ ổn định để hiển thị thay đổi. |
| Môn và section | `courseId`, mã, tên đầy đủ, tên ngắn, học kỳ, giảng viên, tín chỉ, URL, `sectionId`, tiêu đề, thứ tự, trạng thái hiển thị | Group theo thứ tự nguồn và giữ section đang mở. Tiến độ học liệu = mục đã đọc / mục hiển thị có thể đọc, riêng với tỷ lệ trọng số đã chấm. |
| Học liệu | `resourceId`, `sectionId`, loại file/link/page/folder/video, tên, MIME, cỡ byte, thời lượng nếu có, `sourceUrl`, `sourceUpdatedAt`, danh sách mục con; local `cacheState`, phiên bản, `cachedAt`, vị trí file, `readAt`, `bookmarkedAt` | Tìm theo tên/môn/section, lọc loại và trạng thái đọc. Mở bản local đã sẵn sàng, mở UTH cho tài nguyên chỉ có link, và tách thao tác ghim/đánh dấu đã đọc. |
| Bài tập | `assignmentId`, môn, mô tả, file đính kèm, `dueAt`, `submittedAt`, trạng thái nguồn, điểm/thang, trọng số, feedback nếu có, `submissionUrl`; local checklist, `snoozeUntil`, hoàn tất nhắc | Hiển thị Cần nộp, Quá hạn, Đã nộp, Đã chấm. Checklist và hoãn nhắc là của DuDu, trạng thái nộp lấy từ UTH. Nút nộp dẫn tới bài gốc. |
| Quiz | `quizId`, môn, mở/đóng, `durationMinutes`, lượt dùng/cho phép, attempt ID và trạng thái, điểm/thang, URL gốc | Hiển thị thời gian còn hiệu lực và lượt nếu có. Trường thiếu hiện Chưa rõ hoặc dấu gạch. CTA mở quiz trên UTH. |
| Ôn nhanh | `flashcardId`, `noteId` hoặc `assessmentId`, mặt hỏi/đáp, `rating`, `reviewedAt`, `nextReviewAt`; `reviewSessionId`, danh sách thẻ, phút đã học | Lật thẻ và chọn Chưa nhớ / Còn lúng túng / Đã nhớ. Kết quả gom thẻ cần ôn và lưu phiên. |
| Ghi chú | `noteId`, `courseId`, liên kết `resourceId`/đầu điểm, tiêu đề, nội dung, vùng chọn, `updatedAt`, thẻ, trạng thái lưu | Giữ nháp local, tìm theo tiêu đề/nội dung và môn. Tạo thẻ từ đoạn chọn. Nếu tài nguyên nguồn đổi hoặc mất, giữ nội dung ghi chú và nhãn liên kết cần kiểm tra. |
| Tập trung | `focusSessionId`, mục liên kết, tên tại lúc bắt đầu, phút mục tiêu, `startedAt`, thời gian tạm dừng, `endedAt`, số phút thực tế, `loggedAt` | 25/50 phút, chạy/tạm dừng/kết thúc; khôi phục timer theo timestamp. Xác nhận trước khi ghi phút. Cùng session ID trên desktop, mobile và widget để tránh ghi trùng. |
| Thông báo / diễn đàn | `threadId`, `postId`, môn, loại thông báo/thread, tác giả hiển thị, tiêu đề, nội dung, ngày giờ, tệp, URL gốc; local `readAt` | Inbox lọc môn/chưa đọc. Chi tiết giữ thứ tự bài viết; đánh dấu đã đọc cục bộ. Phản hồi đi qua UTH. |
| Lịch | `eventId`, loại, môn, bắt đầu/hạn, múi giờ, `sourceEntityId`, URL; local cấu hình nhắc và hoãn | Chiếu sự kiện theo giờ địa phương, khử trùng lặp lịch/assignment cùng ID. Mục thiếu hạn vẫn có trong Bài tập và mang nhãn Chưa có hạn. |
| Bảng điểm | `assessmentId`, môn, mã loại, điểm gốc/thang, trọng số %, trạng thái, phản hồi, `gradedAt`, nguồn điểm, tín chỉ | Giữ điểm trống khác điểm 0. Điểm tạm của môn dùng phần trọng số đã chấm. Tổng theo tín chỉ của môn đủ dữ liệu; hiển thị số môn được tính và phần còn chờ. |
| Hồ sơ | ID học viên, tên hiển thị, học kỳ, môn đã xác minh và tín chỉ; local avatar, GPA mục tiêu, tín chỉ kế hoạch, phút học tuần | Hồ sơ nguồn chỉ đọc; mục tiêu và tùy chọn cá nhân chỉnh trên máy. Chỉ đưa trường phục vụ việc học ra giao diện. |
| Tìm kiếm | ID, loại, tiêu đề, bản tóm tắt, môn/section, URL hoặc route, từ khóa không dấu, trạng thái cache | Chỉ mục local cho năm nhóm. Trả trạng thái không kết quả khi từ khóa hoặc nhóm lọc trống. Enter mở hàng đang chọn, Esc đóng và trả focus về nút mở. |
| Đồng bộ | `syncRunId`, tập nguồn đã chọn, `scopeStatus`, bộ đếm tải, `lastSuccessAt`, lỗi và lần thử, `staleAt`, mục hoàn tất, dung lượng local | Hiện tiến độ và bản ổn định theo nguồn. Gộp thông báo lỗi có CTA thử lại đúng nguồn. Huỷ dừng phần đang chạy, phần đã lưu vẫn đọc được. |

## Trạng thái và hành vi

- **Loading** dùng skeleton vừa khung hàng. Trường hợp đã có cache, giữ danh sách và thêm trạng thái Đang cập nhật. Trong lần tải đầu, ô trạng thái giải thích đang tải nguồn nào.
- **Empty** phân biệt chưa có dữ liệu nguồn, hết việc, chưa có ghi chú và lọc trống. Dùng lối thoát tương ứng như Xóa bộ lọc, Tạo ghi chú, Mở tất cả hoặc Đồng bộ ngay. Các thẻ trống gắn nhãn *Ví dụ khi bộ lọc trống* trong 06 và 08 là phương án thay thế cho danh sách. Frame 13 là nơi so sánh các biến thể.
- **Partial/error** lưu giờ thành công cuối theo từng nguồn, phân biệt lỗi mạng, hết phiên đăng nhập và trường chưa được cung cấp. Không gỡ hàng đang đọc chỉ vì lần cập nhật thất bại. Ưu tiên bản nguồn mới đã xác nhận cập nhật thành công, giữ ghi chú và bookmark bằng liên kết ID.
- **Offline** mở tệp local, ghi chú, thẻ ôn và phiên tập trung. CTA UTH báo cần kết nối. Nếu tệp đã mất hoặc đang tải, hiển thị tên tệp cùng thao tác tải lại, hạn chế báo “đã lưu” khi chưa có bản hoàn tất.
- **Widget** dùng 360 × 360 và 480 × 480. Khi timer chạy, giữ bộ đếm và Tạm dừng/Kết thúc ở vị trí ưu tiên. Bình thường ưu tiên hạn gần hoặc học liệu mới, đồng bộ một phần có lý do ngắn và đường đến Trung tâm đồng bộ. Đổi cỡ giữ vị trí neo theo quy tắc v2.1 trong vùng làm việc.
- **Tương tác và quyền riêng tư** giữ focus trong palette/sheet, khôi phục focus khi đóng, cập nhật nhãn trạng thái khi dùng bàn phím và thông báo toast Lưu/Hoàn tác. Tệp và ghi chú phục vụ offline trên thiết bị; đồng bộ nguồn không ghi đè phần dữ liệu cá nhân. Bài nộp, lượt thi và phản hồi diễn đàn được thực hiện tại UTH.

## Thứ tự triển khai

1. **Nền dữ liệu + 02 Học liệu.** ID, section, metadata tệp, cache, mở local/UTH, đọc và ghim.
2. **04 Bài tập → 07 Tập trung → 03 Chi tiết môn.** Hạn và trạng thái nộp, checklist cá nhân, timer và nhật ký; kết nối tài nguyên theo môn.
3. **05 Quiz/Ôn nhanh → 06 Ghi chú → 08 Inbox.** Chuẩn hoá điểm/lượt làm, liên kết ghi chú và thẻ, local read state.
4. **10 Trung tâm đồng bộ → 01 Bàn học → 09 Tìm kiếm.** Tiến độ theo nguồn, retry/partial, diff và chỉ mục local.
5. **11 Widget → 12 Mobile → 13 Thành phần.** Tái dùng cùng store và kiểm tra vùng chạm, keyboard, offline, loading và hiển thị trường thiếu. **14–16** triển khai cùng dữ liệu lịch, điểm và hồ sơ tương ứng.

## Triển khai thực tế so với concept

Bản v3 trong repo triển khai phần lõi của Learning Hub; một số frame là đề xuất thiết kế cho vòng sau. Ảnh thực tế nằm ở [`docs/screenshots/`](../../screenshots/) (01–20), không phải ảnh Figma.

- **Đã đưa vào app:** **Bàn học hôm nay** (giữ các khối v2 đã duyệt và thêm panel “Tiếp tục học” cùng đếm học liệu/bài tập/quiz), **02 Học liệu**, **04 Bài tập**, **05/05B Ôn tập & Quiz**, **06 Ghi chú**, **07 Tập trung**, **08 Thông báo & Diễn đàn**, **10 Trung tâm đồng bộ**, **09 tìm kiếm toàn cục** (mở rộng Ctrl K cho học liệu, bài tập, quiz, ghi chú, hộp thư), cùng điều hướng sidebar mới và thanh link Học liệu/Bài tập/Ôn tập trong **03 Chi tiết môn**. Nút/ token cơ bản của **13 Thành phần & trạng thái** được dùng lại qua CSS v2 + v3.
- **Khác biệt có chủ đích so với concept:**
  - Bàn học giữ thêm KPI, việc ưu tiên, môn học, nhịp tuần của v2; không thay toàn bộ bố cục bằng biểu đồ tuần + “Có gì mới” như frame 01.
  - Chi tiết môn vẫn dùng bố cục v2 (không có các tab Học liệu/Bài tập/Quiz cấp môn); các tab đó là link lọc sang màn tương ứng.
  - Ghi chú dùng textarea markdown có xem trước an toàn (không phải rich-text contentEditable); “tạo thẻ từ đoạn chọn” bật `review` cho ghi chú và dùng tiêu đề làm mặt trước thẻ. Số thẻ ôn lấy từ ghi chú đã bật ôn (demo 2 thẻ), không phải 6 thẻ minh hoạ như Figma.
  - Quiz hiển thị dữ liệu UTH có thật (lượt đã làm, điểm tốt nhất, thời lượng, hạn); không bịa đáp án hay làm quiz trong app. “Lịch sử ôn” là lịch sử phiên tự đánh giá cục bộ.
  - Tập trung dùng hộp thoại xác nhận của hệ điều hành khi kết thúc sớm thay vì modal riêng; chưa có nút “Thu gọn về widget”. Timer được giữ khi đổi màn/F5, nhưng widget chưa hiển thị chung phiên đang chạy.
  - Hộp thư chỉ clone nội dung bài đầu + số phản hồi; không clone toàn bộ cây thảo luận, không gửi phản hồi thay sinh viên. Nút “Trả lời trên UTH” mở thread gốc.
  - Trung tâm đồng bộ hiển thị 6 nguồn theo dữ liệu hiện có, tiến độ clone và cảnh báo; chưa có chọn từng nguồn, huỷ giữa chừng hay retry riêng từng nguồn. “Bảng điểm” và “Lịch” vẫn do đồng bộ v2 cập nhật, không nằm trong crawler học liệu.
  - Học liệu clone metadata + tệp thật; nội dung module **Page** lấy từ HTML trang (8/10 page có nội dung khi clone thật), còn Book/Lesson/H5P… mới dừng ở metadata/link. Thư mục hiển thị danh sách tệp con trong panel chi tiết và mở được từng tệp đã tải. Tệp giới hạn 80 MB/tệp, 700 MB/lần clone.
- **Chưa triển khai trong đợt này (đề xuất vòng sau):** **11a–11d** widget v3 (việc tiếp theo/học liệu mới/Focus/đồng bộ một phần), **12a–12c** mobile chuyên biệt (app có responsive 1 cột cho Học liệu và Tập trung nhưng không dựng lại toàn bộ 3 màn mobile), **14 Lịch & deadline**, **15 Bảng điểm**, **16 Hồ sơ** (app vẫn dùng màn v2). Các PNG tương ứng vẫn là tài liệu thiết kế để phát triển tiếp.

## Kết quả clone UTH thật (23/12/2026)

Live test sau khi UTH mở lại: 8 môn, **162 học liệu** (64 tệp, 4 thư mục, 10 Page, 84 liên kết), **74/75 tệp đã lưu local = 363,4 MB**, **39 bài tập**, **31 quiz**, **0 thông báo** (4 diễn đàn đều chưa có thảo luận). Một tệp “Giáo trình KTCT Mác - Lênin” (85 MB) vượt hạn mức 80 MB nên bị bỏ và ghi cảnh báo — lần clone là **partial** đúng thiết kế; 3/4 thư mục có tệp, 8/10 Page có nội dung.

UTH không mở các web service `core_course_get_contents` / `mod_assign_get_assignments` / `mod_quiz_*` / `mod_forum_*` (trả `servicenotavailable`), nên bản cuối dùng `core_courseformat_get_state` (state trang khóa học: section, cmid, tên, loại, URL) + HTML các trang index/Page/Folder. Vì index-only, **chưa clone mô tả/đính kèm chi tiết assignment**, **chưa clone attemptsAllowed/timeLimit/attemptsUsed của quiz** (attemptsUsed = 0), inbox trống khi diễn đàn không có thảo luận; Book/Lesson/H5P… chỉ có metadata/link. Phiên UTH rất ngắn (~60 giây) nên app thử tự đăng nhập lại khi clone hết phiên.

**Cập nhật 0.3.1 (23/12/2026):** sau phản hồi của Tú, quiz lấy thêm attempts allowed/used, best/max grade, time limit, open/close từ `/mod/quiz/view.php`; màn Điểm thêm lọc theo môn và hiển thị đầu điểm đã chấm ngoài trọng số (chip “Không tính GPA”). Live: quiz CNXHKH hiện **2/3 lượt · 10/10**; lọc môn CNXHKH thấy bài tập tự học 10/10. Các dòng “Cộng …” 0.0/1.0 ở môn AI là Calculated grade của chính UTH. E2E 88 assertion.