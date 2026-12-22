import type { Assessment, Course, Snapshot, StudyDay } from '../types';
import { addDays, clampScore, formatDue, localDateKey, round1, startOfDay, startOfWeek } from './date';

export type CourseStatus = 'good' | 'watch' | 'risk' | 'none';
export type Priority = 'urgent' | 'high' | 'medium' | 'low';

export interface CourseStats {
  score: number | null;
  /** Tổng trọng số của các đầu điểm đã có điểm. */
  gradedWeight: number;
  totalWeight: number;
  remainingWeight: number;
  gradedCount: number;
  totalCount: number;
  progress: number;
  status: CourseStatus;
  label: string;
  missingCount: number;
  nextDueAt: string | null;
  nextAssessment: Assessment | null;
}

export interface GpaResult {
  gpa10: number | null;
  gpa4: number | null;
  credits: number;
  creditsWithScore: number;
  scoredCourses: number;
}

export interface AttentionItem {
  id: string;
  kind: 'deadline' | 'low-score' | 'missing';
  priority: Priority;
  title: string;
  courseId?: string;
  courseName?: string;
  detail: string;
  meta: string;
  dueAt?: string;
  assessmentId?: string;
  taskId?: string;
  /** Link trực tiếp tới hoạt động UTH (nếu lịch/ghi chú có); fallback mở dashboard. */
  url?: string;
  targetView: 'course' | 'grades' | 'calendar';
}

export interface LowAssessment {
  courseId: string;
  courseName: string;
  courseTone: Course['tone'];
  assessment: Assessment;
  score10: number;
}

export const STATUS_LABEL: Record<CourseStatus, string> = {
  good: 'Ổn',
  watch: 'Theo dõi',
  risk: 'Nguy cơ',
  none: 'Chưa có điểm',
};

const PRIORITY_ORDER: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export function assessmentScore10(a: Assessment): number | null {
  if (a.score == null || Number.isNaN(a.score)) return null;
  const max = a.maxScore && a.maxScore > 0 ? a.maxScore : 10;
  return clampScore((a.score / max) * 10);
}

export function courseStats(course: Course, lowGradeThreshold = 8): CourseStats {
  const all = course.assessments;
  const weighted = all.filter((a) => a.weight > 0);
  const graded = weighted.filter((a) => assessmentScore10(a) !== null);
  const totalWeight = weighted.reduce((sum, a) => sum + a.weight, 0);
  const gradedWeight = graded.reduce((sum, a) => sum + a.weight, 0);
  const weightedPoints = graded.reduce(
    (sum, a) => sum + (assessmentScore10(a) as number) * a.weight,
    0,
  );
  const computed = gradedWeight > 0 ? weightedPoints / gradedWeight : null;
  const score =
    typeof course.currentScore === 'number' && Number.isFinite(course.currentScore)
      ? clampScore(course.currentScore)
      : computed;
  const missingCount = all.filter((a) => a.status === 'missing').length;
  const upcoming = all
    .filter((a) => a.dueAt && assessmentScore10(a) === null && a.status !== 'graded')
    .slice()
    .sort((a, b) => new Date(a.dueAt as string).getTime() - new Date(b.dueAt as string).getTime());
  const nextAssessment = upcoming[0] ?? null;

  const roundedScore = score == null ? null : round1(score);
  let status: CourseStatus;
  if (missingCount > 0) status = 'risk';
  else if (roundedScore == null) status = 'none';
  // Ngưỡng cảnh báo 8.0 → dưới 7.8 là nguy cơ, 7.8–8.4 là theo dõi, từ 8.5 là ổn.
  else if (roundedScore < lowGradeThreshold - 0.2) status = 'risk';
  else if (roundedScore < lowGradeThreshold + 0.5) status = 'watch';
  else status = 'good';

  const progress =
    typeof course.progress === 'number'
      ? Math.max(0, Math.min(100, course.progress))
      : totalWeight > 0
        ? Math.round((gradedWeight / totalWeight) * 100)
        : 0;

  return {
    score,
    gradedWeight,
    totalWeight,
    remainingWeight: Math.max(0, totalWeight - gradedWeight),
    gradedCount: graded.length,
    totalCount: all.length,
    progress,
    status,
    label: STATUS_LABEL[status],
    missingCount,
    nextDueAt: nextAssessment?.dueAt ?? null,
    nextAssessment,
  };
}

export function statsMap(snapshot: Snapshot): Record<string, CourseStats> {
  return Object.fromEntries(
    snapshot.courses.map((course) => [course.id, courseStats(course, snapshot.settings.lowGradeThreshold)]),
  );
}

