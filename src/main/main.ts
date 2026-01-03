/**
 * Electron 메인 프로세스
 *
 * 접근성 기능 활성화 및 시스템 레벨 연동
 */

import { app, BrowserWindow, ipcMain, globalShortcut } from 'electron';
import * as path from 'path';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    // 접근성 설정
    accessibleTitle: 'BlindCoding IDE - 시각장애인 개발자를 위한 음성 IDE',
  });

  // 개발 모드에서는 Vite 서버, 프로덕션에서는 빌드된 파일
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // 접근성 기능 활성화
  app.accessibilitySupportEnabled = true;
}

// 전역 단축키 등록
function registerGlobalShortcuts(): void {
  // Ctrl+Alt+V: 음성 인식 토글
  globalShortcut.register('CommandOrControl+Alt+V', () => {
    mainWindow?.webContents.send('toggle-voice');
  });

  // Ctrl+Alt+R: 현재 내용 읽기
  globalShortcut.register('CommandOrControl+Alt+R', () => {
    mainWindow?.webContents.send('read-current');
  });

  // Ctrl+Alt+H: 도움말
  globalShortcut.register('CommandOrControl+Alt+H', () => {
    mainWindow?.webContents.send('show-help');
  });
}

app.whenReady().then(() => {
  createWindow();
  registerGlobalShortcuts();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC 핸들러
ipcMain.handle('get-app-info', () => {
  return {
    name: 'BlindCoding IDE',
    version: app.getVersion(),
  };
});

ipcMain.handle('get-accessibility-status', () => {
  return {
    enabled: app.accessibilitySupportEnabled,
  };
});
