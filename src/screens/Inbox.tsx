import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Info,
  Inbox as InboxIcon,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { LibraryInboxItem, LibraryInboxKind, Snapshot } from '../types';
import { formatDayMonth, formatTimeVN } from '../lib/date';
import {
  getCourseShortName,
  getLibraryCounts,
  getUnreadInbox,
  isInboxUnread,
  normalizeSearch,
} from '../lib/learning';
import './inbox.css';

type KindFilter = 'all' | LibraryInboxKind;
type ReadFilter = 'all' | 'unread' | 'read';

const EMPTY_INBOX: LibraryInboxItem[] = [];

const KIND_TABS: ReadonlyArray<{ value: KindFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'announcement', label: 'Thông báo UTH' },
  { value: 'forum', label: 'Diễn đàn' },
];

const KIND_LABEL: Record<LibraryInboxKind, string> = {
  announcement: 'Thông báo UTH',
  forum: 'Diễn đàn',
};

export interface InboxProps {
  snapshot: Snapshot;
  onUpdateSnapshot: (updater: (previous: Snapshot) => Snapshot) => void;
  notify: (message: string, isError?: boolean) => void;
  onLearningSync: () => void;
  learningSyncing: boolean;
}

function parsePostedAt(value?: string): Date | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time) : null;
}

/** Ngày ngắn cho danh sách: "22/12". Không có ngày hợp lệ thì bỏ khỏi dòng meta. */
function formatPostedDate(value?: string): string {
  const date = parsePostedAt(value);
  return date ? formatDayMonth(date) : '';
}

/** Ngày giờ cho chi tiết: "22/12 · 19:10". */
function formatPostedDateTime(value?: string): string {
  const date = parsePostedAt(value);
  return date ? `${formatDayMonth(date)} · ${formatTimeVN(date)}` : 'Chưa rõ thời gian';
}

function subjectOf(item: LibraryInboxItem): string {
  return item.subject?.trim() || 'Thông báo mới';
}

function shortSubject(subject: string, max = 60): string {
  const clean = subject.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** "GV. Nguyễn Hoàng An" → "NA"; "Giảng viên phụ trách" → "GV". */
function getAuthorInitials(author?: string): string {
  const raw = (author ?? '').trim();
  if (!raw) return '';
  if (/^Giảng viên\b/i.test(raw)) return 'GV';
  const cleaned = raw
    .replace(/^(GV|TS|ThS|PGS|GS)\.?\s+/i, '')
    .trim();
  if (!cleaned) return '';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toLocaleUpperCase('vi');
  return `${words[0].charAt(0)}${words[words.length - 1].charAt(0)}`.toLocaleUpperCase('vi');
}

/** Chỉ mở link UTH http(s) (hoặc đường dẫn tương đối) — chặn javascript:/data:. */
function openableUrl(url?: string): string | null {
  const raw = url?.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw) || raw.startsWith('/')) return raw;
  return null;
}

function courseLabelFor(item: LibraryInboxItem, snapshot: Snapshot): string {
  if (snapshot.courses.some((course) => course.id === item.courseId)) {
    return getCourseShortName(snapshot, item.courseId);
  }
  return item.courseName?.trim() || getCourseShortName(snapshot, item.courseId);
}

function forumLabelFor(item: LibraryInboxItem): string {
  return item.forumName?.trim() || KIND_LABEL[item.kind];
}

/** Chưa đọc trước, sau đó mới đến postedAt mới nhất; thiếu ngày xếp cuối. */
function compareInboxItems(a: LibraryInboxItem, b: LibraryInboxItem, snapshot: Snapshot): number {
  const unreadDelta = Number(isInboxUnread(b, snapshot)) - Number(isInboxUnread(a, snapshot));
  if (unreadDelta !== 0) return unreadDelta;
  const aTime = parsePostedAt(a.postedAt)?.getTime() ?? Number.NEGATIVE_INFINITY;
  const bTime = parsePostedAt(b.postedAt)?.getTime() ?? Number.NEGATIVE_INFINITY;
  if (aTime !== bTime) return bTime - aTime;
  return a.subject.localeCompare(b.subject, 'vi') || a.id.localeCompare(b.id);
}

