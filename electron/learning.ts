import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type {
  LearningLibrary,
  LearningSyncProgress,
  LearningSyncResult,
  LibraryAssignment,
  LibraryAttachment,
  LibraryInboxItem,
  LibraryMaterial,
  LibraryQuiz,
  LibrarySyncSummary,
} from '../src/types';
import { cleanText } from '../src/lib/uthParser';
import {
  UTH_ORIGIN,
  fetchPage,
  isLoginPage,
  moodleAjax,
  parseDoc,
  readSesskey,
  resolveCourseLinks,
  stringifyError,
  uthFetch,
} from './uth';

type Raw = Record<string, any>;

const MAX_FILE_BYTES = 80 * 1024 * 1024;
const MAX_TOTAL_BYTES = 700 * 1024 * 1024;
const DOWNLOAD_CONCURRENCY = 4;
const MAX_FORUM_DISCUSSIONS = 12;
const MAX_INBOX_POST_FETCHES = 80;
const MAX_TEXT = 4000;
const MAX_DESCRIPTION = 1200;

function asArray<T = Raw>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function asRecord(value: unknown): Raw {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {};
}

function num(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function secToIso(value: unknown): string | undefined {
  const n = num(value);
  if (!n || n <= 0) return undefined;
  return new Date(n * 1000).toISOString();
}

function htmlToText(html: unknown): string {
  if (typeof html !== 'string' || !html.trim()) return '';
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|ul|ol|tr|td|th|h[1-6]|section|article)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ');
  try {
    const doc = parseDoc(`<div id="__learning_text">${withBreaks}</div>`);
    const text = doc.querySelector('#__learning_text')?.textContent ?? doc.body?.textContent ?? '';
    return text
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\s*\n\s*/g, '\n')
      .trim();
  } catch {
    return withBreaks.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function truncate(text: string, max: number): string {
  if (!text || text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Moodle trả `warnings` cho từng API; ghi lại để hiển thị và đánh dấu nguồn là partial. */
function pushApiWarnings(data: unknown, context: string, warnings: string[]): boolean {
  const list = asArray<Raw>(asRecord(data).warnings);
  for (const warning of list) {
    const message = cleanText(String(warning.message ?? warning.warningcode ?? warning.item ?? '')).trim();
    warnings.push(`${context}: ${truncate(message || 'UTH trả cảnh báo không rõ nội dung.', 300)}`);
  }
  return list.length > 0;
}

function safeSegment(value: string, fallback = 'item'): string {
  const cleaned = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

function safeFileName(value: string, fallback = 'tai-lieu'): string {
  const base = path.basename(value || '').replace(/[\u0000-\u001f<>:"/\\|?*]+/g, '_').replace(/\.+$/g, '').trim();
  if (!base) return fallback;
  if (base.length <= 130) return base;
  const ext = path.extname(base);
  return `${base.slice(0, 130 - ext.length)}${ext}`;
}

function materialsRoot(): string {
  return path.join(app.getPath('userData'), 'uth-materials');
}

/** Đường dẫn tuyệt đối an toàn cho file đã clone; null nếu ra ngoài thư mục app. */
export function resolveLearningFile(relativePath: string): string | null {
  if (!relativePath || typeof relativePath !== 'string') return null;
  const root = path.resolve(materialsRoot());
  const full = path.resolve(root, relativePath);
  if (!full.startsWith(root + path.sep)) return null;
  return full;
}

interface ModuleInfo {
  cmid: string;
  url: string;
  name: string;
  sectionId: string;
  sectionName: string;
  sectionOrder: number;
}

function moduleUrl(module: Raw, fallback: string): string {
  const raw = String(module.url ?? '').trim();
  const absolute = absoluteUrl(raw);
  if (/^https?:\/\//i.test(absolute)) return absolute;
  return fallback;
}

/** Moodle đôi khi trả fileurl dạng protocol-relative (`//host/...`) hoặc đường dẫn gốc. */
function absoluteUrl(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('//')) return `https:${value}`;
  if (value.startsWith('/')) return `${UTH_ORIGIN}${value}`;
  return value;
}

interface DownloadTask {
  url: string;
  relativePath: string;
  expectedBytes?: number;
  name: string;
  /** Nếu tên tệp thật lấy từ Content-Disposition (resource không có tên tệp trong danh sách). */
  dynamicName?: boolean;
  apply: (
    localPath: string,
    bytes: number,
    meta?: { fileName?: string; mimeType?: string },
  ) => void;
}

function fileNameFromDisposition(header: string | null | undefined): string | undefined {
  if (!header) return undefined;
  const star = header.match(/filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i);
  if (star?.[1]) {
    try {
      return safeFileName(fixHeaderEncoding(decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''))));
    } catch {
      /* thử tiếp filename thường */
    }
  }
  const plain = header.match(/filename\s*=\s*"([^"]+)"/i) ?? header.match(/filename\s*=\s*([^;]+)/i);
  if (plain?.[1]) return safeFileName(fixHeaderEncoding(plain[1].trim().replace(/^"|"$/g, '')));
  return undefined;
}

/** Electron/Node trả filename trong Content-Disposition theo Latin-1; hoán lại UTF-8 để tên tiếng Việt không bị mojibake. */
function fixHeaderEncoding(name: string): string {
  if (!/[\u0080-\u009fÃÂÄÅÆÌÍÎÏÐÑÒÓÔÕÖ×ØÙ]/.test(name)) return name;
  try {
    const decoded = Buffer.from(name, 'latin1').toString('utf8');
    if (decoded && !decoded.includes('\uFFFD') && /[^\u0000-\u007f]/.test(decoded)) return decoded;
  } catch {
    /* giữ nguyên nếu không giải mã được */
  }
  return name;
}

function makeAttachment(raw: Raw): LibraryAttachment | null {
  const url = absoluteUrl(String(raw.fileurl ?? raw.url ?? '').trim());
  const name = cleanText(String(raw.filename ?? raw.name ?? '')).slice(0, 180);
  if (!url || !name) return null;
  const attachment: LibraryAttachment = {
    name,
    url,
    sizeBytes: num(raw.filesize) ?? num(raw.bytes) ?? undefined,
    mimeType: String(raw.mimetype ?? '') || undefined,
  };
  return attachment;
}

function pushAttachmentDownload(
  attachment: LibraryAttachment,
  courseId: string,
  ownerKey: string,
  tasks: DownloadTask[],
): void {
  if (!attachment.url) return;
  let relativePath = path.join(
    safeSegment(courseId, 'course'),
    safeSegment(ownerKey, 'item'),
    safeFileName(attachment.name),
  );
  // Moodle cho phép trùng tên tệp trong thư mục con khác nhau → thêm hậu tố để không ghi đè.
  let suffix = 2;
  while (tasks.some((task) => task.relativePath.toLowerCase() === relativePath.toLowerCase())) {
    const ext = path.extname(relativePath);
    relativePath = `${relativePath.slice(0, relativePath.length - ext.length)}-${suffix}${ext}`;
    suffix += 1;
  }
  tasks.push({
    url: attachment.url,
    relativePath,
    expectedBytes: attachment.sizeBytes,
    name: attachment.name,
    apply: (localPath, bytes) => {
      attachment.localPath = localPath;
      if (!attachment.sizeBytes) attachment.sizeBytes = bytes;
    },
  });
}

function parseContents(
  link: { id: string; fullname: string; shortname?: string },
  sectionsRaw: unknown,
  moduleByInstance: Map<string, ModuleInfo>,
  downloads: DownloadTask[],
  warnings: string[],
): LibraryMaterial[] {
  const sections = asArray<Raw>(sectionsRaw);
  const materials: LibraryMaterial[] = [];

  sections.forEach((section, index) => {
    const sectionOrder = index;
    const sectionId = String(section.id ?? section.section ?? `${link.id}-s${index}`);
    const sectionName = cleanText(String(section.name ?? '')) || `Phần ${index + 1}`;
    const modules = asArray<Raw>(section.modules);

    for (const module of modules) {
      const modname = String(module.modname ?? '').toLowerCase();
      const moduleName = cleanText(String(module.name ?? '')) || 'Học liệu';
      const instance = String(module.instance ?? '');
      const cmid = String(module.id ?? `${modname}-${instance}`);
      const url = moduleUrl(module, `${UTH_ORIGIN}/course/view.php?id=${link.id}`);
      const info: ModuleInfo = { cmid, url, name: moduleName, sectionId, sectionName, sectionOrder };
      if (instance) moduleByInstance.set(`${modname}:${instance}`, info);

      if (modname === 'assign' || modname === 'quiz' || modname === 'forum') continue;

      const description = truncate(htmlToText(module.description), MAX_DESCRIPTION);
      const contents = asArray<Raw>(module.contents);
      const files = contents.map((item) => makeAttachment(item)).filter(Boolean) as LibraryAttachment[];
      const modifiedSeconds = contents.reduce(
        (max, item) => Math.max(max, num(item.timemodified) ?? 0),
        num(module.timemodified) ?? 0,
      );
      const base = {
        courseId: link.id,
        sectionId,
        sectionName,
        sectionOrder,
        moduleId: cmid,
        moduleName,
        url,
        description: description || undefined,
        modifiedAt: secToIso(modifiedSeconds),
      };

      if (modname === 'resource') {
        if (!files.length) {
          materials.push({
            ...base,
            id: `${link.id}-m${cmid}`,
            name: moduleName,
            kind: 'link',
            source: 'resource',
          });
          continue;
        }
        files.forEach((file, fileIndex) => {
          const materialId = `${link.id}-m${cmid}${files.length > 1 ? `-f${fileIndex + 1}` : ''}`;
          const material: LibraryMaterial = {
            ...base,
            id: materialId,
            name: file.name,
            kind: 'file',
            source: 'resource',
            fileName: file.name,
            mimeType: file.mimeType,
            sizeBytes: file.sizeBytes,
          };
          if (file.url) {
            downloads.push({
              url: file.url,
              relativePath: path.join(safeSegment(link.id, 'course'), safeSegment(materialId, 'file'), safeFileName(file.name)),
              expectedBytes: file.sizeBytes,
              name: file.name,
              apply: (localPath, bytes) => {
                material.localPath = localPath;
                material.downloadedAt = new Date().toISOString();
                material.sizeBytes = bytes;
              },
            });
          }
          materials.push(material);
        });
        continue;
      }

      if (modname === 'folder') {
        const folderId = `${link.id}-folder-${cmid}`;
        const folderFiles = files.map((file) => ({ ...file }));
        const material: LibraryMaterial = {
          ...base,
          id: folderId,
          name: moduleName,
          kind: 'folder',
          source: 'folder',
          description: description || (folderFiles.length ? `${folderFiles.length} tệp trong thư mục` : undefined),
          fileName: folderFiles.length === 1 ? folderFiles[0].name : undefined,
          sizeBytes: folderFiles.reduce((sum, file) => sum + (file.sizeBytes ?? 0), 0) || undefined,
          files: folderFiles,
        };
        for (const file of folderFiles) {
          if (!file.url) continue;
          pushAttachmentDownload(file, link.id, folderId, downloads);
        }
        materials.push(material);
        continue;
      }

      if (modname === 'url') {
        const directFromContents =
          String(module.externalurl ?? '').trim() ||
          contents
          .map((item) => absoluteUrl(String(item.fileurl ?? item.url ?? item.content ?? '')))
            .find((candidate) => /^https?:\/\//i.test(candidate)) ||
          '';
        let externalUrl = directFromContents;
        if (!externalUrl) {
          const href = description.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
          if (href) externalUrl = href;
        }
        const isVideo = /youtube\.com|youtu\.be|vimeo\.com|\.mp4|\.webm|\.m3u8/i.test(externalUrl || moduleName);
        materials.push({
          ...base,
          id: `${link.id}-m${cmid}`,
          name: moduleName,
          kind: isVideo ? 'video' : 'link',
          source: 'url',
          externalUrl: externalUrl || undefined,
        });
        continue;
      }

      if (modname === 'label') {
        if (!description) continue;
        materials.push({
          ...base,
          id: `${link.id}-m${cmid}`,
          name: moduleName || 'Ghi chú môn học',
          kind: 'page',
          source: 'label',
        });
        continue;
      }

      if (modname === 'page' || modname === 'book') {
        materials.push({
          ...base,
          id: `${link.id}-m${cmid}`,
          name: moduleName,
          kind: modname === 'book' ? 'book' : 'page',
          source: modname,
        });
        continue;
      }

      if (files.length) {
        files.forEach((file, fileIndex) => {
          const materialId = `${link.id}-m${cmid}-f${fileIndex + 1}`;
          const material: LibraryMaterial = {
            ...base,
            id: materialId,
            name: file.name,
            kind: 'file',
            source: modname || 'file',
            fileName: file.name,
            mimeType: file.mimeType,
            sizeBytes: file.sizeBytes,
          };
          if (file.url) {
            downloads.push({
              url: file.url,
              relativePath: path.join(safeSegment(link.id, 'course'), safeSegment(materialId, 'file'), safeFileName(file.name)),
              expectedBytes: file.sizeBytes,
              name: file.name,
              apply: (localPath, bytes) => {
                material.localPath = localPath;
                material.downloadedAt = new Date().toISOString();
                material.sizeBytes = bytes;
              },
            });
          }
          materials.push(material);
        });
        continue;
      }

      // Hoạt động tương tác khác (choice, feedback, h5p, lesson, scorm…): vẫn clone metadata + link.
      if (modname) {
        materials.push({
          ...base,
          id: `${link.id}-m${cmid}`,
          name: moduleName,
          kind: 'link',
          source: modname,
        });
      } else if (description) {
        warnings.push(`Môn ${link.shortname || link.fullname}: bỏ qua một mục không rõ loại.`);
      }
    }
  });

  return materials;
}

async function fetchAssignments(
  sesskey: string,
  links: Array<{ id: string; fullname: string; shortname?: string }>,
  moduleByInstance: Map<string, ModuleInfo>,
  downloads: DownloadTask[],
  warnings: string[],
): Promise<{ ok: boolean; items: LibraryAssignment[] }> {
  const items: LibraryAssignment[] = [];
  let ok = true;
  const byCourse = new Map(links.map((link) => [link.id, link]));

  try {
    const data = await moodleAjax<any>(sesskey, 'mod_assign_get_assignments', {
      courseids: links.map((link) => Number(link.id)).filter((id) => Number.isFinite(id)),
    });
    if (pushApiWarnings(data, 'Bài tập', warnings)) ok = false;
    const courses = asArray<Raw>(data?.courses ?? data);
    for (const course of courses) {
      const courseId = String(course.id ?? '');
      const link = byCourse.get(courseId);
      const assignments = asArray<Raw>(course.assignments);
      for (const raw of assignments) {
        const assignmentId = String(raw.id ?? '');
        if (!assignmentId) continue;
        const info = moduleByInstance.get(`assign:${assignmentId}`);
        const cmid = String(raw.coursemodule ?? raw.cmid ?? info?.cmid ?? '');
        const url =
          info?.url ||
          (cmid ? `${UTH_ORIGIN}/mod/assign/view.php?id=${cmid}` : `${UTH_ORIGIN}/course/view.php?id=${courseId}`);
        const dueAt = secToIso(raw.duedate);
        const openAt = secToIso(raw.allowsubmissionsfromdate);
        const cutoffAt = secToIso(raw.cutoffdate);
        const maxGrade = num(raw.grade) ?? num(raw.maxgrade);

        let status: LibraryAssignment['status'] = 'unknown';
        let submittedAt: string | undefined;
        let grade: number | null | undefined;
        try {
          const st = await moodleAjax<any>(sesskey, 'mod_assign_get_submission_status', {
            assignid: Number(raw.id),
          });
          const lastattempt = asRecord(st?.lastattempt);
          const submission = asRecord(lastattempt.submission ?? lastattempt.teamsubmission);
          const submissionStatus = String(submission.status ?? lastattempt.submissionstatus ?? '').toLowerCase();
          const gradingStatus = String(lastattempt.gradingstatus ?? st?.gradingstatus ?? '').toLowerCase();
          const feedback = asRecord(st?.feedback);
          // Moodle trả feedback.grade dạng object { grade, gradefordisplay, grader, ... } kể từ 4.x;
          // bản cũ có thể trả số trực tiếp. Hỗ trợ cả hai để không bị Number(object)=NaN.
          const feedbackGrade = feedback.grade;
          let rawGrade: number | undefined;
          if (feedbackGrade != null && typeof feedbackGrade === 'object') {
            const gradeObject = asRecord(feedbackGrade);
            rawGrade = num(gradeObject.grade) ?? num(gradeObject.rawgrade) ?? num(gradeObject.gradefordisplay);
          } else {
            rawGrade = num(feedbackGrade);
          }
          if (rawGrade == null) rawGrade = num(submission.grade);
          const isGraded = lastattempt.graded === true || gradingStatus === 'graded' || rawGrade != null;
          if (isGraded) {
            status = 'graded';
            grade = rawGrade ?? null;
          } else if (submissionStatus === 'submitted') {
            status = 'submitted';
          } else if (submissionStatus === 'draft') {
            status = 'draft';
          } else if (submissionStatus === 'new') {
            status = 'new';
          }
          if (status === 'submitted' || status === 'graded' || status === 'draft') {
            submittedAt = secToIso(submission.timemodified ?? submission.timecreated);
          }
        } catch (error) {
          ok = false;
          warnings.push(`Bài tập "${cleanText(String(raw.name ?? ''))}": ${stringifyError(error)}`);
        }

        const attachmentRaws = [...asArray<Raw>(raw.introattachments), ...asArray<Raw>(raw.introfiles)];
        const attachments = attachmentRaws.map((a) => makeAttachment(a)).filter(Boolean) as LibraryAttachment[];
        for (const attachment of attachments) {
          pushAttachmentDownload(attachment, courseId, `assign-${assignmentId}`, downloads);
        }

        items.push({
          id: `${courseId}-assign-${assignmentId}`,
          courseId,
          name: cleanText(String(raw.name ?? '')) || 'Bài tập',
          description: truncate(htmlToText(raw.intro), MAX_TEXT) || undefined,
          dueAt,
          openAt,
          cutoffAt,
          status,
          submittedAt,
          grade,
          maxGrade,
          attachments: attachments.length ? attachments : undefined,
          url,
          sectionName: info?.sectionName,
        });
      }
    }
  } catch (error) {
    ok = false;
    warnings.push(`Không lấy được bài tập từ UTH: ${stringifyError(error)}`);
  }

  return { ok, items };
}

function quizGradeFromAttempts(attempts: Raw[], maxGrade: number | undefined, sumGrades: number | undefined): number | null {
  const values: number[] = [];
  for (const attempt of attempts) {
    const direct = num(attempt.grade);
    if (direct != null) {
      values.push(direct);
      continue;
    }
    const sum = num(attempt.sumgrades);
    if (sum != null && sumGrades && sumGrades > 0 && maxGrade != null) {
      values.push((sum / sumGrades) * maxGrade);
    }
  }
  if (!values.length) return null;
  return Math.max(...values);
}

async function fetchQuizzes(
  sesskey: string,
  links: Array<{ id: string; fullname: string; shortname?: string }>,
  moduleByInstance: Map<string, ModuleInfo>,
  warnings: string[],
): Promise<{ ok: boolean; items: LibraryQuiz[] }> {
  const items: LibraryQuiz[] = [];
  let ok = true;
  try {
    const data = await moodleAjax<any>(sesskey, 'mod_quiz_get_quizzes_by_courses', {
      courseids: links.map((link) => Number(link.id)).filter((id) => Number.isFinite(id)),
    });
    if (pushApiWarnings(data, 'Quiz', warnings)) ok = false;
    const quizzes = asArray<Raw>(data?.quizzes ?? data);
    for (const raw of quizzes) {
      const quizId = String(raw.id ?? '');
      const courseId = String(raw.course ?? '');
      if (!quizId || !courseId) continue;
      const info = moduleByInstance.get(`quiz:${quizId}`);
      const cmid = String(raw.coursemodule ?? raw.cmid ?? info?.cmid ?? '');
      let attempts: Raw[] = [];
      try {
        const attemptsData = await moodleAjax<any>(sesskey, 'mod_quiz_get_user_attempts', {
          quizid: Number(quizId),
          status: 'all',
        });
        attempts = asArray<Raw>(attemptsData?.attempts ?? attemptsData);
        // Chỉ tính lượt đã hoàn tất cho attemptsUsed/bestGrade; lượt đang làm dở
        // có thể có sumgrades: null và không nên bị tính là 0 điểm.
        attempts = attempts.filter((attempt) => {
          const state = String(attempt.state ?? '').toLowerCase();
          // Moodle coi attempt 'overdue' (quá giờ nhưng chưa xử lý) thuộc nhóm finished.
          return !state || state === 'finished' || state === 'overdue';
        });
        } catch (error) {
          ok = false;
          warnings.push(`Quiz "${cleanText(String(raw.name ?? ''))}": không đọc được lượt làm (${stringifyError(error)}).`);
        }
      const attemptsAllowedRaw = num(raw.attempts);
      const attemptsAllowed = attemptsAllowedRaw && attemptsAllowedRaw > 0 ? attemptsAllowedRaw : undefined;
      const maxGrade = num(raw.grade);
      const timeLimitRaw = num(raw.timelimit);
      items.push({
        id: `${courseId}-quiz-${quizId}`,
        courseId,
        name: cleanText(String(raw.name ?? '')) || 'Quiz',
        description: truncate(htmlToText(raw.intro), MAX_TEXT) || undefined,
        openAt: secToIso(raw.timeopen),
        closeAt: secToIso(raw.timeclose),
        timeLimitMinutes: timeLimitRaw && timeLimitRaw > 0 ? Math.round(timeLimitRaw / 60) : undefined,
        attemptsAllowed,
        attemptsUsed: attempts.length,
        bestGrade: quizGradeFromAttempts(attempts, maxGrade, num(raw.sumgrades)),
        maxGrade,
        url: info?.url || (cmid ? `${UTH_ORIGIN}/mod/quiz/view.php?id=${cmid}` : `${UTH_ORIGIN}/course/view.php?id=${courseId}`),
        sectionName: info?.sectionName,
      });
    }
  } catch (error) {
    ok = false;
    warnings.push(`Không lấy được quiz từ UTH: ${stringifyError(error)}`);
  }
  return { ok, items };
}

async function fetchForumPosts(sesskey: string, discussionId: string): Promise<Raw[]> {
  const data = await moodleAjax<any>(sesskey, 'mod_forum_get_discussion_posts', {
    discussionid: Number(discussionId),
    sortby: 'created',
    sortdirection: 'ASC',
  });
  return asArray<Raw>(data?.posts ?? data);
}

async function fetchInbox(
  sesskey: string,
  links: Array<{ id: string; fullname: string; shortname?: string }>,
  moduleByInstance: Map<string, ModuleInfo>,
  warnings: string[],
): Promise<{ ok: boolean; items: LibraryInboxItem[] }> {
  const items: LibraryInboxItem[] = [];
  const courseNameById = new Map(links.map((link) => [link.id, cleanText(link.fullname)]));
  let ok = true;
  let postFetches = 0;

  try {
    const data = await moodleAjax<any>(sesskey, 'mod_forum_get_forums_by_courses', {
      courseids: links.map((link) => Number(link.id)).filter((id) => Number.isFinite(id)),
    });
    const forums = Array.isArray(data) ? (data as Raw[]) : asArray<Raw>(data?.forums);
    for (const forum of forums) {
      const forumId = String(forum.id ?? '');
      const courseId = String(forum.course ?? '');
      if (!forumId || !courseId) continue;
      const forumType = String(forum.type ?? '').toLowerCase();
      const kind: LibraryInboxItem['kind'] = forumType === 'news' ? 'announcement' : 'forum';
      if (forumType === 'single' && kind === 'forum') {
        // Diễn đàn một chủ đề vẫn có discussions; giữ để clone.
      }
      const info = moduleByInstance.get(`forum:${forumId}`);
      const cmid = String(forum.coursemodule ?? forum.cmid ?? info?.cmid ?? '');
      let discussions: Raw[] = [];
      try {
        const discussionData = await moodleAjax<any>(sesskey, 'mod_forum_get_forum_discussions', {
          forumid: Number(forumId),
          perpage: MAX_FORUM_DISCUSSIONS,
          page: 0,
          sortorder: -1,
        });
        if (
          pushApiWarnings(
            discussionData,
            `Diễn đàn "${cleanText(String(forum.name ?? '')) || 'môn học'}"`,
            warnings,
          )
        ) {
          ok = false;
        }
        discussions = asArray<Raw>(discussionData?.discussions ?? discussionData);
      } catch (error) {
        ok = false;
        warnings.push(`Diễn đàn "${cleanText(String(forum.name ?? ''))}": ${stringifyError(error)}`);
        continue;
      }

      for (const discussion of discussions.slice(0, MAX_FORUM_DISCUSSIONS)) {
        // mod_forum_get_forum_discussions trả `id` là ID bài post đầu tiên;
        // ID discussion thật nằm ở field `discussion` (Moodle 4.x).
        const discussionId = String(discussion.discussion ?? discussion.id ?? '');
        if (!discussionId) continue;
        let messageHtml = String(discussion.message ?? discussion.intro ?? '');
        let author = cleanText(String(discussion.userfullname ?? discussion.author?.fullname ?? discussion.firstpostauthor ?? ''));
        let postedAt = secToIso(discussion.created ?? discussion.timestart ?? discussion.timemodified);

        if (!messageHtml && postFetches < MAX_INBOX_POST_FETCHES) {
          postFetches += 1;
          try {
            const posts = await fetchForumPosts(sesskey, discussionId);
            const first = posts[0];
            if (first) {
              messageHtml = String(first.message ?? '');
              author = author || cleanText(String(first.author?.fullname ?? first.userfullname ?? ''));
              postedAt = postedAt || secToIso(first.created ?? first.timecreated);
            }
          } catch (error) {
            ok = false;
            warnings.push(
              `Thông báo "${cleanText(String(discussion.name ?? ''))}": không đọc được nội dung (${stringifyError(error)}).`,
            );
          }
        }
        const bodyText = truncate(htmlToText(messageHtml), MAX_TEXT);
        const rawUnread = discussion.numunread ?? discussion.unread ?? discussion.unreadposts;
        const unread = rawUnread == null ? false : Number(rawUnread) > 0;
        const replies = num(discussion.numreplies ?? discussion.replies ?? discussion.posts) ?? 0;
        items.push({
          id: `${courseId}-inbox-${discussionId}`,
          courseId,
          courseName: courseNameById.get(courseId),
          forumId,
          discussionId,
          forumName: cleanText(String(forum.name ?? '')) || (kind === 'announcement' ? 'Thông báo môn học' : 'Diễn đàn môn học'),
          kind,
          subject: cleanText(String(discussion.name ?? discussion.subject ?? '')) || 'Thông báo mới',
          author: author || undefined,
          postedAt,
          excerpt: truncate(bodyText, 260) || undefined,
          bodyText: bodyText || undefined,
          url: `${UTH_ORIGIN}/mod/forum/discuss.php?d=${discussionId}`,
          replies: replies > 0 ? replies : undefined,
          unread,
        });
      }
    }
  } catch (error) {
    ok = false;
    warnings.push(`Không lấy được thông báo/diễn đàn từ UTH: ${stringifyError(error)}`);
  }
  return { ok, items };
}

async function runDownloadTasks(
  tasks: DownloadTask[],
  warnings: string[],
  onProgress: (progress: LearningSyncProgress) => void,
): Promise<{ downloaded: number; bytes: number; skipped: string[] }> {
  let nextIndex = 0;
  let done = 0;
  let downloaded = 0;
  let bytes = 0;
  const skipped: string[] = [];
  let totalBudgetUsed = 0;

  const worker = async (): Promise<void> => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= tasks.length) return;
      const task = tasks[index];
      try {
        const relativePosix = task.relativePath.replace(/\\/g, '/');
        let existingPath = resolveLearningFile(relativePosix);
        let existingRel = relativePosix;
        // Resource không có tên tệp trong danh sách → lần clone trước đã lưu bằng tên thật
        // (có đuôi .pdf/.pptx). Quét thư mục của học liệu để tái sử dụng thay vì tải lại.
        if (task.dynamicName && (!existingPath || !fs.existsSync(existingPath))) {
          const dirPath = resolveLearningFile(path.dirname(relativePosix).replace(/\\/g, '/'));
          try {
            if (dirPath && fs.existsSync(dirPath)) {
              const candidates = fs.readdirSync(dirPath, { withFileTypes: true }).filter((entry) => entry.isFile());
              const picked = candidates.find((entry) => {
                const stat = fs.statSync(path.join(dirPath, entry.name));
                const sizeOk =
                  task.expectedBytes == null || task.expectedBytes <= 0 || stat.size === task.expectedBytes;
                return stat.size > 0 && sizeOk;
              }) ?? candidates[0];
              if (picked) {
                existingPath = path.join(dirPath, picked.name);
                existingRel = path.join(path.dirname(relativePosix), picked.name).replace(/\\/g, '/');
              }
            }
          } catch {
            /* bỏ qua, sẽ tải lại */
          }
        }
        const existingStat = existingPath && fs.existsSync(existingPath) ? fs.statSync(existingPath) : null;
        const reusable =
          existingStat?.isFile() &&
          existingStat.size > 0 &&
          (task.expectedBytes == null || task.expectedBytes <= 0 || existingStat.size === task.expectedBytes);
        if (reusable && existingStat) {
          // Clone lại: tệp đã có đủ dung lượng → tái sử dụng, không tải lại toàn bộ kho.
          if (totalBudgetUsed + existingStat.size > MAX_TOTAL_BYTES) {
            skipped.push(task.name);
            warnings.push(`Bỏ qua vì vượt hạn mức ${Math.round(MAX_TOTAL_BYTES / 1_048_576)} MB: ${task.name}`);
          } else {
            totalBudgetUsed += existingStat.size;
            bytes += existingStat.size;
            downloaded += 1;
            task.apply(
              existingRel,
              existingStat.size,
              task.dynamicName && existingPath ? { fileName: path.basename(existingPath) } : undefined,
            );
          }
        } else if (task.expectedBytes != null && task.expectedBytes > MAX_FILE_BYTES) {
          skipped.push(task.name);
          warnings.push(`Bỏ qua tệp lớn (${Math.round(task.expectedBytes / 1_048_576)} MB): ${task.name}`);
        } else {
          const response = await uthFetch(absoluteUrl(task.url), {
            method: 'GET',
            credentials: 'include',
            headers: { Accept: '*/*' },
          });
          if (response.status >= 400) throw new Error(`máy chủ trả lỗi ${response.status}`);
          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          const contentLength = num(response.headers.get('content-length'));
          if (contentLength != null && contentLength > MAX_FILE_BYTES) {
            skipped.push(task.name);
            warnings.push(`Bỏ qua tệp lớn (${Math.round(contentLength / 1_048_576)} MB): ${task.name}`);
            try { await response.body?.cancel(); } catch { /* bỏ qua */ }
          } else {
            const buffer = Buffer.from(await response.arrayBuffer());
            if (buffer.length > MAX_FILE_BYTES) {
              skipped.push(task.name);
              warnings.push(`Bỏ qua tệp lớn: ${task.name}`);
            } else if (/text\/html/i.test(contentType) && !/\.html?$/i.test(task.name) && buffer.length < 200_000) {
              // File PDF/zip bị trả về trang đăng nhập/Cloudflare → không ghi đè như tài liệu thật.
              // UTH có phiên rất ngắn (~60 giây): báo need-login để main tự đăng nhập lại rồi clone tiếp.
              throw new HtmlNeedLoginError('nhận được trang HTML thay vì tệp (phiên hết hạn?)');
            } else if (totalBudgetUsed + buffer.length > MAX_TOTAL_BYTES) {
              skipped.push(task.name);
              warnings.push(`Bỏ qua vì vượt hạn mức ${Math.round(MAX_TOTAL_BYTES / 1_048_576)} MB: ${task.name}`);
            } else {
              const dispositionName = fileNameFromDisposition(response.headers.get('content-disposition'));
              const effectiveRelative =
                task.dynamicName && dispositionName
                  ? path.join(path.dirname(task.relativePath), dispositionName)
                  : task.relativePath;
              const fullPath = resolveLearningFile(effectiveRelative);
              if (!fullPath) throw new Error('đường dẫn tệp không hợp lệ');
              fs.mkdirSync(path.dirname(fullPath), { recursive: true });
              fs.writeFileSync(fullPath, buffer);
              totalBudgetUsed += buffer.length;
              bytes += buffer.length;
              downloaded += 1;
              task.apply(effectiveRelative.replace(/\\/g, '/'), buffer.length, {
                fileName: dispositionName,
                mimeType: (response.headers.get('content-type') || '').split(';')[0].trim() || undefined,
              });
            }
          }
        }
      } catch (error) {
        if (error instanceof HtmlNeedLoginError) throw error;
        warnings.push(`Không tải được "${task.name}": ${stringifyError(error)}`);
      } finally {
        done += 1;
        onProgress({
          stage: 'files',
          message: `Đang tải học liệu ${done}/${tasks.length}: ${truncate(task.name, 60)}`,
          done,
          total: tasks.length,
        });
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(DOWNLOAD_CONCURRENCY, Math.max(1, tasks.length)) }, () => worker()));
  return { downloaded, bytes, skipped };
}

function friendlyError(error: unknown): string {
  const message = stringifyError(error);
  if (/403|just a moment|cloudflare/i.test(message)) {
    return 'UTH đang tạm ngưng hoặc chặn truy cập tự động (Cloudflare 403). Thử lại sau ít phút nhé.';
  }
  return message;
}

/**
 * Clone toàn bộ học liệu/bài tập/quiz/thông báo trong phạm vi tài khoản đang đăng nhập.
 * File tải về nằm trong userData/uth-materials; metadata trả về cho renderer lưu vào Snapshot.library.
 */
async function syncLearningViaMoodleAjax(
  onProgress: (progress: LearningSyncProgress) => void = () => {},
): Promise<LearningSyncResult> {
  const warnings: string[] = [];
  const downloads: DownloadTask[] = [];
  const moduleByInstance = new Map<string, ModuleInfo>();
  const failedCourseIds: string[] = [];
  let contentsOk = false;

  try {
    onProgress({ stage: 'courses', message: 'Đang mở danh sách môn UTH…' });
    const page = await fetchPage(`${UTH_ORIGIN}/my/courses.php`);
    if (isLoginPage(page)) {
      return {
        ok: false,
        status: 'need-login',
        message: 'Bạn chưa đăng nhập UTH hoặc phiên đã hết hạn. Đăng nhập rồi clone học liệu nhé.',
      };
    }
    const sesskey = readSesskey(page.text);
    if (!sesskey) {
      return {
        ok: false,
        status: 'need-login',
        message: 'Không đọc được sesskey UTH — hãy đăng nhập lại để clone học liệu.',
      };
    }
    const links = await resolveCourseLinks(sesskey, page, warnings);
    if (!links.length) {
      return {
        ok: false,
        status: 'error',
        message: 'Không tìm thấy môn học nào trong tài khoản UTH để clone.',
      };
    }

    const materials: LibraryMaterial[] = [];
    let contentsSucceeded = 0;
    for (let i = 0; i < links.length; i += 1) {
      const link = links[i];
      onProgress({
        stage: 'contents',
        message: `Đang đọc cấu trúc môn ${i + 1}/${links.length}: ${link.shortname || link.fullname}`,
        done: i,
        total: links.length,
      });
      try {
        const sections = await moodleAjax<unknown>(sesskey, 'core_course_get_contents', {
          courseid: Number(link.id),
        });
        const parsed = parseContents(link, sections, moduleByInstance, downloads, warnings);
        materials.push(...parsed);
        contentsSucceeded += 1;
      } catch (error) {
        failedCourseIds.push(link.id);
        warnings.push(`Không đọc được học liệu môn ${link.shortname || link.fullname}: ${stringifyError(error)}`);
      }
    }
    contentsOk = contentsSucceeded > 0;

    onProgress({ stage: 'assignments', message: 'Đang đọc bài tập, hạn nộp và trạng thái nộp…' });
    const assignmentsResult = await fetchAssignments(sesskey, links, moduleByInstance, downloads, warnings);

    onProgress({ stage: 'quizzes', message: 'Đang đọc quiz và lượt làm…' });
    const quizzesResult = await fetchQuizzes(sesskey, links, moduleByInstance, warnings);

    onProgress({ stage: 'forums', message: 'Đang đọc thông báo và diễn đàn…' });
    const inboxResult = await fetchInbox(sesskey, links, moduleByInstance, warnings);

    onProgress({ stage: 'files', message: `Đang tải ${downloads.length} tệp học liệu về máy…`, done: 0, total: downloads.length });
    const fileResult = await runDownloadTasks(downloads, warnings, onProgress);

    const sync: LibrarySyncSummary = {
      at: new Date().toISOString(),
      partial:
        warnings.length > 0 ||
        failedCourseIds.length > 0 ||
        !assignmentsResult.ok ||
        !quizzesResult.ok ||
        !inboxResult.ok ||
        fileResult.skipped.length > 0,
      errors: warnings,
      materials: materials.length,
      files: downloads.length,
      downloadedFiles: fileResult.downloaded,
      downloadedBytes: fileResult.bytes,
      assignments: assignmentsResult.items.length,
      quizzes: quizzesResult.items.length,
      inbox: inboxResult.items.length,
      skippedFiles: fileResult.skipped.length ? fileResult.skipped : undefined,
      sources: {
        contents: contentsOk,
        assignments: assignmentsResult.ok,
        quizzes: quizzesResult.ok,
        forums: inboxResult.ok,
      },
      failedCourseIds: failedCourseIds.length ? failedCourseIds : undefined,
    };

    const library: LearningLibrary = {
      syncedAt: sync.at,
      materials,
      assignments: assignmentsResult.items,
      quizzes: quizzesResult.items,
      inbox: inboxResult.items,
      sync,
    };

    const partial = sync.partial;
    onProgress({
      stage: 'done',
      message: partial ? 'Đã clone xong, có một vài cảnh báo cần xem.' : 'Đã clone xong học liệu UTH.',
      done: 1,
      total: 1,
    });

    return {
      ok: true,
      status: partial ? 'partial' : 'synced',
      message: partial
        ? `Đã clone ${materials.length} học liệu (${fileResult.downloaded} tệp), ${assignmentsResult.items.length} bài tập, ${quizzesResult.items.length} quiz, ${inboxResult.items.length} thông báo — có ${warnings.length} cảnh báo; dữ liệu cũ của phần lỗi vẫn được giữ.`
        : `Đã clone ${materials.length} học liệu (${fileResult.downloaded} tệp), ${assignmentsResult.items.length} bài tập, ${quizzesResult.items.length} quiz và ${inboxResult.items.length} thông báo từ UTH.`,
      library,
    };
  } catch (error) {
    return {
      ok: false,
      status: 'error',
      message: `Không clone được học liệu UTH: ${friendlyError(error)}`,
    };
  }
}

/* ======================================================================== */
/* v3.1 — Clone qua giao diện web UTH                                       */
/* UTH không mở core_course_get_contents/mod_assign_* qua web service;      */
/* nhưng trang khóa học dùng core_courseformat_get_state (có cấu trúc môn,  */
/* section, cmid, tên, loại, URL) + các trang index HTML. Đây là nguồn clone */
/* đã xác minh live 23/12/2026.                                            */
/* ======================================================================== */

class HtmlNeedLoginError extends Error {}

const MONTH_NUMBER: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

function parseEnglishDateTime(value: unknown): string | undefined {
  const text = cleanText(String(value ?? ''));
  if (!text) return undefined;
  const match = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})\s*(AM|PM)?)?/i);
  if (match) {
    const month = MONTH_NUMBER[match[2].toLowerCase()];
    if (month != null) {
      let hour = match[4] ? Number(match[4]) : 0;
      const minute = match[5] ? Number(match[5]) : 0;
      const ampm = match[6]?.toUpperCase();
      if (ampm === 'PM' && hour < 12) hour += 12;
      if (ampm === 'AM' && hour === 12) hour = 0;
      const timestamp = Date.UTC(Number(match[3]), month, Number(match[1]), hour - 7, minute);
      if (Number.isFinite(timestamp)) return new Date(timestamp).toISOString();
    }
  }
  const fallback = Date.parse(text);
  return Number.isFinite(fallback) ? new Date(fallback).toISOString() : undefined;
}

