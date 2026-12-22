import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Save,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { Snapshot } from '../types';
import { computeGpa, statsMap, type CourseStats } from '../lib/analytics';
import { round1 } from '../lib/date';
import { CourseGlyph, DemoBadge, cx } from '../components/ui';

const PLANNER_KEY = 'dudu.planner.v1';

interface SavedScenario {
  target: number;
  scores: Record<string, number>;
  savedAt: string;
}

function readSavedScenario(): SavedScenario | null {
  try {
    const raw = window.localStorage.getItem(PLANNER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedScenario;
    if (!parsed || typeof parsed.target !== 'number' || typeof parsed.scores !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function currentScores(
  snapshot: Snapshot,
  stats: Record<string, CourseStats>,
  fallback: number,
): Record<string, number> {
  return Object.fromEntries(
    snapshot.courses.map((course) => [
      course.id,
      Math.max(0, Math.min(10, round1(stats[course.id]?.score ?? fallback))),
    ]),
  );
}

const SCENARIO_TARGETS = [8.0, 8.5, 8.9];

export function Planner({
  snapshot,
  onSetTargetGpa,
  notify,
}: {
  snapshot: Snapshot;
  onSetTargetGpa: (target: number) => void;
  notify: (message: string) => void;
}) {
  const stats = useMemo(() => statsMap(snapshot), [snapshot]);
  const gpa = useMemo(() => computeGpa(snapshot, stats), [snapshot, stats]);
  const current = useMemo(
    () => currentScores(snapshot, stats, gpa.gpa10 ?? 8.0),
    [snapshot, stats, gpa.gpa10],
  );
  const suggested = useMemo(() => {
    const result: Record<string, number> = { ...current };
    for (const course of snapshot.courses) {
      const value = current[course.id] ?? 0;
      if (value > 0 && value < 8.5) result[course.id] = Math.min(10, round1(value + 0.4));
      else if (value >= 8.5 && value < 9.5) result[course.id] = Math.min(10, round1(value + 0.1));
    }
    return result;
  }, [current, snapshot.courses]);
  const [saved, setSaved] = useState<SavedScenario | null>(() => readSavedScenario());
  const [scores, setScores] = useState<Record<string, number>>(() => {
    const fromSaved = saved?.scores;
    if (!fromSaved) return suggested;
    const result: Record<string, number> = { ...current };
    for (const course of snapshot.courses) {
      if (typeof fromSaved[course.id] === 'number') {
        result[course.id] = Math.max(0, Math.min(10, fromSaved[course.id]));
      }
    }
    return result;
  });
  const [target, setTarget] = useState<number>(() => {
    const initial = saved?.target;
    if (typeof initial === 'number') return initial;
    return Math.min(10, Math.max(8.0, round1((gpa.gpa10 ?? 8.0) + 0.5)));
  });
  const [dirty, setDirty] = useState(() => !saved);

  const projected = useMemo(() => {
    let weighted = 0;
    let credits = 0;
    for (const course of snapshot.courses) {
      const credit = Number(course.credits) || 0;
      if (credit <= 0) continue;
      weighted += (scores[course.id] ?? 0) * credit;
      credits += credit;
    }
    return credits > 0 ? weighted / credits : null;
  }, [snapshot.courses, scores]);

  const totalCredits = snapshot.courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
  const gap = gpa.gpa10 == null || target == null ? 0 : target - gpa.gpa10;
  const missingToTarget = projected == null ? null : target - projected;
  const bestCourse = [...snapshot.courses]
    .filter((c) => (c.credits || 0) > 0)
    .sort((a, b) => b.credits - a.credits)[0];

  function updateScore(courseId: string, value: number) {
    setScores((prev) => ({ ...prev, [courseId]: Math.max(0, Math.min(10, value)) }));
    setDirty(true);
  }

  function resetScenario() {
    setScores(current);
    setDirty(true);
  }

  function saveScenario() {
    const payload: SavedScenario = { target, scores, savedAt: new Date().toISOString() };
    try {
      window.localStorage.setItem(PLANNER_KEY, JSON.stringify(payload));
    } catch {
      notify('Không lưu được kịch bản trên trình duyệt này.');
      return;
    }
    setSaved(payload);
    setDirty(false);
    notify(`Đã lưu kịch bản GPA ${projected?.toFixed(1) ?? '—'} trên thiết bị này.`);
  }

  function applyTarget() {
    onSetTargetGpa(round1(target));
    notify(`Đã đặt mục tiêu GPA học kỳ thành ${target.toFixed(1)}/10.`);
  }

  const savedChip = dirty ? 'Chưa lưu' : saved ? 'Đã lưu trên thiết bị' : 'Chưa lưu';

  return (
    <div className="page planner-page">
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">Điều chỉnh tương lai</span>
          <h1>Mục tiêu GPA</h1>
          <p>Thử kịch bản điểm cho {snapshot.profile.termLabel}.</p>
        </div>
        <DemoBadge show={snapshot.source === 'demo'} />
      </header>

      <section className="planner-summary panel">
        <div className="planner-summary-cell planner-summary-goal">
          <span className="summary-label">Mục tiêu GPA học kỳ</span>
          <strong>{snapshot.settings.targetGpa.toFixed(1)} <small>/ 10</small></strong>
          <span className="summary-caption">Mục tiêu đang dùng · lưu trong Cài đặt</span>
        </div>
        <div className="planner-summary-cell">
          <span className="summary-label">Mục tiêu cho kịch bản</span>
          <div className="target-options" role="group" aria-label="Mục tiêu cho kịch bản">
            {SCENARIO_TARGETS.map((value) => (
              <button
                key={value}
                type="button"
                className={cx('target-option', Math.abs(target - value) < 0.01 && 'target-option-active')}
                aria-pressed={Math.abs(target - value) < 0.01}
                onClick={() => {
                  setTarget(value);
                  setDirty(true);
                }}
              >
                {value.toFixed(1)}
              </button>
            ))}
          </div>
          <span className="summary-caption">Chọn mốc để xem cần cải thiện bao nhiêu</span>
        </div>
        <div className="planner-summary-cell">
          <span className="summary-label">GPA hiện tại</span>
          <strong>{gpa.gpa10 == null ? '—' : gpa.gpa10.toFixed(1)} <small>/ 10</small></strong>
          <span className="summary-caption">Theo điểm đã có</span>
        </div>
        <div className="planner-summary-cell planner-summary-gap">
          <span className="summary-label">Cần cải thiện so với hiện tại</span>
          <strong>
            {gap > 0 ? `+${gap.toFixed(1)}` : '✓'} <small>điểm</small>
          </strong>
          <span className="summary-caption">
            {gap > 0 ? `Để chạm mục tiêu ${target.toFixed(1)}` : 'Đã chạm hoặc vượt mục tiêu kịch bản'}
          </span>
        </div>
      </section>

      <div className="planner-grid">
        <section className="panel planner-table-panel">
          <div className="section-head">
            <div>
              <h2 className="section-title">Điểm dự kiến theo môn</h2>
              <p className="section-sub">Mỗi môn đóng góp theo số tín chỉ. Thanh trượt dùng thang 0–10.</p>
            </div>
            <button type="button" className="btn btn-ghost btn-small" onClick={resetScenario}>
              <RotateCcw size={14} /> Đặt lại
            </button>
          </div>
          <div className="planner-table-head" aria-hidden="true">
            <span>Môn học</span><span>Hiện tại</span><span>Điểm dự kiến</span><span>Mức điểm</span>
          </div>
          <div className="planner-rows">
            {snapshot.courses.map((course) => {
              const st = stats[course.id];
              const value = scores[course.id] ?? 0;
              const changed = Math.abs(value - (current[course.id] ?? 0)) > 0.001;
              return (
                <div className={cx('planner-row', changed && 'planner-row-changed')} key={course.id}>
                  <div className="planner-course">
                    <CourseGlyph tone={course.tone} />
                    <div>
                      <strong>{course.name}</strong>
                      <span>{course.code} · {course.credits} tín chỉ</span>
                    </div>
                  </div>
                  <div className="planner-current">
                    <strong>{st?.score == null ? '—' : st.score.toFixed(1)}</strong>
                    <span>/10</span>
                  </div>
                  <div className="planner-slider-cell">
                    <input
                      className="score-slider"
                      type="range"
                      min={0}
                      max={10}
                      step={0.1}
                      value={value}
                      aria-label={`Điểm dự kiến môn ${course.name}`}
                      aria-valuetext={`${value.toFixed(1)} trên 10`}
                      onChange={(event) => updateScore(course.id, Number(event.target.value))}
                    />
                    <div className="slider-scale"><span>0</span><span>10</span></div>
                  </div>
                  <output className={cx('planner-value', changed && 'planner-value-changed')}>
                    {value.toFixed(1)} / 10
                  </output>
                </div>
              );
            })}
          </div>
          <p className="planner-total-note">
            Tổng (điểm dự kiến × tín chỉ) / {totalCredits} tín chỉ đang học · GPA hiện tại tính theo điểm đã có.
          </p>
        </section>

        <aside className="planner-rail">
          <section className="planner-result-card">
            <div className="planner-result-head">
              <span>Kết quả kịch bản</span>
              <span className="planner-save-chip">{savedChip}</span>
            </div>
            <div className="planner-result-label">GPA dự kiến</div>
            <div className="planner-result-number">
              {projected == null ? '—' : projected.toFixed(1)}
              <small>/10</small>
            </div>
            <p className="planner-result-gap">
              {missingToTarget == null
                ? 'Chưa có điểm để tính.'
                : missingToTarget > 0.04
                  ? `Còn thiếu ${missingToTarget.toFixed(1)} so với mục tiêu ${target.toFixed(1)}`
                  : `Đã chạm mục tiêu ${target.toFixed(1)}${missingToTarget < -0.04 ? ` · vượt ${Math.abs(missingToTarget).toFixed(1)}` : ''}`}
            </p>
            <div className="projection-track">
              <div className="projection-fill" style={{ width: `${Math.min(100, Math.max(0, (projected ?? 0) * 10))}%` }} />
              <span className="projection-target-mark" style={{ left: `${Math.min(100, Math.max(0, target * 10))}%` }} />
            </div>
            <div className="projection-labels">
              <span>0</span>
              <span style={{ left: `${Math.min(100, Math.max(0, target * 10))}%` }}>Mục tiêu {target.toFixed(1)}</span>
              <span>10</span>
            </div>
            <div className="planner-result-delta">
              <TrendingUp size={14} />
              {gpa.gpa10 == null || projected == null
                ? 'Chưa có điểm hiện tại'
                : projected >= gpa.gpa10
                  ? `Tăng ${(projected - gpa.gpa10).toFixed(1)} so với điểm hiện tại`
                  : `Giảm ${(gpa.gpa10 - projected).toFixed(1)} so với điểm hiện tại`}
            </div>
          </section>

          {bestCourse && (
            <section className="planner-tip panel">
              <div className="planner-tip-icon"><Lightbulb size={18} /></div>
              <div>
                <h3>Thử tăng điểm {bestCourse.shortName || bestCourse.name}</h3>
                <p>
                  Môn này có {bestCourse.credits} tín chỉ. Tăng 1 điểm sẽ cộng khoảng{' '}
                  <strong>{totalCredits ? (bestCourse.credits / totalCredits).toFixed(2) : '—'}</strong>{' '}
                  vào GPA học kỳ.
                </p>
              </div>
            </section>
          )}

          <section className="panel planner-actions">
            <h3>Lưu hoặc áp dụng</h3>
            <button type="button" className="btn btn-ghost planner-action-btn" onClick={saveScenario}>
              <Save size={16} /> Lưu kịch bản
            </button>
            <button type="button" className="btn btn-primary planner-action-btn" onClick={applyTarget}>
              <Target size={16} /> Đặt làm mục tiêu
            </button>
            <p>
              Kịch bản lưu trên thiết bị này.
              {saved?.savedAt && !dirty ? (
                <span><Check size={12} /> Đã lưu lúc {new Date(saved.savedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
              ) : null}
            </p>
          </section>
        </aside>
      </div>

      <p className="planner-footnote">
        <CheckCircle2 size={14} /> GPA dự kiến chỉ là mô phỏng từ điểm bạn kéo trên thanh trượt, không phải cam kết điểm chính thức.
      </p>
    </div>
  );
}
