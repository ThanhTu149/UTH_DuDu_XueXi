import { useRef, type ChangeEvent } from 'react';
import {
  BellRing,
  Download,
  ExternalLink,
  FileJson,
  Info,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Target,
  Upload,
} from 'lucide-react';
import type { Settings, Snapshot } from '../types';
import { formatDayMonth, formatTimeVN, localDateKey } from '../lib/date';
import { isSnapshot } from '../lib/storage';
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
      notify('Đăng xuất UTH chỉ có trong ứng dụng desktop DuDu x UTH.', true);
      return;
    }
    const result = await window.dudu.uth.logout();
    notify(result.message, !result.ok);
  }

  async function importData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isSnapshot(parsed)) {
        notify('File JSON không đúng định dạng snapshot của DuDu x UTH.', true);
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
              <span className="settings-icon tint-mint"><RefreshCw size={18} /></span>
              <div>
                <h2>Kết nối UTH</h2>
                <p>Đồng bộ điểm, trọng số và lịch từ courses.ut.edu.vn bằng phiên đăng nhập của bạn.</p>
              </div>
            </div>
            <div className="connection-card">
              <div className="connection-status">
                <span className={`connection-dot ${snapshot.source === 'uth' ? 'connected' : ''}`} />
                <div>
                  <strong>{snapshot.source === 'uth' ? 'Đã kết nối UTH' : 'Đang dùng dữ liệu minh hoạ'}</strong>
                  <small>
                    {snapshot.source === 'uth'
                      ? `Đồng bộ lần cuối lúc ${formatTimeVN(snapshot.syncedAt)}, ${formatDayMonth(snapshot.syncedAt)}/${new Date(snapshot.syncedAt).getFullYear()}`
                      : 'Đăng nhập UTH trong app để đọc dữ liệu thật từ courses.ut.edu.vn.'}
                  </small>
                </div>
              </div>
              <div className="connection-actions">
                <button type="button" className="btn btn-ghost" onClick={onLogin} disabled={loggingIn}>
                  {loggingIn ? 'Đang chờ đăng nhập…' : 'Đăng nhập UTH'}
                </button>
                <button type="button" className="btn btn-primary" onClick={onSync} disabled={syncing}>
                  <RefreshCw size={16} className={syncing ? 'spin' : undefined} />
                  {syncing ? 'Đang đồng bộ…' : 'Đồng bộ UTH'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => void logoutUth()}>
                  Đăng xuất UTH
                </button>
              </div>
            </div>
            <div className="install-steps">
              <h3>Dùng ứng dụng desktop DuDu x UTH</h3>
              <ol>
                <li>Chạy <code>npm install</code> rồi <code>npm start</code> trong repo — đảo <strong>DuDu x UTH</strong> hiện ở giữa mép trên desktop.</li>
                <li>Bấm mở rộng đảo (mũi tên) hoặc vào <strong>Cài đặt</strong> → bấm <strong>Đăng nhập UTH</strong>. Cửa sổ UTH mở ra để bạn đăng nhập; mật khẩu không đi qua app.</li>
                <li>Đăng nhập xong app tự đồng bộ. Lần sau chỉ cần bấm <strong>Đồng bộ UTH</strong> trên đảo hoặc trong Cài đặt.</li>
              </ol>
              <p className="settings-note">
                <ShieldCheck size={14} /> App chỉ đọc dữ liệu từ <code>courses.ut.edu.vn</code> qua phiên đăng nhập của bạn. Không lưu mật khẩu, không gửi dữ liệu ra khỏi máy.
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
                  onResetDemo();
                  notify('Đã khôi phục dữ liệu minh hoạ ban đầu.');
                }}
              >
                <RotateCcw size={16} /> Khôi phục dữ liệu mẫu
              </button>
            </div>
            <p className="settings-note">
              {desktopAvailable
                ? 'Đang chạy trong ứng dụng desktop DuDu x UTH · dữ liệu lưu cục bộ trên máy.'
                : 'Đang chạy bản web xem thử · dữ liệu lưu bằng localStorage của trình duyệt.'}{' '}
              Snapshot hiện tại: {snapshot.courses.length} môn, {snapshot.studyLog.length} ngày nhật ký.
            </p>
          </section>
        </div>

        <aside className="settings-rail">
          <section className="settings-about panel">
            <h2>Về DuDu x UTH</h2>
            <p>Trung tâm chỉ huy học kỳ dành cho sinh viên UTH — sống dưới dạng đảo nổi Dynamic Island trên desktop. Được thiết kế cùng Codex trong Figma, xây bằng React + Electron.</p>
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
            <span>— DuDu x UTH</span>
          </section>
        </aside>
      </div>
    </div>
  );
}
