import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  CloudDownload,
  Database,
  FileText,
  HardDrive,
  LibraryBig,
  LockKeyhole,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { LearningSyncProgress, Snapshot } from '../types';
import { formatDayMonth, formatTimeVN } from '../lib/date';
import { formatFileSize, getCourseShortName, getLibraryCounts } from '../lib/learning';
import './sync.css';

interface SyncCenterProps {
  snapshot: Snapshot;
  onLearningSync: () => void;
  learningSyncing: boolean;
  learningProgress: LearningSyncProgress | null;
  onSync: () => void;
  syncing: boolean;
  notify: (message: string, isError?: boolean) => void;
}

type SourceTone = 'ok' | 'partial' | 'pending' | 'error' | 'demo';

function SourceStatus({ tone, label }: { tone: SourceTone; label: string }) {
  return <span className={`sync-status sync-status-${tone}`}>{label}</span>;
}

export function SyncCenter({
  snapshot,
  onLearningSync,
  learningSyncing,
  learningProgress,
  onSync,
  syncing,
  notify,
}: SyncCenterProps) {
  const [showByCourse, setShowByCourse] = useState(false);
  const counts = useMemo(() => getLibraryCounts(snapshot), [snapshot]);
  const library = snapshot.library;
  const sync = library?.sync;
  const isDemo = snapshot.source === 'demo';
  const busy = learningSyncing || syncing;

  const byCourse = useMemo(() => {
    if (!library) return [];
    return snapshot.courses
      .map((course) => {
        const materials = library.materials.filter((item) => item.courseId === course.id);
        const files = materials.reduce(
          (sum, item) => sum + (item.localPath ? 1 : 0) + (item.files ?? []).filter((file) => file.localPath).length,
          0,
        );
        const bytes = materials.reduce((sum, item) => {
          if (item.localPath) return sum + (item.sizeBytes ?? 0);
          return sum + (item.files ?? []).reduce((inner, file) => inner + (file.localPath ? file.sizeBytes ?? 0 : 0), 0);
        }, 0);
        return { course, materials: materials.length, files, bytes };
      })
      .filter((row) => row.materials > 0);
  }, [library, snapshot.courses]);

  const progressPct = learningProgress?.done != null && learningProgress.total
    ? Math.max(4, Math.min(100, Math.round((learningProgress.done / learningProgress.total) * 100)))
    : learningSyncing
      ? 12
      : 0;

  const contentsPartial = Boolean(sync && (sync.sources?.contents === false || (sync.failedCourseIds?.length ?? 0) > 0));
  const downloadedFiles = sync?.downloadedFiles ?? 0;
  const totalFiles = sync?.files ?? 0;
  const storedSize = formatFileSize(sync?.downloadedBytes);

  return (
    <div className="page sync-page">
      <header className="page-heading sync-heading">
        <div>
          <span className="page-eyebrow">Dữ liệu UTH</span>
          <h1>Trung tâm đồng bộ</h1>
          <p>Mọi học liệu, bài tập, quiz, thông báo và điểm số được sao lưu cục bộ — bạn chủ động chọn khi nào clone về máy.</p>
        </div>
        <div className="page-heading-actions sync-heading-actions">
          <button type="button" className="btn btn-primary" onClick={onLearningSync} disabled={busy}>
            <CloudDownload size={16} className={learningSyncing ? 'spin' : undefined} />
            {learningSyncing ? 'Đang clone học liệu…' : 'Đồng bộ học liệu'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSync} disabled={busy}>
            <RefreshCw size={16} className={syncing ? 'spin' : undefined} />
            {syncing ? 'Đang đồng bộ…' : 'Đồng bộ điểm & lịch'}
          </button>
        </div>
      </header>

      {learningSyncing ? (
        <section className="sync-hero sync-hero-running" aria-live="polite">
          <div className="sync-hero-main">
            <span className="sync-hero-icon"><CloudDownload size={22} /></span>
            <div>
              <strong>Đang clone dữ liệu UTH…</strong>
              <p>{learningProgress?.message ?? 'Đang đọc cấu trúc môn và học liệu từ UTH.'}</p>
            </div>
          </div>
          <div className="sync-progress-wrap">
            <div className="sync-progress">
              <i style={{ width: `${progressPct}%` }} />
            </div>
            <span>
              {learningProgress?.done != null && learningProgress.total
                ? `${learningProgress.done}/${learningProgress.total}`
                : 'Đang chuẩn bị…'}
            </span>
          </div>
        </section>
      ) : (
        <section className={`sync-hero${isDemo ? ' sync-hero-demo' : ''}`}>
          <div className="sync-hero-main">
            <span className="sync-hero-icon"><Database size={22} /></span>
            <div>
              <strong>
                {isDemo
                  ? 'Đang xem dữ liệu minh hoạ'
                  : sync
                    ? sync.partial
                      ? 'Lần clone gần nhất hoàn tất một phần'
                      : 'Kho học liệu đã sẵn sàng'
                    : snapshot.sync
                      ? 'Chưa clone học liệu'
                      : 'Chưa đồng bộ UTH'}
              </strong>
              <p>
                {isDemo
                  ? 'Đăng nhập UTH và bấm Đồng bộ học liệu để clone dữ liệu thật về máy.'
                  : sync
                    ? `Clone lúc ${formatTimeVN(sync.at)} · ${formatDayMonth(sync.at)}/${new Date(sync.at).getFullYear()} · ${sync.materials} học liệu, ${sync.downloadedFiles}/${sync.files} tệp đã lưu local.`
                    : snapshot.sync
                      ? 'Điểm và lịch đã có; bấm Đồng bộ học liệu để clone thêm tài liệu, bài tập, quiz và thông báo.'
                      : 'Kết nối UTH để bắt đầu sao lưu dữ liệu học tập về máy.'}
              </p>
            </div>
          </div>
          {sync?.partial && (
            <div className="sync-hero-warn">
              <AlertTriangle size={15} /> Dữ liệu cũ của phần lỗi vẫn được giữ — xem cảnh báo bên dưới.
            </div>
          )}
        </section>
      )}

      <div className="sync-grid">
        <section className="panel sync-sources">
          <div className="section-head">
            <div>
              <h2 className="section-title">Nguồn dữ liệu UTH</h2>
              <p className="section-sub">Tiến độ và lần cập nhật gần nhất của từng nguồn.</p>
            </div>
            <span className="sync-count-chip">{isDemo ? 'Bản minh hoạ' : `${snapshot.courses.length} môn`}</span>
          </div>

          <div className="sync-source-list">
            <article className="sync-source-row">
              <span className="sync-source-icon tint-mint"><LibraryBig size={18} /></span>
              <div className="sync-source-copy">
                <strong>Học liệu</strong>
                <small>
                  {counts.materials} học liệu · {downloadedFiles}/{totalFiles} tệp local
                  {sync ? ` · cập nhật ${formatTimeVN(sync.at)}` : ''}
                </small>
                <div className="sync-source-bar"><i style={{ width: contentsPartial ? '62%' : library ? '100%' : '0%' }} /></div>
              </div>
              <SourceStatus
                tone={!library ? 'pending' : contentsPartial || sync?.partial ? 'partial' : 'ok'}
                label={!library ? 'Chưa clone' : contentsPartial ? 'Một phần' : 'Hoàn tất'}
              />
            </article>

            <article className="sync-source-row">
              <span className="sync-source-icon tint-blue"><ClipboardList size={18} /></span>
              <div className="sync-source-copy">
                <strong>Bài tập</strong>
                <small>{counts.assignments} bài tập · {counts.openAssignments} đang mở</small>
                <div className="sync-source-bar"><i style={{ width: !library ? '0%' : sync?.sources?.assignments === false ? '55%' : '100%' }} /></div>
              </div>
              <SourceStatus
                tone={!library ? 'pending' : sync?.sources?.assignments === false ? 'partial' : 'ok'}
                label={!library ? 'Chưa clone' : sync?.sources?.assignments === false ? 'Lỗi — giữ cũ' : 'Hoàn tất'}
              />
            </article>

            <article className="sync-source-row">
              <span className="sync-source-icon tint-amber"><BookOpenCheck size={18} /></span>
              <div className="sync-source-copy">
                <strong>Quiz</strong>
                <small>{counts.quizzes} quiz · kèm lượt làm và điểm nếu UTH cung cấp</small>
                <div className="sync-source-bar"><i style={{ width: !library ? '0%' : sync?.sources?.quizzes === false ? '55%' : '100%' }} /></div>
              </div>
              <SourceStatus
                tone={!library ? 'pending' : sync?.sources?.quizzes === false ? 'partial' : 'ok'}
                label={!library ? 'Chưa clone' : sync?.sources?.quizzes === false ? 'Lỗi — giữ cũ' : 'Hoàn tất'}
              />
            </article>

            <article className="sync-source-row">
              <span className="sync-source-icon tint-violet"><MessageSquare size={18} /></span>
              <div className="sync-source-copy">
                <strong>Thông báo & diễn đàn</strong>
                <small>{counts.inbox} mục · {counts.unreadInbox} chưa đọc</small>
                <div className="sync-source-bar"><i style={{ width: !library ? '0%' : sync?.sources?.forums === false ? '50%' : '100%' }} /></div>
              </div>
              <SourceStatus
                tone={!library ? 'pending' : sync?.sources?.forums === false ? 'partial' : 'ok'}
                label={!library ? 'Chưa clone' : sync?.sources?.forums === false ? 'Lỗi — giữ cũ' : 'Hoàn tất'}
              />
            </article>

            <article className="sync-source-row">
              <span className="sync-source-icon tint-mint"><FileText size={18} /></span>
              <div className="sync-source-copy">
                <strong>Bảng điểm</strong>
                <small>
                  {snapshot.sync?.gradesAt
                    ? `${snapshot.courses.length} môn · cập nhật ${formatTimeVN(snapshot.sync.gradesAt)}`
                    : isDemo
                      ? `${snapshot.courses.length} môn · dữ liệu minh hoạ`
                      : 'Chưa có lần đồng bộ điểm'}
                </small>
                <div className="sync-source-bar"><i style={{ width: snapshot.sync?.gradesAt || isDemo ? '100%' : '0%' }} /></div>
              </div>
              <SourceStatus
                tone={isDemo ? 'demo' : !snapshot.sync?.gradesAt ? 'pending' : snapshot.sync?.partial ? 'partial' : 'ok'}
                label={isDemo ? 'Minh hoạ' : !snapshot.sync?.gradesAt ? 'Chưa có' : snapshot.sync?.partial ? 'Một phần' : 'Hoàn tất'}
              />
            </article>

            <article className="sync-source-row">
              <span className="sync-source-icon tint-blue"><CalendarDays size={18} /></span>
              <div className="sync-source-copy">
                <strong>Lịch & deadline</strong>
                <small>
                  {snapshot.sync?.calendarAt
                    ? `cập nhật ${formatTimeVN(snapshot.sync.calendarAt)} · ${snapshot.tasks.length} việc ngoài điểm`
                    : isDemo
                      ? `Dữ liệu minh hoạ · ${snapshot.tasks.length} việc`
                      : 'Chưa có lịch UTH'}
                </small>
                <div className="sync-source-bar"><i style={{ width: snapshot.sync?.calendarOk || isDemo ? '100%' : '0%' }} /></div>
              </div>
              <SourceStatus
                tone={isDemo ? 'demo' : !snapshot.sync?.calendarAt ? 'pending' : snapshot.sync?.calendarOk ? 'ok' : 'partial'}
                label={isDemo ? 'Minh hoạ' : !snapshot.sync?.calendarAt ? 'Chưa có' : snapshot.sync?.calendarOk ? 'Hoàn tất' : 'Chưa cập nhật'}
              />
            </article>
          </div>

          {library && sync && (
            <div className="sync-errors">
              {sync.errors.length > 0 ? (
                <>
                  <strong><AlertTriangle size={14} /> Cảnh báo lần clone gần nhất ({sync.errors.length})</strong>
                  <ul>
                    {sync.errors.slice(0, 6).map((error, index) => <li key={index}>{error}</li>)}
                  </ul>
                  {sync.errors.length > 6 && <p>…và {sync.errors.length - 6} cảnh báo khác.</p>}
                </>
              ) : (
                <p className="sync-clean"><CheckCircle2 size={14} /> Không có cảnh báo — tất cả nguồn đã clone sạch.</p>
              )}
            </div>
          )}
        </section>

        <aside className="sync-side">
          <section className="panel sync-storage">
            <div className="section-head">
              <div>
                <h2 className="section-title">Lưu trên máy</h2>
                <p className="section-sub">Ảnh chụp đồng bộ và tệp đã tải</p>
              </div>
            </div>
            <div className="sync-storage-number">
              <strong>{storedSize === '—' ? '0 B' : storedSize}</strong>
              <span>{downloadedFiles}/{totalFiles} tệp · {counts.materials} học liệu</span>
            </div>
            <button
              type="button"
              className="sync-course-toggle"
              onClick={() => setShowByCourse((value) => !value)}
              aria-expanded={showByCourse}
            >
              <HardDrive size={15} /> Xem dung lượng theo môn
              {showByCourse ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            {showByCourse && (
              <div className="sync-course-list">
                {byCourse.length === 0 ? (
                  <p className="sync-empty-note">Chưa có tệp nào được lưu local.</p>
                ) : (
                  byCourse.map((row) => (
                    <div className="sync-course-row" key={row.course.id}>
                      <span>{getCourseShortName(snapshot, row.course.id)}</span>
                      <small>{row.files} tệp · {formatFileSize(row.bytes)}</small>
                    </div>
                  ))
                )}
              </div>
            )}
            <div className="sync-storage-note">
              <ShieldCheck size={15} />
              <p>
                Tệp và metadata nằm trong thư mục dữ liệu app trên máy này. Không có máy chủ trung gian, không telemetry; bạn có thể xoá bằng cách
                đăng xuất hoặc xoá dữ liệu app.
              </p>
            </div>
          </section>

          <section className="panel sync-privacy">
            <span className="sync-privacy-icon"><LockKeyhole size={18} /></span>
            <div>
              <h2>Quyền riêng tư</h2>
              <p>
                Ghi chú, bookmark, lịch sử tập trung là dữ liệu cá nhân tách khỏi dữ liệu UTH. Clone chỉ đọc nội dung tài khoản của bạn; không tự
                nộp bài hay gửi tin thay bạn.
              </p>
            </div>
          </section>

          {isDemo && (
            <section className="panel sync-demo-note">
              <CloudDownload size={18} />
              <div>
                <strong>Đang dùng dữ liệu minh hoạ</strong>
                <p>Bấm “Đồng bộ học liệu” để đăng nhập UTH và clone dữ liệu thật; nếu UTH đang bảo trì, app sẽ báo rõ và giữ nguyên dữ liệu cũ.</p>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
