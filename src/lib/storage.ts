import type {
  Assessment,
  AssessmentKind,
  Course,
  CourseTone,
  Settings,
  Snapshot,
  StudentProfile,
  TaskItem,
  UthSyncPayload,
} from '../types';

export const SNAPSHOT_KEY = 'dudu.snapshot.v1';
export const SNAPSHOT_EVENT = 'dudu:snapshot-updated';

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
  const incomingTasks = payload.tasks ?? [];
  const previousById = new Map(previous.tasks.map((task) => [task.id, task]));
  const manualTasks = previous.tasks.filter(
    (task) => !task.id.startsWith('uth-event-') && !incomingTasks.some((incoming) => incoming.id === task.id),
  );
  // Giữ dấu "đã xong" của các việc UTH trùng id; deadline tự thêm không bị xoá sau đồng bộ.
  const mergedIncoming = incomingTasks.map((task) =>
    previousById.get(task.id)?.completed ? { ...task, completed: true } : task,
  );
  const wasDemo = previous.source === 'demo';
  return {
    ...previous,
    source: 'uth',
    syncedAt: payload.syncedAt,
    profile: { ...previous.profile, ...payload.profile },
    courses: payload.courses,
    tasks: [...manualTasks, ...mergedIncoming],
    // Nhật ký học của bản demo là minh hoạ; khi có dữ liệu thật thì đừng trộn vào.
    studyLog: wasDemo ? [] : previous.studyLog,
    warnings: payload.warnings ?? [],
  };
}

export function fileSafeTimestamp(iso: string): string {
  return iso.replace(/[:.]/g, '-').slice(0, 19);
}