function parseGradeText(text: string): { best?: number; max?: number } {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean || /^[-–—]+$/.test(clean)) return {};
  const ratio = clean.match(/(-?\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/);
  if (ratio) {
    const best = Number(ratio[1].replace(',', '.'));
    const max = Number(ratio[2].replace(',', '.'));
    return { best: Number.isFinite(best) ? best : undefined, max: Number.isFinite(max) ? max : undefined };
  }
  const single = clean.match(/-?\d+(?:[.,]\d+)?/);
  if (!single) return {};
  const best = Number(single[0].replace(',', '.'));
  return Number.isFinite(best) ? { best } : {};
}

function textOfCell(row: Element, index: number): string {
  const cells = [...row.querySelectorAll('td,th')];
  return cleanText(String(cells[index]?.textContent ?? ''));
}

function resolveHref(href: string, base: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

async function sleepMs(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchHtmlDocument(url: string): Promise<{ doc: any; text: string; finalUrl: string }> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const page = await fetchPage(url);
    if (isLoginPage(page) || /\/login\/index\.php/i.test(page.finalUrl || '')) throw new HtmlNeedLoginError();
    if (/just a moment|challenge-platform|cf-chl/i.test(page.text.slice(0, 6000)) && page.text.length < 120_000) {
      lastError = new Error('Cloudflare đang kiểm tra truy cập.');
      await sleepMs(2500);
      continue;
    }
    return { doc: parseDoc(page.text), text: page.text, finalUrl: page.finalUrl || url };
  }
  throw lastError ?? new Error('Không tải được trang HTML UTH.');
}

