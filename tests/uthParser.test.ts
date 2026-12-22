import { describe, expect, it } from 'vitest';
import fixtureHtml from './fixtures/moodle-grade-report.html?raw';
import brFixtureHtml from './fixtures/moodle-grade-report-br.html?raw';
import {
  cleanCourseTitle,
  cleanText,
  courseFromGradeReport,
  enrichAssessmentsWithEvents,
  parseCourseLinksFromHtml,
  parseGradeReport,
  parseMoodleCoursesJson,
  parseNumber,
  tasksFromCalendarEvents,
  termLabelFromCode,
  type MoodleCalendarEvent,
  type MoodleCourseJson,
  type ParsedGradeReport,
} from '../src/lib/uthParser';
import { courseStats } from '../src/lib/analytics';
import type { Course } from '../src/types';

function htmlDoc(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

const fixtureDoc = htmlDoc(fixtureHtml);

describe('parseGradeReport — bảng "Báo cáo người dùng" của Moodle', () => {
  it('chọn đúng bảng điểm chính, đọc 2 dòng đầu điểm và 1 dòng tổng', () => {
    const report = parseGradeReport(fixtureDoc);

    expect(report.rows).toHaveLength(2);
    expect(report.totalRows).toHaveLength(1);
    expect(report.rows.map((row) => row.name)).toEqual(['TEST 1', 'ĐIỂM DANH']);
    expect(report.rows.map((row) => row.category)).toEqual(['TRẮC NGHIỆM', 'ĐIỂM DANH']);
    expect(report.rows.map((row) => row.isTotal)).toEqual([false, false]);

    expect(report.totalRows[0].name).toBe('Tổng khóa học');
    expect(report.totalRows[0].category).toBe('Tổng hợp');
    expect(report.totalRows[0].isTotal).toBe(true);
  });

  it('trích đúng trọng số, điểm, khoảng, tỷ lệ phần trăm, phản hồi và đóng góp', () => {
    const report = parseGradeReport(fixtureDoc);

    expect(report.rows[0]).toMatchObject({
      name: 'TEST 1',
      category: 'TRẮC NGHIỆM',
      weight: 50,
      score: 9.6,
      maxScore: 10,
      percent: 96,
      contribution: 48,
      isTotal: false,
      rawText: 'TRẮC NGHIỆM TEST 1',
    });
    expect(report.rows[1]).toMatchObject({
      name: 'ĐIỂM DANH',
      category: 'ĐIỂM DANH',
      weight: 50,
      score: 10,
      maxScore: 10,
      percent: 100,
      contribution: 50,
      isTotal: false,
      rawText: 'ĐIỂM DANH ĐIỂM DANH',
    });
    expect(report.totalRows[0]).toMatchObject({
      name: 'Tổng khóa học',
      category: 'Tổng hợp',
      weight: null,
      score: 19.6,
      maxScore: 20,
      percent: 98,
      contribution: null,
      isTotal: true,
      rawText: 'TỔNG HỢP Tổng khóa học',
    });

    // Ô phản hồi trống / "-" không được biến thành chuỗi rác.
    expect(report.rows[0].feedback).toBeUndefined();
    expect(report.rows[1].feedback).toBeUndefined();
    expect(report.totalRows[0].feedback).toBeUndefined();
  });

  it('trả về rỗng khi trang không có bảng điểm', () => {
    const doc = htmlDoc('<html><body><table><tr><td>Không có điểm</td></tr></table></body></html>');
    expect(parseGradeReport(doc)).toEqual({ rows: [], totalRows: [] });
  });
});

describe('parseGradeReport — linesOf tách dòng bằng <br> / <div>', () => {
  it('ô "Mục điểm" dùng <br> + &nbsp; (textContent không có newline) vẫn tách đúng category/name', () => {
    const report = parseGradeReport(htmlDoc(brFixtureHtml));

    expect(report).toEqual(parseGradeReport(fixtureDoc));
    expect(report.rows.map((row) => [row.category, row.name])).toEqual([
      ['TRẮC NGHIỆM', 'TEST 1'],
      ['ĐIỂM DANH', 'ĐIỂM DANH'],
    ]);
    expect(report.totalRows[0]).toMatchObject({
      category: 'Tổng hợp',
      name: 'Tổng khóa học',
    });
  });

  it('ô "Mục điểm" dùng các <div> liền nhau (cùng dòng nguồn, không newline text) vẫn tách đúng', () => {
    const divHtml = `
      <table class="user-grade">
        <thead>
          <tr>
            <th>Mục điểm</th>
            <th>Trọng số đã tính toán</th>
            <th>Điểm</th>
            <th>Khoảng</th>
            <th>Tỷ lệ phần trăm</th>
            <th>Phản hồi</th>
            <th>Đóng góp vào tổng khóa học</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th><div class="category">TRẮC NGHIỆM</div><div class="item">TEST 1</div></th>
            <td>50%</td><td>9.6</td><td>0–10</td><td>96%</td><td></td><td>48%</td>
          </tr>
          <tr>
            <th><div><span>ĐIỂM DANH</span></div><div><span>ĐIỂM DANH</span></div></th>
            <td>50%</td><td>10</td><td>0–10</td><td>100%</td><td></td><td>50%</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th><div>TỔNG HỢP</div><div>Tổng khóa học</div></th>
            <td>-</td><td>19.6</td><td>0–20</td><td>98%</td><td>-</td><td>-</td>
          </tr>
        </tfoot>
      </table>
    `;
    const report = parseGradeReport(htmlDoc(divHtml));

    expect(report).toEqual(parseGradeReport(fixtureDoc));
  });
});

describe('cleanText / parseNumber', () => {
  it('gộp khoảng trắng, NBSP và cắt hai đầu', () => {
    expect(cleanText('  Kinh\u00a0tế   chính trị \n')).toBe('Kinh tế chính trị');
    expect(cleanText(null)).toBe('');
    expect(cleanText(undefined)).toBe('');
  });

  it('đọc số thập phân dấu chấm/phẩy, bỏ ký hiệu %, trả null với "-"', () => {
    expect(parseNumber('50%')).toBe(50);
    expect(parseNumber('9,6')).toBe(9.6);
    expect(parseNumber('100')).toBe(100);
    expect(parseNumber('0–10')).toBe(0);
    expect(parseNumber('-')).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber(null)).toBeNull();
  });
});

