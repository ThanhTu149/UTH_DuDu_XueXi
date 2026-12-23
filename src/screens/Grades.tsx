import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, GraduationCap, Radar } from 'lucide-react';
import type { Snapshot } from '../types';
import {
  assessmentScore10,
  computeGpa,
  getLowAssessments,
  getWeakestLowAssessments,
  statsMap,
  type LowAssessment,
} from '../lib/analytics';
import { CourseGlyph, DemoBadge, ProgressBar, cx } from '../components/ui';

type GradeFilter = 'all' | 'low' | 'pending' | 'graded';

interface GradeRecord extends LowAssessment {
  weight: number;
  graded: boolean;
  /** Đầu điểm đã chấm nhưng UTH để trọng số 0 (không tính GPA). */
  outsideWeight: boolean;
}

const KIND_LABEL: Record<string, string> = {
  quiz: 'Trắc nghiệm',
  assignment: 'Bài tập',
  attendance: 'Chuyên cần',
  project: 'Đồ án',
  midterm: 'Giữa kỳ',
  final: 'Thi cuối kỳ',
  other: 'Khác',
};

export function Grades({ snapshot }: { snapshot: Snapshot }) {
  const [filter, setFilter] = useState<GradeFilter>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const stats = useMemo(() => statsMap(snapshot), [snapshot]);
  const gpa = useMemo(() => computeGpa(snapshot, stats), [snapshot, stats]);
  const allLows = useMemo(() => getLowAssessments(snapshot), [snapshot]);
  const lows = useMemo(() => getWeakestLowAssessments(snapshot), [snapshot]);
  const threshold = snapshot.settings.lowGradeThreshold;

  const records: GradeRecord[] = useMemo(() => {
    const out: GradeRecord[] = [];
    for (const course of snapshot.courses) {
      for (const a of course.assessments) {
        const score10 = assessmentScore10(a);
        const outsideWeight = a.weight <= 0;
        // Giữ đầu điểm ngoài trọng số nếu đã có điểm (vd quiz/bài tập tự học) để không "mất" điểm đã làm;
        // đầu điểm ngoài trọng số chưa chấm vẫn ẩn cho gọn.
        if (outsideWeight && score10 == null) continue;
        out.push({
          courseId: course.id,
          courseName: course.shortName || course.name,
          courseTone: course.tone,
          assessment: a,
          score10: score10 ?? 0,
          weight: a.weight,
          graded: score10 != null,
          outsideWeight,
        });
      }
    }
    return out;
  }, [snapshot]);

  const graded = records.filter((r) => r.graded);
  const pending = records.filter((r) => !r.graded);
  const average10 =
    graded.length > 0
      ? graded.reduce((sum, r) => sum + r.score10 * r.weight, 0) / graded.reduce((sum, r) => sum + r.weight, 0)
      : null;

  const courseOptions = useMemo(
    () =>
      snapshot.courses
        .map((course) => ({
          id: course.id,
          label: course.shortName || course.name,
          count: records.filter((r) => r.courseId === course.id).length,
        }))
        .filter((option) => option.count > 0),
    [snapshot.courses, records],
  );
  const scopedRecords = courseFilter === 'all' ? records : records.filter((r) => r.courseId === courseFilter);
  const scopedGraded = scopedRecords.filter((r) => r.graded);
  const scopedPending = scopedRecords.filter((r) => !r.graded);
  const scopedLows = courseFilter === 'all' ? allLows : allLows.filter((row) => row.courseId === courseFilter);

  const filters: Array<{ value: GradeFilter; label: string; count: number }> = [
    { value: 'all', label: 'Tất cả', count: scopedRecords.length },
    { value: 'low', label: `Dưới ${threshold.toFixed(1)}`, count: scopedLows.length },
    { value: 'graded', label: 'Đã chấm', count: scopedGraded.length },
    { value: 'pending', label: 'Chưa có điểm', count: scopedPending.length },
  ];

  const visible = scopedRecords
    .filter((r) => {
      if (filter === 'all') return true;
      if (filter === 'low') return r.graded && r.weight > 0 && r.score10 < threshold;
      if (filter === 'graded') return r.graded;
      return !r.graded;
    })
    .sort((a, b) => {
      if (filter === 'all') {
        if (a.graded !== b.graded) return a.graded ? -1 : 1;
        if (a.graded) {
          if ((a.weight > 0) !== (b.weight > 0)) return a.weight > 0 ? -1 : 1;
          return a.score10 - b.score10;
        }
      }
      return 0;
    });

  return (
    <div className="page grades-page">
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">Bảng điểm cá nhân</span>
          <h1>Điểm số</h1>
          <p>Mọi đầu điểm trong một chỗ — biết mình đang ở đâu để đi tiếp.</p>
        </div>
        <DemoBadge show={snapshot.source === 'demo'} />
      </header>

      <section className="grade-kpis" aria-label="Tổng quan điểm số">
        <article className="grade-kpi">
          <span className="grade-kpi-icon tint-blue"><GraduationCap size={18} /></span>
          <span>GPA hiện tại</span>
          <strong>{gpa.gpa10 == null ? '—' : gpa.gpa10.toFixed(1)}<small>/10</small></strong>
          <em>Mục tiêu {snapshot.settings.targetGpa.toFixed(1)}</em>
        </article>
        <article className="grade-kpi">
          <span className="grade-kpi-icon tint-rose"><Radar size={18} /></span>
          <span>Môn có điểm yếu</span>
          <strong>{lows.length}</strong>
          <em>Mỗi môn lấy điểm yếu nhất · {allLows.length} đầu điểm dưới {threshold.toFixed(1)}/10</em>
        </article>
        <article className="grade-kpi">
          <span className="grade-kpi-icon tint-mint"><CheckCircle2 size={18} /></span>
          <span>Đã chấm</span>
          <strong>{graded.length}<small>/{records.length}</small></strong>
          <em>{average10 == null ? 'Chưa có điểm' : `Bình quân ${average10.toFixed(1)}/10 theo trọng số`}</em>
        </article>
        <article className="grade-kpi">
          <span className="grade-kpi-icon tint-amber"><Clock3 size={18} /></span>
          <span>Chưa có điểm</span>
          <strong>{pending.length}</strong>
          <em>Đừng quên deadline sắp tới</em>
        </article>
      </section>

      <div className="grades-layout">
        <section className="panel grade-low-panel">
          <div className="section-head">
            <div>
              <h2 className="section-title">Cần cải thiện</h2>
              <p className="section-sub">
                Mỗi môn chỉ hiện đầu điểm yếu nhất — {allLows.length} đầu điểm dưới {threshold.toFixed(1)} ở {lows.length} môn. Còn thời gian để xoay.
              </p>
            </div>
            <span className="count-pill">{lows.length} môn</span>
          </div>
          {lows.length === 0 ? (
            <div className="grade-all-clear">
              <CheckCircle2 size={22} /> Chưa có đầu điểm nào dưới ngưỡng cảnh báo. Giữ nhịp nha!
            </div>
          ) : (
            <div className="grade-low-list">
              {lows.map((row) => (
                <a key={row.assessment.id} href={`#/courses/${row.courseId}`} className="grade-low-card">
                  <CourseGlyph tone={row.courseTone} />
                  <div className="grade-low-main">
                    <span className="grade-low-title">
                      {row.courseName} · <strong>{row.assessment.name}</strong>
                    </span>
                    <ProgressBar
                      value={row.score10 * 10}
                      color={row.score10 < threshold - 1 ? 'var(--coral)' : 'var(--amber)'}
                      ariaLabel={`${row.assessment.name} ${row.score10.toFixed(1)} trên 10`}
                    />
                    <small>
                      Trọng số {row.assessment.weight}% · Cần +{Math.max(0, threshold - row.score10).toFixed(1)} điểm để chạm {threshold.toFixed(1)}
                    </small>
                  </div>
                  <span className="grade-low-score">{row.score10.toFixed(1)}<small>/10</small></span>
                  <ArrowRight size={15} />
                </a>
              ))}
            </div>
          )}
          <a className="section-link grade-low-link" href="#/planner">
            Thử kéo điểm trong GPA Planner <ArrowRight size={14} />
          </a>
        </section>

        <section className="grade-tip panel">
          <h2 className="section-title">Cách đọc ngưỡng</h2>
          <p>
            Ngưỡng cảnh báo hiện tại là <strong>{threshold.toFixed(1)}/10</strong>. Bạn có thể đổi ngưỡng trong
            <a href="#/settings"> Cài đặt</a>.
          </p>
          <ul>
            <li><i className="grade-dot good" /> Từ {threshold.toFixed(1)} trở lên: an tâm.</li>
            <li><i className="grade-dot warn" /> Từ {Math.max(0, threshold - 1).toFixed(1)} đến dưới {threshold.toFixed(1)}: cần để ý.</li>
            <li><i className="grade-dot bad" /> Dưới {Math.max(0, threshold - 1).toFixed(1)}: ưu tiên cứu.</li>
          </ul>
        </section>
      </div>

      <section className="panel grade-records-panel">
        <div className="section-head">
          <div>
            <h2 className="section-title">Tất cả đầu điểm</h2>
            <p className="section-sub">Gồm đầu điểm có trọng số và đầu điểm đã chấm ngoài trọng số (không tính GPA).</p>
          </div>
        </div>
        <div className="grade-records-toolbar">
          <div className="grade-course-filter">
            <label htmlFor="grade-course-select">Lọc theo môn</label>
            <select
              id="grade-course-select"
              aria-label="Lọc đầu điểm theo môn"
              value={courseFilter}
              onChange={(event) => setCourseFilter(event.target.value)}
            >
              <option value="all">Tất cả môn ({records.length})</option>
              {courseOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label} ({option.count})
                </option>
              ))}
            </select>
            {courseFilter !== 'all' && (
              <button type="button" className="grade-course-clear" onClick={() => setCourseFilter('all')}>
                Xoá lọc
              </button>
            )}
          </div>
          <div className="filter-tabs" role="tablist" aria-label="Lọc đầu điểm">
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={filter === item.value}
                className={cx('filter-tab', filter === item.value && 'filter-tab-active')}
                onClick={() => setFilter(item.value)}
              >
                {item.label} <span>{item.count}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grade-records">
          {visible.map((record) => {
            const score10 = record.graded ? record.score10 : null;
            const low = !record.outsideWeight && score10 != null && score10 < threshold;
            const overduePending =
              score10 == null &&
              record.assessment.status !== 'missing' &&
              !!record.assessment.dueAt &&
              new Date(record.assessment.dueAt).getTime() < Date.now();
            const pendingStatus =
              record.assessment.status === 'missing'
                ? 'Chưa nộp'
                : overduePending
                  ? 'Quá hạn chưa có điểm'
                  : 'Chưa có điểm';
            return (
              <a key={record.assessment.id} href={`#/courses/${record.courseId}`} className={cx('grade-record', low && 'grade-record-low')}>
                <div className="grade-record-course">
                  <CourseGlyph tone={record.courseTone} size="sm" />
                  <span>{record.courseName}</span>
                </div>
                <div className="grade-record-name">
                  <strong>{record.assessment.name}</strong>
                  <small>
                    {KIND_LABEL[record.assessment.kind] ?? 'Khác'} ·{' '}
                    {record.outsideWeight ? 'Ngoài trọng số' : `Trọng số ${record.weight}%`}
                  </small>
                </div>
                <div className="grade-record-score">
                  {score10 == null ? (
                    <span className="grade-record-pending">{pendingStatus}</span>
                  ) : (
                    <>
                      <strong>{score10.toFixed(1)}</strong><small>/10</small>
                      {record.outsideWeight ? (
                        <span className="grade-record-badge neutral">Không tính GPA</span>
                      ) : (
                        <span className={cx('grade-record-badge', low ? 'bad' : 'good')}>
                          {low ? 'Điểm thấp' : 'Ổn'}
                        </span>
                      )}
                    </>
                  )}
                </div>
                <ArrowRight size={15} />
              </a>
            );
          })}
          {visible.length === 0 && <p className="muted-note">Không có đầu điểm nào trong mục này.</p>}
        </div>
      </section>
    </div>
  );
}