function stateSections(state: any): Array<{ section: any; cm: any }> {
  const cms: any[] = Array.isArray(state?.cm) ? state.cm : Object.values(state?.cm ?? {});
  const cmById = new Map<string, any>(cms.map((cm) => [String(cm?.id ?? ''), cm]));
  const sections: any[] = Array.isArray(state?.section)
    ? state.section
    : Object.values(state?.section ?? {});
  sections.sort((a, b) => Number(a?.number ?? 0) - Number(b?.number ?? 0));
  const result: Array<{ section: any; cm: any }> = [];
  for (const section of sections) {
    const list: string[] = Array.isArray(section?.cmlist) ? section.cmlist.map(String) : [];
    if (!list.length) {
      for (const cm of cms) {
        if (String(cm?.sectionid ?? '') === String(section?.id ?? '')) list.push(String(cm?.id ?? ''));
      }
    }
    for (const id of list) {
      const cm = cmById.get(id);
      if (cm) result.push({ section, cm });
    }
  }
  return result;
}

function courseStateFetchValue(raw: unknown): any {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return raw ?? null;
}

async function scrapeAssignments(
  course: { id: string; fullname: string },
  cmInfoByCmid: Map<string, { cm: any; section: any }>,
  warnings: string[],
): Promise<{ ok: boolean; items: LibraryAssignment[] }> {
  const items: LibraryAssignment[] = [];
  let ok = true;
  try {
    const { doc } = await fetchHtmlDocument(`${UTH_ORIGIN}/mod/assign/index.php?id=${course.id}`);
    const table = doc.querySelector('#region-main table.generaltable') ?? doc.querySelector('table.generaltable');
    if (!table) return { ok: true, items };
    const rows = [...table.querySelectorAll('tbody tr')].filter((row) => row.querySelector('td.cell'));
    rows.forEach((row, index) => {
      const anchor = [...row.querySelectorAll('a[href]')].find((a) => {
        const href = a.getAttribute('href') || '';
        return /\/mod\/assign\/view\.php|\bview\.php\?id=/.test(href);
      });
      if (!anchor) return;
      const href = resolveHref(
        anchor.getAttribute('href') || '',
        `${UTH_ORIGIN}/mod/assign/view.php`,
      );
      const cmid = new URL(href, UTH_ORIGIN).searchParams.get('id') || '';
      const info = cmInfoByCmid.get(cmid);
      const name = cleanText(String(anchor.textContent ?? '')) || textOfCell(row, 1) || 'Bài tập';
      const topic = textOfCell(row, 0);
      const dueText = textOfCell(row, 2);
      const submissionText = textOfCell(row, 3);
      const gradeText = textOfCell(row, 4);
      const gradeInfo = parseGradeText(gradeText);
      let status: LibraryAssignment['status'] = 'unknown';
      if (/không có bài nộp|no submission|chưa nộp|not submitted/i.test(submissionText)) {
        status = 'new';
      } else if (/bản nháp|draft/i.test(submissionText)) {
        status = 'draft';
      } else if (/đã nộp|submitted|đã gửi|submitted for grading/i.test(submissionText)) {
        status = gradeInfo.best != null ? 'graded' : 'submitted';
      }
      if (gradeInfo.best != null) status = 'graded';
      items.push({
        id: `${course.id}-assign-${cmid || index + 1}`,
        courseId: course.id,
        name,
        dueAt: parseEnglishDateTime(dueText),
        status,
        grade: gradeInfo.best ?? null,
        maxGrade: gradeInfo.max ?? (gradeInfo.best != null ? 10 : undefined),
        url: info?.cm?.url ? absoluteUrl(String(info.cm.url)) : href,
        sectionName: cleanText(topic) || (info?.section?.title ? cleanText(String(info.section.title)) : undefined),
      });
    });
  } catch (error) {
    if (error instanceof HtmlNeedLoginError) throw error;
    ok = false;
    warnings.push(`Không đọc được danh sách bài tập môn ${course.fullname}: ${stringifyError(error)}`);
  }
  return { ok, items };
}

