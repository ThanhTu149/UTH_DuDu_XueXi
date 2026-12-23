import {
  app,
  BrowserWindow,
  Menu,
  Notification,
  Tray,
  globalShortcut,
  ipcMain,
  nativeImage,
  protocol,
  screen,
  shell,
} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type {
  DesktopLoginResult,
  DesktopSyncResult,
  LearningSyncProgress,
  LearningSyncResult,
} from '../src/types';
import { clearUthAccount, getUthAccountHint, loadUthAccount, saveUthAccount } from './credentials';
import { UTH_ORIGIN, checkUthAuth, loginWithCredentials, logoutUth, syncUth } from './uth';
import { resolveLearningFile, syncLearning } from './learning';

const ISLAND_COMPACT_WIDTH = 360;
const ISLAND_COMPACT_HEIGHT = 360;
const ISLAND_DETAIL_WIDTH = 480;
const ISLAND_DETAIL_HEIGHT = 480;
const WINDOW_STATE_FILE = 'island-window.json';
const APP_SCHEME = 'dudu';
const LOGIN_PARTITION = 'persist:uth';
const TOGGLE_SHORTCUT = 'Alt+Shift+D';

let islandWin: BrowserWindow | null = null;
let dashboardWin: BrowserWindow | null = null;
let loginWin: BrowserWindow | null = null;
let tray: Tray | null = null;
let boundsTimer: ReturnType<typeof setInterval> | null = null;
let islandAnimating = false;
let islandExpanded = false;
let ignoreMovedUntil = 0;
let islandAnchor = { x: 0, centerY: 0 };
let shortcutAvailable = false;
let syncInFlight: Promise<DesktopSyncResult> | null = null;
let learningInFlight: Promise<LearningSyncResult> | null = null;

const appRoot = app.getAppPath();
const distDir = path.join(appRoot, 'dist');
const preloadPath = path.join(__dirname, 'preload.cjs');

// ---------------------------------------------------------------------------
// dudu:// protocol — phục vụ các file tĩnh đã build và cho island + dashboard
// dùng chung một origin (để localStorage / snapshot đồng bộ qua lại).
// ---------------------------------------------------------------------------

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
  },
]);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