/** Chuyển điểm 10 sang thang 4 tham khảo (không phải quy chế chính thức của UTH). */
export function scale10To4(score10: number): number {
  if (score10 >= 9.0) return 4.0;
  if (score10 >= 8.5) return 3.7;
  if (score10 >= 8.0) return 3.5;
  if (score10 >= 7.0) return 3.0;
  if (score10 >= 6.5) return 2.5;
  if (score10 >= 6.0) return 2.0;
  if (score10 >= 5.5) return 1.5;
  if (score10 >= 5.0) return 1.0;
  if (score10 >= 4.0) return 0.7;
  return 0.0;
}

export function computeGpa(snapshot: Snapshot, map: Record<string, CourseStats> = statsMap(snapshot)): GpaResult {
  let credits = 0;
  let creditsWithScore = 0;
  let weighted = 0;
  let scoredCourses = 0;
  for (const course of snapshot.courses) {
    const credit = Number(course.credits) || 0;
    credits += credit;
    const score = map[course.id]?.score;
    if (score != null && credit > 0) {
      creditsWithScore += credit;
      weighted += score * credit;
      scoredCourses += 1;
    }
  }
  if (!creditsWithScore) {
    return { gpa10: null, gpa4: null, credits, creditsWithScore, scoredCourses };
  }
  const gpa10 = weighted / creditsWithScore;
  return {
    gpa10: round1(gpa10),
    gpa4: Math.round(scale10To4(gpa10) * 100) / 100,
    credits,
    creditsWithScore,
    scoredCourses,
  };
}

export function computeHealth(snapshot: Snapshot, now: Date = new Date()): number {
  const gpa = computeGpa(snapshot);
  if (gpa.gpa10 == null) return 0;
  const map = statsMap(snapshot);
  const missing = Object.values(map).reduce((sum, s) => sum + s.missingCount, 0);
  const overdue = snapshot.tasks.filter((t) => !t.completed && new Date(t.dueAt).getTime() < now.getTime()).length;
  const penalty = missing + overdue;
  return Math.max(0, Math.min(100, Math.round(gpa.gpa10 * 10 + (penalty === 0 ? 2 : -4 * penalty))));
}

export function healthCopy(score: number): string {
  if (score >= 85) return 'Đang giữ nhịp tốt';
  if (score >= 75) return 'Khá vững, thêm chút đà nữa';
  if (score >= 65) return 'Cần chỉnh lại nhịp học';
  return 'Cần cứu ngay vài môn';
}

export function getLowAssessments(snapshot: Snapshot): LowAssessment[] {
  const threshold = snapshot.settings.lowGradeThreshold;
  const rows: LowAssessment[] = [];
  for (const course of snapshot.courses) {
    for (const assessment of course.assessments) {
      // Đầu điểm trọng số 0 không kéo GPA / không vào bảng điểm trọng số → không đưa vào Radar.
      if (assessment.weight <= 0) continue;
      const score10 = assessmentScore10(assessment);
      if (score10 !== null && score10 < threshold) {
        rows.push({
          courseId: course.id,
          courseName: course.shortName || course.name,
          courseTone: course.tone,
          assessment,
          score10,
        });
      }
    }
  }
  return rows.sort((a, b) => a.score10 - b.score10);
}

/**
 * Mỗi môn chỉ giữ đầu điểm yếu nhất — tránh một môn nhiều quiz thấp làm ngập
 * Radar / Cần cải thiện. Danh sách đầy đủ vẫn lọc được trong bảng Điểm số.
 */
export function getWeakestLowAssessments(snapshot: Snapshot): LowAssessment[] {
  const byCourse = new Map<string, LowAssessment>();
  for (const row of getLowAssessments(snapshot)) {
    const current = byCourse.get(row.courseId);
    if (!current || row.score10 < current.score10) byCourse.set(row.courseId, row);
  }
  return [...byCourse.values()].sort((a, b) => a.score10 - b.score10);
}

export function upcomingAssessments(snapshot: Snapshot, now: Date = new Date()): LowAssessment[] {
  const rows: LowAssessment[] = [];
  for (const course of snapshot.courses) {
    for (const assessment of course.assessments) {
      if (assessment.dueAt && assessmentScore10(assessment) === null && assessment.status !== 'graded') {
        const due = new Date(assessment.dueAt).getTime();
        if (Number.isFinite(due)) {
          rows.push({
            courseId: course.id,
            courseName: course.shortName || course.name,
            courseTone: course.tone,
            assessment,
            score10: 0,
          });
        }
      }
    }
  }
  return rows.sort(
    (a, b) => new Date(a.assessment.dueAt as string).getTime() - new Date(b.assessment.dueAt as string).getTime(),
  );
}