interface QuizViewInfo {
  attemptsAllowed?: number;
  attemptsUsed: number;
  bestGrade?: number;
  maxGrade?: number;
  timeLimitMinutes?: number;
  openAt?: string;
  closeAt?: string;
  description?: string;
}

function parseQuizTimeLimitMinutes(infoText: string): number | undefined {
  const match = infoText.match(
    /(?:Thời gian làm bài|Time limit|Time allowed)\s*:?\s*(?:(\d+)\s*(?:giờ|hours?|hrs?)\s*)?(?:(\d+)\s*(?:phút|mins?|minutes?))?/i,
  );
  if (!match) return undefined;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const total = (Number.isFinite(hours) ? hours * 60 : 0) + (Number.isFinite(minutes) ? minutes : 0);
  return total > 0 ? total : undefined;
}

/** Đọc trang /mod/quiz/view.php: attempts allowed, thời lượng, mở/đóng, bảng lượt làm + điểm cao nhất. */
function parseQuizViewInfo(doc: any): QuizViewInfo {
  const infoText = String(doc.querySelector('.quizinfo')?.textContent ?? doc.querySelector('#region-main')?.textContent ?? '');
  const attemptsMatch =
    infoText.match(/Attempts allowed\s*:\s*(\d+)/i) ??
    infoText.match(/(?:Số lần làm bài|Số lần thử)[^0-9]*(\d+)/i);
  const attemptsAllowed = attemptsMatch ? Number(attemptsMatch[1]) : undefined;
  const timeLimitMinutes = parseQuizTimeLimitMinutes(infoText);

  const result: QuizViewInfo = {
    attemptsAllowed: Number.isFinite(attemptsAllowed) ? attemptsAllowed : undefined,
    attemptsUsed: 0,
    timeLimitMinutes,
    description: truncate(htmlToText(doc.querySelector('.activity-description')?.innerHTML ?? ''), MAX_TEXT) || undefined,
  };

  const dates = doc.querySelector('.activity-dates, [data-region="activity-dates"]');
  for (const row of [...(dates?.querySelectorAll('div') ?? [])].filter((el) => el.querySelector('strong'))) {
    const strong = row.querySelector('strong');
    const label = cleanText(String(strong?.textContent ?? ''));
    const value = cleanText(String(row.textContent ?? '').replace(String(strong?.textContent ?? ''), '')).replace(/^[:\s-]+/, '');
    if (!value) continue;
    if (/mở|open|start/i.test(label)) result.openAt = parseEnglishDateTime(value);
    else if (/đóng|close|due|kết thúc|hết hạn/i.test(label)) result.closeAt = parseEnglishDateTime(value);
  }

  const table =
    doc.querySelector('table.quizattemptsummary') ??
    [...doc.querySelectorAll('table.generaltable')].find((t) =>
      /attempt|Làm lại|lần làm/i.test(`${String(t.className ?? '')} ${String(t.textContent ?? '').slice(0, 220)}`),
    );
  if (table) {
    const headers = [...table.querySelectorAll('thead th')].map((th) => cleanText(String(th.textContent ?? '')));
    let gradeCol = -1;
    let maxGrade: number | undefined;
    headers.forEach((header, index) => {
      if (/(?:Điểm|Grade|Marks?)\s*\/\s*[\d.,]+/i.test(header)) {
        gradeCol = index;
        const denom = header.match(/\/\s*([\d.,]+)/)?.[1];
        const parsed = denom ? Number(denom.replace(',', '.')) : NaN;
        if (Number.isFinite(parsed) && parsed > 0) maxGrade = parsed;
      }
    });
    if (maxGrade != null) result.maxGrade = maxGrade;
    const stateCol = headers.findIndex((header) => /trạng thái|state/i.test(header));
    for (const row of table.querySelectorAll('tbody tr')) {
      const cells = [...row.querySelectorAll('td,th')];
      if (cells.length < 2) continue;
      const state = cleanText(String(cells[stateCol >= 0 ? stateCol : 0]?.textContent ?? ''));
      const gradeText = gradeCol >= 0 ? cleanText(String(cells[gradeCol]?.textContent ?? '')) : '';
      const parsedGrade = gradeText ? Number(gradeText.replace(',', '.')) : NaN;
      const grade = Number.isFinite(parsedGrade) ? parsedGrade : null;
      const inProgress = /đang làm|in progress|inprogress|chưa hoàn|not finished/i.test(state);
      if (!inProgress) {
        result.attemptsUsed += 1;
        if (grade != null) result.bestGrade = result.bestGrade == null ? grade : Math.max(result.bestGrade, grade);
      }
    }
  }
  if (result.bestGrade == null) {
    const highestText = String(doc.querySelector('.box.generalbox')?.textContent ?? '');
    const highest = highestText.match(/(?:Lần cao nhất|Highest grade)\s*[:\s]*([\d.,]+)\s*\/\s*([\d.,]+)/i);
    if (highest) {
      const best = Number(highest[1].replace(',', '.'));
      const max = Number(highest[2].replace(',', '.'));
      if (Number.isFinite(best)) result.bestGrade = best;
      if (Number.isFinite(max)) result.maxGrade = max;
    }
  }
  if (result.bestGrade != null && result.maxGrade == null) result.maxGrade = 10;
  return result;
}

