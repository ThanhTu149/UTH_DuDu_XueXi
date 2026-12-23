import type {
  LearningLibrary,
  LearningNote,
  LibraryAssignment,
  LibraryInboxItem,
  LibraryMaterial,
  LibraryQuiz,
  Snapshot,
} from '../types';
import { assessmentScore10, getLowAssessments } from './analytics';

export function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export interface MaterialTypeMeta {
  label: string;
  tone: 'rose' | 'blue' | 'mint' | 'amber' | 'violet' | 'neutral';
}

export function getMaterialTypeMeta(material: LibraryMaterial): MaterialTypeMeta {
  const name = (material.fileName || material.name || '').toLowerCase();
  const ext = name.includes('.') ? name.split('.').pop() ?? '' : '';
  if (['pdf'].includes(ext)) return { label: 'PDF', tone: 'rose' };
  if (['ppt', 'pptx'].includes(ext)) return { label: 'Slide', tone: 'amber' };
  if (['doc', 'docx'].includes(ext)) return { label: 'Word', tone: 'blue' };
  if (['xls', 'xlsx', 'csv'].includes(ext)) return { label: 'Bảng', tone: 'mint' };
  if (['zip', 'rar', '7z'].includes(ext)) return { label: 'ZIP', tone: 'violet' };
  if (['mp4', 'webm', 'mov', 'mkv', 'mp3', 'wav'].includes(ext) || material.kind === 'video') {
    return { label: 'Video', tone: 'violet' };
  }
  if (material.kind === 'link') return { label: 'Liên kết', tone: 'blue' };
  if (material.kind === 'page') return { label: 'Trang', tone: 'mint' };
  if (material.kind === 'book') return { label: 'Sách', tone: 'amber' };
  if (material.kind === 'folder') return { label: 'Thư mục', tone: 'violet' };
  if (material.kind === 'file') return { label: 'Tài liệu', tone: 'rose' };
  return { label: 'Khác', tone: 'neutral' };
}

export function getCourseShortName(snapshot: Snapshot, courseId?: string): string {
  if (!courseId) return 'Toàn bộ môn';
  const course = snapshot.courses.find((item) => item.id === courseId);
  return course?.shortName || course?.name || `Môn ${courseId}`;
}

export function groupMaterialsBySection(materials: LibraryMaterial[]): Array<{
  key: string;
  name: string;
  order: number;
  items: LibraryMaterial[];
}> {
  const map = new Map<string, { key: string; name: string; order: number; items: LibraryMaterial[] }>();
  for (const material of materials) {
    const key = `${material.courseId}::${material.sectionId ?? material.sectionName ?? material.sectionOrder}`;
    const group = map.get(key) ?? {
      key,
      name: material.sectionName || 'Bắt đầu',
      order: material.sectionOrder,
      items: [],
    };
    group.items.push(material);
    map.set(key, group);
  }
  return [...map.values()].sort((a, b) => a.order - b.order);
}

export function getContinueMaterials(snapshot: Snapshot, limit = 4): LibraryMaterial[] {
  const library = snapshot.library;
  if (!library) return [];
  const read = snapshot.libraryMarks?.read ?? {};
  const bookmarks = snapshot.libraryMarks?.bookmarks ?? {};
  return library.materials
    .filter((item) => !read[item.id] && item.kind !== 'folder' && item.source !== 'label')
    .sort((a, b) => {
      const bookmarkDelta = Number(Boolean(bookmarks[b.id])) - Number(Boolean(bookmarks[a.id]));
      if (bookmarkDelta !== 0) return bookmarkDelta;
      const modifiedDelta = (b.modifiedAt ?? '').localeCompare(a.modifiedAt ?? '');
      if (modifiedDelta !== 0) return modifiedDelta;
      return a.name.localeCompare(b.name, 'vi');
    })
    .slice(0, limit);
}

