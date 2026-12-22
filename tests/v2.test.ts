import { describe, expect, it } from 'vitest';
import { buildDemoSnapshot } from '../src/data/demo';
import { buildTonightPlan } from '../src/lib/studyPlan';
import { buildSyncChanges } from '../src/lib/syncDiff';
import { getAttentionItems, getLowAssessments, getWeakestLowAssessments } from '../src/lib/analytics';
import { isSnapshot, mergeUthPayload } from '../src/lib/storage';
import { enrichAssessmentsWithEvents } from '../src/lib/uthParser';
import type { Course, Snapshot, TaskItem, UthSyncPayload } from '../src/types';

process.env.TZ = 'Asia/Ho_Chi_Minh';

const NOW = new Date('2026-12-22T21:44:00+07:00');
const AT = '2026-12-22T14:44:00.000Z';

function demo(): Snapshot {
  return buildDemoSnapshot(NOW);
}

function makeTask(id: string, title: string, dueAt: string, extra: Partial<TaskItem> = {}): TaskItem {
  return { id, title, dueAt, kind: 'assignment', ...extra };
}

describe('ưu tiên việc còn cứu được trước việc quá hạn', () => {
  it('ba việc quá hạn không chiếm suất của deadline còn 2 giờ', () => {
    const snapshot = demo();
    const overdue = [
      makeTask('manual-old-1', 'Việc quá hạn 1', '2026-12-19T10:00:00.000Z', { detail: 'tự thêm' }),
      makeTask('manual-old-2', 'Việc quá hạn 2', '2026-12-20T10:00:00.000Z', { detail: 'tự thêm' }),
      makeTask('manual-old-3', 'Việc quá hạn 3', '2026-12-21T10:00:00.000Z', { detail: 'tự thêm' }),
    ];
    const items = getAttentionItems({ ...snapshot, tasks: [...overdue, ...snapshot.tasks] }, NOW);
    const urgentFuture = items.find((item) => item.id === 'deadline-gt2-a4')!;
    expect(items[0].id).toBe('deadline-gt2-a4');
    expect(items.indexOf(urgentFuture)).toBeLessThan(items.findIndex((item) => item.id === 'task-manual-old-1'));
    expect(items.slice(0, 3).map((item) => item.title)).toContain('Nộp bài tập nhóm');
    // Việc quá hạn vẫn có thể vào 3 ô nếu không còn deadline gần nào khác,
    // nhưng không được chiếm vị trí đầu tiên của bài còn 2 giờ.
    expect(items[0].id).not.toMatch(/^task-manual-old/);
  });
});

