import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildDemoSnapshot } from './data/demo';
import type { LearningSyncProgress, Snapshot } from './types';
import { DEMO_PIN_KEY, loadSnapshot, mergeUthPayload, saveSnapshot, subscribeSnapshot } from './lib/storage';
import {
  isDesktopApp,
  onLearningProgress,
  openLearningLocal,
  requestLearningSync,
  requestUthLogin,
  requestUthSync,
} from './lib/desktop';
import { addStudyMinutes, getAttentionItems, getLowAssessments } from './lib/analytics';
import { mergeLearningLibrary } from './lib/learning';
import { parseHash, type Route } from './lib/routes';
import { Dashboard } from './screens/Dashboard';
import { Courses } from './screens/Courses';
import { CourseDetail } from './screens/CourseDetail';
import { Grades } from './screens/Grades';
import { CalendarPage } from './screens/CalendarPage';
import { Planner } from './screens/Planner';
import { SettingsScreen } from './screens/Settings';
import { Tonight } from './screens/Tonight';
import { Materials } from './screens/Materials';
import { Assignments } from './screens/Assignments';
import { Review } from './screens/Review';
import { Notes } from './screens/Notes';
import { Focus } from './screens/Focus';
import { Inbox } from './screens/Inbox';
import { SyncCenter } from './screens/SyncCenter';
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
  const [learningSyncing, setLearningSyncing] = useState(false);
  const [learningProgress, setLearningProgress] = useState<LearningSyncProgress | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);
  const syncingRef = useRef(false);
  const learningSyncingRef = useRef(false);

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
    document.title = `${VIEW_TITLE[route.view]} · DuDu × UTH`;
    scrollRef.current?.scrollTo({ top: 0 });
  }, [route]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Notes đã xử lý Ctrl+K để chèn liên kết markdown → không mở Command Palette chồng lên.
      if (event.defaultPrevented) return;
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

  /** Chạy đồng bộ điểm/lịch; phần kiểm soát single-flight nằm ở handleSync / handleLearningSync. */
  const runUthSync = useCallback(async () => {
    try {
      const response = await requestUthSync();
      if (response.ok) {
        if (response.payload) {
          updateSnapshot(mergeUthPayload(snapshotRef.current, response.payload));
          window.localStorage.removeItem(DEMO_PIN_KEY);
        }
        notify(response.message);
        return;
      }
      if (response.status === 'not-desktop') {
        setConnectMode('demo');
        return;
      }
      if (response.status === 'need-login') {
        notify(response.message, true);
        setConnectMode('login');
        return;
      }
      notify(response.message, true);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), true);
    }
  }, [notify, updateSnapshot]);

  const handleSync = useCallback(async () => {
    if (syncingRef.current) return;
    if (learningSyncingRef.current) {
      notify('Đang clone học liệu UTH — đợi xong rồi đồng bộ điểm nhé.', true);
      return;
    }
    syncingRef.current = true;
    setSyncing(true);
    try {
      await runUthSync();
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [notify, runUthSync]);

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

  useEffect(() => onLearningProgress((progress) => setLearningProgress(progress)), []);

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

  const handleOpenLocal = useCallback(
    async (relativePath: string) => {
      const result = await openLearningLocal(relativePath);
      if (!result.ok) notify(result.message ?? 'Không mở được tệp trên máy.', true);
    },
    [notify],
  );

  const handleLearningSync = useCallback(async () => {
    if (learningSyncingRef.current) return;
    if (syncingRef.current) {
      notify('Đang đồng bộ điểm & lịch — đợi xong rồi clone học liệu nhé.', true);
      return;
    }
    learningSyncingRef.current = true;
    setLearningSyncing(true);
    setLearningProgress({ stage: 'courses', message: 'Đang chuẩn bị clone học liệu UTH…' });
    try {
      // Demo → UTH: đồng bộ môn/điểm trước để library thật khớp với courses thật.
      if (snapshotRef.current.source === 'demo') {
        setLearningProgress({ stage: 'courses', message: 'Đang đồng bộ môn & điểm UTH trước khi clone học liệu…' });
        await runUthSync();
        if ((snapshotRef.current as Snapshot).source !== 'uth') {
          notify('Hãy đồng bộ môn & điểm UTH trước khi clone học liệu nhé.', true);
          return;
        }
      }
      const response = await requestLearningSync();
      if (response.ok && response.library) {
        updateSnapshot((previous) => ({
          ...previous,
          library: mergeLearningLibrary(previous.library, response.library as NonNullable<typeof response.library>),
        }));
        notify(response.message, response.status === 'partial');
        return;
      }
      if (response.status === 'not-desktop') {
        setConnectMode('demo');
        return;
      }
      if (response.status === 'need-login') {
        notify(response.message, true);
        setConnectMode('login');
        return;
      }
      notify(response.message, true);
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), true);
    } finally {
      learningSyncingRef.current = false;
      setLearningSyncing(false);
      setLearningProgress(null);
    }
  }, [notify, runUthSync, updateSnapshot]);

  const renderPage = () => {
    switch (route.view) {
      case 'materials':
        return (
          <Materials
            snapshot={snapshot}
            initialCourseId={route.courseId}
            onUpdateSnapshot={updateSnapshot}
            notify={notify}
            onLearningSync={() => void handleLearningSync()}
            learningSyncing={learningSyncing}
            learningProgress={learningProgress}
            onOpenLocal={(path) => void handleOpenLocal(path)}
          />
        );
      case 'assignments':
        return (
          <Assignments
            snapshot={snapshot}
            initialCourseId={route.courseId}
            onUpdateSnapshot={updateSnapshot}
            notify={notify}
            onOpenLocal={(path) => void handleOpenLocal(path)}
            onLearningSync={() => void handleLearningSync()}
            learningSyncing={learningSyncing}
          />
        );
      case 'review':
        return (
          <Review
            snapshot={snapshot}
            onUpdateSnapshot={updateSnapshot}
            notify={notify}
            onLearningSync={() => void handleLearningSync()}
            learningSyncing={learningSyncing}
          />
        );
      case 'notes':
        return (
          <Notes
            snapshot={snapshot}
            onUpdateSnapshot={updateSnapshot}
            notify={notify}
            onOpenLocal={(path) => void handleOpenLocal(path)}
          />
        );
      case 'focus':
        return <Focus snapshot={snapshot} onUpdateSnapshot={updateSnapshot} notify={notify} />;
      case 'inbox':
        return (
          <Inbox
            snapshot={snapshot}
            onUpdateSnapshot={updateSnapshot}
            notify={notify}
            onLearningSync={() => void handleLearningSync()}
            learningSyncing={learningSyncing}
          />
        );
      case 'sync':
        return (
          <SyncCenter
            snapshot={snapshot}
            onLearningSync={() => void handleLearningSync()}
            learningSyncing={learningSyncing}
            learningProgress={learningProgress}
            onSync={() => void handleSync()}
            syncing={syncing}
            notify={notify}
          />
        );
      case 'tonight':
        return <Tonight snapshot={snapshot} />;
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
            syncing={syncing || learningSyncing}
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
          syncing={syncing || learningSyncing}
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
          <a href="#/inbox" onClick={() => setNotificationsOpen(false)}>
            Mở thông báo & diễn đàn <ArrowRight size={14} />
          </a>
        </div>
      </Modal>

      <Modal
        open={connectMode === 'demo'}
        onClose={() => setConnectMode(null)}
        title="Mở ứng dụng DuDu × UTH để đồng bộ"
        eyebrow="Bản web bạn đang mở chỉ là bản xem thử"
        width={620}
      >
        <div className="connect-modal">
          <p>
            Bản web không thể đọc điểm từ UTH. <strong>DuDu × UTH</strong> là một widget vuông nổi bên trái màn hình desktop — mở app để đăng nhập UTH và đồng bộ điểm, trọng số, deadline thật.
          </p>
          <ol className="connect-steps">
            <li>Trong thư mục repo, chạy <code>npm install</code> rồi <code>npm start</code>. Widget vuông <strong>DuDu × UTH</strong> sẽ xuất hiện sát mép trái màn hình.</li>
            <li>Vào <strong>Cài đặt → Kết nối UTH</strong>, nhập tài khoản UTH và chọn <strong>Ghi nhớ đăng nhập</strong> — hoặc bấm <strong>Mở cửa sổ UTH</strong> để đăng nhập trực tiếp.</li>
            <li>App tự đồng bộ ngay sau khi đăng nhập và tự đồng bộ nền mỗi 10 phút. Dữ liệu thật sẽ thay cho dữ liệu minh hoạ.</li>
          </ol>
          <p className="connect-safety"><ShieldCheck size={14} /> Mật khẩu chỉ được lưu (mã hoá bằng Windows DPAPI) nếu bạn chọn Ghi nhớ. Dữ liệu điểm nằm trên máy bạn.</p>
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
        eyebrow="DuDu × UTH · cửa sổ desktop"
        width={560}
      >
        <div className="connect-modal">
          <p>
            Phiên đăng nhập UTH chưa có hoặc đã hết hạn. Cách tốt nhất là vào <strong>Cài đặt → Kết nối UTH</strong> nhập tài khoản và chọn <strong>Ghi nhớ đăng nhập</strong> để lần sau DuDu tự vào lại. Hoặc bấm <strong>Mở cửa sổ UTH</strong> để đăng nhập trực tiếp.
          </p>
          <p className="connect-safety"><ShieldCheck size={14} /> Nếu chọn Ghi nhớ trong Cài đặt, mật khẩu được mã hoá cục bộ bằng Windows DPAPI và chỉ dùng để đăng nhập UTH.</p>
          <div className="connect-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConnectMode(null)}>Để sau</button>
            <a className="btn btn-ghost" href="#/settings" onClick={() => setConnectMode(null)}>
              Nhập tài khoản trong Cài đặt
            </a>
            <button type="button" className="btn btn-primary" disabled={loggingIn} onClick={() => void handleLogin()}>
              <RefreshCw size={16} className={loggingIn ? 'spin' : undefined} />
              {loggingIn ? 'Đang chờ đăng nhập…' : 'Mở cửa sổ UTH'}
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
