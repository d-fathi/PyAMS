'use strict';
/*
 * Symbol editor (desktop version): under "Model.name" of the properties panel, the buttons
 *   - Edit Model (.py)  opens the Python file of the model of the symbol in the Python editor;
 *   - New Model...      creates a Python model from a template (in the project folder) and sets it as the model of the symbol.
 * They are added from here, not in media/ (which is replaced at each update of the extension).
 */
(function () {
    var queued = false;

    function post(msg) { if (typeof vscode !== 'undefined') vscode.postMessage(msg); }

    function model() {
        try { return drawing.symbol && drawing.symbol.model; } catch (e) { return null; }
    }

    function hasFile(m) { return !!(m && m.file && m.file !== 'None'); }

    function addButtons() {
        queued = false;
        var isSym = false;
        try { isSym = drawing && drawing.pageType === 'sym'; } catch (e) { /* drawing not ready */ }
        if (!isSym) return;
        var rows = document.querySelectorAll('.prop-row');
        for (var i = 0; i < rows.length; i++) {
            var lab = rows[i].querySelector('.prop-row-label');
            if (!lab || lab.textContent.trim() !== 'Model.name') continue;
            var next = rows[i].nextElementSibling;
            if (next && next.classList.contains('pyams-model-row')) {
                var edit = next.querySelector('[data-act=edit]');
                if (edit) edit.disabled = !hasFile(model());
                continue;
            }
            var row = document.createElement('div');
            row.className = 'prop-row pyams-model-row';
            row.innerHTML = '<div class="prop-row-label">Model.file</div><div class="prop-row-control">' +
                '<input type="button" class="prop-button prop-input" data-act="edit" value="Edit Model (.py)">' +
                '<input type="button" class="prop-button prop-input" data-act="new" value="New Model...">' +
                '</div>';
            var eb = row.querySelector('[data-act=edit]');
            eb.disabled = !hasFile(model());
            eb.addEventListener('click', function () {
                var m = model();
                if (hasFile(m)) post({ type: 'openModelFile', name: m.name, file: m.file, dir: m.dir });
            });
            row.querySelector('[data-act=new]').addEventListener('click', function () {
                var n = '';
                try { n = String(drawing.symbol.name || ''); } catch (e) { /* no name */ }
                post({ type: 'newModelFile', name: n });
            });
            rows[i].parentNode.insertBefore(row, rows[i].nextSibling);
        }
    }

    function queue() { if (!queued) { queued = true; requestAnimationFrame(addButtons); } }

    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    queue();

    /** The model created by "New Model..." becomes the model of the symbol. */
    window.pyamsSetSymbolModel = function (msg) {
        var m = model();
        if (!m || drawing.pageType !== 'sym') return;
        m.name = msg.name; m.file = msg.file; m.dir = 'project'; m.local = true;
        if (typeof pageSelect === 'function') pageSelect();
        if (typeof scheduleSavePropertyChange === 'function') scheduleSavePropertyChange();
        queue();
    };
})();
