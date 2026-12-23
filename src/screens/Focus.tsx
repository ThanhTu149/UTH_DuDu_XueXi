import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock3,
  Coffee,
  Flame,
  Pause,
  Play,
  Square,
} from 'lucide-react';
import type { FocusSession, Snapshot } from '../types';
import { addStudyMinutes, getStudyStreak, getWeekStudy } from '../lib/analytics';
import {
  formatDayMonth,
  formatDue,
  formatMinutesWords,
  formatTimeVN,
  formatWeekday,
  startOfDay,
} from '../lib/date';
import { getContinueMaterials, getUpcomingAssignments } from '../lib/learning';
import './focus.css';

type SnapshotUpdater = Snapshot | ((previous: Snapshot) => Snapshot);

export interface FocusProps {
  snapshot: Snapshot;
  onUpdateSnapshot: (updater: SnapshotUpdater) => void;
  notify: (message: string, isError?: boolean) => void;
}

type DurationMinutes = 25 | 50;
const DURATION_OPTIONS: DurationMinutes[] = [25, 50];

type TargetKind = 'free' | 'assignment' | 'material';

/** Việc được gắn với phiên. Được "đóng băng" lúc bắt đầu để nhật ký không đổi tên giữa chừng. */
interface FocusTarget {
  key: string;
  kind: TargetKind;
  label: string;
  courseId?: string;
  courseName?: string;
  materialId?: string;
  taskId?: string;
  dueAt?: string;
}

interface ActiveSession {
  status: 'running' | 'paused';
  durationMin: DurationMinutes;
  target: FocusTarget;
  /** Epoch ms của lần bắt đầu đầu tiên. */
  startedAt: number;
  /** Mốc kết thúc khi đang chạy; null khi tạm dừng. */
  endsAt: number | null;
  /** Thời gian còn lại (ms) tại lúc tạm dừng. */
  remainingMs: number;
}

interface RecentFocusRow {
  id: string;
  label: string;
  course?: string;
  when: string;
  minutes: number;
}

const FREE_TARGET: FocusTarget = {
  key: 'free',
  kind: 'free',
  label: 'Tập trung tự do',
};

const RECENT_LIMIT = 5;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const ACTIVE_SESSION_KEY = 'dudu.focus.active.v1';

