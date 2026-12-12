'use strict';
/* Preload script of the Python Manager window. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pyMan', {
    state: () => ipcRenderer.invoke('pyman:state'),
    presets: () => ipcRenderer.invoke('pyman:presets'),
    resolvePreset: (id) => ipcRenderer.invoke('pyman:resolvePreset', id),
    browseArchive: () => ipcRenderer.invoke('pyman:browseArchive'),
    install: (req) => ipcRenderer.invoke('pyman:install', req),
    pip: (req) => ipcRenderer.invoke('pyman:pip', req),
    useAuto: () => ipcRenderer.invoke('pyman:useAuto'),
    cancel: () => ipcRenderer.send('pyman:cancel'),
    onLog: (fn) => ipcRenderer.on('pyman:log', (_e, t) => fn(t)),
    onProgress: (fn) => ipcRenderer.on('pyman:progress', (_e, p) => fn(p)),
    onBusy: (fn) => ipcRenderer.on('pyman:busy', (_e, b) => fn(b)),
    onState: (fn) => ipcRenderer.on('pyman:state', (_e, s) => fn(s))
});
