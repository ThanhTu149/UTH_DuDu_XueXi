import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock3,
  ExternalLink,
  FileText,
  FolderOpen,
  Info,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  X,
} from 'lucide-react';
import { cx } from '../components/ui';
import { formatDayMonth, formatDue, formatTimeVN } from '../lib/date';
import {
  assignmentStatusMeta,
  formatFileSize,
  getCourseShortName,
  isAssignmentOverdue,
  normalizeSearch,
} from '../lib/learning';
import type { CourseTone, LibraryAssignment, LibraryAttachment, Snapshot } from '../types';
import './assignments.css';

/** Checklist cá nhân — tách khỏi snapshot để đồng bộ UTH không ghi đè. */
const CHECKS_STORAGE_KEY = 'dudu.assignmentChecks.v1';

const EMPTY_ASSIGNMENTS: LibraryAssignment[] = [];
const EMPTY_ATTACHMENTS: LibraryAttachment[] = [];

const DEFAULT_CHECK_TEXTS = [
  'Đọc kỹ yêu cầu bài tập',
  'Chuẩn bị tệp và kiểm tra tên tệp',
  'Xác nhận trạng thái trên UTH',
] as const;

const CHECK_SAVE_ERROR =
  'Không lưu được checklist trên máy. Kiểm tra quyền lưu trữ của trình duyệt rồi thử lại.';

const NAME_COLLATOR = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });

type AssignmentTab = 'all' | 'need' | 'overdue' | 'submitted' | 'graded';
type AssignmentSort = 'due' | 'due-desc' | 'name';
type AssignmentStatusMeta = ReturnType<typeof assignmentStatusMeta>;

const STATUS_TABS: ReadonlyArray<{ value: AssignmentTab; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'need', label: 'Cần nộp' },
  { value: 'overdue', label: 'Quá hạn' },
  { value: 'submitted', label: 'Đã nộp' },
  { value: 'graded', label: 'Đã chấm' },
];

const SORT_OPTIONS: ReadonlyArray<{ value: AssignmentSort; label: string }> = [
  { value: 'due', label: 'Hạn gần nhất' },
  { value: 'due-desc', label: 'Hạn xa nhất' },
  { value: 'name', label: 'Tên A–Z' },
];

interface AssignmentCheckItem {
  text: string;
  done: boolean;
}

type AssignmentCheckMap = Record<string, AssignmentCheckItem[]>;

interface AssignmentRow {
  assignment: LibraryAssignment;
  courseName: string;
  courseTone: CourseTone;
  meta: AssignmentStatusMeta;
  overdue: boolean;
  group: Exclude<AssignmentTab, 'all'>;
  searchText: string;
}

export interface AssignmentsProps {
  snapshot: Snapshot;
  initialCourseId?: string;
  onUpdateSnapshot: (updater: (previous: Snapshot) => Snapshot) => void;
  notify: (message: string, isError?: boolean) => void;
  onOpenLocal: (relativePath: string) => void;
  onLearningSync: () => void;
  learningSyncing: boolean;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function createDefaultChecks(): AssignmentCheckItem[] {
  return DEFAULT_CHECK_TEXTS.map((text) => ({ text, done: false }));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readStoredChecks(): AssignmentCheckMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHECKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return {};

    const result: AssignmentCheckMap = {};
    for (const [assignmentId, value] of Object.entries(parsed)) {
      if (!Array.isArray(value)) continue;
      const items: AssignmentCheckItem[] = [];
      for (const entry of value) {
        if (!isPlainObject(entry)) continue;
        const text = typeof entry.text === 'string' ? entry.text.trim() : '';
        if (!text) continue;
        items.push({ text, done: entry.done === true });
      }
      result[assignmentId] = items;
    }
    return result;
  } catch {
    return {};
  }
}

function writeStoredChecks(map: AssignmentCheckMap): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(CHECKS_STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

function formatScore(value: number): string {
  return String(value).replace('.', ',');
}

function attachmentTypeLabel(attachment: LibraryAttachment): string {
  const name = attachment.name.toLowerCase();
  const extension = name.includes('.') ? name.split('.').pop() ?? '' : '';
  if (extension === 'pdf' || attachment.mimeType === 'application/pdf') return 'PDF';
  if (extension === 'ppt' || extension === 'pptx') return 'Slide';
  if (extension === 'doc' || extension === 'docx') return 'Word';
  if (extension === 'xls' || extension === 'xlsx' || extension === 'csv') return 'Bảng tính';
  if (extension === 'zip' || extension === 'rar' || extension === '7z') return 'Tệp nén';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg'].includes(extension)) return 'Hình ảnh';
  if (['mp4', 'mov', 'webm', 'avi', 'mkv'].includes(extension)) return 'Video';
  if (extension) return extension.toUpperCase();
  if (attachment.mimeType?.startsWith('image/')) return 'Hình ảnh';
  if (attachment.mimeType?.startsWith('video/')) return 'Video';
  if (attachment.mimeType?.startsWith('audio/')) return 'Âm thanh';
  return 'Tệp';
}

/** Chỉ cho phép link http(s) hoặc đường dẫn tương đối — tránh dán URL lạ từ dữ liệu đồng bộ. */
function isOpenableUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/');
}