async function scrapeQuizzes(
  course: { id: string; fullname: string },
  cmInfoByCmid: Map<string, { cm: any; section: any }>,
  warnings: string[],
): Promise<{ ok: boolean; items: LibraryQuiz[] }> {
  const items: LibraryQuiz[] = [];
  let ok = true;
  try {
    const { doc } = await fetchHtmlDocument(`${UTH_ORIGIN}/mod/quiz/index.php?id=${course.id}`);
    const table = doc.querySelector('#region-main table.generaltable') ?? doc.querySelector('table.generaltable');
    if (!table) return { ok: true, items };
    const rows = [...table.querySelectorAll('tbody tr')].filter((row) => row.querySelector('td.cell'));
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const anchor = [...row.querySelectorAll('a[href]')].find((a) => {
        const href = a.getAttribute('href') || '';
        return /\/mod\/quiz\/view\.php|\bview\.php\?id=/.test(href);
      });
      if (!anchor) continue;
      const href = resolveHref(anchor.getAttribute('href') || '', `${UTH_ORIGIN}/mod/quiz/view.php`);
      const cmid = new URL(href, UTH_ORIGIN).searchParams.get('id') || '';
      const info = cmInfoByCmid.get(cmid);
      const name = cleanText(String(anchor.textContent ?? '')) || textOfCell(row, 1) || 'Quiz';
      const topic = textOfCell(row, 0);
      const closeText = textOfCell(row, 2);
      const gradeInfo = parseGradeText(textOfCell(row, 3));
      const url = info?.cm?.url ? absoluteUrl(String(info.cm.url)) : href;
      let view: QuizViewInfo = { attemptsUsed: 0 };
      try {
        const page = await fetchHtmlDocument(url);
        view = parseQuizViewInfo(page.doc);
      } catch (error) {
        if (error instanceof HtmlNeedLoginError) throw error;
        ok = false;
        warnings.push(`Quiz "${name}": không đọc được lượt làm/điểm (${stringifyError(error)}).`);
      }
      items.push({
        id: `${course.id}-quiz-${cmid || index + 1}`,
        courseId: course.id,
        name,
        description: view.description,
        openAt: view.openAt,
        closeAt: view.closeAt ?? parseEnglishDateTime(closeText),
        timeLimitMinutes: view.timeLimitMinutes,
        attemptsAllowed: view.attemptsAllowed,
        attemptsUsed: view.attemptsUsed,
        bestGrade: view.bestGrade ?? gradeInfo.best,
        maxGrade: view.maxGrade ?? gradeInfo.max ?? 10,
        url,
        sectionName: cleanText(topic) || (info?.section?.title ? cleanText(String(info.section.title)) : undefined),
      });
    }
  } catch (error) {
    if (error instanceof HtmlNeedLoginError) throw error;
    ok = false;
    warnings.push(`Không đọc được danh sách quiz môn ${course.fullname}: ${stringifyError(error)}`);
  }
  return { ok, items };
}

