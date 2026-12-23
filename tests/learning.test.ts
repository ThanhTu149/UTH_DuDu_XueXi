import { describe, expect, it } from 'vitest';
import { buildDemoSnapshot } from '../src/data/demo';
import { buildDemoLearning } from '../src/data/demoLearning';
import {
  assignmentStatusMeta,
  formatFileSize,
  getContinueMaterials,
  getLibraryCounts,
  getReviewCards,
  getUnreadInbox,
  getUpcomingAssignments,
  isInboxUnread,
  mergeLearningLibrary,
  quizStatusMeta,
} from '../src/lib/learning';
import { isSnapshot, mergeUthPayload } from '../src/lib/storage';
import type { LearningLibrary, Snapshot, UthSyncPayload } from '../src/types';

process.env.TZ = 'Asia/Ho_Chi_Minh';
const NOW = new Date('2026-12-22T21:44:00+07:00');
const AT = '2026-12-22T14:44:00.000Z';

function demo(): Snapshot {
  return buildDemoSnapshot(NOW);
}

describe('demo learning library', () => {
  it('gắn library/notes/focusSessions hợp lệ vào snapshot demo và isSnapshot chấp nhận', () => {
    const snapshot = demo();
    expect(isSnapshot(snapshot)).toBe(true);
    expect(snapshot.library?.materials.length ?? 0).toBeGreaterThan(10);
    expect(snapshot.library?.assignments.length ?? 0).toBeGreaterThan(5);
    expect(snapshot.library?.quizzes.length ?? 0).toBeGreaterThan(3);
    expect(snapshot.library?.inbox.length ?? 0).toBeGreaterThan(3);
    expect(snapshot.notes?.length ?? 0).toBeGreaterThan(0);
    expect(snapshot.focusSessions?.length ?? 0).toBeGreaterThan(0);
  });

  it('mọi material/assignment/quiz/inbox trỏ tới môn có thật; ID không trùng', () => {
    const snapshot = demo();
    const courseIds = new Set(snapshot.courses.map((course) => course.id));
    const library = snapshot.library!;
    const ids = [
      ...library.materials.map((item) => item.id),
      ...library.assignments.map((item) => item.id),
      ...library.quizzes.map((item) => item.id),
      ...library.inbox.map((item) => item.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of [...library.materials, ...library.assignments, ...library.quizzes, ...library.inbox]) {
      expect(courseIds.has(item.courseId)).toBe(true);
    }
    const noteMaterialIds = new Set(library.materials.map((item) => item.id));
    for (const note of snapshot.notes ?? []) {
      if (note.materialId) expect(noteMaterialIds.has(note.materialId)).toBe(true);
    }
  });

  it('counts, unread và bookmark phản ánh libraryMarks', () => {
    const snapshot = demo();
    const counts = getLibraryCounts(snapshot);
    expect(counts.materials).toBe(snapshot.library!.materials.length);
    expect(counts.unread).toBeLessThan(counts.materials);
    expect(counts.bookmarks).toBe(Object.keys(snapshot.libraryMarks?.bookmarks ?? {}).length);
    expect(counts.unreadInbox).toBeGreaterThan(0);
    expect(getUnreadInbox(snapshot).every((mail) => mail.unread)).toBe(true);
  });

  it('Tiếp tục học bỏ mục đã đọc/thư mục, ưu tiên bookmark và trả tối đa limit', () => {
    const snapshot = demo();
    const items = getContinueMaterials(snapshot, 4);
    expect(items).toHaveLength(4);
    const read = snapshot.libraryMarks?.read ?? {};
    expect(items.every((item) => !read[item.id])).toBe(true);
    expect(items.every((item) => item.kind !== 'folder')).toBe(true);
    expect(items[0].id).toBe('web-503');
    expect(items[1].id).toBe('mdt-202');
  });

  it('getReviewCards lấy note được bật ôn, fallback điểm yếu khi chưa có ghi chú', () => {
    const snapshot = demo();
    const cards = getReviewCards(snapshot);
    expect(cards.length).toBe(2);
    expect(cards.map((card) => card.noteId)).toEqual(['note-1', 'note-2']);
    expect(cards[0].front).toContain('tích phân bội');

    const noNotes = getReviewCards({ ...snapshot, notes: [] });
    expect(noNotes.length).toBeGreaterThan(0);
    expect(noNotes[0].id.startsWith('weak-')).toBe(true);
  });
});

describe('assignment & quiz helpers', () => {
  it('assignmentStatusMeta phân biệt cần nộp, quá hạn, đã nộp, đã chấm', () => {
    const snapshot = demo();
    const newAssignment = snapshot.library!.assignments.find((item) => item.status === 'new')!;
    expect(assignmentStatusMeta(newAssignment, NOW).label).toBe('Cần nộp');
    const overdue = { ...newAssignment, dueAt: '2026-12-20T10:00:00.000Z' };
    expect(assignmentStatusMeta(overdue, NOW)).toEqual({ label: 'Quá hạn', tone: 'bad' });
    const submitted = snapshot.library!.assignments.find((item) => item.status === 'submitted')!;
    expect(assignmentStatusMeta(submitted, NOW).label).toBe('Đã nộp');
    const graded = snapshot.library!.assignments.find((item) => item.status === 'graded')!;
    expect(assignmentStatusMeta(graded, NOW).label).toContain('Đã chấm');
  });

  it('getUpcomingAssignments chỉ lấy việc còn mở, sắp xếp theo hạn gần nhất', () => {
    const snapshot = demo();
    const upcoming = getUpcomingAssignments(snapshot, 10);
    expect(upcoming.length).toBeGreaterThan(0);
    expect(upcoming.every((item) => item.status === 'new' || item.status === 'draft')).toBe(true);
    for (let index = 1; index < upcoming.length; index += 1) {
      expect(Date.parse(upcoming[index - 1].dueAt ?? '')).toBeLessThanOrEqual(Date.parse(upcoming[index].dueAt ?? ''));
    }
  });

  it('quizStatusMeta phân biệt đang mở, sắp mở, đã đóng, hết lượt', () => {
    const open = quizStatusMeta(
      { id: 'q1', courseId: 'c1', name: 'Quiz', openAt: '2026-12-20T00:00:00.000Z', closeAt: '2026-12-25T00:00:00.000Z', attemptsAllowed: 2, attemptsUsed: 0 },
      NOW,
    );
    expect(open.label).toBe('Đang mở');
    const soon = quizStatusMeta({ id: 'q2', courseId: 'c1', name: 'Quiz', openAt: '2026-12-25T00:00:00.000Z' }, NOW);
    expect(soon.label).toBe('Sắp mở');
    const closed = quizStatusMeta({ id: 'q3', courseId: 'c1', name: 'Quiz', closeAt: '2026-12-20T00:00:00.000Z' }, NOW);
    expect(closed.label).toBe('Đã đóng');
    const exhausted = quizStatusMeta(
      { id: 'q4', courseId: 'c1', name: 'Quiz', closeAt: '2026-12-25T00:00:00.000Z', attemptsAllowed: 1, attemptsUsed: 1 },
      NOW,
    );
    expect(exhausted.label).toBe('Hết lượt làm');
  });

  it('formatFileSize trả đơn vị dễ đọc', () => {
    expect(formatFileSize(undefined)).toBe('—');
    expect(formatFileSize(2_460_000)).toBe('2,3 MB');
    expect(formatFileSize(512_000)).toBe('500 KB');
  });
});

describe('dismissals/read inbox', () => {
  it('inboxRead ẩn trạng thái chưa đọc và giảm unread count', () => {
    const snapshot = demo();
    const unread = getUnreadInbox(snapshot);
    expect(unread.length).toBeGreaterThan(0);
    const id = unread[0].id;
    const updated: Snapshot = {
      ...snapshot,
      libraryMarks: { ...snapshot.libraryMarks, inboxRead: { [id]: AT } },
    };
    expect(isInboxUnread(unread[0], updated)).toBe(false);
    expect(getLibraryCounts(updated).unreadInbox).toBe(getLibraryCounts(snapshot).unreadInbox - 1);
    expect(getUnreadInbox(updated).some((item) => item.id === id)).toBe(false);
  });
});

describe('mergeLearningLibrary — trust khi clone một phần', () => {
  function incomingWith(overrides: Partial<LearningLibrary['sync']> = {}): LearningLibrary {
    const library = buildDemoLearning(NOW).library;
    return {
      ...library,
      syncedAt: AT,
      sync: {
        ...library.sync,
        at: AT,
        sources: { contents: true, assignments: true, quizzes: true, forums: true },
        ...overrides,
      },
    };
  }

  it('nguồn contents lỗi → giữ học liệu cũ; nguồn bài tập lỗi → giữ bài tập cũ', () => {
    const previous = buildDemoLearning(NOW).library;
    const incoming = incomingWith({
      materials: 0,
      assignments: 0,
      sources: { contents: false, assignments: false, quizzes: true, forums: true },
      failedCourseIds: ['ktct'],
      errors: ['Không đọc được học liệu'],
      partial: true,
    });
    incoming.materials = [];
    incoming.assignments = [];
    const merged = mergeLearningLibrary(previous, incoming);
    expect(merged.materials.length).toBe(previous.materials.length);
    expect(merged.assignments.length).toBe(previous.assignments.length);
    expect(merged.quizzes.length).toBe(incoming.quizzes.length);
  });

  it('môn lỗi cục bộ → giữ học liệu của môn đó, nhận phần môn thành công', () => {
    const previous = buildDemoLearning(NOW).library;
    const incoming = incomingWith({ failedCourseIds: ['ktct'], partial: true });
    incoming.materials = incoming.materials.filter((item) => item.courseId !== 'ktct');
    const merged = mergeLearningLibrary(previous, incoming);
    expect(merged.materials.some((item) => item.courseId === 'ktct')).toBe(true);
    expect(merged.materials.length).toBe(previous.materials.length);
  });

  it('file đã tải trước đó vẫn giữ localPath nếu lần clone sau không có localPath', () => {
    const previous = buildDemoLearning(NOW).library;
    const target = previous.materials.find((item) => item.kind === 'file')!;
    previous.materials = previous.materials.map((item) =>
      item.id === target.id ? { ...item, localPath: 'ktct/x/file.pdf', downloadedAt: AT } : item,
    );
    const incoming = incomingWith();
    incoming.materials = incoming.materials.map((item) =>
      item.id === target.id ? { ...item, localPath: undefined, downloadedAt: undefined } : item,
    );
    const merged = mergeLearningLibrary(previous, incoming);
    expect(merged.materials.find((item) => item.id === target.id)?.localPath).toBe('ktct/x/file.pdf');
  });

  it('giữ localPath của tệp con trong thư mục và tệp đính kèm bài tập', () => {
    const previous = buildDemoLearning(NOW).library;
    const folder = previous.materials.find((item) => item.kind === 'folder')!;
    folder.files = (folder.files ?? []).map((file, index) =>
      index === 0 ? { ...file, localPath: `mdt/folder/${file.name}` } : file,
    );
    const assignment = previous.assignments.find((item) => item.attachments?.length)!;
    assignment.attachments![0].localPath = `mdt/assign/${assignment.attachments![0].name}`;

    const incoming = incomingWith();
    const incomingFolder = incoming.materials.find((item) => item.id === folder.id)!;
    incomingFolder.files = incomingFolder.files?.map((file) => ({ ...file, localPath: undefined }));
    const incomingAssignment = incoming.assignments.find((item) => item.id === assignment.id)!;
    incomingAssignment.attachments = incomingAssignment.attachments?.map((file) => ({ ...file, localPath: undefined }));

    const merged = mergeLearningLibrary(previous, incoming);
    expect(merged.materials.find((item) => item.id === folder.id)?.files?.[0].localPath).toBe(
      `mdt/folder/${folder.files![0].name}`,
    );
    expect(merged.assignments.find((item) => item.id === assignment.id)?.attachments?.[0].localPath).toBe(
      `mdt/assign/${assignment.attachments![0].name}`,
    );
  });
});

describe('mergeUthPayload — v3 personal data khi đổi từ demo sang thật', () => {
  it('lần sync thật đầu tiên xoá library/notes/focusSessions demo, không trộn với dữ liệu thật', () => {
    const previous = demo();
    expect(previous.library).toBeTruthy();
    const payload: UthSyncPayload = {
      source: 'uth',
      syncedAt: AT,
      courses: previous.courses,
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
    const merged = mergeUthPayload(previous, payload);
    expect(merged.library).toBeUndefined();
    expect(merged.notes).toBeUndefined();
    expect(merged.libraryMarks).toBeUndefined();
    expect(merged.focusSessions).toBeUndefined();
  });
});

describe('isSnapshot — chặn dữ liệu v3 hỏng khi import/khôi phục', () => {
  it('từ chối library thiếu sync hoặc mảng bắt buộc', () => {
    const snapshot = demo();
    const brokenLibrary = {
      ...snapshot,
      library: { ...snapshot.library!, sync: undefined },
    };
    expect(isSnapshot(brokenLibrary)).toBe(false);
    const brokenMaterials = {
      ...snapshot,
      library: { ...snapshot.library!, materials: 'oops' },
    };
    expect(isSnapshot(brokenMaterials)).toBe(false);
    const badItem = {
      ...snapshot,
      library: {
        ...snapshot.library!,
        materials: [{ ...snapshot.library!.materials[0], id: 123 }],
      },
    };
    expect(isSnapshot(badItem)).toBe(false);
  });

  it('từ chối note/focusSession/marks sai cấu trúc', () => {
    const snapshot = demo();
    expect(isSnapshot({ ...snapshot, notes: [{ id: 'x', title: 'Thiếu body' }] })).toBe(false);
    expect(
      isSnapshot({
        ...snapshot,
        focusSessions: [{ ...snapshot.focusSessions![0], minutes: -5 }],
      }),
    ).toBe(false);
    expect(
      isSnapshot({
        ...snapshot,
        libraryMarks: { ...snapshot.libraryMarks, inboxRead: { a: 'không phải ngày' } },
      }),
    ).toBe(false);
  });
});
