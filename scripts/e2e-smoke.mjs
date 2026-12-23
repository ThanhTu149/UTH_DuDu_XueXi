#!/usr/bin/env node
/**
 * E2E smoke test cho bản web (không cần đăng nhập UTH):
 * chạy trên bản `dist/` đã build, với Chrome headless + một profile tạm.
 *
 *   npm run build && node scripts/e2e-smoke.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = chromeCandidates.find((candidate) => fs.existsSync(candidate));
if (!executablePath) throw new Error('Không tìm thấy Chrome; đặt CHROME_PATH.');

const server = await preview({ root, preview: { port: 4188, host: '127.0.0.1' }, logLevel: 'warn' });
const base = server.resolvedUrls?.local?.[0] || 'http://127.0.0.1:4188/';
const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1120 },
  locale: 'vi-VN',
  timezoneId: 'Asia/Ho_Chi_Minh',
});
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

let checks = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  checks += 1;
  console.log(`  ✓ ${message}`);
}

async function go(hash) {
  await page.evaluate((h) => { window.location.hash = h; }, hash);
  await page.waitForTimeout(350);
}

async function snapshotFromStorage() {
  return page.evaluate(() => JSON.parse(localStorage.getItem('dudu.snapshot.v1') || 'null'));
}

try {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });

  console.log('01 · Tổng quan');
  ok(await page.locator('.hero-greeting').isVisible(), 'hero hiển thị lời chào');
  ok((await page.locator('.kpi-main strong').allTextContents()).join('|') === '86|8.4|18|3', '4 KPI đúng: 86 | 8.4 | 18 | 3');
  ok(await page.locator('.attention-row').count() === 3, 'Cần xử lý ngay có 3 việc');
  ok((await page.locator('.attention-row').first().innerText()).includes('Nộp bài tập nhóm'), 'việc ưu tiên đầu tiên là Nộp bài tập nhóm');
  ok(await page.locator('.course-card').count() === 6, 'lưới có 6 môn học');
  ok((await page.locator('.course-card').nth(1).innerText()).includes('Nguy cơ'), 'Mạch điện tử có trạng thái Nguy cơ');
  ok((await page.locator('.radar-row').count()) === 2, 'Radar điểm số có đúng 2 đầu điểm dưới ngưỡng');

  console.log('02 · Ghi phiên học & lưu localStorage');
  const minutesFromLabel = (label) => {
    const match = label.match(/(\d+)\s*giờ(?:\s*(\d+))?/);
    return Number(match?.[1] ?? 0) * 60 + Number(match?.[2] ?? 0);
  };
  const initialTotalText = await page.locator('.rhythm-total').innerText();
  const initialWeekMinutes = minutesFromLabel(initialTotalText);
  ok(initialWeekMinutes > 0, `tổng tuần ban đầu đọc được (${initialWeekMinutes} phút, không phụ thuộc thứ trong tuần)`);
  await page.locator('.rhythm-log').click();
  await page.waitForTimeout(300);
  const afterLogText = await page.locator('.rhythm-total').innerText();
  ok(minutesFromLabel(afterLogText) === initialWeekMinutes + 25, 'ghi 25 phút → tổng tuần tăng đúng 25 phút');
  const afterLog = await snapshotFromStorage();
  const todayKey = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  ok(afterLog?.studyLog?.some((d) => d.minutes === 275 && d.date === todayKey), 'nhật ký học được lưu vào snapshot');
  await page.reload({ waitUntil: 'networkidle' });
  ok((await page.locator('.rhythm-total').innerText()) === afterLogText, 'tổng tuần vẫn giữ sau reload');

  console.log('03 · Môn học & chi tiết môn');
  await go('#/courses');
  ok(await page.locator('.course-list-card').count() === 6, 'trang Môn học hiển thị 6 thẻ');
  await page.locator('.filter-tab', { hasText: 'Nguy cơ' }).click();
  ok(await page.locator('.course-list-card').count() === 1, 'lọc Nguy cơ còn 1 môn');
  await page.locator('.filter-tab', { hasText: 'Tất cả' }).click();
  await go('#/courses/mdt');
  ok((await page.locator('.course-hero h1').innerText()).includes('Mạch điện tử'), 'mở được chi tiết Mạch điện tử');
  ok((await page.locator('.course-hero-score strong').innerText()).includes('7.6'), 'điểm hiện tại hiển thị 7.6');
  ok((await page.locator('.grades-table tbody tr').count()) === 5, 'bảng có 5 đầu điểm');
  ok((await page.locator('.plan-result').innerText()).includes('8.5'), 'kế hoạch kéo điểm gợi ý cần 8.5 ở Giữa kỳ 2');

  console.log('04 · Điểm số');
  await go('#/grades');
  ok((await page.locator('.grade-low-card').count()) === 2, 'Cần cải thiện có 2 đầu điểm');
  await page.locator('.filter-tab', { hasText: 'Dưới 8.0' }).click();
  ok((await page.locator('.grade-record').count()) === 2, 'lọc dưới 8.0 còn 2 đầu điểm');
  await page.locator('.filter-tab', { hasText: 'Tất cả' }).click();
  await page.waitForTimeout(250);
  const allGradeCount = await page.locator('.grade-record').count();
  const gradeCourseSelect = page.getByLabel('Lọc đầu điểm theo môn');
  await gradeCourseSelect.selectOption('ktct');
  await page.waitForTimeout(300);
  const ktctGradeCount = await page.locator('.grade-record').count();
  ok(ktctGradeCount > 0 && ktctGradeCount < allGradeCount, 'lọc đầu điểm theo môn thu gọn danh sách');
  ok((await page.locator('.grade-records').innerText()).includes('Kinh tế chính trị'), 'chỉ hiện đầu điểm của môn đã chọn');
  await gradeCourseSelect.selectOption('all');
  await page.waitForTimeout(300);
  ok((await page.locator('.grade-record').count()) === allGradeCount, 'bỏ lọc môn trả lại toàn bộ đầu điểm');

  console.log('05 · Lịch & thêm deadline');
  await go('#/calendar');
  const dayBefore = await page.locator('.deadline-row').count();
  await page.getByRole('button', { name: 'Thêm deadline' }).click();
  await page.locator('.deadline-form input').first().fill('Kiểm tra tiến độ đồ án');
  await page.locator('.deadline-form button[type=submit]').click();
  await page.waitForTimeout(350);
  ok((await page.locator('.deadline-row').count()) === dayBefore + 1, 'thêm deadline xong danh sách tăng thêm 1');
  ok((await page.locator('.deadline-list').innerText()).includes('Kiểm tra tiến độ đồ án'), 'deadline mới xuất hiện');
  const afterDeadline = await snapshotFromStorage();
  ok(afterDeadline?.tasks?.some((task) => task.title === 'Kiểm tra tiến độ đồ án'), 'deadline được ghi vào snapshot.tasks');

  console.log('06 · GPA Planner');
  await go('#/planner');
  ok((await page.locator('.planner-result-number').innerText()).includes('8.6'), 'kịch bản gợi ý cho GPA 8.6');
  await page.getByRole('button', { name: 'Lưu kịch bản' }).click();
  await page.waitForTimeout(250);
  const savedScenario = await page.evaluate(() => JSON.parse(localStorage.getItem('dudu.planner.v1') || 'null'));
  ok(savedScenario?.target === 8.9, 'kịch bản được lưu localStorage với mục tiêu 8.9');
  await page.getByRole('button', { name: 'Đặt làm mục tiêu' }).click();
  await page.waitForTimeout(300);
  const afterGoal = await snapshotFromStorage();
  ok(afterGoal?.settings?.targetGpa === 8.9, 'đặt làm mục tiêu cập nhật settings.targetGpa = 8.9');
  ok((await page.locator('.planner-save-chip').innerText()).includes('Đã lưu'), 'chip trạng thái chuyển Đã lưu');
  await page.locator('.target-option', { hasText: '8.5' }).click();
  ok((await page.locator('.target-option-active').innerText()).includes('8.5'), 'chọn mục tiêu kịch bản 8.5');

  console.log('07 · Tìm kiếm & thông báo');
  await go('#/overview');
  await page.locator('.topbar-search').click();
  await page.locator('.palette-search input').fill('Mạch điện tử');
  await page.waitForTimeout(200);
  ok((await page.locator('.palette-result').count()) > 0, 'tìm nhanh có kết quả');
  await page.locator('.palette-result').first().click();
  await page.waitForTimeout(400);
  ok(page.url().includes('#/courses/'), 'bấm kết quả tìm kiếm mở môn học');
  await page.locator('.topbar-bell').click();
  await page.waitForTimeout(200);
  ok(await page.locator('.modal-card').isVisible(), 'bấm chuông mở bảng Cần chú ý');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);

  console.log('08 · Cài đặt, export & khôi phục demo');
  await go('#/settings');
  ok((await page.locator('.grade-tip').count()) === 0, 'đang ở trang Cài đặt (không có panel điểm)');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất JSON' }).click();
  const download = await downloadPromise;
  ok(download.suggestedFilename().startsWith('dudu-hoc-tap-'), 'export JSON tạo file tải về đúng tên');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Khôi phục dữ liệu mẫu' }).click();
  await page.waitForTimeout(400);
  const afterReset = await snapshotFromStorage();
  ok(afterReset?.settings?.targetGpa === 8.2 && afterReset?.studyLog?.length === 3, 'Khôi phục dữ liệu mẫu reset studyLog & mục tiêu');
  ok((await page.evaluate(() => localStorage.getItem('dudu.planner.v1'))) === null, 'Khôi phục dữ liệu mẫu xoá kịch bản GPA đã lưu');
  await go('#/overview');
  ok((await page.locator('.rhythm-total').innerText()) === initialTotalText, 'dữ liệu mẫu quay lại ban đầu');

  console.log('09 · Modal đồng bộ trong bản web');
  await page.locator('.topbar-sync').click();
  await page.waitForTimeout(250);
  ok((await page.locator('.modal-card').innerText()).includes('DuDu × UTH'), 'bấm Đồng bộ UTH ở bản web mở hướng dẫn dùng app desktop');

  console.log('10 · Widget: ưu tiên việc còn cứu được + Hoãn / Xong / Hoàn tác');
  const island = await context.newPage();
  const islandErrors = [];
  island.on('pageerror', (error) => islandErrors.push(error.message));
  await island.goto(new URL('island.html', base).href, { waitUntil: 'networkidle' });
  await island.waitForTimeout(400);
  ok((await island.locator('.island-next-title').innerText()) === 'Nộp bài tập nhóm', 'widget đưa việc còn 2 giờ lên thẻ việc tiếp theo');
  await island.getByRole('button', { name: /Hoãn 1h/ }).click();
  await island.waitForTimeout(250);
  ok((await island.locator('.island-next-title').innerText()) !== 'Nộp bài tập nhóm', 'Hoãn 1h ẩn việc khỏi thẻ tiếp theo');
  ok(await island.getByRole('button', { name: 'Hoàn tác' }).isVisible(), 'Hoãn hiện nút Hoàn tác');
  await island.getByRole('button', { name: 'Hoàn tác' }).click();
  await island.waitForTimeout(250);
  ok((await island.locator('.island-next-title').innerText()) === 'Nộp bài tập nhóm', 'Hoàn tác trả việc về thẻ tiếp theo');
  await island.getByRole('button', { name: /Xong/ }).click();
  await island.waitForTimeout(250);
  const afterDone = await snapshotFromStorage();
  ok(Object.keys(afterDone?.attention?.handled ?? {}).length === 1, 'Xong lưu trạng thái đã xử lý vào snapshot');
  ok((await island.locator('.island-next-title').innerText()) !== 'Nộp bài tập nhóm', 'việc đã xử lý không còn ở thẻ tiếp theo');
  ok(islandErrors.length === 0, `widget không có lỗi runtime (${islandErrors.length})`);
  await island.getByRole('button', { name: 'Hoàn tác' }).click();
  await island.waitForTimeout(250);
  ok((await island.locator('.island-next-title').innerText()) === 'Nộp bài tập nhóm', 'Hoàn tác sau Xong khôi phục trạng thái cho các màn khác');
  await island.close();

  console.log('11 · Tối nay học gì?');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await go('#/tonight');
  await page.waitForTimeout(450);
  const tonightText = await page.locator('.tonight-plan').innerText();
  ok(tonightText.includes('Nộp bài tập nhóm') && tonightText.includes('Ôn lại Giữa kỳ 1'), 'kế hoạch chọn việc gấp + điểm yếu');
  ok(tonightText.includes('50 phút') && tonightText.includes('25 phút') && tonightText.includes('15 phút'), 'gợi ý 50 + 25 + 15 phút cho 90 phút rảnh');
  await page.getByRole('button', { name: '30 phút', exact: true }).click();
  await page.waitForTimeout(300);
  ok((await page.locator('.tonight-total-chip').innerText()).includes('25 phút'), '30 phút rảnh: không nhồi quá, chỉ nhận 25 phút tập trung');
  ok((await page.locator('.tonight-block-main h3').first().innerText()).includes('làm trước một phần'), 'việc dài hơn quỹ thời gian ghi rõ làm trước một phần');

  console.log('12 · Học liệu v3 — thư viện, tìm kiếm, đánh dấu đã đọc');
  await go('#/materials');
  await page.waitForTimeout(550);
  ok((await page.locator('.page-heading h1').innerText()).includes('Thư viện học liệu'), 'mở được Thư viện học liệu v3');
  const initialMaterialRows = await page.locator('.materials-row-select').count();
  ok(initialMaterialRows > 0 && initialMaterialRows <= 8, `thư viện render danh sách học liệu (${initialMaterialRows} mục trang đầu)`);
  const materialSearch = page.getByLabel('Tìm tên tệp, chương, từ khoá');
  await materialSearch.fill('mô phỏng');
  await page.waitForTimeout(350);
  const filteredMaterialRows = await page.locator('.materials-row-select').count();
  ok(filteredMaterialRows > 0 && filteredMaterialRows < initialMaterialRows, 'tìm kiếm học liệu lọc đúng danh sách');
  await page.locator('.materials-row-select').first().click();
  await page.waitForTimeout(250);
  const readCountBefore = Object.keys((await snapshotFromStorage())?.libraryMarks?.read ?? {}).length;
  const readToggle = page.locator('.materials-read-toggle');
  await readToggle.click();
  await page.waitForTimeout(300);
  const afterReadSnapshot = await snapshotFromStorage();
  const readCountAfter = Object.keys(afterReadSnapshot?.libraryMarks?.read ?? {}).length;
  ok(Math.abs(readCountAfter - readCountBefore) === 1, 'đánh dấu đã đọc cập nhật libraryMarks.read trong snapshot');
  ok((await page.locator('.materials-detail').innerText()).includes('mô phỏng'), 'panel chi tiết hiển thị đúng học liệu đang chọn');
  await materialSearch.fill('Thư mục bài tập chương 2');
  await page.waitForTimeout(350);
  await page.locator('.materials-row-select').first().click();
  await page.waitForTimeout(250);
  ok((await page.locator('.materials-folder-row').count()) === 3, 'học liệu dạng thư mục liệt kê đủ 3 tệp con');
  ok((await page.locator('.materials-folder-action').count()) === 3, 'tệp con trong thư mục có nút mở UTH/local');

  console.log('13 · Bài tập v3 — danh sách, chi tiết, checklist cục bộ');
  await go('#/assignments');
  await page.waitForTimeout(500);
  ok((await page.locator('h1').first().innerText()).includes('Bài tập & hạn nộp'), 'mở được màn Bài tập v3');
  ok((await page.locator('.assignments-row').count()) === 8, 'danh sách bài tập có 8 mục demo');
  await page.locator('.assignments-row').first().click();
  await page.waitForTimeout(250);
  ok((await page.locator('.assignments-detail-title').innerText()).includes('Nộp bài tập nhóm'), 'chi tiết bài tập đúng mục đang chọn');
  await page.locator('.assignments-check-item').first().click();
  await page.waitForTimeout(250);
  const checksStored = await page.evaluate(() => JSON.parse(localStorage.getItem('dudu.assignmentChecks.v1') || '{}'));
  ok(Object.values(checksStored).some((items) => Array.isArray(items) && items.some((item) => item.done)), 'checklist riêng lưu localStorage');
  ok((await page.locator('.assignments-detail').innerText()).includes('Checklist riêng trên máy'), 'panel bài tập có checklist riêng');

  console.log('14 · Ôn tập & Quiz v3 — flashcard và kết quả phiên ôn');
  await go('#/review');
  await page.waitForTimeout(500);
  ok((await page.locator('h1').first().innerText()).includes('Ôn tập & Quiz'), 'mở được màn Ôn tập & Quiz');
  ok((await page.locator('.review-quiz-row').count()) === 6, 'danh sách quiz UTH có 6 mục demo');
  await page.getByRole('button', { name: 'Lật thẻ' }).click();
  await page.waitForTimeout(300);
  ok((await page.locator('.review-card').innerText()).includes('Bước 1'), 'lật thẻ hiện mặt đáp án từ ghi chú');
  await page.getByRole('button', { name: 'Đã nhớ' }).click();
  await page.waitForTimeout(300);
  ok((await page.locator('.review-progress-count').innerText()).includes('Thẻ 2 / 2'), 'tự đánh giá chuyển sang thẻ kế tiếp');
  await page.getByRole('button', { name: /Kết thúc và xem kết quả/ }).click();
  await page.waitForTimeout(400);
  ok((await page.locator('h1').first().innerText()).includes('Kết quả phiên ôn'), 'hiện màn kết quả phiên ôn');
  ok((await page.locator('.review-result-panel').innerText()).includes('Kết quả từng thẻ'), 'kết quả có danh sách từng thẻ');

  console.log('15 · Ghi chú v3 — tạo, lưu và tồn tại sau reload');
  await go('#/notes');
  await page.waitForTimeout(500);
  const notesBefore = (await snapshotFromStorage())?.notes?.length ?? 0;
  await page.locator('.notes-new-btn').click();
  await page.waitForTimeout(300);
  await page.getByLabel('Tiêu đề ghi chú').fill('Ghi chú E2E về diode');
  await page.getByLabel('Nội dung ghi chú').fill('Kiểm tra chiều dẫn của diode và điện áp ngưỡng khoảng 0,7 V.');
  await page.locator('.notes-save-btn').click();
  await page.waitForTimeout(500);
  const afterNoteSnapshot = await snapshotFromStorage();
  ok((afterNoteSnapshot?.notes?.length ?? 0) === notesBefore + 1, 'lưu ghi chú mới vào snapshot.notes');
  ok((afterNoteSnapshot?.notes ?? []).some((note) => note.title === 'Ghi chú E2E về diode'), 'ghi chú mới có đúng tiêu đề');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
  ok((await page.locator('.notes-list').innerText()).includes('Ghi chú E2E về diode'), 'ghi chú còn sau khi reload (isSnapshot chấp nhận v3)');
  await page.getByLabel('Nội dung ghi chú').click();
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(300);
  ok((await page.locator('.palette-search').count()) === 0, 'Ctrl+K trong Ghi chú chèn liên kết markdown, không mở Command Palette');

  console.log('16 · Tập trung v3 — bắt đầu và tạm dừng Pomodoro');
  await go('#/focus');
  await page.waitForTimeout(450);
  ok((await page.locator('.page-heading h1').innerText()).includes('Tập trung'), 'mở được màn Tập trung');
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await page.waitForTimeout(1250);
  ok((await page.locator('.focus-timer-clock').innerText()).trim() !== '25:00', 'timer chạy sau khi bắt đầu');
  await page.getByRole('button', { name: 'Tạm dừng', exact: true }).click();
  await page.waitForTimeout(250);
  ok(await page.getByRole('button', { name: 'Tiếp tục', exact: true }).isVisible(), 'tạm dừng hiện nút Tiếp tục');
  const pausedClock = (await page.locator('.focus-timer-clock').innerText()).trim();
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(650);
  ok(await page.getByRole('button', { name: 'Tiếp tục', exact: true }).isVisible(), 'phiên tạm dừng được phục hồi sau F5');
  ok((await page.locator('.focus-timer-clock').innerText()).trim() === pausedClock, 'đồng hồ giữ nguyên thời gian khi F5');

  console.log('17 · Thông báo & Diễn đàn v3 — đánh dấu đã đọc');
  await go('#/inbox');
  await page.waitForTimeout(450);
  ok((await page.locator('h1').first().innerText()).includes('Thông báo & Diễn đàn'), 'mở được hộp thư học tập');
  const inboxBefore = await snapshotFromStorage();
  const unreadBefore = (inboxBefore?.library?.inbox ?? []).length;
  ok((await page.locator('.inbox-list-item').count()) === unreadBefore, 'hộp thư có đủ 6 mục demo');
  await page.locator('.inbox-detail-actions .inbox-action-primary').click();
  await page.waitForTimeout(350);
  const afterReadInbox = await snapshotFromStorage();
  ok(Object.keys(afterReadInbox?.libraryMarks?.inboxRead ?? {}).length === 1, 'đánh dấu đã đọc lưu libraryMarks.inboxRead');
  await page.getByRole('button', { name: /Đánh dấu tất cả đã đọc/ }).click();
  await page.waitForTimeout(350);
  const allReadInbox = await snapshotFromStorage();
  ok(Object.keys(allReadInbox?.libraryMarks?.inboxRead ?? {}).length === unreadBefore, 'đánh dấu tất cả đã đọc lưu đủ 6 mục');

  console.log('18 · Trung tâm đồng bộ v3 & tìm kiếm toàn cục');
  await go('#/sync');
  await page.waitForTimeout(450);
  ok((await page.locator('.page-heading h1').innerText()).includes('Trung tâm đồng bộ'), 'mở được Trung tâm đồng bộ');
  ok((await page.locator('.sync-source-row').count()) === 6, 'trung tâm đồng bộ liệt kê 6 nguồn dữ liệu');
  await page.locator('.sync-heading-actions .btn-primary').click();
  await page.waitForTimeout(500);
  ok((await page.locator('.modal-card').innerText()).includes('DuDu × UTH'), 'bấm Đồng bộ học liệu ở bản web mở hướng dẫn desktop');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  await page.locator('.topbar-search').click();
  await page.locator('.palette-search input').fill('Diode');
  await page.waitForTimeout(350);
  ok((await page.locator('.palette-material').count()) > 0, 'Ctrl K tìm được học liệu v3');
  ok((await page.locator('.palette-quiz').count()) > 0, 'Ctrl K tìm được quiz v3');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);

  ok(pageErrors.length === 0, `không có lỗi runtime (${pageErrors.length})`);
  console.log(`\n✓ E2E smoke passed (${checks} assertions)`);
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