async function scrapeForums(
  course: { id: string; fullname: string },
  warnings: string[],
): Promise<{ ok: boolean; items: LibraryInboxItem[] }> {
  const items: LibraryInboxItem[] = [];
  let ok = true;
  try {
    const { doc } = await fetchHtmlDocument(`${UTH_ORIGIN}/mod/forum/index.php?id=${course.id}`);
    const table = doc.querySelector('#region-main table.generaltable') ?? doc.querySelector('table.generaltable');
    if (!table) return { ok: true, items };
    const rows = [...table.querySelectorAll('tbody tr')].filter((row) => row.querySelector('td.cell'));
    for (const row of rows) {
      const anchor = [...row.querySelectorAll('a[href]')].find((a) => {
        const href = a.getAttribute('href') || '';
        return /\/mod\/forum\/view\.php|\bview\.php\?f=/.test(href);
      });
      if (!anchor) continue;
      const href = resolveHref(anchor.getAttribute('href') || '', `${UTH_ORIGIN}/mod/forum/view.php`);
      const forumName = cleanText(String(anchor.textContent ?? '')) || 'Diễn đàn môn học';
      const discussionCount = Number(textOfCell(row, 2)) || 0;
      if (discussionCount <= 0) continue;
      try {
        const forumPage = await fetchHtmlDocument(href);
        const discussionAnchors = [...forumPage.doc.querySelectorAll('a[href*="discuss.php?d="]')];
        const seen = new Set<string>();
        for (const link of discussionAnchors.slice(0, MAX_FORUM_DISCUSSIONS)) {
          const discussionHref = resolveHref(link.getAttribute('href') || '', href);
          const discussionId = new URL(discussionHref, UTH_ORIGIN).searchParams.get('d') || '';
          if (!discussionId || seen.has(discussionId)) continue;
          seen.add(discussionId);
          const subject = cleanText(String(link.textContent ?? '')) || 'Thảo luận mới';
          const kind: LibraryInboxItem['kind'] = /thông báo|announcement|news|tin tức/i.test(forumName)
            ? 'announcement'
            : 'forum';
          items.push({
            id: `${course.id}-inbox-${discussionId}`,
            courseId: course.id,
            courseName: course.fullname,
            forumId: new URL(href, UTH_ORIGIN).searchParams.get('f') || '',
            discussionId,
            forumName,
            kind,
            subject,
            url: `${UTH_ORIGIN}/mod/forum/discuss.php?d=${discussionId}`,
            unread: false,
          });
        }
      } catch (error) {
        if (error instanceof HtmlNeedLoginError) throw error;
        ok = false;
        warnings.push(`Không đọc được diễn đàn "${forumName}": ${stringifyError(error)}`);
      }
    }
  } catch (error) {
    if (error instanceof HtmlNeedLoginError) throw error;
    ok = false;
    warnings.push(`Không đọc được diễn đàn môn ${course.fullname}: ${stringifyError(error)}`);
  }
  return { ok, items };
}

