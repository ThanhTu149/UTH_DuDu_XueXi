import { contextBridge, ipcRenderer } from 'electron';
import type { LearningSyncProgress, LearningSyncResult } from '../src/types';

const api = {
  isElectron: true as const,
  platform: process.platform,
  appVersion: '0.3.0',
  island: {
    setExpanded: (expanded: boolean, height?: number): Promise<void> =>
      ipcRenderer.invoke('dudu:island:set-expanded', expanded, height).then(() => undefined),
    openDashboard: (hash?: string): Promise<void> =>
      ipcRenderer.invoke('dudu:island:open-dashboard', hash).then(() => undefined),
    hide: (): Promise<void> => ipcRenderer.invoke('dudu:island:hide').then(() => undefined),
  },
  uth: {
    sync: () => ipcRenderer.invoke('dudu:uth:sync'),
    login: () => ipcRenderer.invoke('dudu:uth:login'),
    loginWithPassword: (payload: { username: string; password: string; remember?: boolean }) =>
      ipcRenderer.invoke('dudu:uth:login-password', payload),
    account: () => ipcRenderer.invoke('dudu:uth:account'),
    check: () => ipcRenderer.invoke('dudu:uth:check'),
    logout: () => ipcRenderer.invoke('dudu:uth:logout'),
  },
  learning: {
    sync: (): Promise<LearningSyncResult> => ipcRenderer.invoke('dudu:learning:sync'),
    openLocal: (relativePath: string): Promise<{ ok: boolean; message?: string }> =>
      ipcRenderer.invoke('dudu:learning:open-local', relativePath),
    onProgress: (callback: (progress: LearningSyncProgress) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, progress: LearningSyncProgress) => callback(progress);
      ipcRenderer.on('dudu:learning:progress', listener);
      return () => ipcRenderer.removeListener('dudu:learning:progress', listener);
    },
  },
  notify: (payload: { title: string; body: string }): Promise<void> =>
    ipcRenderer.invoke('dudu:notify', payload).then(() => undefined),
  openExternal: (url: string): Promise<boolean> => ipcRenderer.invoke('dudu:open-external', url),
  onCommand: (callback: (command: string) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, command: string) => callback(command);
    ipcRenderer.on('dudu:command', listener);
    return () => ipcRenderer.removeListener('dudu:command', listener);
  },
};

contextBridge.exposeInMainWorld('dudu', api);
