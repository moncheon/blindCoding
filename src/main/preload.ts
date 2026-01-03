/**
 * Electron Preload Script
 *
 * 메인 프로세스와 렌더러 프로세스 간의 안전한 통신
 */

import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // 앱 정보
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),

  // 접근성 상태
  getAccessibilityStatus: () => ipcRenderer.invoke('get-accessibility-status'),

  // 이벤트 리스너
  onToggleVoice: (callback: () => void) => {
    ipcRenderer.on('toggle-voice', callback);
  },

  onReadCurrent: (callback: () => void) => {
    ipcRenderer.on('read-current', callback);
  },

  onShowHelp: (callback: () => void) => {
    ipcRenderer.on('show-help', callback);
  },

  // 리스너 제거
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
