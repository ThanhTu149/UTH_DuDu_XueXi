import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Clock3,
  Flame,
  GraduationCap,
  GripVertical,
  LayoutDashboard,
  LogIn,
  Maximize2,
  Minimize2,
  RefreshCw,
  Sparkles,
  Sprout,
  TrendingDown,
} from 'lucide-react';
import type { Snapshot } from '../types';
import { buildDemoSnapshot } from '../data/demo';
import { loadSnapshot, mergeUthPayload, saveSnapshot, subscribeSnapshot } from '../lib/storage';
import {
  computeGpa,
  computeHealth,
  getAttentionItems,
  getLowAssessments,
  getStudyStreak,
  getWeekStudy,
} from '../lib/analytics';
import { formatDue, formatMinutesWords } from '../lib/date';
import { isDesktopApp, requestUthLogin, requestUthSync } from '../lib/desktop';

function IslandRing({ value, size = 78, label }: { value: number | null; size?: number; label: string }) {
  const gradientId = useId().replaceAll(':', '');
  const safe = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="island-ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2be7bc" />
            <stop offset="100%" stopColor="#5a8dff" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.13)" strokeWidth="7" />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="7"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${safe} 100`}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="island-ring-copy">
        <strong>{value == null ? '—' : Math.round(value)}</strong>
        {value != null && <span>/100</span>}
      </div>
    </div>
  );
}

function openDashboard(hash = '#/overview'): void {
  if (window.dudu?.island?.openDashboard) {
    void window.dudu.island.openDashboard(hash);
  } else {
    window.location.href = `./index.html${hash}`;
  }
}

function hrefForItem(item: ReturnType<typeof getAttentionItems>[number]): string {
  if (item.targetView === 'grades') return '#/grades';
  if (item.courseId) return `#/courses/${item.courseId}`;
  return '#/calendar';
}

function priorityText(priority: ReturnType<typeof getAttentionItems>[number]['priority']): string {
  if (priority === 'urgent') return 'Gấp';
  if (priority === 'high') return 'Cao';
  if (priority === 'medium') return 'Chú ý';
  return 'Thấp';
}