export async function syncLearning(
  onProgress: (progress: LearningSyncProgress) => void = () => {},
): Promise<LearningSyncResult> {
  const warnings: string[] = [];
  const downloads: DownloadTask[] = [];
  const materials: LibraryMaterial[] = [];
  const assignments: LibraryAssignment[] = [];
  const quizzes: LibraryQuiz[] = [];
  const inbox: LibraryInboxItem[] = [];
  const failedCourseIds: string[] = [];
  let contentsSucceeded = 0;
  let assignmentsOk = true;
  let quizzesOk = true;
  let forumsOk = true;

  try {
    onProgress({ stage: 'courses', message: 'Đang mở danh sách môn UTH…' });
    const page = await fetchPage(`${UTH_ORIGIN}/my/courses.php`);
    if (isLoginPage(page)) {
      return {
        ok: false,
        status: 'need-login',
        message: 'Bạn chưa đăng nhập UTH hoặc phiên đã hết hạn. Đăng nhập rồi clone học liệu nhé.',
      };
    }
    const sesskey = readSesskey(page.text);
    if (!sesskey) {
      return {
        ok: false,
        status: 'need-login',
        message: 'Không đọc được sesskey UTH — hãy đăng nhập lại để clone học liệu.',
      };
    }
    const links = await resolveCourseLinks(sesskey, page, warnings);
    if (!links.length) {
      return {
        ok: false,
        status: 'error',
        message: 'Không tìm thấy môn học nào trong tài khoản UTH để clone.',
      };
    }

    for (let i = 0; i < links.length; i += 1) {
      const link = links[i];
      const course = { id: link.id, fullname: cleanText(link.fullname) };
      onProgress({
        stage: 'contents',
        message: `Đang đọc cấu trúc môn ${i + 1}/${links.length}: ${link.shortname || link.fullname}`,
        done: i,
        total: links.length,
      });
      try {
        const stateRaw = await moodleAjax<any>(sesskey, 'core_courseformat_get_state', {
          courseid: Number(link.id),
        });
        const state = courseStateFetchValue(stateRaw);
        const flattened = state ? stateSections(state) : [];
        if (!flattened.length) {
          failedCourseIds.push(link.id);
          warnings.push(`Môn ${link.shortname || link.fullname}: không đọc được cấu trúc môn từ UTH.`);
          continue;
        }
        contentsSucceeded += 1;
        const cmInfoByCmid = new Map<string, { cm: any; section: any }>();
        for (const entry of flattened) cmInfoByCmid.set(String(entry.cm?.id ?? ''), entry);

        for (const { section, cm } of flattened) {
          if (cm?.uservisible === false || cm?.visible === false) continue;
          const moduleName = String(cm?.module ?? '').toLowerCase();
          if (moduleName === 'assign' || moduleName === 'quiz' || moduleName === 'forum') continue;
          const cmid = String(cm?.id ?? '');
          const moduleTitle = cleanText(String(cm?.name ?? '')) || 'Học liệu';
          const sectionTitle = cleanText(String(section?.title ?? '')) || `Phần ${Number(section?.number ?? 0) + 1}`;
          const moduleUrlRaw = absoluteUrl(String(cm?.url ?? ''));
          const courseUrl = `${UTH_ORIGIN}/course/view.php?id=${link.id}`;
          const moduleUrl = /^https?:\/\//i.test(moduleUrlRaw) ? moduleUrlRaw : courseUrl;
          const materialId = `${link.id}-m${cmid}`;
          const base = {
            courseId: link.id,
            sectionId: String(section?.id ?? cm?.sectionid ?? ''),
            sectionName: sectionTitle,
            sectionOrder: Number(section?.number ?? cm?.sectionnumber ?? 0),
            moduleId: cmid,
            moduleName: moduleTitle,
            url: moduleUrl,
          };

          if (moduleName === 'resource') {
            const material: LibraryMaterial = {
              ...base,
              id: materialId,
              name: moduleTitle,
              kind: 'file',
              source: 'resource',
              fileName: moduleTitle,
            };
            downloads.push({
              url: moduleUrl,
              relativePath: path.join(safeSegment(link.id, 'course'), safeSegment(materialId, 'file'), safeFileName(moduleTitle)),
              name: moduleTitle,
              dynamicName: true,
              apply: (localPath, bytes, meta) => {
                material.localPath = localPath;
                material.downloadedAt = new Date().toISOString();
                material.sizeBytes = bytes;
                if (meta?.fileName) material.fileName = meta.fileName;
                if (meta?.mimeType) material.mimeType = meta.mimeType;
              },
            });
            materials.push(material);
            continue;
          }

          if (moduleName === 'folder') {
            const files: LibraryAttachment[] = [];
            try {
              const folderDoc = await fetchHtmlDocument(moduleUrl);
              const linksInFolder = [...folderDoc.doc.querySelectorAll('a[href*="pluginfile.php"]')];
              for (const linkEl of linksInFolder) {
                const raw = String(linkEl.getAttribute('href') || '');
                const fileName = cleanText(String(linkEl.textContent ?? '')) || decodeURIComponent(raw.split('/').pop() || 'tệp');
                if (!fileName || files.some((file) => file.name === fileName && file.url === absoluteUrl(raw))) continue;
                files.push({ name: fileName, url: absoluteUrl(raw) });
              }
            } catch (error) {
              if (error instanceof HtmlNeedLoginError) throw error;
              warnings.push(`Không đọc được thư mục "${moduleTitle}": ${stringifyError(error)}`);
            }
            const material: LibraryMaterial = {
              ...base,
              id: materialId,
              name: moduleTitle,
              kind: 'folder',
              source: 'folder',
              files,
              description: files.length ? `${files.length} tệp trong thư mục` : undefined,
            };
            for (const file of files) pushAttachmentDownload(file, link.id, materialId, downloads);
            materials.push(material);
            continue;
          }

          if (moduleName === 'page') {
            let description: string | undefined;
            let modifiedAt: string | undefined;
            try {
              const pageDoc = await fetchHtmlDocument(moduleUrl);
              const box = pageDoc.doc.querySelector('.box.generalbox') ?? pageDoc.doc.querySelector('.activity-description');
              description = truncate(htmlToText(box?.innerHTML ?? ''), MAX_TEXT) || undefined;
              modifiedAt = parseEnglishDateTime(pageDoc.doc.querySelector('.modified')?.textContent ?? '');
            } catch (error) {
              if (error instanceof HtmlNeedLoginError) throw error;
              warnings.push(`Không đọc được nội dung trang "${moduleTitle}": ${stringifyError(error)}`);
            }
            materials.push({
              ...base,
              id: materialId,
              name: moduleTitle,
              kind: 'page',
              source: 'page',
              description,
              modifiedAt,
            });
            continue;
          }

          if (moduleName === 'url') {
            const isVideo = /youtube|youtu\.be|vimeo|video|\.mp4|\.webm/i.test(`${moduleTitle} ${moduleUrl}`);
            materials.push({
              ...base,
              id: materialId,
              name: moduleTitle,
              kind: isVideo ? 'video' : 'link',
              source: 'url',
            });
            continue;
          }

          if (!cmid) continue;
          // label, lesson, vpl, attendance, googlemeet, choice, glossary… → metadata + link UTH.
          materials.push({
            ...base,
            id: materialId,
            name: moduleTitle,
            kind: 'link',
            source: moduleName || 'other',
          });
        }

        onProgress({ stage: 'assignments', message: `Đang đọc bài tập môn ${link.shortname || link.fullname}…` });
        const assignResult = await scrapeAssignments(course, cmInfoByCmid, warnings);
        if (!assignResult.ok) assignmentsOk = false;
        assignments.push(...assignResult.items);

        onProgress({ stage: 'quizzes', message: `Đang đọc quiz môn ${link.shortname || link.fullname}…` });
        const quizResult = await scrapeQuizzes(course, cmInfoByCmid, warnings);
        if (!quizResult.ok) quizzesOk = false;
        quizzes.push(...quizResult.items);

        onProgress({ stage: 'forums', message: `Đang đọc thông báo môn ${link.shortname || link.fullname}…` });
        const forumResult = await scrapeForums(course, warnings);
        if (!forumResult.ok) forumsOk = false;
        inbox.push(...forumResult.items);
      } catch (error) {
        if (error instanceof HtmlNeedLoginError) throw error;
        failedCourseIds.push(link.id);
        warnings.push(`Không đọc được môn ${link.shortname || link.fullname}: ${stringifyError(error)}`);
      }
    }

    onProgress({
      stage: 'files',
      message: `Đang tải ${downloads.length} tệp học liệu về máy…`,
      done: 0,
      total: downloads.length,
    });
    const fileResult = await runDownloadTasks(downloads, warnings, onProgress);
    const contentsOk = contentsSucceeded > 0;
    const sync: LibrarySyncSummary = {
      at: new Date().toISOString(),
      partial:
        warnings.length > 0 ||
        failedCourseIds.length > 0 ||
        !assignmentsOk ||
        !quizzesOk ||
        !forumsOk ||
        fileResult.skipped.length > 0,
      errors: warnings,
      materials: materials.length,
      files: downloads.length,
      downloadedFiles: fileResult.downloaded,
      downloadedBytes: fileResult.bytes,
      assignments: assignments.length,
      quizzes: quizzes.length,
      inbox: inbox.length,
      skippedFiles: fileResult.skipped.length ? fileResult.skipped : undefined,
      sources: {
        contents: contentsOk,
        assignments: assignmentsOk,
        quizzes: quizzesOk,
        forums: forumsOk,
      },
      failedCourseIds: failedCourseIds.length ? failedCourseIds : undefined,
    };
    const library: LearningLibrary = {
      syncedAt: sync.at,
      materials,
      assignments,
      quizzes,
      inbox,
      sync,
    };
    const partial = sync.partial;
    onProgress({
      stage: 'done',
      message: partial ? 'Đã clone xong, có một vài cảnh báo cần xem.' : 'Đã clone xong học liệu UTH.',
      done: 1,
      total: 1,
    });
    return {
      ok: true,
      status: partial ? 'partial' : 'synced',
      message: partial
        ? `Đã clone ${materials.length} học liệu (${fileResult.downloaded} tệp), ${assignments.length} bài tập, ${quizzes.length} quiz, ${inbox.length} thông báo — có ${warnings.length} cảnh báo; dữ liệu cũ của phần lỗi vẫn được giữ.`
        : `Đã clone ${materials.length} học liệu (${fileResult.downloaded} tệp), ${assignments.length} bài tập, ${quizzes.length} quiz và ${inbox.length} thông báo từ UTH.`,
      library,
    };
  } catch (error) {
    if (error instanceof HtmlNeedLoginError) {
      return {
        ok: false,
        status: 'need-login',
        message: 'Phiên UTH đã hết hạn khi đang clone. Hãy đăng nhập lại để tiếp tục.',
      };
    }
    return {
      ok: false,
      status: 'error',
      message: `Không clone được học liệu UTH: ${friendlyError(error)}`,
    };
  }
}
