import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  LibraryBig,
} from 'lucide-react';
import type { Assessment, Snapshot } from '../types';
import {
  assessmentScore10,
  courseStats,
  type CourseStats,
} from '../lib/analytics';
import {
  formatDayMonth,
  formatDue,
  formatTimeVN,
  round1,
} from '../lib/date';
import {
  CourseGlyph,
  DemoBadge,
  ProgressBar,
  Ring,
  StatusPill,
  cx,
} from '../components/ui';

const KIND_LABEL: Record<Assessment['kind'], string> = {
  quiz: 'Trắc nghiệm',
  assignment: 'Bài tập',
  attendance: 'Chuyên cần',
  project: 'Đồ án',
  midterm: 'Giữa kỳ',
  final: 'Thi cuối kỳ',
  other: 'Khác',
};

function gradeState(assessment: Assessment, threshold: number): { label: string; tone: string } {
  const score10 = assessmentScore10(assessment);
  if (score10 != null) {
    if (score10 < threshold) return { label: 'Điểm thấp', tone: 'bad' };
    return { label: 'Đã chấm', tone: 'good' };
  }
  if (assessment.status === 'missing') return { label: 'Chưa nộp', tone: 'bad' };
  if (assessment.dueAt && new Date(assessment.dueAt).getTime() < Date.now()) {
    return { label: 'Quá hạn chưa có điểm', tone: 'bad' };
  }
  if (assessment.status === 'upcoming') return { label: 'Sắp tới', tone: 'warn' };
  return { label: 'Chưa diễn ra', tone: 'neutral' };
}

function noteFor(assessment: Assessment): string {
  if (assessment.note) return assessment.note;
  if (assessment.status === 'graded') return '—';
  return assessment.dueAt
    ? `${formatDayMonth(assessment.dueAt)} · ${formatTimeVN(assessment.dueAt)}`
    : '—';
}

function statColor(st: CourseStats): string {
  if (st.status === 'good') return 'var(--mint)';
  if (st.status === 'watch') return 'var(--amber)';
  if (st.status === 'risk') return 'var(--coral)';
  return 'var(--line-strong)';
}

function ScoreSummary({
  label,
  value,
  unit,
  hint,
  icon,
  tint,
}: {
  label: string;
  value: string;
  unit?: string;
  hint: string;
  icon: React.ReactNode;
  tint: string;
}) {
  return (
    <div className="course-summary-card">
      <div className="course-summary-label">
        <span className={`course-summary-icon ${tint}`}>{icon}</span>
        {label}
      </div>
      <div className="course-summary-main">
        <strong>{value}</strong>
        {unit && <span>{unit}</span>}
      </div>
      <div className="course-summary-hint">{hint}</div>
    </div>
  );
}

