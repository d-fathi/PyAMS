'use strict';

var shell = window.pyamsShell;
var tabsEl = document.getElementById('tabs');
var dragId = null;
var currentTabs = [];

function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}

function renderTabs(tabs) {
    currentTabs = tabs;
    tabsEl.textContent = '';
    tabs.forEach(function (t, index) {
        var tab = el('div', 'tab' + (t.active ? ' active' : '') + (t.dirty ? ' has-dirty' : ''));
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', t.active ? 'true' : 'false');
        tab.tabIndex = 0;
        tab.draggable = true;
        tab.title = t.path || t.title;
        tab.appendChild(el('span', 'title', t.title));
        if (t.dirty) tab.appendChild(el('span', 'dirty'));
        var close = el('button', 'close', '×');
        close.type = 'button';
        close.title = 'Close';
        close.setAttribute('aria-label', 'Close ' + t.title);
        close.addEventListener('click', function (e) { e.stopPropagation(); shell.close(t.id); });
        tab.appendChild(close);

        tab.addEventListener('click', function () { shell.activate(t.id); });
        tab.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shell.activate(t.id); }
        });
        // middle click closes the tab
        tab.addEventListener('auxclick', function (e) { if (e.button === 1) { e.preventDefault(); shell.close(t.id); } });

        // drag to reorder
        tab.addEventListener('dragstart', function (e) {
            dragId = t.id;
            tab.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(t.id));
        });
        tab.addEventListener('dragend', function () {
            dragId = null;
            Array.prototype.forEach.call(tabsEl.children, function (c) { c.classList.remove('dragging', 'drop-before', 'drop-after'); });
        });
        tab.addEventListener('dragover', function (e) {
            if (dragId === null || dragId === t.id) return;
            e.preventDefault();
            var r = tab.getBoundingClientRect();
            var after = e.clientX > r.left + r.width / 2;
            tab.classList.toggle('drop-after', after);
            tab.classList.toggle('drop-before', !after);
        });
        tab.addEventListener('dragleave', function () { tab.classList.remove('drop-before', 'drop-after'); });
        tab.addEventListener('drop', function (e) {
            if (dragId === null || dragId === t.id) return;
            e.preventDefault();
            var r = tab.getBoundingClientRect();
            var after = e.clientX > r.left + r.width / 2;
            var from = currentTabs.findIndex(function (x) { return x.id === dragId; });
            var to = index + (after ? 1 : 0);
            if (from < to) to--;          // the dragged tab leaves its old place first
            if (from >= 0 && to !== from) shell.move(dragId, to);
            dragId = null;
        });

        tabsEl.appendChild(tab);
    });
}

var toastTimer = null;
function setText(id, text) { var e = document.getElementById(id); if (e) e.textContent = text || ''; }

function applyStatus(s) {
    if (!s) return;
    if ('file' in s) {
        var f = document.getElementById('sbFile');
        f.textContent = s.file ? '‎' + s.file : '';
        f.title = s.file || '';
    }
    if ('pos' in s) setText('sbPos', s.pos ? 'X: ' + s.pos.x + '  Y: ' + s.pos.y : '');
    if ('zoom' in s) setText('sbZoom', typeof s.zoom === 'number' ? Math.round(s.zoom * 100) + '%' : '');
    if ('python' in s) {
        var py = document.getElementById('sbPython');
        py.textContent = s.python;
        py.classList.toggle('warn', /not found/i.test(s.python));
    }
    if ('toast' in s) {
        var t = document.getElementById('sbToast');
        t.textContent = s.toast || '';
        t.className = 'sb-toast ' + (s.toastKind || '');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.textContent = ''; t.className = 'sb-toast'; }, 6000);
    }
}

document.getElementById('newTab').addEventListener('click', function () { shell.newMenu(); });
document.getElementById('sbPython').addEventListener('click', function () { shell.pythonMenu(); });
// middle-click on the empty part of the bar: nothing; double-click: new circuit menu
document.getElementById('tabbar').addEventListener('dblclick', function (e) {
    if (e.target.id === 'tabbar') shell.newMenu();
});

