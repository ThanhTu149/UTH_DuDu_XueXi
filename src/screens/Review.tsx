import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock3,
  History,
  NotebookPen,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { LibraryQuiz, Snapshot } from '../types';
import {
  getCourseShortName,
  getReviewCards,
  normalizeSearch,
  quizStatusMeta,
  type ReviewCard,
} from '../lib/learning';
import {
  formatDayMonth,
  formatDue,
  formatRelativeSync,
  formatTimeVN,
  localDateKey,
} from '../lib/date';
import './review.css';

/* ------------------------------------------------------------------ */
/* Props & kiểu cục bộ                                                 */
/* ------------------------------------------------------------------ */

export interface ReviewProps {
  snapshot: Snapshot;
  onUpdateSnapshot: (updater: (previous: Snapshot) => Snapshot) => void;
  notify: (message: string, isError?: boolean) => void;
  onLearningSync: () => void;
  learningSyncing: boolean;
}

type Rating = 'again' | 'hard' | 'good';
type ReviewMode = 'list' | 'result';
type QuizStatusFilter = 'all' | 'open' | 'upcoming' | 'closed' | 'exhausted' | 'graded';
type QuizStatusKey = Exclude<QuizStatusFilter, 'all' | 'graded'>;

interface ReviewHistoryEntry {
  at: string;
  total: number;
  remembered: number;
  review: number;
  durationMin: number;
}

interface ResultMeta {
  completedAt: string;
  durationMin: number;
}

const RATINGS_KEY = 'dudu.reviewRatings.v1';
const HISTORY_KEY = 'dudu.reviewHistory.v1';
const HISTORY_LIMIT = 12;

/** Thứ tự hiển thị 3 nút tự đánh giá — đúng thứ tự trong Figma 05. */
const RATING_ORDER: Rating[] = ['again', 'hard', 'good'];

const RATING_META: Record<Rating, { label: string; tone: string }> = {
  again: { label: 'Chưa nhớ', tone: 'again' },
  hard: { label: 'Còn lưỡng lự', tone: 'hard' },
  good: { label: 'Đã nhớ', tone: 'good' },
};

const STATUS_FILTERS: Array<{ value: QuizStatusFilter; label: string }> = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'open', label: 'Đang mở' },
  { value: 'upcoming', label: 'Sắp mở' },
  { value: 'closed', label: 'Đã đóng' },
  { value: 'exhausted', label: 'Hết lượt làm' },
  { value: 'graded', label: 'Đã có điểm' },
];

/* ------------------------------------------------------------------ */
/* Tiện ích thuần (không đụng React)                                   */
/* ------------------------------------------------------------------ */

function readStorage(key: string): string | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // localStorage có thể bị khoá (chế độ riêng tư / hết dung lượng) — phiên ôn vẫn chạy trong bộ nhớ.
  }
}

function isRating(value: unknown): value is Rating {
  return value === 'again' || value === 'hard' || value === 'good';
}

/**
 * Khôi phục đánh giá đang dở từ máy. Nếu lượt trước đã đánh giá hết cả bộ thẻ
 * (tức đã xem kết quả rồi) thì lần mở này bắt đầu lượt mới, tránh hiện lại
 * kết quả cũ như thể vừa ôn xong.
 */
function loadInitialRatings(cards: ReviewCard[]): Record<string, Rating> {
  if (cards.length === 0) return {};
  const raw = readStorage(RATINGS_KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const validIds = new Set(cards.map((card) => card.id));
    const restored: Record<string, Rating> = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (validIds.has(id) && isRating(value)) restored[id] = value;
    }
    if (cards.every((card) => restored[card.id])) return {};
    return restored;
  } catch {
    return {};
  }
}