export function getLibraryCounts(snapshot: Snapshot): {
  materials: number;
  unread: number;
  bookmarks: number;
  assignments: number;
  openAssignments: number;
  quizzes: number;
  inbox: number;
  unreadInbox: number;
} {
  const library = snapshot.library;
  const read = snapshot.libraryMarks?.read ?? {};
  const bookmarks = snapshot.libraryMarks?.bookmarks ?? {};
  const materials = library?.materials ?? [];
  const assignments = library?.assignments ?? [];
  const inbox = library?.inbox ?? [];
  const inboxRead = snapshot.libraryMarks?.inboxRead ?? {};
  return {
    materials: materials.length,
    unread: materials.filter((item) => !read[item.id]).length,
    bookmarks: Object.keys(bookmarks).length,
    assignments: assignments.length,
    openAssignments: assignments.filter((item) => item.status === 'new' || item.status === 'draft').length,
    quizzes: library?.quizzes.length ?? 0,
    inbox: inbox.length,
    unreadInbox: inbox.filter((item) => item.unread && !inboxRead[item.id]).length,
  };
}

export function getUpcomingAssignments(snapshot: Snapshot, limit = 4): LibraryAssignment[] {
  const library = snapshot.library;
  if (!library) return [];
  return library.assignments
    .filter((item) => item.status === 'new' || item.status === 'draft')
    .sort((a, b) => {
      const aDue = a.dueAt ? Date.parse(a.dueAt) : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueAt ? Date.parse(b.dueAt) : Number.MAX_SAFE_INTEGER;
      return aDue - bDue;
    })
    .slice(0, limit);
}

export function isAssignmentOverdue(assignment: LibraryAssignment, now: Date): boolean {
  if (assignment.status !== 'new' && assignment.status !== 'draft') return false;
  if (!assignment.dueAt) return false;
  return Date.parse(assignment.dueAt) < now.getTime();
}

export function assignmentStatusMeta(
  assignment: LibraryAssignment,
  now: Date,
): { label: string; tone: 'ok' | 'warn' | 'bad' | 'neutral' | 'blue' } {
  if (assignment.status === 'graded') {
    return {
      label: assignment.grade != null ? `Đã chấm · ${assignment.grade}${assignment.maxGrade ? `/${assignment.maxGrade}` : ''}` : 'Đã chấm',
      tone: 'ok',
    };
  }
  if (assignment.status === 'submitted') return { label: 'Đã nộp', tone: 'blue' };
  if (assignment.status === 'draft') return { label: 'Bản nháp', tone: 'warn' };
  if (isAssignmentOverdue(assignment, now)) return { label: 'Quá hạn', tone: 'bad' };
  return { label: 'Cần nộp', tone: 'warn' };
}

export function quizStatusMeta(
  quiz: LibraryQuiz,
  now: Date,
): { label: string; tone: 'ok' | 'warn' | 'bad' | 'neutral' | 'blue' } {
  const nowMs = now.getTime();
  if (quiz.attemptsAllowed != null && quiz.attemptsUsed != null && quiz.attemptsUsed >= quiz.attemptsAllowed) {
    return { label: 'Hết lượt làm', tone: 'neutral' };
  }
  if (quiz.closeAt && Date.parse(quiz.closeAt) < nowMs) return { label: 'Đã đóng', tone: 'neutral' };
  if (quiz.openAt && Date.parse(quiz.openAt) > nowMs) return { label: 'Sắp mở', tone: 'blue' };
  return { label: 'Đang mở', tone: 'ok' };
}

export function isInboxUnread(item: LibraryInboxItem, snapshot: Snapshot): boolean {
  return Boolean(item.unread) && !snapshot.libraryMarks?.inboxRead?.[item.id];
}

export function getUnreadInbox(snapshot: Snapshot): LibraryInboxItem[] {
  const library = snapshot.library;
  if (!library) return [];
  return library.inbox.filter((item) => isInboxUnread(item, snapshot));
}

export function getNotesForMaterial(notes: LearningNote[] | undefined, materialId: string): LearningNote[] {
  return (notes ?? []).filter((note) => note.materialId === materialId);
}

export interface ReviewCard {
  id: string;
  noteId?: string;
  courseId?: string;
  materialId?: string;
  front: string;
  back: string;
  tag?: string;
}

