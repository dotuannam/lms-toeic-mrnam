const { contextBridge, ipcRenderer } = require('electron');

// Expose safe, isolated APIs to the renderer window
contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,

  // Window control methods
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  onMaximizedChange: (callback) => {
    const handler = (_event, isMax) => callback(isMax);
    ipcRenderer.on('window:maximizedChange', handler);
    return () => ipcRenderer.removeListener('window:maximizedChange', handler);
  },

  // Native PC actions
  print: (options) => ipcRenderer.invoke('app:print', options),
  openExternal: (url) => ipcRenderer.send('shell:openExternal', url),
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  showItemInFolder: (fullPath) => ipcRenderer.send('shell:showItemInFolder', fullPath)
});
