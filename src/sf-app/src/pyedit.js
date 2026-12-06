'use strict';
/*
 * "Open Python Model": a window that edits the Python file of a model, with the colours of the Python
 * syntax and the errors shown while typing (src/pyCheck.js).  A single window with one tab per file.
 */
const { BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const fs = require('fs');
const path = require('path');
const PyCheck = require('./pyCheck');
const Templates = require('./modelTemplates');

let opts = { icon: undefined, rendererDir: '', lock: () => {}, libraryDir: '' };
let win = null;                    // the one window of the editor
const tabs = new Map();            // id -> { id, file, name, eol, dirty, projectDir, line }
let nextId = 1, activeId = 0, pendingNew = null, closingAll = false;

function init(options) { opts = Object.assign(opts, options || {}); }

function send(channel, ...args) {
    if (win && !win.isDestroyed()) win.webContents.send(channel, ...args);
}

function writeTab(t, text) {
    fs.writeFileSync(t.file, String(text).replace(/\n/g, t.eol), 'utf8');
}

function ensureWindow() {
    if (win && !win.isDestroyed()) {
        if (win.isMinimized()) win.restore();
        win.show(); win.focus();
        return false;
    }
    closingAll = false;
    win = new BrowserWindow({
        width: 980,
        height: 740,
        minWidth: 520,
        minHeight: 340,
        show: false,
        backgroundColor: '#fdedbf',
        icon: opts.icon,
        title: 'PyAMS Python Model',
        autoHideMenuBar: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload-pyedit.js'),
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false
        }
    });
    const w = win;
    w.setMenu(buildMenu(w));
    w.setMenuBarVisibility(true);
    opts.lock(w.webContents);
    w.once('ready-to-show', () => w.show());
    w.on('close', (e) => {
        if (closingAll) return;
        const dirty = Array.from(tabs.values()).filter((t) => t.dirty);
        if (!dirty.length) return;
        e.preventDefault();
        dialog.showMessageBox(w, {
            type: 'question',
            buttons: ['Save', "Don't Save", 'Cancel'],
            defaultId: 0,
            cancelId: 2,
            message: dirty.length === 1 ? 'Save the changes to ' + dirty[0].name + '?' : 'Save the changes to ' + dirty.length + ' files?'
        }).then(async (r) => {
            if (r.response === 2) return;
            if (r.response === 0) {
                try {
                    const texts = await w.webContents.executeJavaScript('window.__pyedTexts()');
                    for (const t of dirty) if (texts[t.id] !== undefined) writeTab(t, texts[t.id]);
                } catch (err) {
                    dialog.showErrorBox('PyAMS', 'Cannot save the files\n' + err.message);
                    return;
                }
            }
            closingAll = true;
            w.close();
        });
    });
    w.on('closed', () => { win = null; tabs.clear(); pendingNew = null; activeId = 0; });
    w.loadFile(path.join(opts.rendererDir, 'pyedit.html'));
    return true;
}

/** Open the Python file `file` in a tab of the editor (the tab of the file if it is already open). */
function open(file, line, projectDir) {
    if (!file) return;
    let tab = null;
    for (const t of tabs.values()) if (t.file === file) tab = t;
    if (!tab) {
        tab = { id: nextId++, file, name: path.basename(file), eol: '\n', dirty: false, line: line || 0, projectDir: projectDir || path.dirname(file) };
        tabs.set(tab.id, tab);
    }
    activeId = tab.id;
    const created = ensureWindow();
    if (!created) send('pyedit:tabAdded', tab.id, line || 0);       // a new window loads its tabs itself
}

/** "New Model": asks the name and the type in the editor, creates the file and opens it in a tab. */
function openNew(projectDir, extra) {
    pendingNew = { projectDir: projectDir || '', onCreated: extra && extra.onCreated, suggest: (extra && extra.suggest) || '' };
    const created = ensureWindow();
    if (!created) send('pyedit:newRequest', pendingNew.suggest);
}

// ----------------------------------------------------------------------------- menus
// The commands that the page handles (it also has their keys) are sent with 'pyedit:cmd'.
function cmd(w, name) { return () => { if (!w.isDestroyed()) w.webContents.send('pyedit:cmd', name); }; }

