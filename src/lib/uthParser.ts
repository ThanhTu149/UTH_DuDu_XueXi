import type { Assessment, AssessmentKind, Course, CourseTone, TaskItem } from '../types';
import { round1 } from './date';

/**
 * Các hàm thuần trong file này chỉ nhận DOM/chuỗi, không gọi mạng — nhờ vậy có thể
 * chạy y hệt trong Electron main (linkedom) và trong unit test bằng jsdom.
 */

export function cleanText(value: string | null | undefined): string {
  return (value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function linesOf(el: Element): string[] {
  const chunks: string[] = [];
  const blockTags = new Set([
    'div', 'p', 'li', 'ul', 'ol', 'tr', 'td', 'th', 'table', 'tbody', 'thead',
    'section', 'article', 'header', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  ]);
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      chunks.push(node.textContent ?? '');
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    const tag = element.tagName.toLowerCase();
    if (tag === 'br') {
      chunks.push('\n');
      return;
    }
    const isBlock = blockTags.has(tag);
    if (isBlock) chunks.push('\n');
    for (const child of Array.from(element.childNodes)) walk(child);
    if (isBlock) chunks.push('\n');
  };
  walk(el);
  // DOMParser/DOM ảo không có innerText đáng tin cậy; tự chèn newline theo thẻ block/BR.
  return chunks.join('')
    .replace(/\u00a0/g, ' ')
    .split(/\r?\n+/)
    .map((line) => cleanText(line))
    .filter(Boolean);
}

export function parseNumber(value: string | null | undefined): number | null {
  if (value == null) return null;
  const text = value.replace(/\u00a0/g, ' ').replace(/,/g, '.');
  const match = text.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

export interface ParsedGradeRow {
  name: string;
  category?: string;
  weight: number | null;
  score: number | null;
  maxScore: number | null;
  percent: number | null;
  contribution: number | null;
  feedback?: string;
  isTotal: boolean;
  rawText: string;
}

export interface ParsedGradeReport {
  rows: ParsedGradeRow[];
  totalRows: ParsedGradeRow[];
}

interface GradeColumns {
  weight: number;
  grade: number;
  range: number;
  percent: number;
  feedback: number;
  contribution: number;
}

function findColumns(header: string[]): GradeColumns | null {
  const find = (re: RegExp) => header.findIndex((cell) => re.test(cell));
  const first = (header[0] ?? '').trim();
  const isHeaderRow =
    /^(mục điểm|grade item)$/i.test(first) ||
    (/trọng số|weight|tỷ lệ|tỉ lệ|phần trăm|percentage|điểm|grade/i.test(header.join(' ')) &&
      header.filter((cell) => /trọng số|calculated weight|^grade$|^điểm$|khoảng$|^range$|percentage|contribution|đóng góp/i.test(cell)).length >= 3);
  if (!isHeaderRow) return null;
  // UTH có cả báo cáo tiếng Việt và tiếng Anh (tuỳ môn): "Mục điểm / Trọng số…" hoặc "Grade item / Calculated weight…".
  const weight = find(/trọng số|calculated weight|^weight\b/i);
  const grade = header.findIndex(
    (cell) => /^(điểm|grade)$/i.test(cell.trim()) && !/tối đa|khoảng|item/i.test(cell),
  );
  const percent = find(/tỷ lệ|tỉ lệ|phần trăm|percentage/i);
  return {
    weight,
    grade,
    range: find(/khoảng|^range$/i),
    percent,
    feedback: find(/phản hồi|feedback/i),
    contribution: find(/đóng góp|contribution/i),
  };
}

function parseRange(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').replace(/,/g, '.');
  const two = normalized.match(/(\d+(?:\.\d+)?)\s*(?:–|—|-|đến)\s*(\d+(?:\.\d+)?)/i);
  if (two) {
    const max = Number(two[2]);
    return Number.isFinite(max) && max > 0 ? max : null;
  }
  return null;
}

/**
 * Đọc bảng "Báo cáo người dùng" của Moodle (grade/report/user/index.php).
 * Chấp nhận cả bảng có đầy đủ cột như UTH và bảng thiếu một số cột.
 */
export function parseGradeReport(doc: Document): ParsedGradeReport {
  const tables = Array.from(doc.querySelectorAll('table'));
  let best: {
    table: HTMLTableElement;
    columns: GradeColumns;
    headerIndex: number;
    rows: HTMLTableRowElement[];
    isMain: boolean;
  } | null = null;
  for (const table of tables as HTMLTableElement[]) {
    const rows = Array.from(table.querySelectorAll('tr'));
    for (let i = 0; i < rows.length; i += 1) {
      const cells = Array.from(rows[i].children).map((c) => cleanText(c.textContent));
      const columns = findColumns(cells);
      if (columns) {
        // Ưu tiên bảng có tiêu đề "Mục điểm" (bảng điểm chính), tránh bảng điều hướng.
        const isMain = cells.some((cell) => /mục điểm/i.test(cell));
        if (isMain || !best) best = { table, columns, headerIndex: i, rows, isMain };
        break;
      }
    }
    if (best?.isMain) break;
  }
  if (!best) return { rows: [], totalRows: [] };

  const { columns, headerIndex, rows } = best;
  const parsed: ParsedGradeRow[] = [];
  for (let i = headerIndex + 1; i < rows.length; i += 1) {
    const cellEls = Array.from(rows[i].children).filter(
      (el) => el.tagName === 'TH' || el.tagName === 'TD',
    );
    if (!cellEls.length) continue;
    const cells = cellEls.map((el) => cleanText(el.textContent));
    if (cells.some((text) => /^mục điểm$/i.test(text))) continue;
    if (cells.every((text) => !text)) continue;

    const nameLines = linesOf(cellEls[0]);
    const rawText = nameLines.join(' ');
    if (!rawText) continue;
    if (/^mục điểm$/i.test(rawText)) continue;

    const isTotal = /tổng khóa học|tổng hợp|course total/i.test(rawText);
    let category: string | undefined;
    let name = rawText;
    if (isTotal) {
      name = nameLines[nameLines.length - 1] || rawText;
      category = 'Tổng hợp';
    } else if (nameLines.length > 1) {
      category = nameLines[0];
      name = nameLines.slice(1).join(' ');
    }

    const cellAt = (index: number) => (index >= 0 && index < cells.length ? cells[index] : '');
    const weight = parseNumber(cellAt(columns.weight));
    const score = parseNumber(cellAt(columns.grade));
    const rangeText = cellAt(columns.range);
    const maxScore = parseRange(rangeText) ?? (score != null ? 10 : null);
    const percent = parseNumber(cellAt(columns.percent));
    const contribution = parseNumber(cellAt(columns.contribution));
    const feedback = columns.feedback >= 0 ? cellAt(columns.feedback) : '';

    // Bỏ các hàng chỉ để trang trí / heading không có số liệu.
    if (weight == null && score == null && percent == null) continue;

    parsed.push({
      name,
      category,
      weight,
      score,
      maxScore,
      percent,
      contribution,
      feedback: feedback && feedback !== '-' ? feedback : undefined,
      isTotal,
      rawText,
    });
  }

  return { rows: parsed.filter((row) => !row.isTotal), totalRows: parsed.filter((row) => row.isTotal) };
}

export function guessAssessmentKind(name: string, category?: string): AssessmentKind {
  const haystack = `${category ?? ''} ${name}`.toLocaleLowerCase('vi');
  if (/điểm danh|chuyên cần/.test(haystack)) return 'attendance';
  if (/giữa kỳ|giữa kì/.test(haystack)) return 'midterm';
  if (/cuối kỳ|cuối kì|thi/.test(haystack)) return 'final';
  if (/đồ án|dự án|project/.test(haystack)) return 'project';
  if (/bài tập|báo cáo|thực hành|writing/.test(haystack)) return 'assignment';
  if (/trắc nghiệm|quiz|kiểm tra|test/.test(haystack)) return 'quiz';
  if (/điểm danh|chuyên cần|chuyên đề/.test(haystack)) return 'attendance';
  return 'other';
}

export function assessmentFromGradeRow(row: ParsedGradeRow, courseId: string, index: number): Assessment {
  const kind = guessAssessmentKind(row.name, row.category);
  const score = row.score;
  let status: Assessment['status'];
  if (score != null) status = 'graded';
  else status = 'not-graded';

  return {
    id: `${courseId}-grade-${index}`,
    name: row.name,
    kind,
    weight: row.weight ?? 0,
    score,
    maxScore: row.maxScore ?? 10,
    status,
    ...(row.feedback ? { note: row.feedback } : {}),
  };
}

export interface CleanTitle {
  name: string;
  code?: string;
  term?: string;
}

/** Rút tên môn + mã lớp từ fullname LMS kiểu "[HKI2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT". */
export function cleanCourseTitle(fullname: string, fallbackCode?: string): CleanTitle {
  let text = cleanText(fullname);
  let term: string | undefined;
  const termMatch = text.match(/\[(HK[^\]]{1,20})\]/i);
  if (termMatch) term = termMatch[1].replace(/\s+/g, '');
  text = text.replace(/^\[[^\]]+\]\s*-\s*\[[^\]]+\]\s*-\s*/, '');
  const parts = text.split(/\s+-\s+/).map((part) => cleanText(part)).filter(Boolean);
  let code: string | undefined;
  if (parts.length > 1) {
    for (let i = parts.length - 1; i >= 1; i -= 1) {
      const candidate = parts[i];
      if (
        candidate.length <= 24 &&
        (/\d/.test(candidate) || /^[A-Z0-9_.]+$/.test(candidate) || candidate.includes('_'))
      ) {
        code = candidate;
        parts.splice(i, 1);
        break;
      }
    }
  }
  let name = parts.join(' - ').trim();
  if (!name) name = text.trim();
  if (!code) {
    const fallback = cleanText(fallbackCode);
    if (fallback && fallback.length <= 30 && !/^\[?HKI/i.test(fallback)) code = fallback;
  }
  return { name, code, term };
}