describe('courseFromGradeReport', () => {
  const report = parseGradeReport(fixtureDoc);
  const course = courseFromGradeReport({
    id: '30369',
    fullname: '[HKI2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT',
    shortname: 'LLCT1201',
    idnumber: '012000510632',
    url: 'https://courses.ut.edu.vn/course/view.php?id=30369',
    report,
    index: 0,
    credits: 2,
  });

  it('lấy currentScore 9.8 từ tỷ lệ 98% của dòng tổng', () => {
    expect(course.currentScore).toBe(9.8);
    expect(course.name).toBe('Kinh tế chính trị Mác - Lênin');
    expect(course.shortName).toBe('Kinh tế chính trị Mác - Lênin');
    expect(course.code).toBe('E301.LLCT');
    expect(course.credits).toBe(2);
    expect(course.tone).toBe('indigo');
    expect(course.url).toBe('https://courses.ut.edu.vn/course/view.php?id=30369');
  });

  it('tạo đúng 2 assessments (không gồm dòng tổng) với weight/score/kind đúng', () => {
    expect(course.assessments).toHaveLength(2);
    expect(course.assessments).toEqual([
      {
        id: '30369-grade-0',
        name: 'TEST 1',
        kind: 'quiz',
        weight: 50,
        score: 9.6,
        maxScore: 10,
        status: 'graded',
      },
      {
        id: '30369-grade-1',
        name: 'ĐIỂM DANH',
        kind: 'attendance',
        weight: 50,
        score: 10,
        maxScore: 10,
        status: 'graded',
      },
    ]);
    expect(course.assessments.reduce((sum, assessment) => sum + assessment.weight, 0)).toBe(100);
    expect(course.assessments.some((assessment) => /tổng/i.test(assessment.name))).toBe(false);
    expect(course.progress).toBe(100);
  });

  it('đưa vào courseStats cho điểm 9.8 và trạng thái "Ổn"', () => {
    const stats = courseStats(course);
    expect(stats.score).toBe(9.8);
    expect(stats.status).toBe('good');
    expect(stats.label).toBe('Ổn');
  });

  it('fallback currentScore từ score/maxScore khi dòng tổng thiếu tỷ lệ phần trăm', () => {
    const total = report.totalRows[0];
    const percentless: ParsedGradeReport = {
      rows: report.rows,
      totalRows: [{ ...total, percent: null }],
    };
    const parsed = courseFromGradeReport({
      id: '30102',
      fullname: 'Giải tích 2',
      shortname: 'MA1202',
      report: percentless,
      index: 1,
      credits: 4,
    });

    // 19.6 / 20 × 10 = 9.8
    expect(parsed.currentScore).toBe(9.8);
    expect(parsed.code).toBe('MA1202');
    expect(parsed.name).toBe('Giải tích 2');
    expect(parsed.tone).toBe('sky');
  });

  it('partial graded: KHÔNG lấy currentScore từ dòng tổng (dù tổng ghi 98%), để undefined', () => {
    const partial: ParsedGradeReport = {
      rows: [
        report.rows[0], // TEST 1: 50% trọng số, đã có điểm 9.6
        // ĐIỂM DANH: 50% trọng số nhưng chưa chấm.
        { ...report.rows[1], score: null, percent: null, contribution: null },
      ],
      // Dòng tổng vẫn ghi 98% (Moodle có thể tính khác khi còn đầu điểm chưa chấm) — phải bị bỏ qua.
      totalRows: report.totalRows,
    };
    const partialCourse = courseFromGradeReport({
      id: '30369',
      fullname: '[HKI2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT',
      shortname: 'LLCT1201',
      report: partial,
      index: 0,
      credits: 2,
    });

    expect(partialCourse.currentScore).toBeUndefined();
    expect(partialCourse.progress).toBe(50);
    expect(partialCourse.assessments.map((assessment) => assessment.status)).toEqual([
      'graded',
      'not-graded',
    ]);
    expect(partialCourse.assessments[1].score).toBeNull();

    // Analytics tự tính trên 50% trọng số đã chấm thay vì tin 9.8 từ dòng tổng.
    const stats = courseStats(partialCourse);
    expect(stats.score).toBe(9.6);
    expect(stats.gradedWeight).toBe(50);
    expect(stats.remainingWeight).toBe(50);
    expect(stats.status).toBe('good');
  });

  it('fully graded: vẫn lấy currentScore 9.8 từ tỷ lệ 98% của dòng tổng', () => {
    const fully = courseFromGradeReport({
      id: '30369',
      fullname: '[HKI2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT',
      shortname: 'LLCT1201',
      report,
      index: 0,
      credits: 2,
    });

    expect(fully.currentScore).toBe(9.8);
    expect(fully.progress).toBe(100);
  });
});

