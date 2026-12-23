import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BellRing,
  CloudDownload,
  Clock3,
  Download,
  ExternalLink,
  FileJson,
  GraduationCap,
  Info,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Target,
  Upload,
  UserRound,
} from 'lucide-react';
import type { Settings, Snapshot } from '../types';
import { formatDayMonth, formatTimeVN, localDateKey } from '../lib/date';
import { DEMO_PIN_KEY, isSnapshot } from '../lib/storage';
import { isDesktopApp } from '../lib/desktop';
import { DemoBadge } from '../components/ui';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SettingsScreen({
  snapshot,
  onUpdateSnapshot,
  onResetDemo,
  onSync,
  onLogin,
  loggingIn,
  syncing,
  notify,
}: {
  snapshot: Snapshot;
  onUpdateSnapshot: (updater: (previous: Snapshot) => Snapshot) => void;
  onResetDemo: () => void;
  onSync: () => void;
  onLogin: () => void;
  loggingIn: boolean;
  syncing: boolean;
  notify: (message: string, isError?: boolean) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const desktopAvailable = isDesktopApp();
  const [account, setAccount] = useState<{ hasSaved: boolean; username: string | null } | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [accountBusy, setAccountBusy] = useState(false);
  const updateSettings = (patch: Partial<Settings>) => {
    onUpdateSnapshot((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }));
  };

  function exportData() {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `dudu-hoc-tap-${localDateKey(new Date())}.json`);
    notify('Đã tải file dữ liệu JSON về máy.');
  }

  async function logoutUth() {
    if (!window.dudu?.uth.logout) {
      notify('Đăng xuất UTH chỉ có trong ứng dụng desktop DuDu × UTH.', true);
      return;
    }
    const result = await window.dudu.uth.logout();
    setAccount({ hasSaved: false, username: null });
    setPassword('');
    notify(result.message, !result.ok);
  }

  useEffect(() => {
    if (!desktopAvailable || !window.dudu?.uth.account) return;
    let alive = true;
    void window.dudu.uth
      .account()
      .then((info) => {
        if (!alive) return;
        setAccount(info);
        if (info.username) setUsername(info.username);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [desktopAvailable]);

  async function submitAccountLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (accountBusy) return;
    if (!window.dudu?.uth.loginWithPassword) {
      notify('Đăng nhập bằng tài khoản chỉ có trong ứng dụng desktop DuDu × UTH.', true);
      return;
    }
    setAccountBusy(true);
    try {
      const result = await window.dudu.uth.loginWithPassword({
        username: username.trim(),
        password,
        remember,
      });
      if (!result.ok) {
        notify(result.message, true);
        return;
      }
      setPassword('');
      const info = await window.dudu.uth.account();
      setAccount(info);
      const savedNote = remember
        ? result.saved && info.hasSaved
          ? ' Tài khoản đã được lưu mã hoá để lần sau tự đăng nhập.'
          : ' Chưa lưu được mật khẩu — lần sau bạn cần nhập lại nhé.'
        : '';
      notify(result.message + savedNote);
      setLoginOpen(false);
      onSync();
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), true);
    } finally {
      setAccountBusy(false);
    }
  }

  function setCourseCredits(courseId: string, rawValue: string) {
    const credits = Number(rawValue);
    if (!Number.isFinite(credits) || credits < 0 || credits > 20) return;
    onUpdateSnapshot((previous) => ({
      ...previous,
      courses: previous.courses.map((course) =>
        course.id === courseId ? { ...course, credits, creditsEstimated: false } : course,
      ),
    }));
  }

  const totalCredits = snapshot.courses.reduce((sum, course) => sum + (Number(course.credits) || 0), 0);
  const creditsEstimated = snapshot.courses.some((course) => course.creditsEstimated);
  const syncInfo = snapshot.source === 'uth' ? snapshot.sync : undefined;
  const partial = snapshot.source === 'uth' && syncInfo?.partial === true;
  const emptyCourseCount = syncInfo
    ? Math.max(0, syncInfo.coursesTotal - syncInfo.coursesUpdated - syncInfo.coursesFailed)
    : 0;

  async function importData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isSnapshot(parsed)) {
        notify('File JSON không đúng định dạng snapshot của DuDu × UTH.', true);
        return;
      }
      onUpdateSnapshot(() => parsed);
      notify(`Đã nhập dữ liệu từ ${file.name}.`);
    } catch {
      notify('Không đọc được file JSON. Kiểm tra lại file nhé.', true);
    }
  }

  return (
    <div className="page settings-page">
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">Cá nhân hoá trải nghiệm</span>
          <h1>Cài đặt</h1>
          <p>Dữ liệu học tập của bạn nằm trên máy này. Không ai khác thấy.</p>
        </div>
        <DemoBadge show={snapshot.source === 'demo'} />
      </header>

      <div className="settings-layout">
        <div className="settings-main">
          <section className="panel settings-section">
            <div className="settings-section-head">
              <span className="settings-icon tint-blue"><Target size={18} /></span>
              <div>
                <h2>Mục tiêu học kỳ</h2>
                <p>Dùng để tính khoảng cách điểm và gợi ý kế hoạch.</p>
              </div>
            </div>
            <div className="settings-grid">
              <label className="setting-field">
                <span>GPA mong muốn <small>(thang 10)</small></span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.1}
                  value={snapshot.settings.targetGpa}
                  onChange={(event) => {
                    const v = Number(event.target.value);
                    if (Number.isFinite(v)) updateSettings({ targetGpa: Math.max(0, Math.min(10, v)) });
                  }}
                />
              </label>
              <label className="setting-field">
                <span>Mục tiêu học mỗi tuần <small>(giờ)</small></span>
                <input
                  type="number"
                  min={1}
                  max={80}
                  step={0.5}
                  value={Math.round((snapshot.settings.weeklyStudyGoalMinutes / 60) * 2) / 2}
                  onChange={(event) => {
                    const v = Number(event.target.value);
                    if (Number.isFinite(v)) updateSettings({ weeklyStudyGoalMinutes: Math.max(30, Math.round(v * 60)) });
                  }}
                />
              </label>
              <label className="setting-field">
                <span>Ngưỡng cảnh báo điểm</span>
                <select
                  value={snapshot.settings.lowGradeThreshold}
                  onChange={(event) => updateSettings({ lowGradeThreshold: Number(event.target.value) })}
                >
                  {[6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((value) => (
                    <option key={value} value={value}>{value.toFixed(1)}/10</option>
                  ))}
                </select>
              </label>
              <label className="setting-toggle">
                <input
                  type="checkbox"
                  checked={snapshot.settings.reminders}
                  onChange={(event) => updateSettings({ reminders: event.target.checked })}
                />
                <span className="toggle-ui" aria-hidden="true" />
                <span>
                  <strong>Nhắc deadline</strong>
                  <small><BellRing size={12} /> Báo khi còn dưới 24 giờ (khi app đang chạy).</small>
                </span>
              </label>
            </div>
          </section>

          <section className="panel settings-section">
            <div className="settings-section-head">
              <span className="settings-icon tint-amber"><GraduationCap size={18} /></span>
              <div>
                <h2>Tín chỉ môn học</h2>
                <p>
                  Moodle không trả số tín chỉ thật. {creditsEstimated && 'Các môn đang tạm tính 1 tín chỉ — '}
                  sửa đúng để Điểm TB tạm tính và kế hoạch GPA có căn cứ.
                </p>
              </div>
            </div>
            <div className="credit-summary-row">
              <span>
                Tổng hiện tại: <strong>{totalCredits}</strong> tín chỉ · mục tiêu{' '}
                <strong>{snapshot.profile.creditsGoal}</strong>
              </span>
              <label className="credit-goal-field">
                <span>Mục tiêu tín chỉ</span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  value={snapshot.profile.creditsGoal}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (!Number.isFinite(value)) return;
                    onUpdateSnapshot((previous) => ({
                      ...previous,
                      profile: { ...previous.profile, creditsGoal: Math.max(1, Math.min(200, Math.round(value))) },
                    }));
                  }}
                />
              </label>
            </div>
            <div className="credit-grid">
              {snapshot.courses.map((course) => (
                <label className="credit-row" key={course.id}>
                  <span className="credit-row-name">
                    <strong>{course.name}</strong>
                    <small>{course.code}{course.creditsEstimated ? ' · đang ước tính' : ' · đã xác nhận'}</small>
                  </span>
                  <span className="credit-input-wrap">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={course.credits}
                      aria-label={`Tín chỉ môn ${course.name}`}
                      onChange={(event) => setCourseCredits(course.id, event.target.value)}
                    />
                    <span>TC</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="settings-note">
              Thay đổi được lưu ngay vào snapshot; lần đồng bộ sau app tôn trọng tín chỉ bạn đã nhập.
            </p>
          </section>

          <section className="panel settings-section">
            <div className="settings-section-head">
              <span className="settings-icon tint-mint"><RefreshCw size={18} /></span>
              <div>
                <h2>Kết nối UTH</h2>
                <p>Đồng bộ điểm, trọng số, lịch từ courses.ut.edu.vn; clone học liệu, bài tập, quiz và thông báo trong Trung tâm đồng bộ.</p>
              </div>
            </div>
            <div className="connection-card">
              <div className="connection-status">
                <span className={`connection-dot ${snapshot.source === 'uth' ? 'connected' : ''}`} />
                <div>
                  <strong>
                    {snapshot.source === 'uth'
                      ? partial
                        ? 'Đồng bộ một phần — dữ liệu cũ vẫn được giữ'
                        : 'Đã kết nối UTH'
                      : 'Đang dùng dữ liệu minh hoạ'}
                  </strong>
                  <small>
                    {snapshot.source === 'uth'
                      ? `Đồng bộ lần cuối lúc ${formatTimeVN(snapshot.syncedAt)}, ${formatDayMonth(snapshot.syncedAt)}/${new Date(snapshot.syncedAt).getFullYear()}`
                      : 'Đăng nhập UTH trong app để đọc dữ liệu thật từ courses.ut.edu.vn.'}
                  </small>
                </div>
              </div>
              <div className="connection-actions">
                <button type="button" className="btn btn-ghost" onClick={onLogin} disabled={loggingIn || syncing}>
                  {loggingIn ? 'Đang chờ đăng nhập…' : 'Mở cửa sổ UTH'}
                </button>
                <button type="button" className="btn btn-primary" onClick={onSync} disabled={syncing}>
                  <RefreshCw size={16} className={syncing ? 'spin' : undefined} />
                  {syncing ? 'Đang đồng bộ…' : 'Đồng bộ UTH'}
                </button>
                <a className="btn btn-ghost" href="#/sync">
                  <CloudDownload size={16} /> Trung tâm đồng bộ
                </a>
                <button type="button" className="btn btn-ghost" onClick={() => void logoutUth()}>
                  Đăng xuất UTH
                </button>
              </div>
            </div>

            {desktopAvailable && (
              <div className="uth-account-box">
                <div className="uth-account-status">
                  <span className="settings-icon tint-mint"><UserRound size={16} /></span>
                  <div>
                    <strong>
                      {account?.hasSaved ? `Đã lưu tài khoản ${account.username}` : 'Chưa lưu tài khoản UTH'}
                    </strong>
                    <small>
                      {account?.hasSaved
                        ? 'Tự đăng nhập lại khi phiên hết hạn — mật khẩu được mã hoá cục bộ bằng Windows DPAPI.'
                        : 'Nhập tài khoản một lần và chọn Ghi nhớ để lần sau DuDu tự đăng nhập.'}
                    </small>
                  </div>
                </div>
                <button type="button" className="btn btn-ghost" onClick={() => setLoginOpen((open) => !open)}>
                  {loginOpen ? 'Đóng' : account?.hasSaved ? 'Đổi tài khoản' : 'Nhập tài khoản'}
                </button>
              </div>
            )}

            {desktopAvailable && loginOpen && (
              <form className="uth-login-form" onSubmit={submitAccountLogin}>
                <div className="uth-login-fields">
                  <label>
                    <span>Tài khoản UTH</span>
                    <input
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      autoComplete="username"
                      placeholder="MSSV hoặc email UTH"
                      required
                    />
                  </label>
                  <label>
                    <span>Mật khẩu</span>
                    <input
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      placeholder="Mật khẩu UTH"
                      required
                    />
                  </label>
                </div>
                <div className="uth-login-footer">
                  <label className="uth-remember">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                    />
                    <span>
                      <strong>Ghi nhớ đăng nhập</strong>
                      <small>Lưu mã hoá trên máy; không gửi đi đâu khác.</small>
                    </span>
                  </label>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={accountBusy || syncing || !username.trim() || !password}
                  >
                    {accountBusy ? 'Đang đăng nhập…' : 'Đăng nhập & đồng bộ'}
                  </button>
                </div>
                <p className="uth-login-note">
                  <ShieldCheck size={13} /> Mật khẩu chỉ dùng để đăng nhập vào <code>courses.ut.edu.vn</code>. Nếu không chọn Ghi nhớ, mật khẩu không được lưu lại.
                </p>
              </form>
            )}

            {snapshot.source === 'uth' && syncInfo && (
              <div className={`sync-detail-box${partial ? ' is-partial' : ''}`}>
                <strong><Clock3 size={14} /> Trạng thái từng nguồn</strong>
                <ul>
                  <li>
                    <b>Điểm:</b>{' '}
                    {syncInfo.gradesAt
                      ? `cập nhật ${formatTimeVN(syncInfo.gradesAt)}`
                      : 'chưa cập nhật'}{' '}
                    · {syncInfo.coursesUpdated}/{syncInfo.coursesTotal} môn có dữ liệu điểm
                    {syncInfo.coursesFailed > 0 ? ` · ${syncInfo.coursesFailed} môn lỗi (giữ dữ liệu cũ)` : ''}
                    {emptyCourseCount > 0 ? ` · ${emptyCourseCount} môn chưa có bảng điểm` : ''}
                  </li>
                  <li>
                    <b>Lịch & deadline:</b>{' '}
                    {syncInfo.calendarOk
                      ? `cập nhật ${syncInfo.calendarAt ? formatTimeVN(syncInfo.calendarAt) : '—'}`
                      : 'chưa cập nhật — giữ deadline UTH cũ'}
                  </li>
                </ul>
              </div>
            )}

            <div className="install-steps">
              <h3>Dùng ứng dụng desktop DuDu × UTH</h3>
              <ol>
                <li>Chạy <code>npm install</code> rồi <code>npm start</code> trong repo — widget vuông <strong>DuDu × UTH</strong> hiện sát mép trái màn hình.</li>
                <li>Vào <strong>Cài đặt → Kết nối UTH</strong>, nhập tài khoản và chọn <strong>Ghi nhớ đăng nhập</strong>. Lần sau app tự vào lại khi phiên hết hạn.</li>
                <li>Bấm <strong>Đồng bộ UTH</strong> trên widget hoặc trong Cài đặt bất cứ lúc nào; app cũng tự đồng bộ nền mỗi 10 phút.</li>
              </ol>
              <p className="settings-note">
                <ShieldCheck size={14} /> App chỉ đọc dữ liệu từ <code>courses.ut.edu.vn</code> qua phiên của bạn. Mật khẩu (nếu chọn ghi nhớ) được mã hoá bằng Windows DPAPI và lưu trong thư mục dữ liệu app — không nằm trong snapshot, không gửi đi đâu khác.
              </p>
            </div>
            {snapshot.warnings && snapshot.warnings.length > 0 && (
              <div className="snapshot-warnings">
                <strong><Info size={14} /> Ghi chú lần đồng bộ gần nhất</strong>
                <ul>
                  {snapshot.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            )}
          </section>

          <section className="panel settings-section">
            <div className="settings-section-head">
              <span className="settings-icon tint-amber"><FileJson size={18} /></span>
              <div>
                <h2>Dữ liệu của bạn</h2>
                <p>Xuất snapshot để backup hoặc chuyển máy. Nhập lại để khôi phục.</p>
              </div>
            </div>
            <div className="data-actions">
              <button type="button" className="btn btn-ghost" onClick={exportData}>
                <Download size={16} /> Xuất JSON
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
                <Upload size={16} /> Nhập JSON
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
              <button
                type="button"
                className="btn btn-ghost danger-hover"
                onClick={() => {
                  if (
                    !window.confirm(
                      'Khôi phục dữ liệu mẫu? Dữ liệu UTH đã đồng bộ, mục tiêu và nhật ký học sẽ bị thay bằng bản minh hoạ.',
                    )
                  ) {
                    return;
                  }
  window.localStorage.removeItem('dudu.planner.v1');
  window.localStorage.removeItem('dudu.notified.v1');
  window.localStorage.setItem(DEMO_PIN_KEY, '1');
  onResetDemo();
  notify('Đã khôi phục dữ liệu minh hoạ. Tự đồng bộ nền tạm dừng cho tới khi bạn bấm Đồng bộ UTH.');
                }}
              >
                <RotateCcw size={16} /> Khôi phục dữ liệu mẫu
              </button>
            </div>
            <p className="settings-note">
              {desktopAvailable
                ? 'Đang chạy trong ứng dụng desktop DuDu × UTH · dữ liệu lưu cục bộ trên máy.'
                : 'Đang chạy bản web xem thử · dữ liệu lưu bằng localStorage của trình duyệt.'}{' '}
              Snapshot hiện tại: {snapshot.courses.length} môn, {snapshot.studyLog.length} ngày nhật ký.
            </p>
          </section>
        </div>

        <aside className="settings-rail">
          <section className="settings-about panel">
            <h2>Về DuDu × UTH</h2>
            <p>Widget học tập vuông nổi trên desktop dành cho sinh viên UTH — giúp biết việc gì cần làm tiếp theo, không chỉ xem điểm. Được thiết kế cùng Codex trong Figma, xây bằng React + Electron.</p>
            <div className="about-links">
              <a href="https://github.com/ThanhTu149/UTH_DuDu_XueXi" target="_blank" rel="noreferrer">
                GitHub repo <ExternalLink size={13} />
              </a>
              <a href="https://www.figma.com/design/QIbqwWnF9jr3kHcSg8vZUa" target="_blank" rel="noreferrer">
                Figma design <ExternalLink size={13} />
              </a>
            </div>
            <div className="about-sign">Lê Thanh Tú · UTH</div>
          </section>
          <section className="settings-quote">
            <p>“Mỗi con điểm chỉ là một dữ kiện. Điều quan trọng là biết mình cần làm gì tiếp theo.”</p>
            <span>— DuDu × UTH</span>
          </section>
        </aside>
      </div>
    </div>
  );
}
