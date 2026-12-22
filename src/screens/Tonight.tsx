import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Clock3,
  Coffee,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import type { Snapshot } from '../types';
import { buildTonightPlan, type StudyPlanBlock } from '../lib/studyPlan';
import { formatLongDate, formatMinutesWords, formatTimeVN, greetingFor, round1 } from '../lib/date';
import { getWeekStudy } from '../lib/analytics';

const AVAILABLE_OPTIONS = [30, 60, 90, 120];

function blockHref(block: StudyPlanBlock): string {
  if (block.url) return block.url;
  if (block.targetView === 'grades') return '#/grades';
  if (block.courseId) return `#/courses/${block.courseId}`;
  return '#/calendar';
}

export function Tonight({ snapshot }: { snapshot: Snapshot }) {
  const [available, setAvailable] = useState(90);
  const now = useMemo(() => new Date(), [snapshot.syncedAt, available]);
  const plan = useMemo(() => buildTonightPlan(snapshot, now, available), [snapshot, now, available]);
  const week = useMemo(() => getWeekStudy(snapshot, now), [snapshot, now]);
  const firstName = snapshot.profile.name.trim().split(/\s+/).slice(-1)[0] || snapshot.profile.name;
  const focusBlocks = plan.blocks.filter((block) => block.kind !== 'buffer');
  const hasActionable = plan.totalDemandMinutes > 0;
  const weekPct = snapshot.settings.weeklyStudyGoalMinutes
    ? Math.min(100, Math.round((week.total / snapshot.settings.weeklyStudyGoalMinutes) * 100))
    : 0;

  return (
    <div className="page tonight-page">
      <header className="page-heading tonight-heading">
        <div>
          <span className="page-eyebrow">Tối nay học gì?</span>
          <h1>{greetingFor(now)}, {firstName} ơi!</h1>
          <p>Chọn số phút bạn thật sự rảnh — DuDu chia việc vừa sức, ưu tiên cái còn cứu được.</p>
        </div>
        <div className="page-heading-actions">
          <span className="tonight-date-chip"><MoonStar size={14} /> {formatLongDate(now)}</span>
        </div>
      </header>

      <section className="tonight-top-grid">
        <div className="tonight-control panel">
          <div className="tonight-control-head">
            <div>
              <span className="section-eyebrow">Quỹ thời gian tối nay</span>
              <h2 className="section-title">Bạn rảnh bao lâu?</h2>
              <p className="section-sub">DuDu giữ lại một chút dự phòng, không nhồi kín lịch.</p>
            </div>
            <div className="tonight-available-badge">
              <strong>{plan.availableMinutes}</strong>
              <span>phút</span>
            </div>
          </div>
          <div className="tonight-time-options" role="group" aria-label="Chọn số phút rảnh tối nay">
            {AVAILABLE_OPTIONS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                className={`tonight-time-option${available === minutes ? ' is-selected' : ''}`}
                aria-pressed={available === minutes}
                onClick={() => setAvailable(minutes)}
              >
                {minutes} phút
              </button>
            ))}
          </div>
          <div className="tonight-control-foot">
            <div className="tonight-progress-copy">
              <span><Clock3 size={14} /> Đã dành {formatMinutesWords(week.total)} tuần này</span>
              <strong>{weekPct}% mục tiêu {formatMinutesWords(snapshot.settings.weeklyStudyGoalMinutes)}</strong>
            </div>
            <div className="tonight-progress"><i style={{ width: `${weekPct}%` }} /></div>
          </div>
        </div>

        <div className="tonight-summary panel">
          <span className="section-eyebrow">Kế hoạch đề xuất</span>
          <div className="tonight-summary-numbers">
            <div>
              <strong>{plan.plannedMinutes}<small> phút</small></strong>
              <span>Tập trung</span>
            </div>
            <div>
              <strong>{plan.bufferMinutes}<small> phút</small></strong>
              <span>Dự phòng</span>
            </div>
            <div>
              <strong>{focusBlocks.length}<small> việc</small></strong>
              <span>Vừa sức</span>
            </div>
          </div>
          <p className="tonight-summary-message">
            <Sparkles size={15} /> {plan.message}
          </p>
          {!hasActionable && (
            <div className="tonight-empty-note">
              <Coffee size={18} />
              <span>Không có deadline hay điểm yếu nào đang chờ. Học nhẹ 20 phút cũng được, hoặc nghỉ thật.</span>
            </div>
          )}
        </div>
      </section>

      <div className="tonight-layout">
        <section className="tonight-plan panel">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Từng bước một</span>
              <h2 className="section-title">Lịch học tối nay</h2>
              <p className="section-sub">Bấm vào việc để mở đúng bài / môn học trên UTH.</p>
            </div>
            <span className="tonight-total-chip">{plan.plannedMinutes} phút tập trung</span>
          </div>

          {plan.blocks.length === 0 ? (
            <div className="tonight-no-blocks">
              <MoonStar size={22} /> Chưa có khối học nào — thử chọn thêm thời gian hoặc nghỉ ngơi nhé.
            </div>
          ) : (
            <ol className="tonight-blocks">
              {plan.blocks.map((block, index) => {
                const start = new Date(now.getTime() + block.startOffsetMinutes * 60_000);
                if (block.kind === 'buffer') {
                  return (
                    <li key={block.id} className="tonight-block tonight-block-buffer">
                      <div className="tonight-block-time">
                        <strong>{formatTimeVN(start)}</strong>
                        <span>{block.minutes} phút</span>
                      </div>
                      <div className="tonight-block-main">
                        <span className="tonight-block-kicker"><Coffee size={13} /> Dự phòng</span>
                        <h3>{block.title}</h3>
                        <p>{block.reason}</p>
                      </div>
                    </li>
                  );
                }
                const href = blockHref(block);
                const external = !!block.url;
                return (
                  <li key={block.id} className={`tonight-block tonight-block-${block.kind}`}>
                    <div className="tonight-block-time">
                      <span className="tonight-step-index">{String(index + 1).padStart(2, '0')}</span>
                      <strong>{formatTimeVN(start)}</strong>
                      <span>{block.minutes} phút</span>
                    </div>
                    <div className="tonight-block-main">
                      <span className="tonight-block-kicker">
                        {block.kind === 'review' ? 'Ôn lại điểm yếu' : 'Hạn nộp'}
                        {block.courseName ? ` · ${block.courseName}` : ''}
                      </span>
                      <h3>{block.title}</h3>
                      <p>{block.reason}</p>
                    </div>
                    <a
                      className="btn btn-ghost btn-sm tonight-block-action"
                      href={href}
                      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                    >
                      {external ? 'Mở bài' : 'Xem chi tiết'} {external ? <ArrowUpRight size={14} /> : <ArrowRight size={14} />}
                    </a>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="tonight-method">
            <CalendarClock size={16} />
            <p>
              <strong>Cách DuDu xếp:</strong> việc còn hạn trong 24 giờ lên trước, sau đó là đầu điểm yếu nhất
              của mỗi môn, rồi mới tới việc còn xa. Mỗi khối là ước lượng thô; bạn có thể bắt đầu muộn hơn
              hoặc dời lại nếu cần.
            </p>
          </div>
        </section>

        <aside className="tonight-side">
          <section className="panel tonight-deferred">
            <div className="section-head">
              <div>
                <span className="section-eyebrow">Nếu không đủ thời gian</span>
                <h2 className="section-title">Việc nên dời</h2>
              </div>
              <span className="count-pill">{plan.deferred.length} việc</span>
            </div>
            {plan.deferred.length === 0 ? (
              <div className="tonight-deferred-empty">
                <Sparkles size={18} /> Không có việc nào bị dời — vừa đủ cho tối nay.
              </div>
            ) : (
              <>
                <p className="tonight-deferred-note">
                  Tổng việc gợi ý khoảng <strong>{plan.totalDemandMinutes} phút</strong>, tối nay bạn có{' '}
                  <strong>{plan.availableMinutes} phút</strong>. Những việc dưới đây để mai hoặc tối khác nhé:
                </p>
                <ul className="tonight-deferred-list">
                  {plan.deferred.slice(0, 8).map((item) => (
                    <li key={item.id}>
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.courseName ? `${item.courseName} · ` : ''}{item.reason}</small>
                      </div>
                      <span>{item.minutes}′</span>
                    </li>
                  ))}
                </ul>
                {plan.deferred.length > 8 && (
                  <p className="tonight-deferred-more">…và {plan.deferred.length - 8} việc khác.</p>
                )}
              </>
            )}
          </section>

          <section className="panel tonight-tip">
            <MoonStar size={18} />
            <div>
              <strong>Ôn đều hơn là học bù.</strong>
              <p>
                Không cần làm hết một lượt. Làm xong khối đầu tiên, quay lại đây để xem phần còn lại. Mục tiêu
                tuần hiện tại: {round1(week.total / 60)} giờ / {round1(snapshot.settings.weeklyStudyGoalMinutes / 60)} giờ.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
