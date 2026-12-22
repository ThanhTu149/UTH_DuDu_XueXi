import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildDemoSnapshot } from './data/demo';
import type { Snapshot } from './types';
import { loadSnapshot, mergeUthPayload, saveSnapshot, subscribeSnapshot } from './lib/storage';
import { isDesktopApp, requestUthLogin, requestUthSync } from './lib/desktop';
import { addStudyMinutes, getAttentionItems, getLowAssessments } from './lib/analytics';
import { parseHash, type Route } from './lib/routes';
import { Dashboard } from './screens/Dashboard';
import { Courses } from './screens/Courses';
import { CourseDetail } from './screens/CourseDetail';
import { Grades } from './screens/Grades';
import { CalendarPage } from './screens/CalendarPage';
import { Planner } from './screens/Planner';
import { SettingsScreen } from './screens/Settings';
import { MobileNav, Sidebar, Topbar, VIEW_TITLE } from './components/Navigation';
import { CommandPalette } from './components/CommandPalette';
import { Modal, PriorityBadge } from './components/ui';
import { ArrowRight, Download, RefreshCw, ShieldCheck } from 'lucide-react';

type SnapshotUpdater = Snapshot | ((previous: Snapshot) => Snapshot);

interface ToastState {
  id: number;
  message: string;
  isError: boolean;
}

function initialRoute(): Route {
  return parseHash(window.location.hash);
}