function buildMenu(w) {
    const c = (label, name, accel) => ({ label, accelerator: accel, registerAccelerator: false, click: cmd(w, name) });
    return Menu.buildFromTemplate([
        {
            label: '&File',
            submenu: [
                c('&New Model...', 'new', 'CmdOrCtrl+N'),
                c('&Open...', 'open', 'CmdOrCtrl+O'),
                { type: 'separator' },
                c('&Save', 'save', 'CmdOrCtrl+S'),
                c('Save &As...', 'saveAs', 'CmdOrCtrl+Shift+S'),
                { type: 'separator' },
                c('&Close Tab', 'closeTab', 'CmdOrCtrl+W'),
                { label: 'Close &Window', click: () => w.close() }
            ]
        },
        {
            label: '&Edit',
            submenu: [
                { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
                { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }, { type: 'separator' },
                c('&Find...', 'find', 'CmdOrCtrl+F'),
                c('&Replace...', 'replace', 'CmdOrCtrl+H'),
                c('&Go to Line...', 'goto', 'CmdOrCtrl+G'),
                { type: 'separator' },
                c('Comment / Uncomment', 'comment', 'CmdOrCtrl+/'),
                c('Next &Problem', 'nextProblem', 'F8')
            ]
        },
        {
            label: '&View',
            submenu: [
                c('&Next Tab', 'nextTab', 'Ctrl+Tab'),
                c('&Previous Tab', 'prevTab', 'Ctrl+Shift+Tab')
            ]
        }
    ]);
}

function contextMenu(w) {
    const c = (label, name, accel) => ({ label, accelerator: accel, registerAccelerator: false, click: cmd(w, name) });
    return Menu.buildFromTemplate([
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }, { type: 'separator' },
        c('Find...', 'find', 'CmdOrCtrl+F'),
        c('Replace...', 'replace', 'CmdOrCtrl+H'),
        c('Go to Line...', 'goto', 'CmdOrCtrl+G'),
        c('Comment / Uncomment', 'comment', 'CmdOrCtrl+/'),
        c('Next Problem', 'nextProblem', 'F8'),
        { type: 'separator' },
        c('Save', 'save', 'CmdOrCtrl+S'),
        c('Close Tab', 'closeTab', 'CmdOrCtrl+W')
    ]);
}

// ----------------------------------------------------------------------------- files
function sanitizeDir(dir) { try { return dir && fs.statSync(dir).isDirectory() ? dir : ''; } catch (e) { return ''; } }

function fromWin(event) { return win && !win.isDestroyed() && event.sender === win.webContents; }

ipcMain.handle('pyedit:getTabs', (event) => {
    if (!fromWin(event)) return { tabs: [], activeId: 0, newRequest: null };
    const nr = pendingNew ? { suggest: pendingNew.suggest } : null;
    return { tabs: Array.from(tabs.values()).map((t) => ({ id: t.id, name: t.name, file: t.file })), activeId, newRequest: nr };
});

ipcMain.handle('pyedit:getInfo', (event, id) => {
    const t = tabs.get(id);
    if (!fromWin(event) || !t) return null;
    let text = '', error = null;
    try {
        text = fs.readFileSync(t.file, 'utf8');
        if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
        t.eol = /\r\n/.test(text) ? '\r\n' : '\n';
        text = text.replace(/\r\n?/g, '\n');
    } catch (e) { error = e.message; }
    let library = false;
    try {
        const rel = path.relative(opts.libraryDir, t.file);
        library = !!opts.libraryDir && !rel.startsWith('..') && !path.isAbsolute(rel);
    } catch (e) { /* not a library file */ }
    return { file: t.file, name: t.name, text, line: t.line, library, error };
});

ipcMain.handle('pyedit:check', (_event, text) => PyCheck.check(text));

ipcMain.handle('pyedit:save', (event, id, text) => {
    const t = tabs.get(id);
    if (!fromWin(event) || !t) return { error: 'No file' };
    try { writeTab(t, text); return { ok: true }; } catch (e) { return { error: e.message }; }
});