export function Inbox({
  snapshot,
  onUpdateSnapshot,
  notify,
  onLearningSync,
  learningSyncing,
}: InboxProps) {
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [readFilter, setReadFilter] = useState<ReadFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);

  const inbox = snapshot.library?.inbox ?? EMPTY_INBOX;
  const hasInbox = inbox.length > 0;
  const unreadCount = useMemo(() => getUnreadInbox(snapshot).length, [snapshot]);
  const counts = useMemo(() => getLibraryCounts(snapshot), [snapshot]);
  const sync = snapshot.library?.sync;
  const syncErrors = sync?.errors ?? [];

  const courseOptions = useMemo(() => {
    const present = new Set(inbox.map((item) => item.courseId));
    const seen = new Set<string>();
    const options: Array<{ id: string; label: string }> = [];
    for (const course of snapshot.courses) {
      if (!present.has(course.id) || seen.has(course.id)) continue;
      seen.add(course.id);
      options.push({ id: course.id, label: getCourseShortName(snapshot, course.id) });
    }
    for (const item of inbox) {
      if (seen.has(item.courseId)) continue;
      seen.add(item.courseId);
      options.push({ id: item.courseId, label: courseLabelFor(item, snapshot) });
    }
    return options;
  }, [inbox, snapshot]);

  const effectiveCourse =
    courseFilter !== 'all' && courseOptions.some((option) => option.id === courseFilter)
      ? courseFilter
      : 'all';

  const searchIndex = useMemo(() => {
    const index = new Map<string, string>();
    for (const item of inbox) {
      index.set(
        item.id,
        normalizeSearch(
          [
            subjectOf(item),
            item.excerpt,
            item.bodyText,
            item.author,
            item.courseName,
            item.forumName,
            KIND_LABEL[item.kind],
            courseLabelFor(item, snapshot),
          ]
            .filter(Boolean)
            .join(' '),
        ),
      );
    }
    return index;
  }, [inbox, snapshot]);

  const searchTokens = useMemo(
    () => normalizeSearch(query.trim()).split(/\s+/).filter(Boolean),
    [query],
  );

  // Lọc theo loại + môn + từ khoá trước, để đếm Chưa đọc/Đã đọc trong phạm vi đó.
  const baseFiltered = useMemo(() => {
    return inbox.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (effectiveCourse !== 'all' && item.courseId !== effectiveCourse) return false;
      if (searchTokens.length > 0) {
        const haystack = searchIndex.get(item.id) ?? '';
        if (!searchTokens.every((token) => haystack.includes(token))) return false;
      }
      return true;
    });
  }, [inbox, kindFilter, effectiveCourse, searchTokens, searchIndex]);

  const baseUnread = useMemo(
    () => baseFiltered.filter((item) => isInboxUnread(item, snapshot)).length,
    [baseFiltered, snapshot],
  );
  const baseRead = baseFiltered.length - baseUnread;

  const filtered = useMemo(() => {
    const visible = baseFiltered.filter((item) => {
      if (readFilter === 'unread') return isInboxUnread(item, snapshot);
      if (readFilter === 'read') return !isInboxUnread(item, snapshot);
      return true;
    });
    return visible.sort((a, b) => compareInboxItems(a, b, snapshot));
  }, [baseFiltered, readFilter, snapshot]);

  const filteredUnread = useMemo(
    () => filtered.filter((item) => isInboxUnread(item, snapshot)).length,
    [filtered, snapshot],
  );

  const selected = useMemo(
    () => filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  // Mặc định chọn mục đầu tiên; nếu bộ lọc làm mất mục đang chọn thì chọn mục đầu của kết quả mới.
  useEffect(() => {
    const nextId = filtered.some((item) => item.id === selectedId)
      ? selectedId
      : filtered[0]?.id ?? null;
    if (nextId !== selectedId) setSelectedId(nextId);
  }, [filtered, selectedId]);

  const hasActiveFilters =
    kindFilter !== 'all' || effectiveCourse !== 'all' || readFilter !== 'all' || query.trim().length > 0;
  const isAllReadInBase = baseFiltered.length > 0 && baseUnread === 0;
  const emptyUnreadState = readFilter === 'unread' && isAllReadInBase;

  const clearFilters = useCallback(() => {
    setKindFilter('all');
    setCourseFilter('all');
    setReadFilter('all');
    setQuery('');
  }, []);

  const handleSelect = useCallback((itemId: string) => {
    setSelectedId(itemId);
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

  const handleToggleRead = useCallback(
    (item: LibraryInboxItem) => {
      const now = new Date().toISOString();
      const currentlyUnread = isInboxUnread(item, snapshot);
      const label = shortSubject(subjectOf(item));

      if (currentlyUnread) {
        onUpdateSnapshot((previous) => {
          const marks = previous.libraryMarks ?? {};
          return {
            ...previous,
            libraryMarks: {
              ...marks,
              inboxRead: { ...(marks.inboxRead ?? {}), [item.id]: now },
            },
          };
        });
        notify(`Đã đánh dấu “${label}” là đã đọc.`);
        return;
      }

      onUpdateSnapshot((previous) => {
        const marks = previous.libraryMarks ?? {};
        const inboxRead = { ...(marks.inboxRead ?? {}) };
        delete inboxRead[item.id];
        const next: Snapshot = {
          ...previous,
          libraryMarks: { ...marks, inboxRead },
        };
        const library = previous.library;
        const currentRow = library?.inbox.find((row) => row.id === item.id);
        // Nguồn UTH có thể đã đánh dấu mục này đọc sẵn (unread: false). Khi đó chỉ xoá key
        // inboxRead là chưa đủ để isInboxUnread() trả về true → bật cờ nguồn cho riêng mục này.
        if (library && currentRow && currentRow.unread !== true) {
          next.library = {
            ...library,
            inbox: library.inbox.map((row) =>
              row.id === item.id ? { ...row, unread: true } : row,
            ),
          };
        }
        return next;
      });
      notify(`Đã đánh dấu “${label}” là chưa đọc.`);
    },
    [notify, onUpdateSnapshot, snapshot],
  );

  const handleMarkAllRead = useCallback(() => {
    const unreadItems = getUnreadInbox(snapshot);
    if (!unreadItems.length || !inbox.length) return;
    const now = new Date().toISOString();

    onUpdateSnapshot((previous) => {
      const marks = previous.libraryMarks ?? {};
      const inboxRead = { ...(marks.inboxRead ?? {}) };
      // Ghi cho MỌI id trong hộp thư (kể cả mục vốn đã đọc), giữ nguyên key của mục không còn
      // trong hộp thư và giữ nguyên read/bookmarks cùng các timestamp đã có.
      const ids = new Set<string>(inbox.map((item) => item.id));
      for (const row of previous.library?.inbox ?? []) ids.add(row.id);
      for (const id of ids) {
        if (!inboxRead[id]) inboxRead[id] = now;
      }
      return {
        ...previous,
        libraryMarks: { ...marks, inboxRead },
      };
    });
    notify(`Đã đánh dấu ${unreadItems.length} mục chưa đọc là đã đọc.`);
  }, [inbox, notify, onUpdateSnapshot, snapshot]);

  const syncAt = parsePostedAt(sync?.at ?? snapshot.library?.syncedAt);
  const hasSyncIssue = Boolean(sync?.partial || syncErrors.length);
  const syncErrorTitle = syncErrors.length ? syncErrors.join('\n') : undefined;
  let syncLabel: string | null = null;
  if (learningSyncing) {
    syncLabel = 'Đang đồng bộ học liệu UTH…';
  } else if (syncAt) {
    const when = `${formatDayMonth(syncAt)} · ${formatTimeVN(syncAt)}`;
    syncLabel = `Đồng bộ ${when}${sync?.partial ? ' · một phần' : ''}${
      syncErrors.length ? ` · ${syncErrors.length} lỗi` : ''
    }`;
  }

  const listSub = hasActiveFilters
    ? `Hiển thị ${filtered.length}/${counts.inbox} mục · ${unreadCount} chưa đọc`
    : unreadCount > 0
      ? `${unreadCount} mục chưa đọc`
      : `Đã đọc hết ${counts.inbox} mục`;

  /* --- Dữ liệu hiển thị của chi tiết ---------------------------------- */

  const selectedSubject = selected ? subjectOf(selected) : '';
  const selectedUnread = selected ? isInboxUnread(selected, snapshot) : false;
  const selectedCourse = selected ? courseLabelFor(selected, snapshot) : '';
  const selectedForum = selected ? forumLabelFor(selected) : '';
  const selectedAuthor = selected?.author?.trim() ?? '';
  const selectedPosted = selected ? formatPostedDateTime(selected.postedAt) : '';
  const selectedUrl = selected ? openableUrl(selected.url) : null;
  const selectedBody = selected?.bodyText?.trim() ?? '';
  const selectedContent = selectedBody || selected?.excerpt?.trim() || '';
  const selectedReplyCount = selected?.replies ?? 0;
  const selectedInitials = getAuthorInitials(selectedAuthor);
  const detailMeta = [selectedCourse, selectedForum, selectedAuthor, selectedPosted]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="page inbox-page">
      <header className="page-heading inbox-heading">
        <div className="inbox-heading-copy">
          <div className="inbox-title-row">
            <h1>Thông báo &amp; Diễn đàn</h1>
            {hasInbox ? (
              <span
                className={`inbox-unread-pill${unreadCount === 0 ? ' inbox-unread-pill-clear' : ''}`}
                title={`${unreadCount} thông báo chưa đọc trong hộp thư`}
              >
                {unreadCount > 0 ? (
                  <Bell size={12} aria-hidden="true" />
                ) : (
                  <Check size={12} aria-hidden="true" />
                )}
                {unreadCount > 0 ? `${unreadCount} chưa đọc` : 'Đã đọc hết'}
              </span>
            ) : null}
          </div>
          <p>Hộp thư theo môn, gồm thông báo học tập và các thread đã đồng bộ.</p>
        </div>
        {hasInbox ? (
          <div className="page-heading-actions">
            <button
              type="button"
              className="inbox-mark-all"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              title={
                unreadCount === 0
                  ? 'Không còn mục nào chưa đọc'
                  : 'Đánh dấu tất cả thông báo và thread là đã đọc (lưu trên máy)'
              }
            >
              <CheckCheck size={16} aria-hidden="true" />
              Đánh dấu tất cả đã đọc
            </button>
          </div>
        ) : null}
      </header>

      {!hasInbox ? (
        <section className="inbox-empty" aria-labelledby="inbox-empty-title">
          <span className="inbox-empty-icon" aria-hidden="true">
            <InboxIcon size={30} strokeWidth={1.6} />
          </span>
          <p className="inbox-empty-eyebrow">Hộp thư học tập</p>
          <h2 id="inbox-empty-title">Chưa có thông báo hay diễn đàn nào</h2>
          <p className="inbox-empty-copy">
            Đồng bộ học liệu UTH để kéo thông báo môn học và các thread diễn đàn về hộp thư này.
          </p>
          <div className="inbox-empty-actions">
            <button
              type="button"
              className="inbox-primary-btn"
              onClick={onLearningSync}
              disabled={learningSyncing}
              aria-busy={learningSyncing}
            >
              <RefreshCw
                size={16}
                className={learningSyncing ? 'inbox-spin' : undefined}
                aria-hidden="true"
              />
              {learningSyncing ? 'Đang đồng bộ học liệu UTH…' : 'Đồng bộ học liệu UTH'}
            </button>
          </div>
          {learningSyncing ? (
            <p className="inbox-empty-status" role="status" aria-live="polite">
              Đang kéo thông báo và diễn đàn từ UTH — hộp thư sẽ tự cập nhật khi xong.
            </p>
          ) : null}
          {!learningSyncing && syncErrors.length > 0 ? (
            <p
              className="inbox-empty-error"
              role="status"
              title={syncErrors.join('\n')}
            >
              <Info size={14} aria-hidden="true" />
              <span>
                Lần đồng bộ gần nhất báo {syncErrors.length} lỗi. Hộp thư có thể chưa đầy đủ — bạn có
                thể thử đồng bộ lại.
              </span>
            </p>
          ) : null}
          <p className="inbox-empty-foot">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Dữ liệu được lưu trên máy bạn. Trạng thái đã đọc không ghi ngược lên UTH.</span>
          </p>
        </section>
      ) : (
        <>
          <section className="inbox-filters" aria-label="Lọc và tìm kiếm hộp thư">
            <div className="inbox-kind-tabs" role="group" aria-label="Lọc theo loại">
              {KIND_TABS.map((option) => {
                const active = kindFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={`inbox-kind-tab${active ? ' inbox-kind-tab-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => setKindFilter(option.value)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="inbox-select inbox-select-course">
              <select
                value={effectiveCourse}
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

            <div className="inbox-select inbox-select-read">
              <select
                value={readFilter}
                onChange={(event) => setReadFilter(event.target.value as ReadFilter)}
                aria-label="Lọc theo trạng thái đọc"
              >
                <option value="all">Tất cả · {baseFiltered.length}</option>
                <option value="unread">Chưa đọc · {baseUnread}</option>
                <option value="read">Đã đọc · {baseRead}</option>
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>

            <div className="inbox-search" role="search">
              <Search size={16} aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm thread hoặc thông báo…"
                aria-label="Tìm thông báo hoặc diễn đàn theo tiêu đề, nội dung, môn học, người đăng"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
              />
              {query ? (
                <button
                  type="button"
                  className="inbox-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Xoá từ khoá tìm kiếm"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </section>

          <p className="inbox-sr-only" role="status" aria-live="polite">
            {filtered.length === 0
              ? 'Không có mục nào phù hợp với bộ lọc hiện tại.'
              : `${filtered.length} mục phù hợp, ${filteredUnread} mục chưa đọc.`}
          </p>

          <div className="inbox-layout">
            <section className="inbox-list-panel" aria-labelledby="inbox-list-title">
              <header className="inbox-list-head">
                <div>
                  <h2 id="inbox-list-title">Hộp thư học tập</h2>
                  <p className="inbox-list-sub">{listSub}</p>
                </div>
                {hasActiveFilters ? (
                  <button type="button" className="inbox-clear-link" onClick={clearFilters}>
                    <X size={13} aria-hidden="true" /> Xoá lọc
                  </button>
                ) : null}
              </header>

              {filtered.length > 0 ? (
                <ul className="inbox-list" aria-label="Danh sách thông báo và diễn đàn">
                  {filtered.map((item) => {
                    const unread = isInboxUnread(item, snapshot);
                    const active = selected?.id === item.id;
                    const subject = subjectOf(item);
                    const course = courseLabelFor(item, snapshot);
                    const forum = forumLabelFor(item);
                    const posted = formatPostedDate(item.postedAt);
                    const metaParts = [course, forum, posted].filter(Boolean);
                    const replies = item.replies ?? 0;
                    const showReplies = item.kind === 'forum' || replies > 0;
                    return (
                      <li key={item.id} className="inbox-list-item">
                        <button
                          type="button"
                          className={`inbox-row${active ? ' inbox-row-active' : ''}${
                            unread ? ' inbox-row-unread' : ''
                          }`}
                          onClick={() => handleSelect(item.id)}
                          aria-pressed={active}
                          aria-controls="inbox-detail"
                        >
                          <span
                            className={`inbox-row-icon inbox-row-icon-${item.kind}`}
                            aria-hidden="true"
                          >
                            {item.kind === 'announcement' ? (
                              <Bell size={18} strokeWidth={1.9} />
                            ) : (
                              <MessageSquare size={18} strokeWidth={1.9} />
                            )}
                          </span>
                          <span className="inbox-row-main">
                            <span className="inbox-row-title" title={subject}>
                              {subject}
                            </span>
                            <span className="inbox-row-meta">
                              {metaParts.map((part, partIndex) => (
                                <span
                                  key={`${item.id}-meta-${partIndex}`}
                                  className="inbox-row-meta-part"
                                  title={part}
                                >
                                  {partIndex > 0 ? (
                                    <span className="inbox-row-meta-sep" aria-hidden="true">
                                      ·
                                    </span>
                                  ) : null}
                                  {part}
                                </span>
                              ))}
                              {showReplies ? (
                                <span className="inbox-row-replies">
                                  {metaParts.length > 0 ? (
                                    <span className="inbox-row-meta-sep" aria-hidden="true">
                                      ·
                                    </span>
                                  ) : null}
                                  <MessageCircle size={11} aria-hidden="true" />
                                  {replies} trả lời
                                </span>
                              ) : null}
                            </span>
                          </span>
                          <span className="inbox-row-side">
                            <span
                              className={`inbox-chip ${
                                unread ? 'inbox-chip-unread' : 'inbox-chip-read'
                              }`}
                            >
                              {unread ? 'Chưa đọc' : 'Đã đọc'}
                            </span>
                            <ChevronRight
                              size={16}
                              className="inbox-row-chevron"
                              aria-hidden="true"
                            />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="inbox-filter-empty">
                  <span className="inbox-filter-empty-icon" aria-hidden="true">
                    {emptyUnreadState ? (
                      <CheckCheck size={22} strokeWidth={1.8} />
                    ) : (
                      <SearchX size={22} strokeWidth={1.8} />
                    )}
                  </span>
                  <h3>{emptyUnreadState ? 'Đã đọc hết trong bộ lọc' : 'Không có mục nào khớp bộ lọc'}</h3>
                  <p>
                    {emptyUnreadState
                      ? 'Chọn “Tất cả” để xem những thông báo cũ.'
                      : 'Thử đổi từ khoá, môn học hoặc trạng thái đọc — hoặc xoá bộ lọc để xem toàn bộ hộp thư.'}
                  </p>
                  {emptyUnreadState ? (
                    <button
                      type="button"
                      className="inbox-soft-btn"
                      onClick={() => setReadFilter('all')}
                    >
                      Xem tất cả
                    </button>
                  ) : (
                    <button type="button" className="inbox-soft-btn" onClick={clearFilters}>
                      Xoá bộ lọc
                    </button>
                  )}
                </div>
              )}

              {filtered.length > 0 && isAllReadInBase && readFilter !== 'read' ? (
                <div className="inbox-all-read">
                  <span className="inbox-all-read-icon" aria-hidden="true">
                    <Bell size={16} strokeWidth={1.9} />
                  </span>
                  <div className="inbox-all-read-copy">
                    <strong>Đã đọc hết trong bộ lọc</strong>
                    <span>
                      {hasActiveFilters
                        ? 'Các thông báo cũ vẫn còn trong hộp thư.'
                        : 'Thông báo mới sẽ xuất hiện khi bạn đồng bộ UTH.'}
                    </span>
                  </div>
                  {hasActiveFilters ? (
                    <button type="button" className="inbox-all-read-btn" onClick={clearFilters}>
                      Xoá lọc
                    </button>
                  ) : null}
                </div>
              ) : null}

              {syncLabel ? (
                <footer
                  className={`inbox-list-foot${hasSyncIssue ? ' inbox-list-foot-warn' : ''}`}
                  title={syncErrorTitle}
                >
                  <RefreshCw
                    size={12}
                    className={learningSyncing ? 'inbox-spin' : undefined}
                    aria-hidden="true"
                  />
                  <span>{syncLabel}</span>
                </footer>
              ) : null}
            </section>

            {selected ? (
              <article
                className="inbox-detail"
                id="inbox-detail"
                aria-labelledby="inbox-detail-title"
                ref={detailRef}
              >
                <div className="inbox-detail-top">
                  <div className="inbox-detail-chips">
                    <span className={`inbox-kind-chip inbox-kind-chip-${selected.kind}`}>
                      {selected.kind === 'announcement' ? (
                        <Bell size={13} aria-hidden="true" />
                      ) : (
                        <MessageSquare size={13} aria-hidden="true" />
                      )}
                      {KIND_LABEL[selected.kind]}
                    </span>
                    <span
                      className={`inbox-chip ${
                        selectedUnread ? 'inbox-chip-unread' : 'inbox-chip-read'
                      }`}
                    >
                      {selectedUnread ? 'Chưa đọc' : 'Đã đọc'}
                    </span>
                  </div>
                  {selectedUrl ? (
                    <a
                      className="inbox-open-link"
                      href={selectedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Mở trên UTH <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="inbox-open-link inbox-open-link-disabled"
                      disabled
                      title="Mục này chưa có liên kết UTH"
                    >
                      Mở trên UTH <ArrowUpRight size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <h2 className="inbox-detail-title" id="inbox-detail-title">
                  {selectedSubject}
                </h2>
                <p className="inbox-detail-meta">{detailMeta}</p>

                <div className="inbox-detail-body">
                  <div className="inbox-author">
                    <span
                      className={`inbox-avatar inbox-avatar-${selected.kind}`}
                      aria-hidden="true"
                    >
                      {selectedInitials ||
                        (selected.kind === 'announcement' ? (
                          <Bell size={17} />
                        ) : (
                          <MessageSquare size={17} />
                        ))}
                    </span>
                    <div className="inbox-author-meta">
                      <span className="inbox-author-name">
                        {selectedAuthor || 'Không rõ người đăng'}
                      </span>
                      <span className="inbox-author-time">
                        <CalendarDays size={12} aria-hidden="true" />
                        {selectedPosted}
                      </span>
                    </div>
                  </div>
                  {selectedContent ? (
                    <p className="inbox-body-text">{selectedContent}</p>
                  ) : (
                    <p className="inbox-body-empty">Chưa có nội dung tóm tắt trên máy.</p>
                  )}
                  {!selectedBody ? (
                    <p className="inbox-body-note">
                      <Info size={13} aria-hidden="true" />
                      <span>Nội dung đầy đủ xem trên UTH</span>
                    </p>
                  ) : null}
                </div>

                <section className="inbox-replies" aria-label="Thảo luận liên quan">
                  <h3 className="inbox-replies-title">
                    {selectedReplyCount > 0
                      ? `Thảo luận liên quan · ${selectedReplyCount} bài`
                      : 'Thảo luận liên quan'}
                  </h3>
                  <div className="inbox-replies-card">
                    <span className="inbox-replies-icon" aria-hidden="true">
                      <MessageCircle size={18} strokeWidth={1.9} />
                    </span>
                    <div className="inbox-replies-copy">
                      <strong>
                        {selectedReplyCount > 0
                          ? `${selectedReplyCount} bài trả lời trên UTH`
                          : 'Chưa có bài trả lời nào'}
                      </strong>
                      <span>
                        {selectedReplyCount > 0
                          ? 'Nội dung trả lời xem trực tiếp trên UTH.'
                          : 'Bạn có thể mở UTH để bắt đầu trao đổi.'}
                      </span>
                    </div>
                  </div>
                </section>

                <div className="inbox-detail-actions">
                  <button
                    type="button"
                    className={`inbox-action ${
                      selectedUnread ? 'inbox-action-primary' : 'inbox-action-muted'
                    }`}
                    onClick={() => handleToggleRead(selected)}
                    aria-label={
                      selectedUnread
                        ? `Đánh dấu “${selectedSubject}” là đã đọc`
                        : `Đánh dấu “${selectedSubject}” là chưa đọc`
                    }
                  >
                    {selectedUnread ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <RotateCcw size={15} aria-hidden="true" />
                    )}
                    {selectedUnread ? 'Đánh dấu đã đọc' : 'Đánh dấu chưa đọc'}
                  </button>
                  {selectedUrl ? (
                    <a
                      className="inbox-action inbox-action-outline"
                      href={selectedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Trả lời trên UTH <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="inbox-action inbox-action-outline"
                      disabled
                      title="Mục này chưa có liên kết UTH để trả lời"
                    >
                      Trả lời trên UTH <ArrowUpRight size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p className="inbox-detail-foot">
                  Bài viết phản hồi được gửi từ UTH. Trạng thái đã đọc chỉ lưu trên máy bạn.
                </p>
              </article>
            ) : (
              <section
                className="inbox-detail inbox-detail-placeholder"
                id="inbox-detail"
                aria-label="Chi tiết thông báo"
                ref={detailRef}
              >
                <span className="inbox-placeholder-icon" aria-hidden="true">
                  <InboxIcon size={26} strokeWidth={1.7} />
                </span>
                <h2>{emptyUnreadState ? 'Đã đọc hết trong bộ lọc' : 'Không có mục nào để hiển thị'}</h2>
                <p>
                  {emptyUnreadState
                    ? 'Chọn “Xem tất cả” ở danh sách bên trái để xem lại những thông báo cũ.'
                    : 'Thử đổi từ khoá hoặc xoá bộ lọc để xem lại hộp thư.'}
                </p>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