function readActiveSession(): ActiveSession | null {
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_SESSION_KEY);
    const saved = raw ? JSON.parse(raw) as Partial<ActiveSession> | null : null;
    if (!saved || (saved.durationMin !== 25 && saved.durationMin !== 50)) return null;
    if (!Number.isFinite(saved.startedAt) || !Number.isFinite(saved.remainingMs)) return null;
    if (!saved.target || typeof saved.target.key !== 'string' || typeof saved.target.label !== 'string') return null;
    if (saved.target.kind !== 'free' && saved.target.kind !== 'assignment' && saved.target.kind !== 'material') return null;
    if (saved.status === 'paused' && saved.endsAt === null) return saved as ActiveSession;
    if (saved.status === 'running' && Number.isFinite(saved.endsAt)) return saved as ActiveSession;
    return null;
  } catch {
    return null;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function resolveCourseName(snapshot: Snapshot, courseId: string | undefined): string | undefined {
  if (!courseId) return undefined;
  const course = snapshot.courses.find((item) => item.id === courseId);
  return course?.shortName || course?.name || undefined;
}

function buildTargets(snapshot: Snapshot): FocusTarget[] {
  const targets: FocusTarget[] = [FREE_TARGET];

  for (const assignment of getUpcomingAssignments(snapshot, 8)) {
    targets.push({
      key: `assignment:${assignment.id}`,
      kind: 'assignment',
      label: assignment.name,
      courseId: assignment.courseId,
      courseName: resolveCourseName(snapshot, assignment.courseId),
      taskId: assignment.id,
      dueAt: assignment.dueAt,
    });
  }

  for (const material of getContinueMaterials(snapshot, 8)) {
    targets.push({
      key: `material:${material.id}`,
      kind: 'material',
      label: material.name,
      courseId: material.courseId,
      courseName: resolveCourseName(snapshot, material.courseId),
      materialId: material.id,
    });
  }

  return targets;
}

function formatTargetDue(dueAt: string | undefined, now: Date): string | undefined {
  if (!dueAt) return undefined;
  const due = new Date(dueAt);
  if (!Number.isFinite(due.getTime())) return undefined;
  if (due.getTime() < now.getTime()) return formatDue(dueAt, now);

  const dayDiff = Math.round((startOfDay(due).getTime() - startOfDay(now).getTime()) / MS_PER_DAY);
  const time = formatTimeVN(due);
  if (dayDiff === 0) return `Hạn hôm nay, ${time}`;
  if (dayDiff === 1) return `Hạn ngày mai, ${time}`;
  return `Hạn ${formatDayMonth(due)}, ${time}`;
}

function targetOptionLabel(target: FocusTarget, now: Date): string {
  if (target.kind === 'free') return target.label;
  const detail =
    target.kind === 'assignment' ? formatTargetDue(target.dueAt, now) ?? 'Chưa có hạn' : 'Học liệu chưa đọc';
  const tail = [target.courseName, detail].filter(Boolean).join(' · ');
  return tail ? `${target.label} — ${tail}` : target.label;
}

function targetMetaLine(target: FocusTarget, now: Date): string {
  if (target.kind === 'free') return 'Không gắn môn · Tập trung theo nhịp của bạn';
  if (target.kind === 'assignment') {
    return [target.courseName, formatTargetDue(target.dueAt, now) ?? 'Chưa có hạn'].filter(Boolean).join(' · ');
  }
  return [target.courseName, 'Học liệu chưa đọc'].filter(Boolean).join(' · ');
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds} giây`;
  if (seconds === 0) return `${minutes} phút`;
  return `${minutes} phút ${seconds} giây`;
}

function formatSessionWhen(value: string, now: Date): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Không rõ thời gian';
  const dayDiff = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / MS_PER_DAY);
  const time = formatTimeVN(date);
  if (dayDiff === 0) return `Hôm nay, ${time}`;
  if (dayDiff === 1) return `Hôm qua, ${time}`;
  if (dayDiff > 1 && dayDiff < 7) return `${formatWeekday(date)}, ${time}`;
  return `${formatDayMonth(date)}, ${time}`;
}

function buildRecentSessions(snapshot: Snapshot, now: Date): RecentFocusRow[] {
  const sessions = [...(snapshot.focusSessions ?? [])];
  const stamp = (session: FocusSession): number => {
    const ended = Date.parse(session.endedAt || '');
    if (Number.isFinite(ended)) return ended;
    const started = Date.parse(session.startedAt || '');
    return Number.isFinite(started) ? started : 0;
  };
  sessions.sort((a, b) => stamp(b) - stamp(a));

  const courseNames = new Map(snapshot.courses.map((course) => [course.id, course.shortName || course.name]));
  const materialCourse = new Map((snapshot.library?.materials ?? []).map((material) => [material.id, material.courseId]));

  return sessions.slice(0, RECENT_LIMIT).map((session) => {
    const courseId = session.courseId ?? (session.materialId ? materialCourse.get(session.materialId) : undefined);
    const knownCourse = courseId ? courseNames.get(courseId) : undefined;
    const minutes = Number.isFinite(session.minutes) ? Math.max(0, Math.round(session.minutes)) : 0;
    return {
      id: session.id,
      label: session.label || 'Phiên tập trung',
      course: knownCourse ?? (courseId ? 'Môn đã gỡ khỏi danh sách' : undefined),
      when: formatSessionWhen(session.endedAt || session.startedAt, now),
      minutes,
    };
  });
}

function createFocusSessionId(existing: FocusSession[] | undefined, at: number): string {
  const used = new Set((existing ?? []).map((session) => session.id));
  let id = `focus-${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  while (used.has(id)) {
    id = `focus-${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
  return id;
}

/** Thời gian còn lại tính từ timestamp thật, không phụ thuộc số lần tick. */
function remainingFor(session: ActiveSession, at: number): number {
  const total = session.durationMin * MS_PER_MINUTE;
  if (session.status === 'paused') return clamp(session.remainingMs, 0, total);
  const endsAt = session.endsAt ?? at;
  return clamp(endsAt - at, 0, total);
}

export function Focus({ snapshot, onUpdateSnapshot, notify }: FocusProps) {
  const targets = useMemo(() => buildTargets(snapshot), [snapshot]);
  const targetKeys = useMemo(() => new Set(targets.map((target) => target.key)), [targets]);

  const [durationMin, setDurationMin] = useState<DurationMinutes>(25);
  const [selectedKey, setSelectedKey] = useState<string>(() => targets.find((target) => target.kind !== 'free')?.key ?? 'free');
  const [session, setSessionState] = useState(readActiveSession);
  const [clock, setClock] = useState<number>(() => Date.now());

  const completingRef = useRef(false);
  const setSession = useCallback((next: ActiveSession | null) => {
    setSessionState(next);
    try {
      // Giữ bộ đếm khi chuyển màn hoặc tải lại cùng cửa sổ dashboard.
      if (next) window.sessionStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(next));
      else window.sessionStorage.removeItem(ACTIVE_SESSION_KEY);
    } catch {
      // Khi storage bị chặn, phiên hiện tại vẫn tiếp tục trong bộ nhớ.
    }
  }, []);

  const now = new Date(clock);
  const weeklyGoalRaw = Number(snapshot.settings?.weeklyStudyGoalMinutes ?? 0);
  const weeklyGoal = Number.isFinite(weeklyGoalRaw) && weeklyGoalRaw > 0 ? Math.round(weeklyGoalRaw) : 0;
  const week = getWeekStudy(snapshot, now);
  const streak = getStudyStreak(snapshot, now);
  const weekRatio = weeklyGoal > 0 ? Math.min(1, week.total / weeklyGoal) : 0;
  const weekPercent = Math.round(weekRatio * 100);
  const weekBarWidth = week.total > 0 ? Math.max(3, weekPercent) : 0;
  const weekDays = week.days;
  const maxDayMinutes = Math.max(1, ...weekDays.map((day) => day.minutes));
  const recent = useMemo(() => buildRecentSessions(snapshot, new Date(clock)), [snapshot, clock]);

  const selectedTarget = useMemo(
    () => targets.find((target) => target.key === selectedKey) ?? targets[0] ?? FREE_TARGET,
    [selectedKey, targets],
  );
  const displayTarget = session ? session.target : selectedTarget;
  const activeKey = session ? session.target.key : selectedTarget.key;

  const activeDuration = session ? session.durationMin : durationMin;
  const totalMs = activeDuration * MS_PER_MINUTE;
  const remainingMs = session ? remainingFor(session, clock) : totalMs;
  const elapsedMs = Math.max(0, totalMs - remainingMs);
  const progressPercent = totalMs > 0 ? clamp(elapsedMs / totalMs, 0, 1) * 100 : 0;
  const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const clockText = formatClock(remainingSeconds);

  const isRunning = session?.status === 'running';
  const isPaused = session?.status === 'paused';

  const statusClass = isRunning ? 'is-running' : isPaused ? 'is-paused' : 'is-idle';
  const statusLabel = isRunning ? 'Đang chạy' : isPaused ? 'Tạm dừng' : 'Sẵn sàng';
  const timerEyebrow = isPaused ? 'ĐÃ TẠM DỪNG' : 'TẬP TRUNG';
  const timerCaption = isRunning || isPaused ? `còn lại / ${activeDuration} phút` : `sẵn sàng / ${activeDuration} phút`;

  const rawTerm = snapshot.profile?.termLabel ?? '';
  const termName = rawTerm.split('·')[0]?.trim() ?? '';
  const journalSubtitle = termName ? `${termName} · Tuần này` : 'Tuần này';

  const assignmentTargets = targets.filter((target) => target.kind === 'assignment');
  const materialTargets = targets.filter((target) => target.kind === 'material');
  const hasSuggestedTargets = assignmentTargets.length > 0 || materialTargets.length > 0;
  const frozenTargetMissing = Boolean(session && !targetKeys.has(session.target.key));

  // Nếu snapshot đổi (đồng bộ UTH) làm mất việc đang chọn khi chưa chạy → lùi về gợi ý đầu tiên.
  useEffect(() => {
    if (session) return;
    if (!targets.some((target) => target.key === selectedKey)) {
      setSelectedKey(targets.find((target) => target.kind !== 'free')?.key ?? 'free');
    }
  }, [selectedKey, session, targets]);

  // Khi không chạy, nhịp 30 giây chỉ để nhãn "Hôm nay / Hôm qua" và tuần không bị cũ qua nửa đêm.
  useEffect(() => {
    if (session?.status === 'running') return;
    const interval = window.setInterval(() => setClock(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, [session?.status]);

  const finishSession = useCallback(
    (active: ActiveSession, minutes: number, completed: boolean) => {
      if (completingRef.current) return;
      completingRef.current = true;

      const target = active.target;
      onUpdateSnapshot((prev) => {
        const endedAt = new Date();
        const record: FocusSession = {
          id: createFocusSessionId(prev.focusSessions, endedAt.getTime()),
          label: target.label,
          ...(target.courseId ? { courseId: target.courseId } : {}),
          ...(target.materialId ? { materialId: target.materialId } : {}),
          ...(target.taskId ? { taskId: target.taskId } : {}),
          minutes,
          startedAt: new Date(active.startedAt).toISOString(),
          endedAt: endedAt.toISOString(),
          source: 'pomodoro',
        };
        return {
          ...prev,
          studyLog: addStudyMinutes(prev.studyLog, new Date(), minutes),
          focusSessions: [...(prev.focusSessions ?? []), record],
        };
      });

      setSession(null);
      setClock(Date.now());
      notify(
        completed
          ? `Hết giờ! Đã ghi ${minutes} phút "${target.label}" vào nhật ký tập trung.`
          : `Đã ghi ${minutes} phút tập trung vào nhật ký. Nghỉ một chút rồi học tiếp nhé!`,
      );
    },
    [notify, onUpdateSnapshot, setSession],
  );

  // Đồng hồ đếm ngược lấy mốc thật `endsAt`: tab ẩn / interval bị bóp vẫn đúng khi quay lại.
  useEffect(() => {
    if (!session || session.status !== 'running' || session.endsAt == null) return;
    const endsAt = session.endsAt;

    const check = () => {
      const at = Date.now();
      setClock(at);
      if (at >= endsAt) finishSession(session, session.durationMin, true);
    };

    // Lượt tick đầu diễn ra sau khi App đã nạp snapshot; phiên cũ có thể đã hết hạn khi F5.
    const interval = window.setInterval(check, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', check);
    };
  }, [finishSession, session]);

  const startSession = useCallback(() => {
    if (session) return;
    completingRef.current = false;
    const at = Date.now();
    setClock(at);
    setSession({
      status: 'running',
      durationMin,
      target: selectedTarget,
      startedAt: at,
      endsAt: at + durationMin * MS_PER_MINUTE,
      remainingMs: durationMin * MS_PER_MINUTE,
    });
  }, [durationMin, selectedTarget, session, setSession]);

  const pauseSession = useCallback(() => {
    if (!session || session.status !== 'running') return;
    const at = Date.now();
    const remaining = remainingFor(session, at);
    if (remaining <= 0) {
      finishSession(session, session.durationMin, true);
      return;
    }
    setClock(at);
    setSession({ ...session, status: 'paused', endsAt: null, remainingMs: remaining });
  }, [finishSession, session, setSession]);

  const resumeSession = useCallback(() => {
    if (!session || session.status !== 'paused') return;
    const remaining = clamp(session.remainingMs, 0, session.durationMin * MS_PER_MINUTE);
    if (remaining <= 0) {
      finishSession(session, session.durationMin, true);
      return;
    }
    const at = Date.now();
    setClock(at);
    setSession({ ...session, status: 'running', endsAt: at + remaining, remainingMs: remaining });
  }, [finishSession, session, setSession]);

  const endSession = useCallback(() => {
    if (!session || completingRef.current) return;
    const at = Date.now();
    const total = session.durationMin * MS_PER_MINUTE;
    const remaining = remainingFor(session, at);
    const elapsed = Math.max(0, total - remaining);

    // Đã chạm giờ hoặc quá giờ (interval chưa kịp tick) → coi như hoàn thành, không hỏi lại.
    if (elapsed >= total) {
      finishSession(session, session.durationMin, true);
      return;
    }

    const hasMinute = elapsed >= MS_PER_MINUTE;
    const minutes = Math.min(session.durationMin, Math.max(1, Math.round(elapsed / MS_PER_MINUTE)));
    const confirmed = window.confirm(
      hasMinute
        ? `Kết thúc phiên tập trung sớm?\n\nBạn đã tập trung ${formatElapsed(elapsed)} cho "${session.target.label}".\nDuDu sẽ ghi ${minutes} phút vào nhật ký học tập.`
        : `Kết thúc phiên tập trung?\n\nBạn mới tập trung ${formatElapsed(elapsed)}. Phiên dưới 1 phút sẽ không được ghi vào nhật ký.`,
    );
    if (!confirmed) return;

    if (!hasMinute) {
      completingRef.current = true;
      setSession(null);
      setClock(Date.now());
      notify('Phiên chưa đủ 1 phút nên không được ghi vào nhật ký. Bạn có thể bắt đầu lại nhé.');
      return;
    }

    finishSession(session, minutes, false);
  }, [finishSession, notify, session, setSession]);

  const chooseDuration = (minutes: DurationMinutes) => {
    if (session) return;
    setDurationMin(minutes);
    setClock(Date.now());
  };

  return (
    <div className="page focus-page">
      <header className="page-heading focus-heading">
        <div>
          <h1>Tập trung</h1>
          <p>Giữ một việc trước mắt. DuDu ghi phiên học vào nhật ký khi phiên kết thúc.</p>
        </div>
        <div className="page-heading-actions">
          <a className="focus-head-link" href="#/calendar">
            <CalendarDays size={15} aria-hidden="true" />
            Mở nhật ký học
          </a>
        </div>
      </header>

      <div className="focus-layout">
        <section className="focus-panel focus-session-panel" aria-labelledby="focus-session-title">
          <header className="focus-panel-head">
            <h2 id="focus-session-title">Phiên tập trung</h2>
            <p>Gắn lượt học này với bài tập hoặc học liệu.</p>
          </header>

          <div className="focus-field">
            <label className="focus-label" htmlFor="focus-target-select">
              Bạn muốn tập trung vào việc gì?
            </label>
            <div className="focus-select-wrap">
              <select
                id="focus-target-select"
                className="focus-select"
                value={activeKey}
                onChange={(event) => {
                  if (session) return;
                  setSelectedKey(event.target.value);
                  setClock(Date.now());
                }}
                disabled={Boolean(session)}
                title={targetOptionLabel(displayTarget, now)}
                aria-describedby="focus-target-hint"
              >
                {frozenTargetMissing && session && (
                  <option value={session.target.key}>{`${session.target.label} · phiên đang chạy`}</option>
                )}
                <option value="free">Tập trung tự do</option>
                {assignmentTargets.length > 0 && (
                  <optgroup label="Bài tập cần nộp">
                    {assignmentTargets.map((target) => (
                      <option key={target.key} value={target.key}>
                        {targetOptionLabel(target, now)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {materialTargets.length > 0 && (
                  <optgroup label="Học liệu chưa đọc">
                    {materialTargets.map((target) => (
                      <option key={target.key} value={target.key}>
                        {targetOptionLabel(target, now)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <ChevronDown className="focus-select-chevron" size={16} aria-hidden="true" />
            </div>

            <div className="focus-target-hint" id="focus-target-hint">
              <span className="focus-target-hint-icon" aria-hidden="true">
                <BookOpen size={13} />
              </span>
              {displayTarget.kind === 'free' ? (
                <span>Không gắn môn học hay deadline — chỉ cần tập trung.</span>
              ) : (
                <>
                  <strong>{displayTarget.courseName || 'Môn học'}</strong>
                  <span className="focus-target-hint-sep" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {displayTarget.kind === 'assignment'
                      ? formatTargetDue(displayTarget.dueAt, now) ?? 'Chưa có hạn'
                      : 'Học liệu chưa đọc'}
                  </span>
                </>
              )}
            </div>
            {!session && !hasSuggestedTargets && (
              <p className="focus-field-empty">
                Chưa có bài tập hay học liệu gợi ý. Bạn vẫn có thể bắt đầu một phiên tự do.
              </p>
            )}
          </div>

          <div className="focus-timer-toolbar">
            <div className="focus-duration-group" role="group" aria-label="Thời lượng phiên tập trung">
              {DURATION_OPTIONS.map((option) => {
                const active = activeDuration === option;
                return (
                  <button
                    key={option}
                    type="button"
                    className={`focus-duration-btn${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    disabled={Boolean(session)}
                    onClick={() => chooseDuration(option)}
                  >
                    {option} phút
                  </button>
                );
              })}
            </div>
            <span className={`focus-status-pill ${statusClass}`} role="status" aria-live="polite">
              <span className="focus-status-dot" aria-hidden="true" />
              {statusLabel}
            </span>
          </div>

          <div className="focus-timer-card">
            <div
              className="focus-timer-stage"
              role="timer"
              aria-live="off"
              aria-label={`${clockText} còn lại trên ${activeDuration} phút`}
            >
              <svg className="focus-ring-svg" viewBox="0 0 300 300" aria-hidden="true" focusable="false">
                <circle cx="150" cy="150" r="126" fill="none" stroke="rgba(255, 255, 255, 0.13)" strokeWidth="11" />
                {progressPercent > 0 && (
                  <circle
                    className="focus-ring-progress"
                    cx="150"
                    cy="150"
                    r="126"
                    fill="none"
                    stroke="#d9f0a8"
                    strokeWidth="11"
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray={`${progressPercent} 100`}
                    transform="rotate(-90 150 150)"
                  />
                )}
              </svg>
              <div className="focus-timer-center">
                <span className="focus-timer-eyebrow">{timerEyebrow}</span>
                <span className="focus-timer-clock">{clockText}</span>
                <span className="focus-timer-remaining">{timerCaption}</span>
              </div>
            </div>

            <div className="focus-timer-target">
              <strong title={displayTarget.label}>{displayTarget.label}</strong>
              <span>{targetMetaLine(displayTarget, now)}</span>
            </div>
          </div>

          <div className="focus-actions">
            {isRunning ? (
              <button type="button" className="focus-btn focus-btn-primary" onClick={pauseSession}>
                <Pause size={15} aria-hidden="true" />
                Tạm dừng
              </button>
            ) : isPaused ? (
              <button type="button" className="focus-btn focus-btn-primary" onClick={resumeSession}>
                <Play size={15} aria-hidden="true" />
                Tiếp tục
              </button>
            ) : (
              <button type="button" className="focus-btn focus-btn-primary" onClick={startSession}>
                <Play size={15} aria-hidden="true" />
                Bắt đầu
              </button>
            )}
            <button type="button" className="focus-btn focus-btn-end" onClick={endSession} disabled={!session}>
              <Square size={13} aria-hidden="true" />
              Kết thúc
            </button>
          </div>

          <aside className="focus-recording-note">
            <span className="focus-recording-icon" aria-hidden="true">
              <Clock3 size={15} />
            </span>
            <div>
              <strong>Ghi nhận theo thời gian đã học</strong>
              <p>
                Chỉ ghi khi kết thúc — tạm dừng không ghi nhật ký. Số phút thực tế được làm tròn (tối đa thời lượng
                phiên); phiên dưới 1 phút sẽ không được ghi.
              </p>
            </div>
          </aside>
        </section>

        <aside className="focus-panel focus-journal" aria-label="Nhật ký tập trung">
          <header className="focus-panel-head focus-journal-head">
            <h2>Nhật ký tập trung</h2>
            <p>{journalSubtitle}</p>
          </header>

          <section className="focus-week" aria-label="Nhịp học tuần này">
            <div className="focus-week-total">
              <strong>{formatMinutesWords(week.total)}</strong>
              <span>{weeklyGoal > 0 ? `/ ${formatMinutesWords(weeklyGoal)} mục tiêu` : 'tuần này'}</span>
            </div>

            <div
              className="focus-week-progress"
              role="progressbar"
              aria-label="Tiến độ mục tiêu học tuần"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={weekPercent}
              aria-valuetext={
                weeklyGoal > 0
                  ? `${formatMinutesWords(week.total)} trên ${formatMinutesWords(weeklyGoal)} mục tiêu tuần`
                  : `${formatMinutesWords(week.total)} tuần này`
              }
            >
              <span className="focus-week-progress-fill" style={{ width: `${weekBarWidth}%` }} />
            </div>

            <div className="focus-week-meta">
              <span className={`focus-streak${streak > 0 ? '' : ' is-empty'}`}>
                <Flame size={13} aria-hidden="true" />
                {streak > 0 ? `Chuỗi ${streak} ngày` : 'Chưa có chuỗi ngày'}
              </span>
              {weeklyGoal > 0 && <span className="focus-goal-percent">{weekPercent}% mục tiêu</span>}
            </div>

            <p className="focus-goal-hint">
              {weeklyGoal <= 0
                ? 'Chưa đặt mục tiêu tuần — bạn có thể đặt trong Cài đặt.'
                : week.total >= weeklyGoal
                  ? 'Đã chạm mục tiêu tuần — giữ nhịp nhé!'
                  : `Còn ${formatMinutesWords(weeklyGoal - week.total)} để chạm mục tiêu tuần.`}
            </p>

            <ol className="focus-week-strip" aria-label="Phút học theo ngày trong tuần">
              {weekDays.map((day) => {
                const barHeight =
                  day.minutes > 0 ? `${Math.max(13, Math.round((day.minutes / maxDayMinutes) * 100))}%` : '3px';
                return (
                  <li
                    key={day.date}
                    className={`focus-week-day${day.isToday ? ' is-today' : ''}`}
                    aria-label={`${day.label}: ${day.minutes > 0 ? formatMinutesWords(day.minutes) : 'chưa học'}${
                      day.isToday ? ' (hôm nay)' : ''
                    }`}
                    title={`${day.label}: ${day.minutes > 0 ? formatMinutesWords(day.minutes) : 'chưa học'}`}
                  >
                    <span className="focus-week-bar-track" aria-hidden="true">
                      <span className="focus-week-bar" style={{ height: barHeight }} />
                    </span>
                    <span className="focus-week-label" aria-hidden="true">
                      {day.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <hr className="focus-divider" />

          <section className="focus-recent" aria-labelledby="focus-recent-title">
            <h3 className="focus-subtitle" id="focus-recent-title">
              Phiên gần đây
            </h3>
            {recent.length === 0 ? (
              <div className="focus-empty">
                <span className="focus-empty-icon" aria-hidden="true">
                  <Coffee size={19} />
                </span>
                <strong>Chưa có phiên nào</strong>
                <p>Bắt đầu phiên đầu tiên ở bên trái. Khi kết thúc, phiên sẽ được ghi vào đây.</p>
              </div>
            ) : (
              <ul className="focus-session-list">
                {recent.map((row) => (
                  <li key={row.id} className="focus-session-row">
                    <span className="focus-session-icon" aria-hidden="true">
                      <Clock3 size={15} />
                    </span>
                    <span className="focus-session-main">
                      <strong title={row.label}>{row.label}</strong>
                      <small>{row.course ? `${row.course} · ${row.when}` : row.when}</small>
                    </span>
                    <span className="focus-session-minutes">{row.minutes} phút</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <hr className="focus-divider" />

          <section className="focus-change-note">
            <h3 className="focus-subtitle">Khi nhiệm vụ thay đổi</h3>
            <p>
              Nếu bài tập được gỡ khỏi UTH, phiên đã học vẫn còn trong nhật ký với tên tại lúc bắt đầu. Việc đang chọn
              được khoá trong suốt phiên để nhật ký không đổi giữa chừng.
            </p>
          </section>

          <div className="focus-journal-foot">
            <a className="focus-log-link" href="#/calendar">
              Xem toàn bộ nhật ký
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