export function getReviewCards(snapshot: Snapshot): ReviewCard[] {
  const notes = (snapshot.notes ?? []).filter((note) => note.review !== false);
  if (notes.length) {
    return notes.map((note) => ({
      id: `note-${note.id}`,
      noteId: note.id,
      courseId: note.courseId,
      materialId: note.materialId,
      front: note.title,
      back: note.body,
      tag: note.tags?.[0],
    }));
  }
  // Chưa có ghi chú → dùng các đầu điểm yếu nhất làm thẻ ôn tập gợi ý.
  return getLowAssessments(snapshot)
    .slice(0, 6)
    .map((row) => {
      const score = assessmentScore10(row.assessment);
      return {
        id: `weak-${row.assessment.id}`,
        courseId: row.courseId,
        front: `Ôn lại: ${row.assessment.name}`,
        back: `${row.courseName} · điểm hiện tại ${score == null ? '—' : `${score.toFixed(1)}/10`} · trọng số ${row.assessment.weight}%. Xem lại phần này trước khi thi nhé.`,
        tag: 'Điểm yếu',
      };
    });
}

export function getLibraryFreshness(snapshot: Snapshot): LearningLibrary | null {
  return snapshot.library ?? null;
}

/**
 * Gộp lần clone học liệu mới với kho cũ theo từng nguồn: nguồn lỗi/partial
 * giữ dữ liệu tốt gần nhất; file đã tải trước đó không bị xoá khỏi metadata.
 */
export function mergeLearningLibrary(
  previous: LearningLibrary | undefined,
  incoming: LearningLibrary,
): LearningLibrary {
  if (!previous) return incoming;
  const sources = incoming.sync.sources;
  const failed = new Set(incoming.sync.failedCourseIds ?? []);

  let materials = incoming.materials;
  if (sources && !sources.contents) {
    materials = previous.materials;
  } else if (failed.size) {
    const incomingCourseIds = new Set(materials.map((item) => item.courseId));
    const preserved = previous.materials.filter(
      (item) => failed.has(item.courseId) && !incomingCourseIds.has(item.courseId),
    );
    materials = [...preserved, ...materials];
  }
  const previousMaterials = new Map(previous.materials.map((item) => [item.id, item]));
  materials = materials.map((item) => {
    const old = previousMaterials.get(item.id);
    if (!old) return item;
    let next = item;
    if (!item.localPath && old.localPath) {
      next = { ...next, localPath: old.localPath, downloadedAt: old.downloadedAt ?? next.downloadedAt };
    }
    if (next.files?.length && old.files?.length) {
      const oldFiles = old.files;
      next = {
        ...next,
        files: next.files.map((file) => {
          const oldFile =
            (file.url ? oldFiles.find((candidate) => candidate.url === file.url) : undefined) ??
            oldFiles.find((candidate) => candidate.name === file.name);
          return oldFile?.localPath && !file.localPath
            ? { ...file, localPath: oldFile.localPath, sizeBytes: file.sizeBytes ?? oldFile.sizeBytes }
            : file;
        }),
      };
    }
    return next;
  });

  let assignments = sources && !sources.assignments ? previous.assignments : incoming.assignments;
  const previousAssignments = new Map(previous.assignments.map((item) => [item.id, item]));
  assignments = assignments.map((item) => {
    const old = previousAssignments.get(item.id);
    if (!old?.attachments?.length || !item.attachments?.length) return item;
    const oldAttachments = old.attachments;
    return {
      ...item,
      attachments: item.attachments.map((file) => {
        const oldFile =
          (file.url ? oldAttachments.find((candidate) => candidate.url === file.url) : undefined) ??
          oldAttachments.find((candidate) => candidate.name === file.name);
        return oldFile?.localPath && !file.localPath
          ? { ...file, localPath: oldFile.localPath, sizeBytes: file.sizeBytes ?? oldFile.sizeBytes }
          : file;
      }),
    };
  });
  const quizzes = sources && !sources.quizzes ? previous.quizzes : incoming.quizzes;
  const inbox = sources && !sources.forums ? previous.inbox : incoming.inbox;

  return {
    ...incoming,
    materials,
    assignments,
    quizzes,
    inbox,
    sync: {
      ...incoming.sync,
      materials: materials.length,
      assignments: assignments.length,
      quizzes: quizzes.length,
      inbox: inbox.length,
    },
  };
}
