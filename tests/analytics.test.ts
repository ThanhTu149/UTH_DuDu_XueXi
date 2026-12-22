/// <reference types="node" />
import { describe, expect, it } from 'vitest';
import {
  addStudyMinutes,
  averageNeededForTarget,
  computeGpa,
  computeHealth,
  courseStats,
  getAttentionItems,
  getLowAssessments,
  getStudyStreak,
  getWeekStudy,
  healthCopy,
  statsMap,
  upcomingDeadlines,
} from '../src/lib/analytics';
import { buildDemoSnapshot } from '../src/data/demo';
import type { Assessment, Course, Snapshot } from '../src/types';

// Cố định múi giờ Việt Nam để các mốc "hôm nay / ngày mai", thứ trong tuần và
// giờ học không phụ thuộc múi giờ của máy chạy test (local hay CI).
process.env.TZ = 'Asia/Ho_Chi_Minh';

// 21:44 Thứ Ba, 22/12/2026 (giờ Việt Nam) — mốc thời gian cố định cho toàn bộ demo.
const NOW = new Date('2026-12-22T21:44:00+07:00');
const snapshot = buildDemoSnapshot(NOW);

function scoredCourse(score: number | null): Course {
  const assessment: Assessment = {
    id: 'a1',
    name: 'Giữa kỳ',
    kind: 'midterm',
    weight: 100,
    score,
    maxScore: 10,
    status: score == null ? 'upcoming' : 'graded',
  };
  return {
    id: `mon-${score == null ? 'chua-co-diem' : String(score).replace('.', '_')}`,
    code: 'TST101',
    name: 'Môn thử',
    credits: 3,
    tone: 'indigo',
    currentScore: score,
    assessments: [assessment],
  };
}

