import { session } from 'electron';
import { parseHTML } from 'linkedom';
import type {
  Course,
  DesktopSyncResult,
  TaskItem,
  UthSyncPayload,
} from '../src/types';
import {
  cleanCourseTitle,
  cleanText,
  courseFromGradeReport,
  enrichAssessmentsWithEvents,
  isUsableUthCourses,
  parseCourseLinksFromHtml,
  parseGradeReport,
  parseMoodleCoursesJson,
  tasksFromCalendarEvents,
  termLabelFromCode,
  type MoodleCalendarEvent,
  type MoodleCourseJson,
  type UthCourseLink,
} from '../src/lib/uthParser';

export const UTH_ORIGIN = 'https://courses.ut.edu.vn';
export const UTH_PARTITION = 'persist:uth';
const UTH_REQUEST_TIMEOUT_MS = 25_000;

function uthSession() {
  return session.fromPartition(UTH_PARTITION);
}

class LoginRequiredError extends Error {}

function stringifyError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function parseDoc(html: string): Document {
  const { document } = parseHTML(html);
  return document as unknown as Document;
}

function looksLikeLogin(html: string): boolean {
  return /name=["']logintoken["']/i.test(html) || /id=["']login["']/i.test(html);
}

function readSesskey(html: string): string {
  const match = html.match(/"sesskey"\s*:\s*"([^"]+)"/);
  return match?.[1] ?? '';
}

interface FetchedPage {
  text: string;
  finalUrl: string;
  status: number;
}

async function uthFetch(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UTH_REQUEST_TIMEOUT_MS);
  try {
    return await uthSession().fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === 'AbortError' || error.name === 'TimeoutError' || /aborted/i.test(error.message))
    ) {
      throw new Error('UTH phản hồi quá lâu (quá 25 giây). Kiểm tra kết nối mạng rồi thử lại.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchPage(url: string): Promise<FetchedPage> {
  const response = await uthFetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'text/html,application/xhtml+xml' },
  });
  const text = await response.text();
  if (response.status >= 400) {
    throw new Error(`Máy chủ UTH phản hồi lỗi ${response.status} khi mở ${url}.`);
  }
  return { text, finalUrl: response.url || url, status: response.status };
}

function isLoginPage(page: FetchedPage): boolean {
  return /\/login(?:\/|\.php|$)/i.test(page.finalUrl) || looksLikeLogin(page.text);
}

async function moodleAjax<T>(sesskey: string, methodname: string, args: Record<string, unknown>): Promise<T> {
  const url = `${UTH_ORIGIN}/lib/ajax/service.php?sesskey=${encodeURIComponent(sesskey)}&info=${encodeURIComponent(methodname)}`;
  const response = await uthFetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{ index: 0, methodname, args }]),
  });
  const text = await response.text();
  if (response.status >= 400) {
    throw new Error(`Moodle AJAX phản hồi lỗi ${response.status}.`);
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('Moodle trả về dữ liệu không phải JSON — phiên đăng nhập có thể đã hết hạn.');
  }
  if (!Array.isArray(json)) throw new Error('Moodle AJAX không trả về mảng kết quả.');
  const first = json[0] as { error?: boolean; data?: T; exception?: { message?: string } };
  if (first?.error) throw new Error(first.exception?.message || 'Moodle từ chối yêu cầu AJAX.');
  return first.data as T;
}

export async function checkUthAuth(): Promise<boolean> {
  try {
    const page = await fetchPage(`${UTH_ORIGIN}/my/courses.php`);
    return !isLoginPage(page);
  } catch {
    return false;
  }
}

export async function logoutUth(): Promise<{ ok: boolean; message: string }> {
  try {
    const ses = uthSession();
    await ses.clearStorageData();
    await ses.clearCache();
    return { ok: true, message: 'Đã đăng xuất UTH và xoá phiên đăng nhập khỏi cửa sổ UTH.' };
  } catch (error) {
    return { ok: false, message: `Không xoá được phiên đăng nhập: ${stringifyError(error)}` };
  }
}