shell.onTabs(renderTabs);
shell.onStatus(applyStatus);
shell.ready();

// ---- icon row above the tabs: File + Edit icons, then the drawing tools of the active schematic ----
(function () {
    var NS = 'http://www.w3.org/2000/svg';
    function svg(inner) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
    }
    var FILE = [
        ['new', 'New... (Ctrl+N)', '#2f7d32', '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/>'],
        ['open', 'Open... (Ctrl+O)', '#b7791f', '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
        ['save', 'Save (Ctrl+S)', '#1565c0', '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><rect x="7" y="3" width="8" height="5"/><rect x="7" y="13" width="10" height="8"/>'],
        ['saveAs', 'Save As... (Ctrl+Shift+S)', '#1565c0', '<path d="M5 3h11l3 3v6"/><path d="M5 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6"/><rect x="7" y="3" width="8" height="5"/><path d="M15 20l1-4 5-5 3 3-5 5z"/>'],
        ['close', 'Close tab (Ctrl+W)', '#b3261e', '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>']
    ];
    var EDIT = [
        ['undo', 'Undo (Ctrl+Z)', '#44290f', '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'],
        ['redo', 'Redo (Ctrl+Y)', '#44290f', '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'],
        ['cut', 'Cut (Ctrl+X)', '#44290f', '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><line x1="8" y1="16" x2="19" y2="4"/><line x1="16" y1="16" x2="5" y2="4"/>'],
        ['copy', 'Copy (Ctrl+C)', '#44290f', '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'],
        ['paste', 'Paste (Ctrl+V)', '#44290f', '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/>']
    ];
    var fe = document.getElementById('fileEditTools');
    var fileEditBtns = {};
    function add(list) {
        list.forEach(function (d) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'tbtn'; b.title = d[1]; b.setAttribute('aria-label', d[1]);
            b.style.setProperty('--icon-color', d[2]);
            b.innerHTML = svg(d[3]);
            b.addEventListener('click', function () { if (!b.classList.contains('disabled')) shell.cmd(d[0]); });
            fe.appendChild(b);
            fileEditBtns[d[0]] = b;
        });
    }
    add(FILE);
    var sep = document.createElement('span'); sep.className = 'tsep'; fe.appendChild(sep);
    add(EDIT);

    // drawing tools: mirror of the toolbar of the active editor page (see renderer/editor-main.js)
    var host = document.getElementById('drawTools');
    function renderTools(groups) {
        host.textContent = '';
        if (!groups) return;
        groups.forEach(function (g) {
            if (g.hidden) return;
            var box = document.createElement('div');
            box.className = 'tgroup';
            g.buttons.forEach(function (bt) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'tbtn' + (bt.active ? ' active' : '') + (bt.disabled ? ' disabled' : '') + (bt.hidden ? ' hidden' : '');
                b.title = bt.title || '';
                if (bt.title) b.setAttribute('aria-label', bt.title);
                if (bt.color) b.style.setProperty('--icon-color', bt.color);
                b.innerHTML = bt.svg || '';
                b.addEventListener('click', function (e) { if (!bt.disabled) shell.tool(bt.id, e.shiftKey || e.ctrlKey || e.metaKey); });
                box.appendChild(b);
            });
            host.appendChild(box);
        });
    }
    function applyState(st) {
        var on = function (name, enabled) { var b = fileEditBtns[name]; if (b) b.classList.toggle('disabled', !enabled); };
        on('save', st.hasDoc); on('saveAs', st.hasDoc);
        on('cut', st.canCut); on('copy', st.canCut); on('paste', st.canPaste);
        on('undo', st.canUndo); on('redo', st.canRedo);
    }
    shell.onTools(function (p) {
        p = p || {};
        renderTools(p.groups);
        applyState(p);
    });
})();
