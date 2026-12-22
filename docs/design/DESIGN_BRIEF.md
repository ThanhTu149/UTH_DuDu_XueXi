# DuDu x UTH — Design Brief v0.1

> **Cập nhật sau pivot (22/12/2026):** Brief gốc này mô tả dashboard. Sản phẩm đã chuyển từ Chrome extension sang ứng dụng desktop Electron tên **DuDu x UTH**; UI chính là **Dynamic Island** (frame 05–06 trong Figma, xem `DESIGN_NOTES.md`). Các chỗ còn nhắc "Chrome extension"/`chrome.storage` trong tài liệu này là lịch sử của bản nháp đầu, không còn đúng với mã nguồn hiện tại.

> Repo: `ThanhTu149/UTH_DuDu_XueXi` · Figma file: [UTH DuDu Học Tập — Learning Companion](https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa)
>
> File thiết kế này là nguồn tham chiếu cho phần triển khai React + Chrome extension.
> Đánh dấu rõ **Dữ liệu minh hoạ** ở những chỗ chưa lấy từ tài khoản thật.

## 1. Ý tưởng sản phẩm

**DuDu Học Tập** là "trung tâm chỉ huy học kỳ" cho sinh viên UTH: mỗi lần mở lên,
Tú biết ngay mình đang ở đâu, môn nào ổn, môn nào cần cứu, bài nào sắp tới hạn và
cần học gì để giữ/hạ/nâng điểm.

- **Dữ liệu**: đọc từ web UTH (`courses.ut.edu.vn`, Moodle) qua Chrome extension,
  dùng chính phiên đăng nhập sẵn có. Không lưu mật khẩu, không gửi dữ liệu ra ngoài.
- **Local-first**: dữ liệu lưu bằng `chrome.storage.local`; bản web chạy độc lập
  có chế độ demo và nhập JSON.
- **Tinh thần**: người bạn học thông minh, bình tĩnh, hơi vui tính — không phán xét,
  không tạo áp lực kiểu "trượt rồi".
- **Tên hiển thị**: `DuDu Học Tập` · micro-label `UTH Learning Companion`.
- **Ngôn ngữ**: tiếng Việt, giọng gần gũi, ngắn gọn.

## 2. Tính cách thị giác

- **Nền giấy ấm** `#F6F4EE`; chữ mực `#172033`; card trắng `#FFFFFF`.
- **Chàm – xanh cobalt** làm màu chính: `#2D4FDF` / đậm `#1E36A8`.
- **Xanh mint** `#16C7A4` cho "ổn / đi đúng nhịp", **hổ phách** `#FFAA2B` cho "cần để ý",
  **san hô** `#FF6B6B` cho "gấp / nguy cơ".
- Bo góc lớn (16–28px), viền mảnh 1px, bóng đổ mềm, có điểm nhấn hình học/mascot đơn giản.
- Font gợi ý: **Be Vietnam Pro** hoặc Inter; số dùng nét đậm, có thể dùng font mono cho nhãn nhỏ.
- **Tránh**: gradient tím AI, quá nhiều card gradient, icon lung linh, chữ toàn in hoa.

## 3. Người dùng mẫu

- **Lê Thanh Tú**, sinh viên UTH, học kỳ I 2026–2027.
- Đang học nhiều môn, mỗi môn có nhiều bài kiểm tra/assignment trọng số khác nhau.
- Cần biết nhanh: GPA dự kiến, môn nào điểm thấp, deadline gần, bài nào chưa nộp,
  cần đạt bao nhiêu điểm để chạm mục tiêu.

## 4. Cấu trúc thông tin

Sidebar desktop (240px):

1. **Tổng quan** (active)
2. **Môn học**
3. **Điểm số** — có badge cảnh báo nhỏ nếu có môn < 8.0
4. **Lịch & deadline**
5. **Mục tiêu GPA**
6. **Cài đặt**

Đáy sidebar: trạng thái đồng bộ ("Đã đồng bộ 2 phút trước") + mini profile (avatar chữ **LT**,
tên Lê Thanh Tú, "Sinh viên UTH").

Top bar: lời chào theo thời gian + ngày tháng; ô tìm kiếm "Tìm môn, bài kiểm tra…";
nút chính **Đồng bộ UTH** (icon refresh); chuông thông báo; avatar.

### Màn hình 01 — Tổng quan (Desktop 1440 × 1120)

Bố cục 3 vùng: sidebar · nội dung chính · rail phải hẹp (hoặc 2 cột trong main).

1. **Greeting block**
   - "Tối vui vẻ, Tú 👋"
   - "Thứ Ba, 22/12/2026 · Học kỳ I, 2026–2027"
   - Chip nhỏ "Dữ liệu minh hoạ" khi ở chế độ demo.
2. **Hàng chỉ số nhanh (4 thẻ, mỗi thẻ có biểu đồ mini)**
   - **Sức khỏe học kỳ**: 86/100 — vòng cung progress, "Đang giữ nhịp tốt".
   - **GPA dự kiến**: 8.4/10 — "Mục tiêu 8.2 · +0.2".
   - **Tín chỉ tích luỹ**: 18/24 — thanh progress "75% kế hoạch HK".
   - **Cần chú ý**: 3 việc — "2 deadline tuần này".
3. **Cần xử lý ngay** (chiếm 2 cột lớn)
   - Danh sách 3–4 hành động ưu tiên, mỗi dòng có badge mức độ, môn, tiêu đề, thời hạn, nút mũi tên.
   - Ví dụ:
     - `GẤP` · Nộp bài tập nhóm môn Giải tích 2 — hạn 23:59 hôm nay.
     - `CAO` · Bài kiểm tra Giữa kỳ môn Mạch điện tử chỉ đạt 6.5/10 — nguy cơ kéo GPA.
     - `ĐÁNG CHÚ Ý` · Điểm chuyên cần Vật lý mới 7.0 — còn 2 buổi có thể cải thiện.