export function getAttentionItems(
  snapshot: Snapshot,
  now: Date = new Date(),
  options: { ignoreDismissals?: boolean } = {},
): AttentionItem[] {
  const items: AttentionItem[] = [];
  const threshold = snapshot.settings.lowGradeThreshold;
  const courseById = new Map(snapshot.courses.map((c) => [c.id, c]));

  for (const row of upcomingAssessments(snapshot, now)) {
    const due = new Date(row.assessment.dueAt as string).getTime();
    const hours = (due - now.getTime()) / 3_600_000;
    const overdue = hours < 0;
    const priority: Priority = overdue || hours <= 24 ? 'urgent' : hours <= 72 ? 'high' : 'medium';
    items.push({
      id: `deadline-${row.assessment.id}`,
      // Quá hạn chưa có điểm không đồng nghĩa chưa nộp — chỉ giữ nhãn "quá hạn" qua meta.
      kind: row.assessment.status === 'missing' ? 'missing' : 'deadline',
      priority,
      title: row.assessment.name,
      courseId: row.courseId,
      courseName: row.courseName,
      detail: overdue
        ? row.assessment.weight > 0
          ? `Quá hạn chưa có điểm · trọng số ${row.assessment.weight}%`
          : 'Quá hạn chưa có điểm · không tính trọng số'
        : row.assessment.weight > 0
          ? `Trọng số ${row.assessment.weight}% · chưa có điểm`
          : 'Hoạt động không tính trọng số · chưa hoàn thành',
      meta: formatDue(row.assessment.dueAt as string, now),
      dueAt: row.assessment.dueAt,
      assessmentId: row.assessment.id,
      url: row.assessment.url,
      targetView: 'course',
    });
  }

  for (const course of snapshot.courses) {
    let weakestLow: { assessment: Assessment; score10: number } | null = null;
    for (const assessment of course.assessments) {
      if (assessment.status === 'missing' && !assessment.dueAt) {
        items.push({
          id: `missing-${assessment.id}`,
          kind: 'missing',
          priority: 'urgent',
          title: assessment.name,
          courseId: course.id,
          courseName: course.shortName || course.name,
          detail: `Chưa nộp · trọng số ${assessment.weight}%`,
          meta: 'Chưa hoàn thành',
          assessmentId: assessment.id,
          url: assessment.url,
          targetView: 'course',
        });
      }
      const score10 = assessmentScore10(assessment);
      // Trọng số 0 không kéo GPA / không vào Radar — cũng không được chiếm suất
      // "điểm yếu nhất môn" thay cho đầu điểm thật.
      if (assessment.weight > 0 && score10 !== null && score10 < threshold) {
        if (!weakestLow || score10 < weakestLow.score10) weakestLow = { assessment, score10 };
      }
    }
    // Mỗi môn chỉ đưa đầu điểm yếu nhất vào "Cần xử lý" để danh sách không bị
    // nhấn chìm bởi hàng chục đầu điểm nhỏ của cùng một môn.
    if (weakestLow) {
      const { assessment, score10 } = weakestLow;
      items.push({
        id: `low-${assessment.id}`,
        kind: 'low-score',
        priority: score10 < threshold - 1 ? 'high' : 'medium',
        title: `${assessment.name} chỉ đạt ${score10.toFixed(1)}/10`,
        courseId: course.id,
        courseName: course.shortName || course.name,
        detail: `Trọng số ${assessment.weight}% · dưới ngưỡng ${threshold.toFixed(1)}`,
        meta: assessment.note || 'Điểm thấp',
        assessmentId: assessment.id,
        url: assessment.url,
        targetView: 'grades',
      });
    }
  }

  for (const task of snapshot.tasks) {
    if (task.completed) continue;
    const due = new Date(task.dueAt).getTime();
    if (!Number.isFinite(due)) continue;
    const hours = (due - now.getTime()) / 3_600_000;
    const priority: Priority = hours < 0 || hours <= 24 ? 'urgent' : hours <= 72 ? 'high' : 'medium';
    const course = task.courseId ? courseById.get(task.courseId) : undefined;
    items.push({
      id: `task-${task.id}`,
      kind: 'deadline',
      priority,
      title: task.title,
      courseId: task.courseId,
      courseName: course?.shortName || course?.name,
      detail: task.detail || 'Deadline tự thêm',
      meta: formatDue(task.dueAt, now),
      dueAt: task.dueAt,
      taskId: task.id,
      url: task.url,
      targetView: 'calendar',
    });
  }

  // Ưu tiên việc còn kịp xoay: hạn trong 24h → 72h → mới quá hạn → điểm thấp → hạn xa.
  // Việc quá hạn không được đẩy bài còn 2 giờ ra khỏi 3 ô đầu của widget.
  const actionBucket = (item: AttentionItem): number => {
    if (item.kind === 'low-score') return 3;
    if (!item.dueAt) return 2;
    const due = Date.parse(item.dueAt);
    if (!Number.isFinite(due)) return 3;
    const hours = (due - now.getTime()) / 3_600_000;
    if (hours >= 0 && hours <= 24) return 0;
    if (hours > 24 && hours <= 72) return 1;
    if (hours < 0) return 2;
    return 4;
  };
  const sorted = items.sort((a, b) => {
    const bucket = actionBucket(a) - actionBucket(b);
    if (bucket !== 0) return bucket;
    const p = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (p !== 0) return p;
    if (a.dueAt && b.dueAt) return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    if (a.dueAt) return -1;
    if (b.dueAt) return 1;
    return a.id.localeCompare(b.id);
  });
  if (options.ignoreDismissals) return sorted;
  const handled = snapshot.attention?.handled ?? {};
  const snoozed = snapshot.attention?.snoozed ?? {};
  return sorted.filter((item) => {
    if (handled[item.id]) return false;
    const snoozedUntil = snoozed[item.id];
    return !(snoozedUntil && Date.parse(snoozedUntil) > now.getTime());
  });
}

