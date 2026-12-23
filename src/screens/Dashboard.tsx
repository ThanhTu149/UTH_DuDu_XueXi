import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  CalendarDays,
  CheckCircle2,
  Flame,
  GraduationCap,
  ListChecks,
  MoonStar,
  Plus,
  ShieldCheck,
  Sparkles,
  Sprout,
  Target,
} from 'lucide-react';
import type { Snapshot } from '../types';
import {
  computeGpa,
  computeHealth,
  getAttentionItems,
  getWeakestLowAssessments,
  getStudyStreak,
  getWeekStudy,
  healthCopy,
  statsMap,
  type AttentionItem,
  type CourseStats,
} from '../lib/analytics';
import {
  addDays,
  formatDayMonth,
  formatLongDate,
  formatMinutesWords,
  formatTimeVN,
  greetingFor,
  localDateKey,
  round1,
  startOfWeek,
} from '../lib/date';
import {
  formatFileSize,
  getContinueMaterials,
  getCourseShortName,
  getLibraryCounts,
  getMaterialTypeMeta,
} from '../lib/learning';
import {
  CourseGlyph,
  DemoBadge,
  PriorityBadge,
  ProgressBar,
  Ring,
  Sparkline,
  StatusPill,
} from '../components/ui';

function statusColor(stats: CourseStats): string {
  if (stats.status === 'good') return 'var(--mint)';
  if (stats.status === 'watch') return 'var(--amber)';
  if (stats.status === 'risk') return 'var(--coral)';
  return 'var(--line-strong)';
}

function attentionHref(item: AttentionItem): string {
  if (item.courseId && item.targetView === 'course') return `#/courses/${item.courseId}`;
  if (item.targetView === 'grades') return '#/grades';
  if (item.targetView === 'calendar') return '#/calendar';
  return '#/overview';
}

const CHANGE_LABEL: Record<string, string> = {
  'grade-added': 'Điểm mới',
  'grade-changed': 'Điểm đổi',
  'deadline-added': 'Hạn mới',
  'deadline-moved': 'Hạn dời',
  'deadline-removed': 'Hết hạn',
  'course-added': 'Môn mới',
  'course-removed': 'Môn ẩn',
};

function weekTotalLabel(total: number, goal: number): { total: string; goal: string } {
  return { total: formatMinutesWords(total), goal: formatMinutesWords(goal) };
}

