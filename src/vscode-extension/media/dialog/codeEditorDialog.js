/*
#--------------------------------------------------------------------------------------------------
Name:        codeEditorDialog.js
Author:      d.fathi
Created:     09/09/2026
Modified:    10/09/2026 - VSCode theme alignment + text alignment fix
Copyright:   (c) PyAMS 2026
Licence:     free
#---------------------------------------------------------------------------------------------------
Description: Dialog for editing single code file (HTML/CSS) with syntax highlighting
#---------------------------------------------------------------------------------------------------
Changelog:
  v2.0 - 10/09/2026
    - Fixed text misalignment during typing (textarea vs highlight layer)
    - Aligned theme with VSCode Dark+ using CSS variables
    - Improved syntax highlighting regex (proper order, no overlap)
    - Better scrollbar handling
    - Enhanced line numbers (active line highlight)
#---------------------------------------------------------------------------------------------------
*/

//------------------Class for Code Editor Dialog (Single File)--------------------------------//
function fCodeEditorDialog(self) {
    var selfDialog = this;
    selfDialog.drawing = self;
    selfDialog.isVisible = false;
    selfDialog.onSubmit = null;
    selfDialog.onCancel = null;

    // State
    selfDialog.codeContent = '';
    selfDialog.language = 'html';
    selfDialog.isLoading = false;
    selfDialog.currentLine = 1;

    // Drag state
    var isDragging = false;
    var dragStartX = 0, dragStartY = 0;
    var dialogStartX = 0, dialogStartY = 0;

    // DOM refs
    var codeEditor, lineNumbers, highlightLayer, dialogEl;

    // Inject CSS - Aligned with VSCode Dark+ theme
    this.injectCSS = function() {
        var css = `
/* ===== Code Editor Dialog (VSCode Aligned) ===== */
#codeEditorDialog {
    position: fixed;
    top: 50px;
    left: 50%;
    transform: translateX(-50%);
    width: 700px;
    max-width: 95vw;
    height: 500px;
    max-height: 85vh;
    background: var(--vscode-editorWidget-background, #1e1e1e);
    border: 1px solid var(--vscode-editorWidget-border, #454545);
    border-radius: 6px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
    z-index: 3000;
    display: none;
    font-family: var(--vscode-font-family, 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif);
    font-size: 13px;
    color: var(--vscode-editor-foreground, #d4d4d4);
    flex-direction: column;
    overflow: hidden;
}
#codeEditorDialog.visible { display: flex; }

#codeEditorDialogOverlay {
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 2999;
    display: none;
}
#codeEditorDialogOverlay.visible { display: block; }

/* Header - VSCode style */
#codeEditorDialogHeader {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    border-bottom: 1px solid var(--vscode-panel-border, #2b2b2b);
    background: var(--vscode-titleBar-activeBackground, #3c3c3c);
    cursor: move;
    user-select: none;
    flex-shrink: 0;
}
#codeEditorDialogTitle {
    font-size: 13px;
    font-weight: 400;
    color: var(--vscode-titleBar-activeForeground, #cccccc);
    display: flex;
    align-items: center;
    gap: 8px;
}
#codeEditorLangBadge {
    font-size: 10px;
    padding: 2px 8px;
    border-radius: 10px;
    background: #007acc;
    color: #ffffff;
    text-transform: uppercase;
    font-weight: 600;
    letter-spacing: 0.5px;
}
#codeEditorDialogClose {
    background: transparent;
    border: none;
    font-size: 18px;
    cursor: pointer;
    color: var(--vscode-titleBar-activeForeground, #cccccc);
    padding: 2px 6px;
    line-height: 1;
    border-radius: 3px;
    transition: background 0.1s;
}
#codeEditorDialogClose:hover {
    background: var(--vscode-toolbar-hoverBackground, rgba(255, 255, 255, 0.1));
    color: #ffffff;
}


/* ===== HTML helpers: snippet bar + live preview ===== */
#codeEditorDialog.ced-html { width: 1180px; height: 640px; }
.ced-snippets {
    display: none; flex-wrap: wrap; gap: 4px; padding: 5px 8px; flex-shrink: 0;
    background: var(--vscode-editorWidget-background, #252526);
    border-bottom: 1px solid var(--vscode-panel-border, #2b2b2b);
}
#codeEditorDialog.ced-html .ced-snippets { display: flex; }
.ced-snip {
    padding: 2px 8px; font-size: 11px; cursor: pointer; border-radius: 3px;
    border: 1px solid var(--vscode-button-border, transparent);
    background: var(--vscode-button-secondaryBackground, #3a3d41);
    color: var(--vscode-button-secondaryForeground, #ccc);
}
.ced-snip:hover { background: var(--vscode-button-secondaryHoverBackground, #45494e); }
.ced-main { flex: 1; display: flex; min-height: 0; overflow: hidden; }
.ced-main .ced-editor-container { min-width: 0; }
.ced-preview-pane {
    display: none; flex: 1; min-width: 0; flex-direction: column;
    border-left: 1px solid var(--vscode-editorGroup-border, #444);
}
#codeEditorDialog.ced-html .ced-preview-pane { display: flex; }
.ced-preview-title {
    font-size: 11px; padding: 3px 10px; opacity: 0.75; flex-shrink: 0;
    border-bottom: 1px solid var(--vscode-panel-border, #2b2b2b);
}
#cedPreview { flex: 1; overflow: auto; padding: 8px; background: var(--vscode-editor-background, #1e1e1e); }
#cedPreview .ch { max-width: none; margin: 0; }

/* Editor Container */
.ced-editor-container {
    flex: 1;
    display: flex;
    overflow: hidden;
    position: relative;
    background: var(--vscode-editor-background, #1e1e1e);
}

/* Line Numbers - VSCode style */
.ced-line-numbers {
    width: 50px;
    background: var(--vscode-editor-background, #1e1e1e);
    border-right: 1px solid var(--vscode-editorGroup-border, #444444);
    padding: 10px 0 20px 0;   /* bottom: 10px + the 10px horizontal scrollbar of the textarea */
    text-align: right;
    font-size: 13px;
    line-height: 20px;
    color: var(--vscode-editorLineNumber-foreground, #858585);
    overflow: hidden;
    flex-shrink: 0;
    user-select: none;
    font-family: 'Consolas', 'Courier New', monospace;
    box-sizing: border-box;
}
.ced-line-numbers span {
    display: block;
    padding-right: 12px;
    height: 20px;
    font-size: 13px;
    line-height: 20px;
}
.ced-line-numbers span.current {
    color: var(--vscode-editorLineNumber-activeForeground, #c6c6c6);
    font-weight: 600;
}

/* Editor Wrapper - Critical for alignment */
.ced-editor-wrapper {
    flex: 1;
    position: relative;
    overflow: hidden;
    background: var(--vscode-editor-background, #1e1e1e);
}

/* SHARED STYLES - Must be IDENTICAL for textarea and pre */
.ced-editor-textarea,
.ced-highlight-layer {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    padding: 10px 12px;
    margin: 0;
    border: 0;
    box-sizing: border-box;
    
    /* Identical font properties - CRITICAL */
    font-family: 'Consolas', 'Courier New', monospace;
    font-size: 13px;
    font-weight: 400;
    font-style: normal;
    font-variant: normal;
    font-stretch: normal;
    line-height: 20px;
    letter-spacing: normal;
    word-spacing: normal;
    text-indent: 0;
    text-rendering: auto;
    text-align: start;
    text-transform: none;
    
    /* Identical whitespace handling */
    white-space: pre;            /* no wrapping, so line numbers always match the lines */
    word-wrap: normal;
    overflow-wrap: normal;
    tab-size: 4;
    -moz-tab-size: 4;
    
    overflow: auto;
}

/* Highlight Layer - UNDER the textarea */
.ced-highlight-layer {
    pointer-events: none;
    z-index: 1;
    color: var(--vscode-editor-foreground, #d4d4d4);
    background: transparent;
    /* Hide scrollbar on pre - only textarea has one */
    scrollbar-width: none;
    -ms-overflow-style: none;
    overflow: auto;
    /* the textarea has a 10px horizontal scrollbar that this layer has not: add its height, so both
       can scroll to the same last line (otherwise the lines drift apart at the bottom) */
    padding-bottom: 20px;
}
.ced-highlight-layer::-webkit-scrollbar {
    width: 0;
    height: 0;
    display: none;
}
.ced-highlight-layer * {
    background: transparent !important;
}

/* Textarea - ON TOP of pre, transparent text (caret visible) */
.ced-editor-textarea {
    background: transparent;
    color: transparent;
    caret-color: #000;   /* set from the text colour by updateHighlighting(), so it shows on light and dark themes */
    z-index: 2;
    resize: none;
    outline: none;
    -webkit-text-fill-color: transparent;
    text-fill-color: transparent;
    /* Match highlight layer scrollbar */
    scrollbar-width: thin;
    scrollbar-color: var(--vscode-scrollbarSlider-background, rgba(121, 121, 121, 0.4)) transparent;
}
.ced-editor-textarea::selection {
    background: var(--vscode-editor-selectionBackground, rgba(38, 79, 120, 0.6));
}
.ced-editor-textarea::-webkit-scrollbar {
    width: 10px;
    height: 10px;
}
.ced-editor-textarea::-webkit-scrollbar-track {
    background: transparent;
}
.ced-editor-textarea::-webkit-scrollbar-thumb {
    background: var(--vscode-scrollbarSlider-background, rgba(121, 121, 121, 0.4));
    border-radius: 5px;
}
.ced-editor-textarea::-webkit-scrollbar-thumb:hover {
    background: var(--vscode-scrollbarSlider-hoverBackground, rgba(100, 100, 100, 0.7));
}

/* Active line highlight */
.ced-active-line {
    background: var(--vscode-editor-lineHighlightBackground, rgba(255, 255, 255, 0.04));
    display: block;
}

/* Syntax Highlighting Colors - vivid, dark theme (default) */
.tok-tag { color: #4fc1ff; font-weight: 600; }
.tok-attr { color: #ffd166; }
.tok-string { color: #7ee787; }
.tok-comment { color: #7f8c8d; font-style: italic; }
.tok-keyword { color: #ff79c6; font-weight: 600; }
.tok-property { color: #8be9fd; }
.tok-value { color: #ffb86c; }
.tok-selector { color: #f1fa8c; font-weight: 600; }
.tok-punctuation { color: #a0a8b8; }
.tok-important { color: #ff5555; font-weight: bold; }
.tok-number { color: #bd93f9; }
/* light theme (chosen automatically from the editor background) */
.ced-light .tok-tag { color: #0b57d0; font-weight: 600; }
.ced-light .tok-attr { color: #b45309; }
.ced-light .tok-string { color: #0f8a3c; }
.ced-light .tok-comment { color: #8a8f98; font-style: italic; }
.ced-light .tok-keyword { color: #a21caf; font-weight: 600; }
.ced-light .tok-property { color: #0e7490; }
.ced-light .tok-value { color: #c2410c; }
.ced-light .tok-selector { color: #be185d; font-weight: 600; }
.ced-light .tok-punctuation { color: #8b7355; }
.ced-light .tok-important { color: #dc2626; font-weight: bold; }
.ced-light .tok-number { color: #7c3aed; }

/* ===== Status Bar (VSCode Aligned) ===== */
.ced-buttons-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: var(--vscode-statusBar-background, #007acc);
    border-top: 1px solid var(--vscode-statusBar-border, #007acc);
    flex-shrink: 0;
    gap: 12px;
    min-height: 22px;
}

/* Status text on the left */
.ced-status {
    font-size: 12px;
    color: var(--vscode-statusBar-foreground, #ffffff);
    font-family: var(--vscode-font-family, 'Segoe UI', sans-serif);
    font-weight: 400;
    letter-spacing: 0.3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ced-status.modified {
    color: var(--vscode-statusBar-foreground, #ffffff);
    font-style: italic;
}

/* Keep buttons as requested */
.ced-btn-group { 
    display: flex; 
    gap: 8px;
    flex-shrink: 0;
}

.ced-btn {
    padding: 4px 12px;
    border: 1px solid var(--vscode-button-border, #3a3a3a);
    border-radius: 2px;
    font-size: 12px;
    cursor: pointer;
    background: var(--vscode-button-background, #3a3a3a);
    color: var(--vscode-button-foreground, #dddddd);
    font-weight: 400;
    transition: background 0.15s;
    font-family: var(--vscode-font-family, 'Segoe UI', sans-serif);
}

.ced-btn:hover:not(:disabled) { 
    background: var(--vscode-button-hoverBackground, #4a4a4a); 
}

.ced-btn-primary {
    background: var(--vscode-button-background, #0e639c);
    border-color: var(--vscode-button-border, #0e639c);
    color: var(--vscode-button-foreground, #ffffff);
}

.ced-btn-primary:hover:not(:disabled) { 
    background: var(--vscode-button-hoverBackground, #1177bb); 
}

.ced-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
`;
        var head = document.head || document.getElementsByTagName('head')[0];
        var style = document.createElement('style');
        head.appendChild(style);
        style.type = 'text/css';
        if (style.styleSheet) {
            style.styleSheet.cssText = css;
        } else {
            style.appendChild(document.createTextNode(css));
        }
    };

    // Inject HTML
    this.injectHTML = function() {
        var dialogHTML = `
        <div id="codeEditorDialogOverlay"></div>
        <div id="codeEditorDialog">
            <div id="codeEditorDialogHeader">
                <span id="codeEditorDialogTitle">
                    Code Editor
                    <span id="codeEditorLangBadge">HTML</span>
                </span>
                <button id="codeEditorDialogClose" title="Close (Esc)">×</button>
            </div>
            <div class="ced-snippets" id="cedSnippets"></div>
            <div class="ced-main">
                <div class="ced-editor-container">
                    <div class="ced-line-numbers" id="cedLineNumbers"></div>
                    <div class="ced-editor-wrapper">
                        <pre class="ced-highlight-layer" id="cedHighlight"></pre>
                        <textarea class="ced-editor-textarea" id="cedCodeEditor" spellcheck="false" wrap="off" 
                            autocorrect="off" autocapitalize="off" 
                            placeholder="<!-- Enter code here -->"></textarea>
                    </div>
                </div>
                <div class="ced-preview-pane">
                    <div class="ced-preview-title">Preview</div>
                    <div id="cedPreview"></div>
                </div>
            </div>
            <div class="ced-buttons-bar">
                <span class="ced-status" id="cedStatus">Ready</span>
                <div class="ced-btn-group">
                    <button class="ced-btn" id="cedBtnCancel">Cancel</button>
                    <button class="ced-btn ced-btn-primary" id="cedBtnOk">Apply</button>
                </div>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML('beforeend', dialogHTML);
    };

    // Cache DOM refs
    this.cacheDOM = function() {
        codeEditor = document.getElementById('cedCodeEditor');
        lineNumbers = document.getElementById('cedLineNumbers');
        highlightLayer = document.getElementById('cedHighlight');
        dialogEl = document.getElementById('codeEditorDialog');
    };

    this.toggle = function() { selfDialog.isVisible ? selfDialog.hide() : selfDialog.show(); };
    
    this.show = function() {
        var dialog = document.getElementById('codeEditorDialog');
        var overlay = document.getElementById('codeEditorDialogOverlay');
        if (dialog) {
            dialog.classList.add('visible');
            if (overlay) overlay.classList.add('visible');
            selfDialog.isVisible = true;
            selfDialog.bindKeyEvents();
            setTimeout(function() {
                if (codeEditor) codeEditor.focus();
            }, 50);
        }
    };
    
    this.hide = function() {
        var dialog = document.getElementById('codeEditorDialog');
        var overlay = document.getElementById('codeEditorDialogOverlay');
        if (dialog) {
            dialog.classList.remove('visible');
            if (overlay) overlay.classList.remove('visible');
            selfDialog.isVisible = false;
            selfDialog.unbindKeyEvents();
        }
    };
    
    this.bindKeyEvents = function() { document.addEventListener('keydown', selfDialog.keyHandler); };
    this.unbindKeyEvents = function() { document.removeEventListener('keydown', selfDialog.keyHandler); };
    
    this.keyHandler = function(e) { 
        if (e.key === 'Escape') { 
            e.preventDefault(); 
            selfDialog.cancelDialog();
            return false; 
        } 
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            selfDialog.submitResult();
        }
    };
    
    this.setCallbacks = function(onSubmit, onCancel) { 
        selfDialog.onSubmit = onSubmit || null; 
        selfDialog.onCancel = onCancel || null; 
    };

    // Initialize with content
    this.initData = function(code, language) {
        selfDialog.codeContent = code || '';
        selfDialog.language = (language || 'html').toLowerCase();
        
        // Update badge
        var badge = document.getElementById('codeEditorLangBadge');
        if (badge) {
            badge.textContent = selfDialog.language.toUpperCase();
            badge.style.background = selfDialog.language === 'css' ? '#264de4' : '#e34c26';
        }
        
        // Update placeholder
        if (codeEditor) {
            codeEditor.placeholder = selfDialog.language === 'css' 
                ? '/* Enter CSS code here */' 
                : '<!-- Enter HTML code here -->';
            codeEditor.value = selfDialog.codeContent;
        }
        
        if (dialogEl) dialogEl.classList.toggle('ced-html', selfDialog.language === 'html');
        selfDialog.updateLineNumbers();
        selfDialog.updateHighlighting();
        selfDialog.updatePreview();
        selfDialog.updateStatus('Ready');
    };

    // Improved syntax highlighting with proper regex order
    // One pass tokenizer (a token is never re-scanned, so the markup of a span can not be coloured again).
    this.highlightCode = function(code, lang) {
        if (!code) return '';
        function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
        function sp(cls, t) { return '<span class="tok-' + cls + '">' + esc(t) + '</span>'; }
        var out = '', m;

        if (lang === 'css') {
            var re = /\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|!\s*important|@[\w-]+|#[\w-]+|-?(?:\d*\.\d+|\d+)(?:[a-z%]+)?|-?[a-z_][\w-]*|[{};:(),]|\s+|[\s\S]/gi;
            var depth = 0, kind = 'sel', inValue = false, atStart = true;
            // what starts here: a declaration (up to ; or }) or a selector / at-rule (up to {)
            function kindAt(pos) {
                var i = pos, q = null;
                for (; i < code.length; i++) {
                    var c = code[i];
                    if (q) { if (c === q) q = null; continue; }
                    if (c === '"' || c === "'") { q = c; continue; }
                    if (c === '{') return 'sel';
                    if (c === ';' || c === '}') return 'decl';
                }
                return 'decl';
            }
            while ((m = re.exec(code)) !== null) {
                var t = m[0], c0 = t[0];
                if (c0 === '/' && t[1] === '*') { out += sp('comment', t); continue; }
                if (/^\s+$/.test(t)) { out += t; continue; }
                if (atStart && /[\w.#@\-*:\[>+~]/.test(c0) && !/^[{};]/.test(t)) {
                    kind = depth === 0 ? 'sel' : kindAt(m.index);
                    atStart = false; inValue = false;
                }
                if (t === '{') { out += sp('punctuation', t); depth++; atStart = true; inValue = false; continue; }
                if (t === '}') { out += sp('punctuation', t); depth = Math.max(0, depth - 1); atStart = true; inValue = false; continue; }
                if (t === ';') { out += sp('punctuation', t); atStart = true; inValue = false; continue; }
                if (t === ':' && kind === 'decl' && !inValue) { out += sp('punctuation', t); inValue = true; continue; }
                if (c0 === '"' || c0 === "'") { out += sp('string', t); continue; }
                if (/^!/.test(t)) { out += sp('important', t); continue; }
                if (c0 === '@') { out += sp('keyword', t); continue; }
                if (kind === 'sel') {
                    if (/^[\w.#-]/.test(c0) && !/^\d/.test(c0) || c0 === '#') out += sp('selector', t);
                    else out += sp('punctuation', t);
                    continue;
                }
                // declaration
                if (!inValue) { out += /^[a-z_-]/i.test(c0) ? sp('property', t) : esc(t); continue; }
                if (c0 === '#' || /^-?(?:\d|\.\d)/.test(t)) { out += sp('number', t); continue; }
                if (/^-?[a-z_]/i.test(t)) {
                    var nx = code.charAt(re.lastIndex);
                    out += sp(nx === '(' ? 'keyword' : 'value', t); continue;
                }
                out += /^[(),]$/.test(t) ? sp('punctuation', t) : esc(t);
            }
            return out;
        }

        // html
        var reH = /<!--[\s\S]*?(?:-->|$)|<![a-z][^>]*>?|<\/?[a-z][^>]*>?|&[#\w]+;?/gi, last = 0;
        while ((m = reH.exec(code)) !== null) {
            out += esc(code.slice(last, m.index));
            last = reH.lastIndex;
            var tk = m[0];
            if (tk[0] === '&') { out += sp('keyword', tk); continue; }
            if (tk.indexOf('<!') === 0) { out += sp('comment', tk); continue; }
            var tm = /^(<\/?)([a-z][\w:-]*)([\s\S]*?)(\/?>?)$/i.exec(tk);
            if (!tm) { out += esc(tk); continue; }
            out += sp('punctuation', tm[1]) + sp('tag', tm[2]);
            var rest = tm[3], reA = /([^\s=\/"'<>]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s"'=<>`]+)?|\s+|[\s\S]/g, am;
            while ((am = reA.exec(rest)) !== null) {
                if (am[1]) {
                    out += sp('attr', am[1]);
                    if (am[2]) out += sp('punctuation', am[2]);
                    if (am[3]) out += sp('string', am[3]);
                } else out += esc(am[0]);
            }
            if (tm[4]) out += sp('punctuation', tm[4]);
        }
        out += esc(code.slice(last));
        return out;
    };

    this.updateHighlighting = function() {
        if (!highlightLayer || !codeEditor) return;
        var code = codeEditor.value;
        // Add trailing newline to match textarea behavior
        var highlighted = selfDialog.highlightCode(code, selfDialog.language);
        highlightLayer.innerHTML = highlighted + '\n';
        try {   // light or dark theme: pick the token palette from the brightness of the editor background
            var m = getComputedStyle(highlightLayer.parentNode).backgroundColor.match(/[\d.]+/g) || [];
            var lum = m.length >= 3 ? (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) : 0;
            highlightLayer.classList.toggle('ced-light', lum > 140);
        } catch (e) {}
        try { codeEditor.style.caretColor = getComputedStyle(highlightLayer).color; } catch (e) {}
    };

    this.updateLineNumbers = function() {
        if (!codeEditor || !lineNumbers) return;
        var lines = codeEditor.value.split('\n');
        var cursorPos = codeEditor.selectionStart;
        var textBefore = codeEditor.value.substring(0, cursorPos);
        var currentLineNum = textBefore.split('\n').length;
        
        lineNumbers.innerHTML = '';
        lines.forEach(function(_, i) {
            var span = document.createElement('span');
            span.textContent = i + 1;
            if (i + 1 === currentLineNum) {
                span.classList.add('current');
            }
            lineNumbers.appendChild(span);
        });
        
        selfDialog.currentLine = currentLineNum;
    };

    this.updateStatus = function(msg, type) {
        var status = document.getElementById('cedStatus');
        if (status) {
            status.textContent = msg;
            status.classList.remove('modified');
            if (type === 'modified') status.classList.add('modified');
        }
    };

    // ---- HTML helpers: snippets, live preview, indentation --------------------------------
    // Ready-made blocks that use the classes defined in HTMLcode.css
    var SNIPPETS = [
        { label: 'H1',      title: 'Title',          html: '<h1>%</h1>' },
        { label: 'H2',      title: 'Section title',  html: '<h2>%</h2>' },
        { label: 'P',       title: 'Paragraph',      html: '<p>%</p>' },
        { label: 'List',    title: 'Bullet list',    html: '<ul>\n    <li>%</li>\n    <li></li>\n</ul>' },
        { label: 'B',       title: 'Bold',           wrap: ['<strong>', '</strong>'] },
        { label: 'I',       title: 'Italic',         wrap: ['<em>', '</em>'] },
        { label: 'Link',    title: 'Link',           wrap: ['<a href="https://">', '</a>'] },
        { label: 'HR',      title: 'Separator line', html: '<hr>' },
        { label: '$x$',    title: 'Math formula inside a line  ( $ ... $ )', wrap: ['$', '$'] },
        { label: '$$x$$',  title: 'Math formula on its own line  ( $$ ... $$ )', html: '$$ % $$' },
        { label: 'x/y',    title: 'Fraction \\frac{a}{b}', wrap: ['\\frac{', '}{}'] },
        { label: 'Card',    title: 'Card',           html: '<div class="ch-card">\n    <h2>%</h2>\n    <p></p>\n</div>' },
        { label: 'Formula', title: 'Formula box',    html: '<div class="ch-formula">%</div>' },
        { label: '2 cols',  title: 'Two columns (blue / red)',
          html: '<div class="ch-grid">\n    <div class="ch-col blue">\n        <h3>%</h3>\n        <ul><li></li></ul>\n    </div>\n    <div class="ch-col red">\n        <h3></h3>\n        <ul><li></li></ul>\n    </div>\n</div>' }
    ];

    // insert text at the cursor; "%" marks where the cursor goes (the selection replaces it)
    this.insertSnippet = function(sn) {
        if (!codeEditor) return;
        var start = codeEditor.selectionStart, end = codeEditor.selectionEnd;
        var sel = codeEditor.value.substring(start, end);
        var text, caret;
        // continue lines of the snippet at the indentation of the current line
        var lineStart = codeEditor.value.lastIndexOf('\n', start - 1) + 1;
        var indent = /^[ \t]*/.exec(codeEditor.value.substring(lineStart, start))[0];
        if (sn.wrap) {
            text = sn.wrap[0] + sel + sn.wrap[1];
            caret = sel ? start + text.length : start + sn.wrap[0].length;
        } else {
            var body = sn.html.replace(/\n/g, '\n' + indent);
            var at = body.indexOf('%');
            text = body.replace('%', function() { return sel; });
            caret = start + at + sel.length;
        }
        codeEditor.focus();
        codeEditor.setRangeText(text, start, end, 'end');
        codeEditor.selectionStart = codeEditor.selectionEnd = caret;
        selfDialog.refreshAll();
    };

    this.buildSnippetBar = function() {
        var bar = document.getElementById('cedSnippets');
        if (!bar) return;
        SNIPPETS.forEach(function(sn) {
            var b = document.createElement('button');
            b.className = 'ced-snip';
            b.textContent = sn.label;
            b.title = sn.title;
            b.addEventListener('mousedown', function(e) { e.preventDefault(); });   // keep the cursor in the editor
            b.addEventListener('click', function() { selfDialog.insertSnippet(sn); });
            bar.appendChild(b);
        });
    };

    var previewTimer = null;
    this.updatePreview = function() {
        var pv = document.getElementById('cedPreview');
        if (!pv || !codeEditor || selfDialog.language !== 'html') return;
        // scripts are never run in the preview
        pv.innerHTML = codeEditor.value.replace(/<script[\s\S]*?<\/script>/gi, '');
        if (typeof renderMath === 'function') renderMath(pv);
    };
    this.schedulePreview = function() {
        clearTimeout(previewTimer);
        previewTimer = setTimeout(selfDialog.updatePreview, 120);
    };

    this.refreshAll = function() {
        selfDialog.updateLineNumbers();
        selfDialog.updateHighlighting();
        selfDialog.schedulePreview();
        selfDialog.updateStatus('Modified - Lines: ' + codeEditor.value.split('\n').length, 'modified');
    };

    // Tab / Shift+Tab on one or several lines, Enter keeps the indentation of the line
    this.handleEditKey = function(e) {
        var ta = codeEditor, v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
        if (e.key === 'Tab') {
            e.preventDefault();
            var ls = v.lastIndexOf('\n', a - 1) + 1;
            if (a === b && !e.shiftKey) { ta.setRangeText('    ', a, b, 'end'); }
            else {
                var block = v.substring(ls, b);
                var lines = block.split('\n');
                var out = lines.map(function(l) {
                    return e.shiftKey ? l.replace(/^( {1,4}|\t)/, '') : '    ' + l;
                });
                var res = out.join('\n');
                ta.setRangeText(res, ls, b, 'select');
                ta.selectionStart = ls; ta.selectionEnd = ls + res.length;
            }
            selfDialog.refreshAll();
        } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && a === b) {
            var ls2 = v.lastIndexOf('\n', a - 1) + 1;
            var indent = /^[ \t]*/.exec(v.substring(ls2, a))[0];
            // an opening tag followed directly by its closing tag: <div>|</div>  -> split on three lines
            var between = /<[a-z][^>\/]*>$/i.test(v.substring(0, a)) && /^<\//.test(v.substring(a));
            e.preventDefault();
            if (between) {
                var ins = '\n' + indent + '    \n' + indent;
                ta.setRangeText(ins, a, a, 'end');
                ta.selectionStart = ta.selectionEnd = a + 1 + indent.length + 4;
            } else {
                ta.setRangeText('\n' + indent, a, a, 'end');
            }
            selfDialog.refreshAll();
        }
    };

    // Submit result
    this.submitResult = function() {
        var result = codeEditor ? codeEditor.value : '';
        var submitCallback = selfDialog.onSubmit;
        selfDialog.hide();
        if (typeof submitCallback === 'function') submitCallback(result);
        return result;
    };

    this.cancelDialog = function() {
        var cancelCallback = selfDialog.onCancel;
        selfDialog.hide();
        if (typeof cancelCallback === 'function') cancelCallback();
        return null;
    };

    // Synchronize scroll between textarea, highlight layer, and line numbers
    this.syncScroll = function() {
        if (codeEditor && lineNumbers) {
            lineNumbers.scrollTop = codeEditor.scrollTop;
        }
        if (codeEditor && highlightLayer) {
            highlightLayer.scrollTop = codeEditor.scrollTop;
            highlightLayer.scrollLeft = codeEditor.scrollLeft;
        }
    };

    // Initialize events
    this.init = function() {
        selfDialog.cacheDOM();
        var dialog = document.getElementById('codeEditorDialog');
        var header = document.getElementById('codeEditorDialogHeader');
        var closeBtn = document.getElementById('codeEditorDialogClose');
        var overlay = document.getElementById('codeEditorDialogOverlay');
        var btnCancel = document.getElementById('cedBtnCancel');
        var btnOk = document.getElementById('cedBtnOk');

        if (closeBtn) closeBtn.addEventListener('click', function(e) { 
            e.stopPropagation(); 
            selfDialog.cancelDialog(); 
        });
        if (overlay) overlay.addEventListener('click', function(e) { 
            e.preventDefault(); 
            e.stopPropagation(); 
        });
        if (btnCancel) btnCancel.addEventListener('click', function() { 
            selfDialog.cancelDialog(); 
        });
        if (btnOk) btnOk.addEventListener('click', function() { 
            selfDialog.submitResult(); 
        });

        // Editor events
        if (codeEditor) {
            codeEditor.addEventListener('input', function() { 
                selfDialog.updateLineNumbers();
                selfDialog.updateHighlighting();
                selfDialog.schedulePreview();
                selfDialog.updateStatus('Modified - Lines: ' + this.value.split('\n').length, 'modified');
            });
            
            codeEditor.addEventListener('scroll', selfDialog.syncScroll);
            
            // Update line numbers on cursor move
            codeEditor.addEventListener('keyup', selfDialog.updateLineNumbers);
            codeEditor.addEventListener('click', selfDialog.updateLineNumbers);
            
            // Tab / Shift+Tab / Enter (auto-indent)
            codeEditor.addEventListener('keydown', function(e) {
                if (selfDialog.language === 'html') { selfDialog.handleEditKey(e); }
                else if (e.key === 'Tab') {
                    e.preventDefault();
                    this.setRangeText('    ', this.selectionStart, this.selectionEnd, 'end');
                    selfDialog.updateLineNumbers();
                    selfDialog.updateHighlighting();
                }
            });
        }

        // Drag functionality
        if (header) {
            header.addEventListener('mousedown', function(e) {
                if (e.target === closeBtn || closeBtn.contains(e.target)) return;
                if (!dialog) return;
                
                isDragging = true;
                var rect = dialog.getBoundingClientRect();
                dialogStartX = rect.left;
                dialogStartY = rect.top;
                dragStartX = e.clientX;
                dragStartY = e.clientY;
                
                dialog.style.transform = 'none';
                dialog.style.left = dialogStartX + 'px'; 
                dialog.style.top = dialogStartY + 'px';
                
                document.body.style.userSelect = 'none';
                e.preventDefault();
            });
        }
        
        document.addEventListener('mousemove', function(e) {
            if (!isDragging || !dialog) return;
            var newX = dialogStartX + (e.clientX - dragStartX);
            var newY = dialogStartY + (e.clientY - dragStartY);
            var viewportWidth = window.innerWidth;
            var viewportHeight = window.innerHeight;
            
            // Keep dialog within viewport
            if (newX < 0) newX = 0;
            if (newX + dialog.offsetWidth > viewportWidth) {
                newX = viewportWidth - dialog.offsetWidth;
            }
            if (newY < 0) newY = 0;
            if (newY + dialog.offsetHeight > viewportHeight) {
                newY = viewportHeight - dialog.offsetHeight;
            }
            
            dialog.style.left = newX + 'px'; 
            dialog.style.top = newY + 'px';
        });
        
        document.addEventListener('mouseup', function() {
            if (isDragging) {
                isDragging = false;
                document.body.style.userSelect = '';
            }
        });
    };

    this.injectCSS();
    this.injectHTML();
    this.init();
    this.buildSnippetBar();
}
var codeEditorDialog;