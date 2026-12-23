import { session } from 'electron';
import { parseHTML } from 'linkedom';
import type {
  Course,
  DesktopSyncResult,
  StudentProfile,
  TaskItem,
  UthSyncReport,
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

export interface FetchedPage {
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

/**
 * Đăng nhập trực tiếp bằng tài khoản/mật khẩu (Moodle form login + logintoken).
 * Dùng khi người dùng chọn "Ghi nhớ đăng nhập" hoặc app tự đăng nhập lại bằng
 * tài khoản đã lưu mã hoá. Không ghi mật khẩu ra log.
 */
export async function loginWithCredentials(
  username: string,
  password: string,
): Promise<{ ok: boolean; status: 'logged-in' | 'error'; message: string }> {
  try {
    const user = username.trim();
    if (!user || !password) {
      return { ok: false, status: 'error', message: 'Tài khoản và mật khẩu không được để trống.' };
    }
    // Luôn xác minh đúng cặp tài khoản/mật khẩu vừa nhập. Nếu đang có phiên cũ
    // (vd. bấm "Đổi tài khoản"), phải xoá phiên trước — không được early-return
    // "phiên đang hoạt động" rồi lưu một mật khẩu chưa được kiểm chứng.
    const cleared = await logoutUth();
    if (!cleared.ok) {
      return { ok: false, status: 'error', message: cleared.message };
    }
    const loginPage = await fetchPage(`${UTH_ORIGIN}/login/index.php`);
    if (!isLoginPage(loginPage)) {
      return {
        ok: false,
        status: 'error',
        message: 'Không mở được form đăng nhập UTH để xác minh tài khoản — thử lại giúp mình nhé.',
      };
    }
    const doc = parseDoc(loginPage.text);
    const token =
      doc.querySelector('input[name="logintoken"]')?.getAttribute('value') ??
      loginPage.text.match(/name=["']logintoken["']\s+value=["']([^"']+)["']/)?.[1] ??
      '';
    const form = doc.querySelector('form#login') ?? doc.querySelector('form.login-form');
    const rawAction = form?.getAttribute('action') || `${UTH_ORIGIN}/login/index.php`;
    const postUrl = new URL(rawAction, loginPage.finalUrl || `${UTH_ORIGIN}/login/index.php`).toString();
    const params = new URLSearchParams();
    params.set('username', user);
    params.set('password', password);
    if (token) params.set('logintoken', token);
    if (doc.querySelector('input[name="anchor"]')) params.set('anchor', '');

    const response = await uthFetch(postUrl, {
      method: 'POST',
      credentials: 'include',
      redirect: 'follow',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'text/html,application/xhtml+xml',
        Origin: UTH_ORIGIN,
        Referer: `${UTH_ORIGIN}/login/index.php`,
      },
      body: params.toString(),
    });
    const text = await response.text();
    if (response.status >= 400) {
      return { ok: false, status: 'error', message: `Máy chủ UTH phản hồi lỗi ${response.status} khi đăng nhập.` };
    }
    // Lưu ý: session.fetch có thể trả response.url rỗng dù đã follow redirect,
    // nên ưu tiên nhận biết form đăng nhập trong nội dung trả về.
    const finalUrl = response.url || '';
    if ((finalUrl && /\/login(?:\/|\.php|$)/i.test(finalUrl)) || looksLikeLogin(text)) {
      const respDoc = parseDoc(text);
      const rawError = cleanText(
        respDoc.querySelector('.loginerrors .alert, .loginerrors, .alert-danger, [data-region="login-error"]')?.textContent,
      );
      return {
        ok: false,
        status: 'error',
        message: rawError
          ? rawError.slice(0, 240)
          : 'Sai tài khoản hoặc mật khẩu UTH — kiểm tra lại rồi thử nhé.',
      };
    }
    const confirmed = await checkUthAuth();
    if (!confirmed) {
      return { ok: false, status: 'error', message: 'Đăng nhập chưa được xác nhận bởi UTH — thử lại giúp mình nhé.' };
    }
    return { ok: true, status: 'logged-in', message: 'Đăng nhập UTH thành công.' };
  } catch (error) {
    return { ok: false, status: 'error', message: `Không đăng nhập được UTH: ${stringifyError(error)}` };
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

function normalizeCalendarEvents(events: MoodleCalendarEvent[]): MoodleCalendarEvent[] {
  return events.map((event) => {
    const courseId = event.courseid ?? event.course?.id;
    const actionUrl = event.action?.url;
    return {
      ...event,
      ...(courseId != null ? { courseid: courseId } : {}),
      ...(actionUrl && !event.url ? { url: actionUrl } : {}),
    };
  });
}

interface CalendarFetchResult {
  events: MoodleCalendarEvent[];
  ok: boolean;
  error?: string;
}

/**
 * Lấy action events theo cửa sổ thời gian, phân trang bằng aftereventid.
 * Moodle giới hạn limitnum ≤ 50, nên một lần gọi không đủ cho cả học kỳ.
 */
async function fetchActionEventsByTimesort(sesskey: string, fromSec: number, toSec: number): Promise<MoodleCalendarEvent[]> {
  const byId = new Map<string, MoodleCalendarEvent>();
  let afterEventId = 0;
  for (let page = 0; page < 12; page += 1) {
    const data = await moodleAjax<unknown>(sesskey, 'core_calendar_get_action_events_by_timesort', {
      timesortfrom: fromSec,
      timesortto: toSec,
      aftereventid: afterEventId,
      limitnum: 50,
      limittononsuspendedevents: true,
    });
    const batch = extractEvents(data);
    if (batch === null) throw new Error('phản hồi không có danh sách sự kiện.');
    if (!batch.length) break;
    for (const event of batch) {
      const key =
        event.id != null
          ? String(event.id)
          : `${event.name ?? event.activityname ?? ''}|${event.timesort ?? event.timestart ?? ''}|${event.courseid ?? event.course?.id ?? ''}`;
      byId.set(key, event);
    }
    if (batch.length < 50) break;
    const lastId = Number(batch[batch.length - 1].id);
    // Không có id để phân trang (hoặc server lặp lại trang cũ) → dừng tránh lặp vô hạn.
    if (!Number.isFinite(lastId) || lastId === afterEventId) break;
    afterEventId = lastId;
  }
  return [...byId.values()];
}

async function getCalendarEvents(sesskey: string, warnings: string[]): Promise<CalendarFetchResult> {
  const nowSec = Math.floor(Date.now() / 1000);
  const errors: string[] = [];
  try {
    // Lùi 120 ngày để vẫn thấy deadline quá hạn trong học kỳ; tiến 180 ngày để thấy đồ án cuối kỳ.
    // Trước đây chỉ lùi 1 ngày nên deadline quá hạn >1 ngày biến mất sau lần đồng bộ kế tiếp.
    const events = await fetchActionEventsByTimesort(sesskey, nowSec - 120 * 86_400, nowSec + 180 * 86_400);
    return { events: normalizeCalendarEvents(events), ok: true };
  } catch (error) {
    errors.push(stringifyError(error));
  }
  try {
    const data = await moodleAjax<unknown>(sesskey, 'core_calendar_get_calendar_upcoming_view', {
      courseid: 0,
      categoryid: 0,
    });
    const events = extractEvents(data);
    if (events) return { events: normalizeCalendarEvents(events), ok: true };
    errors.push('core_calendar_get_calendar_upcoming_view: phản hồi không có danh sách sự kiện.');
  } catch (error) {
    errors.push(stringifyError(error));
  }
  const error = errors[0] || 'Không rõ lỗi lịch UTH.';
  warnings.push(`Không lấy được lịch/deadline từ UTH: ${error}`);
  return { events: [], ok: false, error };
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('vi');
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase('vi');
}

/** Lấy tên/chữ viết tắt thật từ trang hồ sơ UTH (best-effort, không chặn sync nếu lỗi). */
async function fetchProfileIdentity(): Promise<Partial<StudentProfile>> {
  try {
    const page = await fetchPage(`${UTH_ORIGIN}/user/profile.php`);
    if (isLoginPage(page)) return {};
    const doc = parseDoc(page.text);
    const heading = cleanText(
      doc.querySelector('.page-header-headings h3, .page-header-headings h1, .page-header-headings h2')?.textContent,
    );
    let name = heading;
    if (!name || /hồ sơ|profile|người dùng|user/i.test(name)) {
      const titleName = cleanText(doc.title).split(':')[0]?.trim() ?? '';
      if (titleName && titleName.length <= 80 && !/hồ sơ|profile|người dùng|user/i.test(titleName)) name = titleName;
    }
    if (!name || name.length < 2 || name.length > 80) return {};
    const initials = cleanText(doc.querySelector('.userinitials')?.textContent) || initialsFromName(name);
    return { name, initials: initials.slice(0, 4) };
  } catch {
    return {};
  }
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
    const okCourseIds: string[] = [];
    const failedCourseIds: string[] = [];
    const emptyCourseIds: string[] = [];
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
        okCourseIds.push(link.id);
        if (!report.rows.length) {
          emptyCourseIds.push(link.id);
          warnings.push(`Môn ${cleaned.name || link.fullname}: không đọc được bảng điểm (có thể môn chưa bật báo cáo điểm).`);
        }
        courses.push(course);
      } catch (error) {
        if (error instanceof LoginRequiredError) {
          return { ok: false, status: 'need-login', message: error.message };
        }
        failedCourseIds.push(link.id);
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
    if (failedCourseIds.length) {
      warnings.push(
        `Không đọc được ${failedCourseIds.length}/${links.length} môn — dữ liệu cũ của các môn đó (nếu có) sẽ được giữ lại.`,
      );
    }

    const calendar = await getCalendarEvents(sesskey, warnings);
    const events = calendar.events;
    const enriched = events.length ? enrichAssessmentsWithEvents(courses, events) : courses;
    const tasks: TaskItem[] = tasksFromCalendarEvents(events).filter((task) => {
      const course = enriched.find((item) => item.id === task.courseId);
      if (!course) return true;
      const key = normalizeName(task.title);
      // Event trùng tên với một đầu điểm (kể cả đã chấm) được đại diện bởi assessment đó;
      // không tạo thêm task "quá hạn" riêng chỉ vì dueAt lệch vài giây hoặc đã có điểm.
      return !course.assessments.some((assessment) => normalizeName(assessment.name) === key);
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
    const identity = await fetchProfileIdentity();
    const profile: UthSyncPayload['profile'] = { ...identity };
    if (term) profile.term = term;
    if (termLabel) profile.termLabel = termLabel;
    profile.university = 'UTH';

    const at = new Date().toISOString();
    const report: UthSyncReport = {
      at,
      coursesTotal: links.length,
      coursesOk: okCourseIds,
      coursesFailed: failedCourseIds,
      coursesEmpty: emptyCourseIds,
      calendarOk: calendar.ok,
      ...(calendar.error ? { calendarError: calendar.error } : {}),
      profileOk: Boolean(identity.name),
    };
    const partial = failedCourseIds.length > 0 || !calendar.ok;
    const scoredWeighted = courses.filter(
      (course) => course.assessments.some((a) => a.weight > 0 && a.score != null),
    ).length;
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: at,
      courses: enriched,
      tasks,
      profile,
      warnings,
      report,
    };
    const scope = partial
      ? `một phần · ${okCourseIds.length}/${links.length} môn${calendar.ok ? '' : ' · lịch chưa cập nhật'}`
      : `${links.length} môn`;
    return {
      ok: true,
      status: partial ? 'partial' : 'synced',
      message: `Đã đồng bộ ${scope} từ UTH (${scoredWeighted} môn có điểm trọng số)${warnings.length ? ` · ${warnings.length} cảnh báo nhỏ` : ''}.`,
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
export { uthFetch, fetchPage, isLoginPage, readSesskey, moodleAjax, resolveCourseLinks, stringifyError, parseDoc };
