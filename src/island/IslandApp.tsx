import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  Flame,
  GraduationCap,
  GripVertical,
  LayoutDashboard,
  LogIn,
  Maximize2,
  Minimize2,
  MoonStar,
  RefreshCw,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import type { Snapshot } from '../types';
import { buildDemoSnapshot } from '../data/demo';
import { DEMO_PIN_KEY, loadSnapshot, mergeUthPayload, saveSnapshot, subscribeSnapshot } from '../lib/storage';
import {
  computeGpa,
  getAttentionItems,
  getWeakestLowAssessments,
  getStudyStreak,
  getWeekStudy,
  type AttentionItem,
} from '../lib/analytics';
import { formatDue, formatMinutesWords, formatTimeVN } from '../lib/date';
import { isDesktopApp, requestUthLogin, requestUthSync } from '../lib/desktop';

function openDashboard(hash = '#/overview'): void {
  if (window.dudu?.island?.openDashboard) {
    void window.dudu.island.openDashboard(hash);
  } else {
    window.location.href = `./index.html${hash}`;
  }
}

function hrefForItem(item: AttentionItem): string {
  if (item.targetView === 'grades') return '#/grades';
  if (item.courseId) return `#/courses/${item.courseId}`;
  return '#/calendar';
}

function openItem(item: AttentionItem): void {
  if (item.url) {
    if (window.dudu?.openExternal) {
      void window.dudu.openExternal(item.url);
    } else {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    }
    return;
  }
  openDashboard(hrefForItem(item));
}

function priorityText(priority: AttentionItem['priority']): string {
  if (priority === 'urgent') return 'Gấp';
  if (priority === 'high') return 'Cao';
  if (priority === 'medium') return 'Chú ý';
  return 'Thấp';
}

function compactMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0p';
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return `${rest}p`;
  return rest ? `${hours}g${String(rest).padStart(2, '0')}` : `${hours}g`;
}

interface AttentionUndo {
  itemId: string;
  handled?: string;
  snoozed?: string;
  taskId?: string;
  taskCompleted?: boolean;
}

function Metric({
  icon: Icon,
  label,
  value,
  unit,
  sub,
  tone,
  title,
}: {
  icon: typeof GraduationCap;
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  tone: 'mint' | 'blue' | 'amber' | 'violet';
  title?: string;
}) {
  return (
    <div className={`island-metric tone-${tone}`} title={title}>
      <span className="island-metric-icon"><Icon size={13} /></span>
      <div className="island-metric-copy">
        <small>{label}</small>
        <strong>{value}{unit && <em>{unit}</em>}</strong>
        {sub && <span>{sub}</span>}
      </div>
    </div>
  );
}

