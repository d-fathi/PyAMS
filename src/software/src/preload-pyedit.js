'use strict';
/* Preload script of the Python model editor window. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pyEdit', {
    getTabs: () => ipcRenderer.invoke('pyedit:getTabs'),
    getInfo: (id) => ipcRenderer.invoke('pyedit:getInfo', id),
    check: (text) => ipcRenderer.invoke('pyedit:check', text),
    save: (id, text) => ipcRenderer.invoke('pyedit:save', id, text),
    saveAs: (id, text) => ipcRenderer.invoke('pyedit:saveAs', id, text),
    newModel: (name, type, activeId) => ipcRenderer.invoke('pyedit:newModel', name, type, activeId),
    cancelNew: () => ipcRenderer.send('pyedit:cancelNew'),
    openFile: (activeId) => ipcRenderer.invoke('pyedit:openFile', activeId),
    confirmClose: (name) => ipcRenderer.invoke('pyedit:confirmClose', name),
    closeTab: (id) => ipcRenderer.send('pyedit:closeTab', id),
    setDirty: (id, dirty) => ipcRenderer.send('pyedit:dirty', id, !!dirty),
    contextMenu: () => ipcRenderer.send('pyedit:contextMenu'),
    onTabAdded: (fn) => ipcRenderer.on('pyedit:tabAdded', (_e, id, line) => fn(id, line)),
    onNewRequest: (fn) => ipcRenderer.on('pyedit:newRequest', (_e, suggest) => fn(suggest)),
    onCommand: (fn) => ipcRenderer.on('pyedit:cmd', (_e, name) => fn(name))
});
