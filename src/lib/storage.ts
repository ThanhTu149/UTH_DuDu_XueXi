import type {
  AttentionDismissals,
  Assessment,
  AssessmentKind,
  Course,
  CourseTone,
  Settings,
  Snapshot,
  SnapshotSync,
  StudentProfile,
  TaskItem,
  UthSyncPayload,
} from '../types';
import { getAttentionItems } from './analytics';
import { buildSyncChanges } from './syncDiff';

export const SNAPSHOT_KEY = 'dudu.snapshot.v1';
export const SNAPSHOT_EVENT = 'dudu:snapshot-updated';
/** Đánh dấu người dùng chủ động "Khôi phục dữ liệu mẫu": tạm dừng tự đồng bộ nền. */
export const DEMO_PIN_KEY = 'dudu.demoPinned.v1';

const TONES: CourseTone[] = ['indigo', 'sky', 'teal', 'amber', 'violet', 'rose'];
const KINDS: AssessmentKind[] = ['quiz', 'assignment', 'attendance', 'project', 'midterm', 'final', 'other'];
const ASSESSMENT_STATUS: Assessment['status'][] = ['graded', 'pending', 'missing', 'upcoming', 'not-graded'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`));
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isAssessment(value: unknown): value is Assessment {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    KINDS.includes(value.kind as AssessmentKind) &&
    isNumber(value.weight) &&
    (value.score === null || isNumber(value.score)) &&
    ASSESSMENT_STATUS.includes(value.status as Assessment['status']) &&
    (value.dueAt === undefined || isDateString(value.dueAt)) &&
    (value.gradedAt === undefined || isDateString(value.gradedAt)) &&
    isOptionalString(value.note) &&
    isOptionalString(value.url) &&
    (value.maxScore === undefined || isNumber(value.maxScore))
  );
}

function isCourse(value: unknown): value is Course {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.code === 'string' &&
    typeof value.name === 'string' &&
    isNumber(value.credits) &&
    TONES.includes(value.tone as CourseTone) &&
    isOptionalString(value.shortName) &&
    (value.creditsEstimated === undefined || typeof value.creditsEstimated === 'boolean') &&
    isOptionalString(value.lecturer) &&
    isOptionalString(value.room) &&
    isOptionalString(value.url) &&
    isOptionalString(value.highlight) &&
    (value.currentScore === undefined || value.currentScore === null || isNumber(value.currentScore)) &&
    (value.progress === undefined || (isNumber(value.progress) && value.progress >= 0 && value.progress <= 100)) &&
    (value.lastActivityAt === undefined || isDateString(value.lastActivityAt)) &&
    Array.isArray(value.assessments) &&
    value.assessments.every(isAssessment)
  );
}

function isTask(value: unknown): value is TaskItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    isDateString(value.dueAt) &&
    (value.kind === undefined || KINDS.includes(value.kind as AssessmentKind)) &&
    isOptionalString(value.courseId) &&
    isOptionalString(value.detail) &&
    isOptionalString(value.url) &&
    (value.completed === undefined || typeof value.completed === 'boolean')
  );
}

function isSettings(value: unknown): value is Settings {
  if (!isRecord(value)) return false;
  return (
    isNumber(value.targetGpa) &&
    value.targetGpa >= 0 &&
    value.targetGpa <= 10 &&
    isNumber(value.weeklyStudyGoalMinutes) &&
    value.weeklyStudyGoalMinutes > 0 &&
    isNumber(value.lowGradeThreshold) &&
    value.lowGradeThreshold >= 0 &&
    value.lowGradeThreshold <= 10 &&
    typeof value.reminders === 'boolean'
  );
}

function isProfile(value: unknown): value is StudentProfile {
  if (!isRecord(value)) return false;
  return (
    typeof value.name === 'string' &&
    typeof value.initials === 'string' &&
    typeof value.university === 'string' &&
    typeof value.term === 'string' &&
    typeof value.termLabel === 'string' &&
    isNumber(value.creditsGoal) &&
    (value.bio === undefined || typeof value.bio === 'string')
  );
}

function isSyncState(value: unknown): value is SnapshotSync {
  if (!isRecord(value)) return false;
  if (
    value.changes !== undefined &&
    (!Array.isArray(value.changes) ||
      !value.changes.every(
        (change) =>
          isRecord(change) &&
          typeof change.id === 'string' &&
          typeof change.kind === 'string' &&
          typeof change.text === 'string',
      ))
  ) {
    return false;
  }
  return (
    isDateString(value.at) &&
    typeof value.partial === 'boolean' &&
    (value.gradesAt === null || isDateString(value.gradesAt)) &&
    (value.calendarAt === null || isDateString(value.calendarAt)) &&
    typeof value.calendarOk === 'boolean' &&
    isNumber(value.coursesTotal) &&
    isNumber(value.coursesUpdated) &&
    isNumber(value.coursesFailed)
  );
}

function isDismissalMap(value: unknown): boolean {
  return (
    value === undefined ||
    (isRecord(value) && Object.values(value).every((entry) => isDateString(entry)))
  );
}

function isAttentionDismissals(value: unknown): value is AttentionDismissals {
  if (!isRecord(value)) return false;
  return isDismissalMap(value.handled) && isDismissalMap(value.snoozed);
}

/** Kiểm tra đủ sâu để file JSON nhập tay không làm vỡ dashboard. */
export function isSnapshot(value: unknown): value is Snapshot {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;
  if (value.source !== 'demo' && value.source !== 'uth') return false;
  if (!isDateString(value.syncedAt)) return false;
  if (!Array.isArray(value.courses) || !value.courses.every(isCourse)) return false;
  if (!Array.isArray(value.tasks) || !value.tasks.every(isTask)) return false;
  if (
    !Array.isArray(value.studyLog) ||
    !value.studyLog.every(
      (day) => isRecord(day) && isDateKey(day.date) && isNumber(day.minutes) && day.minutes >= 0,
    )
  ) {
    return false;
  }
  if (!isSettings(value.settings) || !isProfile(value.profile)) return false;
  if (value.warnings !== undefined && (!Array.isArray(value.warnings) || !value.warnings.every((w) => typeof w === 'string'))) {
    return false;
  }
  if (value.sync !== undefined && !isSyncState(value.sync)) return false;
  if (value.attention !== undefined && !isAttentionDismissals(value.attention)) return false;
  if (value.notes !== undefined) {
    if (
      !Array.isArray(value.notes) ||
      !value.notes.every(
        (note) =>
          isRecord(note) &&
          typeof note.id === 'string' &&
          typeof note.title === 'string' &&
          typeof note.body === 'string' &&
          isDateString(note.createdAt) &&
          isDateString(note.updatedAt),
      )
    ) {
      return false;
    }
  }
  if (value.libraryMarks !== undefined) {
    if (
      !isRecord(value.libraryMarks) ||
      !isDismissalMap(value.libraryMarks.read) ||
      !isDismissalMap(value.libraryMarks.bookmarks) ||
      !isDismissalMap(value.libraryMarks.inboxRead)
    ) {
      return false;
    }
  }
  if (value.focusSessions !== undefined) {
    if (
      !Array.isArray(value.focusSessions) ||
      !value.focusSessions.every(
        (session) =>
          isRecord(session) &&
          typeof session.id === 'string' &&
          typeof session.label === 'string' &&
          isNumber(session.minutes) &&
          session.minutes > 0 &&
          isDateString(session.startedAt) &&
          isDateString(session.endedAt),
      )
    ) {
      return false;
    }
  }
  if (value.library !== undefined) {
    if (
      !isRecord(value.library) ||
      !isDateString(value.library.syncedAt) ||
      !Array.isArray(value.library.materials) ||
      !Array.isArray(value.library.assignments) ||
      !Array.isArray(value.library.quizzes) ||
      !Array.isArray(value.library.inbox) ||
      !isRecord(value.library.sync) ||
      !Array.isArray(value.library.sync.errors)
    ) {
      return false;
    }
    const allIds = [
      ...value.library.materials,
      ...value.library.assignments,
      ...value.library.quizzes,
      ...value.library.inbox,
    ];
    if (!allIds.every((item) => isRecord(item) && typeof item.id === 'string' && typeof item.courseId === 'string')) {
      return false;
    }
  }
  return true;
}

export async function loadSnapshot(): Promise<Snapshot | null> {
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return isSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveSnapshot(snapshot: Snapshot): Promise<void> {
  window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  window.dispatchEvent(new CustomEvent(SNAPSHOT_EVENT, { detail: snapshot }));
}

export async function clearSnapshot(): Promise<void> {
  window.localStorage.removeItem(SNAPSHOT_KEY);
}

export function subscribeSnapshot(listener: (snapshot: Snapshot) => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SNAPSHOT_KEY || !event.newValue) return;
    try {
      const value = JSON.parse(event.newValue) as unknown;
      if (isSnapshot(value)) listener(value);
    } catch {
      // Bỏ qua dữ liệu hỏng do tab khác ghi.
    }
  };
  const onCustom = (event: Event) => {
    const detail = (event as CustomEvent<Snapshot>).detail;
    if (isSnapshot(detail)) listener(detail);
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(SNAPSHOT_EVENT, onCustom);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(SNAPSHOT_EVENT, onCustom);
  };
}

/** Gộp payload mới quét từ UTH vào snapshot hiện có. */
export function mergeUthPayload(previous: Snapshot, payload: UthSyncPayload): Snapshot {
  const report = payload.report;
  const previousIsUth = previous.source === 'uth';
  const previousCourses = new Map(previous.courses.map((course) => [course.id, course]));
  const incomingCourses = payload.courses ?? [];
  const previousById = new Map(previous.tasks.map((task) => [task.id, task]));
  const calendarOk = report ? report.calendarOk : true;

  // Giữ dữ liệu "tốt gần nhất" theo từng môn: môn tải lỗi hoặc báo cáo rỗng tạm thời
  // không được xoá mất điểm/hạn cũ. Riêng tín chỉ người dùng đã sửa tay thì luôn giữ.
  const normalizedName = (text: string) =>
    text
      .toLocaleLowerCase('vi')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const mergeCredit = (previousCourse: Course | undefined, incoming: Course): Pick<Course, 'credits' | 'creditsEstimated'> => {
    if (previousCourse && previousCourse.creditsEstimated === false) {
      return { credits: previousCourse.credits, creditsEstimated: false };
    }
    return { credits: incoming.credits, creditsEstimated: incoming.creditsEstimated };
  };
  const carryDueFromPrevious = (previousCourse: Course, incoming: Course): Course => ({
    ...incoming,
    assessments: incoming.assessments.map((assessment) => {
      if (assessment.dueAt) return assessment;
      const old = previousCourse.assessments.find(
        (item) => item.id === assessment.id || normalizedName(item.name) === normalizedName(assessment.name),
      );
      if (!old?.dueAt && !old?.url) return assessment;
      return {
        ...assessment,
        ...(old.dueAt ? { dueAt: old.dueAt } : {}),
        ...(old.url ? { url: old.url } : {}),
        // Bảng điểm không nói đã nộp hay chưa; khi khôi phục dueAt từ lần trước,
        // trả lại trạng thái "upcoming" để không hiển thị nhầm "Chưa diễn ra".
        ...(old.dueAt && assessment.status === 'not-graded' ? { status: 'upcoming' as const } : {}),
      };
    }),
  });

  const mergedCourses: Course[] = [];
  let preservedEmpty = 0;
  for (const incoming of incomingCourses) {
    const old = previousIsUth ? previousCourses.get(incoming.id) : undefined;
    const creditsPatch = mergeCredit(old, incoming);
    const baseIncoming = { ...incoming, ...creditsPatch };
    if (old && incoming.assessments.length === 0 && old.assessments.length > 0) {
      // Bảng điểm trả rỗng bất thường → giữ môn cũ; cập nhật metadata cơ bản.
      mergedCourses.push({ ...old, ...creditsPatch, name: incoming.name || old.name, shortName: incoming.shortName ?? old.shortName, code: incoming.code || old.code });
      preservedEmpty += 1;
      continue;
    }
    mergedCourses.push(old ? carryDueFromPrevious(old, baseIncoming) : baseIncoming);
  }
  if (report && previousIsUth) {
    for (const failedId of report.coursesFailed) {
      if (mergedCourses.some((course) => course.id === failedId)) continue;
      const old = previousCourses.get(failedId);
      if (old) mergedCourses.push(old);
    }
  }

  const incomingTasks = payload.tasks ?? [];
  // Last-known-good: sự kiện cũ không còn trong cửa sổ lịch / lần đọc lỗi vẫn được giữ,
  // trừ khi nó đã được đại diện bởi một đầu điểm (kể cả đã chấm) — tránh task "quá hạn" ảo.
  const coveredByAssessment = (task: TaskItem): boolean => {
    const course = mergedCourses.find((item) => item.id === task.courseId);
    if (!course) return false;
    const key = normalizedName(task.title);
    return course.assessments.some(
      (assessment) =>
        normalizedName(assessment.name) === key &&
        (assessment.dueAt != null || assessment.score != null || assessment.status === 'graded'),
    );
  };
  const preservedUthTasks =
    report && previousIsUth
      ? previous.tasks.filter(
          (task) =>
            task.id.startsWith('uth-event-') &&
            !incomingTasks.some((incoming) => incoming.id === task.id) &&
            !coveredByAssessment(task),
        )
      : [];
  const nextTasks = [...preservedUthTasks, ...incomingTasks];
  const manualTasks = previous.tasks.filter(
    (task) => !task.id.startsWith('uth-event-') && !nextTasks.some((incoming) => incoming.id === task.id),
  );
  // Giữ dấu "đã xong" của các việc UTH trùng id; deadline tự thêm không bị xoá sau đồng bộ.
  const mergedIncoming = nextTasks.map((task) =>
    previousById.get(task.id)?.completed ? { ...task, completed: true } : task,
  );
  const wasDemo = previous.source === 'demo';
  const updatedCount = report ? report.coursesOk.filter((id) => !report.coursesEmpty.includes(id)).length : 0;
  const sync: SnapshotSync | undefined = report
    ? {
        at: report.at || payload.syncedAt,
        partial: report.coursesFailed.length > 0 || !report.calendarOk || preservedEmpty > 0,
        gradesAt: updatedCount > 0 ? report.at || payload.syncedAt : previous.sync?.gradesAt ?? null,
        calendarAt: report.calendarOk ? report.at || payload.syncedAt : previous.sync?.calendarAt ?? null,
        calendarOk: report.calendarOk,
        coursesTotal: report.coursesTotal,
        coursesUpdated: updatedCount,
        coursesFailed: report.coursesFailed.length,
      }
    : previous.sync;
  const candidate: Snapshot = {
    ...previous,
    source: 'uth',
    syncedAt: payload.syncedAt,
    profile: { ...previous.profile, ...payload.profile },
    courses: mergedCourses,
    tasks: [...manualTasks, ...mergedIncoming],
    // Nhật ký học của bản demo là minh hoạ; khi có dữ liệu thật thì đừng trộn vào.
    studyLog: wasDemo ? [] : previous.studyLog,
    // Kho học liệu/ghi chú của demo không trộn với dữ liệu UTH thật.
    ...(wasDemo
      ? { library: undefined, notes: undefined, libraryMarks: undefined, focusSessions: undefined }
      : {}),
    warnings: payload.warnings ?? [],
    ...(sync ? { sync } : {}),
  };
  // "Có gì mới trên UTH?" — so với snapshot UTH liền trước (bỏ qua lần đầu từ demo).
  if (report && candidate.sync && previous.source === 'uth') {
    const changes = buildSyncChanges(previous, candidate);
    if (changes.length) candidate.sync = { ...candidate.sync, changes };
    else if (previous.sync?.at === candidate.sync.at && previous.sync.changes?.length) {
      // Cùng một payload được merge lần hai (vd. auto-sync island + đồng bộ tay ở dashboard):
      // giữ lại "Có gì mới" của lần đầu thay vì xoá sạch.
      candidate.sync = { ...candidate.sync, changes: previous.sync.changes };
    }
  }
  // Bỏ trạng thái "đã xử lý / hoãn" của những việc không còn tồn tại sau đồng bộ.
  const validIds = new Set(
    getAttentionItems(candidate, new Date(report?.at || payload.syncedAt), { ignoreDismissals: true }).map((item) => item.id),
  );
  const handled = Object.fromEntries(
    Object.entries(previous.attention?.handled ?? {}).filter(([id]) => validIds.has(id)),
  );
  const snoozed = Object.fromEntries(
    Object.entries(previous.attention?.snoozed ?? {}).filter(([id]) => validIds.has(id)),
  );
  const next: Snapshot = { ...candidate };
  if (Object.keys(handled).length || Object.keys(snoozed).length) {
    next.attention = { handled, snoozed };
  } else {
    delete next.attention;
  }
  return next;
}

export function fileSafeTimestamp(iso: string): string {
  return iso.replace(/[:.]/g, '-').slice(0, 19);
}
