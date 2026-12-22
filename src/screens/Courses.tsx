import { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { Snapshot } from '../types';
import { statsMap, type CourseStatus } from '../lib/analytics';
import { formatDue } from '../lib/date';
import { CourseGlyph, DemoBadge, ProgressBar, StatusPill, cx } from '../components/ui';

type Filter = 'all' | 'good' | 'watch' | 'risk' | 'none';

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'good', label: 'Ổn' },
  { value: 'watch', label: 'Theo dõi' },
  { value: 'risk', label: 'Nguy cơ' },
  { value: 'none', label: 'Chưa có điểm' },
];

function statusColor(status: CourseStatus): string {
  if (status === 'good') return 'var(--mint)';
  if (status === 'watch') return 'var(--amber)';
  if (status === 'risk') return 'var(--coral)';
  return 'var(--line-strong)';
}

export function Courses({ snapshot }: { snapshot: Snapshot }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const stats = useMemo(() => statsMap(snapshot), [snapshot]);
  const counts = useMemo(() => {
    const base: Record<Filter, number> = { all: snapshot.courses.length, good: 0, watch: 0, risk: 0, none: 0 };
    for (const course of snapshot.courses) {
      const status = stats[course.id]?.status ?? 'none';
      base[status] += 1;
    }
    return base;
  }, [snapshot, stats]);

  const filtered = snapshot.courses.filter((course) => {
    const st = stats[course.id];
    const statusOk = filter === 'all' || (st?.status ?? 'none') === filter;
    const term = query.trim().toLocaleLowerCase('vi');
    const queryOk =
      !term ||
      `${course.name} ${course.code} ${course.lecturer ?? ''}`.toLocaleLowerCase('vi').includes(term);
    return statusOk && queryOk;
  });

  return (
    <div className="page courses-page">
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">Học kỳ này</span>
          <h1>Môn học</h1>
          <p>
            {snapshot.courses.length} môn đang theo dõi · {snapshot.profile.termLabel}
          </p>
        </div>
        <DemoBadge show={snapshot.source === 'demo'} />
      </header>

      <div className="courses-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Lọc theo trạng thái môn học">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              className={cx('filter-tab', filter === item.value && 'filter-tab-active')}
              onClick={() => setFilter(item.value)}
            >
              {item.label} <span>{counts[item.value]}</span>
            </button>
          ))}
        </div>
        <label className="field-with-icon courses-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            placeholder="Tìm môn học, mã lớp…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Tìm môn học"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="panel empty-panel">
          <strong>Không tìm thấy môn phù hợp</strong>
          <p>Thử xoá bộ lọc hoặc gõ tên khác nhé.</p>
        </div>
      ) : (
        <div className="courses-list-grid">
          {filtered.map((course) => {
            const st = stats[course.id];
            const score = st?.score;
            return (
              <a key={course.id} className="course-list-card" href={`#/courses/${course.id}`}>
                <div className="course-list-top">
                  <CourseGlyph tone={course.tone} size="lg" />
                  <div className="course-list-heading">
                    <div className="course-list-code">
                      {course.code} · {course.credits} tín chỉ
                      {course.creditsEstimated ? ' (ước tính)' : ''}
                    </div>
                    <h2>{course.name}</h2>
                    <p>{course.lecturer || course.highlight || 'Môn đang học trong học kỳ'}</p>
                  </div>
                  <StatusPill status={st?.status ?? 'none'} label={st?.label} />
                </div>
                <div className="course-list-metrics">
                  <div className="course-list-score">
                    <span>Điểm hiện tại</span>
                    <strong>
                      {score == null ? '—' : score.toFixed(1)}
                      <small>/10</small>
                    </strong>
                  </div>
                  <div className="course-list-progress">
                    <div>
                      <span>Tiến độ</span>
                      <strong>{st?.progress ?? 0}%</strong>
                    </div>
                    <ProgressBar
                      value={st?.progress ?? 0}
                      color={statusColor(st?.status ?? 'none')}
                      ariaLabel={`Tiến độ ${course.name}`}
                    />
                  </div>
                  <div className="course-list-next">
                    <span>Tiếp theo</span>
                    <strong>
                      {st?.nextAssessment
                        ? `${st.nextAssessment.name} · ${formatDue(st.nextAssessment.dueAt ?? '')}`
                        : 'Không có deadline gần'}
                    </strong>
                  </div>
                </div>
                <span className="course-list-open">
                  Xem chi tiết đầu điểm <ArrowUpRight size={15} />
                </span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