describe('cleanCourseTitle', () => {
  it('rút tên môn + mã lớp + học kỳ từ fullname LMS', () => {
    expect(
      cleanCourseTitle(
        '[HKI2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT',
      ),
    ).toEqual({
      name: 'Kinh tế chính trị Mác - Lênin',
      code: 'E301.LLCT',
      term: 'HKI2627',
    });

    expect(
      cleanCourseTitle('[HKI2627] - [012012501903] - Mạch điện tử - CNS_CS1'),
    ).toEqual({
      name: 'Mạch điện tử',
      code: 'CNS_CS1',
      term: 'HKI2627',
    });
  });

  it('nhận term học kỳ II dạng HKII2627', () => {
    expect(
      cleanCourseTitle('[HKII2627] - [012012501903] - Mạch điện tử - CNS_CS1'),
    ).toEqual({
      name: 'Mạch điện tử',
      code: 'CNS_CS1',
      term: 'HKII2627',
    });
    expect(
      cleanCourseTitle(
        '[HKII2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT',
      ).term,
    ).toBe('HKII2627');
  });

  it('giữ nguyên tên không có tiền tố học kỳ/mã lớp', () => {
    const cleaned = cleanCourseTitle('Giải tích 2');
    expect(cleaned.name).toBe('Giải tích 2');
    expect(cleaned.code).toBeUndefined();
    expect(cleaned.term).toBeUndefined();
  });

  it('dùng shortname/idnumber làm mã dự phòng, bỏ qua giá trị giống mã học kỳ', () => {
    expect(cleanCourseTitle('Giải tích 2', 'MA1202')).toEqual({
      name: 'Giải tích 2',
      code: 'MA1202',
      term: undefined,
    });
    expect(cleanCourseTitle('Giải tích 2', 'HKI2627').code).toBeUndefined();
    expect(cleanCourseTitle('  Giải tích 2  ', '   ')).toEqual({
      name: 'Giải tích 2',
      code: undefined,
      term: undefined,
    });
  });
});