/** Môn · hạn/trạng thái — phần chữ phụ dưới tên bài tập trong danh sách. */
function rowMetaText(row: AssignmentRow, now: Date): string {
  const { assignment } = row;
  if (assignment.status === 'submitted') {
    if (assignment.submittedAt) {
      return `Đã nộp ${formatDayMonth(assignment.submittedAt)} · ${formatTimeVN(assignment.submittedAt)}`;
    }
    return 'Đã nộp · chờ chấm';
  }
  if (assignment.status === 'graded') {
    if (assignment.grade != null) {
      const max = assignment.maxGrade;
      return `Điểm ${formatScore(assignment.grade)}${max != null && max > 0 ? `/${formatScore(max)}` : ''}`;
    }
    return 'Đã chấm · chưa có điểm';
  }
  if (assignment.dueAt) return formatDue(assignment.dueAt, now);
  return 'Chưa có hạn';
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export function Assignments({
  snapshot,
  initialCourseId,
  onUpdateSnapshot,
  notify,
  onOpenLocal,
  onLearningSync,
  learningSyncing,
}: AssignmentsProps) {
  // Màn này chỉ ghi checklist cục bộ (localStorage); snapshot do UTH đồng bộ nên không cần sửa.
  void onUpdateSnapshot;

  const [now, setNow] = useState<Date>(() => new Date());
  const [query, setQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState<string>(() => initialCourseId || 'all');
  const [statusFilter, setStatusFilter] = useState<AssignmentTab>('all');
  const [sortBy, setSortBy] = useState<AssignmentSort>('due');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checks, setChecks] = useState<AssignmentCheckMap>(() => readStoredChecks());
  const detailRef = useRef<HTMLElement | null>(null);

  // Cập nhật "bây giờ" theo phút để trạng thái quá hạn và formatDue không bị đóng băng.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Deep link #/assignments/:courseId — mỗi lần đổi route, lọc theo môn và chọn bài đầu tiên.
  // Khi quay lại #/assignments (không còn courseId) thì trả bộ lọc môn về "Tất cả môn".
  useEffect(() => {
    setCourseFilter(initialCourseId || 'all');
    setSelectedId(null);
  }, [initialCourseId]);

  const library = snapshot.library;
  const assignments = library?.assignments ?? EMPTY_ASSIGNMENTS;
  const hasAssignments = assignments.length > 0;
  const queryText = query.trim();
  const normalizedQuery = useMemo(() => normalizeSearch(queryText), [queryText]);

  const courseOptions = useMemo(() => {
    const options: Array<{ id: string; label: string }> = [];
    const seen = new Set<string>();
    for (const course of snapshot.courses) {
      seen.add(course.id);
      options.push({ id: course.id, label: course.shortName || course.name });
    }
    for (const assignment of assignments) {
      if (seen.has(assignment.courseId)) continue;
      seen.add(assignment.courseId);
      options.push({ id: assignment.courseId, label: getCourseShortName(snapshot, assignment.courseId) });
    }
    return options;
  }, [assignments, snapshot]);

  // Nếu initialCourseId không còn tồn tại (dữ liệu đổi), quay về "Tất cả môn" thay vì kẹt ở danh sách rỗng.
  const effectiveCourseFilter = useMemo(
    () => (courseFilter !== 'all' && !courseOptions.some((option) => option.id === courseFilter) ? 'all' : courseFilter),
    [courseFilter, courseOptions],
  );

  const rows = useMemo<AssignmentRow[]>(() => {
    const courseById = new Map(snapshot.courses.map((course) => [course.id, course]));
    return assignments.map((assignment) => {
      const course = courseById.get(assignment.courseId);
      const overdue = isAssignmentOverdue(assignment, now);
      const meta = assignmentStatusMeta(assignment, now);
      const group: AssignmentRow['group'] = overdue
        ? 'overdue'
        : assignment.status === 'submitted'
          ? 'submitted'
          : assignment.status === 'graded'
            ? 'graded'
            : 'need';
      const searchText = normalizeSearch(
        [
          assignment.name,
          assignment.description ?? '',
          assignment.sectionName ?? '',
          meta.label,
          assignment.courseId,
          course?.name ?? '',
          course?.shortName ?? '',
          course?.code ?? '',
          ...(assignment.attachments ?? []).map((attachment) => attachment.name),
        ].join(' '),
      );
      return {
        assignment,
        courseName: getCourseShortName(snapshot, assignment.courseId),
        courseTone: course?.tone ?? 'indigo',
        meta,
        overdue,
        group,
        searchText,
      };
    });
  }, [assignments, now, snapshot]);

  // Search + môn áp dụng trước; số đếm trên tab phản ánh phạm vi đang xem.
  const scopedRows = useMemo(
    () =>
      rows.filter((row) => {
        if (effectiveCourseFilter !== 'all' && row.assignment.courseId !== effectiveCourseFilter) return false;
        if (normalizedQuery && !row.searchText.includes(normalizedQuery)) return false;
        return true;
      }),
    [effectiveCourseFilter, normalizedQuery, rows],
  );

  const counts = useMemo<Record<AssignmentTab, number>>(() => {
    const next: Record<AssignmentTab, number> = {
      all: scopedRows.length,
      need: 0,
      overdue: 0,
      submitted: 0,
      graded: 0,
    };
    for (const row of scopedRows) next[row.group] += 1;
    return next;
  }, [scopedRows]);

  const visibleRows = useMemo(() => {
    const filtered = statusFilter === 'all' ? scopedRows : scopedRows.filter((row) => row.group === statusFilter);
    const dueMs = (row: AssignmentRow): number | null => {
      if (!row.assignment.dueAt) return null;
      const value = Date.parse(row.assignment.dueAt);
      return Number.isFinite(value) ? value : null;
    };
    // Hạn gần nhất: việc còn phải làm lên trước (quá hạn vẫn trong nhóm này), rồi mới tới đã nộp / đã chấm.
    const priority = (row: AssignmentRow): number => (row.group === 'submitted' ? 1 : row.group === 'graded' ? 2 : 0);

    return [...filtered].sort((first, second) => {
      if (sortBy === 'name') {
        const byName = NAME_COLLATOR.compare(first.assignment.name, second.assignment.name);
        return byName !== 0 ? byName : first.assignment.id.localeCompare(second.assignment.id);
      }

      const byPriority = priority(first) - priority(second);
      if (byPriority !== 0) return byPriority;

      const firstDue = dueMs(first);
      const secondDue = dueMs(second);
      if (firstDue !== null && secondDue !== null && firstDue !== secondDue) {
        return sortBy === 'due-desc' ? secondDue - firstDue : firstDue - secondDue;
      }
      if (firstDue === null && secondDue !== null) return 1;
      if (firstDue !== null && secondDue === null) return -1;

      const byName = NAME_COLLATOR.compare(first.assignment.name, second.assignment.name);
      if (byName !== 0) return byName;
      return first.assignment.id.localeCompare(second.assignment.id);
    });
  }, [scopedRows, sortBy, statusFilter]);

  const selectedRow = useMemo(
    () => visibleRows.find((row) => row.assignment.id === selectedId) ?? visibleRows[0] ?? null,
    [selectedId, visibleRows],
  );
  const activeAssignment = selectedRow?.assignment ?? null;
  const activeId = activeAssignment?.id ?? null;

  const activeCourse = useMemo(
    () =>
      activeAssignment
        ? snapshot.courses.find((course) => course.id === activeAssignment.courseId) ?? null
        : null,
    [activeAssignment, snapshot.courses],
  );

  // Trọng số (và điểm dự phòng khi assignment đã chấm nhưng thiếu grade) lấy từ đầu điểm cùng tên.
  const assessmentMatch = useMemo(() => {
    if (!activeAssignment || !activeCourse) return null;
    const targetName = normalizeSearch(activeAssignment.name).replace(/\s+/g, ' ').trim();
    return (
      activeCourse.assessments.find(
        (assessment) => normalizeSearch(assessment.name).replace(/\s+/g, ' ').trim() === targetName,
      ) ?? null
    );
  }, [activeAssignment, activeCourse]);

  const activeGrade = useMemo(() => {
    if (!activeAssignment) return null;
    if (activeAssignment.grade != null) return activeAssignment.grade;
    if (activeAssignment.status === 'graded') return assessmentMatch?.score ?? null;
    return null;
  }, [activeAssignment, assessmentMatch]);

  const activeMaxGrade = activeAssignment?.maxGrade ?? assessmentMatch?.maxScore ?? null;
  const attachments = useMemo(() => activeAssignment?.attachments ?? EMPTY_ATTACHMENTS, [activeAssignment]);
  const hasDemoAttachmentNote =
    snapshot.source === 'demo' && attachments.some((attachment) => !attachment.localPath?.trim());

  /* --- Checklist riêng trên máy ------------------------------------ */

  const checklist = useMemo<AssignmentCheckItem[]>(() => {
    if (!activeId) return [];
    if (Object.prototype.hasOwnProperty.call(checks, activeId)) return checks[activeId];
    return createDefaultChecks();
  }, [activeId, checks]);

  const doneCount = useMemo(
    () => checklist.reduce((count, item) => count + (item.done ? 1 : 0), 0),
    [checklist],
  );
  const checklistComplete = checklist.length > 0 && doneCount === checklist.length;
  const progressPercent = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

  // Seed 3 gợi ý khi bài tập được mở lần đầu (chưa có khóa trong localStorage).
  useEffect(() => {
    if (!activeId) return;
    if (Object.prototype.hasOwnProperty.call(checks, activeId)) return;
    const next: AssignmentCheckMap = { ...checks, [activeId]: createDefaultChecks() };
    setChecks(next);
    if (!writeStoredChecks(next)) notify(CHECK_SAVE_ERROR, true);
  }, [activeId, checks, notify]);

  // Khi đổi bài, đưa phần chi tiết về đầu (tránh giữ vị trí cuộn của bài trước).
  useEffect(() => {
    detailRef.current?.scrollTo?.({ top: 0, behavior: 'auto' });
  }, [activeId]);

  const handleSelect = useCallback((assignmentId: string) => {
    setSelectedId(assignmentId);
    // Ở bố cục 1 cột, chi tiết nằm dưới danh sách — đưa người dùng tới đó sau khi chọn.
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 1100px)').matches
    ) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    }
  }, []);

  const handleClearFilters = useCallback(() => {
    setQuery('');
    setCourseFilter('all');
    setStatusFilter('all');
    setSortBy('due');
    setSelectedId(null);
  }, []);

  const handleToggleCheck = useCallback(
    (index: number) => {
      if (!activeId || !activeAssignment) return;
      const current = checklist;
      if (!current[index]) return;
      const nextItems = current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, done: !item.done } : { ...item },
      );
      const nextMap: AssignmentCheckMap = { ...checks, [activeId]: nextItems };
      setChecks(nextMap);
      if (!writeStoredChecks(nextMap)) {
        notify(CHECK_SAVE_ERROR, true);
        return;
      }
      if (nextItems.every((item) => item.done)) {
        notify(`Đã hoàn tất checklist cho “${activeAssignment.name}”. Trạng thái nộp trên UTH không thay đổi.`);
      }
    },
    [activeAssignment, activeId, checklist, checks, notify],
  );

  const handleMarkAllDone = useCallback(() => {
    if (!activeId || !activeAssignment || checklist.length === 0 || checklistComplete) return;
    const nextItems = checklist.map((item) => ({ ...item, done: true }));
    const nextMap: AssignmentCheckMap = { ...checks, [activeId]: nextItems };
    setChecks(nextMap);
    if (!writeStoredChecks(nextMap)) {
      notify(CHECK_SAVE_ERROR, true);
      return;
    }
    notify(`Đã đánh dấu xong checklist cho “${activeAssignment.name}”. Trạng thái nộp trên UTH không thay đổi.`);
  }, [activeAssignment, activeId, checklist, checklistComplete, checks, notify]);

  const handleRestoreDefaults = useCallback(() => {
    if (!activeId) return;
    const nextMap: AssignmentCheckMap = { ...checks, [activeId]: createDefaultChecks() };
    setChecks(nextMap);
    if (!writeStoredChecks(nextMap)) {
      notify(CHECK_SAVE_ERROR, true);
      return;
    }
    notify('Đã khôi phục 3 gợi ý checklist mặc định.');
  }, [activeId, checks, notify]);

  /* --- Giá trị hiển thị của chi tiết ------------------------------ */

  const hasUrl = isOpenableUrl(activeAssignment?.url);
  const assignmentUrl = activeAssignment?.url?.trim() ?? '';

  const dueValue = activeAssignment?.dueAt
    ? `${formatDayMonth(activeAssignment.dueAt)} · ${formatTimeVN(activeAssignment.dueAt)}`
    : 'Chưa có hạn';
  const dueHint = activeAssignment?.dueAt ? formatDue(activeAssignment.dueAt, now) : 'Chưa có hạn trên UTH';

  const weightValue = assessmentMatch ? `${formatScore(assessmentMatch.weight)}%` : '—';
  const weightHint = assessmentMatch ? 'Bảng điểm môn' : 'Chưa có đầu điểm';

  const gradeValue =
    activeGrade != null
      ? `${formatScore(activeGrade)}${activeMaxGrade != null && activeMaxGrade > 0 ? `/${formatScore(activeMaxGrade)}` : ''}`
      : activeAssignment?.status === 'submitted'
        ? 'Chờ chấm'
        : 'Chưa có điểm';

  let gradeHint = 'Chưa có điểm từ UTH';
  if (activeGrade != null) {
    gradeHint = activeMaxGrade != null ? `Thang ${formatScore(activeMaxGrade)} điểm` : 'Đã có điểm';
  } else if (activeAssignment?.status === 'submitted') {
    gradeHint = activeAssignment.submittedAt
      ? `Nộp lúc ${formatTimeVN(activeAssignment.submittedAt)} · ${formatDayMonth(activeAssignment.submittedAt)}`
      : 'Đã nộp trên UTH';
  } else if (activeAssignment?.status === 'graded') {
    gradeHint = 'Đã chấm trên UTH';
  }

  const uthHint = (() => {
    if (!activeAssignment) return '';
    if (!hasUrl) return 'Bài tập này chưa có liên kết trên UTH. Checklist bên trên vẫn được lưu riêng trên máy bạn.';
    if (selectedRow?.overdue) {
      return 'Hạn nộp đã qua trên UTH. Kiểm tra trạng thái nộp hoặc liên hệ giảng viên nếu bạn đã nộp.';
    }
    if (activeAssignment.status === 'submitted') {
      return activeAssignment.submittedAt
        ? `Bạn đã nộp lúc ${formatTimeVN(activeAssignment.submittedAt)} · ${formatDayMonth(activeAssignment.submittedAt)}. Trạng thái này lấy từ UTH.`
        : 'Bài đã được ghi nhận nộp trên UTH. Checklist bên trên chỉ là ghi chú cá nhân.';
    }
    if (activeAssignment.status === 'graded') {
      return 'Bài đã được chấm trên UTH. Checklist bên trên chỉ là ghi chú cá nhân.';
    }
    if (activeAssignment.status === 'draft') {
      return 'Bài đang ở trạng thái bản nháp trên UTH — hãy hoàn tất và nộp trước hạn.';
    }
    return 'Checklist theo dõi việc của riêng bạn. Trạng thái nộp luôn cập nhật từ UTH.';
  })();

  const syncNote = useMemo(() => {
    const parts: string[] = [];
    if (snapshot.source === 'demo') parts.push('Dữ liệu minh hoạ');
    const sync = library?.sync;
    if (sync?.partial) parts.push('Đồng bộ một phần');
    const at = sync?.at ?? library?.syncedAt;
    if (at) parts.push(`Cập nhật ${formatDayMonth(at)} · ${formatTimeVN(at)}`);
    else parts.push('Đã lưu trên máy');
    if (sync?.errors?.length) parts.push(`${sync.errors.length} lỗi`);
    return parts.join(' · ');
  }, [library, snapshot.source]);

  const syncErrorTitle = library?.sync?.errors?.length ? library.sync.errors.join('\n') : undefined;
  const hasSyncIssue = Boolean(library?.sync?.partial || library?.sync?.errors?.length);

  return (
    <div className="page assignments-page">
      <header className="assignments-header">
        <div className="assignments-header-copy">
          <h1 className="assignments-title">Bài tập &amp; hạn nộp</h1>
          <p className="assignments-subtitle">
            Theo dõi hạn, xác nhận nộp và điểm của tất cả môn trong học kỳ.
          </p>
        </div>
        <a className="assignments-calendar-link" href="#/calendar">
          <CalendarDays size={16} aria-hidden="true" />
          Mở lịch
        </a>
      </header>

      {!hasAssignments ? (
        <section className="assignments-empty" aria-labelledby="assignments-empty-title">
          <span className="assignments-empty-icon" aria-hidden="true">
            <ClipboardList size={28} strokeWidth={1.7} />
          </span>
          <h2 id="assignments-empty-title">Chưa có bài tập nào trong kho học liệu</h2>
          <p className="assignments-empty-copy">
            Đồng bộ học liệu UTH để lấy danh sách bài tập, hạn nộp và trạng thái nộp của tất cả môn trong học kỳ.
          </p>
          <div className="assignments-empty-actions">
            <button
              type="button"
              className="assignments-btn assignments-btn-primary"
              onClick={onLearningSync}
              disabled={learningSyncing}
              aria-busy={learningSyncing}
            >
              <RefreshCw
                size={15}
                className={learningSyncing ? 'assignments-spin' : undefined}
                aria-hidden="true"
              />
              {learningSyncing ? 'Đang đồng bộ học liệu UTH…' : 'Đồng bộ học liệu UTH'}
            </button>
            <a className="assignments-text-link" href="#/sync">
              Mở Trung tâm đồng bộ
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
          <p className="assignments-empty-foot">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Dữ liệu học liệu được lưu trên máy bạn. Checklist riêng không gửi lên UTH.</span>
          </p>
        </section>
      ) : (
        <>
          <section className="assignments-filters" aria-label="Tìm, lọc và sắp xếp bài tập">
            <div className="assignments-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm bài tập..."
                aria-label="Tìm bài tập theo tên, môn học, mô tả hoặc tệp đính kèm"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
              />
              {query ? (
                <button
                  type="button"
                  className="assignments-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="assignments-select-wrap">
              <select
                className="assignments-select"
                value={effectiveCourseFilter}
                onChange={(event) => setCourseFilter(event.target.value)}
                aria-label="Lọc theo môn học"
              >
                <option value="all">Tất cả môn</option>
                {courseOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>

            <div className="assignments-select-wrap assignments-select-sort">
              <select
                className="assignments-select"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as AssignmentSort)}
                aria-label="Sắp xếp bài tập"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>

            <div className="assignments-tabs" role="tablist" aria-label="Lọc bài tập theo trạng thái">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    id={`assignments-tab-${tab.value}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="assignments-results"
                    aria-label={`${tab.label}: ${counts[tab.value]} bài tập`}
                    className={cx('assignments-tab', active && 'assignments-tab-active')}
                    onClick={() => setStatusFilter(tab.value)}
                  >
                    {tab.label}
                    <span className="assignments-tab-sep" aria-hidden="true">
                      ·
                    </span>
                    <span className="assignments-tab-count" aria-hidden="true">
                      {counts[tab.value]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div
            id="assignments-results"
            className="assignments-results"
            role="tabpanel"
            aria-labelledby={`assignments-tab-${statusFilter}`}
          >
            <p className="assignments-sr-only" role="status" aria-live="polite">
              {visibleRows.length === 0
                ? 'Không có bài tập phù hợp với bộ lọc hiện tại.'
                : `${visibleRows.length} bài tập phù hợp với bộ lọc hiện tại.`}
            </p>

            {selectedRow && activeAssignment ? (
              <div className="assignments-layout">
                <section className="assignments-list-panel" aria-labelledby="assignments-list-title">
                  <header className="assignments-list-head">
                    <div>
                      <h2 className="assignments-list-title" id="assignments-list-title">
                        Danh sách bài tập
                      </h2>
                      <p className="assignments-list-sub">Ưu tiên bài còn hạn · dữ liệu lưu gọn trên máy bạn</p>
                    </div>
                  </header>

                  <div className="assignments-list">
                    {visibleRows.map((row) => {
                      const rowActive = row.assignment.id === activeAssignment.id;
                      return (
                        <button
                          key={row.assignment.id}
                          type="button"
                          className={cx('assignments-row', rowActive && 'assignments-row-active')}
                          onClick={() => handleSelect(row.assignment.id)}
                          aria-pressed={rowActive}
                          aria-controls="assignments-detail"
                        >
                          <span className="assignments-row-icon" aria-hidden="true">
                            <ClipboardList size={17} strokeWidth={1.9} />
                          </span>
                          <span className="assignments-row-main">
                            <span className="assignments-row-title">{row.assignment.name}</span>
                            <span className="assignments-row-meta">
                              <span className="assignments-row-course">{row.courseName}</span>
                              <span className="assignments-row-sep" aria-hidden="true">
                                ·
                              </span>
                              <span
                                className={cx(
                                  'assignments-row-due',
                                  row.overdue && 'assignments-row-due-overdue',
                                )}
                              >
                                {rowMetaText(row, now)}
                              </span>
                            </span>
                          </span>
                          <span className={cx('assignments-status', `assignments-status-${row.meta.tone}`)}>
                            {row.meta.label}
                          </span>
                          <ChevronRight size={16} className="assignments-row-chevron" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  <footer className="assignments-list-foot">
                    <span
                      className="assignments-sync-note"
                      title={syncErrorTitle}
                      aria-label={syncNote}
                    >
                      <span
                        className={cx('assignments-sync-dot', hasSyncIssue && 'assignments-sync-dot-warn')}
                        aria-hidden="true"
                      />
                      {syncNote}
                    </span>
                    <button
                      type="button"
                      className="assignments-sync-button"
                      onClick={onLearningSync}
                      disabled={learningSyncing}
                      aria-busy={learningSyncing}
                    >
                      <RefreshCw
                        size={13}
                        className={learningSyncing ? 'assignments-spin' : undefined}
                        aria-hidden="true"
                      />
                      {learningSyncing ? 'Đang đồng bộ…' : 'Đồng bộ lại'}
                    </button>
                  </footer>
                </section>

                <article
                  className="assignments-detail"
                  id="assignments-detail"
                  ref={detailRef}
                  aria-labelledby="assignments-detail-title"
                >
                  <div className="assignments-detail-top">
                    <span
                      className={cx(
                        'assignments-status',
                        'assignments-status-lg',
                        `assignments-status-${selectedRow.meta.tone}`,
                      )}
                    >
                      {selectedRow.meta.label}
                    </span>
                  </div>

                  <h2 className="assignments-detail-title" id="assignments-detail-title">
                    {activeAssignment.name}
                  </h2>

                  <p className="assignments-detail-course">
                    <span
                      className={cx('assignments-course-dot', `assignments-tone-${selectedRow.courseTone}`)}
                      aria-hidden="true"
                    />
                    <span
                      className="assignments-detail-course-name"
                      title={activeCourse?.name ?? selectedRow.courseName}
                    >
                      {selectedRow.courseName}
                    </span>
                    {activeAssignment.sectionName ? (
                      <>
                        <span className="assignments-detail-sep" aria-hidden="true">
                          ·
                        </span>
                        <span className="assignments-detail-section">{activeAssignment.sectionName}</span>
                      </>
                    ) : null}
                  </p>

                  <dl className="assignments-meta">
                    <div
                      className={cx(
                        'assignments-meta-card',
                        'assignments-meta-due',
                        selectedRow.overdue && 'assignments-meta-due-overdue',
                      )}
                    >
                      <dt>Hạn nộp</dt>
                      <dd>
                        <span className="assignments-meta-value">{dueValue}</span>
                        <span className="assignments-meta-hint">{dueHint}</span>
                      </dd>
                    </div>
                    <div className="assignments-meta-card">
                      <dt>Trọng số</dt>
                      <dd>
                        <span className="assignments-meta-value">{weightValue}</span>
                        <span className="assignments-meta-hint">{weightHint}</span>
                      </dd>
                    </div>
                    <div className="assignments-meta-card">
                      <dt>Điểm</dt>
                      <dd>
                        <span className="assignments-meta-value">{gradeValue}</span>
                        <span className="assignments-meta-hint">{gradeHint}</span>
                      </dd>
                    </div>
                  </dl>

                  <section className="assignments-section" aria-labelledby="assignments-description-title">
                    <h3 className="assignments-section-title" id="assignments-description-title">
                      Mô tả bài tập
                    </h3>
                    {activeAssignment.description?.trim() ? (
                      <p className="assignments-description">{activeAssignment.description.trim()}</p>
                    ) : (
                      <p className="assignments-description assignments-description-empty">
                        Bài tập này chưa có mô tả trên UTH.
                      </p>
                    )}
                  </section>

                  <section className="assignments-section" aria-labelledby="assignments-attachments-title">
                    <div className="assignments-section-head">
                      <h3 className="assignments-section-title" id="assignments-attachments-title">
                        Tệp đính kèm
                      </h3>
                      {attachments.length > 0 ? (
                        <span className="assignments-section-count" aria-label={`${attachments.length} tệp đính kèm`}>
                          {attachments.length}
                        </span>
                      ) : null}
                    </div>

                    {attachments.length === 0 ? (
                      <div className="assignments-attachment-empty">
                        <FileText size={15} aria-hidden="true" />
                        <span>Bài tập này không có tệp đính kèm.</span>
                      </div>
                    ) : (
                      <ul className="assignments-attachments">
                        {attachments.map((attachment, index) => {
                          const localPath = attachment.localPath?.trim();
                          const hasLocal = Boolean(localPath);
                          const stateLabel = hasLocal
                            ? 'Có bản local'
                            : snapshot.source === 'demo'
                              ? 'Tệp minh hoạ'
                              : 'Trên UTH';
                          const sizeLabel = attachment.sizeBytes ? formatFileSize(attachment.sizeBytes) : null;
                          const metaParts = [attachmentTypeLabel(attachment), sizeLabel, stateLabel]
                            .filter(Boolean)
                            .join(' · ');
                          return (
                            <li key={`${attachment.name}-${index}`} className="assignments-attachment">
                              <span className="assignments-attachment-icon" aria-hidden="true">
                                <FileText size={16} strokeWidth={1.8} />
                              </span>
                              <span className="assignments-attachment-main">
                                <span className="assignments-attachment-name">{attachment.name}</span>
                                <span className="assignments-attachment-meta">{metaParts}</span>
                              </span>
                              {hasLocal && localPath ? (
                                <button
                                  type="button"
                                  className="assignments-attachment-open"
                                  onClick={() => onOpenLocal(localPath)}
                                  aria-label={`Mở bản local của ${attachment.name}`}
                                >
                                  <FolderOpen size={13} aria-hidden="true" />
                                  Mở local
                                </button>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {hasDemoAttachmentNote ? (
                      <p className="assignments-inline-note">
                        <Info size={13} aria-hidden="true" />
                        <span>Tệp minh hoạ — đồng bộ UTH để tải bản local</span>
                      </p>
                    ) : null}
                  </section>

                  <section className="assignments-section" aria-labelledby="assignments-checklist-title">
                    <div className="assignments-section-head">
                      <div>
                        <h3 className="assignments-section-title" id="assignments-checklist-title">
                          Checklist riêng trên máy
                        </h3>
                        <p className="assignments-section-sub">
                          Chỉ lưu trong trình duyệt này — không gửi lên UTH.
                        </p>
                      </div>
                      <span className="assignments-check-count" aria-live="polite">
                        {doneCount}/{checklist.length} mục
                      </span>
                    </div>

                    {checklist.length > 0 ? (
                      <>
                        <div
                          className="assignments-progress"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={checklist.length}
                          aria-valuenow={doneCount}
                          aria-valuetext={`${doneCount} trên ${checklist.length} mục`}
                          aria-label="Tiến độ checklist"
                        >
                          <span className="assignments-progress-fill" style={{ width: `${progressPercent}%` }} />
                        </div>

                        <div className="assignments-checklist">
                          {checklist.map((item, index) => (
                            <label
                              key={`${activeAssignment.id}-${index}`}
                              className={cx('assignments-check-item', item.done && 'assignments-check-item-done')}
                            >
                              <input
                                type="checkbox"
                                checked={item.done}
                                onChange={() => handleToggleCheck(index)}
                              />
                              <span className="assignments-check-box" aria-hidden="true">
                                {item.done ? <Check size={12} strokeWidth={3.2} /> : null}
                              </span>
                              <span className="assignments-check-text">{item.text}</span>
                            </label>
                          ))}
                        </div>

                        <div className="assignments-check-foot">
                          {checklistComplete ? (
                            <span className="assignments-check-done">
                              <CheckCircle2 size={13} aria-hidden="true" />
                              Đã xong checklist
                            </span>
                          ) : (
                            <span className="assignments-check-hint">Tick từng mục khi bạn làm xong.</span>
                          )}
                          {!checklistComplete ? (
                            <button type="button" className="assignments-check-all" onClick={handleMarkAllDone}>
                              <CheckCheck size={14} aria-hidden="true" />
                              Đánh dấu đã xong
                            </button>
                          ) : null}
                        </div>
                      </>
                    ) : (
                      <div className="assignments-checklist-empty">
                        <p>Checklist của bài tập này đang trống.</p>
                        <button type="button" className="assignments-text-button" onClick={handleRestoreDefaults}>
                          Dùng lại 3 gợi ý mặc định
                        </button>
                      </div>
                    )}
                  </section>

                  <section className="assignments-uth" aria-labelledby="assignments-uth-title">
                    <h3 className="assignments-uth-title" id="assignments-uth-title">
                      <span
                        className={cx('assignments-uth-dot', `assignments-uth-dot-${selectedRow.meta.tone}`)}
                        aria-hidden="true"
                      />
                      Trạng thái UTH · {selectedRow.meta.label}
                    </h3>
                    <p className="assignments-uth-hint">{uthHint}</p>

                    <div className="assignments-uth-actions">
                      {hasUrl ? (
                        <a
                          className="assignments-btn assignments-btn-primary"
                          href={assignmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Mở bài nộp trên UTH
                          <ExternalLink size={15} aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="assignments-btn assignments-btn-primary"
                          disabled
                          aria-disabled="true"
                          title="Bài tập chưa có liên kết trên UTH"
                        >
                          Mở bài nộp trên UTH
                          <ExternalLink size={15} aria-hidden="true" />
                        </button>
                      )}
                      <a className="assignments-btn assignments-btn-secondary" href="#/tonight">
                        <Clock3 size={15} aria-hidden="true" />
                        Thêm vào Tối nay
                      </a>
                    </div>

                    {!hasUrl ? (
                      <p className="assignments-uth-missing">
                        <Info size={12} aria-hidden="true" />
                        <span>Chưa có liên kết bài nộp trên UTH cho bài tập này.</span>
                      </p>
                    ) : null}
                  </section>
                </article>
              </div>
            ) : (
              <section className="assignments-empty assignments-empty-filter" aria-labelledby="assignments-empty-filter-title">
                <span className="assignments-empty-icon" aria-hidden="true">
                  <SearchX size={28} strokeWidth={1.7} />
                </span>
                <h2 id="assignments-empty-filter-title">Không tìm thấy bài tập phù hợp</h2>
                <p className="assignments-empty-copy">
                  Thử từ khóa khác hoặc xóa bộ lọc để xem lại toàn bộ bài tập.
                </p>
                <div className="assignments-empty-actions">
                  <button type="button" className="assignments-btn assignments-btn-primary" onClick={handleClearFilters}>
                    <RotateCcw size={15} aria-hidden="true" />
                    Xóa bộ lọc
                  </button>
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
