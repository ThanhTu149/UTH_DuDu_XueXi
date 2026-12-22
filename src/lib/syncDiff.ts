import type { Assessment, Course, Snapshot, SyncChange, SyncChangeKind, TaskItem } from '../types';
import { assessmentScore10 } from './analytics';

function norm(text: string): string {
  return text
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const DATE_FORMAT = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit',
  hour12: false,
});

function fmtDate(iso: string): string {
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? DATE_FORMAT.format(date) : iso;
}

function score10(assessment: Assessment): number | null {
  const value = assessmentScore10(assessment);
  return value == null ? null : Math.round(value * 10) / 10;
}

function findOld(previousCourse: Course | undefined, assessment: Assessment): Assessment | undefined {
  if (!previousCourse) return undefined;
  const key = norm(assessment.name);
  return previousCourse.assessments.find((old) => old.id === assessment.id || norm(old.name) === key);
}

const ORDER: Record<SyncChangeKind, number> = {
  'grade-added': 0,
  'grade-changed': 1,
  'deadline-moved': 2,
  'deadline-added': 3,
  'deadline-removed': 4,
  'course-added': 5,
  'course-removed': 6,
};

function taskChange(kind: 'deadline-added' | 'deadline-moved' | 'deadline-removed', task: TaskItem, previous?: TaskItem): SyncChange {
  if (kind === 'deadline-moved' && previous) {
    return {
      id: `moved-${task.id}`,
      kind,
      courseId: task.courseId,
      text: `Hạn "${task.title}" dời từ ${fmtDate(previous.dueAt)} sang ${fmtDate(task.dueAt)}.`,
    };
  }
  if (kind === 'deadline-added') {
    return {
      id: `task-added-${task.id}`,
      kind,
      courseId: task.courseId,
      text: `Hạn mới: "${task.title}" — ${fmtDate(task.dueAt)}.`,
    };
  }
  return {
    id: `task-removed-${task.id}`,
    kind,
    courseId: task.courseId,
    text: `"${task.title}" không còn trong lịch UTH.`,
  };
}

/**
 * So sánh hai snapshot UTH để trả lời "Từ lần cuối tao xem, có gì thay đổi?".
 * Không tạo thay đổi khi lần đầu chuyển từ dữ liệu minh hoạ sang UTH.
 */
export function buildSyncChanges(previous: Snapshot, next: Snapshot): SyncChange[] {
  if (previous.source !== 'uth') return [];
  const changes: SyncChange[] = [];
  const previousCourses = new Map(previous.courses.map((course) => [course.id, course]));
  const nextCourseIds = new Set(next.courses.map((course) => course.id));

  for (const course of next.courses) {
    const oldCourse = previousCourses.get(course.id);
    const courseName = course.shortName || course.name;
    if (!oldCourse) {
      changes.push({
        id: `course-added-${course.id}`,
        kind: 'course-added',
        courseId: course.id,
        courseName,
        text: `Môn ${courseName} vừa xuất hiện trong học kỳ.`,
      });
      continue;
    }
    for (const assessment of course.assessments) {
      const old = findOld(oldCourse, assessment);
      const current = score10(assessment);
      const before = old ? score10(old) : null;
      if (current != null && before == null) {
        changes.push({
          id: `grade-added-${course.id}-${assessment.id}`,
          kind: 'grade-added',
          courseId: course.id,
          courseName,
          text: `${courseName} vừa có điểm ${assessment.name}: ${current.toFixed(1)}/10.`,
        });
      } else if (current != null && before != null && Math.abs(current - before) >= 0.05) {
        const direction = current > before ? 'lên' : 'xuống';
        changes.push({
          id: `grade-changed-${course.id}-${assessment.id}`,
          kind: 'grade-changed',
          courseId: course.id,
          courseName,
          text: `${courseName} · ${assessment.name} đổi từ ${before.toFixed(1)} ${direction} ${current.toFixed(1)}/10.`,
        });
      }
      // Đầu điểm đã có điểm (cũ hoặc mới) không còn là deadline cần hành động:
      // bỏ qua các báo "mất hạn / thêm hạn" để không báo ngược khi quiz vừa được chấm.
      const isGraded = current != null || before != null;
      if (!isGraded && old?.dueAt && assessment.dueAt) {
        if (Math.abs(Date.parse(old.dueAt) - Date.parse(assessment.dueAt)) > 60_000) {
          changes.push({
            id: `deadline-moved-${course.id}-${assessment.id}`,
            kind: 'deadline-moved',
            courseId: course.id,
            courseName,
            text: `Hạn ${assessment.name} (${courseName}) dời từ ${fmtDate(old.dueAt)} sang ${fmtDate(assessment.dueAt)}.`,
          });
        }
      } else if (!isGraded && !old?.dueAt && assessment.dueAt) {
        changes.push({
          id: `deadline-added-${course.id}-${assessment.id}`,
          kind: 'deadline-added',
          courseId: course.id,
          courseName,
          text: `Hạn mới: ${assessment.name} (${courseName}) — ${fmtDate(assessment.dueAt)}.`,
        });
      } else if (!isGraded && old?.dueAt && !assessment.dueAt) {
        changes.push({
          id: `deadline-removed-${course.id}-${assessment.id}`,
          kind: 'deadline-removed',
          courseId: course.id,
          courseName,
          text: `Hạn ${assessment.name} (${courseName}) không còn trong lịch UTH.`,
        });
      }
    }
  }

  for (const oldCourse of previous.courses) {
    if (nextCourseIds.has(oldCourse.id)) continue;
    changes.push({
      id: `course-removed-${oldCourse.id}`,
      kind: 'course-removed',
      courseId: oldCourse.id,
      courseName: oldCourse.shortName || oldCourse.name,
      text: `Môn ${oldCourse.shortName || oldCourse.name} không còn trong học kỳ.`,
    });
  }

  const oldTasks = new Map(previous.tasks.filter((task) => task.id.startsWith('uth-event-')).map((task) => [task.id, task]));
  const nextUthTasks = next.tasks.filter((task) => task.id.startsWith('uth-event-'));
  const nextTaskIds = new Set(nextUthTasks.map((task) => task.id));
  const representedByAssessment = (task: TaskItem): boolean => {
    const course = next.courses.find((item) => item.id === task.courseId);
    if (!course) return false;
    const key = norm(task.title);
    return course.assessments.some(
      (assessment) =>
        norm(assessment.name) === key &&
        (assessment.dueAt != null || assessment.score != null || assessment.status === 'graded'),
    );
  };
  for (const task of nextUthTasks) {
    if (representedByAssessment(task)) continue;
    const old = oldTasks.get(task.id);
    if (!old) changes.push(taskChange('deadline-added', task));
    else if (Math.abs(Date.parse(old.dueAt) - Date.parse(task.dueAt)) > 60_000) {
      changes.push(taskChange('deadline-moved', task, old));
    }
  }
  for (const old of oldTasks.values()) {
    if (!nextTaskIds.has(old.id) && !representedByAssessment(old)) changes.push(taskChange('deadline-removed', old));
  }

  const seen = new Set<string>();
  return changes
    .filter((change) => {
      if (seen.has(change.id)) return false;
      seen.add(change.id);
      return true;
    })
    .sort((a, b) => ORDER[a.kind] - ORDER[b.kind])
    .slice(0, 12);
}
