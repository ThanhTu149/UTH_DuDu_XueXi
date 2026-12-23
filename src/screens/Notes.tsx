import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import {
  ArrowRight,
  Bold,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  ExternalLink,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GraduationCap,
  Heading2,
  Italic,
  Layers,
  Link2,
  List,
  NotebookPen,
  Pencil,
  Plus,
  Presentation,
  Save,
  Search,
  Sparkles,
  Trash2,
  Unlink,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import type { LearningNote, LibraryMaterial, Snapshot } from '../types';
import { getLowAssessments } from '../lib/analytics';
import { formatDayMonth, formatTimeVN } from '../lib/date';
import {
  formatFileSize,
  getCourseShortName,
  getMaterialTypeMeta,
  normalizeSearch,
} from '../lib/learning';
import './notes.css';

/* ------------------------------------------------------------------ */
/* Kiểu dữ liệu & hằng số                                              */
/* ------------------------------------------------------------------ */

export interface NotesProps {
  snapshot: Snapshot;
  onUpdateSnapshot: (updater: (previous: Snapshot) => Snapshot) => void;
  notify: (message: string, isError?: boolean) => void;
  onOpenLocal: (relativePath: string) => void;
}

interface NoteDraft {
  title: string;
  body: string;
  courseId: string;
  materialId: string;
  review: boolean;
}

interface FieldErrors {
  title?: string;
  body?: string;
}

interface MarkdownEdit {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

type FormatKind = 'bold' | 'italic' | 'heading' | 'list' | 'link';

const ALL_COURSES = 'all';
const EMPTY_NOTES: LearningNote[] = [];
const EMPTY_MATERIALS: LibraryMaterial[] = [];
const PICKER_LIMIT = 60;
const REMEMBER_LIMIT = 4;

/* ------------------------------------------------------------------ */
/* Tiện ích dữ liệu                                                     */
/* ------------------------------------------------------------------ */

function emptyDraft(courseId = ''): NoteDraft {
  return { title: '', body: '', courseId, materialId: '', review: false };
}

function draftFromNote(note: LearningNote | null | undefined, fallbackCourse = ''): NoteDraft {
  if (!note) return emptyDraft(fallbackCourse);
  return {
    title: note.title ?? '',
    body: note.body ?? '',
    courseId: note.courseId ?? '',
    materialId: note.materialId ?? '',
    review: note.review !== false,
  };
}

function noteUpdatedMs(note: LearningNote): number {
  const time = Date.parse(note.updatedAt ?? '');
  return Number.isNaN(time) ? 0 : time;
}

/** Mới cập nhật trước; ghi chú thiếu/sai thời gian xuống cuối. Không đổi mảng gốc. */
function sortNotes(notes: LearningNote[]): LearningNote[] {
  return [...notes].sort((a, b) => {
    const delta = noteUpdatedMs(b) - noteUpdatedMs(a);
    if (delta !== 0) return delta;
    return (a.title ?? '').localeCompare(b.title ?? '', 'vi');
  });
}

function noteMatchesFilters(
  note: LearningNote,
  searchValue: string,
  courseFilter: string,
  snapshot: Snapshot,
): boolean {
  if (courseFilter !== ALL_COURSES && note.courseId !== courseFilter) return false;
  const query = normalizeSearch(searchValue.trim());
  if (!query) return true;
  const courseLabel = note.courseId ? getCourseShortName(snapshot, note.courseId) : 'chưa gắn môn';
  const haystack = normalizeSearch(
    [note.title ?? '', note.body ?? '', ...(note.tags ?? []), courseLabel].join(' '),
  );
  return haystack.includes(query);
}

function getProfileShortName(snapshot: Snapshot): string {
  const parts = (snapshot.profile?.name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : 'bạn';
}

/** UUID chuẩn; một số môi trường web không có crypto.randomUUID → fallback ổn định. */
function createNoteId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Một số trình duyệt chặn randomUUID ngoài secure context → rơi xuống fallback.
  }
  return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ------------------------------------------------------------------ */
/* Thời gian hiển thị (múi giờ Việt Nam)                                */
/* ------------------------------------------------------------------ */

const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const vnDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: VN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function vnDayKey(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts: Record<string, string> = {};
  for (const part of vnDayFormatter.formatToParts(date)) parts[part.type] = part.value;
  return `${parts.year ?? ''}-${parts.month ?? ''}-${parts.day ?? ''}`;
}

/** "hôm nay, 22:18" · "hôm qua, 22:18" · "21/12, 22:18". */
function formatNoteUpdated(iso: string | undefined, now: Date): string {
  if (!iso) return 'chưa rõ thời gian';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'chưa rõ thời gian';
  const day = vnDayKey(date);
  const today = vnDayKey(now);
  const time = formatTimeVN(date);
  if (day === today) return `hôm nay, ${time}`;
  if (day === vnDayKey(new Date(now.getTime() - 86_400_000))) return `hôm qua, ${time}`;
  if (day.slice(0, 4) === today.slice(0, 4)) return `${formatDayMonth(date)}, ${time}`;
  return `${formatDayMonth(date)}/${day.slice(0, 4)}, ${time}`;
}

/** Nhãn ngắn trong danh sách: "Vừa chỉnh sửa" · "Hôm nay, 22:18" · "Hôm qua" · "21/12". */
function formatNoteListTime(iso: string | undefined, now: Date): string {
  if (!iso) return 'Chưa rõ';
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return 'Chưa rõ';
  const age = now.getTime() - time;
  if (age >= 0 && age < 3_600_000) return 'Vừa chỉnh sửa';
  const date = new Date(time);
  const day = vnDayKey(time);
  const today = vnDayKey(now);
  if (day === today) return `Hôm nay, ${formatTimeVN(date)}`;
  if (day === vnDayKey(new Date(now.getTime() - 86_400_000))) return 'Hôm qua';
  if (day.slice(0, 4) === today.slice(0, 4)) return formatDayMonth(date);
  return `${formatDayMonth(date)}/${day.slice(0, 4)}`;
}

/* ------------------------------------------------------------------ */
/* Định dạng markdown tại vị trí con trỏ                                */
/* ------------------------------------------------------------------ */

function wrapSelection(
  value: string,
  start: number,
  end: number,
  marker: string,
  placeholder: string,
): MarkdownEdit {
  const selected = value.slice(start, end);
  const beforeIdx = start - marker.length;
  const before = beforeIdx >= 0 ? value.slice(beforeIdx, start) : '';
  const after = value.slice(end, end + marker.length);
  const markerIsPartOfBold =
    marker === '*' && (value[beforeIdx - 1] === '*' || value[end + marker.length] === '*');

  if (selected.length >= marker.length * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
    const inner = selected.slice(marker.length, selected.length - marker.length);
    return {
      value: value.slice(0, start) + inner + value.slice(end),
      selectionStart: start,
      selectionEnd: start + inner.length,
    };
  }
  if (before === marker && after === marker && !markerIsPartOfBold) {
    return {
      value: value.slice(0, beforeIdx) + selected + value.slice(end + marker.length),
      selectionStart: beforeIdx,
      selectionEnd: beforeIdx + selected.length,
    };
  }
  const inner = selected || placeholder;
  return {
    value: value.slice(0, start) + marker + inner + marker + value.slice(end),
    selectionStart: start + marker.length,
    selectionEnd: start + marker.length + inner.length,
  };
}

function toggleHeading(value: string, start: number, end: number): MarkdownEdit {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const newlineAfter = value.indexOf('\n', end);
  const lineEnd = newlineAfter === -1 ? value.length : newlineAfter;
  const line = value.slice(lineStart, lineEnd);
  const headingMatch = /^(#{1,6})\s+/.exec(line);

  if (headingMatch) {
    if (headingMatch[0] === '## ') {
      return {
        value: value.slice(0, lineStart) + line.slice(3) + value.slice(lineEnd),
        selectionStart: Math.max(lineStart, start - 3),
        selectionEnd: Math.max(lineStart, end - 3),
      };
    }
    const prefixLength = headingMatch[0].length;
    const next = value.slice(0, lineStart) + '## ' + line.slice(prefixLength) + value.slice(lineEnd);
    const delta = 3 - prefixLength;
    return {
      value: next,
      selectionStart: Math.max(lineStart + 3, start + delta),
      selectionEnd: Math.max(lineStart + 3, end + delta),
    };
  }

  return {
    value: value.slice(0, lineStart) + '## ' + value.slice(lineStart),
    selectionStart: start + 3,
    selectionEnd: end + 3,
  };
}

function toggleList(value: string, start: number, end: number): MarkdownEdit {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const newlineAfter = value.indexOf('\n', end > start ? end - 1 : end);
  const lineEnd = newlineAfter === -1 ? value.length : newlineAfter;
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const contentLines = lines.filter((line) => line.trim().length > 0);

  if (contentLines.length === 0) {
    return {
      value: value.slice(0, lineStart) + '- ' + value.slice(lineStart),
      selectionStart: lineStart + 2,
      selectionEnd: lineStart + 2,
    };
  }

  const allList = contentLines.every((line) => /^\s*[-*]\s+/.test(line));
  const nextLines = lines.map((line) => {
    if (!line.trim()) return line;
    if (allList) return line.replace(/^(\s*)[-*]\s+/, '$1');
    return `- ${line}`;
  });
  const nextBlock = nextLines.join('\n');
  const next = value.slice(0, lineStart) + nextBlock + value.slice(lineEnd);

  if (lines.length === 1) {
    const delta = nextBlock.length - block.length;
    const nextStart = Math.max(lineStart, start + delta);
    return { value: next, selectionStart: nextStart, selectionEnd: Math.max(nextStart, end + delta) };
  }
  return { value: next, selectionStart: lineStart, selectionEnd: lineStart + nextBlock.length };
}

function insertLink(value: string, start: number, end: number): MarkdownEdit {
  const selected = value.slice(start, end);
  const trimmed = selected.trim();
  const looksLikeUrl = /^https?:\/\/\S+$/i.test(trimmed);
  const label = trimmed && !looksLikeUrl ? selected : 'chữ liên kết';
  const url = looksLikeUrl ? trimmed : 'https://';
  const inserted = `[${label}](${url})`;
  const next = value.slice(0, start) + inserted + value.slice(end);
  if (looksLikeUrl) {
    return { value: next, selectionStart: start + 1, selectionEnd: start + 1 + label.length };
  }
  const urlStart = start + label.length + 3;
  return { value: next, selectionStart: urlStart, selectionEnd: urlStart + url.length };
}

/* ------------------------------------------------------------------ */
/* Markdown preview an toàn (dựng React node, không innerHTML)          */
/* ------------------------------------------------------------------ */

function safeHref(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) return trimmed;
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  return null;
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\)|\*[^*\n]+\*|_[^_\n]+_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-t${tokenIndex++}`;
    if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`')) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      if (linkMatch) {
        const href = safeHref(linkMatch[2]);
        nodes.push(
          href ? (
            <a
              key={key}
              href={href}
              target={href.startsWith('#') ? undefined : '_blank'}
              rel={href.startsWith('#') ? undefined : 'noreferrer noopener'}
            >
              {linkMatch[1]}
            </a>
          ) : (
            <span key={key}>{linkMatch[1]}</span>
          ),
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

/** Markdown tối giản: tiêu đề #/##/###, đậm/nghiêng, danh sách, quote, link, code. */
function renderMarkdown(body: string): ReactNode[] {
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let cursor = 0;
  let blockIndex = 0;
  let paragraph: string[] = [];
  const nextKey = (prefix: string) => `${prefix}-${blockIndex++}`;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    const key = nextKey('p');
    blocks.push(
      <p key={key}>
        {paragraph.map((line, index) => (
          <span key={`${key}-l${index}`}>
            {renderInlineMarkdown(line, `${key}-l${index}`)}
            {index < paragraph.length - 1 ? <br /> : null}
          </span>
        ))}
      </p>,
    );
    paragraph = [];
  };

  while (cursor < lines.length) {
    const line = lines[cursor];

    if (!line.trim()) {
      flushParagraph();
      cursor += 1;
      continue;
    }

    if (/^\s*(?:---|\*\*\*|___)\s*$/.test(line)) {
      flushParagraph();
      blocks.push(<hr key={nextKey('hr')} />);
      cursor += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line.trimStart());
    if (heading) {
      flushParagraph();
      const level = heading[1].length;
      const key = nextKey('h');
      const content = renderInlineMarkdown(heading[2], key);
      if (level === 1) {
        blocks.push(
          <h3 key={key} className="notes-md-h1">
            {content}
          </h3>,
        );
      } else if (level === 2) {
        blocks.push(
          <h3 key={key} className="notes-md-h2">
            {content}
          </h3>,
        );
      } else {
        blocks.push(
          <h4 key={key} className="notes-md-h3">
            {content}
          </h4>,
        );
      }
      cursor += 1;
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (cursor < lines.length && /^\s*[-*+]\s+/.test(lines[cursor])) {
        items.push(lines[cursor].replace(/^\s*[-*+]\s+/, ''));
        cursor += 1;
      }
      const key = nextKey('ul');
      blocks.push(
        <ul key={key}>
          {items.map((item, index) => (
            <li key={`${key}-${index}`}>{renderInlineMarkdown(item, `${key}-${index}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (cursor < lines.length && /^\s*\d+[.)]\s+/.test(lines[cursor])) {
        items.push(lines[cursor].replace(/^\s*\d+[.)]\s+/, ''));
        cursor += 1;
      }
      const key = nextKey('ol');
      blocks.push(
        <ol key={key}>
          {items.map((item, index) => (
            <li key={`${key}-${index}`}>{renderInlineMarkdown(item, `${key}-${index}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      flushParagraph();
      const quoteLines: string[] = [];
      while (cursor < lines.length && /^\s*>\s?/.test(lines[cursor])) {
        quoteLines.push(lines[cursor].replace(/^\s*>\s?/, ''));
        cursor += 1;
      }
      const key = nextKey('quote');
      blocks.push(<blockquote key={key}>{renderInlineMarkdown(quoteLines.join(' '), key)}</blockquote>);
      continue;
    }

    paragraph.push(line);
    cursor += 1;
  }

  flushParagraph();
  return blocks;
}

/* ------------------------------------------------------------------ */
/* Icon theo loại học liệu                                              */
/* ------------------------------------------------------------------ */

function MaterialTypeIcon({ material }: { material: LibraryMaterial }) {
  const meta = getMaterialTypeMeta(material);
  const props = { size: 16, strokeWidth: 1.9, 'aria-hidden': true } as const;
  switch (meta.label) {
    case 'Slide':
      return <Presentation {...props} />;
    case 'Bảng':
      return <FileSpreadsheet {...props} />;
    case 'ZIP':
      return <FileArchive {...props} />;
    case 'Video':
      return <Video {...props} />;
    case 'Liên kết':
      return <Link2 {...props} />;
    case 'Sách':
      return <BookOpen {...props} />;
    case 'Thư mục':
      return <FolderOpen {...props} />;
    default:
      return <FileText {...props} />;
  }
}

/* ------------------------------------------------------------------ */
/* Màn Ghi chú                                                         */
/* ------------------------------------------------------------------ */

export function Notes({ snapshot, onUpdateSnapshot, notify, onOpenLocal }: NotesProps) {
  const notes = snapshot.notes ?? EMPTY_NOTES;
  const materials = snapshot.library?.materials ?? EMPTY_MATERIALS;
  const sortedNotes = useMemo(() => sortNotes(notes), [notes]);
  const now = new Date();

  const [selectedId, setSelectedId] = useState<string | null>(() => sortedNotes[0]?.id ?? null);
  const [creating, setCreating] = useState(false);
  const [newNoteBase, setNewNoteBase] = useState('');
  const [draft, setDraft] = useState<NoteDraft>(() => draftFromNote(sortedNotes[0] ?? null));
  const [search, setSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState(ALL_COURSES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [preview, setPreview] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [selectionTick, setSelectionTick] = useState(0);

  const titleRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(null);
  const pickerAnchorRef = useRef<HTMLDivElement | null>(null);

  const activeNote = useMemo(
    () => (selectedId ? notes.find((note) => note.id === selectedId) ?? null : null),
    [notes, selectedId],
  );

  const courseOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const course of snapshot.courses) map.set(course.id, course.shortName || course.name);
    for (const note of notes) {
      if (note.courseId && !map.has(note.courseId)) {
        map.set(note.courseId, getCourseShortName(snapshot, note.courseId));
      }
    }
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [notes, snapshot]);

  const editorCourseOptions = useMemo(() => {
    if (!draft.courseId || courseOptions.some((course) => course.id === draft.courseId)) return courseOptions;
    return [...courseOptions, { id: draft.courseId, name: getCourseShortName(snapshot, draft.courseId) }];
  }, [courseOptions, draft.courseId, snapshot]);

  const visibleNotes = useMemo(
    () => sortedNotes.filter((note) => noteMatchesFilters(note, search, filterCourse, snapshot)),
    [sortedNotes, search, filterCourse, snapshot],
  );

  const isDirty = useMemo(() => {
    if (creating) {
      return (
        draft.title !== '' ||
        draft.body !== '' ||
        draft.courseId !== newNoteBase ||
        draft.materialId !== '' ||
        draft.review
      );
    }
    if (!activeNote) return false;
    return (
      draft.title !== (activeNote.title ?? '') ||
      draft.body !== (activeNote.body ?? '') ||
      draft.courseId !== (activeNote.courseId ?? '') ||
      draft.materialId !== (activeNote.materialId ?? '') ||
      draft.review !== (activeNote.review !== false)
    );
  }, [creating, draft, activeNote, newNoteBase]);

  const reviewNotes = useMemo(() => sortedNotes.filter((note) => note.review !== false), [sortedNotes]);
  const hasPendingReview = creating && draft.review;
  const reviewCount = reviewNotes.length + (hasPendingReview ? 1 : 0);

  const reviewRows = useMemo(() => {
    const rows: Array<{ key: string; title: string; courseName: string; noteId: string | null }> = [];
    if (creating && draft.review) {
      rows.push({
        key: '__draft__',
        title: draft.title.trim() || 'Ghi chú mới',
        courseName: draft.courseId ? getCourseShortName(snapshot, draft.courseId) : 'Chưa gắn môn',
        noteId: null,
      });
    }
    for (const note of reviewNotes) {
      rows.push({
        key: note.id,
        title: note.title.trim() || 'Ghi chú chưa có tiêu đề',
        courseName: note.courseId ? getCourseShortName(snapshot, note.courseId) : 'Chưa gắn môn',
        noteId: note.id,
      });
    }
    return rows.slice(0, REMEMBER_LIMIT);
  }, [creating, draft.review, draft.title, draft.courseId, reviewNotes, snapshot]);

  const linkedMaterial = useMemo(
    () => (draft.materialId ? materials.find((material) => material.id === draft.materialId) ?? null : null),
    [materials, draft.materialId],
  );

  const relatedLow = useMemo(() => {
    const rows = getLowAssessments(snapshot);
    return (draft.courseId ? rows.filter((row) => row.courseId === draft.courseId) : rows).slice(0, 2);
  }, [snapshot, draft.courseId]);

  const pickerMaterials = useMemo(() => {
    const query = normalizeSearch(pickerQuery.trim());
    const selectedCourse = draft.courseId;
    return materials
      .filter((material) => {
        if (!query) return true;
        const haystack = normalizeSearch(
          [
            material.name ?? '',
            material.fileName ?? '',
            material.sectionName ?? '',
            getCourseShortName(snapshot, material.courseId),
          ].join(' '),
        );
        return haystack.includes(query);
      })
      .slice()
      .sort((a, b) => {
        const aCurrent = a.courseId === selectedCourse ? 0 : 1;
        const bCurrent = b.courseId === selectedCourse ? 0 : 1;
        if (aCurrent !== bCurrent) return aCurrent - bCurrent;
        const courseCompare = getCourseShortName(snapshot, a.courseId).localeCompare(
          getCourseShortName(snapshot, b.courseId),
          'vi',
        );
        if (courseCompare !== 0) return courseCompare;
        if (a.sectionOrder !== b.sectionOrder) return a.sectionOrder - b.sectionOrder;
        return (a.name ?? '').localeCompare(b.name ?? '', 'vi');
      });
  }, [materials, pickerQuery, draft.courseId, snapshot]);

  const hasEditor = creating || activeNote !== null;
  const filtersActive = filterCourse !== ALL_COURSES || search.trim().length > 0;
  const shortName = getProfileShortName(snapshot);
  const inReview = draft.review;

  const countLabel =
    notes.length === 0
      ? 'Chưa có ghi chú'
      : filtersActive
        ? `${visibleNotes.length}/${notes.length} ghi chú`
        : `${notes.length} ghi chú${snapshot.source === 'demo' ? ' mẫu' : ''}`;

  const selectedSnippet = useMemo(() => {
    const clean = selectedText.replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    return clean.length > 180 ? `${clean.slice(0, 180).trimEnd()}…` : clean;
  }, [selectedText]);

  /* ---------------------------- Hiệu ứng ---------------------------- */

  // Giữ lựa chọn hợp lệ khi snapshot thay đổi từ bên ngoài (vd. xoá ghi chú ở cửa sổ khác).
  useEffect(() => {
    if (creating) return;
    if (selectedId && notes.some((note) => note.id === selectedId)) return;
    const next = sortedNotes[0] ?? null;
    setSelectedId(next?.id ?? null);
    setDraft(draftFromNote(next));
  }, [creating, notes, selectedId, sortedNotes]);

  // Đặt lại vùng chọn sau khi chèn markdown (textarea vừa được cập nhật giá trị).
  useEffect(() => {
    const pending = pendingSelectionRef.current;
    if (!pending) return;
    pendingSelectionRef.current = null;
    const element = bodyRef.current;
    if (!element) return;
    element.focus();
    element.setSelectionRange(pending.start, pending.end);
  }, [draft.body, preview, selectionTick]);

  // Đóng bảng chọn học liệu khi bấm ra ngoài hoặc Escape.
  useEffect(() => {
    if (!pickerOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (pickerAnchorRef.current && !pickerAnchorRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pickerOpen]);

  /* --------------------------- Hàm thao tác --------------------------- */

  function clearFilters() {
    setSearch('');
    setFilterCourse(ALL_COURSES);
  }

  function openExisting(note: LearningNote) {
    setSelectedId(note.id);
    setCreating(false);
    setNewNoteBase('');
    setDraft(draftFromNote(note));
    setErrors({});
    setSelectedText('');
    setPreview(false);
    setPickerOpen(false);
    setPickerQuery('');
  }

  function handleSelectNote(noteId: string) {
    if (!creating && selectedId === noteId) return;
    const target = notes.find((note) => note.id === noteId);
    if (!target) return;
    if (isDirty && !window.confirm('Bạn có thay đổi chưa lưu trong ghi chú này. Bỏ thay đổi và mở ghi chú khác?')) {
      return;
    }
    openExisting(target);
  }

  function handleNewNote() {
    if (isDirty && !window.confirm('Bạn có thay đổi chưa lưu. Bỏ thay đổi và tạo ghi chú mới?')) return;
    const baseCourse = filterCourse !== ALL_COURSES ? filterCourse : '';
    setSelectedId(null);
    setCreating(true);
    setNewNoteBase(baseCourse);
    setDraft(emptyDraft(baseCourse));
    setErrors({});
    setSelectedText('');
    setPreview(false);
    setPickerOpen(false);
    setPickerQuery('');
    window.setTimeout(() => titleRef.current?.focus(), 0);
  }

  function persistReview(noteId: string, enabled: boolean) {
    onUpdateSnapshot((previous) => ({
      ...previous,
      notes: (previous.notes ?? []).map((note) => (note.id === noteId ? { ...note, review: enabled } : note)),
    }));
  }

  function readSelectedText(): string {
    const element = bodyRef.current;
    if (element) {
      const start = element.selectionStart ?? 0;
      const end = element.selectionEnd ?? 0;
      return end > start ? element.value.slice(start, end) : '';
    }
    return selectedText;
  }

  /** Bật/tắt note.review. Ghi chú đã lưu cập nhật ngay; ghi chú mới chờ "Lưu ghi chú". */
  function handleReviewChange(enabled: boolean, source: 'toggle' | 'card' | 'toolbar') {
    if (!creating && !activeNote) return;
    const fromCard = source !== 'toggle';
    const selection = readSelectedText().trim();

    if (!enabled) {
      setDraft((previous) => ({ ...previous, review: false }));
      if (creating) {
        notify('Đã bỏ ghi chú mới khỏi Ôn nhanh.');
      } else if (activeNote) {
        persistReview(activeNote.id, false);
        notify('Đã bỏ ghi chú khỏi Ôn nhanh.');
      }
      return;
    }

    setDraft((previous) => ({ ...previous, review: true }));

    if (creating) {
      notify(
        selection && fromCard
          ? 'Đã tạo thẻ từ đoạn đã chọn — bấm “Lưu ghi chú” để lưu thẻ.'
          : 'Đã đưa ghi chú mới vào Ôn nhanh — bấm “Lưu ghi chú” để lưu thẻ.',
      );
      return;
    }
    if (!activeNote) return;
    persistReview(activeNote.id, true);
    const baseMessage = fromCard
      ? selection
        ? 'Đã tạo thẻ ghi nhớ từ đoạn đã chọn.'
        : 'Đã tạo thẻ ghi nhớ từ tiêu đề và nội dung ghi chú.'
      : 'Đã đưa ghi chú vào Ôn nhanh.';
    notify(isDirty ? `${baseMessage} Bấm “Lưu ghi chú” để cập nhật nội dung thẻ.` : baseMessage);
  }

  function applyFormat(format: FormatKind) {
    if (preview) return;
    const value = draft.body;
    const element = bodyRef.current;
    const start = element ? element.selectionStart : value.length;
    const end = element ? element.selectionEnd : value.length;
    let edit: MarkdownEdit;

    if (format === 'bold') edit = wrapSelection(value, start, end, '**', 'chữ đậm');
    else if (format === 'italic') edit = wrapSelection(value, start, end, '*', 'chữ nghiêng');
    else if (format === 'heading') edit = toggleHeading(value, start, end);
    else if (format === 'list') edit = toggleList(value, start, end);
    else edit = insertLink(value, start, end);

    setDraft((previous) => ({ ...previous, body: edit.value }));
    setSelectedText(edit.value.slice(edit.selectionStart, edit.selectionEnd));
    pendingSelectionRef.current = { start: edit.selectionStart, end: edit.selectionEnd };
    setSelectionTick((tick) => tick + 1);
    if (errors.body) setErrors((previous) => ({ ...previous, body: undefined }));
  }

  function handleBodyKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      applyFormat('bold');
    } else if (key === 'i') {
      event.preventDefault();
      applyFormat('italic');
    } else if (key === 'k') {
      event.preventDefault();
      applyFormat('link');
    }
  }

  function handleEditorKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      handleSave();
    }
  }

  function handleSave() {
    const title = draft.title.trim();
    const nextErrors: FieldErrors = {};
    if (!title) nextErrors.title = 'Vui lòng nhập tiêu đề ghi chú.';
    if (!draft.body.trim()) nextErrors.body = 'Vui lòng nhập nội dung ghi chú.';
    setErrors(nextErrors);

    if (nextErrors.title || nextErrors.body) {
      notify(nextErrors.title ?? nextErrors.body ?? 'Không thể lưu ghi chú.', true);
      setPreview(false);
      window.setTimeout(() => {
        if (nextErrors.title) titleRef.current?.focus();
        else bodyRef.current?.focus();
      }, 0);
      return;
    }

    if (!creating && !activeNote) {
      notify('Không tìm thấy ghi chú để lưu. Hãy chọn lại ghi chú trong danh sách.', true);
      return;
    }

    const base = creating ? null : activeNote;
    const nowIso = new Date().toISOString();
    let id: string;
    if (base) {
      id = base.id;
    } else {
      id = createNoteId();
      let attempts = 0;
      while (notes.some((note) => note.id === id) && attempts < 5) {
        id = createNoteId();
        attempts += 1;
      }
    }

    const createdAt =
      base?.createdAt && !Number.isNaN(Date.parse(base.createdAt)) ? base.createdAt : nowIso;

    const nextNote: LearningNote = {
      id,
      title,
      body: draft.body,
      ...(draft.courseId ? { courseId: draft.courseId } : {}),
      ...(draft.materialId ? { materialId: draft.materialId } : {}),
      ...(base?.tags?.length ? { tags: [...base.tags] } : {}),
      createdAt,
      updatedAt: nowIso,
      review: draft.review,
    };

    onUpdateSnapshot((previous) => {
      const previousNotes = previous.notes ?? [];
      if (!base) {
        return { ...previous, notes: [nextNote, ...previousNotes.filter((note) => note.id !== nextNote.id)] };
      }
      if (!previousNotes.some((note) => note.id === base.id)) {
        return { ...previous, notes: [...previousNotes, nextNote] };
      }
      return {
        ...previous,
        notes: previousNotes.map((note) => (note.id === base.id ? nextNote : note)),
      };
    });

    setDraft(draftFromNote(nextNote));
    setSelectedId(nextNote.id);
    setCreating(false);
    setNewNoteBase('');
    setErrors({});

    // Ghi chú vừa lưu phải luôn nhìn thấy được, kể cả khi nó không còn khớp bộ lọc/tìm kiếm.
    if (!noteMatchesFilters(nextNote, search, filterCourse, snapshot)) {
      setSearch('');
      setFilterCourse(ALL_COURSES);
    }

    notify(base ? `Đã lưu ghi chú “${title}”.` : `Đã tạo ghi chú “${title}” và lưu trên máy.`);
  }

  function handleDelete() {
    if (creating) {
      if (isDirty && !window.confirm('Bỏ ghi chú mới chưa lưu?')) return;
      let fallback = visibleNotes[0] ?? null;
      if (!fallback && sortedNotes.length > 0) {
        fallback = sortedNotes[0];
        setSearch('');
        setFilterCourse(ALL_COURSES);
      }
      setCreating(false);
      setNewNoteBase('');
      setErrors({});
      setSelectedText('');
      setPreview(false);
      setPickerOpen(false);
      setPickerQuery('');
      setSelectedId(fallback?.id ?? null);
      setDraft(fallback ? draftFromNote(fallback) : emptyDraft());
      if (isDirty) notify('Đã bỏ bản nháp ghi chú.');
      return;
    }

    if (!activeNote) return;
    const label = activeNote.title.trim() || 'chưa có tiêu đề';
    if (!window.confirm(`Xoá ghi chú “${label}”? Hành động này không thể hoàn tác.`)) return;

    const deletedId = activeNote.id;
    const remaining = sortedNotes.filter((note) => note.id !== deletedId);
    const previousVisible = visibleNotes;
    const deletedIndex = previousVisible.findIndex((note) => note.id === deletedId);

    onUpdateSnapshot((previous) => ({
      ...previous,
      notes: (previous.notes ?? []).filter((note) => note.id !== deletedId),
    }));

    const remainingVisible = remaining.filter((note) =>
      noteMatchesFilters(note, search, filterCourse, snapshot),
    );
    let next: LearningNote | null = null;
    if (remainingVisible.length > 0) {
      const index =
        deletedIndex >= 0 ? Math.min(deletedIndex, remainingVisible.length - 1) : 0;
      next = remainingVisible[index];
    } else if (remaining.length > 0) {
      next = remaining[0];
      setSearch('');
      setFilterCourse(ALL_COURSES);
    }

    setCreating(false);
    setNewNoteBase('');
    setErrors({});
    setSelectedText('');
    setPreview(false);
    setPickerOpen(false);
    setPickerQuery('');
    setSelectedId(next?.id ?? null);
    setDraft(next ? draftFromNote(next) : emptyDraft());
    notify(next ? 'Đã xoá ghi chú. Đang mở ghi chú kế tiếp.' : 'Đã xoá ghi chú. Không còn ghi chú nào.');
  }

  function handlePickMaterial(material: LibraryMaterial) {
    setDraft((previous) => ({
      ...previous,
      materialId: material.id,
      courseId: material.courseId || previous.courseId,
    }));
    setPickerOpen(false);
    setPickerQuery('');
    notify(`Đã liên kết “${material.name}” — bấm “Lưu ghi chú” để giữ thay đổi.`);
  }

  function handleUnlinkMaterial() {
    if (!draft.materialId) return;
    setDraft((previous) => ({ ...previous, materialId: '' }));
    setPickerOpen(false);
    setPickerQuery('');
    notify('Đã bỏ liên kết học liệu — bấm “Lưu ghi chú” để giữ thay đổi.');
  }

  function handleOpenLocal(material: LibraryMaterial) {
    if (!material.localPath) {
      notify('Học liệu này chưa có bản local. Hãy đồng bộ học liệu UTH để tải tệp về máy.', true);
      return;
    }
    try {
      onOpenLocal(material.localPath);
    } catch (error) {
      notify(
        `Không mở được bản local: ${error instanceof Error ? error.message : String(error)}`,
        true,
      );
    }
  }

  /* ------------------------------ Render ------------------------------ */

  const linkedMeta = linkedMaterial ? getMaterialTypeMeta(linkedMaterial) : null;

  return (
    <div className="page notes-page">
      <header className="page-heading notes-heading">
        <div>
          <h1>Ghi chú</h1>
          <p>Ghi chú và thẻ nằm trên máy của bạn, liên kết được với học liệu và đầu điểm.</p>
        </div>
        <div className="page-heading-actions">
          <button type="button" className="btn btn-primary notes-new-btn" onClick={handleNewNote}>
            <Plus size={16} aria-hidden="true" /> Ghi chú mới
          </button>
        </div>
      </header>

      <div className="notes-grid">
        {/* ---------------------------- Cột trái ---------------------------- */}
        <aside className="notes-list-panel panel" aria-label="Danh sách ghi chú">
          <div className="notes-list-head">
            <h2 className="notes-list-title">Ghi chú của {shortName}</h2>
            <p className="notes-list-count">{countLabel}</p>
          </div>

          <div className="notes-search" role="search">
            <Search size={15} aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm ghi chú..."
              aria-label="Tìm ghi chú"
            />
            {search && (
              <button
                type="button"
                className="notes-search-clear"
                onClick={() => setSearch('')}
                aria-label="Xoá tìm kiếm ghi chú"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="notes-filter">
            <select
              value={filterCourse}
              onChange={(event) => setFilterCourse(event.target.value)}
              aria-label="Lọc ghi chú theo môn"
            >
              <option value={ALL_COURSES}>Tất cả môn</option>
              {courseOptions.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </div>

          {visibleNotes.length > 0 ? (
            <ul className="notes-list" aria-label="Ghi chú">
              {visibleNotes.map((note) => {
                const isActive = !creating && note.id === selectedId;
                const courseLabel = note.courseId
                  ? getCourseShortName(snapshot, note.courseId)
                  : 'Chưa gắn môn';
                const listTitle =
                  isActive && isDirty
                    ? draft.title.trim() || 'Ghi chú chưa có tiêu đề'
                    : note.title.trim() || 'Ghi chú chưa có tiêu đề';
                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      className={`notes-list-item${isActive ? ' is-selected' : ''}`}
                      onClick={() => handleSelectNote(note.id)}
                      aria-pressed={isActive}
                    >
                      <span className="notes-list-icon" aria-hidden="true">
                        <NotebookPen size={16} />
                      </span>
                      <span className="notes-list-copy">
                        <strong>{listTitle}</strong>
                        <small>
                          {courseLabel} · {formatNoteListTime(note.updatedAt, now)}
                        </small>
                      </span>
                      <ChevronRight size={15} className="notes-list-chevron" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : notes.length === 0 ? (
            <div className="notes-list-empty">
              <span className="notes-list-empty-icon" aria-hidden="true">
                <NotebookPen size={20} />
              </span>
              <strong>Chưa có ghi chú nào</strong>
              <p>Ghi lại điều cần nhớ — mọi thứ nằm trên máy của bạn.</p>
              <button type="button" className="btn btn-primary notes-empty-new" onClick={handleNewNote}>
                <Plus size={15} aria-hidden="true" /> Ghi chú mới
              </button>
            </div>
          ) : (
            <div className="notes-list-empty">
              <span className="notes-list-empty-icon" aria-hidden="true">
                <NotebookPen size={20} />
              </span>
              <strong>Chưa có ghi chú cho bộ lọc</strong>
              <p>Đổi môn hoặc tạo ghi chú mới.</p>
              <button type="button" className="btn btn-ghost notes-clear-filter" onClick={clearFilters}>
                Xoá bộ lọc
              </button>
            </div>
          )}

          {notes.length > 0 && (
            <button type="button" className="btn btn-ghost notes-list-new" onClick={handleNewNote}>
              <Plus size={15} aria-hidden="true" /> Ghi chú mới
            </button>
          )}
        </aside>

        {/* ----------------------------- Giữa ----------------------------- */}
        {creating || activeNote ? (
          <article
            className="notes-editor panel"
            aria-label="Trình soạn ghi chú"
            onKeyDown={handleEditorKeyDown}
          >
            <div className="notes-editor-top">
              <span
                className={`notes-save-badge${
                  creating ? ' is-new' : isDirty ? ' is-dirty' : ''
                }`}
              >
                {creating ? (
                  <Pencil size={12} aria-hidden="true" />
                ) : isDirty ? (
                  <Pencil size={12} aria-hidden="true" />
                ) : (
                  <Check size={12} aria-hidden="true" />
                )}
                {creating ? 'Bản nháp mới' : isDirty ? 'Có thay đổi chưa lưu' : 'Lưu trên máy'}
              </span>
              <span className="notes-updated">
                {creating
                  ? 'Ghi chú mới chưa lưu'
                  : isDirty
                    ? 'Bấm “Lưu ghi chú” để giữ thay đổi'
                    : activeNote
                      ? `Chỉnh sửa ${formatNoteUpdated(activeNote.updatedAt, now)}`
                      : ''}
              </span>
            </div>

            <div className="notes-title-field">
              <input
                ref={titleRef}
                id="notes-title-input"
                className={`notes-title-input${errors.title ? ' is-invalid' : ''}`}
                type="text"
                value={draft.title}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((previous) => ({ ...previous, title: value }));
                  if (errors.title) setErrors((previous) => ({ ...previous, title: undefined }));
                }}
                placeholder="Tiêu đề ghi chú..."
                aria-label="Tiêu đề ghi chú"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'notes-title-error' : undefined}
                autoComplete="off"
              />
              {errors.title && (
                <p id="notes-title-error" className="notes-field-error" role="alert">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="notes-editor-meta">
              <label className="notes-course-field">
                <span className="notes-field-label">Môn học</span>
                <span className="notes-course-select">
                  <select
                    value={draft.courseId}
                    onChange={(event) => {
                      const value = event.target.value;
                      setDraft((previous) => ({ ...previous, courseId: value }));
                    }}
                    aria-label="Môn học của ghi chú"
                  >
                    <option value="">Chưa gắn môn</option>
                    {editorCourseOptions.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={13} aria-hidden="true" />
                </span>
              </label>
              {linkedMaterial?.sectionName && (
                <span className="notes-section-hint">
                  <BookOpen size={12} aria-hidden="true" />
                  <span>{linkedMaterial.sectionName}</span>
                </span>
              )}
            </div>

            <div className="notes-toolbar" role="toolbar" aria-label="Định dạng ghi chú">
              <div className="notes-tool-group">
                <button
                  type="button"
                  className="notes-tool"
                  title="In đậm (Ctrl+B)"
                  aria-label="In đậm"
                  disabled={preview}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat('bold')}
                >
                  <Bold size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="notes-tool"
                  title="In nghiêng (Ctrl+I)"
                  aria-label="In nghiêng"
                  disabled={preview}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat('italic')}
                >
                  <Italic size={14} aria-hidden="true" />
                </button>
                <span className="notes-tool-sep" aria-hidden="true" />
                <button
                  type="button"
                  className="notes-tool"
                  title="Tiêu đề mục (H2)"
                  aria-label="Tiêu đề mục H2"
                  disabled={preview}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat('heading')}
                >
                  <Heading2 size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="notes-tool notes-tool-labeled"
                  title="Chèn gạch đầu dòng"
                  aria-label="Danh sách gạch đầu dòng"
                  disabled={preview}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat('list')}
                >
                  <List size={14} aria-hidden="true" /> Danh sách
                </button>
                <button
                  type="button"
                  className="notes-tool notes-tool-labeled"
                  title="Chèn liên kết markdown (Ctrl+K)"
                  aria-label="Chèn liên kết"
                  disabled={preview}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat('link')}
                >
                  <Link2 size={14} aria-hidden="true" /> Liên kết
                </button>
                <button
                  type="button"
                  className={`notes-tool notes-tool-labeled notes-tool-card${inReview ? ' is-active' : ''}`}
                  title={
                    inReview
                      ? 'Bỏ ghi chú khỏi Ôn nhanh'
                      : 'Tạo thẻ ôn từ đoạn đang chọn, hoặc từ tiêu đề và nội dung'
                  }
                  aria-label={inReview ? 'Bỏ thẻ ôn khỏi Ôn nhanh' : 'Tạo thẻ ôn'}
                  aria-pressed={inReview}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleReviewChange(!inReview, 'toolbar')}
                >
                  <Layers size={14} aria-hidden="true" /> Thẻ ôn
                </button>
              </div>

              <div className="notes-mode-toggle" role="group" aria-label="Chế độ soạn ghi chú">
                <button
                  type="button"
                  className={`notes-mode-btn${preview ? '' : ' is-active'}`}
                  aria-pressed={!preview}
                  onClick={() => setPreview(false)}
                >
                  <Pencil size={12} aria-hidden="true" /> Soạn
                </button>
                <button
                  type="button"
                  className={`notes-mode-btn${preview ? ' is-active' : ''}`}
                  aria-pressed={preview}
                  onClick={() => setPreview(true)}
                >
                  <Eye size={12} aria-hidden="true" /> Xem trước
                </button>
              </div>
            </div>

            {preview ? (
              draft.body.trim() ? (
                <div className="notes-preview" aria-label="Xem trước ghi chú">
                  {renderMarkdown(draft.body)}
                </div>
              ) : (
                <div className="notes-preview notes-preview-empty" aria-label="Xem trước ghi chú">
                  <FileText size={22} aria-hidden="true" />
                  <span>Chưa có nội dung để xem trước. Quay lại “Soạn” để bắt đầu viết.</span>
                </div>
              )
            ) : (
              <textarea
                ref={bodyRef}
                id="notes-body-input"
                className={`notes-body-input${errors.body ? ' is-invalid' : ''}`}
                value={draft.body}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((previous) => ({ ...previous, body: value }));
                  setSelectedText('');
                  if (errors.body) setErrors((previous) => ({ ...previous, body: undefined }));
                }}
                onSelect={(event) => {
                  const element = event.currentTarget;
                  setSelectedText(element.value.slice(element.selectionStart, element.selectionEnd));
                }}
                onKeyDown={handleBodyKeyDown}
                placeholder={'Bắt đầu gõ ghi chú...\nDùng **đậm**, ## tiêu đề, - danh sách, [liên kết](https://...).'}
                aria-label="Nội dung ghi chú"
                aria-invalid={Boolean(errors.body)}
                aria-describedby={errors.body ? 'notes-body-error' : undefined}
              />
            )}
            {errors.body && (
              <p id="notes-body-error" className="notes-field-error" role="alert">
                {errors.body}
              </p>
            )}

            {selectedSnippet && (
              <div className="notes-selection-callout">
                <Sparkles size={16} aria-hidden="true" />
                <div>
                  <strong>Vùng chọn để tạo thẻ</strong>
                  <span>Đoạn đã chọn: “{selectedSnippet}”</span>
                </div>
              </div>
            )}

            <div className="notes-editor-actions">
              <button
                type="button"
                className="btn btn-primary notes-card-btn"
                onClick={() => handleReviewChange(!inReview, 'card')}
                aria-pressed={inReview}
                title={
                  inReview
                    ? 'Bỏ thẻ ghi nhớ của ghi chú này'
                    : 'Dùng đoạn đang bôi đen để tạo thẻ; nếu chưa chọn đoạn sẽ dùng tiêu đề và nội dung'
                }
              >
                {inReview ? (
                  <Layers size={15} aria-hidden="true" />
                ) : (
                  <Sparkles size={15} aria-hidden="true" />
                )}
                {inReview ? 'Bỏ thẻ khỏi Ôn nhanh' : 'Tạo thẻ từ đoạn chọn'}
              </button>
              <button
                type="button"
                className={`btn btn-ghost notes-save-btn${isDirty ? ' is-dirty' : ''}`}
                onClick={handleSave}
                title="Lưu ghi chú trên máy (Ctrl+S)"
              >
                <Save size={15} aria-hidden="true" /> Lưu ghi chú
              </button>
              <button
                type="button"
                className="btn notes-delete-btn"
                onClick={handleDelete}
                title="Xoá ghi chú này"
              >
                <Trash2 size={14} aria-hidden="true" /> Xoá
              </button>
            </div>

            <section className="notes-remember" aria-labelledby="notes-remember-title">
              <div className="notes-remember-head">
                <div>
                  <h3 id="notes-remember-title">Thẻ ghi nhớ · {reviewCount}</h3>
                  <p>Thẻ được tạo từ ghi chú đã bật Ôn nhanh.</p>
                </div>
                <label
                  className="notes-switch"
                  title="Bật để ghi chú đang mở trở thành thẻ ghi nhớ trong Ôn tập & Quiz"
                >
                  <input
                    type="checkbox"
                    checked={inReview}
                    onChange={(event) => handleReviewChange(event.target.checked, 'toggle')}
                  />
                  <span className="notes-switch-track" aria-hidden="true">
                    <span className="notes-switch-thumb" />
                  </span>
                  <span className="notes-switch-text">Đưa vào Ôn nhanh</span>
                </label>
              </div>

              {reviewRows.length > 0 ? (
                <ul className="notes-remember-list">
                  {reviewRows.map((row) => (
                    <li
                      key={row.key}
                      className={`notes-remember-row${
                        row.noteId && !creating && row.noteId === selectedId ? ' is-active' : ''
                      }`}
                    >
                      {row.noteId ? (
                        <button
                          type="button"
                          className="notes-remember-main"
                          onClick={() => handleSelectNote(row.noteId as string)}
                        >
                          <span className="notes-remember-icon" aria-hidden="true">
                            <GraduationCap size={17} />
                          </span>
                          <span className="notes-remember-copy">
                            <strong>{row.title}</strong>
                            <small>
                              {row.courseName} · Cần ôn lại
                            </small>
                          </span>
                        </button>
                      ) : (
                        <div className="notes-remember-main notes-remember-main-static">
                          <span className="notes-remember-icon" aria-hidden="true">
                            <GraduationCap size={17} />
                          </span>
                          <span className="notes-remember-copy">
                            <strong>{row.title}</strong>
                            <small>
                              {row.courseName} · Chưa lưu
                            </small>
                          </span>
                        </div>
                      )}
                      {row.noteId ? (
                        <a
                          href="#/review"
                          className="notes-remember-chip"
                          title="Mở thẻ trong Ôn tập & Quiz"
                        >
                          Mở thẻ <ChevronRight size={13} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="notes-remember-chip notes-remember-chip-muted">Lưu để mở</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="notes-remember-empty">
                  Chưa có thẻ ghi nhớ nào. Bật “Đưa vào Ôn nhanh” hoặc bôi đen một đoạn rồi bấm “Tạo thẻ
                  từ đoạn chọn”.
                </p>
              )}

              {reviewCount > 0 && (
                <div className="notes-remember-foot">
                  <span>
                    {reviewCount > REMEMBER_LIMIT
                      ? `Hiển thị ${reviewRows.length}/${reviewCount} thẻ`
                      : `${reviewCount} thẻ sẵn sàng trong Ôn tập & Quiz`}
                  </span>
                  <a href="#/review" className="notes-remember-link">
                    Luyện thẻ <ArrowRight size={13} aria-hidden="true" />
                  </a>
                </div>
              )}
            </section>
          </article>
        ) : notes.length === 0 ? (
          <section className="notes-empty panel" aria-labelledby="notes-empty-title">
            <span className="notes-empty-icon" aria-hidden="true">
              <NotebookPen size={30} />
            </span>
            <h2 id="notes-empty-title">Chưa có ghi chú nào</h2>
            <p>
              Ghi lại điều cần nhớ khi đọc học liệu. Ghi chú nằm trên máy, liên kết được với học liệu và
              có thể biến thành thẻ ôn nhanh.
            </p>
            <button type="button" className="btn btn-primary notes-empty-new" onClick={handleNewNote}>
              <Plus size={16} aria-hidden="true" /> Ghi chú mới
            </button>
            <ul className="notes-empty-points">
              <li>
                <BookOpen size={15} aria-hidden="true" /> Liên kết học liệu để mở đúng ngữ cảnh
              </li>
              <li>
                <Layers size={15} aria-hidden="true" /> Bật Ôn nhanh để tạo thẻ ghi nhớ
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Lưu trên máy — soạn được cả khi offline
              </li>
            </ul>
          </section>
        ) : (
          <section className="notes-empty panel" aria-label="Chưa chọn ghi chú">
            <span className="notes-empty-icon" aria-hidden="true">
              <NotebookPen size={30} />
            </span>
            <h2>Chọn một ghi chú</h2>
            <p>Chọn ghi chú ở danh sách bên trái hoặc tạo ghi chú mới để bắt đầu soạn.</p>
            <button type="button" className="btn btn-primary notes-empty-new" onClick={handleNewNote}>
              <Plus size={16} aria-hidden="true" /> Ghi chú mới
            </button>
          </section>
        )}

        {/* ---------------------------- Cột phải ---------------------------- */}
        <aside className="notes-side panel" aria-label="Học liệu liên kết">
          <header className="notes-side-head">
            <h2>Học liệu liên kết</h2>
            <p>Bối cảnh khi soạn</p>
          </header>

          <div className="notes-side-body">
            {!hasEditor ? (
              <div className="notes-material-empty">
                <span className="notes-material-empty-icon" aria-hidden="true">
                  <BookOpen size={22} />
                </span>
                <strong>Chưa có ghi chú nào đang mở</strong>
                <p>Tạo ghi chú mới rồi liên kết học liệu để giữ ngữ cảnh khi ôn lại.</p>
              </div>
            ) : (
              <div className="notes-picker-anchor" ref={pickerAnchorRef}>
                {linkedMaterial && linkedMeta ? (
                  <>
                    <div className={`notes-material-card notes-tone-${linkedMeta.tone}`}>
                      <span className="notes-material-icon" aria-hidden="true">
                        <MaterialTypeIcon material={linkedMaterial} />
                      </span>
                      <strong className="notes-material-name">{linkedMaterial.name}</strong>
                      <span className="notes-material-course">
                        {getCourseShortName(snapshot, linkedMaterial.courseId)}
                      </span>
                      <span className="notes-material-meta">
                        {linkedMeta.label} · {formatFileSize(linkedMaterial.sizeBytes)}
                      </span>
                      {linkedMaterial.localPath && (
                        <span className="notes-material-local">
                          <Check size={11} aria-hidden="true" /> Có bản local
                        </span>
                      )}
                    </div>

                    <div className="notes-material-actions">
                      <button
                        type="button"
                        className="btn btn-primary notes-material-open"
                        onClick={() => handleOpenLocal(linkedMaterial)}
                        disabled={!linkedMaterial.localPath}
                        title={
                          linkedMaterial.localPath
                            ? 'Mở tệp đã lưu trên máy'
                            : 'Chưa có bản local — đồng bộ học liệu UTH để tải tệp'
                        }
                      >
                        <FileText size={15} aria-hidden="true" /> Mở bản local
                      </button>
                      {!linkedMaterial.localPath && (
                        <p className="notes-material-nolocal">
                          <WifiOff size={13} aria-hidden="true" />
                          <span>
                            Chưa có bản local. <a href="#/sync">Đồng bộ học liệu UTH</a> để tải tệp về
                            máy.
                          </span>
                        </p>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost notes-material-change"
                        onClick={() => setPickerOpen((open) => !open)}
                        aria-expanded={pickerOpen}
                        aria-controls="notes-material-picker"
                      >
                        <Link2 size={15} aria-hidden="true" />{' '}
                        {pickerOpen ? 'Đóng danh sách' : 'Đổi học liệu liên kết'}
                      </button>
                      <div className="notes-material-links">
                        <a href="#/materials" className="notes-material-link">
                          <ExternalLink size={13} aria-hidden="true" /> Xem trong Học liệu
                        </a>
                        <button
                          type="button"
                          className="notes-material-link notes-material-unlink"
                          onClick={handleUnlinkMaterial}
                        >
                          <Unlink size={13} aria-hidden="true" /> Bỏ liên kết
                        </button>
                      </div>
                    </div>
                  </>
                ) : draft.materialId ? (
                  <>
                    <div className="notes-material-missing">
                      <span className="notes-material-empty-icon" aria-hidden="true">
                        <FileText size={22} />
                      </span>
                      <strong>Học liệu liên kết không còn trong kho</strong>
                      <p>
                        Ghi chú vẫn giữ liên kết <code>{draft.materialId}</code>. Chọn học liệu khác
                        hoặc bỏ liên kết nếu tài liệu đã bị thay thế.
                      </p>
                    </div>
                    <div className="notes-material-actions">
                      <button
                        type="button"
                        className="btn btn-ghost notes-material-change"
                        onClick={() => setPickerOpen((open) => !open)}
                        aria-expanded={pickerOpen}
                        aria-controls="notes-material-picker"
                      >
                        <Link2 size={15} aria-hidden="true" />{' '}
                        {pickerOpen ? 'Đóng danh sách' : 'Chọn học liệu khác'}
                      </button>
                      <div className="notes-material-links">
                        <a href="#/materials" className="notes-material-link">
                          <ExternalLink size={13} aria-hidden="true" /> Xem trong Học liệu
                        </a>
                        <button
                          type="button"
                          className="notes-material-link notes-material-unlink"
                          onClick={handleUnlinkMaterial}
                        >
                          <Unlink size={13} aria-hidden="true" /> Bỏ liên kết
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="notes-material-empty">
                    <span className="notes-material-empty-icon" aria-hidden="true">
                      <BookOpen size={22} />
                    </span>
                    <strong>Chưa liên kết học liệu</strong>
                    <p>Chọn tài liệu đang đọc để ghi chú luôn có ngữ cảnh khi mở lại.</p>
                    <button
                      type="button"
                      className="btn btn-primary notes-material-empty-btn"
                      onClick={() => setPickerOpen((open) => !open)}
                      aria-expanded={pickerOpen}
                      aria-controls="notes-material-picker"
                    >
                      <BookOpen size={15} aria-hidden="true" />{' '}
                      {materials.length > 0 ? 'Chọn học liệu' : 'Xem kho học liệu'}
                    </button>
                    {materials.length === 0 && (
                      <p className="notes-material-nolocal">
                        <WifiOff size={13} aria-hidden="true" />
                        <span>
                          Kho học liệu đang trống. <a href="#/materials">Mở Thư viện học liệu</a> để
                          đồng bộ UTH.
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {pickerOpen && (
                  <div
                    className="notes-picker"
                    id="notes-material-picker"
                    role="dialog"
                    aria-label="Chọn học liệu liên kết"
                  >
                    <div className="notes-picker-head">
                      <strong>Chọn học liệu</strong>
                      <button
                        type="button"
                        className="notes-picker-close"
                        onClick={() => setPickerOpen(false)}
                        aria-label="Đóng danh sách học liệu"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="notes-picker-search">
                      <Search size={14} aria-hidden="true" />
                      <input
                        type="text"
                        value={pickerQuery}
                        onChange={(event) => setPickerQuery(event.target.value)}
                        placeholder="Tìm theo tên, môn hoặc chương..."
                        aria-label="Tìm học liệu để liên kết"
                        autoFocus
                      />
                      {pickerQuery && (
                        <button
                          type="button"
                          className="notes-picker-clear"
                          onClick={() => setPickerQuery('')}
                          aria-label="Xoá tìm kiếm học liệu"
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {materials.length === 0 ? (
                      <div className="notes-picker-empty">
                        <strong>Chưa có học liệu trong kho</strong>
                        <p>
                          Đồng bộ học liệu UTH trước, rồi quay lại đây để liên kết tài liệu với ghi
                          chú.
                        </p>
                        <a href="#/materials" className="notes-picker-library">
                          <BookOpen size={13} aria-hidden="true" /> Mở Thư viện học liệu
                        </a>
                      </div>
                    ) : pickerMaterials.length === 0 ? (
                      <div className="notes-picker-empty">
                        <strong>Không tìm thấy học liệu phù hợp</strong>
                        <p>Thử từ khoá khác hoặc xem toàn bộ Thư viện học liệu.</p>
                        <button
                          type="button"
                          className="notes-picker-reset"
                          onClick={() => setPickerQuery('')}
                        >
                          Xoá tìm kiếm
                        </button>
                      </div>
                    ) : (
                      <div className="notes-picker-list" role="group" aria-label="Danh sách học liệu">
                        {pickerMaterials.slice(0, PICKER_LIMIT).map((material) => {
                          const meta = getMaterialTypeMeta(material);
                          const selected = draft.materialId === material.id;
                          const sameCourse = Boolean(draft.courseId) && material.courseId === draft.courseId;
                          return (
                            <button
                              key={material.id}
                              type="button"
                              className={`notes-picker-option${selected ? ' is-selected' : ''}${
                                sameCourse ? ' is-current-course' : ''
                              }`}
                              onClick={() => handlePickMaterial(material)}
                              aria-pressed={selected}
                            >
                              <span
                                className={`notes-type-icon notes-tone-${meta.tone}`}
                                aria-hidden="true"
                              >
                                <MaterialTypeIcon material={material} />
                              </span>
                              <span className="notes-picker-option-copy">
                                <strong>{material.name}</strong>
                                <small>
                                  {getCourseShortName(snapshot, material.courseId)} · {meta.label}
                                  {material.sizeBytes ? ` · ${formatFileSize(material.sizeBytes)}` : ''}
                                </small>
                              </span>
                              {selected && <Check size={15} aria-hidden="true" />}
                            </button>
                          );
                        })}
                        {pickerMaterials.length > PICKER_LIMIT && (
                          <p className="notes-picker-more">
                            Còn {pickerMaterials.length - PICKER_LIMIT} học liệu khác — gõ từ khoá để
                            lọc thêm.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="notes-picker-foot">
                      <span>
                        {materials.length > 0
                          ? `${pickerMaterials.length}/${materials.length} học liệu`
                          : 'Chưa có học liệu'}
                      </span>
                      <a href="#/materials" className="notes-picker-library">
                        <BookOpen size={13} aria-hidden="true" /> Xem trong Học liệu
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="notes-side-extra">
            <div className="notes-offline-note">
              <WifiOff size={16} aria-hidden="true" />
              <div>
                <strong>Soạn khi offline</strong>
                <span>Ghi chú vẫn lưu trên máy.</span>
              </div>
            </div>

            {hasEditor && (
              <div className="notes-related">
                <h3>Liên kết khác</h3>
                {relatedLow.length > 0 ? (
                  <ul className="notes-related-list">
                    {relatedLow.map((row) => (
                      <li key={`${row.courseId}-${row.assessment.id}`}>
                        <a
                          href="#/grades"
                          className="notes-related-link"
                          title={`Xem ${row.assessment.name} trong Bảng điểm`}
                        >
                          <span>
                            {!draft.courseId ? `${row.courseName} · ` : ''}
                            {row.assessment.name} · {row.score10.toFixed(1)}/10
                          </span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="notes-related-empty">
                    {draft.courseId
                      ? 'Không có đầu điểm thấp trong môn này.'
                      : 'Chưa có đầu điểm thấp nào cần chú ý.'}
                  </p>
                )}
                <a href="#/grades" className="notes-related-all">
                  Xem bảng điểm &amp; radar <ArrowRight size={13} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