async function resolveCourseLinks(
  sesskey: string,
  fallbackPage: FetchedPage,
  warnings: string[],
): Promise<UthCourseLink[]> {
  const errors: string[] = [];
  // Ưu tiên "inprogress" để không trộn môn của học kỳ cũ vào GPA hiện tại.
  for (const classification of ['inprogress', 'all']) {
    try {
      const data = await moodleAjax<{ courses?: MoodleCourseJson[] } | MoodleCourseJson[]>(
        sesskey,
        'core_course_get_enrolled_courses_by_timeline_classification',
        { classification, limit: 100, offset: 0, sort: 'fullname' },
      );
      const list = Array.isArray(data) ? data : (data?.courses ?? []);
      if (list.length) {
        if (classification === 'all') {
          warnings.push('Không xác định được học kỳ đang học; đã lấy toàn bộ môn đã ghi danh.');
        }
        return parseMoodleCoursesJson(list, UTH_ORIGIN);
      }
    } catch (error) {
      errors.push(stringifyError(error));
    }
  }

  const links = parseCourseLinksFromHtml(parseDoc(fallbackPage.text), UTH_ORIGIN);
  if (links.length) return links;

  if (errors.length) warnings.push(`Không lấy được danh sách môn qua Moodle AJAX: ${errors[0]}`);
  return [];
}

function extractEvents(data: unknown): MoodleCalendarEvent[] | null {
  if (Array.isArray(data)) return data as MoodleCalendarEvent[];
  if (data && typeof data === 'object' && Array.isArray((data as { events?: unknown }).events)) {
    return (data as { events: MoodleCalendarEvent[] }).events;
  }
  return null;
}

async function getCalendarEvents(sesskey: string, warnings: string[]): Promise<MoodleCalendarEvent[]> {
  const nowSec = Math.floor(Date.now() / 1000);
  const attempts: Array<[string, Record<string, unknown>]> = [
    [
      'core_calendar_get_action_events_by_timesort',
      {
        timesortfrom: nowSec - 86_400,
        timesortto: nowSec + 45 * 86_400,
        aftereventid: 0,
        limitnum: 100,
        limittononsuspendedevents: true,
      },
    ],
    ['core_calendar_get_calendar_upcoming_view', { courseid: 0, categoryid: 0 }],
  ];
  const errors: string[] = [];
  for (const [method, args] of attempts) {
    try {
      const data = await moodleAjax<unknown>(sesskey, method, args);
      const events = extractEvents(data);
      if (events?.length) return events;
    } catch (error) {
      errors.push(stringifyError(error));
    }
  }
  if (errors.length) warnings.push(`Không lấy được lịch/deadline từ UTH: ${errors[0]}`);
  return [];
}