describe('buildDemoSnapshot tại 22/12/2026 21:44 +07:00', () => {
  it('có GPA 8.4 trên 18 tín chỉ, mục tiêu 8.2', () => {
    const gpa = computeGpa(snapshot);

    expect(gpa).toEqual({
      gpa10: 8.4,
      gpa4: 3.5,
      credits: 18,
      creditsWithScore: 18,
      scoredCourses: 6,
    });
    expect(snapshot.settings.targetGpa).toBe(8.2);
    expect(snapshot.profile.creditsGoal).toBe(24);
  });

  it('có sức khỏe học kỳ 86/100 và lời nhắn "Đang giữ nhịp tốt"', () => {
    expect(computeHealth(snapshot, NOW)).toBe(86);
    expect(healthCopy(86)).toBe('Đang giữ nhịp tốt');
  });

  it('có đúng 2 đầu điểm dưới ngưỡng 8.0: Mạch điện tử Giữa kỳ 1 6.5 và Vật lý Chuyên cần 7.0', () => {
    expect(snapshot.settings.lowGradeThreshold).toBe(8.0);

    const low = getLowAssessments(snapshot);
    expect(low).toHaveLength(2);
    expect(
      low.map((row) => ({
        courseId: row.courseId,
        courseName: row.courseName,
        name: row.assessment.name,
        weight: row.assessment.weight,
        score10: row.score10,
      })),
    ).toEqual([
      {
        courseId: 'mdt',
        courseName: 'Mạch điện tử',
        name: 'Giữa kỳ 1',
        weight: 20,
        score10: 6.5,
      },
      {
        courseId: 'vl',
        courseName: 'Vật lý đại cương',
        name: 'Chuyên cần',
        weight: 20,
        score10: 7.0,
      },
    ]);
    // Các đầu điểm đúng bằng ngưỡng 8.0 không bị tính là dưới ngưỡng.
    expect(low.some((row) => row.score10 === 8.0)).toBe(false);
  });

  it('xếp trạng thái môn theo ngưỡng 7.8 / 8.5 (điểm hiển thị đã làm tròn 1 chữ số)', () => {
    const stats = statsMap(snapshot);
    const statuses = Object.fromEntries(
      Object.entries(stats).map(([id, item]) => [id, item.status]),
    );

    expect(statuses).toEqual({
      ktct: 'good',
      mdt: 'risk',
      gt2: 'watch',
      vl: 'watch',
      web: 'good',
      eng: 'good',
    });
    expect(stats.mdt.label).toBe('Nguy cơ');
    expect(stats.vl.label).toBe('Theo dõi');
    expect(stats.eng.label).toBe('Ổn');

    // Điểm gốc chưa làm tròn; 7,7917 hiển thị 7.8 nên là "Theo dõi" (không phải risk),
    // còn 8,48125 hiển thị 8.5 nên là "Ổn".
    expect(stats.mdt.score).toBeCloseTo(7.6, 10);
    expect(stats.gt2.score).toBeCloseTo(8.1088235294, 8);
    expect(stats.vl.score).toBeCloseTo(7.7916666667, 8);
    expect(stats.web.score).toBeCloseTo(9.0666666667, 8);
    expect(stats.eng.score).toBeCloseTo(8.48125, 10);
    expect(stats.ktct.score).toBeCloseTo(9.8, 10);
  });

  it('item ưu tiên đầu tiên là deadline "Nộp bài tập nhóm" của Giải tích 2', () => {
    const items = getAttentionItems(snapshot, NOW);

    expect(items).toHaveLength(12);
    expect(items[0]).toMatchObject({
      id: 'deadline-gt2-a4',
      kind: 'deadline',
      priority: 'urgent',
      title: 'Nộp bài tập nhóm',
      courseId: 'gt2',
      courseName: 'Giải tích 2',
      detail: 'Trọng số 12% · chưa có điểm',
      dueAt: '2026-12-22T16:59:00.000Z',
      assessmentId: 'gt2-a4',
      targetView: 'course',
    });
    expect(items.filter((item) => item.priority === 'urgent')).toHaveLength(1);

    const lowItems = items.filter((item) => item.kind === 'low-score');
    expect(
      lowItems.map((item) => ({
        title: item.title,
        courseId: item.courseId,
        priority: item.priority,
      })),
    ).toEqual([
      { title: 'Giữa kỳ 1 chỉ đạt 6.5/10', courseId: 'mdt', priority: 'high' },
      { title: 'Chuyên cần chỉ đạt 7.0/10', courseId: 'vl', priority: 'medium' },
    ]);

    const deadlines = upcomingDeadlines(snapshot, NOW);
    expect(deadlines).toHaveLength(10);
    expect(deadlines[0].title).toBe('Nộp bài tập nhóm');
    expect(deadlines[0].id).toBe('deadline-gt2-a4');
  });
});