describe('mergeUthPayload — giữ dữ liệu tốt gần nhất khi đồng bộ một phần', () => {
  function baseUth(): Snapshot {
    const snapshot = demo();
    const courseA: Course = {
      ...snapshot.courses[0],
      assessments: snapshot.courses[0].assessments.map((assessment, index) =>
        index === 0 ? { ...assessment, dueAt: '2026-12-25T10:00:00.000Z' } : assessment,
      ),
    };
    const courseB = snapshot.courses[1];
    return {
      ...snapshot,
      source: 'uth',
      syncedAt: '2026-12-20T10:00:00.000Z',
      courses: [courseA, courseB],
      tasks: [
        makeTask('manual-1', 'Việc tự thêm', '2026-12-30T10:00:00.000Z'),
        makeTask('uth-event-old', 'Deadline lịch cũ', '2026-12-28T10:00:00.000Z', { courseId: courseA.id }),
      ],
      sync: {
        at: '2026-12-20T10:00:00.000Z',
        partial: false,
        gradesAt: '2026-12-20T10:00:00.000Z',
        calendarAt: '2026-12-20T10:00:00.000Z',
        calendarOk: true,
        coursesTotal: 2,
        coursesUpdated: 2,
        coursesFailed: 0,
      },
    };
  }

  it('môn lỗi + lịch lỗi được giữ nguyên dữ liệu cũ, không mất deadline', () => {
    const previous = baseUth();
    const courseA = previous.courses[0];
    const courseB = previous.courses[1];
    // Môn A đọc được nhưng kết quả lịch bị mất dueAt; môn B lỗi hoàn toàn.
    const incomingA: Course = {
      ...courseA,
      assessments: courseA.assessments.map((assessment) => ({ ...assessment, dueAt: undefined })),
    };
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: [incomingA],
      tasks: [],
      warnings: ['Không lấy được lịch/deadline từ UTH'],
      report: {
        at: AT,
        coursesTotal: 2,
        coursesOk: [courseA.id],
        coursesFailed: [courseB.id],
        coursesEmpty: [],
        calendarOk: false,
        calendarError: 'timeout',
        profileOk: true,
      },
    };
    const merged = mergeUthPayload(previous, payload);

    expect(merged.courses.map((course) => course.id)).toEqual([courseA.id, courseB.id]);
    expect(merged.courses[0].assessments[0].dueAt).toBe('2026-12-25T10:00:00.000Z');
    expect(merged.courses[1]).toEqual(courseB);
    expect(merged.tasks.map((task) => task.id)).toEqual(['manual-1', 'uth-event-old']);
    expect(merged.sync).toMatchObject({
      partial: true,
      calendarOk: false,
      calendarAt: '2026-12-20T10:00:00.000Z',
      coursesUpdated: 1,
      coursesFailed: 1,
      coursesTotal: 2,
    });
    expect(merged.tasks.find((task) => task.id === 'manual-1')).toBeTruthy();
    expect(isSnapshot(merged)).toBe(true);
  });

  it('báo cáo điểm rỗng bất thường không xoá bài/điểm cũ của môn đó', () => {
    const previous = baseUth();
    const courseA = previous.courses[0];
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: [{ ...courseA, assessments: [] }],
      tasks: [],
      report: {
        at: AT,
        coursesTotal: 1,
        coursesOk: [courseA.id],
        coursesFailed: [],
        coursesEmpty: [courseA.id],
        calendarOk: true,
        profileOk: true,
      },
    };
    const merged = mergeUthPayload(previous, payload);
    expect(merged.courses[0].assessments.length).toBe(courseA.assessments.length);
    expect(merged.sync?.partial).toBe(true);
    expect(merged.sync?.calendarOk).toBe(true);
  });

  it('lần đồng bộ đầy đủ vẫn giữ deadline cũ ngoài cửa sổ event và không báo partial', () => {
    const previous = baseUth();
    const courseA = previous.courses[0];
    const courseB = previous.courses[1];
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: [courseA, courseB],
      tasks: [makeTask('uth-event-new', 'Deadline mới', '2026-12-29T10:00:00.000Z', { courseId: courseA.id })],
      report: {
        at: AT,
        coursesTotal: 2,
        coursesOk: [courseA.id, courseB.id],
        coursesFailed: [],
        coursesEmpty: [],
        calendarOk: true,
        profileOk: true,
      },
    };
    const merged = mergeUthPayload(previous, payload);
    expect(merged.sync?.partial).toBe(false);
    // Event cũ không còn trong payload (vd. rơi khỏi cửa sổ lịch) vẫn là last-known-good;
    // không âm thầm xoá deadline đang nhắc.
    expect(merged.tasks.map((task) => task.id)).toEqual(['manual-1', 'uth-event-old', 'uth-event-new']);
    expect(merged.sync?.calendarAt).toBe(AT);
    expect(merged.sync?.gradesAt).toBe(AT);
  });

  it('calendarOk=true nhưng assessment thiếu dueAt / event mất khỏi cửa sổ: vẫn giữ dueAt, task cũ và không báo mất hạn', () => {
    const previous = baseUth();
    const courseA = previous.courses[0];
    const study = courseA.assessments[0];
    const incomingA: Course = {
      ...courseA,
      assessments: courseA.assessments.map((assessment) =>
        assessment.id === study.id ? { ...assessment, dueAt: undefined } : assessment,
      ),
    };
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: [incomingA, previous.courses[1]],
      tasks: [],
      report: {
        at: AT,
        coursesTotal: 2,
        coursesOk: [courseA.id, previous.courses[1].id],
        coursesFailed: [],
        coursesEmpty: [],
        calendarOk: true,
        profileOk: true,
      },
    };
    const merged = mergeUthPayload(previous, payload);
    expect(merged.courses[0].assessments[0].dueAt).toBe(study.dueAt);
    expect(merged.tasks.some((task) => task.id === 'uth-event-old')).toBe(true);
    expect(merged.sync?.partial).toBe(false);
    expect(buildSyncChanges(previous, merged).filter((change) => change.kind.startsWith('deadline-'))).toEqual([]);
  });

  it('môn báo cáo rỗng không được tính vào coursesUpdated', () => {
    const previous = baseUth();
    const courseA = previous.courses[0];
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: [{ ...courseA, assessments: [] }, previous.courses[1]],
      tasks: [],
      report: {
        at: AT,
        coursesTotal: 2,
        coursesOk: [courseA.id, previous.courses[1].id],
        coursesFailed: [],
        coursesEmpty: [courseA.id],
        calendarOk: true,
        profileOk: true,
      },
    };
    const merged = mergeUthPayload(previous, payload);
    expect(merged.sync?.partial).toBe(true);
    expect(merged.sync?.coursesUpdated).toBe(1);
    expect(merged.sync?.coursesFailed).toBe(0);
  });

  it('đầu điểm vừa chấm: task event trùng tên bị bỏ, không còn deadline quá hạn ảo', () => {
    const previous = baseUth();
    const courseA = previous.courses[0];
    const target = courseA.assessments.find((assessment) => assessment.score == null) ?? courseA.assessments[0];
    const gradedCourse: Course = {
      ...courseA,
      assessments: courseA.assessments.map((assessment) =>
        assessment.id === target.id ? { ...assessment, score: 8.5, status: 'graded' as const } : assessment,
      ),
    };
    const previousWithEvent: Snapshot = {
      ...previous,
      courses: previous.courses.map((course) => (course.id === courseA.id ? gradedCourse : course)),
      tasks: [
        ...previous.tasks,
        makeTask('uth-event-target', target.name, target.dueAt ?? '2026-12-23T10:00:00.000Z', { courseId: courseA.id }),
      ],
    };
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: [gradedCourse, previous.courses[1]],
      tasks: [],
      report: {
        at: AT,
        coursesTotal: 2,
        coursesOk: [courseA.id, previous.courses[1].id],
        coursesFailed: [],
        coursesEmpty: [],
        calendarOk: true,
        profileOk: true,
      },
    };
    const merged = mergeUthPayload(previousWithEvent, payload);
    expect(merged.tasks.some((task) => task.id === 'uth-event-target')).toBe(false);
    expect(merged.tasks.some((task) => task.id === 'uth-event-old')).toBe(true);
    expect(buildSyncChanges(previousWithEvent, merged).map((change) => change.kind)).not.toContain('deadline-removed');
  });

  it('merge cùng một payload lần hai vẫn giữ "Có gì mới" của lần đầu', () => {
    const base = baseUth();
    const courseA = base.courses[0];
    const ungraded = {
      ...courseA,
      assessments: courseA.assessments.map((assessment, index) =>
        index === 0 ? { ...assessment, score: null, status: 'upcoming' as const } : assessment,
      ),
    };
    const previous: Snapshot = { ...base, courses: [ungraded, base.courses[1]] };
    const incoming: Course = {
      ...ungraded,
      assessments: ungraded.assessments.map((assessment, index) =>
        index === 0 ? { ...assessment, score: 8.5, status: 'graded' as const } : assessment,
      ),
    };
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: [incoming, previous.courses[1]],
      tasks: [],
      report: {
        at: AT,
        coursesTotal: 2,
        coursesOk: [courseA.id, previous.courses[1].id],
        coursesFailed: [],
        coursesEmpty: [],
        calendarOk: true,
        profileOk: true,
      },
    };
    const first = mergeUthPayload(previous, payload);
    expect(first.sync?.changes?.length ?? 0).toBeGreaterThan(0);
    const second = mergeUthPayload(first, payload);
    expect(second.sync?.changes).toEqual(first.sync?.changes);
  });
});

