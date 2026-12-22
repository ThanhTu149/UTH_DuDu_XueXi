import { describe, expect, it } from 'vitest';
import { buildDemoSnapshot } from '../src/data/demo';
import { isSnapshot, mergeUthPayload } from '../src/lib/storage';
import type { Course, Snapshot, TaskItem, UthSyncPayload } from '../src/types';

const NOW = new Date('2026-12-22T21:44:00+07:00');
const SYNCED_AT = '2026-12-22T14:50:00.000Z';

function demo(): Snapshot {
  return buildDemoSnapshot(NOW);
}

/** Bản sao demo qua JSON — giống dữ liệu đọc từ file import / localStorage. */
function draft(): any {
  return JSON.parse(JSON.stringify(demo())) as any;
}

function makeCourse(id: string): Course {
  return {
    id,
    code: `CODE-${id}`,
    name: `Môn ${id}`,
    credits: 3,
    tone: 'indigo',
    assessments: [
      {
        id: `${id}-a1`,
        name: 'Giữa kỳ',
        kind: 'midterm',
        weight: 50,
        score: 8,
        maxScore: 10,
        status: 'graded',
      },
      {
        id: `${id}-a2`,
        name: 'Cuối kỳ',
        kind: 'final',
        weight: 50,
        score: null,
        maxScore: 10,
        status: 'upcoming',
      },
    ],
  };
}

function makeTask(id: string, overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id,
    title: `Việc ${id}`,
    dueAt: '2026-12-25T10:00:00.000Z',
    kind: 'assignment',
    ...overrides,
  };
}