function registerAppProtocol(): void {
  protocol.handle(APP_SCHEME, async (request) => {
    try {
      const url = new URL(request.url);
      const cleanPath = decodeURIComponent(url.pathname || '/');
      const relative = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
      const filePath = path.normalize(path.join(distDir, relative));
      if (!filePath.startsWith(distDir + path.sep)) {
        return new Response('Forbidden', { status: 403 });
      }
      const data = await fs.promises.readFile(filePath);
      return new Response(new Uint8Array(data), {
        status: 200,
        headers: {
          'content-type': MIME[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
          'cache-control': 'no-cache',
        },
      });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

// ---------------------------------------------------------------------------
// Window helpers
// ---------------------------------------------------------------------------

function secureWindow(win: BrowserWindow): void {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${APP_SCHEME}://app/`)) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    }
  });
}

function defaultIslandAnchor(): { x: number; centerY: number } {
  const area = screen.getPrimaryDisplay().workArea;
  // Mặc định neo sát trái, giữa theo chiều dọc — vị trí thuận mắt, không che nội dung chính.
  return { x: Math.round(area.x + 24), centerY: Math.round(area.y + area.height / 2) };
}

function islandStatePath(): string {
  return path.join(app.getPath('userData'), WINDOW_STATE_FILE);
}

function loadIslandAnchor(): { x: number; centerY: number } | null {
  try {
    const raw = JSON.parse(fs.readFileSync(islandStatePath(), 'utf8')) as {
      x?: unknown;
      centerY?: unknown;
    };
    if (typeof raw.x !== 'number' || typeof raw.centerY !== 'number') return null;
    if (!Number.isFinite(raw.x) || !Number.isFinite(raw.centerY)) return null;
    const display = screen.getDisplayNearestPoint({ x: Math.round(raw.x + 120), y: Math.round(raw.centerY) });
    const area = display.workArea;
    if (
      raw.x < area.x ||
      raw.x > area.x + area.width - 120 ||
      raw.centerY < area.y + 40 ||
      raw.centerY > area.y + area.height - 40
    ) {
      return null;
    }
    return { x: Math.round(raw.x), centerY: Math.round(raw.centerY) };
  } catch {
    return null;
  }
}

function saveIslandAnchor(): void {
  try {
    fs.mkdirSync(path.dirname(islandStatePath()), { recursive: true });
    fs.writeFileSync(
      islandStatePath(),
      `${JSON.stringify({ version: 1, x: islandAnchor.x, centerY: islandAnchor.centerY }, null, 2)}\n`,
      'utf8',
    );
  } catch (error) {
    console.warn('Không lưu được vị trí widget:', error);
  }
}

function targetIslandBounds(expanded: boolean): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const width = expanded ? ISLAND_DETAIL_WIDTH : ISLAND_COMPACT_WIDTH;
  const height = expanded ? ISLAND_DETAIL_HEIGHT : ISLAND_COMPACT_HEIGHT;
  const display = screen.getDisplayNearestPoint({
    x: Math.round(islandAnchor.x + Math.min(width, ISLAND_COMPACT_WIDTH) / 2),
    y: Math.round(islandAnchor.centerY),
  });
  const area = display.workArea;
  const x = Math.min(Math.max(Math.round(islandAnchor.x), area.x), area.x + Math.max(0, area.width - width));
  const y = Math.min(
    Math.max(Math.round(islandAnchor.centerY - height / 2), area.y),
    area.y + Math.max(0, area.height - height),
  );
  return { x, y, width, height };
}

function createIslandWindow(): BrowserWindow {
  islandAnchor = loadIslandAnchor() ?? defaultIslandAnchor();
  const bounds = targetIslandBounds(false);
  islandWin = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    show: false,
    title: 'DuDu × UTH',
    icon: path.join(distDir, 'icon128.png'),
    backgroundColor: '#00000000',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  islandWin.setAlwaysOnTop(true, 'screen-saver');
  islandWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  secureWindow(islandWin);
  islandWin.once('ready-to-show', () => islandWin?.showInactive());
  islandWin.on('closed', () => {
    islandWin = null;
  });
  // Người dùng kéo widget: nhớ vị trí (theo toạ độ đỉnh-trái + tâm dọc) cho lần mở sau.
  islandWin.on('moved', () => {
    if (!islandWin || islandAnimating || Date.now() < ignoreMovedUntil) return;
    const current = islandWin.getBounds();
    islandAnchor = { x: current.x, centerY: Math.round(current.y + current.height / 2) };
    saveIslandAnchor();
  });
  void islandWin.loadURL(`${APP_SCHEME}://app/island.html`);
  return islandWin;
}

function animateIslandTo(expanded: boolean): void {
  if (!islandWin) return;
  if (boundsTimer) {
    clearInterval(boundsTimer);
    boundsTimer = null;
  }
  const start = islandWin.getBounds();
  const target = targetIslandBounds(expanded);
  const duration = 220;
  islandAnimating = true;
  ignoreMovedUntil = Date.now() + duration + 250;
  const alreadyThere =
    Math.abs(start.x - target.x) < 1 &&
    Math.abs(start.y - target.y) < 1 &&
    Math.abs(start.width - target.width) < 1 &&
    Math.abs(start.height - target.height) < 1;
  if (alreadyThere) {
    islandAnimating = false;
    ignoreMovedUntil = Date.now() + 120;
    return;
  }
  const startedAt = Date.now();
  boundsTimer = setInterval(() => {
    if (!islandWin) {
      if (boundsTimer) clearInterval(boundsTimer);
      boundsTimer = null;
      islandAnimating = false;
      return;
    }
    const t = Math.min(1, (Date.now() - startedAt) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    islandWin.setBounds({
      x: Math.round(start.x + (target.x - start.x) * eased),
      y: Math.round(start.y + (target.y - start.y) * eased),
      width: Math.round(start.width + (target.width - start.width) * eased),
      height: Math.round(start.height + (target.height - start.height) * eased),
    });
    if (t >= 1) {
      islandWin.setBounds(target);
      if (boundsTimer) clearInterval(boundsTimer);
      boundsTimer = null;
      islandAnimating = false;
      ignoreMovedUntil = Date.now() + 140;
    }
  }, 16);
}

function setIslandExpanded(expanded: boolean): void {
  if (!islandWin) return;
  // Anchor (mép trái + tâm dọc) chỉ đổi khi người dùng kéo — nhờ vậy thu gọn/mở rộng
  // luôn quay về đúng chỗ cũ kể cả khi cửa sổ bị kẹp sát mép màn hình.
  islandExpanded = expanded;
  animateIslandTo(expanded);
}

function resetIslandPosition(): void {
  if (!islandWin) return;
  islandAnchor = defaultIslandAnchor();
  animateIslandTo(islandExpanded);
  saveIslandAnchor();
}

// Khi mở dashboard/login, đảo thu gọn + tạm ẩn để không che nội dung; đóng cửa sổ thì trả đảo lại.
function hideIslandForWorkspace(): void {
  if (!islandWin) return;
  islandWin.webContents.send('dudu:command', 'collapse-island');
  islandWin.setAlwaysOnTop(false);
  islandWin.hide();
}

function restoreIslandAfterWorkspace(): void {
  if (dashboardWin || loginWin) return;
  if (!islandWin) {
    createIslandWindow();
    return;
  }
  if (!islandWin.isVisible()) {
    islandWin.setAlwaysOnTop(true, 'screen-saver');
    islandWin.showInactive();
  }
}

function openDashboard(hash = '#/overview'): void {
  const safeHash = hash.startsWith('#/') ? hash : '#/overview';
  hideIslandForWorkspace();
  if (dashboardWin && !dashboardWin.isDestroyed()) {
    void dashboardWin.loadURL(`${APP_SCHEME}://app/index.html${safeHash}`);
    if (dashboardWin.isMinimized()) dashboardWin.restore();
    dashboardWin.show();
    dashboardWin.focus();
    return;
  }
  dashboardWin = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1020,
    minHeight: 700,
    show: false,
    title: 'DuDu × UTH',
    icon: path.join(distDir, 'icon128.png'),
    backgroundColor: '#f6f4ee',
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  secureWindow(dashboardWin);
  dashboardWin.once('ready-to-show', () => dashboardWin?.show());
  dashboardWin.on('closed', () => {
    dashboardWin = null;
    restoreIslandAfterWorkspace();
  });
  void dashboardWin.loadURL(`${APP_SCHEME}://app/index.html${safeHash}`);
}

function toggleIsland(): void {
  if (!islandWin) {
    createIslandWindow();
    return;
  }
  islandWin.setAlwaysOnTop(true, 'screen-saver');
  if (!islandWin.isVisible()) islandWin.showInactive();
  islandWin.focus();
  islandWin.webContents.send('dudu:command', 'toggle-island');
}

// ---------------------------------------------------------------------------
// UTH login (BrowserWindow dùng chung partition với session.fetch)
// ---------------------------------------------------------------------------

let loginResolver: ((result: DesktopLoginResult) => void) | null = null;

function settleLogin(result: DesktopLoginResult): void {
  if (!loginResolver) return;
  const resolve = loginResolver;
  loginResolver = null;
  resolve(result);
}

async function finishLoginIfSuccessful(): Promise<boolean> {
  try {
    const win = loginWin;
    if (!win) return false;
    const loggedIn = await checkUthAuth();
    if (!loggedIn) return false;
    // Cửa sổ có thể đã bị đóng / thay bằng lượt đăng nhập khác trong lúc chờ mạng.
    if (loginWin !== win) return false;
    loginWin = null;
    settleLogin({ ok: true, status: 'logged-in', message: 'Đăng nhập UTH thành công — đang đồng bộ dữ liệu.' });
    if (!win.isDestroyed()) win.close();
    return true;
  } catch {
    return false;
  }
}

function loginUth(): Promise<DesktopLoginResult> {
  if (loginWin && !loginWin.isDestroyed()) {
    loginWin.show();
    loginWin.focus();
    return Promise.resolve({ ok: false, status: 'cancelled', message: 'Cửa sổ đăng nhập UTH đang mở sẵn.' });
  }
  hideIslandForWorkspace();
  return new Promise((resolve) => {
    loginResolver = resolve;
    loginWin = new BrowserWindow({
      width: 1120,
      height: 820,
      minWidth: 860,
      minHeight: 620,
      show: false,
      title: 'Đăng nhập UTH — DuDu × UTH',
      icon: path.join(distDir, 'icon128.png'),
      autoHideMenuBar: true,
      backgroundColor: '#f6f4ee',
      webPreferences: {
        partition: LOGIN_PARTITION,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false,
      },
    });
    const win = loginWin;
    win.once('ready-to-show', () => win.show());
    win.webContents.on('did-finish-load', () => {
      const url = win.webContents.getURL();
      if (!/\/login(?:\/|\.php|$)/i.test(url)) void finishLoginIfSuccessful();
    });
    win.on('closed', () => {
      if (loginWin === win) loginWin = null;
      // Chỉ settle phần còn treo; nếu đã thành công thì loginResolver đã về null.
      settleLogin({ ok: false, status: 'cancelled', message: 'Bạn đã đóng cửa sổ đăng nhập.' });
      restoreIslandAfterWorkspace();
    });
    void win.loadURL(`${UTH_ORIGIN}/login/index.php`);
  });
}

/**
 * Đồng bộ UTH; nếu phiên hết hạn mà có tài khoản đã lưu mã hoá thì tự đăng nhập lại rồi thử lại.
 * Đây là cơ chế "tự lưu đăng nhập" — người dùng không phải nhập lại mỗi lần mở app.
 */
async function syncWithAutoLogin(): Promise<DesktopSyncResult> {
  let result = await syncUth();
  if (result.status !== 'need-login') return result;
  const saved = await loadUthAccount();
  if (!saved) return result;
  const login = await loginWithCredentials(saved.username, saved.password);
  if (!login.ok) {
    return {
      ok: false,
      status: 'need-login',
      autoLoginFailed: true,
      message: `Không tự đăng nhập được bằng tài khoản đã lưu (${saved.username}): ${login.message}`,
    };
  }
  result = await syncUth();
  return result;
}

async function syncLearningWithAutoLogin(
  onProgress: (progress: LearningSyncProgress) => void,
): Promise<LearningSyncResult> {
  let result = await syncLearning(onProgress);
  // UTH có phiên rất ngắn (~60 giây) nên clone có thể hết phiên giữa chừng;
  // thử tự đăng nhập lại tối đa 2 lần rồi clone tiếp.
  for (let attempt = 0; attempt < 3 && result.status === 'need-login'; attempt += 1) {
    const saved = await loadUthAccount();
    if (!saved) return result;
    const login = await loginWithCredentials(saved.username, saved.password);
    if (!login.ok) {
      return {
        ok: false,
        status: 'need-login',
        message: `Không tự đăng nhập được bằng tài khoản đã lưu (${saved.username}): ${login.message}`,
      };
    }
    result = await syncLearning(onProgress);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Tray + app lifecycle
// ---------------------------------------------------------------------------

function buildTray(): void {
  const iconPath = path.join(distDir, 'icon32.png');
  const image = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath)
    : nativeImage.createEmpty();
  tray = new Tray(image);
  tray.setToolTip('DuDu × UTH — học tập thông minh');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Mở / thu gọn widget DuDu × UTH', click: () => toggleIsland() },
      { label: 'Đưa widget về bên trái màn hình', click: () => resetIslandPosition() },
      { label: 'Mở bảng điều khiển', click: () => openDashboard('#/overview') },
      { label: 'Đồng bộ UTH', click: () => triggerSyncFromTray() },
      { type: 'separator' },
      {
        label: shortcutAvailable ? `Phím tắt: ${TOGGLE_SHORTCUT}` : 'Phím tắt: Alt+Shift+D (đang bị chiếm)',
        enabled: false,
      },
      { label: 'Thoát DuDu × UTH', click: () => app.quit() },
    ]),
  );
  tray.on('double-click', () => openDashboard('#/overview'));
}

function triggerSyncFromTray(): void {
  if (dashboardWin && !dashboardWin.isDestroyed()) {
    dashboardWin.show();
    dashboardWin.focus();
    dashboardWin.webContents.send('dudu:command', 'sync');
    return;
  }
  if (!islandWin) return;
  islandWin.setAlwaysOnTop(true, 'screen-saver');
  if (!islandWin.isVisible()) islandWin.showInactive();
  islandWin.webContents.send('dudu:command', 'sync');
}

function registerIpc(): void {
  ipcMain.handle('dudu:island:set-expanded', (_event, expanded: boolean) => {
    setIslandExpanded(Boolean(expanded));
  });
  ipcMain.handle('dudu:island:open-dashboard', (_event, hash?: string) => {
    openDashboard(hash);
  });
  ipcMain.handle('dudu:island:hide', () => {
    islandWin?.hide();
  });
  ipcMain.handle('dudu:uth:sync', async (): Promise<DesktopSyncResult> => {
  // Gộp các lời gọi đồng bộ song song để không mở nhiều luồng fetch cùng lúc.
  // Nếu đang clone học liệu, chờ clone xong (và không tự đăng nhập chồng) rồi mới sync điểm.
  if (learningInFlight) await learningInFlight.catch(() => {});
  if (!syncInFlight) {
      syncInFlight = syncWithAutoLogin().finally(() => {
        syncInFlight = null;
      });
    }
    return syncInFlight;
  });
  ipcMain.handle('dudu:learning:sync', async (event): Promise<LearningSyncResult> => {
    // Chờ sync điểm/lịch (nếu đang chạy) để auto-login không đụng nhau.
    if (syncInFlight) await syncInFlight.catch(() => {});
    if (!learningInFlight) {
      const onProgress = (progress: LearningSyncProgress) => {
        if (!event.sender.isDestroyed()) event.sender.send('dudu:learning:progress', progress);
      };
      learningInFlight = syncLearningWithAutoLogin(onProgress).finally(() => {
        learningInFlight = null;
      });
    }
    return learningInFlight;
  });
  ipcMain.handle('dudu:learning:open-local', async (_event, relativePath: unknown) => {
    const fullPath = resolveLearningFile(typeof relativePath === 'string' ? relativePath : '');
    if (!fullPath || !fs.existsSync(fullPath)) {
      return { ok: false, message: 'Không tìm thấy tệp đã tải trên máy này.' };
    }
    const error = await shell.openPath(fullPath);
    return error ? { ok: false, message: error } : { ok: true };
  });
  ipcMain.handle(
    'dudu:uth:login-password',
    async (
      _event,
      payload: { username?: string; password?: string; remember?: boolean } | undefined,
    ): Promise<DesktopLoginResult> => {
      const username = String(payload?.username ?? '').trim();
      const password = String(payload?.password ?? '');
      if (!username || !password) {
        return { ok: false, status: 'error', message: 'Nhập tài khoản và mật khẩu UTH trước đã nhé.' };
      }
      const result = await loginWithCredentials(username, password);
      if (result.ok) {
        if (payload?.remember !== false) {
          const saved = await saveUthAccount(username, password);
          if (!saved.ok) {
            return {
              ok: true,
              status: 'logged-in',
              saved: false,
              message: `${result.message} ${saved.message ?? 'Chưa lưu được mật khẩu để tự đăng nhập lại.'}`,
            };
          }
          return { ...result, saved: true };
        } else {
          clearUthAccount();
          return { ...result, saved: false };
        }
      }
      return result;
    },
  );
  ipcMain.handle('dudu:uth:account', async () => {
    return getUthAccountHint();
  });
  ipcMain.handle('dudu:uth:login', async (): Promise<DesktopLoginResult> => {
    return loginUth();
  });
  ipcMain.handle('dudu:uth:check', async () => {
    try {
      return { loggedIn: await checkUthAuth() };
    } catch {
      return { loggedIn: false };
    }
  });
  ipcMain.handle('dudu:uth:logout', async () => {
    clearUthAccount();
    return logoutUth();
  });
  ipcMain.handle('dudu:notify', (_event, payload: { title?: string; body?: string } | undefined) => {
    if (!Notification.isSupported()) return;
    const notice = new Notification({
      title: payload?.title || 'DuDu × UTH',
      body: payload?.body || '',
      icon: path.join(distDir, 'icon128.png'),
    });
    notice.on('click', () => openDashboard('#/calendar'));
    notice.show();
  });
  ipcMain.handle('dudu:open-external', async (_event, url: unknown) => {
    if (typeof url !== 'string' || !/^https:\/\/courses\.ut\.edu\.vn\//i.test(url)) return false;
    await shell.openExternal(url);
    return true;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.setName('DuDu × UTH');
  if (process.platform === 'win32') app.setAppUserModelId('com.dudu.uth');

  app.on('second-instance', () => {
    if (dashboardWin && !dashboardWin.isDestroyed()) {
      if (dashboardWin.isMinimized()) dashboardWin.restore();
      dashboardWin.show();
      dashboardWin.focus();
      return;
    }
    if (loginWin && !loginWin.isDestroyed()) {
      loginWin.show();
      loginWin.focus();
      return;
    }
    if (islandWin) {
      islandWin.setAlwaysOnTop(true, 'screen-saver');
      if (!islandWin.isVisible()) islandWin.showInactive();
      islandWin.focus();
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    registerAppProtocol();
    registerIpc();
    createIslandWindow();
    const registered = globalShortcut.register(TOGGLE_SHORTCUT, () => toggleIsland());
    shortcutAvailable = registered;
    if (!registered) console.warn(`Không đăng ký được phím tắt ${TOGGLE_SHORTCUT}.`);
    buildTray();
    app.on('activate', () => {
      if (!islandWin) createIslandWindow();
    });
  });

  app.on('before-quit', () => {
    if (boundsTimer) clearInterval(boundsTimer);
    globalShortcut.unregisterAll();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