describe('nhịp học tuần này', () => {
  it('getWeekStudy: tuần 21–27/12/2026, tổng 400 phút, hôm nay là Thứ Ba (index 1)', () => {
    const week = getWeekStudy(snapshot, NOW);

    expect(week.total).toBe(400);
    expect(week.todayIndex).toBe(1);
    expect(week.days.map((day) => day.label)).toEqual(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']);
    expect(week.days.map((day) => day.date)).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
    ]);
    // 20/12 (Chủ nhật) nằm ngoài tuần; Thứ Hai 21/12 = 150 phút, Thứ Ba 22/12 = 250 phút.
    expect(week.days.map((day) => day.minutes)).toEqual([150, 250, 0, 0, 0, 0, 0]);
    expect(week.days.map((day) => day.isToday)).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('getStudyStreak = 3 ngày; hôm nay chưa học vẫn tính chuỗi từ hôm qua', () => {
    expect(getStudyStreak(snapshot, NOW)).toBe(3);
    expect(getStudyStreak(snapshot, new Date('2026-12-23T09:00:00+07:00'))).toBe(3);
    expect(getStudyStreak(snapshot, new Date('2026-12-24T09:00:00+07:00'))).toBe(0);
  });

  it('addStudyMinutes cộng đúng ngày hiện tại và không sửa mảng cũ', () => {
    const before = snapshot.studyLog;
    const beforeCopy = before.map((day) => ({ ...day }));

    const after = addStudyMinutes(before, NOW, 30);

    expect(after).toEqual([
      { date: '2026-12-20', minutes: 60 },
      { date: '2026-12-21', minutes: 150 },
      { date: '2026-12-22', minutes: 280 },
    ]);
    expect(before).toEqual(beforeCopy);
    expect(after).not.toBe(before);
    expect(after[2]).not.toBe(before[2]);
    expect(getWeekStudy({ ...snapshot, studyLog: after }, NOW).total).toBe(430);
  });

  it('addStudyMinutes thêm ngày mới và giữ log sắp theo ngày', () => {
    const after = addStudyMinutes(snapshot.studyLog, new Date('2026-12-23T09:00:00+07:00'), 45);

    expect(after).toHaveLength(4);
    expect(after.map((day) => [day.date, day.minutes])).toEqual([
      ['2026-12-20', 60],
      ['2026-12-21', 150],
      ['2026-12-22', 250],
      ['2026-12-23', 45],
    ]);
  });
});

describe('courseStats — ngưỡng trạng thái cuối', () => {
  it.each<[number, 'risk' | 'watch' | 'good', string]>([
    [7.6, 'risk', 'Nguy cơ'],
    [7.7, 'risk', 'Nguy cơ'],
    [7.79, 'watch', 'Theo dõi'], // 7.79 làm tròn 7.8 → chưa dưới 7.8
    [7.8, 'watch', 'Theo dõi'],
    [8.0, 'watch', 'Theo dõi'],
    [8.4, 'watch', 'Theo dõi'],
    [8.49, 'good', 'Ổn'], // 8.49 làm tròn 8.5 → đạt ngưỡng "Ổn"
    [8.5, 'good', 'Ổn'],
    [9.0, 'good', 'Ổn'],
  ])('điểm %s → %s (%s)', (score, expectedStatus, expectedLabel) => {
    const stats = courseStats(scoredCourse(score));
    expect(stats.status).toBe(expectedStatus);
    expect(stats.label).toBe(expectedLabel);
  });

  it('missing luôn là risk dù điểm cao; chưa có điểm là none', () => {
    const highButMissing = scoredCourse(9.5);
    highButMissing.assessments.push({
      id: 'missing-1',
      name: 'Bài tập chưa nộp',
      kind: 'assignment',
      weight: 0,
      score: null,
      status: 'missing',
    });

    const missingStats = courseStats(highButMissing);
    expect(missingStats.missingCount).toBe(1);
    expect(missingStats.status).toBe('risk');
    expect(missingStats.label).toBe('Nguy cơ');

    const emptyStats = courseStats(scoredCourse(null));
    expect(emptyStats.score).toBeNull();
    expect(emptyStats.status).toBe('none');
    expect(emptyStats.label).toBe('Chưa có điểm');
  });

  it('ưu tiên currentScore (từ Moodle) hơn điểm tự tính từ các đầu điểm', () => {
    const overridden: Course = { ...scoredCourse(6.5), currentScore: 8.2 };
    const stats = courseStats(overridden);

    expect(stats.score).toBe(8.2);
    expect(stats.status).toBe('watch');
  });
});

describe('computeGpa', () => {
  it('bình quân theo tín chỉ, bỏ qua môn chưa có điểm và tín chỉ 0', () => {
    const mini: Snapshot = {
      ...snapshot,
      courses: [
        { ...scoredCourse(9.0), id: 'a', credits: 3 },
        { ...scoredCourse(7.0), id: 'b', credits: 1 },
        { ...scoredCourse(null), id: 'c', credits: 2 },
        { ...scoredCourse(10), id: 'd', credits: 0 },
      ],
    };

    // (9.0 × 3 + 7.0 × 1) / 4 tín chỉ có điểm = 8.5 → thang 4: 3.7
    expect(computeGpa(mini)).toEqual({
      gpa10: 8.5,
      gpa4: 3.7,
      credits: 6,
      creditsWithScore: 4,
      scoredCourses: 2,
    });
  });

  it('trả gpa10/gpa4 null khi chưa có môn nào có điểm', () => {
    const mini: Snapshot = {
      ...snapshot,
      courses: [
        scoredCourse(null),
        { ...scoredCourse(null), id: 'e', credits: 2 },
      ],
    };

    expect(computeGpa(mini)).toEqual({
      gpa10: null,
      gpa4: null,
      credits: 5,
      creditsWithScore: 0,
      scoredCourses: 0,
    });
  });
});

describe('averageNeededForTarget', () => {
  it('Mạch điện tử cần 8.4 ở phần còn lại để đạt 8.0 (không phải 8.78)', () => {
    const mdt = snapshot.courses.find((course) => course.id === 'mdt');
    expect(mdt).toBeDefined();

    const stats = statsMap(snapshot).mdt;
    expect(stats.score).toBeCloseTo(7.6, 10);
    expect(stats.gradedWeight).toBe(50);
    expect(stats.totalWeight).toBe(100);
    expect(stats.remainingWeight).toBe(50);

    // (8.0 × 100 − 7.6 × 50) / 50 = 8.4.
    // Dữ liệu demo hiện tại không sinh ra 8.78: điểm cần cho riêng Giữa kỳ 2
    // (30%) khi giả định Thi cuối kỳ (20%) được 8.25 là 8.5 — khớp ảnh
    // docs/screenshots/03-course-detail.png ("Cần 8.5 ở Giữa kỳ 2 để đạt 8.0").
    const expectedAllRemaining = (8.0 * 100 - (6.5 * 20 + 8.5 * 20 + 8.0 * 10)) / 50;
    expect(expectedAllRemaining).toBeCloseTo(8.4, 10);
    expect(averageNeededForTarget(mdt as Course, 8.0)).toBeCloseTo(expectedAllRemaining, 10);
    expect(averageNeededForTarget(mdt as Course)).toBeCloseTo(8.4, 10);
  });

  it('tính theo mục tiêu khác và kẹp trong [0, 10]', () => {
    const mdt = snapshot.courses.find((course) => course.id === 'mdt') as Course;

    expect(averageNeededForTarget(mdt, 8.5)).toBeCloseTo(9.4, 10); // (850 − 380) / 50
    expect(averageNeededForTarget(mdt, 9.9)).toBe(10); // cần 12.2 → kẹp 10
    expect(averageNeededForTarget(mdt, 3.0)).toBe(0); // cần −1.6 → kẹp 0
  });

  it('trả null khi không còn trọng số hoặc chưa có điểm nào', () => {
    const ktct = snapshot.courses.find((course) => course.id === 'ktct') as Course;
    expect(averageNeededForTarget(ktct, 8.0)).toBeNull();

    const chuaCoDiem: Course = {
      ...scoredCourse(null),
      assessments: [
        { id: 'x1', name: 'Giữa kỳ', kind: 'midterm', weight: 40, score: null, status: 'upcoming' },
        { id: 'x2', name: 'Cuối kỳ', kind: 'final', weight: 60, score: null, status: 'upcoming' },
      ],
    };
    expect(averageNeededForTarget(chuaCoDiem, 8.0)).toBeNull();
  });
});

describe('computeHealth — trừ điểm khi có việc chưa xử lý', () => {
  it('trừ 4 điểm cho mỗi task quá hạn chưa hoàn thành; task đã xong không bị trừ', () => {
    const overdueTask = {
      id: 't1',
      title: 'Nộp báo cáo',
      dueAt: '2026-12-22T10:00:00+07:00',
      kind: 'assignment' as const,
    };

    const withOverdueTask: Snapshot = { ...snapshot, tasks: [overdueTask] };
    expect(computeHealth(withOverdueTask, NOW)).toBe(80);

    const withDoneTask: Snapshot = {
      ...snapshot,
      tasks: [{ ...overdueTask, completed: true }],
    };
    expect(computeHealth(withDoneTask, NOW)).toBe(86);
  });

  it('trừ 4 điểm khi có đầu điểm missing', () => {
    const withMissing: Snapshot = {
      ...snapshot,
      courses: snapshot.courses.map((course) =>
        course.id === 'ktct'
          ? {
              ...course,
              assessments: course.assessments.map((assessment) =>
                assessment.id === 'ktct-a3'
                  ? { ...assessment, status: 'missing' as const }
                  : assessment,
              ),
            }
          : course,
      ),
    };

    expect(computeHealth(withMissing, NOW)).toBe(80);
  });
});
