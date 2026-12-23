import type {
  DesktopLoginResult,
  DesktopSyncResult,
  LearningSyncProgress,
  LearningSyncResult,
} from '../types';

export interface DesktopBridge {
  isElectron: true;
  platform: string;
  appVersion: string;
  island: {
    setExpanded(expanded: boolean, height?: number): Promise<void>;
    openDashboard(hash?: string): Promise<void>;
    hide(): Promise<void>;
  };
  uth: {
    sync(): Promise<DesktopSyncResult>;
    login(): Promise<DesktopLoginResult>;
    loginWithPassword(payload: { username: string; password: string; remember?: boolean }): Promise<DesktopLoginResult>;
    account(): Promise<{ hasSaved: boolean; username: string | null }>;
    check(): Promise<{ loggedIn: boolean }>;
    logout(): Promise<{ ok: boolean; message: string }>;
  };
  learning: {
    sync(): Promise<LearningSyncResult>;
    openLocal(relativePath: string): Promise<{ ok: boolean; message?: string }>;
    onProgress(callback: (progress: LearningSyncProgress) => void): () => void;
  };
  notify(payload: { title: string; body: string }): Promise<void>;
  openExternal(url: string): Promise<boolean>;
  onCommand(callback: (command: string) => void): () => void;
}

declare global {
  interface Window {
    dudu?: DesktopBridge;
  }
}

export function isDesktopApp(): boolean {
  return typeof window !== 'undefined' && !!window.dudu?.isElectron;
}

export function desktopBridge(): DesktopBridge | undefined {
  return typeof window !== 'undefined' ? window.dudu : undefined;
}

export async function requestUthSync(): Promise<DesktopSyncResult> {
  const bridge = desktopBridge();
  if (!bridge) {
    return {
      ok: false,
      status: 'not-desktop',
      message:
        'Bản web đang mở chỉ là bản xem thử. Mở ứng dụng desktop DuDu × UTH (npm start) để đồng bộ dữ liệu thật từ courses.ut.edu.vn.',
    };
  }
  try {
    return await bridge.uth.sync();
  } catch (error) {
    return {
      ok: false,
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function requestUthLogin(): Promise<DesktopLoginResult> {
  const bridge = desktopBridge();
  if (!bridge) {
    return {
      ok: false,
      status: 'not-desktop',
      message: 'Đăng nhập UTH chỉ có trong ứng dụng desktop DuDu × UTH.',
    };
  }
  try {
    return await bridge.uth.login();
  } catch (error) {
    return {
      ok: false,
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function requestLearningSync(): Promise<LearningSyncResult> {
  const bridge = desktopBridge();
  if (!bridge?.learning) {
    return {
      ok: false,
      status: 'not-desktop',
      message: 'Clone học liệu UTH chỉ có trong ứng dụng desktop DuDu × UTH.',
    };
  }
  try {
    return await bridge.learning.sync();
  } catch (error) {
    return {
      ok: false,
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function openLearningLocal(relativePath: string): Promise<{ ok: boolean; message?: string }> {
  const bridge = desktopBridge();
  if (!bridge?.learning) {
    return { ok: false, message: 'Chỉ mở được tệp đã tải trong ứng dụng desktop.' };
  }
  try {
    return await bridge.learning.openLocal(relativePath);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error) };
  }
}

export function onLearningProgress(callback: (progress: LearningSyncProgress) => void): () => void {
  const bridge = desktopBridge();
  if (!bridge?.learning?.onProgress) return () => {};
  return bridge.learning.onProgress(callback);
}