export function upcomingDeadlines(snapshot: Snapshot, now: Date = new Date()): AttentionItem[] {
  return getAttentionItems(snapshot, now).filter((item) => item.kind === 'deadline' || item.kind === 'missing');
}

/** Điểm trung bình cần đạt ở phần trọng số còn lại để đạt mục tiêu môn. */
export function averageNeededForTarget(course: Course, target = 8.0): number | null {
  const stats = courseStats(course);
  if (stats.remainingWeight <= 0 || stats.score == null || stats.totalWeight <= 0) return null;
  const earned = stats.score * stats.gradedWeight;
  const needed = (target * stats.totalWeight - earned) / stats.remainingWeight;
  return clampScore(needed);
}

export interface WeekDay {
  date: string;
  label: string;
  minutes: number;
  isToday: boolean;
}

export const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function getWeekStudy(snapshot: Snapshot, now: Date = new Date()): {
  days: WeekDay[];
  total: number;
  todayIndex: number;
} {
  const monday = startOfWeek(now);
  const logs = new Map(snapshot.studyLog.map((d) => [d.date, d.minutes]));
  const todayKey = localDateKey(now);
  const days: WeekDay[] = WEEKDAY_LABELS.map((label, index) => {
    const date = addDays(monday, index);
    const key = localDateKey(date);
    return { date: key, label, minutes: logs.get(key) ?? 0, isToday: key === todayKey };
  });
  return { days, total: days.reduce((sum, d) => sum + d.minutes, 0), todayIndex: days.findIndex((d) => d.isToday) };
}

export function getStudyStreak(snapshot: Snapshot, now: Date = new Date()): number {
  const map = new Map(snapshot.studyLog.map((d) => [d.date, d.minutes]));
  let streak = 0;
  let cursor = startOfDay(now);
  if (!(map.get(localDateKey(cursor)) ?? 0)) {
    cursor = addDays(cursor, -1);
  }
  while ((map.get(localDateKey(cursor)) ?? 0) > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function addStudyMinutes(log: StudyDay[], now: Date, minutes: number): StudyDay[] {
  const key = localDateKey(now);
  const existing = log.find((d) => d.date === key);
  if (existing) {
    return log.map((d) => (d.date === key ? { ...d, minutes: d.minutes + minutes } : d));
  }
  return [...log, { date: key, minutes }].sort((a, b) => a.date.localeCompare(b.date));
}

export function gradeToStatusLabel(status: string): string {
  switch (status) {
    case 'graded':
      return 'Đã có điểm';
    case 'pending':
      return 'Chờ nộp';
    case 'missing':
      return 'Chưa nộp';
    case 'upcoming':
      return 'Sắp tới';
    case 'not-graded':
      return 'Chưa chấm';
    default:
      return status;
  }
}
