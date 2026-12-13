'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studio', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  saveMod: (payload) => ipcRenderer.invoke('studio:save-mod', payload),
  openMod: () => ipcRenderer.invoke('studio:open-mod'),
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', url),
  info: () => ipcRenderer.invoke('app:info')
});
