'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
let normalBounds = null;
let compact = false;

app.setName('Nothing Mod Studio');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    frame: false,
    backgroundColor: '#08080a',
    title: 'Nothing Mod Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F12') {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
  });
}

function safeSlug(value) {
  return String(value || 'nothing-mod')
    .replace(/[^a-z0-9._-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 80) || 'nothing-mod';
}

ipcMain.handle('window:minimize', () => mainWindow && mainWindow.minimize());
ipcMain.handle('window:toggle-maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
  return mainWindow.isMaximized();
});
ipcMain.handle('window:close', () => mainWindow && mainWindow.close());
ipcMain.handle('window:is-maximized', () => Boolean(mainWindow && mainWindow.isMaximized()));

ipcMain.handle('studio:save-mod', async (event, payload) => {
  if (!mainWindow || !payload || typeof payload.content !== 'string') {
    return { saved: false, error: 'Нет данных для сохранения' };
  }
  const filename = `${safeSlug(payload.filename || 'nothing-mod')}.vmod`;
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Экспорт мода Nothing',
    defaultPath: path.join(app.getPath('documents'), filename),
    filters: [{ name: 'Nothing Mod', extensions: ['vmod'] }]
  });
  if (result.canceled || !result.filePath) return { saved: false, canceled: true };
  try {
    await fs.promises.writeFile(result.filePath, payload.content, 'utf8');
    return { saved: true, path: result.filePath };
  } catch (error) {
    return { saved: false, error: String(error && error.message ? error.message : error) };
  }
});

ipcMain.handle('studio:open-mod', async () => {
  if (!mainWindow) return { opened: false };
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Открыть мод Nothing',
    properties: ['openFile'],
    filters: [{ name: 'Nothing Mod', extensions: ['vmod', 'json'] }]
  });
  if (result.canceled || !result.filePaths.length) return { opened: false, canceled: true };
  try {
    const content = await fs.promises.readFile(result.filePaths[0], 'utf8');
    return { opened: true, path: result.filePaths[0], content };
  } catch (error) {
    return { opened: false, error: String(error && error.message ? error.message : error) };
  }
});

ipcMain.handle('shell:open-external', (event, url) => {
  if (/^https?:/i.test(String(url))) return shell.openExternal(String(url));
  return false;
});

ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  platform: process.platform,
  name: app.getName()
}));

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