describe('mergeUthPayload — tín chỉ người dùng đã sửa được tôn trọng', () => {
  it('không ghi đè creditsEstimated=false khi đồng bộ lại', () => {
    const previous = demo();
    const target = previous.courses[0];
    const edited: Snapshot = {
      ...previous,
      source: 'uth',
      courses: previous.courses.map((course) =>
        course.id === target.id ? { ...course, credits: 3, creditsEstimated: false } : course,
      ),
    };
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: previous.courses.map((course) => ({ ...course, credits: 1, creditsEstimated: true })),
      tasks: [],
      report: {
        at: AT,
        coursesTotal: previous.courses.length,
        coursesOk: previous.courses.map((course) => course.id),
        coursesFailed: [],
        coursesEmpty: [],
        calendarOk: true,
        profileOk: true,
      },
    };
    const merged = mergeUthPayload(edited, payload);
    const kept = merged.courses.find((course) => course.id === target.id)!;
    expect(kept.credits).toBe(3);
    expect(kept.creditsEstimated).toBe(false);
  });
});

describe('buildSyncChanges — "Có gì mới trên UTH?"', () => {
  it('không báo gì khi lần đầu chuyển từ demo sang UTH', () => {
    const previous = demo();
    expect(buildSyncChanges(previous, { ...previous, source: 'uth' })).toEqual([]);
  });

  it('báo điểm mới, điểm đổi, hạn dời và task mới', () => {
    const base = demo();
    const course = base.courses.find((item) => item.assessments.some((a) => a.score == null))!;
    const ungraded = course.assessments.find((a) => a.score == null)!;
    const movedAssessment = {
      ...ungraded,
      id: 'moved-assessment',
      name: 'Bài kiểm tra dời hạn',
      score: null,
      status: 'upcoming' as const,
      dueAt: '2026-12-24T10:00:00.000Z',
    };
    const previous: Snapshot = {
      ...base,
      source: 'uth',
      courses: base.courses.map((item) =>
        item.id === course.id ? { ...item, assessments: [...item.assessments, movedAssessment] } : item,
      ),
    };

    const next: Snapshot = {
      ...previous,
      courses: previous.courses.map((item) => {
        let assessments = item.assessments;
        if (item.id === course.id) {
          assessments = assessments.map((a) => {
            if (a.id === ungraded.id) return { ...a, score: 9, status: 'graded' as const };
            if (a.id === movedAssessment.id) {
              return { ...a, dueAt: '2026-12-25T10:00:00.000Z' };
            }
            return a;
          });
        }
        return { ...item, assessments };
      }),
      tasks: [...previous.tasks, makeTask('uth-event-new', 'Bài mới', '2026-12-29T10:00:00.000Z')],
    };
    const changes = buildSyncChanges(previous, next);
    expect(changes.map((change) => change.kind)).toContain('grade-added');
    expect(changes.map((change) => change.kind)).toContain('deadline-moved');
    expect(changes.map((change) => change.kind)).toContain('deadline-added');
    const grade = changes.find((change) => change.kind === 'grade-added')!;
    expect(grade.text).toContain('vừa có điểm');
    expect(grade.text).toContain('9.0/10');
    const moved = changes.find((change) => change.kind === 'deadline-moved');
    expect(moved?.text).toContain('dời từ');
  });

  it('không báo "mất hạn / thêm hạn" khi đầu điểm vừa được chấm', () => {
    const base = demo();
    const course = base.courses.find((item) => item.assessments.some((a) => a.score == null && !!a.dueAt))!;
    const target = course.assessments.find((a) => a.score == null && !!a.dueAt)!;
    const previous: Snapshot = { ...base, source: 'uth' };
    const next: Snapshot = {
      ...previous,
      courses: previous.courses.map((item) =>
        item.id === course.id
          ? {
              ...item,
              assessments: item.assessments.map((a) =>
                a.id === target.id ? { ...a, score: 9, status: 'graded' as const } : a,
              ),
            }
          : item,
      ),
      tasks: [],
    };
    const changes = buildSyncChanges(previous, next);
    expect(changes.map((change) => change.kind)).toEqual(['grade-added']);
  });

  it('điểm giảm dùng chữ "xuống", không phải "lên"', () => {
    const previous: Snapshot = { ...demo(), source: 'uth' };
    const course = previous.courses.find((item) => item.assessments.some((a) => a.score != null))!;
    const graded = course.assessments.find((a) => a.score != null)!;
    const before = graded.score!;
    const next: Snapshot = {
      ...previous,
      courses: previous.courses.map((item) =>
        item.id === course.id
          ? {
              ...item,
              assessments: item.assessments.map((a) =>
                a.id === graded.id ? { ...a, score: Math.max(0, before - 1) } : a,
              ),
            }
          : item,
      ),
    };
    const change = buildSyncChanges(previous, next).find((item) => item.kind === 'grade-changed');
    expect(change?.text).toContain('xuống');
  });
});