/** "HKI2627" → "Học kỳ I · 2026–2027" (hỗ trợ cả HKII / HK1 / HK2). */
export function termLabelFromCode(term?: string): string | undefined {
  if (!term) return undefined;
  const match = term.trim().match(/^HK\s*(II|I|2|1)[\s._-]*(\d{2})[\s-]*(\d{2})$/i);
  if (!match) return undefined;
  const raw = match[1].toUpperCase();
  const roman = raw === '1' ? 'I' : raw === '2' ? 'II' : raw;
  return `Học kỳ ${roman} · 20${match[2]}–20${match[3]}`;
}

export interface UthCourseLink {
  id: string;
  fullname: string;
  shortname?: string;
  idnumber?: string;
  url?: string;
}

export function parseCourseLinksFromHtml(doc: Document, baseUrl = 'https://courses.ut.edu.vn'): UthCourseLink[] {
  const byId = new Map<string, UthCourseLink>();
  const anchors = Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href*="course/view.php"]'));
  for (const anchor of anchors) {
    let url: URL;
    try {
      url = new URL(anchor.getAttribute('href') ?? '', baseUrl);
    } catch {
      continue;
    }
    const id = url.searchParams.get('id');
    if (!id || !/^\d+$/.test(id)) continue;
    const text = cleanText(anchor.textContent);
    if (!text || text.length < 2) continue;
    if (/^(khóa học|khoá học|course|xem thêm|quay lại)$/i.test(text)) continue;
    const existing = byId.get(id);
    if (!existing || text.length > existing.fullname.length) {
      byId.set(id, { id, fullname: text, url: url.toString() });
    }
  }
  return Array.from(byId.values());
}