export default function IslandApp() {
  const [snapshot, setSnapshot] = useState<Snapshot>(() => buildDemoSnapshot());
  const snapshotRef = useRef(snapshot);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const needsLoginRef = useRef(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean; undo?: AttentionUndo } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [loaded, setLoaded] = useState(false);

  const replaceSnapshot = useCallback((next: Snapshot) => {
    const previousSyncedAt = snapshotRef.current.syncedAt;
    snapshotRef.current = next;
    setSnapshot(next);
    // Dashboard/login có thể vừa đồng bộ xong trong lúc island đang chờ đăng nhập lại.
    if (next.source === 'uth' && next.syncedAt !== previousSyncedAt) {
      needsLoginRef.current = false;
      setNeedsLogin(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Khi mở island.html trực tiếp trong browser (không có Electron), giả lập khung vuông để xem trước.
  useEffect(() => {
    if (window.dudu) return;
    document.documentElement.classList.add('web-preview');
    document.documentElement.classList.toggle('is-compact', !expanded);
    return () => {
      document.documentElement.classList.remove('web-preview', 'is-compact');
    };
  }, [expanded]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 7000 : 4400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const changeExpanded = useCallback((next: boolean) => {
    setExpanded(next);
    void window.dudu?.island.setExpanded(next);
    if (!next) setNotice(null);
  }, []);

  const flagNeedsLogin = useCallback((value: boolean) => {
    needsLoginRef.current = value;
    setNeedsLogin(value);
  }, []);

  const syncNow = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice({ text: 'Đang đọc dữ liệu từ UTH…' });
    try {
      const response = await requestUthSync();
      if (response.ok && response.payload) {
        const merged = mergeUthPayload(snapshotRef.current, response.payload);
        replaceSnapshot(merged);
        await saveSnapshot(merged);
        window.localStorage.removeItem(DEMO_PIN_KEY);
        flagNeedsLogin(false);
        setNotice({ text: response.message });
      } else if (response.status === 'need-login') {
        flagNeedsLogin(true);
        setNotice({ text: response.message || 'Phiên UTH đã hết hạn — bấm Đăng nhập UTH nhé.' });
      } else {
        setNotice({ text: response.message, error: true });
      }
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : String(error), error: true });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [flagNeedsLogin, replaceSnapshot]);

  const loginAndSync = useCallback(async () => {
    if (busyRef.current) return;
    if (!isDesktopApp()) {
      setNotice({ text: 'Đăng nhập UTH chỉ có trong ứng dụng desktop DuDu × UTH.' });
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setNotice({ text: 'Đã mở cửa sổ đăng nhập UTH. Đăng nhập xong cửa sổ sẽ tự đóng.' });
    try {
      const login = await requestUthLogin();
      if (login.ok) {
        flagNeedsLogin(false);
        busyRef.current = false;
        setBusy(false);
        await syncNow();
      } else if (login.status !== 'cancelled') {
        setNotice({ text: login.message, error: true });
      } else {
        setNotice(null);
      }
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : String(error), error: true });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flagNeedsLogin, syncNow]);

  const autoSync = useCallback(async () => {
    if (busyRef.current || needsLoginRef.current) return;
    // Người dùng vừa chủ động "Khôi phục dữ liệu mẫu": không tự ghi đè lại bằng UTH.
    if (snapshotRef.current.source === 'demo' && window.localStorage.getItem(DEMO_PIN_KEY) === '1') return;
    // Single-flight với nút đồng bộ tay: tránh hai lần merge cùng payload làm mất "Có gì mới".
    busyRef.current = true;
    setBusy(true);
    try {
      const response = await requestUthSync();
      if (response.ok && response.payload) {
        const wasDemo = snapshotRef.current.source === 'demo';
        const merged = mergeUthPayload(snapshotRef.current, response.payload);
        replaceSnapshot(merged);
        await saveSnapshot(merged);
        flagNeedsLogin(false);
        if (wasDemo) setNotice({ text: response.message });
      } else if (
        response.status === 'need-login' &&
        (snapshotRef.current.source === 'uth' || response.autoLoginFailed) &&
        !needsLoginRef.current
      ) {
        // Không để widget mãi hiện "Đã đồng bộ" khi phiên đã hết hạn và không có tài khoản lưu.
        // Tự đồng bộ nền chỉ nhắc một lần; người dùng bấm Đăng nhập UTH để xử lý.
        flagNeedsLogin(true);
        setNotice({
          text: response.message || 'Phiên UTH đã hết hạn — bấm Đăng nhập UTH để đồng bộ tiếp nhé.',
          error: true,
        });
      }
    } catch {
      // Tự đồng bộ nền — lỗi mạng không làm phiền người dùng; lần bấm tay sẽ báo rõ.
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [flagNeedsLogin, replaceSnapshot]);

  // Đọc snapshot đã lưu trước khi bật tự đồng bộ nền (tránh ghi đè dữ liệu mới hơn).
  useEffect(() => {
    let alive = true;
    void loadSnapshot().then((stored) => {
      if (!alive) return;
      if (stored) replaceSnapshot(stored);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [replaceSnapshot]);

  useEffect(() => {
    return subscribeSnapshot((next) => replaceSnapshot(next));
  }, [replaceSnapshot]);

  // Tự đăng nhập lại (nếu đã lưu tài khoản mã hoá) và tự đồng bộ nền mỗi 10 phút.
  useEffect(() => {
    if (!loaded || !isDesktopApp()) return;
    const initialTimer = window.setTimeout(() => void autoSync(), 1200);
    const interval = window.setInterval(() => void autoSync(), 10 * 60_000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [autoSync, loaded]);

  const handlePrimaryAction = useCallback(() => {
    if (busyRef.current) return;
    if (needsLogin || snapshotRef.current.source === 'demo') void loginAndSync();
    else void syncNow();
  }, [loginAndSync, needsLogin, syncNow]);

  useEffect(() => {
    const bridge = window.dudu;
    if (!bridge?.onCommand) return;
    return bridge.onCommand((command) => {
      if (command === 'toggle-island') changeExpanded(!expanded);
      if (command === 'collapse-island') changeExpanded(false);
      if (command === 'sync') {
        if (!expanded) changeExpanded(true);
        handlePrimaryAction();
      }
    });
  }, [changeExpanded, expanded, handlePrimaryAction]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') changeExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [changeExpanded]);

  // Nhắc deadline khi app đang chạy — không lặp lại trong 12 giờ cho cùng một việc.
  useEffect(() => {
    // Chỉ nhắc dữ liệu thật đã đồng bộ từ UTH; tuyệt đối không bắn notification cho dữ liệu minh hoạ.
    if (!window.dudu?.notify || !snapshot.settings.reminders || snapshot.source !== 'uth') return;
    const check = () => {
      const urgent = getAttentionItems(snapshot, new Date()).filter(
        (item) => item.priority === 'urgent' && item.dueAt && item.kind !== 'low-score',
      );
      if (!urgent.length) return;
      let notified: Record<string, number> = {};
      try {
        notified = JSON.parse(window.localStorage.getItem('dudu.notified.v1') ?? '{}') as Record<string, number>;
      } catch {
        notified = {};
      }
      let changed = false;
      // Lọc việc đã nhắc TRƯỚC rồi mới cắt 3 việc — nếu không, 3 việc cũ đã nhắc
      // sẽ chặn mãi một bài còn 2 giờ ở vị trí thứ 4.
      const fresh = urgent.filter((item) => Date.now() - (notified[item.id] ?? 0) >= 12 * 3_600_000);
      for (const item of fresh.slice(0, 3)) {
        void window.dudu?.notify({
          title: 'DuDu × UTH · sắp tới hạn',
          body: `${item.courseName ? `${item.courseName} · ` : ''}${item.title}\n${item.dueAt ? formatDue(item.dueAt) : ''}`,
        });
        notified[item.id] = Date.now();
        changed = true;
      }
      if (changed) window.localStorage.setItem('dudu.notified.v1', JSON.stringify(notified));
    };
    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, [snapshot]);

  const attention = useMemo(() => getAttentionItems(snapshot, now), [snapshot, now]);
  const nextAction = attention[0] ?? null;
  const upcoming = useMemo(
    () => attention.filter((item) => item.dueAt && Date.parse(item.dueAt) >= now.getTime()),
    [attention, now],
  );
  const overdueCount = attention.filter((item) => item.dueAt && Date.parse(item.dueAt) < now.getTime()).length;
  const restAttention = attention.slice(1, 4);
  const allLows = useMemo(() => getWeakestLowAssessments(snapshot), [snapshot]);
  const lows = allLows.filter((row) => `low-${row.assessment.id}` !== nextAction?.id).slice(0, 2);
  const gpa = useMemo(() => computeGpa(snapshot), [snapshot]);
  const week = useMemo(() => getWeekStudy(snapshot, now), [snapshot, now]);
  const streak = getStudyStreak(snapshot, now);
  const creditsEstimated = snapshot.courses.some((course) => course.creditsEstimated);
  const primaryLabel = needsLogin || snapshot.source === 'demo' ? 'Đăng nhập UTH' : 'Đồng bộ UTH';
  const PrimaryIcon = needsLogin || snapshot.source === 'demo' ? LogIn : RefreshCw;
  const partial = snapshot.source === 'uth' && snapshot.sync?.partial === true;
  const sourceLabel = snapshot.source === 'demo' ? 'Dữ liệu minh hoạ' : partial ? 'Đồng bộ một phần' : 'Đã đồng bộ';
  const sync = snapshot.source === 'uth' ? snapshot.sync : undefined;
  const changes = sync?.changes ?? [];
  const gradesTime = sync?.gradesAt ? formatTimeVN(sync.gradesAt) : null;
  const calendarTime = sync?.calendarAt ? formatTimeVN(sync.calendarAt) : null;
  const weekGoal = snapshot.settings.weeklyStudyGoalMinutes;

  const markAttention = useCallback(
    (item: AttentionItem, action: 'done' | 'snooze') => {
      const current = snapshotRef.current;
      const handled = { ...(current.attention?.handled ?? {}) };
      const snoozed = { ...(current.attention?.snoozed ?? {}) };
      const previousHandled = handled[item.id];
      const previousSnoozed = snoozed[item.id];
      const previousTask = item.taskId ? current.tasks.find((task) => task.id === item.taskId) : undefined;
      if (action === 'done') {
        handled[item.id] = new Date().toISOString();
        delete snoozed[item.id];
      } else {
        snoozed[item.id] = new Date(Date.now() + 60 * 60_000).toISOString();
        delete handled[item.id];
      }
      const tasks =
        action === 'done' && item.taskId
          ? current.tasks.map((task) => (task.id === item.taskId ? { ...task, completed: true } : task))
          : current.tasks;
      const next = { ...current, attention: { handled, snoozed }, tasks };
      replaceSnapshot(next);
      void saveSnapshot(next);
      const undo: AttentionUndo = {
        itemId: item.id,
        ...(previousHandled !== undefined ? { handled: previousHandled } : {}),
        ...(previousSnoozed !== undefined ? { snoozed: previousSnoozed } : {}),
        ...(previousTask ? { taskId: previousTask.id, taskCompleted: previousTask.completed } : {}),
      };
      setNotice(
        action === 'done'
          ? { text: 'Đã đánh dấu xử lý — việc này sẽ không nhắc nữa.', undo }
          : { text: 'Đã hoãn nhắc 1 giờ. Việc vẫn còn trong Lịch.', undo },
      );
    },
    [replaceSnapshot],
  );

  const undoAttention = useCallback(() => {
    const undo = notice?.undo;
    if (!undo) return;
    // Chỉ áp ngược đúng thay đổi vừa làm trên snapshot HIỆN TẠI — không ghi đè
    // điểm mới / tín chỉ / đồng bộ nền xảy ra trong lúc toast còn mở.
    const current = snapshotRef.current;
    const handled = { ...(current.attention?.handled ?? {}) };
    const snoozed = { ...(current.attention?.snoozed ?? {}) };
    if (undo.handled !== undefined) handled[undo.itemId] = undo.handled;
    else delete handled[undo.itemId];
    if (undo.snoozed !== undefined) snoozed[undo.itemId] = undo.snoozed;
    else delete snoozed[undo.itemId];
    const tasks =
      undo.taskId && undo.taskCompleted !== undefined
        ? current.tasks.map((task) =>
            task.id === undo.taskId ? { ...task, completed: undo.taskCompleted as boolean } : task,
          )
        : current.tasks;
    const next: Snapshot = { ...current, tasks };
    if (Object.keys(handled).length || Object.keys(snoozed).length) next.attention = { handled, snoozed };
    else delete next.attention;
    replaceSnapshot(next);
    void saveSnapshot(next);
    setNotice({ text: 'Đã hoàn tác.' });
  }, [notice, replaceSnapshot]);

  const nextIsOverdue = !!nextAction?.dueAt && Date.parse(nextAction.dueAt) < now.getTime();
  const nextKicker = !nextAction
    ? 'Đang rảnh'
    : nextAction.kind === 'low-score'
      ? 'Ôn lại điểm yếu'
      : nextIsOverdue
        ? `Quá hạn · ${nextAction.meta}`
        : `Sắp đến hạn · ${nextAction.meta}`;
  const nextTone = !nextAction
    ? 'clear'
    : nextAction.kind === 'low-score'
      ? 'mint'
      : nextIsOverdue
        ? 'peach'
        : nextAction.priority === 'urgent'
          ? 'peach'
          : 'amber';
  const nextButtonLabel = nextAction?.kind === 'low-score'
    ? nextAction.url
      ? 'Mở bài'
      : 'Xem điểm'
    : nextAction?.url
      ? 'Mở bài'
      : 'Xem chi tiết';

  const nextCard = nextAction ? (
    <article className={`island-next-next tone-${nextTone}`}>
      <div className="island-next-head">
        <span className="island-next-kicker"><Clock3 size={13} /> {nextKicker}</span>
        <span className={`island-pill island-pill-${nextAction.priority}`}>{priorityText(nextAction.priority)}</span>
      </div>
      <h3 className="island-next-title">{nextAction.title}</h3>
      <p className="island-next-sub">
        {nextAction.courseName || 'Hoạt động ngoài môn học'}
        {nextAction.kind !== 'low-score' ? ` · ${nextAction.detail}` : ''}
      </p>
      <div className="island-next-actions">
        <button type="button" className="island-action-primary" onClick={() => openItem(nextAction)}>
          {nextButtonLabel} <ArrowUpRight size={14} />
        </button>
        <button
          type="button"
          className="island-action-ghost"
          title="Ẩn việc này khỏi nhắc và widget trong 1 giờ"
          onClick={() => markAttention(nextAction, 'snooze')}
        >
          <Clock3 size={13} /> Hoãn 1h
        </button>
        <button
          type="button"
          className="island-action-ghost"
          title="Đánh dấu đã xử lý — sẽ không nhắc lại"
          onClick={() => markAttention(nextAction, 'done')}
        >
          <Check size={14} /> Xong
        </button>
      </div>
    </article>
  ) : (
    <article className="island-next-next tone-clear">
      <div className="island-next-head">
        <span className="island-next-kicker"><CheckCircle2 size={13} /> Đang rảnh</span>
      </div>
      <h3 className="island-next-title">Không còn việc gấp!</h3>
      <p className="island-next-sub">Bạn đã xử lý hết những gì cần chú ý. Thở nhẹ rồi chọn việc tiếp theo nhé.</p>
      <div className="island-next-actions">
        <button type="button" className="island-action-primary" onClick={() => openDashboard('#/tonight')}>
          <MoonStar size={14} /> Tối nay học gì?
        </button>
      </div>
    </article>
  );

  const scoreMetric = (
    <Metric
      icon={GraduationCap}
      label="Điểm TB tạm tính"
      value={gpa.gpa10 == null ? '—' : gpa.gpa10.toFixed(1)}
      unit={gpa.gpa10 == null ? undefined : '/10'}
      sub={`${gpa.scoredCourses}/${snapshot.courses.length} môn có điểm`}
      tone="mint"
      title="Điểm trung bình tạm tính theo tín chỉ, chỉ từ các môn đã có điểm"
    />
  );
  const weekMetric = (
    <Metric
      icon={Clock3}
      label="Nhịp tuần"
      value={compactMinutes(week.total)}
      sub={`/ ${compactMinutes(weekGoal)} mục tiêu`}
      tone="blue"
      title={`Đã học ${formatMinutesWords(week.total)} tuần này`}
    />
  );
  const streakMetric = (
    <Metric icon={Flame} label="Chuỗi học" value={`${streak}`} unit=" ngày" sub={streak > 0 ? 'giữ nhịp nhé' : 'bắt đầu hôm nay'} tone="amber" />
  );
  const creditMetric = (
    <Metric
      icon={GraduationCap}
      label="Tín chỉ"
      value={`${gpa.credits}`}
      unit={`/${snapshot.profile.creditsGoal}`}
      sub={creditsEstimated ? 'ước tính — sửa trong Cài đặt' : 'đã xác nhận'}
      tone="violet"
      title={creditsEstimated ? 'Mỗi môn tạm tính 1 tín chỉ — sửa trong Cài đặt' : 'Số tín chỉ bạn đã xác nhận'}
    />
  );

  return (
    <div className={`island-root ${expanded ? 'is-expanded' : 'is-compact'}`}>
      <div className="island-shell">
        {!expanded ? (
          <div className="island-compact">
            <header className="island-top" title="Giữ và kéo để di chuyển">
              <div className="island-top-brand">
                <img className="island-avatar" src="./brand/dudu-avatar.png" alt="" width={36} height={36} />
                <div>
                  <strong>DuDu <em>×</em> UTH</strong>
                  <span className={partial ? 'is-partial-text' : undefined}>{sourceLabel}</span>
                </div>
              </div>
              <div className="island-top-actions">
                <img className="island-uth-logo" src="./brand/uth-logo.png" alt="UTH" />
                <GripVertical size={14} className="island-grip" aria-hidden="true" />
                <button
                  type="button"
                  className="island-toggle"
                  aria-label="Mở rộng DuDu × UTH"
                  title="Mở rộng"
                  onClick={() => changeExpanded(true)}
                >
                  <Maximize2 size={14} />
                </button>
              </div>
            </header>

            {nextCard}

            <div className="island-metrics island-metrics-compact" aria-label="Chỉ số nhanh">
              {scoreMetric}
              {weekMetric}
              {streakMetric}
            </div>

            <div className="island-quicklinks">
              <button type="button" className="island-tonight-link" onClick={() => openDashboard('#/tonight')}>
                <MoonStar size={13} /> Tối nay học gì? <ArrowRight size={12} />
              </button>
              {partial ? (
                <button type="button" className="island-sync-mini" onClick={() => openDashboard('#/settings')}>
                  <AlertTriangle size={12} /> Điểm {gradesTime ?? '—'} · Lịch {sync?.calendarOk ? calendarTime ?? '—' : 'chưa cập nhật'}
                </button>
              ) : changes.length > 0 ? (
                <button
                  type="button"
                  className="island-change-link"
                  title={changes[0]?.text}
                  onClick={() => openDashboard('#/overview')}
                >
                  <Sparkles size={11} /> {changes.length} thay đổi mới
                </button>
              ) : (
                <span className="island-quicklinks-note">
                  {overdueCount > 0 ? `${overdueCount} quá hạn cần xử lý` : `${upcoming.length} việc sắp tới`}
                </span>
              )}
            </div>

            <footer className="island-actions">
              <button
                type="button"
                className="island-btn island-btn-primary"
                onClick={() => openDashboard('#/overview')}
              >
                <LayoutDashboard size={14} /> Bảng điều khiển
              </button>
              <button
                type="button"
                className="island-btn island-btn-ghost"
                disabled={busy}
                onClick={handlePrimaryAction}
              >
                <PrimaryIcon size={14} className={busy ? 'spin' : undefined} />
                {busy ? 'Đang xử lý…' : primaryLabel}
              </button>
            </footer>
          </div>
        ) : (
          <div className="island-detail">
            <header className="island-head" title="Giữ và kéo để di chuyển">
              <div className="island-head-brand">
                <img className="island-avatar" src="./brand/dudu-avatar.png" alt="" width={40} height={40} />
                <div>
                  <strong>DuDu <em>×</em> UTH</strong>
                  <span className={partial ? 'is-partial-text' : undefined}>{sourceLabel}</span>
                </div>
              </div>
              <div className="island-head-actions">
                <img className="island-uth-logo" src="./brand/uth-logo.png" alt="UTH" />
                <GripVertical size={14} className="island-grip" aria-hidden="true" />
                <button
                  type="button"
                  className="island-toggle"
                  aria-label="Thu gọn DuDu × UTH"
                  title="Thu gọn"
                  onClick={() => changeExpanded(false)}
                >
                  <Minimize2 size={14} />
                </button>
              </div>
            </header>

            {sync && (
              <div className={`island-syncline${sync.partial ? ' is-partial' : ''}`}>
                <span>Điểm cập nhật {gradesTime ?? '—'}</span>
                <i aria-hidden="true" />
                <span>Lịch {sync.calendarOk ? `cập nhật ${calendarTime ?? '—'}` : 'chưa cập nhật'}</span>
                {sync.partial && <strong>Giữ dữ liệu cũ cho phần lỗi</strong>}
                {sync.partial ? (
                  <button type="button" onClick={() => openDashboard('#/settings')}>Xem chi tiết</button>
                ) : changes.length > 0 ? (
                  <button type="button" title={changes[0]?.text} onClick={() => openDashboard('#/overview')}>
                    <Sparkles size={11} /> {changes.length} thay đổi mới
                  </button>
                ) : null}
              </div>
            )}

            {nextCard}

            <div className="island-metrics" aria-label="Chỉ số nhanh">
              {scoreMetric}
              {creditMetric}
              {weekMetric}
              {streakMetric}
            </div>

            <div className="island-detail-grid">
              <section className="island-block">
                <div className="island-block-head">
                  <h3>Việc ưu tiên</h3>
                  <span className="island-count-chip">
                    {attention.length} việc{overdueCount > 0 ? ` · ${overdueCount} quá hạn` : ''}
                  </span>
                </div>
                <div className="island-attention">
                  {restAttention.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`island-attention-row island-attention-${item.priority}`}
                      onClick={() => openItem(item)}
                    >
                      <span className={`island-pill island-pill-${item.priority}`}>{priorityText(item.priority)}</span>
                      <span className="island-attention-copy">
                        <strong>{item.title}</strong>
                        <small>{item.courseName || 'Hoạt động ngoài môn'} · {item.meta}</small>
                      </span>
                      {item.url ? <ArrowUpRight size={13} /> : <ArrowRight size={13} />}
                    </button>
                  ))}
                  {restAttention.length === 0 && (
                    <div className="island-all-clear"><Sparkles size={14} /> Hết việc gấp rồi — giỏi quá!</div>
                  )}
                </div>
              </section>

              <div className="island-detail-side">
                <section className="island-block island-block-radar">
                  <div className="island-block-head">
                    <h3>Điểm cần theo dõi</h3>
                    <span className="island-count-chip">Ngưỡng {snapshot.settings.lowGradeThreshold.toFixed(1)}</span>
                  </div>
                  {lows.length > 0 ? (
                    <div className="island-radar">
                      {lows.map((row) => (
                        <button
                          type="button"
                          key={row.assessment.id}
                          className="island-radar-row"
                          onClick={() => openDashboard(`#/courses/${row.courseId}`)}
                        >
                          <span className="island-radar-top">
                            <span>{row.courseName} · {row.assessment.name}</span>
                            <strong>{row.score10.toFixed(1)}</strong>
                          </span>
                          <span className="island-radar-bar">
                            <i style={{ width: `${row.score10 * 10}%`, background: row.score10 < snapshot.settings.lowGradeThreshold - 1 ? '#c75b43' : '#d9a13b' }} />
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="island-all-clear"><Sparkles size={14} /> Chưa có điểm nào dưới ngưỡng.</div>
                  )}
                </section>

                <button type="button" className="island-tonight-card" onClick={() => openDashboard('#/tonight')}>
                  <span className="island-tonight-icon"><MoonStar size={17} /></span>
                  <span>
                    <strong>Tối nay học gì?</strong>
                    <small>Chọn quỹ thời gian, DuDu chia việc vừa sức</small>
                  </span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>

            <footer className="island-actions">
              <button
                type="button"
                className="island-btn island-btn-primary"
                onClick={() => openDashboard('#/overview')}
              >
                <LayoutDashboard size={14} /> Bảng điều khiển
              </button>
              <button
                type="button"
                className="island-btn island-btn-ghost"
                disabled={busy}
                onClick={handlePrimaryAction}
              >
                <PrimaryIcon size={14} className={busy ? 'spin' : undefined} />
                {busy ? 'Đang xử lý…' : primaryLabel}
              </button>
            </footer>
          </div>
        )}

        {notice && (
          <div className={`island-notice${notice.error ? ' island-notice-error' : ''}`} role="status">
            <span>{notice.text}</span>
            {notice.undo && (
              <button type="button" className="island-notice-undo" onClick={undoAttention}>
                Hoàn tác
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