describe('buildTonightPlan — "Tối nay học gì?"', () => {
  it('90 phút: 50 phút việc gấp + 25 phút ôn điểm yếu + 15 phút dự phòng', () => {
    const plan = buildTonightPlan(demo(), NOW, 90);
    expect(plan.availableMinutes).toBe(90);
    expect(plan.bufferMinutes).toBe(15);
    expect(plan.plannedMinutes).toBe(75);
    expect(plan.blocks.map((block) => block.kind)).toEqual(['deadline', 'review', 'buffer']);
    expect(plan.blocks.map((block) => block.minutes)).toEqual([50, 25, 15]);
    expect(plan.blocks[0].title).toBe('Nộp bài tập nhóm');
    expect(plan.blocks[1].title).toBe('Ôn lại Giữa kỳ 1');
    expect(plan.deferred.length).toBeGreaterThan(0);
    expect(plan.message).toContain('chỉ có 90 phút');
  });

  it('30 phút: không nhồi 50 phút vào 25 phút, ghi rõ chỉ làm trước một phần', () => {
    const plan = buildTonightPlan(demo(), NOW, 30);
    expect(plan.availableMinutes).toBe(30);
    expect(plan.plannedMinutes).toBe(25);
    expect(plan.blocks[0].minutes).toBe(25);
    expect(plan.blocks[0].title).toContain('làm trước một phần');
    expect(plan.deferred.length).toBeGreaterThan(0);
    expect(plan.totalDemandMinutes).toBeGreaterThan(plan.availableMinutes);
    expect(plan.blocks.at(-1)?.kind).toBe('buffer');
  });

  it('việc đã được đánh dấu xử lý hoặc đang hoãn không được đưa vào kế hoạch', () => {
    const base = demo();
    const target = getAttentionItems(base, NOW)[0];
    const snapshot: Snapshot = {
      ...base,
      attention: { handled: { [target.id]: NOW.toISOString() } },
    };
    const plan = buildTonightPlan(snapshot, NOW, 90);
    expect(plan.blocks[0].itemId).not.toBe(target.id);
    expect(plan.blocks[0].title).not.toBe(target.title);
  });
});