export function CourseDetail({
  snapshot,
  courseId,
}: {
  snapshot: Snapshot;
  courseId?: string;
}) {
  const course = snapshot.courses.find((item) => item.id === courseId);
  const st = useMemo(
    () => (course ? courseStats(course, snapshot.settings.lowGradeThreshold) : null),
    [course, snapshot.settings.lowGradeThreshold],
  );
  const [target, setTarget] = useState(8.0);
  const nextWeighted = useMemo(() => {
    if (!course) return null;
    return (
      course.assessments
        .filter((a) => a.weight > 0 && assessmentScore10(a) == null)
        .slice()
        .sort((a, b) => new Date(a.dueAt ?? 0).getTime() - new Date(b.dueAt ?? 0).getTime())[0] ?? null
    );
  }, [course]);
  const [assumedFocus, setAssumedFocus] = useState(8);

  useEffect(() => {
    if (!course || !st || !nextWeighted) return;
    const otherAssumed = 8.25;
    const earned = (st.score ?? 0) * st.gradedWeight;
    const otherWeight = course.assessments
      .filter((a) => a.weight > 0 && assessmentScore10(a) == null && a.id !== nextWeighted.id)
      .reduce((sum, a) => sum + a.weight, 0);
    const required = (target * st.totalWeight - earned - otherAssumed * otherWeight) / nextWeighted.weight;
    setAssumedFocus(Math.round(Math.max(0, Math.min(10, required)) * 10) / 10);
  }, [course, st, nextWeighted, target]);

  if (!course || !st) {
    return (
      <div className="page">
        <div className="panel empty-panel">
          <h1>Không tìm thấy môn học</h1>
          <p>Môn này chưa có trong snapshot hiện tại.</p>
          <a className="btn btn-primary" href="#/courses">Về danh sách môn</a>
        </div>
      </div>
    );
  }

  const now = new Date();
  const threshold = snapshot.settings.lowGradeThreshold;
  const remainingItems = course.assessments
    .filter((a) => a.weight > 0 && assessmentScore10(a) == null)
    .slice()
    .sort((a, b) => new Date(a.dueAt ?? 0).getTime() - new Date(b.dueAt ?? 0).getTime());
  const futureItems = course.assessments
    .filter((a) => a.dueAt && new Date(a.dueAt).getTime() >= now.getTime() && assessmentScore10(a) == null)
    .slice()
    .sort((a, b) => new Date(a.dueAt ?? 0).getTime() - new Date(b.dueAt ?? 0).getTime());
  const otherAssumed = 8.25;
  const otherWeight = nextWeighted
    ? remainingItems.filter((a) => a.id !== nextWeighted.id).reduce((sum, a) => sum + a.weight, 0)
    : 0;
  const earned = (st.score ?? 0) * st.gradedWeight;
  const focus = nextWeighted;
  const required = focus
    ? (target * st.totalWeight - earned - otherAssumed * otherWeight) / focus.weight
    : null;
  const forecast = focus
    ? (earned + assumedFocus * focus.weight + otherAssumed * otherWeight) / (st.totalWeight || 1)
    : st.score;
  const low = course.assessments
    .filter((a) => (assessmentScore10(a) ?? 99) < threshold)
    .sort((a, b) => (assessmentScore10(a) ?? 99) - (assessmentScore10(b) ?? 99))[0];
  const advice = low?.note && focus ? `${low.note} trước ${focus.name}` : null;
  const adviceHeading = advice
    ? `${/^xem lại/i.test(low?.note ?? '') ? '' : 'Ôn lại '}${advice}`
    : null;
  const metrics = [
    { label: 'Điểm hiện tại', value: st.score == null ? '—' : st.score.toFixed(1), unit: '/10', hint: 'Mục tiêu môn · 8.0' },
    { label: 'Trọng số đã có', value: String(Math.round(st.gradedWeight)), unit: '%', hint: `${st.gradedCount} đầu điểm đã chấm` },
    { label: 'Còn lại có thể cải thiện', value: String(Math.round(st.remainingWeight)), unit: '%', hint: `${remainingItems.length} đầu điểm sắp tới` },
  ];
  const courseMaterialCount = (snapshot.library?.materials ?? []).filter((item) => item.courseId === course.id).length;
  const courseAssignmentCount = (snapshot.library?.assignments ?? []).filter((item) => item.courseId === course.id).length;

  return (
    <div className="page course-detail-page">
      <div className="course-detail-topline">
        <nav className="breadcrumb" aria-label="Đường dẫn">
          <a href="#/courses">Môn học</a>
          <ChevronRight size={14} />
          <span>{course.shortName || course.name}</span>
        </nav>
        <DemoBadge show={snapshot.source === 'demo'} />
      </div>

      <section className="course-hero panel">
        <div className="course-hero-copy">
          <CourseGlyph tone={course.tone} size="lg" />
          <div>
            <StatusPill status={st.status} label={st.label} />
            <h1>{course.name}</h1>
            <p>
              {course.code} · {course.credits} tín chỉ
              {course.creditsEstimated ? ' (ước tính)' : ''}
              {course.lecturer ? ` · ${course.lecturer}` : ''}
            </p>
          </div>
        </div>
        <div className="course-hero-score">
          <div>
            <span>Điểm hiện tại</span>
            <strong>
              {st.score == null ? '—' : st.score.toFixed(1)}
              <small>/10</small>
            </strong>
            <em>Theo {Math.round(st.gradedWeight)}% trọng số đã chấm</em>
          </div>
          <Ring size={66} value={st.score == null ? 0 : st.score * 10} stroke={6} track="rgba(255,255,255,.18)" color="var(--mint)">
            <CheckCircle2 size={22} color="#1ed3ad" />
          </Ring>
        </div>
      </section>

      <nav className="course-v3-links" aria-label="Học liệu và bài tập của môn">
        <a href={`#/materials/${course.id}`}>
          <LibraryBig size={16} />
          <span>Học liệu môn</span>
          <strong>{courseMaterialCount}</strong>
        </a>
        <a href={`#/assignments/${course.id}`}>
          <ClipboardList size={16} />
          <span>Bài tập & hạn nộp</span>
          <strong>{courseAssignmentCount}</strong>
        </a>
        <a href="#/review">
          <BookOpenCheck size={16} />
          <span>Ôn tập & Quiz</span>
        </a>
      </nav>

      <section className="course-summary-grid" aria-label="Tóm tắt môn học">
        <ScoreSummary
          label={metrics[0].label}
          value={metrics[0].value}
          unit={metrics[0].unit}
          hint={metrics[0].hint}
          icon={<BookOpen size={17} />}
          tint="tint-blue"
        />
        <ScoreSummary
          label={metrics[1].label}
          value={metrics[1].value}
          unit={metrics[1].unit}
          hint={metrics[1].hint}
          icon={<CheckCircle2 size={17} />}
          tint="tint-mint"
        />
        <ScoreSummary
          label={metrics[2].label}
          value={metrics[2].value}
          unit={metrics[2].unit}
          hint={metrics[2].hint}
          icon={<Clock3 size={17} />}
          tint="tint-amber"
        />
      </section>

      <div className="course-detail-grid">
        <div className="course-detail-main">
          <section className="panel grades-panel">
            <div className="section-head">
              <div>
                <h2 className="section-title">Các đầu điểm</h2>
                <p className="section-sub">Điểm hiện tại tính trên các đầu điểm đã chấm.</p>
              </div>
              <span className="count-pill">{course.assessments.length} đầu điểm</span>
            </div>
            <div className="table-scroll">
              <table className="grades-table">
                <thead>
                  <tr>
                    <th>Tên bài</th>
                    <th>Loại</th>
                    <th>Trọng số</th>
                    <th>Điểm /10</th>
                    <th>Trạng thái</th>
                    <th>Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {course.assessments.map((assessment) => {
                    const state = gradeState(assessment, threshold);
                    const score10 = assessmentScore10(assessment);
                    const isLow = score10 != null && score10 < threshold;
                    return (
                      <tr key={assessment.id} className={cx(isLow && 'grade-row-low')}>
                        <td className="grade-name">{assessment.name}</td>
                        <td className="grade-kind">{KIND_LABEL[assessment.kind]}</td>
                        <td>{assessment.weight}%</td>
                        <td className={cx('grade-score', isLow && 'grade-score-low')}>
                          {score10 == null ? '—' : score10.toFixed(1)}
                        </td>
                        <td>
                          <span className={`grade-status grade-status-${state.tone}`}>{state.label}</span>
                        </td>
                        <td className="grade-note">{noteFor(assessment)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="grades-footer">
              <span><Clock3 size={14} /> Trọng số {Math.round(st.totalWeight)}% · Còn {Math.round(st.remainingWeight)}% chưa chấm</span>
            </div>
          </section>

          {advice && (
            <section className="study-tip">
              <span className="study-tip-icon"><BookOpen size={20} /></span>
              <div>
                <h3>{adviceHeading}</h3>
                <p>Bắt đầu từ phần còn yếu rồi thử sức với đề mới trong mục tiêu GPA.</p>
                <a href="#/planner">Mở mục tiêu GPA <ArrowRight size={14} /></a>
              </div>
            </section>
          )}
        </div>

        <aside className="course-detail-rail">
          <section className="panel score-plan">
            <div className="section-head section-head-tight">
              <div>
                <h2 className="section-title">Kế hoạch kéo điểm</h2>
                <p className="section-sub">Mục tiêu điểm môn · thang 10</p>
              </div>
            </div>
            <div className="target-chips" role="group" aria-label="Mục tiêu điểm môn">
              {[
                { label: 'B+ · 7.5', value: 7.5 },
                { label: 'A− · 8.0', value: 8.0 },
                { label: 'A · 8.5', value: 8.5 },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={cx('target-chip', Math.abs(target - item.value) < 0.01 && 'target-chip-active')}
                  aria-pressed={Math.abs(target - item.value) < 0.01}
                  onClick={() => setTarget(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {focus ? (
              <>
                <div className="slider-head">
                  <div>
                    <strong>{focus.name}</strong>
                    <span>{focus.weight}% trọng số</span>
                  </div>
                  <span className="slider-value">{assumedFocus.toFixed(1)} / 10</span>
                </div>
                <input
                  className="score-slider"
                  type="range"
                  min={0}
                  max={10}
                  step={0.1}
                  value={assumedFocus}
                  aria-label={`Điểm giả định cho ${focus.name}`}
                  aria-valuetext={`${assumedFocus.toFixed(1)} trên 10`}
                  onChange={(event) => setAssumedFocus(Number(event.target.value))}
                />
                <div className="slider-scale"><span>0</span><span>5</span><span>10</span></div>
                <div className={cx('plan-result', forecast != null && forecast >= target && 'plan-result-ok')}>
                  {forecast != null && forecast >= target ? <CheckCircle2 size={16} /> : <Clock3 size={16} />}
                  <div>
                    <strong>
                      {required != null && required <= 10
                        ? `Cần ${Math.max(0, required).toFixed(1)} ở ${focus.name} để đạt ${target.toFixed(1)}`
                        : `Mục tiêu ${target.toFixed(1)} cần nhiều hơn 10.0 ở ${focus.name}`}
                    </strong>
                    <span>
                      Giả định các đầu điểm còn lại là {otherAssumed.toFixed(2)}/10 · Dự kiến {forecast?.toFixed(1)}/10
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <p className="muted-note">
                {st.remainingWeight > 0
                  ? 'Các đầu điểm còn lại không có trọng số — hãy xem Mục tiêu GPA.'
                  : 'Bạn đã có đủ trọng số điểm. Hãy xem điểm hiện tại ở trên.'}
              </p>
            )}
            <div className="plan-footer">
              <span>Điểm dự kiến môn</span>
              <strong>{forecast == null ? '—' : forecast.toFixed(1)} / 10</strong>
            </div>
          </section>

          <section className="panel course-calendar">
            <div className="section-head section-head-tight">
              <h2 className="section-title">Lịch sắp tới</h2>
              <CalendarDays size={18} />
            </div>
            <div className="course-calendar-list">
              {futureItems.slice(0, 3).map((item) => (
                <div className="course-calendar-row" key={item.id}>
                  <span className="date-tile">
                    <strong>{new Date(item.dueAt as string).getDate().toString().padStart(2, '0')}</strong>
                    <small>Thg {new Date(item.dueAt as string).getMonth() + 1}</small>
                  </span>
                  <div>
                    <strong>{item.name}</strong>
                    <small>
                      {formatDue(item.dueAt as string, now)}
                    </small>
                  </div>
                  <ChevronRight size={15} />
                </div>
              ))}
              {futureItems.length === 0 && <p className="muted-note">Không còn deadline nào cho môn này.</p>}
            </div>
            <a className="section-link course-calendar-link" href="#/calendar">
              Xem lịch của môn <ArrowRight size={14} />
            </a>
          </section>
        </aside>
      </div>

      <div className="course-detail-foot">
        <a className="back-link" href="#/courses"><ArrowLeft size={15} /> Quay lại danh sách môn</a>
      </div>
    </div>
  );
}