describe('isSnapshot — kiểm tra snapshot import/localStorage đủ sâu', () => {
  it('chấp nhận snapshot demo hợp lệ (kể cả sau JSON round-trip) và snapshot UTH có warnings', () => {
    const snapshot = demo();

    expect(isSnapshot(snapshot)).toBe(true);
    expect(isSnapshot(JSON.parse(JSON.stringify(snapshot)))).toBe(true);
    expect(
      isSnapshot({
        ...snapshot,
        source: 'uth',
        syncedAt: SYNCED_AT,
        warnings: ['Không đọc được bảng điểm môn X'],
      }),
    ).toBe(true);
    expect(isSnapshot({ ...snapshot, warnings: [] })).toBe(true);
  });

  it('từ chối object thiếu cấu trúc sâu: courses: [{}] (case QA nêu)', () => {
    const shallow = draft();
    shallow.courses = [{}];
    expect(isSnapshot(shallow)).toBe(false);

    // Đúng dạng "vỏ snapshot" tối thiểu mà QA mô tả.
    expect(
      isSnapshot({
        version: 1,
        source: 'demo',
        syncedAt: SYNCED_AT,
        courses: [{}],
        tasks: [],
        studyLog: [],
        settings: {
          targetGpa: 8.2,
          weeklyStudyGoalMinutes: 480,
          lowGradeThreshold: 8,
          reminders: true,
        },
        profile: {
          name: 'Lê Thanh Tú',
          initials: 'LT',
          university: 'UTH',
          term: 'HKI2627',
          termLabel: 'Học kỳ I · 2026–2027',
          creditsGoal: 24,
        },
      }),
    ).toBe(false);

    const badAssessment = draft();
    badAssessment.courses[0].assessments = [{}];
    expect(isSnapshot(badAssessment)).toBe(false);

    const missingTone = draft();
    delete missingTone.courses[0].tone;
    expect(isSnapshot(missingTone)).toBe(false);

    const badTone = draft();
    badTone.courses[0].tone = 'purple';
    expect(isSnapshot(badTone)).toBe(false);

    const badCredits = draft();
    badCredits.courses[0].credits = '2';
    expect(isSnapshot(badCredits)).toBe(false);

    const badCoursesType = draft();
    badCoursesType.courses = 'không phải mảng';
    expect(isSnapshot(badCoursesType)).toBe(false);
  });

  it('từ chối assessment sai kind hoặc status (và weight/score sai kiểu)', () => {
    const badKind = draft();
    badKind.courses[0].assessments[0].kind = 'essay';
    expect(isSnapshot(badKind)).toBe(false);

    const badStatus = draft();
    badStatus.courses[0].assessments[0].status = 'done';
    expect(isSnapshot(badStatus)).toBe(false);

    const badWeight = draft();
    badWeight.courses[0].assessments[0].weight = '50';
    expect(isSnapshot(badWeight)).toBe(false);

    const badScore = draft();
    badScore.courses[0].assessments[0].score = '9.6';
    expect(isSnapshot(badScore)).toBe(false);

    const badName = draft();
    badName.courses[0].assessments[0].name = 123;
    expect(isSnapshot(badName)).toBe(false);

    // score: null là hợp lệ (đầu điểm chưa có điểm).
    const nullScore = draft();
    nullScore.courses[0].assessments[0].score = null;
    expect(isSnapshot(nullScore)).toBe(true);
  });

  it('từ chối settings.targetGpa ngoài 0–10 và các settings khác sai', () => {
    const tooHigh = draft();
    tooHigh.settings.targetGpa = 10.1;
    expect(isSnapshot(tooHigh)).toBe(false);

    const negative = draft();
    negative.settings.targetGpa = -0.1;
    expect(isSnapshot(negative)).toBe(false);

    const nanTarget = draft();
    nanTarget.settings.targetGpa = Number.NaN;
    expect(isSnapshot(nanTarget)).toBe(false);

    const stringTarget = draft();
    stringTarget.settings.targetGpa = '8.2';
    expect(isSnapshot(stringTarget)).toBe(false);

    const zeroGoal = draft();
    zeroGoal.settings.weeklyStudyGoalMinutes = 0;
    expect(isSnapshot(zeroGoal)).toBe(false);

    const badThreshold = draft();
    badThreshold.settings.lowGradeThreshold = 10.5;
    expect(isSnapshot(badThreshold)).toBe(false);

    const badReminders = draft();
    badReminders.settings.reminders = 'có';
    expect(isSnapshot(badReminders)).toBe(false);

    const missingSettings = draft();
    delete missingSettings.settings;
    expect(isSnapshot(missingSettings)).toBe(false);

    // Biên 0 và 10 vẫn hợp lệ.
    const lowEdge = draft();
    lowEdge.settings.targetGpa = 0;
    lowEdge.settings.lowGradeThreshold = 10;
    expect(isSnapshot(lowEdge)).toBe(true);

    const highEdge = draft();
    highEdge.settings.targetGpa = 10;
    highEdge.settings.lowGradeThreshold = 0;
    expect(isSnapshot(highEdge)).toBe(true);
  });

  it('từ chối studyLog sai kiểu / sai phần tử; chấp nhận minutes 0', () => {
    const notArray = draft();
    notArray.studyLog = '60';
    expect(isSnapshot(notArray)).toBe(false);

    const stringMinutes = draft();
    stringMinutes.studyLog = [{ date: '2026-12-22', minutes: '60' }];
    expect(isSnapshot(stringMinutes)).toBe(false);

    const negativeMinutes = draft();
    negativeMinutes.studyLog = [{ date: '2026-12-22', minutes: -5 }];
    expect(isSnapshot(negativeMinutes)).toBe(false);

    const missingDate = draft();
    missingDate.studyLog = [{ minutes: 60 }];
    expect(isSnapshot(missingDate)).toBe(false);

    const nullItem = draft();
    nullItem.studyLog = [null];
    expect(isSnapshot(nullItem)).toBe(false);

    const zeroMinutes = draft();
    zeroMinutes.studyLog = [{ date: '2026-12-22', minutes: 0 }];
    expect(isSnapshot(zeroMinutes)).toBe(true);
  });

  it('từ chối warnings sai kiểu; chấp nhận mảng chuỗi (kể cả rỗng)', () => {
    const stringWarnings = draft();
    stringWarnings.warnings = 'oops';
    expect(isSnapshot(stringWarnings)).toBe(false);

    const numberWarnings = draft();
    numberWarnings.warnings = [1, 2];
    expect(isSnapshot(numberWarnings)).toBe(false);

    const mixedWarnings = draft();
    mixedWarnings.warnings = ['ok', null];
    expect(isSnapshot(mixedWarnings)).toBe(false);

    const objectWarnings = draft();
    objectWarnings.warnings = [{ message: 'x' }];
    expect(isSnapshot(objectWarnings)).toBe(false);

    const validWarnings = draft();
    validWarnings.warnings = ['Không đọc được bảng điểm môn X'];
    expect(isSnapshot(validWarnings)).toBe(true);

    const emptyWarnings = draft();
    emptyWarnings.warnings = [];
    expect(isSnapshot(emptyWarnings)).toBe(true);
  });

  it('từ chối root không phải object, version/source/syncedAt sai, task/profile hỏng', () => {
    expect(isSnapshot(null)).toBe(false);
    expect(isSnapshot(undefined)).toBe(false);
    expect(isSnapshot([])).toBe(false);
    expect(isSnapshot('snapshot')).toBe(false);
    expect(isSnapshot(42)).toBe(false);

    const wrongVersion = draft();
    wrongVersion.version = 2;
    expect(isSnapshot(wrongVersion)).toBe(false);

    const wrongSource = draft();
    wrongSource.source = 'lms';
    expect(isSnapshot(wrongSource)).toBe(false);

    const badSyncedAt = draft();
    badSyncedAt.syncedAt = 123;
    expect(isSnapshot(badSyncedAt)).toBe(false);

    const tasksNotArray = draft();
    tasksNotArray.tasks = {};
    expect(isSnapshot(tasksNotArray)).toBe(false);

    const badTask = draft();
    badTask.tasks = [makeTask('x', { dueAt: 'không phải ngày' })];
    expect(isSnapshot(badTask)).toBe(false);

    const missingTaskTitle = draft();
    missingTaskTitle.tasks = [{ id: 'x', dueAt: '2026-12-25T10:00:00.000Z' }];
    expect(isSnapshot(missingTaskTitle)).toBe(false);

    const badProfile = draft();
    badProfile.profile.creditsGoal = '24';
    expect(isSnapshot(badProfile)).toBe(false);

    const missingProfile = draft();
    delete missingProfile.profile;
    expect(isSnapshot(missingProfile)).toBe(false);
  });

  it('từ chối chuỗi ngày không hợp lệ (syncedAt, assessment.dueAt, studyLog) và field optional sai kiểu', () => {
    const badSyncedAtText = draft();
    badSyncedAtText.syncedAt = 'không phải ngày';
    expect(isSnapshot(badSyncedAtText)).toBe(false);

    const badAssessmentDue = draft();
    badAssessmentDue.courses[0].assessments[0].dueAt = 'not-a-date';
    expect(isSnapshot(badAssessmentDue)).toBe(false);

    const badStudyDate = draft();
    badStudyDate.studyLog = [{ date: '2026-13-99', minutes: 30 }];
    expect(isSnapshot(badStudyDate)).toBe(false);

    const badOptional = draft();
    badOptional.courses[0].shortName = 42;
    expect(isSnapshot(badOptional)).toBe(false);

    const badNote = draft();
    badNote.courses[0].assessments[0].note = { text: 'x' };
    expect(isSnapshot(badNote)).toBe(false);
  });
});