export function Dashboard({
  snapshot,
  onLogStudy,
}: {
  snapshot: Snapshot;
  onLogStudy: (minutes: number) => void;
}) {
  const now = new Date();
  const stats = statsMap(snapshot);
  const gpa = computeGpa(snapshot, stats);
  const health = computeHealth(snapshot, now);
  const hasGrades = gpa.gpa10 != null;
  const healthValue = hasGrades ? health : null;
  const healthLabel = hasGrades ? healthCopy(health) : 'Chưa có điểm';
  const healthSub = hasGrades
    ? `${healthLabel} · ${gpa.scoredCourses}/${snapshot.courses.length} môn có điểm`
    : 'Chưa có điểm';
  const creditsEstimated = snapshot.courses.some((course) => course.creditsEstimated);
  const attention = getAttentionItems(snapshot, now);
  const important = attention.filter((item) => item.priority === 'urgent' || item.priority === 'high');
  const lows = getWeakestLowAssessments(snapshot);
  const threshold = snapshot.settings.lowGradeThreshold;
  const first = snapshot.profile.name.trim().split(/\s+/).slice(-1)[0] || snapshot.profile.name;
  const creditsPct = snapshot.profile.creditsGoal
    ? Math.round((gpa.credits / snapshot.profile.creditsGoal) * 100)
    : 0;
  const gpaDelta = gpa.gpa10 == null ? null : gpa.gpa10 - snapshot.settings.targetGpa;
  const gpaDeltaText =
    gpaDelta == null
      ? 'Chưa có điểm'
      : Math.abs(gpaDelta) < 0.05
        ? 'đúng mục tiêu'
        : `${gpaDelta > 0 ? '+' : '−'}${Math.abs(gpaDelta).toFixed(1)}`;
  const week = getWeekStudy(snapshot, now);
  const streak = getStudyStreak(snapshot, now);
  const weekGoal = snapshot.settings.weeklyStudyGoalMinutes || 480;
  const { total: weekTotal, goal: weekGoalLabel } = weekTotalLabel(week.total, weekGoal);
  const todayKey = localDateKey(now);
  const plannedPerDay = Math.max(20, Math.round(weekGoal / 7 / 5) * 5);
  const maxBar = Math.max(
    ...week.days.map((day) => Math.max(day.minutes, day.date > todayKey ? plannedPerDay : 0)),
    1,
  );
  const weekEnd = addDays(startOfWeek(now), 7).getTime();
  const urgentDeadlinesThisWeek = attention.filter(
    (item) =>
      (item.kind === 'deadline' || item.kind === 'missing') &&
      item.dueAt &&
      new Date(item.dueAt).getTime() < weekEnd &&
      (item.priority === 'urgent' || item.priority === 'high'),
  ).length;
  const smartTarget = round1(
    Math.min(10, Math.max(snapshot.settings.targetGpa, (gpa.gpa10 ?? snapshot.settings.targetGpa) + 0.2)),
  );
  const gpa10 = gpa.gpa10;
  const nextAction = attention[0] ?? null;
  const nextHref = nextAction ? nextAction.url ?? attentionHref(nextAction) : '#/tonight';
  const nextCta = nextAction ? (nextAction.kind === 'low-score' ? 'Xem điểm yếu' : 'Xem bài tập') : 'Tối nay học gì?';
  const syncInfo = snapshot.source === 'uth' ? snapshot.sync : undefined;
  const partial = snapshot.source === 'uth' && syncInfo?.partial === true;
  const syncChanges = snapshot.source === 'uth' ? syncInfo?.changes ?? [] : [];
  const continueMaterials = getContinueMaterials(snapshot, 3);
  const libraryCounts = getLibraryCounts(snapshot);
  const nextMessage = nextAction
    ? `DuDu nhắc bạn ${nextAction.kind === 'low-score' ? 'ôn lại' : 'xử lý'} ${nextAction.title}${nextAction.courseName ? ` · ${nextAction.courseName}` : ''}.`
    : 'Hôm nay chưa có việc gì gấp — thở nhẹ rồi chọn việc tiếp theo nhé.';
  const sparkValues = gpa10 == null
    ? [0, 0, 0, 0, 0]
    : [0.5, 0.3, 0.35, 0.2, 0.12, 0.05, 0].map((offset) => gpa10 - offset);

  return (
    <div className="page dashboard">
      <section className={`hero${partial ? ' hero-partial' : ''}`}>
        <div className="hero-copy">
          <div className="hero-badges">
            {snapshot.source === 'demo' ? (
              <DemoBadge show />
            ) : (
              <span className={`hero-live-chip${partial ? ' hero-live-partial' : ''}`}>
                {partial ? 'Đồng bộ một phần' : 'Đã đồng bộ UTH'}
              </span>
            )}
            {nextAction?.priority === 'urgent' && (
              <span className="hero-urgent-chip"><AlertTriangle size={12} /> {nextAction.meta}</span>
            )}
          </div>
          <h1 className="hero-greeting">
            {greetingFor(now)}, {first} ơi!
          </h1>
          <p className="hero-meta">
            {formatLongDate(now)} · {snapshot.profile.termLabel} · {gpa.scoredCourses}/{snapshot.courses.length} môn có điểm
          </p>
          <p className="hero-next-message">{nextMessage}</p>
          <div className="hero-actions">
            <a
              className="btn hero-cta"
              href={nextHref}
              {...(nextAction?.url ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              {nextCta} <ArrowRight size={15} />
            </a>
            <a className="btn hero-cta-ghost" href="#/tonight">
              <MoonStar size={15} /> Tối nay học gì?
            </a>
          </div>
        </div>
        <div className="hero-avatar" aria-hidden={false}>
          <span className="hero-avatar-orbit hero-avatar-orbit-a" aria-hidden="true" />
          <span className="hero-avatar-orbit hero-avatar-orbit-b" aria-hidden="true" />
          <span className="hero-avatar-disc">
            <img src="./brand/dudu-avatar.png" alt={`Avatar ${snapshot.profile.name}`} width={176} height={176} />
          </span>
          <span className="hero-avatar-dot" aria-hidden="true" />
        </div>
      </section>

      {partial && (
        <div className="sync-banner" role="status">
          <AlertTriangle size={16} />
          <div>
            <strong>Lần đồng bộ gần nhất chỉ đọc được một phần.</strong>{' '}
            <span>
              {syncInfo?.coursesUpdated ?? 0}/{syncInfo?.coursesTotal ?? snapshot.courses.length} môn có dữ liệu điểm
              {syncInfo?.calendarOk ? ' · lịch đã cập nhật' : ' · lịch chưa cập nhật'} — dữ liệu cũ của phần lỗi vẫn được giữ.
              {snapshot.warnings?.length ? ` Còn ${snapshot.warnings.length} cảnh báo nhỏ.` : ''}
            </span>{' '}
            <a href="#/settings">Xem chi tiết</a>
          </div>
        </div>
      )}

      {syncChanges.length > 0 && (
        <section className="whats-new panel" aria-label="Có gì mới trên UTH">
          <div className="whats-new-head">
            <span className="whats-new-icon"><Sparkles size={16} /></span>
            <div>
              <h2 className="section-title">Có gì mới trên UTH?</h2>
              <p className="section-sub">Những thay đổi kể từ lần đồng bộ trước · {formatTimeVN(snapshot.syncedAt)}</p>
            </div>
            <a className="section-link" href="#/settings">Xem chi tiết <ArrowRight size={14} /></a>
          </div>
          <div className="whats-new-list">
            {syncChanges.slice(0, 4).map((change) => (
              <a
                key={change.id}
                className="whats-new-item"
                href={change.courseId ? `#/courses/${change.courseId}` : '#/overview'}
              >
                <span className={`whats-new-badge is-${change.kind}`}>{CHANGE_LABEL[change.kind] ?? 'Mới'}</span>
                <span>{change.text}</span>
                <ArrowRight size={13} />
              </a>
            ))}
          </div>
          {syncChanges.length > 4 && (
            <p className="whats-new-more">…và {syncChanges.length - 4} thay đổi khác.</p>
          )}
        </section>
      )}

      {continueMaterials.length > 0 && (
        <section className="continue-panel panel" aria-label="Tiếp tục học">
          <div className="section-head">
            <div>
              <h2 className="section-title">Tiếp tục học</h2>
              <p className="section-sub">
                {libraryCounts.unread} học liệu chưa đọc · {libraryCounts.assignments} bài tập · {libraryCounts.quizzes} quiz
              </p>
            </div>
            <a className="section-link" href="#/materials">
              Mở thư viện <ArrowRight size={14} />
            </a>
          </div>
          <div className="continue-grid">
            {continueMaterials.map((material) => {
              const type = getMaterialTypeMeta(material);
              return (
                <a key={material.id} className="continue-item" href={`#/materials/${material.courseId}`}>
                  <span className={`continue-material-icon tint-${type.tone}`}>
                    <GraduationCap size={17} />
                  </span>
                  <span className="continue-copy">
                    <strong>{material.name}</strong>
                    <small>
                      {getCourseShortName(snapshot, material.courseId)} · {type.label}
                      {material.sizeBytes ? ` · ${formatFileSize(material.sizeBytes)}` : ''}
                    </small>
                  </span>
                  <ArrowRight size={14} />
                </a>
              );
            })}
          </div>
        </section>
      )}

      <section className="kpis" aria-label="Chỉ số nhanh">
        <article
          className="kpi-card"
          title="Sức khoẻ học kỳ chỉ là chỉ số tham khảo, suy ra từ điểm đã có và việc quá hạn — không phải điểm số chính thức."
        >
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-mint"><Sprout size={16} /></span>
            <span>Sức khỏe học kỳ <small className="kpi-ref-tag">tham khảo</small></span>
          </div>
          <div className="kpi-main">
            <strong>{healthValue ?? '—'}</strong>
            {healthValue != null && <span className="kpi-unit">/100</span>}
          </div>
          <div className="kpi-sub">{healthSub}</div>
          <div className="kpi-side kpi-side-ring">
            <Ring size={44} value={healthValue ?? 0} stroke={5} track="#e5f4ef" color="var(--mint)" ariaLabel={healthValue == null ? 'Chưa có điểm' : `${health}%`}>
              <CheckCircle2 size={17} color="var(--mint)" />
            </Ring>
          </div>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-blue"><GraduationCap size={16} /></span>
            <span>Điểm TB tạm tính</span>
          </div>
          <div className="kpi-main">
            <strong>{gpa.gpa10 == null ? '—' : gpa.gpa10.toFixed(1)}</strong>
            <span className="kpi-unit">/10</span>
          </div>
          <div className="kpi-sub">
            Mục tiêu {snapshot.settings.targetGpa.toFixed(1)} · {gpaDeltaText} · {gpa.scoredCourses}/{snapshot.courses.length} môn có điểm
          </div>
          <div className="kpi-side kpi-side-spark">
            <Sparkline values={sparkValues} width={100} height={40} />
          </div>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-lilac"><BookMarked size={16} /></span>
            <span>Tín chỉ tích luỹ</span>
            <a className="kpi-fix-link" href="#/settings">Sửa</a>
          </div>
          <div className="kpi-main">
            <strong>{gpa.credits}</strong>
            <span className="kpi-unit">/{snapshot.profile.creditsGoal}</span>
          </div>
          <div className="kpi-sub">
            {creditsPct}% kế hoạch HK{creditsEstimated ? ' · tín chỉ ước tính' : ''}
          </div>
          <div className="kpi-side kpi-side-progress">
            <ProgressBar value={creditsPct} className="kpi-progress" ariaLabel="Tiến độ tín chỉ" />
          </div>
        </article>

        <article className="kpi-card">
          <div className="kpi-head">
            <span className="kpi-icon kpi-icon-amber"><ListChecks size={16} /></span>
            <span>Cần chú ý</span>
          </div>
          <div className="kpi-main">
            <strong>{important.length}</strong>
            <span className="kpi-unit">việc</span>
          </div>
          <div className="kpi-sub">{urgentDeadlinesThisWeek} deadline tuần này</div>
          <div className="kpi-side kpi-bars" aria-hidden="true">
            <i /><i /><i />
          </div>
        </article>
      </section>

      <div className="dash-grid">
        <div className="dash-main">
          <section className="panel attention-panel">
            <div className="section-head">
              <div>
                <h2 className="section-title">Việc ưu tiên</h2>
                <p className="section-sub">Việc còn kịp xoay lên trước; quá hạn xếp sau để không che mất hạn sắp tới.</p>
              </div>
              <a className="section-link" href="#/calendar">
                Xem lịch <ArrowRight size={14} />
              </a>
            </div>
            <div className="attention-list">
              {attention.slice(0, 3).map((item) => (
                <a
                  key={item.id}
                  className={`attention-row attention-${item.priority}`}
                  href={item.url ?? attentionHref(item)}
                  {...(item.url ? { target: '_blank', rel: 'noreferrer' } : {})}
                >
                  <PriorityBadge priority={item.priority} />
                  <span className="attention-main">
                    <strong>{item.title}</strong>
                    <small>{item.courseName || 'Hoạt động ngoài môn học'}</small>
                  </span>
                  <span className="attention-meta">{item.meta}</span>
                  <span className="round-arrow" aria-hidden="true"><ArrowUpRight size={14} /></span>
                </a>
              ))}
              {attention.length === 0 && (
                <div className="attention-empty">
                  <CheckCircle2 size={20} /> Mọi thứ đang trong tầm kiểm soát. Nghỉ một chút nhé!
                </div>
              )}
            </div>
          </section>

          <section className="courses-section">
            <div className="section-head section-head-tight">
              <div className="section-title-line">
                <h2 className="section-title">Môn học của tôi</h2>
                <span className="count-pill">{snapshot.courses.length} môn</span>
              </div>
              <a className="section-link" href="#/courses">
                Tất cả môn học <ArrowRight size={14} />
              </a>
            </div>
            <div className="course-grid">
              {snapshot.courses.map((course) => {
                const st = stats[course.id];
                const score = st?.score;
                const progress = st?.progress ?? 0;
                return (
                  <a key={course.id} className="course-card" href={`#/courses/${course.id}`}>
                    <div className="course-card-head">
                      <CourseGlyph tone={course.tone} />
                      <span className="course-code">
                        {course.code} · {/HK\s*(II|2)/i.test(snapshot.profile.term) ? 'HK II' : 'HK I'}
                      </span>
                      <ArrowUpRight size={15} className="course-card-arrow" />
                    </div>
                    <h3>{course.name}</h3>
                    <p className="course-note">
                      {course.highlight ||
                        (st?.nextAssessment
                          ? `Sắp tới: ${st.nextAssessment.name}`
                          : st?.score != null
                            ? `Điểm hiện tại · ${st.score.toFixed(1)}/10`
                            : 'Chưa có đầu điểm')}
                    </p>
                    <div className="course-result">
                      <span className="course-score">
                        {score == null ? '—' : score.toFixed(1)}
                        <small>/10</small>
                      </span>
                      <StatusPill status={st?.status ?? 'none'} label={st?.label} />
                    </div>
                    <ProgressBar value={progress} color={statusColor(st ?? { status: 'none' } as CourseStats)} ariaLabel={`Tiến độ ${course.name}`} />
                    <div className="course-progress-label">{progress}% hoàn thành</div>
                  </a>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="dash-rail">
          <section className="panel radar-panel">
            <div className="section-head section-head-tight">
              <div>
                <h2 className="section-title">Điểm cần theo dõi</h2>
                <p className="section-sub">Đầu điểm dưới ngưỡng {threshold.toFixed(1)} — mỗi môn lấy điểm yếu nhất.</p>
              </div>
            </div>
            <div className="radar-list">
              {lows.slice(0, 3).map((row) => (
                <a key={row.assessment.id} className="radar-row" href={`#/courses/${row.courseId}`}>
                  <div className="radar-top">
                    <span className="radar-name">{row.courseName} · {row.assessment.name}</span>
                    <strong>{row.score10.toFixed(1)}</strong>
                  </div>
                  <div className="radar-bar">
                    <ProgressBar
                      value={row.score10 * 10}
                      color={row.score10 < threshold - 1 ? 'var(--coral)' : 'var(--amber)'}
                      ariaLabel={`${row.assessment.name} ${row.score10.toFixed(1)} trên 10`}
                    />
                    <span className="radar-mark" style={{ left: `${threshold * 10}%` }} aria-hidden="true" />
                  </div>
                  <small>Cần +{Math.max(0, threshold - row.score10).toFixed(1)} điểm</small>
                </a>
              ))}
              {lows.length === 0 && <p className="muted-note">Chưa có đầu điểm nào dưới ngưỡng. Ngon lành!</p>}
            </div>
            <a className="section-link radar-link" href="#/grades">
              Xem điểm số <ArrowRight size={14} />
            </a>
          </section>

          <section className="panel rhythm-panel">
            <div className="section-head section-head-tight">
              <h2 className="section-title">Nhịp học tuần này</h2>
              {streak > 0 && (
                <span className="streak-pill">
                  <Flame size={12} /> Chuỗi {streak} ngày
                </span>
              )}
            </div>
            <p className="rhythm-total">
              <strong>{weekTotal}</strong> / {weekGoalLabel}
            </p>
            <div className="rhythm-chart" role="img" aria-label={`Biểu đồ thời gian học tuần này, tổng ${weekTotal}`}>
              {week.days.map((day) => {
                const futureWithNoLog = day.date > todayKey && day.minutes === 0;
                const actualHeight = Math.round((day.minutes / maxBar) * 100);
                const planHeight = futureWithNoLog ? Math.round((plannedPerDay / maxBar) * 100) : 0;
                return (
                  <div className={`rhythm-col${day.isToday ? ' rhythm-col-today' : ''}`} key={day.date}>
                    <div className="rhythm-bar-area">
                      {futureWithNoLog && <span className="rhythm-bar rhythm-bar-plan" style={{ height: `${planHeight}%` }} />}
                      {!futureWithNoLog && day.minutes > 0 && (
                        <span className="rhythm-bar rhythm-bar-actual" style={{ height: `${Math.max(4, actualHeight)}%` }} />
                      )}
                    </div>
                    <span className="rhythm-day">{day.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="rhythm-legend">
              <span><i className="legend-dot legend-dot-actual" /> Đã ghi</span>
              <span><i className="legend-dot legend-dot-plan" /> Kế hoạch</span>
              <button type="button" className="link-button rhythm-log" onClick={() => onLogStudy(25)}>
                <Plus size={12} /> Ghi 25 phút
              </button>
            </div>
          </section>

          <section className="planner-cta">
            <div className="planner-cta-icon"><Target size={22} /></div>
            <div className="planner-cta-copy">
              <h3>Muốn kéo GPA lên {smartTarget.toFixed(1)}?</h3>
              <p>Kéo thanh để thử mức điểm mới cho từng môn.</p>
            </div>
            <a className="btn btn-primary planner-cta-button" href="#/planner">
              <ArrowRight size={16} /> Thử kịch bản điểm
            </a>
          </section>
        </aside>
      </div>

      <footer className="page-foot">
        <span className="page-foot-left">
          <ShieldCheck size={15} /> Dữ liệu nằm trên máy bạn. {creditsEstimated ? 'Tín chỉ đang tạm tính — sửa trong Cài đặt.' : ''}
        </span>
        <span className={partial ? 'page-foot-partial' : undefined}>
          {snapshot.source === 'demo'
            ? 'Dữ liệu minh hoạ · chưa đồng bộ UTH'
            : syncInfo
              ? `Điểm cập nhật ${syncInfo.gradesAt ? formatTimeVN(syncInfo.gradesAt) : '—'} · Lịch ${syncInfo.calendarOk ? `cập nhật ${syncInfo.calendarAt ? formatTimeVN(syncInfo.calendarAt) : '—'}` : 'chưa cập nhật'}`
              : `Đồng bộ lần cuối · ${formatTimeVN(snapshot.syncedAt)}, ${formatDayMonth(snapshot.syncedAt)}/${new Date(snapshot.syncedAt).getFullYear()}`}
        </span>
      </footer>
    </div>
  );
}
