import type { Assessment, Course, Snapshot, StudyDay } from '../types';
import { addDays, localDateKey } from '../lib/date';
import { buildDemoLearning } from './demoLearning';

type AssessmentSeed = Omit<Assessment, 'id'> & { id?: string };

function assessment(courseId: string, index: number, seed: AssessmentSeed): Assessment {
  return { id: seed.id ?? `${courseId}-a${index}`, ...seed };
}

function atDay(now: Date, plusDays: number, hour: number, minute: number): string {
  const d = new Date(now);
  d.setDate(d.getDate() + plusDays);
  d.setHours(hour, minute, 0, 0);
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

function tonight(now: Date): string {
  const d = new Date(now);
  d.setHours(23, 59, 0, 0);
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

function seedStudyLog(now: Date): StudyDay[] {
  // Đủ để chuỗi học hiện tại là 3 ngày và tuần này có 6h40 (150 + 250 phút).
  return [
    { date: localDateKey(addDays(now, -2)), minutes: 60 },
    { date: localDateKey(addDays(now, -1)), minutes: 150 },
    { date: localDateKey(now), minutes: 250 },
  ];
}

/**
 * Dữ liệu minh hoạ, bám theo vài chi tiết thật của Lê Thanh Tú trong LMS:
 * môn Kinh tế chính trị Mác – Lênin có TEST 1 = 9.6/10, Điểm danh = 10/10,
 * tổng khóa học 19.6/20 (98%). Các môn còn lại và deadline là số liệu mẫu,
 * khớp với file thiết kế Figma trong docs/design/.
 */
export function buildDemoSnapshot(now: Date = new Date()): Snapshot {
  const courses: Course[] = [
    {
      id: 'ktct',
      code: 'LLCT1201',
      name: 'Kinh tế chính trị Mác – Lênin',
      shortName: 'Kinh tế chính trị Mác – Lênin',
      credits: 2,
      lecturer: 'Bộ môn Lý luận chính trị',
      tone: 'indigo',
      progress: 82,
      highlight: 'TEST 1 · 96%',
      url: 'https://courses.ut.edu.vn/course/view.php?id=30369',
      lastActivityAt: new Date(now.getTime() - 2 * 3_600_000).toISOString(),
      assessments: [
        assessment('ktct', 1, {
          name: 'TEST 1',
          kind: 'quiz',
          weight: 50,
          score: 9.6,
          maxScore: 10,
          status: 'graded',
          note: 'Trắc nghiệm 25 câu · 30 phút',
        }),
        assessment('ktct', 2, {
          name: 'Điểm danh',
          kind: 'attendance',
          weight: 50,
          score: 10,
          status: 'graded',
          note: 'Đi học đầy đủ',
        }),
        assessment('ktct', 3, {
          name: 'Nộp bài thuyết trình nhóm',
          kind: 'assignment',
          weight: 0,
          score: null,
          status: 'pending',
          dueAt: atDay(now, 2, 23, 59),
          note: 'File trình chiếu thuyết trình',
        }),
        assessment('ktct', 4, {
          name: 'Nộp sản phẩm nhóm',
          kind: 'assignment',
          weight: 0,
          score: null,
          status: 'pending',
          dueAt: atDay(now, 4, 23, 59),
          note: 'Video / infographic / mindmap',
        }),
      ],
    },
    {
      id: 'mdt',
      code: 'ET2103',
      name: 'Mạch điện tử – CNS_CS1',
      shortName: 'Mạch điện tử',
      credits: 3,
      lecturer: 'GV. Nguyễn Hoàng An',
      tone: 'sky',
      highlight: 'Giữa kỳ 1 · 6.5/10',
      url: 'https://courses.ut.edu.vn/course/view.php?id=30212',
      lastActivityAt: new Date(now.getTime() - 26 * 3_600_000).toISOString(),
      assessments: [
        assessment('mdt', 1, {
          name: 'Giữa kỳ 1',
          kind: 'quiz',
          weight: 20,
          score: 6.5,
          maxScore: 10,
          status: 'graded',
          note: 'Xem lại phần diode',
        }),
        assessment('mdt', 2, {
          name: 'Bài tập mô phỏng',
          kind: 'assignment',
          weight: 20,
          score: 8.5,
          maxScore: 10,
          status: 'graded',
          note: 'Nộp đúng hạn',
        }),
        assessment('mdt', 3, {
          name: 'Chuyên cần',
          kind: 'attendance',
          weight: 10,
          score: 8.0,
          maxScore: 10,
          status: 'graded',
          note: 'Còn 2 buổi',
        }),
        assessment('mdt', 4, {
          name: 'Giữa kỳ 2',
          kind: 'quiz',
          weight: 30,
          score: null,
          status: 'upcoming',
          dueAt: atDay(now, 6, 19, 30),
          note: 'Trắc nghiệm · 45 phút',
        }),
        assessment('mdt', 5, {
          name: 'Thi cuối kỳ',
          kind: 'final',
          weight: 20,
          score: null,
          status: 'upcoming',
          dueAt: atDay(now, 13, 8, 0),
          note: 'Tự luận · 90 phút',
        }),
      ],
    },
    {
      id: 'gt2',
      code: 'MA1202',
      name: 'Giải tích 2',
      shortName: 'Giải tích 2',
      credits: 4,
      tone: 'violet',
      progress: 68,
      highlight: 'Bài tập nhóm · Hạn hôm nay',
      url: 'https://courses.ut.edu.vn/course/view.php?id=30102',
      lastActivityAt: new Date(now.getTime() - 5 * 3_600_000).toISOString(),
      assessments: [
        assessment('gt2', 1, {
          name: 'Giữa kỳ',
          kind: 'midterm',
          weight: 30,
          score: 8.0,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('gt2', 2, {
          name: 'Bài tập chương 1–2',
          kind: 'assignment',
          weight: 20,
          score: 8.1,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('gt2', 3, {
          name: 'Bài tập thực hành',
          kind: 'assignment',
          weight: 18,
          score: 8.3,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('gt2', 4, {
          name: 'Nộp bài tập nhóm',
          kind: 'assignment',
          weight: 12,
          score: null,
          status: 'pending',
          dueAt: tonight(now),
          note: 'Chương 3–4 · nộp qua Moodle',
        }),
        assessment('gt2', 5, {
          name: 'Thi cuối kỳ',
          kind: 'final',
          weight: 20,
          score: null,
          status: 'upcoming',
          dueAt: atDay(now, 18, 8, 0),
        }),
      ],
    },
    {
      id: 'vl',
      code: 'PH1201',
      name: 'Vật lý đại cương',
      shortName: 'Vật lý đại cương',
      credits: 3,
      tone: 'teal',
      progress: 60,
      highlight: 'Còn 2 buổi chuyên cần',
      url: 'https://courses.ut.edu.vn/course/view.php?id=30133',
      lastActivityAt: new Date(now.getTime() - 49 * 3_600_000).toISOString(),
      assessments: [
        assessment('vl', 1, {
          name: 'Giữa kỳ',
          kind: 'midterm',
          weight: 25,
          score: 8.0,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('vl', 2, {
          name: 'Bài thí nghiệm',
          kind: 'assignment',
          weight: 15,
          score: 8.5,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('vl', 3, {
          name: 'Chuyên cần',
          kind: 'attendance',
          weight: 20,
          score: 7.0,
          maxScore: 10,
          status: 'graded',
          note: 'Còn 2 buổi để cải thiện',
        }),
        assessment('vl', 4, {
          name: 'Thi cuối kỳ',
          kind: 'final',
          weight: 40,
          score: null,
          status: 'upcoming',
          dueAt: atDay(now, 17, 13, 0),
        }),
      ],
    },
    {
      id: 'web',
      code: 'IT2304',
      name: 'Lập trình web',
      shortName: 'Lập trình web',
      credits: 3,
      tone: 'amber',
      progress: 75,
      highlight: 'Bài tập cá nhân · 9.2/10',
      url: 'https://courses.ut.edu.vn/course/view.php?id=30401',
      lastActivityAt: new Date(now.getTime() - 4 * 3_600_000).toISOString(),
      assessments: [
        assessment('web', 1, {
          name: 'Bài tập cá nhân',
          kind: 'assignment',
          weight: 20,
          score: 9.2,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('web', 2, {
          name: 'Kiểm tra giữa kỳ',
          kind: 'quiz',
          weight: 20,
          score: 8.8,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('web', 3, {
          name: 'Chuyên cần',
          kind: 'attendance',
          weight: 10,
          score: 10,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('web', 4, {
          name: 'Bài tập nhóm',
          kind: 'assignment',
          weight: 25,
          score: 8.8,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('web', 5, {
          name: 'Đồ án cuối kỳ',
          kind: 'project',
          weight: 15,
          score: null,
          status: 'pending',
          dueAt: atDay(now, 7, 23, 59),
          note: 'Website nhóm · deploy công khai',
        }),
        assessment('web', 6, {
          name: 'Thi cuối kỳ',
          kind: 'final',
          weight: 10,
          score: null,
          status: 'upcoming',
          dueAt: atDay(now, 21, 13, 30),
        }),
      ],
    },
    {
      id: 'eng',
      code: 'EN1103',
      name: 'Tiếng Anh B1',
      shortName: 'Tiếng Anh B1',
      credits: 3,
      tone: 'rose',
      progress: 64,
      highlight: 'Speaking test · 8.7/10',
      url: 'https://courses.ut.edu.vn/course/view.php?id=30055',
      lastActivityAt: new Date(now.getTime() - 72 * 3_600_000).toISOString(),
      assessments: [
        assessment('eng', 1, {
          name: 'Writing test',
          kind: 'quiz',
          weight: 20,
          score: 8.2,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('eng', 2, {
          name: 'Speaking test',
          kind: 'assignment',
          weight: 24,
          score: 8.7,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('eng', 3, {
          name: 'Listening test',
          kind: 'quiz',
          weight: 20,
          score: 8.5,
          maxScore: 10,
          status: 'graded',
        }),
        assessment('eng', 4, {
          name: 'Final test',
          kind: 'final',
          weight: 36,
          score: null,
          status: 'upcoming',
          dueAt: atDay(now, 22, 8, 0),
        }),
      ],
    },
  ];

  const learning = buildDemoLearning(now);

  return {
    version: 1,
    source: 'demo',
    syncedAt: new Date(now.getTime() - 2 * 60_000).toISOString(),
    profile: {
      name: 'Lê Thanh Tú',
      initials: 'LT',
      university: 'UTH',
      term: 'HKI2627',
      termLabel: 'Học kỳ I · 2026–2027',
      creditsGoal: 24,
      bio: 'Sinh viên UTH',
    },
    courses,
    tasks: [],
    studyLog: seedStudyLog(now),
    settings: {
      targetGpa: 8.2,
      weeklyStudyGoalMinutes: 480,
      lowGradeThreshold: 8.0,
      reminders: true,
    },
    library: learning.library,
    notes: learning.notes,
    libraryMarks: learning.libraryMarks,
    focusSessions: learning.focusSessions,
  };
}
