const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stickyNote', {
  load: () => ipcRenderer.invoke('note:load'),
  save: (note) => ipcRenderer.invoke('note:save', note),
  exportFile: (note) => ipcRenderer.invoke('note:exportFile', note),
  importFile: () => ipcRenderer.invoke('note:importFile'),
  hide: () => ipcRenderer.invoke('note:hide'),
  getStorePath: () => ipcRenderer.invoke('note:getStorePath'),
  onFocusEditor: (callback) => {
    ipcRenderer.on('note:focusEditor', () => callback());
  },
  onSaveNow: (callback) => {
    ipcRenderer.on('note:saveNow', () => callback());
  }
});