ipcMain.handle('pyedit:saveAs', async (event, id, text) => {
    const t = tabs.get(id);
    if (!fromWin(event) || !t) return { error: 'No file' };
    const res = await dialog.showSaveDialog(win, { title: 'Save as', defaultPath: t.file, filters: [{ name: 'Python', extensions: ['py'] }] });
    if (res.canceled || !res.filePath) return { canceled: true };
    let file = res.filePath;
    if (!/\.py$/i.test(file)) file += '.py';
    for (const o of tabs.values()) if (o !== t && o.file === file) return { error: file + ' is open in another tab.' };
    try { fs.writeFileSync(file, String(text).replace(/\n/g, t.eol), 'utf8'); } catch (e) { return { error: e.message }; }
    t.file = file; t.name = path.basename(file); t.dirty = false; t.projectDir = path.dirname(file);
    return { ok: true, file, name: t.name };
});

ipcMain.on('pyedit:dirty', (event, id, dirty) => {
    const t = tabs.get(id);
    if (fromWin(event) && t) t.dirty = !!dirty;
});

ipcMain.on('pyedit:closeTab', (event, id) => {
    if (!fromWin(event)) return;
    tabs.delete(id);
    if (!tabs.size && !pendingNew) { closingAll = true; win.close(); }
});

ipcMain.handle('pyedit:confirmClose', async (event, name) => {
    if (!fromWin(event)) return 'cancel';
    const r = await dialog.showMessageBox(win, { type: 'question', buttons: ['Save', "Don't Save", 'Cancel'], defaultId: 0, cancelId: 2,
        message: 'Save the changes to ' + name + '?' });
    return ['save', 'discard', 'cancel'][r.response] || 'cancel';
});

async function createModel(dir, name, type) {
    const bad = Templates.checkName(name);
    if (bad) return { error: bad };
    const start = sanitizeDir(dir) || require('electron').app.getPath('documents');
    const res = await dialog.showSaveDialog(win, {
        title: 'Create the Python model',
        defaultPath: path.join(start, name + '.py'),
        filters: [{ name: 'Python', extensions: ['py'] }]
    });
    if (res.canceled || !res.filePath) return { canceled: true };
    let file = res.filePath;
    if (!/\.py$/i.test(file)) file += '.py';
    for (const o of tabs.values()) if (o.file === file) return { error: file + ' is open in a tab.' };
    if (fs.existsSync(file)) {
        const r = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Replace', 'Cancel'], defaultId: 1, cancelId: 1,
            message: path.basename(file) + ' already exists. Replace it?' });
        if (r.response !== 0) return { canceled: true };
    }
    try { fs.writeFileSync(file, Templates.template(name, type), 'utf8'); } catch (e) { return { error: e.message }; }
    return { file, name };
}

ipcMain.handle('pyedit:newModel', async (event, name, type, activeTabId) => {
    if (!fromWin(event)) return { error: 'No window' };
    const req = pendingNew;
    const act = tabs.get(activeTabId);
    const dir = (req && req.projectDir) || (act && act.projectDir) || '';
    const r = await createModel(dir, String(name || '').trim(), type);
    if (!r.file) return r;
    pendingNew = null;
    const line = Templates.template(r.name, type).split('\n').findIndex((l) => l.startsWith('class '));
    if (req && typeof req.onCreated === 'function') { try { req.onCreated(r.file, r.name); } catch (e) { /* the schematic is closed */ } }
    open(r.file, Math.max(line, 0), path.dirname(r.file));
    return { ok: true };
});

ipcMain.on('pyedit:cancelNew', (event) => {
    if (!fromWin(event)) return;
    pendingNew = null;
    if (!tabs.size) { closingAll = true; win.close(); }
});

ipcMain.handle('pyedit:openFile', async (event, activeTabId) => {
    if (!fromWin(event)) return null;
    const act = tabs.get(activeTabId);
    const res = await dialog.showOpenDialog(win, { title: 'Open a Python model', defaultPath: sanitizeDir(act && act.projectDir) || undefined,
        properties: ['openFile'], filters: [{ name: 'Python', extensions: ['py'] }, { name: 'All files', extensions: ['*'] }] });
    if (res.canceled || !res.filePaths.length) return null;
    open(res.filePaths[0], 0, path.dirname(res.filePaths[0]));
    return { ok: true };
});

ipcMain.on('pyedit:contextMenu', (event) => {
    if (fromWin(event)) contextMenu(win).popup({ window: win });
});

module.exports = { init, open, openNew };