4. **Radar điểm số** (card phải hoặc dưới)
   - Các điểm dưới ngưỡng 8.0, thanh ngang, màu cảnh báo, kèm "Cần +1.5 điểm".
   - Có thể hiển thị mức trung bình môn hay mục tiêu mỗi bài.
5. **Môn học của tôi** (grid 2–3 cột)
   - Card mỗi môn: mã môn + học kỳ, tên môn, giảng viên (nếu có), tiến độ hoàn thành (% thanh),
     điểm hiện tại (ví dụ 7.6/10) hoặc trạng thái "Chưa có điểm", badge "Ổn / Theo dõi / Nguy cơ".
   - Môn mẫu: Kinh tế chính trị Mác – Lênin (9.6/10, TEST 1 96%), Mạch điện tử – CNS_CS1,
     Giải tích 2, Vật lý đại cương, Lập trình web, Tiếng Anh B1.
6. **Nhịp học tuần này** (rail phải)
   - Bar chart 7 ngày T2–CN, tổng thời gian học, mục tiêu tuần, streak.
   - Ghi chú nhỏ: dữ liệu phiên học có thể thêm tay/đồng bộ sau.
7. **GPA Planner CTA** (card nhỏ)
   - "Muốn kéo GPA lên 8.6? Thử kịch bản điểm →"
   - Gợi ý dùng slider để xem kết quả.
8. **Footer nhỏ**: "Chưa nộp gì lên máy chủ. Dữ liệu nằm trên máy bạn." + lần đồng bộ cuối.

### Màn hình 02 — Chi tiết môn học (Desktop 1440 × 1100)

- Breadcrumb: `Môn học / Mạch điện tử – CNS_CS1`.
- Header môn: tên, mã lớp, số tín chỉ, giảng viên (nếu có), badge trạng thái, điểm hiện tại lớn.
- 3 thẻ tóm tắt: Điểm hiện tại, Trọng số đã có, Còn lại có thể cải thiện.
- Bảng "Các đầu điểm": tên bài, loại (Trắc nghiệm/Bài tập/Chuyên cần), trọng số %, điểm /10,
  trạng thái, ghi chú; hàng điểm thấp được highlight và có gợi ý.
- Panel "Kế hoạch kéo điểm": mục tiêu điểm môn (chip A/A-/B+), thanh trượt bài sắp tới,
  tính "Nếu bài giữa kỳ còn 30% trọng số, cần 8.5 để đạt 8.0".
- Lịch/deadline sắp tới của môn.

### Màn hình 03 — Mobile Tổng quan (390 × 844)

- Header gọn: logo chữ, avatar, chuông.
- Greeting + chip học kỳ.
- Card "Sức khỏe học kỳ" lớn với vòng tròn.
- 2 chip KPI nhỏ (GPA, tín chỉ).
- "Cần xử lý ngay" dạng swipe/list.
- "Môn đáng chú ý" ngang.
- Bottom tab bar 5 mục: Tổng quan, Môn, Điểm, Lịch, Tôi.

### Màn hình 04 — GPA Planner / Mục tiêu (Desktop hoặc modal)

- Bảng mục tiêu GPA HK (4.0 / 8.5 / 8.0 …), score hiện tại, mức cải thiện cần.
- Danh sách môn với slider điểm dự kiến từng môn.
- Kết quả "GPA dự kiến" cập nhật lớn màu xanh; "còn thiếu 0.3 so với mục tiêu".
- Nút "Lưu kịch bản" và "Đặt làm mục tiêu".

## 5. Design tokens (gợi ý)

| Token | Giá trị |
|---|---|
| `--bg` | `#F6F4EE` |
| `--surface` | `#FFFFFF` |
| `--ink` | `#172033` |
| `--muted` | `#687086` |
| `--primary` | `#2D4FDF` |
| `--primary-strong` | `#1E36A8` |
| `--mint` | `#16C7A4` |
| `--amber` | `#FFAA2B` |
| `--coral` | `#FF6B6B` |
| `--sky` | `#DCE8FF` |
| `--line` | `#E7E3D9` |
| radius | 24 card / 16 control / 999 pill |
| spacing | 4·8·12·16·24·32·48 |

## 6. Ghi chú triển khai

- Bản web demo cần có đủ dữ liệu mẫu để người mở thấy ngay dashboard.
- Chrome extension là kênh đồng bộ dữ liệu thật; nút "Đồng bộ UTH" trong dashboard gọi
  `chrome.runtime.sendMessage({type: 'UTH_SYNC'})` khi chạy trong extension, còn bản web
  mở hộp thoại nhập JSON / dùng demo.
- Chỉ lưu ảnh chụp, không lưu cookie hay mật khẩu.
- Mọi dữ liệu nhúng trong ảnh/figma là minh hoạ, trừ khi ghi rõ "dữ liệu thật".

## 7. Checklist đầu ra thiết kế

- [ ] Tạo các frame trong file Figma ở trên, đặt tên rõ `01 · Tổng quan — Desktop`,
      `02 · Chi tiết môn — Desktop`, `03 · Tổng quan — Mobile`, `04 · GPA Planner`.
- [ ] Lưu ảnh export PNG/WebP từng frame vào `docs/design/figma/` (tên ngắn, không dấu).
- [ ] Ghi chú ngắn về animation/trạng thái/hover vào `docs/design/DESIGN_NOTES.md`.
- [ ] Không đụng vào mã nguồn app trong lần design đầu.