function normalizeName(text: string): string {
  return text
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export async function syncUth(): Promise<DesktopSyncResult> {
  try {
    const page = await fetchPage(`${UTH_ORIGIN}/my/courses.php`);
    if (isLoginPage(page)) {
      return {
        ok: false,
        status: 'need-login',
        message: 'Bạn chưa đăng nhập UTH hoặc phiên đã hết hạn. Bấm Đăng nhập UTH để đồng bộ nhé.',
      };
    }
    const sesskey = readSesskey(page.text);
    if (!sesskey) {
      return {
        ok: false,
        status: 'need-login',
        message: 'Không đọc được sesskey của UTH — hãy đăng nhập lại để đồng bộ.',
      };
    }

    const warnings: string[] = [];
    const links = await resolveCourseLinks(sesskey, page, warnings);
    if (!links.length) {
      return {
        ok: false,
        status: 'error',
        message: 'Không tìm thấy môn học nào trong tài khoản UTH. Hãy kiểm tra bạn đã đăng nhập đúng tài khoản chưa.',
      };
    }

    const courses: Course[] = [];
    for (let i = 0; i < links.length; i += 1) {
      const link = links[i];
      const cleaned = cleanCourseTitle(link.fullname, link.shortname || link.idnumber);
      try {
        const gradePage = await fetchPage(`${UTH_ORIGIN}/grade/report/user/index.php?id=${link.id}`);
        if (/\/login(?:\/|\.php|$)/i.test(gradePage.finalUrl) || looksLikeLogin(gradePage.text)) {
          throw new LoginRequiredError('Phiên UTH đã hết hạn khi đang đọc bảng điểm.');
        }
        const report = parseGradeReport(parseDoc(gradePage.text));
        const course = courseFromGradeReport({
          id: link.id,
          fullname: link.fullname,
          shortname: link.shortname,
          idnumber: link.idnumber,
          url: link.url ?? `${UTH_ORIGIN}/course/view.php?id=${link.id}`,
          report,
          index: i,
          credits: 1,
        });
        // Bảng điểm Moodle không có số tín chỉ → tạm tính 1 tín chỉ/môn.
        course.creditsEstimated = true;
        course.shortName = cleaned.name || course.name;
        if (!report.rows.length) {
          warnings.push(`Môn ${cleaned.name || link.fullname}: không đọc được bảng điểm (có thể môn chưa bật báo cáo điểm).`);
        }
        courses.push(course);
      } catch (error) {
        if (error instanceof LoginRequiredError) {
          return { ok: false, status: 'need-login', message: error.message };
        }
        warnings.push(`Môn ${cleaned.name || link.fullname}: ${stringifyError(error)}`);
      }
    }

    if (!courses.length) {
      return { ok: false, status: 'error', message: 'Không đọc được môn nào từ UTH. Chi tiết nằm trong phần Cảnh báo.' };
    }
    if (!isUsableUthCourses(courses)) {
      return {
        ok: false,
        status: 'error',
        message: 'Không đọc được đầu điểm nào từ UTH — giữ nguyên dữ liệu cũ để tránh ghi đè nhầm.',
      };
    }
    warnings.push('LMS không cung cấp số tín chỉ: mỗi môn đang được tạm tính 1 tín chỉ trong GPA.');

    const events = await getCalendarEvents(sesskey, warnings);
    const enriched = events.length ? enrichAssessmentsWithEvents(courses, events) : courses;
    const tasks: TaskItem[] = tasksFromCalendarEvents(events).filter((task) => {
      const course = enriched.find((item) => item.id === task.courseId);
      if (!course) return true;
      const key = normalizeName(task.title);
      return !course.assessments.some(
        (assessment) => assessment.dueAt === task.dueAt && normalizeName(assessment.name) === key,
      );
    });

    let term: string | undefined;
    for (const link of links) {
      const cleaned = cleanCourseTitle(link.fullname, link.shortname || link.idnumber);
      if (cleaned.term) {
        term = cleaned.term;
        break;
      }
    }
    const termLabel = termLabelFromCode(term);
    const profile: UthSyncPayload['profile'] = {};
    if (term) profile.term = term;
    if (termLabel) profile.termLabel = termLabel;
    profile.university = 'UTH';

    const scored = courses.filter((course) => course.assessments.some((a) => a.score != null)).length;
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: new Date().toISOString(),
      courses: enriched,
      tasks,
      profile,
      warnings,
    };
    return {
      ok: true,
      status: 'synced',
      message: `Đã đồng bộ ${courses.length} môn từ UTH (${scored} môn có điểm)${warnings.length ? ` · ${warnings.length} cảnh báo nhỏ` : ''}.`,
      payload,
    };
  } catch (error) {
    return {
      ok: false,
      status: 'error',
      message: `Không đồng bộ được UTH: ${stringifyError(error)}`,
    };
  }
}

// Tránh tree-shaking cảnh báo unused helper (cleanText dùng gián tiếp qua parser).
export { cleanText };
