import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  CloudDownload,
  ExternalLink,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDriveDownload,
  LibraryBig,
  Link2,
  Presentation,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import type { LibraryMaterial, LearningSyncProgress, Snapshot } from '../types';
import {
  formatFileSize,
  getCourseShortName,
  getLibraryCounts,
  getMaterialTypeMeta,
  getNotesForMaterial,
  groupMaterialsBySection,
  normalizeSearch,
} from '../lib/learning';
import { formatDayMonth, formatTimeVN } from '../lib/date';
import './materials.css';

/* ------------------------------------------------------------------ */
/* Kiểu dữ liệu & hằng số                                              */
/* ------------------------------------------------------------------ */

export interface MaterialsProps {
  snapshot: Snapshot;
  initialCourseId?: string;
  onUpdateSnapshot: (updater: (previous: Snapshot) => Snapshot) => void;
  notify: (message: string, isError?: boolean) => void;
  onLearningSync: () => void;
  learningSyncing: boolean;
  learningProgress?: LearningSyncProgress | null;
  onOpenLocal: (relativePath: string) => void;
}

type SortKey = 'recent' | 'name' | 'course';
type ReadFilter = 'all' | 'unread' | 'read' | 'bookmarked';
type OriginTone = 'local' | 'demo' | 'uth';

interface OriginMeta {
  label: string;
  tone: OriginTone;
}

const PAGE_SIZE = 8;
const ALL_COURSES = 'all';
const ALL_TYPES = 'all';
const ALL_READ: ReadFilter = 'all';
const DEFAULT_SORT: SortKey = 'recent';

/** Thứ tự ưu tiên hiển thị của các loại học liệu trong bộ lọc. */
const TYPE_ORDER = ['PDF', 'Slide', 'Word', 'Bảng', 'ZIP', 'Video', 'Liên kết', 'Trang', 'Sách', 'Thư mục', 'Tài liệu', 'Khác'];

/* ------------------------------------------------------------------ */
/* Tiện ích hiển thị                                                    */
/* ------------------------------------------------------------------ */

const fullDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

function formatFullDate(value?: string): string {
  if (!value) return '';
  const time = Date.parse(value);
  if (Number.isNaN(time)) return '';
  return fullDateFormatter.format(time);
}

function formatShortDate(value?: string): string {
  if (!value) return '';
  const time = Date.parse(value);
  if (Number.isNaN(time)) return '';
  return formatDayMonth(new Date(time));
}

function formatSyncStamp(value?: string): string {
  if (!value) return '';
  const time = Date.parse(value);
  if (Number.isNaN(time)) return '';
  return `${formatTimeVN(new Date(time))} · ${formatFullDate(value)}`;
}

function materialDate(material: LibraryMaterial): string | undefined {
  return material.modifiedAt || material.downloadedAt;
}

function getOrigin(snapshot: Snapshot, material: LibraryMaterial): OriginMeta {
  if (material.localPath) return { label: 'Có bản local', tone: 'local' };
  if (snapshot.source === 'demo') return { label: 'Bản minh hoạ', tone: 'demo' };
  return { label: 'Trên UTH', tone: 'uth' };
}

function buildRowMeta(snapshot: Snapshot, material: LibraryMaterial): string {
  const meta = getMaterialTypeMeta(material);
  const origin = getOrigin(snapshot, material);
  const parts: string[] = [meta.label];
  if (material.sizeBytes && material.sizeBytes > 0) parts.push(formatFileSize(material.sizeBytes));
  const date = formatShortDate(materialDate(material));
  if (date) parts.push(date);
  parts.push(origin.label);
  return parts.join(' · ');
}

