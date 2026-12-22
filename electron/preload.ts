import { contextBridge, ipcRenderer } from 'electron';

const api = {
  isElectron: true as const,
  platform: process.platform,
  appVersion: '0.2.0',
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