export default function App() {
  const [snapshot, setSnapshot] = useState<Snapshot>(() => buildDemoSnapshot(new Date()));
  const snapshotRef = useRef(snapshot);
  const [route, setRoute] = useState<Route>(initialRoute);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [connectMode, setConnectMode] = useState<'demo' | 'login' | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);

  const notify = useCallback((message: string, isError = false) => {
    setToast({ id: Date.now(), message, isError });
  }, []);

  const replaceSnapshot = useCallback((next: Snapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  const updateSnapshot = useCallback(
    (updater: SnapshotUpdater) => {
      const previous = snapshotRef.current;
      const next = typeof updater === 'function' ? (updater as (prev: Snapshot) => Snapshot)(previous) : updater;
      replaceSnapshot(next);
      void saveSnapshot(next).catch((error) => {
        notify(`Không lưu được dữ liệu: ${error instanceof Error ? error.message : String(error)}`, true);
      });
    },
    [notify, replaceSnapshot],
  );

  // Tải snapshot đã lưu (nếu có) và lắng nghe thay đổi giữa các cửa sổ (đảo / dashboard).
  useEffect(() => {
    let alive = true;
    void loadSnapshot().then((stored) => {
      if (alive && stored) {
        snapshotRef.current = stored;
        setSnapshot(stored);
      }
    });
    const unsubscribe = subscribeSnapshot((next) => {
      snapshotRef.current = next;
      setSnapshot(next);
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(initialRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.title = `${VIEW_TITLE[route.view]} · DuDu x UTH`;
    scrollRef.current?.scrollTo({ top: 0 });
  }, [route]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const lowCount = useMemo(() => getLowAssessments(snapshot).length, [snapshot]);
  const attention = useMemo(() => getAttentionItems(snapshot), [snapshot]);
  const important = attention.filter((item) => item.priority === 'urgent' || item.priority === 'high');

  const handleSync = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const response = await requestUthSync();
      if (response.ok) {
        if (response.payload) {
          updateSnapshot(mergeUthPayload(snapshotRef.current, response.payload));
        }
        notify(response.message);
        return;
      }
      if (response.status === 'not-desktop') {
        setConnectMode('demo');
        return;
      }
      if (response.status === 'need-login') {
        setConnectMode('login');
        return;
      }
      notify(response.message, true);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), true);
    } finally {
      setSyncing(false);
    }
  }, [notify, syncing, updateSnapshot]);

  const handleLogin = useCallback(async () => {
    if (loggingIn) return;
    if (!isDesktopApp()) {
      setConnectMode('demo');
      return;
    }
    setLoggingIn(true);
    notify('Đã mở cửa sổ đăng nhập UTH. Đăng nhập xong, cửa sổ sẽ tự đóng và đồng bộ nhé.');
    try {
      const result = await requestUthLogin();
      if (result.ok) {
        notify(result.message || 'Đăng nhập UTH thành công.');
        setConnectMode(null);
        await handleSync();
      } else if (result.status !== 'cancelled') {
        notify(result.message, true);
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), true);
    } finally {
      setLoggingIn(false);
    }
  }, [handleSync, loggingIn, notify]);

  useEffect(() => {
    const bridge = typeof window !== 'undefined' ? window.dudu : undefined;
    if (!bridge?.onCommand) return;
    return bridge.onCommand((command) => {
      if (command === 'sync') void handleSync();
    });
  }, [handleSync]);

  const handleLogStudy = useCallback(
    (minutes: number) => {
      const current = snapshotRef.current;
      updateSnapshot({
        ...current,
        studyLog: addStudyMinutes(current.studyLog, new Date(), minutes),
      });
      notify(`Đã ghi ${minutes} phút học vào hôm nay. Giữ nhịp nha!`);
    },
    [notify, updateSnapshot],
  );

  const renderPage = () => {
    switch (route.view) {
      case 'courses':
        return <Courses snapshot={snapshot} />;
      case 'course':
        return <CourseDetail key={route.courseId ?? 'unknown'} snapshot={snapshot} courseId={route.courseId} />;
      case 'grades':
        return <Grades snapshot={snapshot} />;
      case 'calendar':
        return <CalendarPage snapshot={snapshot} onUpdateSnapshot={updateSnapshot} notify={notify} />;
      case 'planner':
        return (
          <Planner
            snapshot={snapshot}
            onSetTargetGpa={(target) => updateSnapshot((prev) => ({ ...prev, settings: { ...prev.settings, targetGpa: target } }))}
            notify={notify}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            snapshot={snapshot}
            onUpdateSnapshot={updateSnapshot}
            onResetDemo={() => updateSnapshot(buildDemoSnapshot(new Date()))}
            onSync={handleSync}
            onLogin={() => void handleLogin()}
            loggingIn={loggingIn}
            syncing={syncing}
            notify={notify}
          />
        );
      default:
        return <Dashboard snapshot={snapshot} onLogStudy={handleLogStudy} />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar route={route} snapshot={snapshot} lowCount={lowCount} />
      <div className="app-main">
        <Topbar
          snapshot={snapshot}
          route={route}
          syncing={syncing}
          onSync={() => void handleSync()}
          onOpenSearch={() => setSearchOpen(true)}
          hasAlerts={important.length > 0}
          onOpenNotifications={() => setNotificationsOpen(true)}
        />
        <main className="page-scroll" ref={scrollRef} id="main">
          {renderPage()}
        </main>
        <MobileNav route={route} />
      </div>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} snapshot={snapshot} />

      <Modal open={notificationsOpen} onClose={() => setNotificationsOpen(false)} title="Cần chú ý" eyebrow={`${important.length} việc ưu tiên`} width={620}>
        <div className="notification-list">
          {attention.slice(0, 6).map((item) => (
            <a
              key={item.id}
              href={item.courseId && item.targetView === 'course' ? `#/courses/${item.courseId}` : item.targetView === 'grades' ? '#/grades' : '#/calendar'}
              className="notification-row"
              onClick={() => setNotificationsOpen(false)}
            >
              <PriorityBadge priority={item.priority} />
              <span>
                <strong>{item.title}</strong>
                <small>{item.courseName || 'Hoạt động ngoài môn'} · {item.meta}</small>
              </span>
              <ArrowRight size={15} />
            </a>
          ))}
          {attention.length === 0 && <p className="muted-note">Không có việc nào cần chú ý. Tuyệt!</p>}
        </div>
        <div className="modal-footer-link">
          <a href="#/calendar" onClick={() => setNotificationsOpen(false)}>
            Xem toàn bộ lịch & deadline <ArrowRight size={14} />
          </a>
        </div>
      </Modal>

      <Modal
        open={connectMode === 'demo'}
        onClose={() => setConnectMode(null)}
        title="Mở ứng dụng DuDu x UTH để đồng bộ"
        eyebrow="Bản web bạn đang mở chỉ là bản xem thử"
        width={620}
      >
        <div className="connect-modal">
          <p>
            Bản web không thể đọc điểm từ UTH. <strong>DuDu x UTH</strong> là một tiện ích nổi trên desktop (Dynamic Island) — mở app để đăng nhập UTH và đồng bộ điểm, trọng số, deadline thật.
          </p>
          <ol className="connect-steps">
            <li>Trong thư mục repo, chạy <code>npm install</code> rồi <code>npm start</code>. Đảo <strong>DuDu x UTH</strong> sẽ xuất hiện ở giữa mép trên màn hình.</li>
            <li>Mở rộng đảo (hoặc vào <strong>Cài đặt</strong> trong bảng điều khiển) → bấm <strong>Đăng nhập UTH</strong> → đăng nhập trong cửa sổ UTH vừa hiện ra.</li>
            <li>Quay lại đảo → bấm <strong>Đồng bộ UTH</strong>. Dữ liệu thật sẽ thay cho dữ liệu minh hoạ.</li>
          </ol>
          <p className="connect-safety"><ShieldCheck size={14} /> Không lưu mật khẩu. Dữ liệu điểm chỉ nằm trên máy bạn.</p>
          <div className="connect-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConnectMode(null)}>Để sau</button>
            <a className="btn btn-primary" href="#/settings" onClick={() => setConnectMode(null)}>
              <Download size={16} /> Mở hướng dẫn cài đặt
            </a>
          </div>
        </div>
      </Modal>

      <Modal
        open={connectMode === 'login'}
        onClose={() => setConnectMode(null)}
        title="Đăng nhập UTH để đồng bộ"
        eyebrow="DuDu x UTH · cửa sổ desktop"
        width={560}
      >
        <div className="connect-modal">
          <p>
            Phiên đăng nhập UTH chưa có hoặc đã hết hạn. Bấm <strong>Đăng nhập UTH</strong> để mở cửa sổ UTH — đăng nhập xong cửa sổ sẽ tự đóng và đồng bộ dữ liệu ngay.
          </p>
          <p className="connect-safety"><ShieldCheck size={14} /> Mật khẩu chỉ nhập trong cửa sổ UTH, ứng dụng không lưu mật khẩu.</p>
          <div className="connect-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConnectMode(null)}>Để sau</button>
            <button type="button" className="btn btn-primary" disabled={loggingIn} onClick={() => void handleLogin()}>
              <RefreshCw size={16} className={loggingIn ? 'spin' : undefined} />
              {loggingIn ? 'Đang chờ đăng nhập…' : 'Đăng nhập UTH'}
            </button>
          </div>
        </div>
      </Modal>

      {toast && (
        <div className={`app-toast${toast.isError ? ' app-toast-error' : ''}`} role="status" aria-live="polite">
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo">×</button>
        </div>
      )}
    </div>
  );
}