function noteSnippet(body: string, maxLength = 120): string {
  const clean = (body ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}…`;
}

function materialSectionKey(material: LibraryMaterial): string {
  return `${material.courseId}::${material.sectionId ?? material.sectionName ?? material.sectionOrder}`;
}

function resolveInitialCourse(snapshot: Snapshot, initialCourseId?: string): string {
  if (!initialCourseId) return ALL_COURSES;
  if (snapshot.courses.some((course) => course.id === initialCourseId)) return initialCourseId;
  if ((snapshot.library?.materials ?? []).some((material) => material.courseId === initialCourseId)) return initialCourseId;
  return ALL_COURSES;
}

/* ------------------------------------------------------------------ */
/* Icon theo loại học liệu                                              */
/* ------------------------------------------------------------------ */

function MaterialTypeIcon({ label, size = 19 }: { label: string; size?: number }) {
  switch (label) {
    case 'Slide':
      return <Presentation size={size} aria-hidden="true" />;
    case 'Bảng':
      return <FileSpreadsheet size={size} aria-hidden="true" />;
    case 'ZIP':
      return <FileArchive size={size} aria-hidden="true" />;
    case 'Video':
      return <Video size={size} aria-hidden="true" />;
    case 'Liên kết':
      return <Link2 size={size} aria-hidden="true" />;
    case 'Trang':
    case 'Sách':
      return <BookOpen size={size} aria-hidden="true" />;
    case 'Thư mục':
      return <FolderOpen size={size} aria-hidden="true" />;
    case 'PDF':
    case 'Word':
    default:
      return <FileText size={size} aria-hidden="true" />;
  }
}

/* ------------------------------------------------------------------ */
/* Panel Chi tiết học liệu                                              */
/* ------------------------------------------------------------------ */

interface DetailPanelProps {
  snapshot: Snapshot;
  material: LibraryMaterial | null;
  detailRef: RefObject<HTMLElement | null>;
  onToggleRead: (material: LibraryMaterial) => void;
  onToggleBookmark: (material: LibraryMaterial) => void;
  onOpenLocal: (relativePath: string) => void;
}

function DetailPanel({ snapshot, material, detailRef, onToggleRead, onToggleBookmark, onOpenLocal }: DetailPanelProps) {
  if (!material) {
    return (
      <aside id="materials-detail-panel" ref={detailRef} className="panel materials-detail" aria-label="Chi tiết học liệu">
        <div className="materials-detail-head">
          <h2 className="materials-detail-title">Chi tiết học liệu</h2>
          <p className="materials-detail-sub">Chọn một học liệu để xem thông tin</p>
        </div>
        <div className="materials-detail-placeholder">
          <span className="materials-detail-placeholder-icon" aria-hidden="true">
            <BookOpen size={26} />
          </span>
          <strong>Chưa chọn học liệu nào</strong>
          <p>Bấm vào một dòng trong danh sách để xem mô tả, ghi chú, mở bản local hoặc đánh dấu đã đọc.</p>
        </div>
      </aside>
    );
  }

  const meta = getMaterialTypeMeta(material);
  const origin = getOrigin(snapshot, material);
  const isRead = Boolean(snapshot.libraryMarks?.read?.[material.id]);
  const isBookmarked = Boolean(snapshot.libraryMarks?.bookmarks?.[material.id]);
  const localPath = material.localPath;
  const linkHref = material.url || material.externalUrl;
  const linkLabel = material.url ? 'Mở trên UTH' : 'Mở liên kết';
  const courseName = getCourseShortName(snapshot, material.courseId);
  const sectionName = material.sectionName?.trim();
  const subtitle = sectionName ? `${courseName} / ${sectionName}` : courseName;
  const updatedLabel = formatFullDate(materialDate(material));
  const sizeLabel = material.sizeBytes && material.sizeBytes > 0 ? formatFileSize(material.sizeBytes) : '';
  const metaLine = [meta.label, sizeLabel, updatedLabel ? `Cập nhật ${updatedLabel}` : ''].filter(Boolean).join(' · ');
  const relatedNotes = getNotesForMaterial(snapshot.notes, material.id);
  const isDemoWithoutFile = snapshot.source === 'demo' && !localPath;
  const previewCaption = localPath ? 'Bản lưu trên máy' : snapshot.source === 'demo' ? 'Tài liệu minh hoạ' : 'Học liệu UTH';

  return (
    <aside id="materials-detail-panel" ref={detailRef} className="panel materials-detail" aria-label="Chi tiết học liệu">
      <div className="materials-detail-head">
        <h2 className="materials-detail-title">Chi tiết học liệu</h2>
        <p className="materials-detail-sub">{subtitle}</p>
      </div>

      <div className="materials-preview" aria-hidden="true">
        <div className="materials-preview-card">
          <span className={`materials-type-icon materials-type-icon-lg materials-tone-${meta.tone}`}>
            <MaterialTypeIcon label={meta.label} size={22} />
          </span>
          <strong className="materials-preview-label">{meta.label.toLocaleUpperCase('vi')}</strong>
          <span className="materials-preview-caption">{previewCaption}</span>
          <span className="materials-preview-rule" />
        </div>
      </div>

      <h3 className="materials-detail-name">{material.name}</h3>
      <p className="materials-detail-meta">{metaLine}</p>
      {material.fileName && (
        <p className="materials-detail-filename">
          <FileText size={12} aria-hidden="true" />
          <span>{material.fileName}</span>
        </p>
      )}

      <div className="materials-detail-chips">
        <span className={`materials-chip materials-chip-${origin.tone}`}>{origin.label}</span>
        <span className={`materials-chip materials-chip-${isRead ? 'read' : 'unread'}`}>{isRead ? 'Đã đọc' : 'Chưa đọc'}</span>
        <button
          type="button"
          className={`materials-chip materials-chip-button${isBookmarked ? ' materials-chip-button-active' : ''}`}
          aria-pressed={isBookmarked}
          title={isBookmarked ? 'Bỏ ghim học liệu này' : 'Ghim học liệu này'}
          onClick={() => onToggleBookmark(material)}
        >
          {isBookmarked ? <BookmarkCheck size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
          {isBookmarked ? 'Bỏ ghim' : 'Ghim'}
        </button>
      </div>

      <div className="materials-detail-actions">
        {localPath && (
          <button
            type="button"
            className="materials-btn materials-btn-primary materials-btn-block"
            onClick={() => onOpenLocal(localPath)}
          >
            <Save size={16} aria-hidden="true" /> Mở bản local
          </button>
        )}
        <div className="materials-detail-action-row">
          {linkHref && (
            <a
              className={`materials-btn materials-uth-link ${localPath ? 'materials-btn-ghost' : 'materials-btn-primary'}`}
              href={linkHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              {linkLabel} <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            className={`materials-btn materials-btn-ghost materials-read-toggle${isRead ? ' materials-read-toggle-active' : ''}`}
            aria-pressed={isRead}
            onClick={() => onToggleRead(material)}
          >
            {isRead ? <Circle size={15} aria-hidden="true" /> : <CheckCircle2 size={15} aria-hidden="true" />}
            {isRead ? 'Bỏ đánh dấu' : 'Đánh dấu đã đọc'}
          </button>
        </div>
        {!linkHref && !localPath && (
          <p className="materials-detail-no-link">Học liệu này chưa có đường dẫn để mở trên UTH.</p>
        )}
      </div>

      {material.description?.trim() && (
        <section className="materials-detail-section" aria-label="Mô tả học liệu">
          <h3 className="materials-detail-h3">Mô tả</h3>
          <p className="materials-detail-desc">{material.description}</p>
        </section>
      )}

      {material.files && material.files.length > 0 && (
        <section className="materials-detail-section materials-folder" aria-label="Tệp trong thư mục">
          <div className="materials-detail-section-head">
            <h3 className="materials-detail-h3">Tệp trong thư mục</h3>
            <span className="materials-notes-count">{material.files.length} tệp</span>
          </div>
          <ul className="materials-folder-list">
            {material.files.map((file, fileIndex) => (
              <li key={`${file.name}-${fileIndex}`} className="materials-folder-row">
                <span className="materials-folder-icon" aria-hidden="true">
                  <FileText size={15} />
                </span>
                <span className="materials-folder-copy">
                  <strong>{file.name}</strong>
                  <small>
                    {file.sizeBytes ? formatFileSize(file.sizeBytes) : meta.label}
                    {' · '}
                    {file.localPath ? 'Có bản local' : 'Trên UTH'}
                  </small>
                </span>
                {file.localPath ? (
                  <button
                    type="button"
                    className="materials-folder-action"
                    onClick={() => onOpenLocal(file.localPath as string)}
                  >
                    <Save size={13} aria-hidden="true" /> Mở bản local
                  </button>
                ) : file.url ? (
                  <a
                    className="materials-folder-action"
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Mở UTH <ExternalLink size={12} aria-hidden="true" />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="materials-detail-section materials-notes" aria-labelledby="materials-notes-title">
        <div className="materials-detail-section-head">
          <h3 id="materials-notes-title" className="materials-detail-h3">Ghi chú liên kết</h3>
          {relatedNotes.length > 0 && <span className="materials-notes-count">{relatedNotes.length} ghi chú</span>}
        </div>
        {relatedNotes.length > 0 ? (
          <ul className="materials-notes-list">
            {relatedNotes.map((note) => {
              const updated = formatShortDate(note.updatedAt);
              return (
                <li key={note.id} className="materials-note">
                  <strong>{note.title}</strong>
                  <p>{noteSnippet(note.body)}</p>
                  {updated && <small>Cập nhật {updated}</small>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="materials-notes-empty">Chưa có ghi chú nào cho học liệu này.</p>
        )}
        <div className="materials-note-links">
          <a href="#/notes" className="materials-note-link">
            Mở ghi chú <ArrowRight size={14} aria-hidden="true" />
          </a>
          <a href="#/notes" className="materials-note-link">
            Tạo ghi chú <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
      </section>

      <div className={`materials-offline-note${isDemoWithoutFile ? ' materials-offline-note-demo' : ''}`}>
        {localPath ? <WifiOff size={18} aria-hidden="true" /> : <CloudDownload size={18} aria-hidden="true" />}
        <div>
          {localPath ? (
            <>
              <strong>Bản đã lưu dùng được khi offline</strong>
              <p>Đồng bộ khi có mạng để kiểm tra phiên bản mới.</p>
            </>
          ) : isDemoWithoutFile ? (
            <>
              <strong>Bản minh hoạ — đồng bộ UTH để tải file thật</strong>
              <p>Sau khi đồng bộ, tệp sẽ được lưu về máy và mở được khi offline.</p>
            </>
          ) : (
            <>
              <strong>Chưa có bản local</strong>
              <p>Đồng bộ học liệu UTH để tải tệp về máy và mở được khi offline.</p>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Màn hình Thư viện học liệu                                           */
/* ------------------------------------------------------------------ */

export function Materials({
  snapshot,
  initialCourseId,
  onUpdateSnapshot,
  notify,
  onLearningSync,
  learningSyncing,
  learningProgress,
  onOpenLocal,
}: MaterialsProps) {
  const [query, setQuery] = useState('');
  const [courseId, setCourseId] = useState<string>(() => resolveInitialCourse(snapshot, initialCourseId));
  const [typeFilter, setTypeFilter] = useState<string>(ALL_TYPES);
  const [readFilter, setReadFilter] = useState<ReadFilter>(ALL_READ);
  const [sort, setSort] = useState<SortKey>(DEFAULT_SORT);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const detailRef = useRef<HTMLElement | null>(null);
  const lastInitialCourseRef = useRef<string | undefined>(initialCourseId);
  const snapshotKey = `${snapshot.source}|${snapshot.syncedAt}|${snapshot.library?.syncedAt ?? ''}`;
  const lastSnapshotKeyRef = useRef(snapshotKey);
  const userTouchedCourseRef = useRef(false);

  const library = snapshot.library;
  const materials = useMemo<LibraryMaterial[]>(() => library?.materials ?? [], [library]);
  const counts = useMemo(() => getLibraryCounts(snapshot), [snapshot]);
  const readMap = useMemo<Record<string, string>>(() => snapshot.libraryMarks?.read ?? {}, [snapshot.libraryMarks]);
  const bookmarkMap = useMemo<Record<string, string>>(() => snapshot.libraryMarks?.bookmarks ?? {}, [snapshot.libraryMarks]);
  const courseLookup = useMemo(
    () => new Map(snapshot.courses.map((course) => [course.id, course] as const)),
    [snapshot.courses],
  );
  const courseIndex = useMemo(
    () => new Map(snapshot.courses.map((course, index) => [course.id, index] as const)),
    [snapshot.courses],
  );

  // Route đổi môn, hoặc snapshot vừa được tải/clone xong (cold reload `#/materials/:id`):
  // resolve lại bộ lọc môn để deep link không bị mất khi ban đầu mới có snapshot demo.
  useEffect(() => {
    const routeChanged = lastInitialCourseRef.current !== initialCourseId;
    const snapshotChanged = lastSnapshotKeyRef.current !== snapshotKey;
    if (!routeChanged && !snapshotChanged) return;
    lastInitialCourseRef.current = initialCourseId;
    lastSnapshotKeyRef.current = snapshotKey;
    const resolved = resolveInitialCourse(snapshot, initialCourseId);
    if (routeChanged) {
      userTouchedCourseRef.current = false;
      setCourseId(resolved);
      setVisibleCount(PAGE_SIZE);
      setSelectedId(null);
    } else if (!userTouchedCourseRef.current && courseId === ALL_COURSES && resolved !== ALL_COURSES) {
      // Chỉ tự áp deep link khi người dùng chưa chủ động chọn "Tất cả môn".
      setCourseId(resolved);
      setVisibleCount(PAGE_SIZE);
      setSelectedId(null);
    }
  }, [initialCourseId, snapshot, snapshotKey, courseId]);

  // Đổi bất kỳ bộ lọc / sắp xếp nào → thu danh sách về 8 học liệu đầu.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, courseId, typeFilter, readFilter, sort]);

  const typeOptions = useMemo(() => {
    const present = new Set(materials.map((material) => getMaterialTypeMeta(material).label));
    const ordered = TYPE_ORDER.filter((label) => present.has(label));
    const extras = [...present].filter((label) => !TYPE_ORDER.includes(label)).sort((a, b) => a.localeCompare(b, 'vi'));
    return [...ordered, ...extras];
  }, [materials]);

  const courseOptions = useMemo(() => {
    const options = snapshot.courses.map((course) => ({ id: course.id, label: course.shortName || course.name }));
    const known = new Set(options.map((option) => option.id));
    for (const material of materials) {
      if (known.has(material.courseId)) continue;
      known.add(material.courseId);
      options.push({ id: material.courseId, label: getCourseShortName(snapshot, material.courseId) });
    }
    return options;
  }, [snapshot, materials]);

  const filtered = useMemo(() => {
    const tokens = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);
    const orderIndex = new Map(materials.map((material, index) => [material.id, index] as const));
    const recentScore = (material: LibraryMaterial): number => {
      const value = materialDate(material);
      const time = value ? Date.parse(value) : NaN;
      return Number.isNaN(time) ? 0 : time;
    };
    const byName = (a: LibraryMaterial, b: LibraryMaterial) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' });

    return materials
      .filter((material) => {
        if (courseId !== ALL_COURSES && material.courseId !== courseId) return false;
        const typeMeta = getMaterialTypeMeta(material);
        if (typeFilter !== ALL_TYPES && typeMeta.label !== typeFilter) return false;
        const isRead = Boolean(readMap[material.id]);
        const isBookmarked = Boolean(bookmarkMap[material.id]);
        if (readFilter === 'unread' && isRead) return false;
        if (readFilter === 'read' && !isRead) return false;
        if (readFilter === 'bookmarked' && !isBookmarked) return false;
        if (tokens.length > 0) {
          const course = courseLookup.get(material.courseId);
          const haystack = normalizeSearch(
            [
              material.name,
              material.fileName ?? '',
              material.sectionName ?? '',
              material.description ?? '',
              typeMeta.label,
              course?.name ?? '',
              course?.shortName ?? '',
              course?.code ?? '',
            ].join(' '),
          );
          if (!tokens.every((token) => haystack.includes(token))) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'name') return byName(a, b) || recentScore(b) - recentScore(a);
        if (sort === 'course') {
          const aCourse = courseIndex.get(a.courseId) ?? Number.MAX_SAFE_INTEGER;
          const bCourse = courseIndex.get(b.courseId) ?? Number.MAX_SAFE_INTEGER;
          if (aCourse !== bCourse) return aCourse - bCourse;
          if (a.sectionOrder !== b.sectionOrder) return a.sectionOrder - b.sectionOrder;
          return (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0);
        }
        return recentScore(b) - recentScore(a) || byName(a, b);
      });
  }, [materials, courseLookup, courseIndex, query, courseId, typeFilter, readFilter, sort, readMap, bookmarkMap]);

  const filteredCourseCount = useMemo(() => new Set(filtered.map((material) => material.courseId)).size, [filtered]);
  const courseTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const material of filtered) totals.set(material.courseId, (totals.get(material.courseId) ?? 0) + 1);
    return totals;
  }, [filtered]);
  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const selectedMaterial = useMemo(
    () => visible.find((material) => material.id === selectedId) ?? visible[0] ?? null,
    [visible, selectedId],
  );

  // Giữ lựa chọn luôn nằm trong danh sách đang hiển thị (kể cả khi bộ lọc đổi).
  useEffect(() => {
    if (selectedId && !visible.some((material) => material.id === selectedId)) {
      setSelectedId(visible[0]?.id ?? null);
    }
  }, [visible, selectedId]);

  // Gom theo môn → section. Với "Theo môn" giữ thứ tự môn trong học kỳ + thứ tự section;
  // với "Mới cập nhật" / "Tên A–Z" nhóm nào có học liệu đứng đầu sẽ lên trước.
  const courseGroups = useMemo(() => {
    const byCourse = new Map<string, LibraryMaterial[]>();
    const firstIndex = new Map<string, number>();
    visible.forEach((material, index) => {
      const bucket = byCourse.get(material.courseId);
      if (bucket) {
        bucket.push(material);
      } else {
        byCourse.set(material.courseId, [material]);
        firstIndex.set(material.courseId, index);
      }
    });

    const ids = [...byCourse.keys()];
    if (sort === 'course') {
      ids.sort(
        (a, b) => (courseIndex.get(a) ?? Number.MAX_SAFE_INTEGER) - (courseIndex.get(b) ?? Number.MAX_SAFE_INTEGER),
      );
    } else {
      ids.sort((a, b) => (firstIndex.get(a) ?? 0) - (firstIndex.get(b) ?? 0));
    }

    return ids.map((id) => {
      const items = byCourse.get(id) ?? [];
      let sections = groupMaterialsBySection(items);
      if (sort !== 'course') {
        const sectionFirst = new Map<string, number>();
        visible.forEach((material, index) => {
          const key = materialSectionKey(material);
          if (!sectionFirst.has(key)) sectionFirst.set(key, index);
        });
        sections = [...sections].sort(
          (a, b) => (sectionFirst.get(a.key) ?? 0) - (sectionFirst.get(b.key) ?? 0),
        );
      }
      const course = courseLookup.get(id);
      return {
        courseId: id,
        name: course?.shortName || course?.name || getCourseShortName(snapshot, id),
        code: course?.code,
        count: courseTotals.get(id) ?? items.length,
        sections,
      };
    });
  }, [visible, sort, courseIndex, courseLookup, courseTotals, snapshot]);

  /* --- Trạng thái đồng bộ ------------------------------------------- */

  const sync = library?.sync;
  const syncAt = sync?.at || library?.syncedAt || '';
  const syncStamp = formatSyncStamp(syncAt);
  const syncErrors = sync?.errors ?? [];
  const syncPartial = Boolean(sync?.partial);
  const syncMaterials = sync?.materials ?? materials.length;
  const syncFiles = sync?.files ?? materials.filter((material) => material.kind === 'file' || material.kind === 'folder').length;
  const downloadedFiles = sync?.downloadedFiles ?? 0;
  const downloadedBytes = sync?.downloadedBytes ?? 0;
  const downloadedBytesLabel = downloadedBytes > 0 ? formatFileSize(downloadedBytes) : '0 B';

  const activeProgress = learningSyncing ? learningProgress ?? null : null;
  const progressDone = typeof activeProgress?.done === 'number' ? activeProgress.done : null;
  const progressTotal = typeof activeProgress?.total === 'number' && activeProgress.total > 0 ? activeProgress.total : null;
  const progressPct =
    progressDone != null && progressTotal != null
      ? Math.max(0, Math.min(100, Math.round((progressDone / progressTotal) * 100)))
      : null;
  const progressMessage = activeProgress?.message?.trim() || 'Đang đồng bộ học liệu UTH…';
  const progressCount =
    progressDone != null ? (progressTotal != null ? `${progressDone}/${progressTotal}` : `${progressDone}`) : null;

  /* --- Bộ lọc & thao tác -------------------------------------------- */

  const hasActiveFilters =
    query !== '' || courseId !== ALL_COURSES || typeFilter !== ALL_TYPES || readFilter !== ALL_READ || sort !== DEFAULT_SORT;

  const listSubtitle = hasActiveFilters
    ? `${filtered.length} / ${counts.materials} học liệu phù hợp`
    : `${counts.materials} học liệu${snapshot.source === 'demo' ? ' minh hoạ' : ''} · ${counts.unread} chưa đọc · ${counts.bookmarks} đã ghim`;

  const resetFilters = () => {
    userTouchedCourseRef.current = true;
    setQuery('');
    setCourseId(ALL_COURSES);
    setTypeFilter(ALL_TYPES);
    setReadFilter(ALL_READ);
    setSort(DEFAULT_SORT);
    setVisibleCount(PAGE_SIZE);
    setSelectedId(null);
  };

  const selectMaterial = (id: string) => {
    setSelectedId(id);
    if (typeof window === 'undefined') return;
    const narrow = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1100px)').matches;
    if (!narrow) return;
    const reveal = () => detailRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(reveal);
    else window.setTimeout(reveal, 0);
  };

  const toggleRead = (material: LibraryMaterial) => {
    const wasRead = Boolean(readMap[material.id]);
    const stamp = new Date().toISOString();
    onUpdateSnapshot((previous) => {
      const read = { ...(previous.libraryMarks?.read ?? {}) };
      if (read[material.id]) delete read[material.id];
      else read[material.id] = stamp;
      return { ...previous, libraryMarks: { ...(previous.libraryMarks ?? {}), read } };
    });
    notify(wasRead ? 'Đã bỏ đánh dấu đã đọc.' : 'Đã đánh dấu đã đọc.');
  };

  const toggleBookmark = (material: LibraryMaterial) => {
    const wasBookmarked = Boolean(bookmarkMap[material.id]);
    const stamp = new Date().toISOString();
    onUpdateSnapshot((previous) => {
      const bookmarks = { ...(previous.libraryMarks?.bookmarks ?? {}) };
      if (bookmarks[material.id]) delete bookmarks[material.id];
      else bookmarks[material.id] = stamp;
      return { ...previous, libraryMarks: { ...(previous.libraryMarks ?? {}), bookmarks } };
    });
    notify(wasBookmarked ? 'Đã bỏ ghim học liệu.' : 'Đã ghim học liệu.');
  };

  const showMore = () => setVisibleCount((count) => count + PAGE_SIZE);
  const collapseList = () => {
    setVisibleCount(PAGE_SIZE);
    setSelectedId(null);
  };

  const hasContent = materials.length > 0;

  return (
    <div className="page materials-page">
      <header className="page-heading materials-heading">
        <div>
          <h1>Thư viện học liệu</h1>
          <p>Tệp, liên kết và bài giảng theo môn. Bản đã lưu có thể mở khi offline.</p>
        </div>
      </header>

      {/* Tóm tắt kho đã lưu trên máy + đồng bộ học liệu */}
      <section
        className="panel materials-save"
        aria-labelledby="materials-save-title"
        aria-busy={learningSyncing}
      >
        <div className="materials-save-main">
          <div className="materials-save-lead">
            <span className="materials-save-icon" aria-hidden="true">
              <HardDriveDownload size={20} />
            </span>
            <div className="materials-save-copy">
              <span className="materials-save-eyebrow">
                {snapshot.source === 'demo' ? 'Kho học liệu minh hoạ' : 'Kho học liệu UTH'}
              </span>
              <h2 id="materials-save-title" className="materials-save-title">
                Đã lưu trên máy
              </h2>
              <p className="materials-save-sub">{syncStamp ? `Cập nhật ${syncStamp}` : 'Chưa có lần đồng bộ nào'}</p>
            </div>
          </div>

          <dl className="materials-save-stats">
            <div className="materials-save-stat">
              <dt>Học liệu</dt>
              <dd>{syncMaterials}</dd>
            </div>
            <div className="materials-save-stat">
              <dt>Tệp</dt>
              <dd>{syncFiles}</dd>
            </div>
            <div className="materials-save-stat">
              <dt>Đã tải</dt>
              <dd>
                {downloadedFiles}
                <small>/{syncFiles}</small>
              </dd>
            </div>
            <div className="materials-save-stat">
              <dt>Dung lượng</dt>
              <dd>{downloadedBytesLabel}</dd>
            </div>
          </dl>

          <div className="materials-save-action">
            <button
              type="button"
              className="materials-btn materials-btn-primary materials-sync-btn"
              onClick={onLearningSync}
              disabled={learningSyncing}
              aria-busy={learningSyncing}
            >
              <RefreshCw size={15} className={learningSyncing ? 'materials-spin' : undefined} aria-hidden="true" />
              {learningSyncing ? 'Đang đồng bộ…' : 'Đồng bộ học liệu'}
            </button>
          </div>
        </div>

        {learningSyncing && (
          <div className="materials-sync-progress" role="status" aria-live="polite">
            <div className="materials-sync-progress-head">
              <span className="materials-sync-progress-msg">
                <RefreshCw size={13} className="materials-spin" aria-hidden="true" />
                {progressMessage}
              </span>
              {progressCount && <strong className="materials-sync-progress-count">{progressCount}</strong>}
              {progressPct != null && <span className="materials-sync-progress-pct">{progressPct}%</span>}
            </div>
            {progressPct != null && (
              <div
                className="materials-sync-bar"
                role="progressbar"
                aria-label="Tiến độ đồng bộ học liệu"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPct}
              >
                <i style={{ width: `${progressPct}%` }} />
              </div>
            )}
          </div>
        )}

        {(syncPartial || syncErrors.length > 0) && (
          <div className="materials-sync-warning" role="status">
            <AlertTriangle size={15} aria-hidden="true" />
            <div>
              <strong>{syncPartial ? 'Đồng bộ một phần.' : 'Có lỗi khi đồng bộ.'}</strong>{' '}
              {syncErrors.length > 0 ? (
                <span>
                  {syncErrors.slice(0, 2).join(' · ')}
                  {syncErrors.length > 2 ? ` · +${syncErrors.length - 2} lỗi khác` : ''}
                </span>
              ) : (
                <span>Một số mục chưa tải được; dữ liệu đã có vẫn được giữ nguyên.</span>
              )}
            </div>
          </div>
        )}
      </section>

      {!hasContent ? (
        <section className="panel materials-empty" aria-labelledby="materials-empty-title">
          <div className="materials-empty-art" aria-hidden="true">
            <span className="materials-empty-glow" />
            <span className="materials-empty-tile materials-empty-tile-main">
              <LibraryBig size={30} />
            </span>
            <span className="materials-empty-tile materials-empty-tile-a">
              <FileText size={16} />
            </span>
            <span className="materials-empty-tile materials-empty-tile-b">
              <Link2 size={16} />
            </span>
            <span className="materials-empty-tile materials-empty-tile-c">
              <Video size={16} />
            </span>
          </div>
          <span className="materials-empty-eyebrow">Thư viện đang trống</span>
          <h2 id="materials-empty-title">Chưa có học liệu nào trên máy</h2>
          <p className="materials-empty-desc">
            Đồng bộ UTH để DuDu tải tệp, slide, video và liên kết theo từng môn về máy. Sau khi tải xong, bạn có thể
            mở bản local và học ngay cả khi offline.
          </p>
          <div className="materials-empty-actions">
            <button
              type="button"
              className="materials-btn materials-btn-primary"
              onClick={onLearningSync}
              disabled={learningSyncing}
              aria-busy={learningSyncing}
            >
              <RefreshCw size={16} className={learningSyncing ? 'materials-spin' : undefined} aria-hidden="true" />
              {learningSyncing ? 'Đang đồng bộ học liệu UTH…' : 'Đồng bộ học liệu UTH'}
            </button>
            <a className="materials-btn materials-btn-ghost" href="#/settings">
              Kiểm tra kết nối UTH
            </a>
          </div>
          <p className="materials-empty-hint">
            <ShieldCheck size={14} aria-hidden="true" /> Học liệu được lưu trên máy bạn, không gửi đi đâu khác.
          </p>
        </section>
      ) : (
        <>
          {/* Bộ lọc học liệu */}
          <div className="materials-filters" role="search" aria-label="Tìm và lọc học liệu">
            <div className="materials-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                placeholder="Tìm tên tệp, chương, từ khoá..."
                aria-label="Tìm tên tệp, chương, từ khoá"
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query !== '' && (
                <button
                  type="button"
                  className="materials-search-clear"
                  aria-label="Xoá từ khoá tìm kiếm"
                  onClick={() => setQuery('')}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>

            <label
              className={`materials-select materials-select-course${courseId !== ALL_COURSES ? ' materials-select-active' : ''}`}
            >
              <span className="materials-sr-only">Lọc theo môn</span>
              <select
                value={courseId}
                onChange={(event) => {
                  userTouchedCourseRef.current = true;
                  setCourseId(event.target.value);
                }}
                aria-label="Lọc theo môn"
              >
                <option value={ALL_COURSES}>Tất cả môn</option>
                {courseOptions.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="materials-select-caret" aria-hidden="true" />
            </label>

            <label
              className={`materials-select materials-select-type${typeFilter !== ALL_TYPES ? ' materials-select-active' : ''}`}
            >
              <span className="materials-sr-only">Lọc theo loại học liệu</span>
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                aria-label="Lọc theo loại học liệu"
              >
                <option value={ALL_TYPES}>Tất cả loại</option>
                {typeOptions.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="materials-select-caret" aria-hidden="true" />
            </label>

            <label
              className={`materials-select materials-select-status${readFilter !== ALL_READ ? ' materials-select-active' : ''}`}
            >
              <span className="materials-sr-only">Lọc theo trạng thái đọc</span>
              <select
                value={readFilter}
                onChange={(event) => setReadFilter(event.target.value as ReadFilter)}
                aria-label="Lọc theo trạng thái đọc"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="unread">Chưa đọc</option>
                <option value="read">Đã đọc</option>
                <option value="bookmarked">Đã ghim</option>
              </select>
              <ChevronDown size={14} className="materials-select-caret" aria-hidden="true" />
            </label>

            <label
              className={`materials-select materials-select-sort${sort !== DEFAULT_SORT ? ' materials-select-active' : ''}`}
            >
              <span className="materials-sr-only">Sắp xếp học liệu</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                aria-label="Sắp xếp học liệu"
              >
                <option value="recent">Mới cập nhật</option>
                <option value="name">Tên A–Z</option>
                <option value="course">Theo môn</option>
              </select>
              <ChevronDown size={14} className="materials-select-caret" aria-hidden="true" />
            </label>

            <button type="button" className="materials-reset" onClick={resetFilters} title="Đặt lại bộ lọc và sắp xếp">
              <RotateCcw size={14} aria-hidden="true" /> Đặt lại
            </button>
          </div>

          <div className="materials-layout">
            <section className="panel materials-list-panel" aria-labelledby="materials-list-title">
              <div className="materials-list-head">
                <div>
                  <h2 id="materials-list-title" className="materials-list-title">
                    Học liệu theo môn
                  </h2>
                  <p className="materials-list-sub">{listSubtitle}</p>
                </div>
                {filtered.length > 0 && (
                  <span className="materials-count-pill">{filteredCourseCount} môn có dữ liệu</span>
                )}
              </div>

              {filtered.length === 0 ? (
                <div className="materials-filter-empty">
                  <span className="materials-filter-empty-icon" aria-hidden="true">
                    <SlidersHorizontal size={22} />
                  </span>
                  <strong>Không tìm thấy học liệu phù hợp</strong>
                  <p>Thử từ khoá khác hoặc bỏ bớt bộ lọc. Bộ lọc hiện tại chưa khớp với học liệu nào.</p>
                  <button type="button" className="materials-btn materials-btn-ghost" onClick={resetFilters}>
                    Xoá bộ lọc
                  </button>
                </div>
              ) : (
                <>
                  <div className="materials-courses">
                    {courseGroups.map((group) => (
                      <section key={group.courseId} className="materials-course" aria-label={group.name}>
                        <div className="materials-course-head">
                          <h3 className="materials-course-title">
                            {group.name}
                            {group.code && <span className="materials-course-code"> · {group.code}</span>}
                          </h3>
                          <span className="materials-course-count">{group.count} học liệu</span>
                        </div>

                        {group.sections.map((section) => (
                          <div key={section.key} className="materials-section">
                            <h4 className="materials-section-title">{section.name}</h4>
                            <ul className="materials-rows">
                              {section.items.map((material) => {
                                const meta = getMaterialTypeMeta(material);
                                const isSelected = selectedMaterial?.id === material.id;
                                const isRead = Boolean(readMap[material.id]);
                                const isBookmarked = Boolean(bookmarkMap[material.id]);
                                const rowMeta = buildRowMeta(snapshot, material);
                                const rowStatus = isBookmarked
                                  ? { label: 'Đã ghim', tone: 'bookmarked' }
                                  : isRead
                                    ? { label: 'Đã đọc', tone: 'read' }
                                    : { label: 'Chưa đọc', tone: 'unread' };

                                return (
                                  <li
                                    key={material.id}
                                    className={`materials-row${isSelected ? ' materials-row-selected' : ''}`}
                                    onClick={(event) => {
                                      if ((event.target as Element).closest('button')) return;
                                      selectMaterial(material.id);
                                    }}
                                  >
                                    <button
                                      type="button"
                                      className="materials-row-select"
                                      aria-pressed={isSelected}
                                      aria-controls="materials-detail-panel"
                                      onClick={() => selectMaterial(material.id)}
                                    >
                                      <span
                                        className={`materials-type-icon materials-tone-${meta.tone}`}
                                        aria-hidden="true"
                                      >
                                        <MaterialTypeIcon label={meta.label} />
                                      </span>
                                      <span className="materials-row-body">
                                        <span className="materials-row-name">{material.name}</span>
                                        <span className="materials-row-meta" title={rowMeta}>
                                          {rowMeta}
                                        </span>
                                      </span>
                                      <span className="materials-sr-only"> — {rowStatus.label}</span>
                                    </button>
                                    <button
                                      type="button"
                                      className={`materials-row-bookmark${isBookmarked ? ' materials-row-bookmark-active' : ''}`}
                                      aria-label={isBookmarked ? `Bỏ ghim ${material.name}` : `Ghim ${material.name}`}
                                      aria-pressed={isBookmarked}
                                      title={isBookmarked ? 'Bỏ ghim' : 'Ghim'}
                                      onClick={() => toggleBookmark(material)}
                                    >
                                      {isBookmarked ? (
                                        <BookmarkCheck size={18} aria-hidden="true" />
                                      ) : (
                                        <Bookmark size={18} aria-hidden="true" />
                                      )}
                                    </button>
                                    <span className={`materials-chip materials-chip-${rowStatus.tone} materials-row-status`}>
                                      {rowStatus.label}
                                    </span>
                                    <ChevronRight size={16} className="materials-row-chevron" aria-hidden="true" />
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                      </section>
                    ))}
                  </div>

                  <div className="materials-list-foot">
                    <span className="materials-list-count" aria-live="polite">
                      Hiển thị {visible.length} / {filtered.length} học liệu
                    </span>
                    <div className="materials-list-foot-actions">
                      {visibleCount > PAGE_SIZE && (
                        <button type="button" className="materials-text-btn" onClick={collapseList}>
                          Thu gọn <ChevronUp size={14} aria-hidden="true" />
                        </button>
                      )}
                      {filtered.length > visible.length && (
                        <button
                          type="button"
                          className="materials-text-btn materials-show-more"
                          onClick={showMore}
                          title={`Còn ${filtered.length - visible.length} học liệu`}
                        >
                          Xem thêm <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </section>

            <DetailPanel
              snapshot={snapshot}
              material={selectedMaterial}
              detailRef={detailRef}
              onToggleRead={toggleRead}
              onToggleBookmark={toggleBookmark}
              onOpenLocal={onOpenLocal}
            />
          </div>
        </>
      )}
    </div>
  );
}