describe('termLabelFromCode', () => {
  it('HKII2627 → Học kỳ II · 2026–2027', () => {
    expect(termLabelFromCode('HKII2627')).toBe('Học kỳ II · 2026–2027');
  });

  it('HKI2627 → Học kỳ I · 2026–2027', () => {
    expect(termLabelFromCode('HKI2627')).toBe('Học kỳ I · 2026–2027');
  });

  it('hỗ trợ biến thể HK1/HK2 và trả undefined với mã không hợp lệ', () => {
    expect(termLabelFromCode('HK1 2627')).toBe('Học kỳ I · 2026–2027');
    expect(termLabelFromCode('HK2_2627')).toBe('Học kỳ II · 2026–2027');
    expect(termLabelFromCode('HKIII2627')).toBeUndefined();
    expect(termLabelFromCode('HKI26')).toBeUndefined();
    expect(termLabelFromCode(undefined)).toBeUndefined();
    expect(termLabelFromCode('')).toBeUndefined();
  });
});

describe('parseCourseLinksFromHtml', () => {
  const linksHtml = `
    <div class="course-list">
      <a href="/course/view.php?id=30369">Kinh tế chính trị</a>
      <a href="https://courses.ut.edu.vn/course/view.php?id=30369">Kinh tế chính trị Mác – Lênin - E301.LLCT</a>
      <a href="/course/view.php?id=30369">KTCT</a>
      <a href="course/view.php?id=30212">Mạch điện tử – CNS_CS1</a>
      <a href="/course/view.php?id=abc">Mã không hợp lệ</a>
      <a href="/course/view.php?id=99999">Khóa học</a>
      <a href="/course/view.php?id=30102">Giải tích 2</a>
      <a href="/course/view.php?id=30102">Giải tích 2</a>
      <a href="/course/view.php?id=30133"></a>
      <a href="/mod/forum/view.php?id=1">Diễn đàn</a>
    </div>
  `;

  it('dedupe theo course id, giữ tên dài nhất, chuẩn hoá URL tuyệt đối', () => {
    const links = parseCourseLinksFromHtml(
      htmlDoc(linksHtml),
      'https://courses.ut.edu.vn',
    );

    expect(links).toHaveLength(3);
    expect(links.map((link) => link.id)).toEqual(['30369', '30212', '30102']);
    expect(links).toEqual([
      {
        id: '30369',
        fullname: 'Kinh tế chính trị Mác – Lênin - E301.LLCT',
        url: 'https://courses.ut.edu.vn/course/view.php?id=30369',
      },
      {
        id: '30212',
        fullname: 'Mạch điện tử – CNS_CS1',
        url: 'https://courses.ut.edu.vn/course/view.php?id=30212',
      },
      {
        id: '30102',
        fullname: 'Giải tích 2',
        url: 'https://courses.ut.edu.vn/course/view.php?id=30102',
      },
    ]);
  });

  it('bỏ qua id không phải số, tên chung chung, link rỗng và link không phải khóa học', () => {
    const links = parseCourseLinksFromHtml(
      htmlDoc(linksHtml),
      'https://courses.ut.edu.vn',
    );

    expect(links.some((link) => link.id === '99999')).toBe(false);
    expect(links.some((link) => link.id === 'abc')).toBe(false);
    expect(links.some((link) => link.fullname === 'Khóa học')).toBe(false);
    expect(links.some((link) => link.fullname === 'Diễn đàn')).toBe(false);
  });
});

