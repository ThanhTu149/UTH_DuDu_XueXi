import { useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Plus,
} from 'lucide-react';
import type { Snapshot, TaskItem } from '../types';
import { getAttentionItems, type AttentionItem } from '../lib/analytics';
import {
  addDays,
  formatDayMonth,
  formatLongDate,
  formatTimeVN,
  formatWeekday,
  localDateKey,
  startOfDay,
  startOfWeek,
} from '../lib/date';
import { DemoBadge, Modal, PriorityBadge, cx } from '../components/ui';

type DateFilter = 'upcoming' | 'overdue' | 'all' | 'done';

function inputDateTime(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

function defaultDue(): string {
  const d = new Date();
  d.setHours(23, 59, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return inputDateTime(d);
}

function DeadlineRow({
  item,
  task,
  onToggleTask,
  completed = false,
}: {
  item: AttentionItem;
  task?: TaskItem;
  onToggleTask?: (id: string) => void;
  completed?: boolean;
}) {
  const courseHref = item.courseId ? `#/courses/${item.courseId}` : '#/calendar';
  const href = item.kind === 'low-score' ? '#/grades' : courseHref;
  return (
    <div className={cx('deadline-row', `deadline-${item.priority}`, task && 'deadline-task', completed && 'deadline-completed')}>
      {task && onToggleTask ? (
        <button
          type="button"
          className={cx('deadline-check', completed && 'deadline-check-done')}
          aria-label={completed ? `Đánh dấu ${task.title} chưa xong` : `Đánh dấu ${task.title} đã xong`}
          onClick={() => onToggleTask(task.id)}
        >
          <Check size={14} />
        </button>
      ) : (
        <span className="deadline-bullet" aria-hidden="true" />
      )}
      <a href={href} className="deadline-main">
        <span className="deadline-title-line">
          <strong>{item.title}</strong>
          {completed ? <span className="deadline-done-pill">Đã xong</span> : <PriorityBadge priority={item.priority} />}
        </span>
        <span className="deadline-sub">
          {item.courseName || 'Hoạt động ngoài môn học'}
          {task ? ' · deadline tự thêm' : ''}
        </span>
      </a>
      <span className="deadline-meta">
        <Clock3 size={14} />
        {item.meta}
      </span>
      <span className="deadline-date">
        {item.dueAt ? `${formatDayMonth(item.dueAt)} · ${formatTimeVN(item.dueAt)}` : '—'}
      </span>
    </div>
  );
}

export function CalendarPage({
  snapshot,
  onUpdateSnapshot,
  notify,
}: {
  snapshot: Snapshot;
  onUpdateSnapshot: (updater: (previous: Snapshot) => Snapshot) => void;
  notify: (message: string) => void;
}) {
  const [filter, setFilter] = useState<DateFilter>('upcoming');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [due, setDue] = useState(defaultDue);
  const [detail, setDetail] = useState('');
  const now = new Date();
  const today = startOfDay(now);

  const allItems = getAttentionItems(snapshot, now, { ignoreDismissals: true })
    .filter((item) => item.kind === 'deadline' || item.kind === 'missing')
    .slice()
    .sort((a, b) => {
      const ad = a.dueAt ? new Date(a.dueAt).getTime() : 0;
      const bd = b.dueAt ? new Date(b.dueAt).getTime() : 0;
      return ad - bd;
    });
  const completedItems: AttentionItem[] = snapshot.tasks
    .filter((task) => task.completed)
    .map((task) => ({
      id: `task-${task.id}`,
      kind: 'deadline',
      priority: 'low',
      title: task.title,
      courseId: task.courseId,
      courseName: snapshot.courses.find((course) => course.id === task.courseId)?.shortName,
      detail: task.detail ?? '',
      meta: 'Đã xong',
      dueAt: task.dueAt,
      targetView: 'calendar',
    }));
  const overdue = allItems.filter((item) => item.dueAt && new Date(item.dueAt).getTime() < now.getTime());
  const upcoming = allItems.filter((item) => !item.dueAt || new Date(item.dueAt).getTime() >= now.getTime());
  const visible =
    filter === 'overdue' ? overdue : filter === 'upcoming' ? upcoming : filter === 'done' ? completedItems : allItems;
  const tasksById = new Map((snapshot.tasks || []).map((task) => [task.id, task]));

  const monday = startOfWeek(now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    const key = localDateKey(d);
    const count = allItems.filter((item) => item.dueAt && localDateKey(item.dueAt) === key).length;
    return { date: d, key, count, isToday: key === localDateKey(now) };
  });
  const todayCount = allItems.filter((item) => item.dueAt && localDateKey(item.dueAt) === localDateKey(now)).length;
  const weekCount = allItems.filter(
    (item) => item.dueAt && new Date(item.dueAt).getTime() >= monday.getTime() && new Date(item.dueAt).getTime() < addDays(monday, 7).getTime(),
  ).length;

  function submitDeadline(event: React.FormEvent) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const dueDate = new Date(due);
    if (Number.isNaN(dueDate.getTime())) return;
    const newTask: TaskItem = {
      id: `manual-${crypto.randomUUID()}`,
      title: cleanTitle,
      detail: detail.trim() || undefined,
      courseId: courseId || undefined,
      dueAt: dueDate.toISOString(),
      kind: 'other',
      completed: false,
    };
    onUpdateSnapshot((previous) => ({ ...previous, tasks: [...previous.tasks, newTask] }));
    notify(`Đã thêm deadline “${cleanTitle}”.`);
    setTitle('');
    setDetail('');
    setCourseId('');
    setDue(defaultDue());
    setModalOpen(false);
  }

  function toggleTask(id: string) {
    const task = snapshot.tasks.find((item) => item.id === id);
    if (!task) return;
    const willComplete = !task.completed;
    onUpdateSnapshot((previous) => ({
      ...previous,
      tasks: previous.tasks.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)),
    }));
    notify(willComplete ? 'Đã đánh dấu xong việc này.' : 'Đã mở lại việc này.');
  }

  return (
    <div className="page calendar-page">
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">Kế hoạch trước, bình tĩnh sau</span>
          <h1>Lịch &amp; deadline</h1>
          <p>Việc gì tới hạn trước, xử lý trước.</p>
        </div>
        <div className="page-heading-actions">
          <DemoBadge show={snapshot.source === 'demo'} />
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Thêm deadline
          </button>
        </div>
      </header>

      <section className="calendar-week panel">
        <div className="calendar-week-head">
          <div>
            <span className="summary-label">Tuần này</span>
            <h2>{formatDayMonth(monday)} – {formatDayMonth(addDays(monday, 6))}</h2>
          </div>
          <div className="calendar-week-stats">
            <span><strong>{todayCount}</strong> hôm nay</span>
            <span><strong>{weekCount}</strong> trong tuần</span>
            <span className={overdue.length ? 'overdue' : ''}><strong>{overdue.length}</strong> quá hạn</span>
          </div>
        </div>
        <div className="calendar-strip">
          {week.map((day) => (
            <div key={day.key} className={cx('calendar-day', day.isToday && 'calendar-day-today', day.count > 0 && 'calendar-day-has')}>
              <span>{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][(day.date.getDay() + 6) % 7]}</span>
              <strong>{day.date.getDate()}</strong>
              <i>{day.count > 0 ? `${day.count} việc` : 'trống'}</i>
            </div>
          ))}
        </div>
      </section>

      <section className="panel calendar-list-panel">
        <div className="section-head">
          <div>
            <h2 className="section-title">Danh sách deadline</h2>
            <p className="section-sub">{formatLongDate(now)} · còn {upcoming.length} việc sắp tới</p>
          </div>
          <div className="filter-tabs" role="tablist" aria-label="Lọc deadline">
            {([
              ['upcoming', 'Sắp tới', upcoming.length],
              ['overdue', 'Quá hạn', overdue.length],
              ['all', 'Tất cả', allItems.length],
              ['done', 'Đã xong', completedItems.length],
            ] as Array<[DateFilter, string, number]>).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={filter === value}
                className={cx('filter-tab', filter === value && 'filter-tab-active')}
                onClick={() => setFilter(value)}
              >
                {label} <span>{count}</span>
              </button>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="calendar-empty">
            <CheckCircle2 size={22} />
            <strong>Không có deadline nào ở mục này.</strong>
            <p>Tận hưởng chút bình yên nhé, hoặc thêm việc cần nhớ.</p>
          </div>
        ) : (
          <div className="deadline-list">
            {visible.map((item) => {
              const taskId = item.id.startsWith('task-') ? item.id.slice(5) : undefined;
              return (
                <DeadlineRow
                  key={item.id}
                  item={item}
                  task={taskId ? tasksById.get(taskId) : undefined}
                  onToggleTask={taskId ? toggleTask : undefined}
                  completed={filter === 'done'}
                />
              );
            })}
          </div>
        )}
      </section>

      {overdue.length > 0 && filter === 'upcoming' && (
        <p className="calendar-warning"><AlertTriangle size={14} /> Có {overdue.length} việc đã quá hạn — xem tab Quá hạn.</p>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Thêm deadline" eyebrow="Đừng để quên">
        <form className="deadline-form" onSubmit={submitDeadline}>
          <label>
            <span>Việc cần làm</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ví dụ: Nộp báo cáo thí nghiệm 2"
              autoFocus
              required
            />
          </label>
          <div className="form-row">
            <label>
              <span>Môn học</span>
              <select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
                <option value="">Không gắn môn</option>
                {snapshot.courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Hạn nộp</span>
              <input type="datetime-local" value={due} onChange={(event) => setDue(event.target.value)} required />
            </label>
          </div>
          <label>
            <span>Ghi chú <em>(không bắt buộc)</em></span>
            <input value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="Nộp qua Moodle, làm cùng nhóm…" />
          </label>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Huỷ</button>
            <button type="submit" className="btn btn-primary"><Plus size={16} /> Lưu deadline</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
