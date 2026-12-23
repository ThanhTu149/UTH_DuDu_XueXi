#!/usr/bin/env node
/**
 * Chụp screenshot các màn hình chính để đưa vào README/docs.
 * Chạy: npm run build && npm run screenshots
 *
 * Dùng Chrome cài sẵn trên Windows (hoặc CHROME_PATH). Không mở profile Chrome của bạn:
 * Playwright dùng một context tạm, trọn vẹn offline.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = chromeCandidates.find((candidate) => fs.existsSync(candidate));
if (!executablePath) {
  console.error('Không tìm thấy Chrome. Đặt CHROME_PATH rồi chạy lại.');
  process.exit(1);
}

const server = await preview({
  root,
  preview: { port: 4174, strictPort: false, host: '127.0.0.1' },
  logLevel: 'warn',
});
const base = server.resolvedUrls?.local?.[0] || 'http://127.0.0.1:4174/';
// Ảnh tài liệu luôn chụp ở một thời điểm mẫu cố định để "Tối rồi, Tú ơi!" / "Còn 2 giờ" / tuần 6h40
// không đổi theo giờ chạy CI hay ban đêm.
const FIXED_NOW = new Date('2026-12-22T21:44:00+07:00').getTime();
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-first-run', '--disable-extensions', '--hide-scrollbars'],
});

async function createPage(viewport) {
  const context = await browser.newContext({
    viewport,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    reducedMotion: 'reduce',
  });
  await context.addInitScript((fixedNow) => {
    const NativeDate = Date;
    const offset = fixedNow - NativeDate.now();
    class FixedDate extends NativeDate {
      constructor(...args) {
        if (args.length === 0) super(NativeDate.now() + offset);
        else super(...args);
      }
      static now() {
        return NativeDate.now() + offset;
      }
    }
    window.Date = FixedDate;
  }, FIXED_NOW);
  const page = await context.newPage();
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

async function go(page, hash) {
  await page.evaluate((h) => {
    window.location.hash = h;
  }, hash);
  await page.waitForTimeout(500);
}

async function logLayout(page, label) {
  const size = await page.evaluate(() => {
    const scroller = document.querySelector('.page-scroll');
    return scroller ? { scrollHeight: scroller.scrollHeight, clientHeight: scroller.clientHeight } : null;
  });
  console.log(`  ${label}: ${JSON.stringify(size)}`);
  if (label === 'overview') {
    const boxes = await page.evaluate(() => {
      return ['.hero', '.kpis', '.attention-panel', '.courses-section', '.page-foot'].map((selector) => {
        const el = document.querySelector(selector);
        if (!el) return { selector, missing: true };
        const rect = el.getBoundingClientRect();
        return { selector, top: Math.round(rect.top), height: Math.round(rect.height), bottom: Math.round(rect.bottom) };
      });
    });
    console.log('   boxes:', JSON.stringify(boxes));
  }
}

try {
  const { context: desktopCtx, page: desktop } = await createPage({ width: 1440, height: 1120 });
  // Ảnh dashboard cao hơn để lấy trọn chiều dài nội dung (viewport 1120 bị cắt hàng thẻ thứ hai).
  await desktop.setViewportSize({ width: 1440, height: 1250 });
  await go(desktop, '#/overview');
  await logLayout(desktop, 'overview');
  await desktop.screenshot({ path: path.join(outDir, '01-dashboard.png') });
  await desktop.setViewportSize({ width: 1440, height: 1120 });
  await go(desktop, '#/courses');
  await logLayout(desktop, 'courses');
  await desktop.screenshot({ path: path.join(outDir, '02-courses.png') });
  await go(desktop, '#/courses/mdt');
  await logLayout(desktop, 'course detail');
  await desktop.screenshot({ path: path.join(outDir, '03-course-detail.png') });
  await go(desktop, '#/grades');
  await logLayout(desktop, 'grades');
  await desktop.screenshot({ path: path.join(outDir, '04-grades.png') });
  await go(desktop, '#/calendar');
  await logLayout(desktop, 'calendar');
  await desktop.screenshot({ path: path.join(outDir, '05-calendar.png') });
  await go(desktop, '#/planner');
  await logLayout(desktop, 'planner');
  await desktop.screenshot({ path: path.join(outDir, '06-gpa-planner.png') });
  await go(desktop, '#/settings');
  await logLayout(desktop, 'settings');
  await desktop.screenshot({ path: path.join(outDir, '07-settings.png') });
  await go(desktop, '#/tonight');
  await logLayout(desktop, 'tonight');
  await desktop.screenshot({ path: path.join(outDir, '11-tonight.png') });
  await go(desktop, '#/materials');
  await logLayout(desktop, 'materials');
  await desktop.screenshot({ path: path.join(outDir, '12-hoc-lieu.png') });
  await go(desktop, '#/assignments');
  await logLayout(desktop, 'assignments');
  await desktop.screenshot({ path: path.join(outDir, '13-bai-tap.png') });
  await go(desktop, '#/review');
  await logLayout(desktop, 'review');
  await desktop.screenshot({ path: path.join(outDir, '14-on-tap.png') });
  await go(desktop, '#/notes');
  await logLayout(desktop, 'notes');
  await desktop.screenshot({ path: path.join(outDir, '15-ghi-chu.png') });
  await go(desktop, '#/focus');
  await logLayout(desktop, 'focus');
  await desktop.screenshot({ path: path.join(outDir, '16-tap-trung.png') });
  await go(desktop, '#/inbox');
  await logLayout(desktop, 'inbox');
  await desktop.screenshot({ path: path.join(outDir, '17-thong-bao.png') });
  await go(desktop, '#/sync');
  await logLayout(desktop, 'sync');
  await desktop.screenshot({ path: path.join(outDir, '18-trung-tam-dong-bo.png') });
  await desktopCtx.close();

  const { context: mobileCtx, page: mobile } = await createPage({ width: 390, height: 844 });
  await go(mobile, '#/overview');
  await mobile.screenshot({ path: path.join(outDir, '08-mobile-dashboard.png') });
  await go(mobile, '#/materials');
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: path.join(outDir, '19-mobile-hoc-lieu.png') });
  await go(mobile, '#/focus');
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: path.join(outDir, '20-mobile-tap-trung.png') });
  await mobileCtx.close();

  const islandUrl = new URL('island.html', base).href;
  const { context: islandCtx, page: island } = await createPage({ width: 400, height: 400 });
  await island.goto(islandUrl, { waitUntil: 'networkidle' });
  await island.evaluate(() => document.fonts.ready);
  await island.waitForTimeout(350);
  await island.screenshot({ path: path.join(outDir, '09-island-collapsed.png') });
  await island.getByLabel('Mở rộng DuDu × UTH').click();
  await island.waitForTimeout(350);
  await island.setViewportSize({ width: 520, height: 520 });
  await island.waitForTimeout(250);
  const islandMetrics = await island.evaluate(() => {
    const exp = document.querySelector('.island-detail');
    return {
      expandedScrollHeight: exp?.scrollHeight,
      expandedClientHeight: exp?.clientHeight,
      pageScrollHeight: document.documentElement.scrollHeight,
    };
  });
  console.log('  island expanded metrics:', JSON.stringify(islandMetrics));
  await island.screenshot({ path: path.join(outDir, '10-island-expanded.png') });
  await islandCtx.close();

  console.log(`✓ Đã lưu screenshot vào ${path.relative(root, outDir)}/`);
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