describe('parseMoodleCoursesJson', () => {
  const baseUrl = 'https://courses.ut.edu.vn';
  const courses: MoodleCourseJson[] = [
    {
      id: 30369,
      fullname:
        '[HKI2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT',
      shortname: 'LLCT1201',
      idnumber: '012000510632',
    },
    { id: '30212', displayname: 'Mạch điện tử – CNS_CS1' },
    { id: 30102, shortname: 'Giải tích 2' },
    { id: 30133 },
  ];

  it('map id → chuỗi, giữ fullname/shortname/idnumber và dựng URL course/view.php', () => {
    const links = parseMoodleCoursesJson(courses, baseUrl);

    expect(links).toEqual([
      {
        id: '30369',
        fullname:
          '[HKI2627] - [012000510632] - Kinh tế chính trị Mác - Lênin - E301.LLCT',
        shortname: 'LLCT1201',
        idnumber: '012000510632',
        url: 'https://courses.ut.edu.vn/course/view.php?id=30369',
      },
      {
        id: '30212',
        fullname: 'Mạch điện tử – CNS_CS1',
        shortname: undefined,
        idnumber: undefined,
        url: 'https://courses.ut.edu.vn/course/view.php?id=30212',
      },
      {
        id: '30102',
        fullname: 'Giải tích 2',
        shortname: 'Giải tích 2',
        idnumber: undefined,
        url: 'https://courses.ut.edu.vn/course/view.php?id=30102',
      },
      {
        id: '30133',
        fullname: 'Môn 30133',
        shortname: undefined,
        idnumber: undefined,
        url: 'https://courses.ut.edu.vn/course/view.php?id=30133',
      },
    ]);
    expect(courses).toHaveLength(4);
  });

  it('baseUrl có dấu / cuối (hoặc nhiều dấu /) không tạo URL có "//"', () => {
    const withSlash = parseMoodleCoursesJson(courses, 'https://courses.ut.edu.vn/');

    expect(withSlash.map((link) => link.url)).toEqual([
      'https://courses.ut.edu.vn/course/view.php?id=30369',
      'https://courses.ut.edu.vn/course/view.php?id=30212',
      'https://courses.ut.edu.vn/course/view.php?id=30102',
      'https://courses.ut.edu.vn/course/view.php?id=30133',
    ]);
    expect(withSlash.every((link) => !link.url?.includes('.vn//'))).toBe(true);
    expect(withSlash).toEqual(parseMoodleCoursesJson(courses, baseUrl));

    const manySlashes = parseMoodleCoursesJson(
      [{ id: 1, fullname: 'X' }],
      'https://courses.ut.edu.vn///',
    );
    expect(manySlashes[0].url).toBe('https://courses.ut.edu.vn/course/view.php?id=1');
  });
});

describe('tasksFromCalendarEvents', () => {
  const events: MoodleCalendarEvent[] = [
    {
      id: 13,
      name: 'Thi cuối kỳ',
      timestart: 1798704000,
      courseid: 30133,
      modulename: 'forum',
      eventtype: 'due',
    },
    {
      id: 11,
      name: 'Nộp báo cáo bài tập nhóm',
      timesort: 1797955140,
      timestart: 1798704000,
      courseid: '30102',
      modulename: 'assign',
      eventtype: 'due',
    },
    {
      id: 14,
      name: 'Sự kiện môn học',
      timesort: 1797955140,
      courseid: 30102,
      modulename: 'course',
    },
    {
      id: 12,
      name: 'Kiểm tra giữa kỳ',
      timesort: 1798041600,
      courseid: 30212,
      modulename: 'quiz',
      eventtype: 'open',
    },
    {
      id: 15,
      name: 'Không phải hành động',
      timesort: 1797955140,
      modulename: 'assign',
      isactionevent: false,
    },
    { id: 16, name: 'Không có thời gian', modulename: 'assign' },
    {
      id: 17,
      name: '  Nộp   bài   tập  ',
      timesort: 1798300800,
      courseid: 30102,
      modulename: 'assign',
    },
  ];

  it('map timesort → dueAt ISO, ưu tiên timesort hơn timestart, sắp xếp tăng dần', () => {
    const tasks = tasksFromCalendarEvents(events);

    expect(tasks.map((task) => task.id)).toEqual([
      'uth-event-11',
      'uth-event-17',
      'uth-event-13',
    ]);
    expect(tasks.map((task) => task.dueAt)).toEqual([
      '2026-12-22T15:59:00.000Z', // timesort 1797955140, không phải timestart 1798704000
      '2026-12-26T16:00:00.000Z',
      '2026-12-31T08:00:00.000Z', // fallback timestart
    ]);
    expect(tasks.map((task) => task.title)).toEqual([
      'Nộp báo cáo bài tập nhóm',
      'Nộp bài tập',
      'Thi cuối kỳ',
    ]);
    expect(tasks.map((task) => task.courseId)).toEqual([
      '30102',
      '30102',
      '30133',
    ]);
    expect(tasks.map((task) => task.detail)).toEqual([
      'Lịch UTH · due',
      'Lịch UTH',
      'Lịch UTH · due',
    ]);
  });

  it('suy ra kind: quiz → quiz, assign → assignment, tên kỳ thi → final', () => {
    const tasks = tasksFromCalendarEvents(events);

    // "Thi cuối kỳ" viết hoa chữ T vẫn phải là final (so khớp "thi" không phân biệt
    // hoa/thường — root đã sửa regex thành /(^|\s)thi(\s|$)/i).
    expect(tasks.map((task) => task.kind)).toEqual([
      'assignment',
      'assignment',
      'final',
    ]);
  });

  it('bỏ qua event không phải hành động, eventtype open, thiếu tên/thời gian hoặc thuộc course/category/user', () => {
    const tasks = tasksFromCalendarEvents(events);

    expect(tasks).toHaveLength(3);
    expect(tasks.map((task) => task.id)).not.toContain('uth-event-12');
    expect(tasks.map((task) => task.id)).not.toContain('uth-event-14');
    expect(tasks.map((task) => task.id)).not.toContain('uth-event-15');
    expect(tasks.map((task) => task.id)).not.toContain('uth-event-16');
    expect(tasksFromCalendarEvents([])).toEqual([]);
  });

  it('bỏ event có tên toàn khoảng trắng/NBSP, không tạo task rỗng', () => {
    const tasks = tasksFromCalendarEvents([
      { id: 18, name: '   ', timesort: 1798300800, modulename: 'assign' },
      { id: 19, name: '\u00a0\t\n', timesort: 1798300800, modulename: 'assign' },
      { id: 20, name: '  Nộp   bài   tập  ', timesort: 1798300800, modulename: 'assign' },
    ]);

    expect(tasks.map((task) => task.id)).toEqual(['uth-event-20']);
    expect(tasks[0].title).toBe('Nộp bài tập');
    expect(tasks[0].title).not.toBe('');
  });
});

