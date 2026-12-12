'use strict';
/* Python model editor: syntax colours, auto-indent, and the errors/warnings shown while typing. */
(function () {
    const $ = (id) => document.getElementById(id);
    const problemsEl = $('problems'), wrap = $('wrap'), tabsEl = $('tabs');
    let ta = null, hl = null, gutter = null, cur = null;      // the editor elements and the state of the active tab
    const tabs = [];
    const LH = 20;
    let checkTimer = 0, checkSeq = 0, tokens = [], renderQueued = false, available = true;

    const KEYWORDS = new Set(['and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else',
        'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass',
        'raise', 'return', 'try', 'while', 'with', 'yield', 'match', 'case']);
    const CONSTANTS = new Set(['True', 'False', 'None']);
    const BUILTINS = new Set(['abs', 'all', 'any', 'bool', 'dict', 'enumerate', 'float', 'int', 'isinstance', 'len', 'list', 'map',
        'max', 'min', 'print', 'range', 'round', 'set', 'sorted', 'str', 'sum', 'tuple', 'type', 'zip', 'super', 'object', 'open',
        'getattr', 'setattr', 'hasattr', 'property', 'staticmethod', 'classmethod', 'Exception', 'ValueError', 'TypeError']);

    const TOKEN_RE = new RegExp([
        '(?<tri>[rRbBuUfF]{0,2}(?:"""[\\s\\S]*?(?:"""|(?![\\s\\S]))|\'\'\'[\\s\\S]*?(?:\'\'\'|(?![\\s\\S]))))',
        '(?<com>#[^\\n]*)',
        '(?<str>[rRbBuUfF]{0,2}(?:"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?))',
        '(?<dec>(?<![^\\n])[ \\t]*@[\\w.]+)',
        '(?<num>\\b0[xX][\\da-fA-F_]+\\b|\\b\\d[\\d_]*(?:\\.[\\d_]*)?(?:[eE][+-]?\\d+)?[jJ]?\\b|\\.\\d[\\d_]*(?:[eE][+-]?\\d+)?[jJ]?\\b)',
        '(?<id>[A-Za-z_\\u00C0-\\uFFFF][\\w\\u00C0-\\uFFFF]*)'
    ].join('|'), 'g');

    function tokenize(text) {
        const out = [];
        let prevWord = '', m;
        TOKEN_RE.lastIndex = 0;
        while ((m = TOKEN_RE.exec(text)) !== null) {
            if (m[0] === '') { TOKEN_RE.lastIndex++; continue; }
            const g = m.groups;
            let cls = '';
            if (g.tri !== undefined || g.str !== undefined) cls = 's';
            else if (g.com !== undefined) cls = 'm';
            else if (g.dec !== undefined) cls = 'd';
            else if (g.num !== undefined) cls = 'n';
            else if (g.id !== undefined) {
                const w = g.id;
                if (prevWord === 'def') cls = 'f';
                else if (prevWord === 'class') cls = 't';
                else if (KEYWORDS.has(w)) cls = 'k';
                else if (CONSTANTS.has(w)) cls = 'c';
                else if (w === 'self' || w === 'cls') cls = 'w';
                else if (BUILTINS.has(w)) cls = 'b';
                prevWord = w;
                if (cls) out.push({ s: m.index, e: m.index + w.length, c: cls });
                continue;
            }
            prevWord = '';
            out.push({ s: m.index, e: m.index + m[0].length, c: cls });
        }
        return out;
    }

    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    // offsets of the start of every line
    function lineStarts(text) {
        const a = [0];
        for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) a.push(i + 1);
        return a;
    }

    // the character ranges of the problems: [{s, e, sev}]
    function marksOf(text, starts) {
        const marks = [];
        for (const p of cur.problems) {
            const li = Math.min(Math.max(p.line - 1, 0), starts.length - 1);
            const ls = starts[li];
            const le = li + 1 < starts.length ? starts[li + 1] - 1 : text.length;
            if (le <= ls) continue;                              // empty line: only the gutter shows it
            let s = ls + Math.max(p.col, 0);
            let e = (p.endLine === p.line && p.endCol > p.col) ? ls + p.endCol : s + 1;
            if (s >= le) s = le - 1;
            e = Math.min(Math.max(e, s + 1), le);
            marks.push({ s, e, sev: p.severity });
        }
        return marks;
    }

    function render() {
        renderQueued = false;
        if (!cur) return;
        const text = ta.value;
        tokens = tokenize(text);
        const starts = lineStarts(text);
        const marks = marksOf(text, starts);
        const fm = cur.findMark;
        if (fm && fm.e <= text.length) marks.push({ s: fm.s, e: fm.e, sev: 'find' });
        const pts = new Set([0, text.length]);
        for (const t of tokens) { pts.add(t.s); pts.add(t.e); }
        for (const k of marks) { pts.add(k.s); pts.add(k.e); }
        const arr = Array.from(pts).sort((a, b) => a - b);
        let html = '', ti = 0;
        for (let i = 0; i + 1 < arr.length; i++) {
            const a = arr[i], b = arr[i + 1];
            if (a >= text.length) break;
            while (ti < tokens.length && tokens[ti].e <= a) ti++;
            const tcls = ti < tokens.length && tokens[ti].s <= a ? tokens[ti].c : '';
            let sev = '';
            for (const k of marks) if (k.s <= a && a < k.e) { sev = (sev === 'error' || k.sev === 'error') ? 'error' : k.sev; }
            const cls = (tcls + (sev ? ' e-' + sev : '')).trim();
            const piece = esc(text.slice(a, b));
            html += cls ? '<span class="' + cls + '">' + piece + '</span>' : piece;
        }
        hl.innerHTML = html + '\n';                              // the final newline keeps the last (empty) line height
        renderGutter(starts.length);
        syncScroll();
    }

    function queueRender() {
        if (!renderQueued) { renderQueued = true; requestAnimationFrame(render); }
    }

    function curLine() { return ta.value.slice(0, ta.selectionStart).split('\n').length; }

    function renderGutter(n) {
        const sev = {};
        for (const p of cur.problems) if (sev[p.line] !== 'error') sev[p.line] = p.severity;
        const c = curLine();
        let h = '';
        for (let i = 1; i <= n; i++) h += '<div class="ln' + (sev[i] ? ' ' + sev[i] : '') + (i === c ? ' cur' : '') + '">' + i + '</div>';
        gutter.innerHTML = h;
    }

    function syncScroll() {
        hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; gutter.scrollTop = ta.scrollTop;
    }

    function updatePos() {
        const before = ta.value.slice(0, ta.selectionStart).split('\n');
        $('pos').textContent = 'Ln ' + before.length + ', Col ' + (before[before.length - 1].length + 1);
        for (const el of gutter.children) el.classList.remove('cur');
        const g = gutter.children[before.length - 1];
        if (g) g.classList.add('cur');
    }

    // ------------------------------------------------------------------ the check while typing
    function showProblems() {
        const problems = cur.problems;
        const errs = problems.filter((p) => p.severity === 'error').length;
        const warns = problems.length - errs;
        const st = $('state');
        if (!available) { st.textContent = 'Python not available: no error check'; st.className = 'warn'; }
        else if (!cur.checked) { st.textContent = 'Checking…'; st.className = ''; }
        else if (!problems.length) { st.textContent = '✓ No problems'; st.className = 'ok'; }
        else {
            st.textContent = (errs ? '✖ ' + errs + ' error' + (errs > 1 ? 's' : '') : '') + (errs && warns ? '  ' : '') +
                (warns ? '⚠ ' + warns + ' warning' + (warns > 1 ? 's' : '') : '');
            st.className = errs ? 'err' : 'warn';
        }
        problemsEl.hidden = !problems.length;
        problemsEl.innerHTML = '';
        for (const p of problems) {
            const row = document.createElement('div');
            row.className = 'row ' + p.severity;
            const ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = p.severity === 'error' ? '✖' : '⚠';
            const msg = document.createElement('span'); msg.textContent = p.message;
            const where = document.createElement('span'); where.className = 'where'; where.textContent = 'Ln ' + p.line + ', Col ' + (p.col + 1);
            row.append(ic, msg, where);
            row.addEventListener('click', () => gotoLine(p.line - 1, p.col));
            problemsEl.appendChild(row);
        }
        renderTabs();
    }

    function scheduleCheck(now) {
        clearTimeout(checkTimer);
        if (!cur) return;
        cur.checked = false;
        $('state').textContent = 'Checking…'; $('state').className = '';
        const t = cur;
        checkTimer = setTimeout(() => runCheck(t), now ? 0 : 350);
    }

    async function runCheck(t) {
        const seq = ++checkSeq;
        const text = t.ta.value;
        let res;
        try { res = await window.pyEdit.check(text); } catch (e) { res = { problems: [], error: String(e) }; }
        if (seq !== checkSeq || text !== t.ta.value) return;     // the text changed meanwhile
        available = !(res && res.error && !(res.problems || []).length && /not found|Python/i.test(res.error));
        t.problems = (res && res.problems) || [];
        t.checked = true;
        if (t === cur) { showProblems(); queueRender(); }
    }

    // ------------------------------------------------------------------ editing helpers
    function insert(text) {
        ta.focus();
        if (!document.execCommand('insertText', false, text)) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    }

    // replace the lines touched by the selection with fn(lineText)
    function mapLines(fn) {
        const v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
        const s = v.lastIndexOf('\n', a - 1) + 1;
        let e = v.indexOf('\n', b > a && v[b - 1] === '\n' ? b - 1 : b);
        if (e < 0) e = v.length;
        const block = v.slice(s, e);
        const out = block.split('\n').map(fn).join('\n');
        ta.setSelectionRange(s, e);
        insert(out);
        ta.setSelectionRange(s, s + out.length);
    }

    function toggleComment() {
        const v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
        const s = v.lastIndexOf('\n', a - 1) + 1; let e = v.indexOf('\n', b); if (e < 0) e = v.length;
        const lines = v.slice(s, e).split('\n').filter((l) => l.trim());
        const all = lines.length && lines.every((l) => /^\s*#/.test(l));
        ta.focus();
        mapLines((l) => !l.trim() ? l : all ? l.replace(/^(\s*)# ?/, '$1') : l.replace(/^(\s*)/, '$1# '));
    }

    function onKeyDown(ev) {
        const ctrl = ev.ctrlKey || ev.metaKey;
        if (ctrl && !ev.shiftKey && ev.key.toLowerCase() === 's') { ev.preventDefault(); save(); return; }
        if (ctrl && ev.key === '/') { ev.preventDefault(); toggleComment(); return; }
        if (ev.key === 'Tab' && !ctrl) {
            ev.preventDefault();
            const multi = ta.value.slice(ta.selectionStart, ta.selectionEnd).includes('\n');
            if (ev.shiftKey) mapLines((l) => l.replace(/^( {1,4}|\t)/, ''));
            else if (multi) mapLines((l) => '    ' + l);
            else insert('    ');
            return;
        }
        if (ev.key === 'Enter' && !ctrl && !ev.shiftKey && !ev.altKey) {
            const v = ta.value, a = ta.selectionStart;
            const ls = v.lastIndexOf('\n', a - 1) + 1;
            const before = v.slice(ls, a);
            let indent = /^[ \t]*/.exec(before)[0];
            if (/:\s*(#.*)?$/.test(before) && !/^\s*#/.test(before)) indent += '    ';
            ev.preventDefault();
            insert('\n' + indent);
        }
    }

    function gotoLine(line, col) {
        const starts = lineStarts(ta.value);
        const li = Math.min(Math.max(line, 0), starts.length - 1);
        const pos = starts[li] + Math.max(col || 0, 0);
        ta.focus();
        ta.setSelectionRange(pos, pos);
        ta.scrollTop = Math.max(0, li * LH - ta.clientHeight / 2);
        syncScroll(); updatePos();
    }

    // ------------------------------------------------------------------ save and state
    function isDirty(t) { return t.ta.value !== t.savedText; }

    function updateDirty() {
        if (!cur) return;
        const d = isDirty(cur);
        cur.dirty = d;
        $('saveBtn').disabled = !d; $('saveBtn').classList.toggle('dirty', d);
        window.pyEdit.setDirty(cur.id, d);
        document.title = (d ? '● ' : '') + cur.name + ' — PyAMS Python Model';
        renderTabs();
    }

    async function saveTab(t) {
        if (!isDirty(t)) return true;
        const text = t.ta.value;
        const res = await window.pyEdit.save(t.id, text);
        if (res && res.ok) { t.savedText = text; if (t === cur) { $('msg').textContent = 'Saved'; setTimeout(() => { if ($('msg').textContent === 'Saved') $('msg').textContent = ''; }, 2500); } }
        else { $('msg').textContent = 'Cannot save: ' + ((res && res.error) || 'unknown error'); }
        if (t === cur) updateDirty(); else { t.dirty = isDirty(t); window.pyEdit.setDirty(t.id, t.dirty); renderTabs(); }
        return !!(res && res.ok);
    }

    function save() { return cur ? saveTab(cur) : Promise.resolve(false); }

    window.__pyedTexts = () => {
        const out = {};
        for (const t of tabs) if (isDirty(t)) out[t.id] = t.ta.value;
        return out;
    };

    // ------------------------------------------------------------------ find / replace / go to
    const findBar = $('findbar'), findIn = $('findIn'), replIn = $('replIn'), caseChk = $('caseChk');

    function matches() {
        const q = findIn.value;
        if (!q) return [];
        const hay = caseChk.checked ? ta.value : ta.value.toLowerCase();
        const nd = caseChk.checked ? q : q.toLowerCase();
        const out = [];
        for (let i = hay.indexOf(nd); i >= 0; i = hay.indexOf(nd, i + nd.length)) out.push(i);
        return out;
    }

    function showMatch(pos, len) {
        cur.findMark = { s: pos, e: pos + len };
        const li = ta.value.slice(0, pos).split('\n').length - 1;
        const top = li * LH;
        if (top < ta.scrollTop + 20 || top > ta.scrollTop + ta.clientHeight - 60) ta.scrollTop = Math.max(0, top - ta.clientHeight / 2);
        ta.setSelectionRange(pos, pos + len);
        syncScroll(); queueRender();
    }

    function findNext(dir) {
        if (!cur) return;
        const list = matches();
        $('fInfo').textContent = findIn.value ? (list.length ? list.length + ' found' : 'Not found') : '';
        if (!list.length) { cur.findMark = null; queueRender(); return; }
        const from = cur.findMark ? cur.findMark.s : ta.selectionStart;
        let pos;
        if (dir > 0) pos = list.find((p) => p > from - (cur.findMark ? 0 : 1)); else pos = [...list].reverse().find((p) => p < from);
        if (pos === undefined) pos = dir > 0 ? list[0] : list[list.length - 1];
        showMatch(pos, findIn.value.length);
    }

    function openFind(withReplace) {
        if (!cur) return;
        findBar.hidden = false;
        const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
        if (sel && !sel.includes('\n')) findIn.value = sel;
        cur.findMark = null;
        (withReplace ? replIn : findIn).focus();
        findIn.select();
        if (findIn.value) findNext(1);
    }

    function closeFind() { findBar.hidden = true; if (cur) cur.findMark = null; queueRender(); if (ta) ta.focus(); }

    function replaceOne() {
        const q = findIn.value;
        if (!q || !cur) return;
        const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
        const same = caseChk.checked ? sel === q : sel.toLowerCase() === q.toLowerCase();
        if (same && sel) { ta.focus(); insert(replIn.value); cur.findMark = null; }
        findNext(1);
    }

    function replaceAll() {
        const q = findIn.value;
        if (!q || !cur) return;
        const list = matches();
        if (!list.length) { $('fInfo').textContent = 'Not found'; return; }
        let out = '', last = 0;
        for (const p of list) { out += ta.value.slice(last, p) + replIn.value; last = p + q.length; }
        out += ta.value.slice(last);
        cur.findMark = null;
        ta.focus(); ta.select(); insert(out);
        $('fInfo').textContent = list.length + ' replaced';
    }

    findIn.addEventListener('input', () => { if (cur) cur.findMark = null; findNext(1); });
    caseChk.addEventListener('change', () => { if (cur) cur.findMark = null; findNext(1); });
    $('fNext').addEventListener('click', () => findNext(1));
    $('fPrev').addEventListener('click', () => findNext(-1));
    $('fRepl').addEventListener('click', replaceOne);
    $('fAll').addEventListener('click', replaceAll);
    $('fClose').addEventListener('click', closeFind);
    findBar.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') { ev.preventDefault(); closeFind(); }
        else if (ev.key === 'Enter') { ev.preventDefault(); if (ev.target === replIn) replaceOne(); else findNext(ev.shiftKey ? -1 : 1); }
    });

    function nextProblem() {
        if (!cur || !cur.problems.length) { $('msg').textContent = 'No problems'; return; }
        const c = curLine();
        const p = cur.problems.find((x) => x.line > c) || cur.problems[0];
        gotoLine(p.line - 1, p.col);
    }

    // ------------------------------------------------------------------ dialogs
    const modal = $('modal'), newForm = $('newForm'), gotoForm = $('gotoForm');
    let onModalCancel = null;
    function showDialog(form, cancelFn) { modal.hidden = false; newForm.hidden = form !== newForm; gotoForm.hidden = form !== gotoForm; onModalCancel = cancelFn || null; }
    function hideDialog() { modal.hidden = true; newForm.hidden = true; gotoForm.hidden = true; const f = onModalCancel; onModalCancel = null; return f; }
    function cancelDialog() { const f = hideDialog(); if (f) f(); if (ta) ta.focus(); }

    const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
    const PY_KEYWORDS = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);

    function openNewDialog(suggest) {
        $('nmErr').textContent = '';
        if (suggest) $('nmName').value = suggest;
        showDialog(newForm, () => window.pyEdit.cancelNew());
        $('nmName').focus(); $('nmName').select();
    }

    newForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const name = $('nmName').value.trim();
        if (!NAME_RE.test(name)) { $('nmErr').textContent = 'The name must start with a letter or _ and contain only letters, digits and _.'; return; }
        if (PY_KEYWORDS.has(name)) { $('nmErr').textContent = "'" + name + "' is a Python keyword."; return; }
        const type = (document.querySelector('input[name=nmType]:checked') || {}).value || 'analog';
        const res = await window.pyEdit.newModel(name, type, cur ? cur.id : 0);
        if (res && res.error) { $('nmErr').textContent = res.error; return; }
        if (res && res.ok) { onModalCancel = null; hideDialog(); }        // the file is opened in a new tab
    });
    $('nmCancel').addEventListener('click', cancelDialog);

    function openGotoDialog() {
        if (!cur) return;
        const n = ta.value.split('\n').length;
        $('gtRange').textContent = 'Line number (1 – ' + n + ')';
        $('gtLine').max = n; $('gtLine').value = curLine();
        showDialog(gotoForm);
        $('gtLine').focus(); $('gtLine').select();
    }
    gotoForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const n = parseInt($('gtLine').value, 10);
        hideDialog();
        if (n > 0) gotoLine(n - 1, 0); else if (ta) ta.focus();
    });
    $('gtCancel').addEventListener('click', cancelDialog);
    modal.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); cancelDialog(); } });

    // ------------------------------------------------------------------ tabs
    function renderTabs() {
        tabsEl.innerHTML = '';
        for (const t of tabs) {
            const el = document.createElement('div');
            el.className = 'tab' + (t === cur ? ' active' : '') + (t.dirty ? ' dirty' : '');
            el.title = t.file;
            const n = document.createElement('span'); n.className = 'tn'; n.textContent = t.name;
            const dot = document.createElement('span'); dot.className = 'td'; dot.textContent = '●';
            const x = document.createElement('span'); x.className = 'tx'; x.textContent = '✕'; x.title = 'Close (Ctrl+W)';
            const bad = t.problems.some((p) => p.severity === 'error');
            if (bad) el.classList.add('bad');
            el.append(n, dot, x);
            el.addEventListener('click', (ev) => { if (ev.target === x) closeTab(t); else activate(t); });
            el.addEventListener('mouseup', (ev) => { if (ev.button === 1) { ev.preventDefault(); closeTab(t); } });
            tabsEl.appendChild(el);
        }
        const act = tabsEl.querySelector('.tab.active');
        if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    function activate(t, line) {
        if (!t) return;
        if (cur && cur !== t) { cur.pane.classList.remove('active'); cur.scrollTop = ta.scrollTop; cur.sel = [ta.selectionStart, ta.selectionEnd]; }
        cur = t; ta = t.ta; hl = t.hl; gutter = t.gutter;
        t.pane.classList.add('active');
        $('fname').textContent = t.name; $('fpath').textContent = t.file; $('badge').hidden = !t.library;
        const d = isDirty(t);
        $('saveBtn').disabled = !d; $('saveBtn').classList.toggle('dirty', d);
        document.title = (d ? '● ' : '') + t.name + ' — PyAMS Python Model';
        $('msg').textContent = '';
        if (!findBar.hidden) { t.findMark = null; findNext(1); }
        if (!t.checked) scheduleCheck(true);
        render();
        showProblems();
        if (typeof line === 'number') gotoLine(line, 0);
        else { ta.scrollTop = t.scrollTop || 0; if (t.sel) ta.setSelectionRange(t.sel[0], t.sel[1]); ta.focus(); syncScroll(); updatePos(); }
        renderTabs();
    }

    function createTab(info) {
        const pane = document.createElement('div'); pane.className = 'pane';
        const g = document.createElement('div'); g.className = 'gutter'; g.setAttribute('aria-hidden', 'true');
        const sc = document.createElement('div'); sc.className = 'scroller';
        const h = document.createElement('pre'); h.className = 'hl'; h.setAttribute('aria-hidden', 'true');
        const x = document.createElement('textarea'); x.className = 'ta'; x.spellcheck = false; x.wrap = 'off';
        x.setAttribute('autocomplete', 'off'); x.setAttribute('autocapitalize', 'off');
        sc.append(h, x); pane.append(g, sc); wrap.appendChild(pane);
        x.value = info.text;
        const t = { id: info.id, name: info.name, file: info.file, library: !!info.library, pane, gutter: g, hl: h, ta: x,
            savedText: info.text, problems: [], findMark: null, checked: false, dirty: false, scrollTop: 0, sel: null };
        x.addEventListener('input', () => { if (cur !== t) return; updateDirty(); queueRender(); scheduleCheck(false); updatePos(); });
        x.addEventListener('keydown', onKeyDown);
        x.addEventListener('scroll', () => { if (cur === t) syncScroll(); });
        x.addEventListener('keyup', () => { if (cur === t) updatePos(); });
        x.addEventListener('click', () => { if (cur === t) updatePos(); });
        x.addEventListener('select', () => { if (cur === t) updatePos(); });
        x.addEventListener('contextmenu', (ev) => { ev.preventDefault(); window.pyEdit.contextMenu(); });
        tabs.push(t);
        return t;
    }

    async function addTab(id, line) {
        const exist = tabs.find((t) => t.id === id);
        if (exist) { activate(exist, line); return; }
        const info = await window.pyEdit.getInfo(id);
        if (!info) return;
        if (info.error) $('msg').textContent = 'Cannot read the file: ' + info.error;
        const t = createTab({ id, name: info.name, file: info.file, text: info.text, library: info.library });
        activate(t, typeof line === 'number' ? line : (info.line || 0));
    }

    async function closeTab(t) {
        if (!t) return;
        if (isDirty(t)) {
            const r = await window.pyEdit.confirmClose(t.name);
            if (r === 'cancel') return;
            if (r === 'save' && !(await saveTab(t))) return;
        }
        const i = tabs.indexOf(t);
        tabs.splice(i, 1);
        t.pane.remove();
        window.pyEdit.closeTab(t.id);
        if (cur === t) {
            cur = null; ta = hl = gutter = null;
            if (tabs.length) activate(tabs[Math.min(i, tabs.length - 1)]);
        }
        renderTabs();
    }

    function nextTab(dir) {
        if (tabs.length < 2) return;
        activate(tabs[(tabs.indexOf(cur) + dir + tabs.length) % tabs.length]);
    }

    // ------------------------------------------------------------------ the commands of the menus and the keys
    async function saveAs() {
        if (!cur) return;
        const t = cur;
        const res = await window.pyEdit.saveAs(t.id, t.ta.value);
        if (res && res.ok) {
            t.savedText = t.ta.value; t.name = res.name; t.file = res.file; t.library = false;
            $('fname').textContent = res.name; $('fpath').textContent = res.file; $('badge').hidden = true;
            $('msg').textContent = 'Saved'; updateDirty();
        } else if (res && res.error) $('msg').textContent = 'Cannot save: ' + res.error;
    }

    function run(name) {
        switch (name) {
            case 'save': save(); break;
            case 'saveAs': saveAs(); break;
            case 'new': openNewDialog(''); break;
            case 'open': window.pyEdit.openFile(cur ? cur.id : 0); break;
            case 'closeTab': closeTab(cur); break;
            case 'nextTab': nextTab(1); break;
            case 'prevTab': nextTab(-1); break;
            case 'find': openFind(false); break;
            case 'replace': openFind(true); break;
            case 'goto': openGotoDialog(); break;
            case 'nextProblem': nextProblem(); break;
            case 'comment': if (cur) toggleComment(); break;
        }
    }

    document.addEventListener('keydown', (ev) => {
        const ctrl = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase();
        if (!modal.hidden) return;
        let cmd = null;
        if (ctrl && !ev.shiftKey && k === 'f') cmd = 'find';
        else if (ctrl && k === 'h') cmd = 'replace';
        else if (ctrl && k === 'g') cmd = 'goto';
        else if (ctrl && !ev.shiftKey && k === 'n') cmd = 'new';
        else if (ctrl && !ev.shiftKey && k === 'o') cmd = 'open';
        else if (ctrl && k === 'w') cmd = 'closeTab';
        else if (ctrl && ev.key === 'Tab') cmd = ev.shiftKey ? 'prevTab' : 'nextTab';
        else if (ctrl && ev.shiftKey && k === 's') cmd = 'saveAs';
        else if (ctrl && !ev.shiftKey && k === 's' && ev.target !== ta) cmd = 'save';
        else if (ev.key === 'F8') cmd = 'nextProblem';
        if (cmd) { ev.preventDefault(); run(cmd); }
    });
    $('saveBtn').addEventListener('click', save);

    (async function start() {
        window.pyEdit.onTabAdded((id, line) => addTab(id, line));
        window.pyEdit.onNewRequest((suggest) => openNewDialog(suggest));
        window.pyEdit.onCommand(run);
        const state = await window.pyEdit.getTabs();
        for (const t of state.tabs) await addTab(t.id, state.activeId === t.id ? undefined : null);
        const act = tabs.find((t) => t.id === state.activeId);
        if (act) activate(act);
        if (state.newRequest) openNewDialog(state.newRequest.suggest);
    })();
})();