describe('isSnapshot — trạng thái đồng bộ & dismissals', () => {
  it('chấp nhận sync/attention hợp lệ và từ chối ngày sai', () => {
    const base = demo();
    const withState: Snapshot = {
      ...base,
      sync: {
        at: AT,
        partial: true,
        gradesAt: AT,
        calendarAt: null,
        calendarOk: false,
        coursesTotal: 8,
        coursesUpdated: 1,
        coursesFailed: 2,
        changes: [{ id: 'c1', kind: 'grade-added', text: 'Môn có điểm mới.' }],
      },
      attention: { handled: { 'task-x': AT }, snoozed: { 'deadline-y': AT } },
    };
    expect(isSnapshot(withState)).toBe(true);
    expect(isSnapshot({ ...withState, sync: { ...withState.sync, at: 'không phải ngày' } })).toBe(false);
    expect(isSnapshot({ ...withState, attention: { handled: { x: 'bad-date' } } })).toBe(false);
  });
});

describe('enrichAssessmentsWithEvents — đầu điểm đã chấm vẫn giữ lịch sử deadline', () => {
  it('gắn dueAt cho bài đã có điểm nhưng giữ status graded để không thành deadline ảo', () => {
    const base = demo();
    const course = base.courses[0];
    const graded = course.assessments.find((a) => a.score != null)!;
    const snapshot: Snapshot = {
      ...base,
      courses: base.courses.map((item) =>
        item.id === course.id
          ? {
              ...item,
              assessments: [
                { ...graded, id: 'target-graded', name: 'Kiểm tra giữa kỳ', dueAt: undefined, status: 'graded' as const },
                ...item.assessments.filter((a) => a.id !== graded.id),
              ],
            }
          : item,
      ),
    };
    const enriched = enrichAssessmentsWithEvents(snapshot.courses, [
      {
        id: 12,
        activityname: 'Kiểm tra giữa kỳ',
        timesort: Math.floor(NOW.getTime() / 1000) - 7200,
        eventtype: 'close',
        modulename: 'quiz',
        courseid: course.id as unknown as number,
        isactionevent: true,
      },
    ]);
    const target = enriched.find((item) => item.id === course.id)!.assessments.find((a) => a.id === 'target-graded')!;
    expect(target.dueAt).toBe(new Date((Math.floor(NOW.getTime() / 1000) - 7200) * 1000).toISOString());
    expect(target.status).toBe('graded');
  });
});