describe('enrichAssessmentsWithEvents — quá hạn chưa chấm không bị suy thành "missing"', () => {
  const course: Course = {
    id: '30102',
    code: 'ET2103',
    name: 'Mạch điện tử',
    credits: 3,
    tone: 'sky',
    assessments: [
      {
        id: 'a-gk2',
        name: 'Giữa kỳ 2',
        kind: 'midterm',
        weight: 30,
        score: null,
        maxScore: 10,
        status: 'not-graded',
      },
      {
        id: 'a-bt',
        name: 'Bài tập mô phỏng',
        kind: 'assignment',
        weight: 20,
        score: null,
        maxScore: 10,
        status: 'not-graded',
      },
      {
        id: 'a-open',
        name: 'Kiểm tra giữa kỳ',
        kind: 'quiz',
        weight: 10,
        score: null,
        maxScore: 10,
        status: 'not-graded',
      },
    ],
  };
  const past = Math.floor(Date.now() / 1000) - 3 * 86_400;
  const future = Math.floor(Date.now() / 1000) + 3 * 86_400;
  const events: MoodleCalendarEvent[] = [
    { id: 31, name: 'Giữa kỳ 2', timesort: past, courseid: 30102, modulename: 'quiz', eventtype: 'close' },
    { id: 32, name: 'Bài tập mô phỏng', timesort: future, courseid: 30102, modulename: 'assign', eventtype: 'due' },
    { id: 33, name: 'Kiểm tra giữa kỳ', timesort: future, courseid: 30102, modulename: 'quiz', eventtype: 'open' },
  ];

  it('gắn dueAt nhưng giữ status upcoming cho cả quá hạn lẫn sắp tới; bỏ qua event open; missingCount = 0', () => {
    const [enriched] = enrichAssessmentsWithEvents([course], events);

    expect(enriched.assessments[0].dueAt).toBe(new Date(past * 1000).toISOString());
    expect(enriched.assessments[0].status).toBe('upcoming');
    expect(enriched.assessments[1].status).toBe('upcoming');
    // Event 'open' không phải hạn nộp → không gắn dueAt, không biến quiz thành quá hạn.
    expect(enriched.assessments[2].dueAt).toBeUndefined();
    expect(enriched.assessments[2].status).toBe('not-graded');
    expect(courseStats(enriched).missingCount).toBe(0);
    expect(courseStats(enriched).status).toBe('none');
  });
});
