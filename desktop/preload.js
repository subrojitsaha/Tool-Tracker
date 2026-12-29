const { contextBridge, ipcRenderer } = require('electron');
// The page only learns whether it is folded, and may ask to fold or unfold. Nothing else is exposed.
contextBridge.exposeInMainWorld('desk', {
  fold: (open) => ipcRenderer.send('fold', !!open),
  onFold: (fn) => ipcRenderer.on('folded', (_e, open) => fn(open)),
});
