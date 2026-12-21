/*
 * Page logic of the PyAMS editor window.
 * Same behaviour as the inline script of the VS Code webview (pyamsEditor.js), plus the few
 * commands that VS Code used to provide itself (undo/redo, zoom, status messages).
 */
const vscode = acquireVsCodeApi();

function isTextFieldFocused() {
    var ae = document.activeElement;
    return !!ae && (ae.tagName === 'TEXTAREA' ||
        (ae.tagName === 'INPUT' && !/^(button|checkbox|radio|submit|reset|file|range|color|image)$/i.test(ae.type)) ||
        ae.isContentEditable);
}

// Used by the main process when saving: the current content of the drawing.
window.__pyamsGetContent = function () {
    if (typeof drawing !== 'undefined' && drawing.getSymbol) return drawing.getSymbol();
    return null;
};

function handleClipboardCommand(msg) {
    // If a text field (input/textarea/contenteditable) has focus, act on its text, not on the circuit
    if (isTextFieldFocused()) {
        var ae = document.activeElement;
        var isFormEl = (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT');
        var selText = isFormEl
            ? ae.value.substring(ae.selectionStart, ae.selectionEnd)
            : String(window.getSelection());
        if (msg.type === 'execCopy') {
            if (selText) vscode.postMessage({ type: 'copyData', data: selText });
        } else if (msg.type === 'execCut') {
            if (selText) {
                vscode.postMessage({ type: 'copyData', data: selText });
                if (!document.execCommand('delete') && isFormEl) {
                    ae.setRangeText('', ae.selectionStart, ae.selectionEnd, 'end');
                    ae.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
        } else if (msg.data) {
            if (!document.execCommand('insertText', false, msg.data) && isFormEl) {
                ae.setRangeText(msg.data, ae.selectionStart, ae.selectionEnd, 'end');
                ae.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }
    } else if (typeof drawing !== 'undefined') {
        if (msg.type === 'execCopy') drawing.copy();
        else if (msg.type === 'execCut') drawing.cut();
        else if (msg.data) drawing.paste(msg.data);
    }
}

// Receive updates from the host (including Undo/Redo)
// The drawing is created on DOMContentLoaded, but the page tells the host "ready" while its scripts
// are still running, so the answer (file type, content, name) can arrive before the drawing exists.
// It used to be dropped: a new circuit then stayed in symbol mode (the default) until the tab was
// closed and opened again. These messages now wait until the drawing exists, in their order.
var pendingHostMessages = [];
var pendingHostTimer = null;
function drawingExists() { return typeof drawing !== 'undefined' && !!drawing; }
function flushHostMessages() {
    if (!drawingExists()) return;
    clearInterval(pendingHostTimer);
    pendingHostTimer = null;
    var list = pendingHostMessages;
    pendingHostMessages = [];
    list.forEach(handleHostMessage);
}

window.addEventListener('message', function (event) {
    var msg = event.data;
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'load' || msg.type === 'update' || msg.type === 'setFileName') {
        if (!drawingExists() || pendingHostMessages.length) {
            pendingHostMessages.push(msg);
            if (!pendingHostTimer) pendingHostTimer = setInterval(flushHostMessages, 20);
            flushHostMessages();
            return;
        }
    }
    handleHostMessage(msg);
});

function handleHostMessage(msg) {
    switch (msg.type) {
        case 'load':
        case 'update':
            window.fileContent = msg.content;
            window.fileType = msg.fileType;

            if (typeof drawing !== 'undefined' && drawing.pendingSave) {
                // echo of a change made in this page
                drawing.pendingSave = false;
                return;
            }
            if (typeof drawing !== 'undefined') {
                drawing.setFileType(window.fileType);
                drawing.setSymbol(window.fileContent);
                // the state as it is written back: an action that leaves it unchanged (a click on an element)
                // must not mark the file as modified
                drawing.lastContent = null;
                setTimeout(function () { try { drawing.lastContent = drawing.getSymbol(); } catch (e) {} }, 800);
            }
            break;

        case 'modelCreated':
            if (window.pyamsSetSymbolModel) window.pyamsSetSymbolModel(msg);
            break;
        case 'symbolsDataUpdated':
            if (typeof drawing !== 'undefined' && drawing.getDataSym) drawing.getDataSym(msg.data);
            break;

        case 'symFilesContent':
            if (typeof drawing !== 'undefined' && drawing._symFilesResolve) {
                drawing._symFilesResolve(msg.contents);
                drawing._symFilesResolve = null;
            }
            break;

        case 'symFilesFromWorkSpaceContent':
            if (typeof drawing !== 'undefined' && drawing._workspaceSymResolve) {
                drawing._workspaceSymResolve(msg.contents);
                drawing._workspaceSymResolve = null;
            }
            break;

        case 'execOpResult':
            if (typeof drawing !== 'undefined' && drawing._execOpResolve) {
                if (msg.success) drawing._execOpResolve(msg.data);
                else drawing._execOpReject(msg.error);
                drawing._execOpResolve = null;
                drawing._execOpReject = null;
            }
            break;

        case 'listParameterResult':
            if (typeof drawing !== 'undefined' && drawing._listParameterResolve) {
                drawing._listParameterResolve(msg.data);
                drawing._listParameterResolve = null;
                drawing._listParameterReject = null;
            }
            break;

        case 'simulationResults':
            if (typeof drawing !== 'undefined' && drawing.handleSimulationResults) {
                drawing.handleSimulationResults(msg.data);
            }
            break;

        case 'execCopy':
        case 'execCut':
        case 'execPaste':
            handleClipboardCommand(msg);
            break;

        case 'execUndo':
            if (isTextFieldFocused()) document.execCommand('undo');
            else vscode.postMessage({ type: '__undo' });
            break;

        case 'execRedo':
            if (isTextFieldFocused()) document.execCommand('redo');
            else vscode.postMessage({ type: '__redo' });
            break;

        case 'execZoomIn':
            if (typeof drawing !== 'undefined') drawing.zoomIn();
            break;

        case 'execZoomOut':
            if (typeof drawing !== 'undefined') drawing.zoomOut();
            break;

        case 'setFileName':
            if (typeof drawing !== 'undefined') {
                drawing.fileName = msg.fileName;
                drawing.symbol.name = msg.fileName;   // keep the symbol name in sync with the file
            }
            break;
    }
}

// Notify the host that the page is ready
vscode.postMessage({ type: 'ready' });


// ---- docked side panels: columns on the left, the drawing takes the remaining width ----
(function () {
    var COL = 320;
    var SEL = ['symbolsPanel', 'propertiesPanel', 'nodeSelectorDialog', 'livePanel'];
    var busy = false, last = '';
    function layout() {
        if (busy) return;
        busy = true;
        var n = 0;
        SEL.forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            var open = el.classList.contains('visible') || el.classList.contains('show');
            if (open) { el.style.setProperty('left', (n * COL) + 'px', 'important'); n++; }
        });
        var key = String(n);
        document.documentElement.style.setProperty('--dock-w', (n * COL) + 'px');
        if (key !== last) { last = key; window.dispatchEvent(new Event('resize')); }
        busy = false;
    }
    window.addEventListener('DOMContentLoaded', function () {
        new MutationObserver(layout).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
        layout();
    });
})();


// ---- selection state for the Cut / Copy icons of the main window ----
(function () {
    var lastSel = null;
    setInterval(function () {
        var sel = false;
        try { sel = drawing.shapes.lsg.elms.length > 0 || !!drawing.resize.setElement; } catch (e) { return; }
        if (sel !== lastSel) { lastSel = sel; vscode.postMessage({ type: 'editState', sel: sel }); }
    }, 150);
})();

// ---- the drawing toolbar is shown in the icon row of the main window (above the tabs): mirror it ----
(function () {
    var last = '', timer = null;
    function collect() {
        var tb = document.getElementById('toolbar');
        if (!tb) return null;
        var groups = [];
        Array.prototype.forEach.call(tb.querySelectorAll('.toolbar-group'), function (g) {
            var btns = [];
            Array.prototype.forEach.call(g.querySelectorAll('.toolbar-btn'), function (b) {
                var svg = b.querySelector('svg');
                btns.push({
                    id: b.id,
                    title: b.title || '',
                    svg: svg ? svg.outerHTML : '',
                    color: getComputedStyle(b).getPropertyValue('--icon-color').trim(),
                    active: b.classList.contains('active'),
                    disabled: b.classList.contains('disabled-btn'),
                    hidden: b.classList.contains('hidden-btn')
                });
            });
            groups.push({ hidden: g.classList.contains('hidden-group'), buttons: btns });
        });
        return groups;
    }
    function sync() {
        timer = null;
        var groups = collect();
        if (!groups) return;
        var key = JSON.stringify(groups);
        if (key === last) return;
        last = key;
        vscode.postMessage({ type: 'toolbarSync', groups: groups });
    }
    function schedule() { if (!timer) timer = setTimeout(sync, 60); }
    window.addEventListener('DOMContentLoaded', function () {
        setTimeout(function () {
            var tb = document.getElementById('toolbar');
            if (tb) new MutationObserver(schedule).observe(tb, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
            // the side panels change the state of their buttons without touching the toolbar markup
            new MutationObserver(schedule).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
            sync();
        }, 0);
    });
    // a click on an icon of the main window
    window.addEventListener('message', function (event) {
        var msg = event.data;
        if (!msg || msg.type !== 'toolClick') return;
        var b = document.getElementById(msg.id);
        if (b && b.classList.contains('toolbar-btn') && !b.classList.contains('disabled-btn') && !b.classList.contains('hidden-btn')) {
            b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: !!msg.shift }));
            schedule();
        }
    });
})();


// ---- the description (properties) panel is shown when a document is first displayed ----
(function () {
    var done = false;
    window.addEventListener('message', function (event) {
        var msg = event.data;
        if (done || !msg || (msg.type !== 'load' && msg.type !== 'update')) return;
        done = true;
        setTimeout(function () {
            var b = document.getElementById('btnShowPanel');
            if (!b || b.classList.contains('hidden-btn') || b.classList.contains('disabled-btn')) return;
            // leave it alone when another side panel is already open
            var open = ['propertiesPanel', 'symbolsPanel', 'nodeSelectorDialog'].some(function (id) {
                var e = document.getElementById(id); return e && e.classList.contains('visible');
            }) || (document.getElementById('livePanel') || { classList: { contains: function () { return false; } } }).classList.contains('show');
            if (!open) b.click();
        }, 400);
    });
})();