describe('mergeUthPayload — gộp dữ liệu UTH vào snapshot hiện có', () => {
  const manual1 = makeTask('manual-1', {
    title: 'Ôn thi cuối kỳ',
    detail: 'Tự thêm',
    dueAt: '2026-12-30T10:00:00.000Z',
  });
  const manual2 = makeTask('manual-2', { title: 'Nộp báo cáo môn phụ', completed: true });
  const previousUth100 = makeTask('uth-event-100', {
    title: 'Bài tập cũ',
    completed: true,
    courseId: '30369',
  });
  const previousUth200 = makeTask('uth-event-200', {
    title: 'Sự kiện cũ không còn',
    completed: true,
  });
  const incomingUth100 = makeTask('uth-event-100', {
    title: 'Bài tập mới (cùng id)',
    completed: false,
    courseId: '30369',
    dueAt: '2026-12-26T10:00:00.000Z',
  });
  const incomingUth300 = makeTask('uth-event-300', {
    title: 'Deadline mới',
    courseId: '30212',
  });
  const incomingCourses = [makeCourse('new-30369'), makeCourse('new-30212')];

  function previousDemoWithTasks(): Snapshot {
    return {
      ...demo(),
      tasks: [manual1, manual2, previousUth100, previousUth200],
      studyLog: [
        { date: '2026-12-20', minutes: 60 },
        { date: '2026-12-21', minutes: 150 },
        { date: '2026-12-22', minutes: 250 },
      ],
    };
  }

  it('giữ manual-*, giữ completed=true của uth-event trùng id, thay courses/tasks mới', () => {
    const previous = previousDemoWithTasks();
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: SYNCED_AT,
      courses: incomingCourses,
      tasks: [incomingUth100, incomingUth300],
      profile: { term: 'HKII2627', termLabel: 'Học kỳ II · 2026–2027' },
      warnings: ['Cảnh báo mới'],
    };

    const merged = mergeUthPayload(previous, payload);

    expect(merged.source).toBe('uth');
    expect(merged.syncedAt).toBe(SYNCED_AT);

    // courses được thay hoàn toàn bằng dữ liệu mới.
    expect(merged.courses).toEqual(incomingCourses);
    expect(merged.courses).not.toBe(previous.courses);
    expect(merged.courses.some((course) => course.id === 'ktct')).toBe(false);

    // tasks: manual-* còn nguyên, uth-event cũ không còn trong payload bị xoá.
    expect(merged.tasks.map((task) => task.id)).toEqual([
      'manual-1',
      'manual-2',
      'uth-event-100',
      'uth-event-300',
    ]);
    expect(merged.tasks.find((task) => task.id === 'manual-1')).toEqual(manual1);
    expect(merged.tasks.find((task) => task.id === 'manual-2')).toEqual(manual2);
    expect(merged.tasks.find((task) => task.id === 'uth-event-200')).toBeUndefined();

    // Trùng id: nội dung lấy từ payload mới nhưng giữ dấu completed=true của previous.
    const merged100 = merged.tasks.find((task) => task.id === 'uth-event-100');
    expect(merged100).toMatchObject({
      title: 'Bài tập mới (cùng id)',
      completed: true,
      dueAt: '2026-12-26T10:00:00.000Z',
    });
    const merged300 = merged.tasks.find((task) => task.id === 'uth-event-300');
    expect(merged300?.title).toBe('Deadline mới');
    expect(merged300?.completed).toBeUndefined();

    // profile gộp previous + payload; warnings lấy từ payload.
    expect(merged.profile.name).toBe('Lê Thanh Tú');
    expect(merged.profile.initials).toBe('LT');
    expect(merged.profile.creditsGoal).toBe(24);
    expect(merged.profile.term).toBe('HKII2627');
    expect(merged.profile.termLabel).toBe('Học kỳ II · 2026–2027');
    expect(merged.warnings).toEqual(['Cảnh báo mới']);

    // Kết quả gộp vẫn là snapshot hợp lệ; không mutate previous/payload.
    expect(isSnapshot(merged)).toBe(true);
    expect(previous.courses).toHaveLength(6);
    expect(previous.tasks).toHaveLength(4);
    expect(payload.tasks).toEqual([incomingUth100, incomingUth300]);
  });

  it('reset studyLog về [] khi previous.source === "demo"', () => {
    const previous = previousDemoWithTasks();
    expect(previous.source).toBe('demo');
    expect(previous.studyLog).toHaveLength(3);

    const merged = mergeUthPayload(previous, {
      source: 'uth',
      syncedAt: SYNCED_AT,
      courses: [makeCourse('new-1')],
      tasks: [],
    });

    expect(merged.source).toBe('uth');
    expect(merged.studyLog).toEqual([]);
    expect(isSnapshot(merged)).toBe(true);
  });

  it('giữ nguyên studyLog khi previous.source === "uth"', () => {
    const studyLog = [
      { date: '2026-12-21', minutes: 90 },
      { date: '2026-12-22', minutes: 45 },
    ];
    const previous: Snapshot = { ...demo(), source: 'uth', studyLog, tasks: [] };

    const merged = mergeUthPayload(previous, {
      source: 'uth',
      syncedAt: SYNCED_AT,
      courses: [makeCourse('new-1')],
    });

    expect(merged.studyLog).toEqual(studyLog);
    expect(merged.source).toBe('uth');
    expect(isSnapshot(merged)).toBe(true);
  });

  it('payload thiếu tasks/warnings: chỉ giữ manual-*, bỏ uth-event cũ, warnings = []', () => {
    const previous = previousDemoWithTasks();
    const merged = mergeUthPayload(previous, {
      source: 'uth',
      syncedAt: SYNCED_AT,
      courses: [makeCourse('new-1')],
    });

    expect(merged.tasks.map((task) => task.id)).toEqual(['manual-1', 'manual-2']);
    expect(merged.warnings).toEqual([]);
  });

  it('completed=true có sẵn trong payload vẫn được giữ khi previous chưa có task đó', () => {
    const incomingDone = makeTask('uth-event-400', { completed: true, title: 'Đã hoàn thành' });
    const merged = mergeUthPayload(
      { ...demo(), tasks: [] },
      {
        source: 'uth',
        syncedAt: SYNCED_AT,
        courses: [makeCourse('new-1')],
        tasks: [incomingDone],
      },
    );

    expect(merged.tasks).toEqual([incomingDone]);
    expect(merged.tasks[0].completed).toBe(true);
  });
});