export function toneForIndex(index: number): CourseTone {
  const tones: CourseTone[] = ['indigo', 'sky', 'violet', 'teal', 'amber', 'rose'];
  return tones[index % tones.length];
}

export interface CourseFromReportInput {
  id: string;
  fullname: string;
  shortname?: string;
  idnumber?: string;
  url?: string;
  report: ParsedGradeReport;
  index: number;
  credits?: number;
  lecturer?: string;
}

export function courseFromGradeReport(input: CourseFromReportInput): Course {
  const cleaned = cleanCourseTitle(input.fullname, input.shortname || input.idnumber);
  const assessments = input.report.rows.map((row, idx) => assessmentFromGradeRow(row, input.id, idx));

  const total = input.report.totalRows[0];
  const weighted = assessments.filter((a) => a.weight > 0);
  const totalWeight = weighted.reduce((sum, a) => sum + a.weight, 0);
  const gradedWeight = weighted
    .filter((a) => a.score != null)
    .reduce((sum, a) => sum + a.weight, 0);
  let progress: number | undefined;
  if (totalWeight > 0) progress = Math.max(0, Math.min(100, Math.round((gradedWeight / totalWeight) * 100)));

  // Chỉ tin cột "Điểm" tổng của Moodle khi toàn bộ trọng số đã có điểm.
  // Nếu còn đầu điểm chưa chấm, Moodle có thể tính khác (coi như 0); khi đó để trống
  // để analytics tự tính trên phần trọng số đã chấm (nhất quán với công thức kế hoạch kéo điểm).
  let currentScore: number | undefined;
  const fullyGraded = totalWeight > 0 && Math.abs(totalWeight - gradedWeight) < 0.05;
  if (fullyGraded) {
    if (total?.percent != null) currentScore = round1(total.percent / 10);
    else if (total?.score != null && total.maxScore) currentScore = round1((total.score / total.maxScore) * 10);
  }

  return {
    id: input.id,
    code: cleaned.code || input.shortname || input.idnumber || `MON-${input.id}`,
    name: cleaned.name || input.fullname,
    shortName: cleaned.name || undefined,
    credits: input.credits ?? 0,
    lecturer: input.lecturer,
    tone: toneForIndex(input.index),
    currentScore,
    progress,
    url: input.url,
    assessments,
  };
}

/** Response của core_course_get_enrolled_courses_by_timeline_classification. */
export interface MoodleCourseJson {
  id: number | string;
  fullname?: string;
  shortname?: string;
  idnumber?: string;
  displayname?: string;
  lastaccess?: number;
}