describe('getLowAssessments — chỉ đầu điểm có trọng số', () => {
  it('bỏ đầu điểm trọng số 0 để khớp bảng Điểm số', () => {
    const base = demo();
    const course = base.courses[0];
    const snapshot: Snapshot = {
      ...base,
      courses: base.courses.map((item) =>
        item.id === course.id
          ? {
              ...item,
              assessments: [
                ...item.assessments,
                { id: 'zero-low', name: 'Quiz không trọng số', kind: 'quiz', weight: 0, score: 2, maxScore: 10, status: 'graded' },
              ],
            }
          : item,
      ),
    };
    expect(getLowAssessments(snapshot).some((row) => row.assessment.id === 'zero-low')).toBe(false);
    const attention = getAttentionItems(snapshot, NOW, { ignoreDismissals: true });
    expect(attention.some((item) => item.id === 'low-zero-low')).toBe(false);
    expect(attention.some((item) => item.kind === 'low-score' && item.courseId === 'mdt')).toBe(true);
  });

  it('getWeakestLowAssessments gộp nhiều đầu điểm yếu cùng môn về đầu điểm thấp nhất', () => {
    const base = demo();
    const course = base.courses.find((item) => item.id === 'mdt')!;
    const snapshot: Snapshot = {
      ...base,
      courses: base.courses.map((item) =>
        item.id === course.id
          ? {
              ...item,
              assessments: [
                ...item.assessments,
                { id: 'duplicate-low', name: 'Quiz thấp khác', kind: 'quiz', weight: 10, score: 5, maxScore: 10, status: 'graded' },
              ],
            }
          : item,
      ),
    };
    expect(getLowAssessments(snapshot)).toHaveLength(3);
    const weakest = getWeakestLowAssessments(snapshot);
    expect(weakest).toHaveLength(2);
    expect(weakest.find((row) => row.courseId === 'mdt')?.assessment.id).toBe('duplicate-low');
  });
});