export default function IslandApp() {
  const [snapshot, setSnapshot] = useState<Snapshot>(() => buildDemoSnapshot());
  const snapshotRef = useRef(snapshot);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [now, setNow] = useState(() => new Date());

  const replaceSnapshot = useCallback((next: Snapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  useEffect(() => {
    let alive = true;
    void loadSnapshot().then((stored) => {
      if (alive && stored) replaceSnapshot(stored);
    });
    return subscribeSnapshot((next) => replaceSnapshot(next));
  }, [replaceSnapshot]);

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
    const timer = window.setTimeout(() => setNotice(null), 4400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const changeExpanded = useCallback((next: boolean) => {
    setExpanded(next);
    void window.dudu?.island.setExpanded(next);
    if (!next) setNotice(null);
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
        setNeedsLogin(false);
        setNotice({ text: response.message });
      } else if (response.status === 'need-login') {
        setNeedsLogin(true);
        setNotice({ text: 'Phiên UTH đã hết hạn — bấm Đăng nhập UTH nhé.' });
      } else {
        setNotice({ text: response.message, error: true });
      }
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : String(error), error: true });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [replaceSnapshot]);

  const loginAndSync = useCallback(async () => {
    if (busyRef.current) return;
    if (!isDesktopApp()) {
      setNotice({ text: 'Đăng nhập UTH chỉ có trong ứng dụng desktop DuDu x UTH.' });
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setNotice({ text: 'Đã mở cửa sổ đăng nhập UTH. Đăng nhập xong cửa sổ sẽ tự đóng.' });
    try {
      const login = await requestUthLogin();
      if (login.ok) {
        setNeedsLogin(false);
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
  }, [syncNow]);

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
      for (const item of urgent.slice(0, 3)) {
        const last = notified[item.id] ?? 0;
        if (Date.now() - last < 12 * 3_600_000) continue;
        void window.dudu?.notify({
          title: 'DuDu x UTH · sắp tới hạn',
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
  const lows = useMemo(() => getLowAssessments(snapshot).slice(0, 2), [snapshot]);
  const gpa = useMemo(() => computeGpa(snapshot), [snapshot]);
  const health = useMemo(() => computeHealth(snapshot, now), [snapshot, now]);
  const streak = getStudyStreak(snapshot, now);
  const week = useMemo(() => getWeekStudy(snapshot, now), [snapshot, now]);
  const weekMax = Math.max(1, ...week.days.map((day) => day.minutes));
  const important = attention.filter((item) => item.priority === 'urgent' || item.priority === 'high');
  const top = attention.slice(0, 3);
  const nextDeadline = attention.find(
    (item) => (item.kind === 'deadline' || item.kind === 'missing') && item.dueAt,
  );
  const gpaDelta = gpa.gpa10 == null ? null : gpa.gpa10 - snapshot.settings.targetGpa;
  const gpaDeltaShort =
    gpaDelta == null
      ? '—'
      : Math.abs(gpaDelta) < 0.05
        ? '0.0'
        : `${gpaDelta > 0 ? '+' : '−'}${Math.abs(gpaDelta).toFixed(1)}`;
  const gpaDeltaNegative = gpaDelta != null && gpaDelta < -0.05;
  const healthText =
    gpa.gpa10 == null ? 'Chưa có điểm' : health >= 85 ? 'Đang giữ nhịp tốt' : health >= 75 ? 'Khá vững' : 'Cần chỉnh nhịp';
  const healthRingValue = gpa.gpa10 == null ? null : health;
  const healthRingLabel =
    healthRingValue == null ? 'Chưa có điểm để tính sức khoẻ học kỳ' : `Sức khỏe học kỳ ${health} trên 100`;
  const threshold = snapshot.settings.lowGradeThreshold;
  const creditsEstimated = snapshot.courses.some((course) => course.creditsEstimated);
  const primaryLabel = needsLogin || snapshot.source === 'demo' ? 'Đăng nhập UTH' : 'Đồng bộ UTH';
  const PrimaryIcon = needsLogin || snapshot.source === 'demo' ? LogIn : RefreshCw;
  const sourceLabel = snapshot.source === 'uth' ? 'Đã đồng bộ' : 'Dữ liệu minh hoạ';

  return (
    <div className={`island-root ${expanded ? 'is-expanded' : 'is-compact'}`}>
      <div className="island-shell">
        {!expanded ? (
          <div className="island-compact">
            <header className="island-top" title="Giữ và kéo để di chuyển">
              <div className="island-top-brand">
                <span className="island-mark" aria-hidden="true"><Sprout size={18} strokeWidth={2.4} /></span>
                <div>
                  <strong>DuDu <em>x</em> UTH</strong>
                  <span>{snapshot.profile.termLabel}</span>
                </div>
              </div>
              <div className="island-top-actions">
                <span
                  className={`island-source${snapshot.source === 'uth' ? ' island-source-live' : ''}`}
                  title={sourceLabel}
                >
                  <i /> {sourceLabel}
                </span>
                <GripVertical size={14} className="island-grip" aria-hidden="true" />
                <button
                  type="button"
                  className="island-toggle"
                  aria-label="Mở rộng DuDu x UTH"
                  title="Mở rộng"
                  onClick={() => changeExpanded(true)}
                >
                  <Maximize2 size={14} />
                </button>
              </div>
            </header>

            <div className="island-compact-kpis">
              <section className="compact-card compact-health">
                <span className="compact-label">Sức khoẻ HK</span>
                <div className="compact-health-main">
                  <IslandRing value={healthRingValue} size={64} label={healthRingLabel} />
                  <div className="island-hero-copy">
                    <strong>{healthText}</strong>
                    <small title={creditsEstimated ? 'Số tín chỉ đang ước tính — LMS không trả về tín chỉ thật' : undefined}>
                      {gpa.credits}/{snapshot.profile.creditsGoal} tín chỉ{creditsEstimated ? '*' : ''}
                    </small>
                  </div>
                </div>
              </section>
              <section className="compact-card compact-gpa">
                <div className="compact-gpa-head">
                  <span className="compact-label">GPA dự kiến</span>
                  <em className={gpaDeltaNegative ? 'island-delta-negative' : undefined}>{gpaDeltaShort}</em>
                </div>
                <div className="island-gpa-number">
                  <strong>{gpa.gpa10 == null ? '—' : gpa.gpa10.toFixed(1)}</strong>
                  <small>/10</small>
                </div>
                <p>Mục tiêu {snapshot.settings.targetGpa.toFixed(1)}</p>
              </section>
            </div>

            {nextDeadline ? (
              <button
                type="button"
                className={`island-next island-next-${nextDeadline.priority}`}
                onClick={() => openDashboard(hrefForItem(nextDeadline))}
              >
                <span className="island-next-icon" aria-hidden="true"><Clock3 size={17} /></span>
                <span className="island-next-copy">
                  <span className="island-next-kicker">{priorityText(nextDeadline.priority)} · {nextDeadline.meta}</span>
                  <strong>{nextDeadline.title}</strong>
                  <small>{nextDeadline.courseName || 'Hoạt động ngoài môn học'}</small>
                </span>
                <ArrowUpRight size={15} className="island-next-arrow" />
              </button>
            ) : (
              <div className="island-next island-next-clear">
                <Sparkles size={16} />
                <span>Không có deadline gần. Thở phào nhẹ nhõm nhé!</span>
              </div>
            )}

            <div className="island-compact-stats">
              <div className="compact-stat">
                <span className="compact-stat-icon is-coral"><AlertTriangle size={13} /></span>
                <div><small>Cần chú ý</small><strong>{important.length} việc</strong></div>
              </div>
              <div className="compact-stat">
                <span className="compact-stat-icon is-amber"><Flame size={13} /></span>
                <div><small>Chuỗi học</small><strong>{streak} ngày</strong></div>
              </div>
            </div>

            <footer className="island-actions">
              <button
                type="button"
                className="island-btn island-btn-ghost"
                disabled={busy}
                onClick={handlePrimaryAction}
              >
                <PrimaryIcon size={14} className={busy ? 'spin' : undefined} />
                {busy ? 'Đang xử lý…' : primaryLabel}
              </button>
              <button
                type="button"
                className="island-btn island-btn-primary"
                onClick={() => openDashboard('#/overview')}
              >
                <LayoutDashboard size={14} /> Bảng điều khiển
              </button>
            </footer>
          </div>
        ) : (
          <div className="island-detail">
            <header className="island-head" title="Giữ và kéo để di chuyển">
              <div className="island-head-brand">
                <span className="island-mark island-mark-large" aria-hidden="true"><Sprout size={19} strokeWidth={2.4} /></span>
                <div>
                  <strong>DuDu <em>x</em> UTH</strong>
                  <span>{snapshot.profile.termLabel}</span>
                </div>
              </div>
              <div className="island-head-actions">
                <span className={`island-source${snapshot.source === 'uth' ? ' island-source-live' : ''}`}>
                  <i /> {sourceLabel}
                </span>
                <GripVertical size={14} className="island-grip" aria-hidden="true" />
                <button
                  type="button"
                  className="island-toggle"
                  aria-label="Thu gọn DuDu x UTH"
                  title="Thu gọn"
                  onClick={() => changeExpanded(false)}
                >
                  <Minimize2 size={14} />
                </button>
              </div>
            </header>

            <section className="island-hero">
              <div className="island-hero-left">
                <span className="island-eyebrow">Sức khoẻ học kỳ</span>
                <div className="island-hero-main">
                  <IslandRing value={healthRingValue} size={70} label={healthRingLabel} />
                  <div className="island-hero-copy">
                    <strong>{healthText}</strong>
                    <small title={creditsEstimated ? 'Số tín chỉ đang ước tính — LMS không trả về tín chỉ thật' : undefined}>
                      {gpa.credits}/{snapshot.profile.creditsGoal} tín chỉ tích luỹ{creditsEstimated ? ' · ước tính' : ''}
                    </small>
                  </div>
                </div>
              </div>
              <div className="island-gpa">
                <div className="island-gpa-label">
                  <span>GPA dự kiến</span>
                  <em className={gpaDeltaNegative ? 'island-delta-negative' : undefined}>{gpaDeltaShort}</em>
                </div>
                <div className="island-gpa-number">
                  <strong>{gpa.gpa10 == null ? '—' : gpa.gpa10.toFixed(1)}</strong>
                  <small>/10</small>
                </div>
                <p>Mục tiêu {snapshot.settings.targetGpa.toFixed(1)}</p>
              </div>
            </section>

            <section className="island-kpis" aria-label="Chỉ số nhanh">
              <div className="island-kpi is-blue">
                <span className="island-kpi-icon"><GraduationCap size={13} /></span>
                <div><small>Tín chỉ</small><strong>{gpa.credits}<em>/{snapshot.profile.creditsGoal}</em></strong></div>
              </div>
              <div className="island-kpi is-coral">
                <span className="island-kpi-icon"><AlertTriangle size={13} /></span>
                <div><small>Cần chú ý</small><strong>{important.length}<em> việc</em></strong></div>
              </div>
              <div className="island-kpi is-amber">
                <span className="island-kpi-icon"><Flame size={13} /></span>
                <div><small>Chuỗi học</small><strong>{streak}<em> ngày</em></strong></div>
              </div>
              <div className="island-kpi is-violet">
                <span className="island-kpi-icon"><TrendingDown size={13} /></span>
                <div><small>Dưới ngưỡng</small><strong>{lows.length}<em> mục</em></strong></div>
              </div>
            </section>

            <div className="island-detail-grid">
              <section className="island-block island-block-attention">
                <div className="island-block-head">
                  <h3>Cần xử lý ngay</h3>
                  <span className="island-count-chip">{top.length} việc</span>
                </div>
                <div className="island-attention">
                  {top.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={`island-attention-row island-attention-${item.priority}`}
                      onClick={() => openDashboard(hrefForItem(item))}
                    >
                      <span className={`island-pill island-pill-${item.priority}`}>{priorityText(item.priority)}</span>
                      <span className="island-attention-copy">
                        <strong>{item.title}</strong>
                        <small>{item.courseName || 'Hoạt động ngoài môn'} · {item.meta}</small>
                      </span>
                      <ArrowUpRight size={13} />
                    </button>
                  ))}
                  {top.length === 0 && (
                    <div className="island-all-clear"><Sparkles size={14} /> Mọi thứ đang trong tầm kiểm soát.</div>
                  )}
                </div>
              </section>

              <div className="island-detail-side">
                {lows.length > 0 && (
                  <section className="island-block island-block-radar">
                    <div className="island-block-head">
                      <h3>Radar điểm số</h3>
                      <span className="island-count-chip">Ngưỡng {threshold.toFixed(1)}</span>
                    </div>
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
                            <strong style={{ color: row.score10 < threshold - 1 ? '#ff98a0' : '#ffd18a' }}>
                              {row.score10.toFixed(1)}
                            </strong>
                          </span>
                          <span className="island-radar-bar">
                            <i style={{ width: `${row.score10 * 10}%`, background: row.score10 < 7.5 ? '#ff7f87' : '#ffb648' }} />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section className="island-week-card">
                  <div className="island-week-head">
                    <span>Nhịp tuần này</span>
                    <strong>
                      {formatMinutesWords(week.total)}
                      <em> / {formatMinutesWords(snapshot.settings.weeklyStudyGoalMinutes)}</em>
                    </strong>
                  </div>
                  <div className="island-week-chart" role="img" aria-label="Số phút học theo từng ngày trong tuần">
                    <div className="island-week-bars">
                      {week.days.map((day) => (
                        <span
                          key={day.date}
                          className={`island-week-bar${day.isToday ? ' is-today' : ''}`}
                          style={{ height: `${Math.max(9, Math.round((day.minutes / weekMax) * 100))}%` }}
                          title={`${day.label}: ${formatMinutesWords(day.minutes)}`}
                        >
                          <i />
                        </span>
                      ))}
                    </div>
                    <div className="island-week-labels">
                      {week.days.map((day) => (
                        <span key={day.date} className={day.isToday ? 'is-today' : undefined}>{day.label}</span>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <footer className="island-actions">
              <button
                type="button"
                className="island-btn island-btn-ghost"
                disabled={busy}
                onClick={handlePrimaryAction}
              >
                <PrimaryIcon size={14} className={busy ? 'spin' : undefined} />
                {busy ? 'Đang xử lý…' : primaryLabel}
              </button>
              <button
                type="button"
                className="island-btn island-btn-primary"
                onClick={() => openDashboard('#/overview')}
              >
                <LayoutDashboard size={14} /> Mở bảng điều khiển
              </button>
            </footer>
          </div>
        )}

        {notice && (
          <div className={`island-notice${notice.error ? ' island-notice-error' : ''}`} role="status">
            {notice.text}
          </div>
        )}
      </div>
    </div>
  );
}