function loadHistory(): ReviewHistoryEntry[] {
  const raw = readStorage(HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is ReviewHistoryEntry => {
        if (!item || typeof item !== 'object') return false;
        const row = item as Record<string, unknown>;
        return (
          typeof row.at === 'string' &&
          Number.isFinite(Date.parse(row.at)) &&
          typeof row.total === 'number' &&
          typeof row.remembered === 'number' &&
          typeof row.review === 'number' &&
          typeof row.durationMin === 'number'
        );
      })
      .slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function parseTime(value?: string): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/** Quy đổi nhãn của `quizStatusMeta` về khoá lọc ổn định. */
function quizStatusKey(quiz: LibraryQuiz, now: Date): QuizStatusKey {
  const { label } = quizStatusMeta(quiz, now);
  if (label === 'Hết lượt làm') return 'exhausted';
  if (label === 'Đã đóng') return 'closed';
  if (label === 'Sắp mở') return 'upcoming';
  return 'open';
}

function matchesStatusFilter(quiz: LibraryQuiz, filter: QuizStatusFilter, now: Date): boolean {
  if (filter === 'all') return true;
  if (filter === 'graded') return typeof quiz.bestGrade === 'number' && Number.isFinite(quiz.bestGrade);
  return quizStatusKey(quiz, now) === filter;
}

function formatScore(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
}

function quizDurationLabel(quiz: LibraryQuiz): string {
  if (typeof quiz.timeLimitMinutes === 'number' && Number.isFinite(quiz.timeLimitMinutes)) {
    return `${quiz.timeLimitMinutes} phút`;
  }
  return '—';
}

function quizAttemptsLabel(quiz: LibraryQuiz): string {
  if (typeof quiz.attemptsAllowed === 'number' && Number.isFinite(quiz.attemptsAllowed)) {
    const used =
      typeof quiz.attemptsUsed === 'number' && Number.isFinite(quiz.attemptsUsed) ? quiz.attemptsUsed : 0;
    return `${used}/${quiz.attemptsAllowed} lượt`;
  }
  if (typeof quiz.attemptsUsed === 'number' && Number.isFinite(quiz.attemptsUsed) && quiz.attemptsUsed > 0) {
    return `${quiz.attemptsUsed} lượt đã làm`;
  }
  return 'Chưa rõ lượt';
}

function quizGradeLabel(quiz: LibraryQuiz): string {
  const grade = quiz.bestGrade;
  if (typeof grade !== 'number' || !Number.isFinite(grade)) return 'Chưa có điểm';
  const max = quiz.maxGrade;
  if (typeof max === 'number' && Number.isFinite(max)) {
    return `${formatScore(grade)}/${formatScore(max)}`;
  }
  return formatScore(grade);
}

/** "Mạch điện tử · Hạn: Hôm nay, 23:59" / "... · Đã đóng 22/12" / "... · Hạn chưa rõ". */
function quizScheduleLabel(quiz: LibraryQuiz, now: Date): string {
  const closeMs = parseTime(quiz.closeAt);
  if (closeMs != null && quiz.closeAt) {
    if (closeMs < now.getTime()) return `Đã đóng ${formatDayMonth(quiz.closeAt)}`;
    const due = formatDue(quiz.closeAt, now);
    if (due.startsWith('Còn ')) return `Hạn ${due.charAt(0).toLowerCase()}${due.slice(1)}`;
    return `Hạn: ${due}`;
  }
  const openMs = parseTime(quiz.openAt);
  if (openMs != null && quiz.openAt) {
    if (openMs > now.getTime()) {
      return `Mở: ${formatDayMonth(quiz.openAt)}, ${formatTimeVN(quiz.openAt)}`;
    }
    return `Đã mở ${formatDayMonth(quiz.openAt)}`;
  }
  return 'Hạn chưa rõ';
}

/** Chỉ mở link UTH http(s); dữ liệu thiếu/không hợp lệ thì hiển thị trạng thái khoá. */
function safeUrl(value?: string): string | null {
  const url = (value ?? '').trim();
  return /^https?:\/\//i.test(url) ? url : null;
}

function firstNameOf(name: string): string {
  const clean = (name ?? '').trim();
  if (!clean) return 'bạn';
  return clean.split(/\s+/).slice(-1)[0] || clean;
}

function whenLabel(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return 'vừa xong';
  const sameDay = localDateKey(date) === localDateKey(new Date());
  return `${sameDay ? 'Hôm nay' : formatDayMonth(date)}, ${formatTimeVN(date)}`;
}

function shortWhen(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '—';
  return `${formatDayMonth(date)} · ${formatTimeVN(date)}`;
}

function cardTagLabel(card: ReviewCard): string {
  if (card.tag) return card.tag;
  return card.noteId ? 'Ghi chú cá nhân' : 'Điểm yếu';
}

function cardCourseLabel(snapshot: Snapshot, card: ReviewCard): string {
  if (!card.courseId) return 'Thẻ cá nhân';
  return getCourseShortName(snapshot, card.courseId);
}

function cardSourceLabel(snapshot: Snapshot, card: ReviewCard): string {
  if (card.noteId) {
    const material = card.materialId
      ? (snapshot.library?.materials ?? []).find((item) => item.id === card.materialId)
      : undefined;
    return material?.name ? `Ghi chú · ${material.name}` : 'Ghi chú cá nhân của bạn';
  }
  return 'Điểm yếu từ bảng điểm';
}

function cardHint(card: ReviewCard): string {
  if (card.noteId) return 'Tự nhớ lại nội dung ghi chú này trước khi lật đáp án.';
  return 'Tự nhớ lại kiến thức này trước khi lật đáp án.';
}

function courseScopeLabel(snapshot: Snapshot, cards: ReviewCard[]): string {
  const names: string[] = [];
  for (const card of cards) {
    if (!card.courseId) continue;
    const name = getCourseShortName(snapshot, card.courseId);
    if (!names.includes(name)) names.push(name);
  }
  if (names.length === 0) return 'Thẻ cá nhân';
  if (names.length === 1) return names[0];
  return `${names.length} môn`;
}

function RatingPill({ rating }: { rating?: Rating }) {
  const meta = rating ? RATING_META[rating] : null;
  return (
    <span className={`review-pill ${meta ? `review-pill-${meta.tone}` : 'review-pill-unrated'}`}>
      {meta ? meta.label : 'Chưa đánh giá'}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Màn hình                                                            */
/* ------------------------------------------------------------------ */

export function Review({
  snapshot,
  onUpdateSnapshot,
  notify,
  onLearningSync,
  learningSyncing,
}: ReviewProps) {
  // Phiên ôn là dữ liệu cục bộ trên máy (localStorage) — cố ý không ghi snapshot,
  // không cộng studyLog. Prop onUpdateSnapshot vẫn được nhận để root truyền thống nhất.
  void onUpdateSnapshot;

  const cards = useMemo(() => getReviewCards(snapshot), [snapshot]);
  const quizzes = useMemo(() => snapshot.library?.quizzes ?? [], [snapshot]);
  const firstName = useMemo(() => firstNameOf(snapshot.profile.name), [snapshot.profile.name]);

  /* --- đồng hồ nhỏ để trạng thái quiz tự cập nhật khi trang mở lâu --- */
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  /* --- bộ lọc quiz --- */
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<QuizStatusFilter>('all');
  const [query, setQuery] = useState('');

  /* --- phiên ôn thẻ --- */
  const [mode, setMode] = useState<ReviewMode>('list');
  const [ratings, setRatings] = useState<Record<string, Rating>>(() => loadInitialRatings(cards));
  const [index, setIndex] = useState<number>(() => {
    const restored = loadInitialRatings(cards);
    const firstUnrated = cards.findIndex((card) => !restored[card.id]);
    return firstUnrated === -1 ? 0 : firstUnrated;
  });
  const [flipped, setFlipped] = useState(false);
  const [roundIds, setRoundIds] = useState<string[] | null>(null);
  const [resultMeta, setResultMeta] = useState<ResultMeta | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<ReviewHistoryEntry[]>(() => loadHistory());

  const ratingsRef = useRef(ratings);
  ratingsRef.current = ratings;
  const startedAtRef = useRef(Date.now());
  const rootRef = useRef<HTMLDivElement>(null);
  const lastModeRef = useRef<ReviewMode>('list');

  /* --- lưu đánh giá giữa các lần mở trang --- */
  useEffect(() => {
    if (Object.keys(ratings).length === 0) writeStorage(RATINGS_KEY, null);
    else writeStorage(RATINGS_KEY, JSON.stringify(ratings));
  }, [ratings]);

  /* --- cuộn lên đầu khi đổi giữa danh sách và kết quả --- */
  useEffect(() => {
    if (lastModeRef.current === mode) return;
    lastModeRef.current = mode;
    const node = rootRef.current;
    if (!node || typeof node.scrollIntoView !== 'function') return;
    let reduce = false;
    try {
      reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reduce = false;
    }
    node.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }, [mode]);

  /* ----------------------------- Danh sách quiz ----------------------------- */

  const courseOptions = useMemo(() => {
    const ids = new Set(quizzes.map((quiz) => quiz.courseId).filter((id) => Boolean(id)));
    const rows: Array<{ id: string; name: string }> = [];
    for (const course of snapshot.courses) {
      if (ids.has(course.id)) rows.push({ id: course.id, name: getCourseShortName(snapshot, course.id) });
    }
    for (const id of ids) {
      if (!rows.some((row) => row.id === id)) rows.push({ id, name: getCourseShortName(snapshot, id) });
    }
    return rows;
  }, [quizzes, snapshot]);

  const searchScoped = useMemo(() => {
    const needle = normalizeSearch(query.trim());
    return quizzes.filter((quiz) => {
      if (courseFilter !== 'all' && quiz.courseId !== courseFilter) return false;
      if (!needle) return true;
      const course = quiz.courseId ? getCourseShortName(snapshot, quiz.courseId) : '';
      const haystack = normalizeSearch(
        [quiz.name, quiz.description ?? '', quiz.sectionName ?? '', course].join(' '),
      );
      return haystack.includes(needle);
    });
  }, [quizzes, courseFilter, query, snapshot]);

  const statusCounts = useMemo<Record<QuizStatusFilter, number>>(() => {
    const counts: Record<QuizStatusFilter, number> = {
      all: searchScoped.length,
      open: 0,
      upcoming: 0,
      closed: 0,
      exhausted: 0,
      graded: 0,
    };
    for (const quiz of searchScoped) {
      counts[quizStatusKey(quiz, now)] += 1;
      if (typeof quiz.bestGrade === 'number' && Number.isFinite(quiz.bestGrade)) counts.graded += 1;
    }
    return counts;
  }, [searchScoped, now]);

  const filteredQuizzes = useMemo(
    () => searchScoped.filter((quiz) => matchesStatusFilter(quiz, statusFilter, now)),
    [searchScoped, statusFilter, now],
  );

  const filtersActive = courseFilter !== 'all' || statusFilter !== 'all' || query.trim() !== '';

  const clearFilters = () => {
    setCourseFilter('all');
    setStatusFilter('all');
    setQuery('');
  };

  /* ----------------------------- Phiên ôn thẻ ------------------------------ */

  const roundCards = useMemo(() => {
    if (roundIds === null) return cards;
    const byId = new Map(cards.map((card) => [card.id, card]));
    const picked = roundIds
      .map((id) => byId.get(id))
      .filter((card): card is ReviewCard => Boolean(card));
    // Thẻ trong lượt ôn vừa bị xoá hết (ví dụ ghi chú bị xoá ở tab khác) → quay về toàn bộ thẻ.
    return picked.length ? picked : cards;
  }, [cards, roundIds]);

  const safeIndex = roundCards.length ? Math.min(Math.max(index, 0), roundCards.length - 1) : 0;
  const activeCard = roundCards[safeIndex];
  const nextCards = safeIndex < roundCards.length - 1 ? roundCards.slice(safeIndex + 1, safeIndex + 3) : [];
  const progressPct = roundCards.length ? Math.round(((safeIndex + 1) / roundCards.length) * 100) : 0;

  const ratedCount = cards.filter((card) => Boolean(ratings[card.id])).length;
  const goodCount = cards.filter((card) => ratings[card.id] === 'good').length;
  const weakCards = cards.filter((card) => ratings[card.id] !== 'good');
  const weakCount = weakCards.length;
  const unratedCount = cards.length - ratedCount;
  const hasAnyRating = ratedCount > 0;
  const retryLabel = weakCount > 0 ? `Ôn lại ${weakCount} thẻ khó` : `Ôn lại tất cả ${cards.length} thẻ`;

  const showResult = mode === 'result' && cards.length > 0;
  const resultWhen = whenLabel(resultMeta?.completedAt ?? new Date().toISOString());
  const resultDuration = resultMeta?.durationMin ?? 0;

  /* ------------------------------- Hành động ------------------------------- */

  const finishSession = (nextRatings: Record<string, Rating>) => {
    if (!cards.length) return;
    const remembered = cards.filter((card) => nextRatings[card.id] === 'good').length;
    const review = cards.length - remembered;
    const unrated = cards.filter((card) => !nextRatings[card.id]).length;
    const completedAt = new Date().toISOString();
    const durationMin = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 60_000));

    setResultMeta({ completedAt, durationMin });
    setMode('result');
    setFlipped(false);
    setHistoryOpen(false);

    const entry: ReviewHistoryEntry = {
      at: completedAt,
      total: cards.length,
      remembered,
      review,
      durationMin,
    };
    const nextHistory = [entry, ...history].slice(0, HISTORY_LIMIT);
    setHistory(nextHistory);
    writeStorage(HISTORY_KEY, JSON.stringify(nextHistory));

    if (unrated > 0) {
      notify(`Đã kết thúc lượt ôn. Còn ${unrated} thẻ chưa đánh giá — bạn có thể ôn lại sau.`);
    } else if (review === 0) {
      notify(`Xong lượt ôn: ${remembered}/${cards.length} thẻ đã nhớ. Tuyệt vời!`);
    } else {
      notify(`Xong lượt ôn: ${remembered}/${cards.length} thẻ đã nhớ, ${review} thẻ cần ôn lại.`);
    }
  };

  const handleRate = (value: Rating) => {
    const card = activeCard;
    if (!card || showResult) return;
    const nextRatings = { ...ratingsRef.current, [card.id]: value };
    ratingsRef.current = nextRatings;
    setRatings(nextRatings);

    if (safeIndex >= roundCards.length - 1) {
      finishSession(nextRatings);
      return;
    }
    setIndex(safeIndex + 1);
    setFlipped(false);
  };

  const toggleFlip = () => {
    if (!activeCard) return;
    setFlipped((value) => !value);
  };

  const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleFlip();
    }
  };

  const handleSkip = () => {
    if (safeIndex >= roundCards.length - 1) return;
    setIndex(safeIndex + 1);
    setFlipped(false);
  };

  const handleFinish = () => {
    finishSession(ratingsRef.current);
  };

  const handleRetryWeak = () => {
    if (!cards.length) return;
    const weak = cards.filter((card) => ratingsRef.current[card.id] !== 'good');
    const targetIds = weak.length ? weak.map((card) => card.id) : cards.map((card) => card.id);
    const nextRatings = { ...ratingsRef.current };
    for (const id of targetIds) delete nextRatings[id];

    ratingsRef.current = nextRatings;
    setRatings(nextRatings);
    setRoundIds(targetIds);
    setIndex(0);
    setFlipped(false);
    setResultMeta(null);
    setMode('list');
    setHistoryOpen(false);
    startedAtRef.current = Date.now();
  };

  /** Từ kết quả, bấm vào một thẻ để xem lại riêng thẻ đó. */
  const handleReviewSingle = (cardId: string) => {
    if (!cards.some((card) => card.id === cardId)) return;
    setRoundIds([cardId]);
    setIndex(0);
    setFlipped(false);
    setResultMeta(null);
    setMode('list');
    setHistoryOpen(false);
    startedAtRef.current = Date.now();
  };

  const handleBackToList = () => {
    const cleared: Record<string, Rating> = {};
    ratingsRef.current = cleared;
    setRatings(cleared);
    setRoundIds(null);
    setIndex(0);
    setFlipped(false);
    setResultMeta(null);
    setMode('list');
    setHistoryOpen(false);
    startedAtRef.current = Date.now();
  };

  const handleRestart = () => {
    const cleared: Record<string, Rating> = {};
    ratingsRef.current = cleared;
    setRatings(cleared);
    setRoundIds(null);
    setIndex(0);
    setFlipped(false);
    startedAtRef.current = Date.now();
    notify('Đã làm mới lượt ôn. Bắt đầu lại từ thẻ đầu tiên nhé.');
  };

  const handleClearHistory = () => {
    setHistory([]);
    writeStorage(HISTORY_KEY, null);
  };

  const handleHistoryFromResult = () => {
    handleBackToList();
    setHistoryOpen(true);
  };

  /* -------------------------------- Render -------------------------------- */

  if (showResult) {
    const weakPreview = weakCards.slice(0, 2);
    const weakMore = weakCards.length - weakPreview.length;

    return (
      <div className="page review-page" ref={rootRef}>
        <header className="page-heading review-heading">
          <div>
            <h1>Kết quả phiên ôn</h1>
            <p>
              Phiên ôn cá nhân · {courseScopeLabel(snapshot, cards)} · {resultWhen}
            </p>
          </div>
          <div className="page-heading-actions review-heading-actions">
            <button type="button" className="btn btn-ghost review-back-btn" onClick={handleBackToList}>
              <ArrowLeft size={15} aria-hidden="true" /> Về danh sách quiz
            </button>
          </div>
        </header>

        <section className="review-result-hero" aria-labelledby="review-result-title">
          <span className="review-result-hero-icon" aria-hidden="true">
            <CheckCircle2 size={26} />
          </span>
          <div className="review-result-hero-copy">
            <h2 id="review-result-title">Xong một lượt ôn rồi, {firstName}!</h2>
            <p>
              <strong>
                {goodCount} / {cards.length}
              </strong>{' '}
              thẻ đã nhớ · <strong>{weakCount}</strong> thẻ cần ôn lại
              {unratedCount > 0 ? ` (${unratedCount} chưa đánh giá)` : ''}
              {resultDuration > 0 ? ` · ${resultDuration} phút` : ''}
            </p>
            <button type="button" className="btn review-retry-cta" onClick={handleRetryWeak}>
              <RotateCcw size={15} aria-hidden="true" /> {retryLabel}
            </button>
          </div>
        </section>

        <div className="review-result-grid">
          <section className="panel review-result-panel" aria-labelledby="review-result-list-title">
            <div className="review-panel-head">
              <h2 id="review-result-list-title">Kết quả từng thẻ</h2>
              <p>Tự đánh giá trong phiên này — bấm vào một thẻ để xem lại.</p>
            </div>
            <ul className="review-result-list">
              {cards.map((card) => (
                <li key={card.id}>
                  <button
                    type="button"
                    className="review-result-row"
                    onClick={() => handleReviewSingle(card.id)}
                    aria-label={`Xem lại thẻ: ${card.front}`}
                  >
                    <span className="review-result-row-icon" aria-hidden="true">
                      <NotebookPen size={17} />
                    </span>
                    <span className="review-result-row-main">
                      <strong>{card.front}</strong>
                      <small>
                        {cardTagLabel(card)} · {cardCourseLabel(snapshot, card)}
                      </small>
                    </span>
                    <RatingPill rating={ratings[card.id]} />
                    <ChevronRight size={15} className="review-result-row-chevron" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <aside className="panel review-result-side" aria-labelledby="review-result-side-title">
            <div className="review-panel-head">
              <h2 id="review-result-side-title">Ôn tiếp thẻ nào?</h2>
              <p>Gợi ý cho lượt ôn tiếp theo.</p>
            </div>

            <div className={`review-focus-callout${weakCount === 0 ? ' is-clear' : ''}`}>
              <strong>
                {weakCount > 0 ? (
                  <>
                    <Sparkles size={15} aria-hidden="true" /> {weakCount} thẻ cần xem lại
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} aria-hidden="true" /> Đã nhớ hết {cards.length} thẻ
                  </>
                )}
              </strong>
              <p>
                {weakCount > 0
                  ? `Ưu tiên: ${weakPreview.map((card) => card.front).join(' · ')}${
                      weakMore > 0 ? ` và ${weakMore} thẻ khác` : ''
                    }.`
                  : 'Bạn có thể ôn lại toàn bộ nếu muốn chắc hơn trước khi rời trang.'}
              </p>
            </div>

            <div className="review-result-actions">
              <button type="button" className="btn btn-primary review-result-retry" onClick={handleRetryWeak}>
                <RotateCcw size={15} aria-hidden="true" /> {retryLabel}
              </button>
              <a className="btn btn-ghost review-result-notes" href="#/notes">
                <BookOpenCheck size={15} aria-hidden="true" /> Xem ghi chú nguồn
              </a>
            </div>

            <div className="review-result-saved">
              <h3>Phiên đã lưu trên máy</h3>
              <p>Kết quả phiên ôn được lưu riêng trên máy này, không cộng vào nhật ký học tập.</p>
              <button type="button" className="review-history-link" onClick={handleHistoryFromResult}>
                <History size={14} aria-hidden="true" /> Xem lịch sử ôn
                <ChevronRight size={13} aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="page review-page" ref={rootRef}>
      <header className="page-heading review-heading">
        <div>
          <h1>Ôn tập &amp; Quiz</h1>
          <p>Lịch quiz từ UTH và thẻ ôn tập cá nhân nằm trong cùng một chỗ.</p>
        </div>
        <div className="page-heading-actions review-heading-actions">
          <button
            type="button"
            className={`btn btn-ghost review-history-toggle${historyOpen ? ' is-open' : ''}`}
            aria-expanded={historyOpen}
            aria-controls="review-history-panel"
            onClick={() => setHistoryOpen((open) => !open)}
          >
            <History size={15} aria-hidden="true" /> Lịch sử ôn
            {history.length > 0 && <span className="review-history-count">{history.length}</span>}
          </button>
        </div>
      </header>

      {historyOpen && (
        <section className="panel review-history" id="review-history-panel" aria-label="Lịch sử ôn">
          <div className="review-history-head">
            <div>
              <h2>Lịch sử ôn</h2>
              <p>Những lượt ôn đã hoàn tất, lưu riêng trên máy này.</p>
            </div>
            <button
              type="button"
              className="review-icon-btn"
              onClick={() => setHistoryOpen(false)}
              aria-label="Đóng lịch sử ôn"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          {history.length === 0 ? (
            <p className="review-history-empty">
              Chưa có lượt ôn nào được lưu. Hoàn thành một lượt ôn để xem lại kết quả tại đây.
            </p>
          ) : (
            <ul className="review-history-list">
              {history.map((entry, position) => (
                <li key={`${entry.at}-${position}`}>
                  <span className="review-history-when">
                    <History size={13} aria-hidden="true" /> {shortWhen(entry.at)}
                  </span>
                  <span className="review-history-stats">
                    <strong>
                      {entry.remembered}/{entry.total}
                    </strong>{' '}
                    thẻ đã nhớ · {entry.review} cần ôn lại
                    {entry.durationMin > 0 ? ` · ${entry.durationMin} phút` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {history.length > 0 && (
            <button type="button" className="review-history-clear" onClick={handleClearHistory}>
              <X size={13} aria-hidden="true" /> Xoá lịch sử
            </button>
          )}
        </section>
      )}

      <div className="review-layout">
        {/* --------------------------- Quiz theo môn --------------------------- */}
        <section className="panel review-quiz-panel" aria-labelledby="review-quiz-title" aria-busy={learningSyncing}>
          <div className="review-panel-head review-quiz-head">
            <div>
              <h2 id="review-quiz-title">Quiz theo môn</h2>
              <p>Hạn, thời lượng, lượt làm và điểm lấy từ UTH khi có dữ liệu.</p>
            </div>
            {quizzes.length > 0 && (
              <span className="review-count-pill">
                {filteredQuizzes.length === quizzes.length
                  ? `${quizzes.length} quiz`
                  : `${filteredQuizzes.length}/${quizzes.length} quiz`}
              </span>
            )}
          </div>

          {quizzes.length > 0 && (
            <div className="review-filters" role="search" aria-label="Lọc quiz">
              <div className="review-field review-field-select">
                <select
                  value={courseFilter}
                  onChange={(event) => setCourseFilter(event.target.value)}
                  aria-label="Lọc quiz theo môn"
                >
                  <option value="all">Tất cả môn</option>
                  {courseOptions.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </div>

              <div className="review-field review-field-select">
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as QuizStatusFilter)}
                  aria-label="Lọc quiz theo trạng thái"
                >
                  {STATUS_FILTERS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label} ({statusCounts[item.value]})
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </div>

              <div className="review-field review-field-search">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Tìm quiz..."
                  aria-label="Tìm quiz theo tên, mô tả hoặc môn"
                />
                {query !== '' && (
                  <button
                    type="button"
                    className="review-search-clear"
                    onClick={() => setQuery('')}
                    aria-label="Xoá tìm kiếm"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

  {snapshot.library?.sync?.partial &&
    (snapshot.library.sync.sources?.quizzes === false || (snapshot.library.sync.failedCourseIds?.length ?? 0) > 0) && (
            <div className="review-sync-warning" role="status">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>Lần đồng bộ gần nhất chưa đầy đủ — danh sách quiz có thể còn thiếu.</span>
            </div>
          )}

          {filtersActive && filteredQuizzes.length > 0 && (
            <div className="review-filter-state">
              <span>
                Đang hiển thị <strong>{filteredQuizzes.length}</strong> / {quizzes.length} quiz
              </span>
              <button type="button" className="review-clear-filters" onClick={clearFilters}>
                Xoá bộ lọc
              </button>
            </div>
          )}

          {quizzes.length === 0 ? (
            <div className="review-empty review-quiz-empty">
              <span className="review-empty-icon" aria-hidden="true">
                <ClipboardList size={24} />
              </span>
              <h3>Chưa có quiz nào từ UTH</h3>
              <p>
                Đồng bộ học liệu để DuDu lấy danh sách quiz, hạn làm, thời lượng và lượt làm của bạn về máy.
              </p>
              <div className="review-empty-actions">
                <button
                  type="button"
                  className="btn btn-primary review-sync-cta"
                  onClick={() => onLearningSync()}
                  disabled={learningSyncing}
                >
                  <RefreshCw size={15} className={learningSyncing ? 'spin' : undefined} aria-hidden="true" />
                  {learningSyncing ? 'Đang đồng bộ học liệu…' : 'Đồng bộ học liệu UTH'}
                </button>
                <a className="review-text-link" href="#/sync">
                  Mở Trung tâm đồng bộ <ChevronRight size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : filteredQuizzes.length === 0 ? (
            <div className="review-empty review-quiz-empty">
              <span className="review-empty-icon" aria-hidden="true">
                <Search size={22} />
              </span>
              <h3>Không có quiz nào khớp bộ lọc</h3>
              <p>Thử chọn môn khác, đổi trạng thái hoặc tìm bằng từ khoá ngắn hơn nhé.</p>
              <div className="review-empty-actions">
                <button type="button" className="btn btn-ghost review-clear-filters-btn" onClick={clearFilters}>
                  <RotateCcw size={14} aria-hidden="true" /> Xoá bộ lọc
                </button>
              </div>
            </div>
          ) : (
            <ul className="review-quiz-list">
              {filteredQuizzes.map((quiz) => {
                const meta = quizStatusMeta(quiz, now);
                const statusKey = quizStatusKey(quiz, now);
                const courseName = quiz.courseId ? getCourseShortName(snapshot, quiz.courseId) : 'Môn học';
                const url = safeUrl(quiz.url);
                return (
                  <li key={quiz.id} className={`review-quiz-row review-quiz-row-${statusKey}`}>
                    <div className="review-quiz-main">
                      <span className={`review-quiz-icon review-tone-${meta.tone}`} aria-hidden="true">
                        <ClipboardList size={18} />
                      </span>
                      <div className="review-quiz-copy">
                        <div className="review-quiz-title-row">
                          <h3>{quiz.name}</h3>
                          <span className={`review-pill review-pill-${meta.tone}`}>{meta.label}</span>
                        </div>
                        <p className="review-quiz-sub">
                          {courseName} <span aria-hidden="true">·</span> {quizScheduleLabel(quiz, now)}
                        </p>
                      </div>
                    </div>
                    <div className="review-quiz-foot">
                      <div className="review-quiz-meta">
                        <span title="Thời lượng làm bài">{quizDurationLabel(quiz)}</span>
                        <span title="Số lượt đã làm / được phép">{quizAttemptsLabel(quiz)}</span>
                        <span title="Điểm cao nhất / thang điểm">{quizGradeLabel(quiz)}</span>
                      </div>
                      {url ? (
                        <a
                          className="btn btn-ghost review-open-quiz"
                          href={url}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          Mở quiz UTH <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                      ) : (
                        <span
                          className="btn btn-ghost review-open-quiz is-disabled"
                          aria-disabled="true"
                          title="Quiz này chưa có đường dẫn UTH"
                        >
                          Chưa có link UTH
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {quizzes.length > 0 && (
            <div className="review-quiz-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <div>
                <strong>Lượt làm hiển thị theo dữ liệu nguồn</strong>
                <p>
                  Quiz mở trên UTH. Phiên ôn cá nhân được lưu riêng trên máy, không ghi vào nhật ký học tập.
                </p>
                {snapshot.library?.syncedAt && (
                  <span className="review-quiz-synced">
                    <Clock3 size={12} aria-hidden="true" /> Đồng bộ UTH {formatRelativeSync(snapshot.library.syncedAt, now)}
                  </span>
                )}
              </div>
            </div>
          )}
        </section>

        {/* ------------------------------ Ôn nhanh ------------------------------ */}
        <section className="panel review-quick-panel" aria-labelledby="review-quick-title">
          <div className="review-panel-head">
            <h2 id="review-quick-title">Ôn nhanh</h2>
            <p>Thẻ từ ghi chú cá nhân và điểm yếu.</p>
          </div>

          {activeCard ? (
            <>
              <div className="review-progress-head">
                <span className="review-course-chip" title={cardCourseLabel(snapshot, activeCard)}>
                  <BookOpenCheck size={13} aria-hidden="true" />
                  <span>{cardCourseLabel(snapshot, activeCard)}</span>
                </span>
                <span className="review-progress-count" aria-live="polite">
                  Thẻ {safeIndex + 1} / {roundCards.length}
                </span>
              </div>
              <div
                className="review-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={roundCards.length}
                aria-valuenow={safeIndex + 1}
                aria-label={`Tiến độ lượt ôn: thẻ ${safeIndex + 1} trên ${roundCards.length}`}
              >
                <i style={{ width: `${progressPct}%` }} />
              </div>

              <div
                className={`review-card${flipped ? ' is-flipped' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={flipped}
                aria-label={
                  flipped
                    ? `Mặt đáp án của thẻ “${activeCard.front}” — bấm để lật lại câu hỏi`
                    : `Mặt câu hỏi của thẻ “${activeCard.front}” — bấm để xem đáp án`
                }
                onClick={toggleFlip}
                onKeyDown={handleCardKeyDown}
              >
                <div className="review-card-top">
                  <span className="review-card-tag">{cardTagLabel(activeCard)}</span>
                  <span className={`review-card-side${flipped ? ' is-answer' : ''}`}>
                    {flipped ? 'Mặt đáp án' : 'Mặt câu hỏi'}
                  </span>
                </div>

                <div
                  className="review-card-body"
                  key={`${activeCard.id}-${flipped ? 'back' : 'front'}`}
                >
                  {flipped ? (
                    <>
                      <p className="review-card-back">{activeCard.back || 'Ghi chú này chưa có nội dung.'}</p>
                      <p className="review-card-source">
                        <BookOpenCheck size={13} aria-hidden="true" /> Nguồn: {cardSourceLabel(snapshot, activeCard)}
                      </p>
                    </>
                  ) : (
                    <>
                      <h3 className="review-card-front">{activeCard.front}</h3>
                      <p className="review-card-hint">
                        <Sparkles size={14} aria-hidden="true" /> {cardHint(activeCard)}
                      </p>
                      <p className="review-card-tap">
                        <RotateCcw size={13} aria-hidden="true" /> Nhấn vào thẻ hoặc bấm “Lật thẻ” để xem đáp án.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-ghost review-flip"
                onClick={toggleFlip}
                aria-pressed={flipped}
              >
                <RotateCcw size={15} aria-hidden="true" /> {flipped ? 'Lật lại' : 'Lật thẻ'}
              </button>

              <div className="review-rate">
                <div className="review-rate-head">
                  <strong>Bạn nhớ đến đâu?</strong>
                  <span>
                    {flipped
                      ? 'Chọn mức độ — DuDu tự sang thẻ kế tiếp.'
                      : 'Lật thẻ để đối chiếu đáp án trước khi tự đánh giá.'}
                  </span>
                </div>
                <div
                  className="review-rate-options"
                  role="group"
                  aria-label={`Tự đánh giá mức độ nhớ cho thẻ: ${activeCard.front}`}
                >
                  {RATING_ORDER.map((value) => {
                    const meta = RATING_META[value];
                    const selected = ratings[activeCard.id] === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={`review-rate-btn review-rate-${value}${selected ? ' is-selected' : ''}`}
                        aria-pressed={selected}
                        onClick={() => handleRate(value)}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="review-next">
                <div className="review-next-head">
                  <h3>{nextCards.length === 2 ? 'Hai thẻ tiếp theo' : nextCards.length === 1 ? 'Thẻ tiếp theo' : 'Sắp hết lượt'}</h3>
                  {safeIndex < roundCards.length - 1 && (
                    <button type="button" className="review-skip" onClick={handleSkip}>
                      Bỏ qua thẻ này <ChevronRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
                {nextCards.length > 0 ? (
                  <p className="review-next-list">
                    {nextCards.map((card, position) => (
                      <span key={card.id}>
                        {position > 0 && (
                          <span className="review-next-sep" aria-hidden="true">
                            ·
                          </span>
                        )}
                        {card.front}
                      </span>
                    ))}
                  </p>
                ) : (
                  <p className="review-next-empty">Bạn đang ở thẻ cuối của lượt ôn này.</p>
                )}
              </div>

              <div className="review-card-foot">
                <button type="button" className="btn btn-ghost review-finish" onClick={handleFinish}>
                  Kết thúc và xem kết quả <ArrowRight size={15} aria-hidden="true" />
                </button>
                <div className="review-card-foot-meta">
                  <span className="review-autosave">Tiến độ được lưu trên máy này</span>
                  {(hasAnyRating || safeIndex > 0) && (
                    <button type="button" className="review-restart" onClick={handleRestart}>
                      <RotateCcw size={12} aria-hidden="true" /> Làm lại từ đầu
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="review-empty review-cards-empty">
              <span className="review-empty-icon" aria-hidden="true">
                <NotebookPen size={24} />
              </span>
              <h3>Chưa có thẻ ôn tập</h3>
              <p>
                Thêm ghi chú và bật “Đưa vào Ôn nhanh” để tạo thẻ ôn tập cá nhân. Khi chưa có ghi chú, DuDu
                sẽ tự gợi ý thẻ từ các đầu điểm yếu.
              </p>
              <div className="review-empty-actions">
                <a className="btn btn-primary" href="#/notes">
                  <NotebookPen size={15} aria-hidden="true" /> Mở ghi chú
                </a>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