export function parseMoodleCoursesJson(courses: MoodleCourseJson[], baseUrl: string): UthCourseLink[] {
  const out: UthCourseLink[] = [];
  const base = baseUrl.replace(/\/+$/, '');
  for (const item of courses) {
    if (item.id == null) continue;
    const id = String(item.id);
    const fullname = item.fullname || item.displayname || item.shortname || `Môn ${id}`;
    out.push({
      id,
      fullname,
      shortname: item.shortname,
      idnumber: item.idnumber,
      url: `${base}/course/view.php?id=${id}`,
    });
  }
  return out;
}

export interface MoodleCalendarEvent {
  id?: number | string;
  name?: string;
  activityname?: string;
  timesort?: number;
  timestart?: number;
  courseid?: number | string;
  course?: { id?: number | string; fullname?: string };
  modulename?: string;
  eventtype?: string;
  url?: string;
  action?: { url?: string; name?: string };
  isactionevent?: boolean;
}

/** Biến event "hành động" (deadline, lịch thi…) của Moodle thành TaskItem. */
function isDeadlineCalendarEvent(event: MoodleCalendarEvent): boolean {
  if (event.isactionevent === false) return false;
  const mod = (event.modulename || '').toLowerCase();
  if (mod === 'course' || mod === 'category' || mod === 'user') return false;
  // 'open' chỉ là thời điểm mở quiz/assignment, không phải hạn nộp.
  if ((event.eventtype || '').toLowerCase() === 'open') return false;
  return true;
}

export function tasksFromCalendarEvents(events: MoodleCalendarEvent[]): TaskItem[] {
  const tasks: TaskItem[] = [];
  for (const event of events) {
    const time = Number(event.timesort || event.timestart || 0);
    const eventName = cleanText(event.activityname || event.name);
    if (!time || !eventName) continue;
    if (!isDeadlineCalendarEvent(event)) continue;
    const mod = (event.modulename || '').toLowerCase();
    const kind: AssessmentKind =
      mod === 'quiz'
        ? 'quiz'
        : mod === 'assign'
          ? 'assignment'
          : /(^|\s)thi(\s|$)/i.test(eventName)
            ? 'final'
            : 'other';
    tasks.push({
      id: `uth-event-${event.id ?? `${time}-${eventName}`}`,
      courseId: (event.courseid ?? event.course?.id) != null ? String(event.courseid ?? event.course?.id) : undefined,
      title: eventName,
      detail: event.eventtype ? `Lịch UTH · ${event.eventtype}` : 'Lịch UTH',
      dueAt: new Date(time * 1000).toISOString(),
      kind,
      url: event.url ?? event.action?.url,
    });
  }
  return tasks.sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
}

/** Gắn dueAt từ event vào assessment nếu tên trùng (giúp thấy deadline của quiz/assignment). */
export function enrichAssessmentsWithEvents(courses: Course[], events: MoodleCalendarEvent[]): Course[] {
  const byCourse = new Map<string, MoodleCalendarEvent[]>();
  for (const event of events) {
    if (!isDeadlineCalendarEvent(event)) continue;
    const cid = event.courseid ?? event.course?.id;
    if (cid == null) continue;
    const key = String(cid);
    const list = byCourse.get(key) ?? [];
    list.push(event);
    byCourse.set(key, list);
  }
  const norm = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  return courses.map((course) => {
    const events = byCourse.get(course.id);
    if (!events?.length) return course;
    return {
      ...course,
      assessments: course.assessments.map((a) => {
        // Kể cả đầu điểm đã chấm vẫn giữ dueAt/url để lịch sử đúng và để task event
        // trùng tên bị dedupe thay vì sống sót thành một deadline "quá hạn" ảo.
        if (a.dueAt) return a;
        const key = norm(a.name);
        const found = events.find((e) => {
          const eName = norm(e.activityname || e.name || '');
          return eName === key || eName.includes(key) || key.includes(eName);
        });
        if (!found) return a;
        const due = Number(found.timesort || found.timestart || 0);
        if (!due) return a;
        const iso = new Date(due * 1000).toISOString();
        return {
          ...a,
          dueAt: iso,
          url: a.url ?? found.url ?? found.action?.url,
          // Bảng điểm không nói em đã nộp hay chưa — quá hạn chỉ là quá hạn, không tự gán "missing".
          status: a.status === 'not-graded' ? ('upcoming' as const) : a.status,
        };
      }),
    };
  });
}

/** Kiểm tra độ tin cậy tối thiểu trước khi ghi đè snapshot hiện có. */
export function isUsableUthCourses(courses: Course[]): boolean {
  return courses.length > 0 && courses.some((course) => course.assessments.length > 0);
}
