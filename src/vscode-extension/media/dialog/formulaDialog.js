/*
#--------------------------------------------------------------------------------------------------
Name:        formulaDialog.js
Created:     16/12/2026
Copyright:   (c) PyAMS 2026
Licence:     free
#---------------------------------------------------------------------------------------------------
Description: Dialog that edits a mathematical formula (LaTeX): text box, live preview (KaTeX),
             buttons with the usual symbols, size and colour.
             drawing.getFormulaEditor({latex,size,color}, onSubmit(result), onCancel())
#---------------------------------------------------------------------------------------------------
*/

function fFormulaDialog(self) {
    var selfDialog = this;
    selfDialog.drawing = self;
    selfDialog.isVisible = false;
    selfDialog.onSubmit = null;
    selfDialog.onCancel = null;

    var isDragging = false, dragStartX = 0, dragStartY = 0, dialogStartX = 0, dialogStartY = 0;
    var dialogEl, textEl, previewEl, sizeEl, colorEl, okBtn, cancelBtn, closeBtn, headerEl, errEl;

    // [label shown on the button, LaTeX inserted, title]   ("|" marks the place of the cursor)
    var SYMBOLS = [
        ['a/b',   '\\frac{|}{}',          'Fraction'],
        ['√',     '\\sqrt{|}',            'Square root'],
        ['xⁿ',    '^{|}',                 'Power'],
        ['xₙ',    '_{|}',                 'Subscript'],
        ['Σ',     '\\sum_{i=1}^{n} |',    'Sum'],
        ['∫',     '\\int_{a}^{b} | \\,dx', 'Integral'],
        ['d/dt',  '\\frac{d|}{dt}',       'Derivative'],
        ['∂',     '\\partial ',           'Partial'],
        ['lim',   '\\lim_{x \\to \\infty} |', 'Limit'],
        ['±',     '\\pm ',                'Plus-minus'],
        ['×',     '\\times ',             'Times'],
        ['·',     '\\cdot ',              'Dot'],
        ['≈',     '\\approx ',            'Approximately'],
        ['≠',     '\\neq ',               'Not equal'],
        ['≤',     '\\leq ',               'Less or equal'],
        ['≥',     '\\geq ',               'Greater or equal'],
        ['→',     '\\rightarrow ',        'Arrow'],
        ['∞',     '\\infty ',             'Infinity'],
        ['α',     '\\alpha ',             'alpha'],
        ['β',     '\\beta ',              'beta'],
        ['γ',     '\\gamma ',             'gamma'],
        ['Δ',     '\\Delta ',             'Delta'],
        ['ε',     '\\varepsilon ',        'epsilon'],
        ['θ',     '\\theta ',             'theta'],
        ['λ',     '\\lambda ',            'lambda'],
        ['μ',     '\\mu ',                'mu'],
        ['π',     '\\pi ',                'pi'],
        ['τ',     '\\tau ',               'tau'],
        ['φ',     '\\varphi ',            'phi'],
        ['Ω',     '\\Omega ',             'Omega'],
        ['ω',     '\\omega ',             'omega']
    ];

    this.injectCSS = function () {
        var css = `
#formulaDialog { position: fixed; top: 60px; left: 50%; transform: translateX(-50%); width: 640px; max-width: 94vw;
    background: var(--vscode-editorWidget-background, #fff); border: 1px solid var(--vscode-editorWidget-border, #ccc);
    border-radius: 8px; box-shadow: 0 10px 36px rgba(0,0,0,0.35); z-index: 3300; display: none; flex-direction: column;
    font-family: var(--vscode-font-family, 'Segoe UI', Tahoma, sans-serif); font-size: 13px;
    color: var(--vscode-editor-foreground, #333); overflow: hidden; }
#formulaDialog.visible { display: flex; }
#formulaDialogOverlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 3299; display: none; }
#formulaDialogOverlay.visible { display: block; }
#formulaDialogHeader { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; cursor: move;
    border-bottom: 1px solid var(--vscode-panel-border, #ddd); background: var(--vscode-titleBar-activeBackground, #f5f5f5);
    user-select: none; font-weight: 600; font-size: 15px; }
#formulaDialogClose { background: transparent; border: none; font-size: 20px; cursor: pointer; color: inherit; padding: 0 4px; }
.fml-body { padding: 12px 16px; display: flex; flex-direction: column; gap: 10px; }
.fml-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .4px; opacity: .7; margin-bottom: 4px; }
#formulaText { width: 100%; box-sizing: border-box; height: 84px; resize: vertical; padding: 8px;
    font-family: Consolas, 'Courier New', monospace; font-size: 13px; border-radius: 4px;
    border: 1px solid var(--vscode-input-border, #bbb); background: var(--vscode-input-background, #fff); color: inherit; }
.fml-symbols { display: flex; flex-wrap: wrap; gap: 4px; }
.fml-symbols button { min-width: 34px; height: 28px; border-radius: 4px; cursor: pointer; font-size: 14px; padding: 0 6px;
    border: 1px solid var(--vscode-button-border, #bbb); background: var(--vscode-button-secondaryBackground, #f0f0f0); color: inherit; }
.fml-symbols button:hover { background: var(--vscode-list-hoverBackground, #ddd); }
#formulaPreview { min-height: 70px; border: 1px dashed var(--vscode-input-border, #bbb); border-radius: 4px; padding: 10px;
    display: flex; align-items: center; justify-content: center; overflow: auto; background: #fff; }
#formulaError { color: #c0392b; font-size: 12px; min-height: 16px; }
.fml-opts { display: flex; gap: 18px; align-items: center; }
.fml-opts input[type=number] { width: 64px; padding: 3px 6px; }
.fml-opts input[type=color] { width: 40px; height: 26px; padding: 0; border: 1px solid #bbb; background: none; }
.fml-footer { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px;
    border-top: 1px solid var(--vscode-panel-border, #ddd); }
.fml-footer .hint { font-size: 11px; opacity: .65; }
.fml-footer button { padding: 6px 18px; border-radius: 4px; cursor: pointer; border: 1px solid #bbb; margin-left: 8px; font-size: 13px; }
#formulaOk { background: #2196F3; color: #fff; border-color: #1976d2; }
`;
        var st = document.createElement('style');
        st.textContent = css;
        document.head.appendChild(st);
    };

    this.injectHTML = function () {
        var ov = document.createElement('div');
        ov.id = 'formulaDialogOverlay';
        document.body.appendChild(ov);
        var d = document.createElement('div');
        d.id = 'formulaDialog';
        d.innerHTML = `
<div id="formulaDialogHeader"><span>Formula</span><button id="formulaDialogClose" title="Close (Esc)">&times;</button></div>
<div class="fml-body">
  <div><div class="fml-title">LaTeX</div><textarea id="formulaText" spellcheck="false"></textarea></div>
  <div><div class="fml-title">Symbols</div><div class="fml-symbols" id="formulaSymbols"></div></div>
  <div><div class="fml-title">Preview</div><div id="formulaPreview"></div><div id="formulaError"></div></div>
  <div class="fml-opts">
    <label>Font size <input type="number" id="formulaSize" min="6" max="120" step="1"></label>
    <label>Color <input type="color" id="formulaColor"></label>
  </div>
</div>
<div class="fml-footer"><span class="hint">Ctrl+Enter = OK</span><span><button id="formulaCancel">Cancel</button><button id="formulaOk">OK</button></span></div>`;
        document.body.appendChild(d);
    };

    function render() {
        var latex = textEl.value;
        var size = parseFloat(sizeEl.value) || 12;
        previewEl.style.fontSize = size + 'px';
        previewEl.style.color = colorEl.value;
        errEl.textContent = '';
        if (latex.trim() === '') { previewEl.textContent = ''; return; }
        if (typeof katex === 'undefined') { previewEl.textContent = latex; return; }
        try {
            katex.render(latex, previewEl, { throwOnError: true, displayMode: false, output: 'html' });
        } catch (e) {
            errEl.textContent = String(e.message || e).replace(/^KaTeX parse error: /, '');
            try { katex.render(latex, previewEl, { throwOnError: false, displayMode: false, output: 'html' }); } catch (e2) {}
        }
    }

    function insertSymbol(code) {
        var at = code.indexOf('|');
        var text = code.replace('|', '');
        var s = textEl.selectionStart, e = textEl.selectionEnd;
        var selected = textEl.value.substring(s, e);
        if (at >= 0 && selected) text = code.slice(0, at) + selected + code.slice(at + 1);   // wrap the selection
        textEl.value = textEl.value.substring(0, s) + text + textEl.value.substring(e);
        var pos = s + (at >= 0 ? at + (selected ? selected.length : 0) : text.length);
        textEl.focus();
        textEl.setSelectionRange(pos, pos);
        render();
    }

    this.setCallbacks = function (onSubmit, onCancel) { selfDialog.onSubmit = onSubmit; selfDialog.onCancel = onCancel; };

    this.initData = function (data) {
        data = data || {};
        textEl.value = data.latex || '';
        sizeEl.value = data.size || 12;
        colorEl.value = /^#[0-9a-fA-F]{6}$/.test(data.color || '') ? data.color : '#000000';
        render();
    };

    this.show = function () {
        document.getElementById('formulaDialogOverlay').classList.add('visible');
        dialogEl.classList.add('visible');
        selfDialog.isVisible = true;
        setTimeout(function () { textEl.focus(); textEl.select(); }, 0);
    };

    this.hide = function () {
        document.getElementById('formulaDialogOverlay').classList.remove('visible');
        dialogEl.classList.remove('visible');
        selfDialog.isVisible = false;
    };

    this.submit = function () {
        var cb = selfDialog.onSubmit;
        var result = { latex: textEl.value, size: Math.max(6, parseFloat(sizeEl.value) || 12), color: colorEl.value };
        selfDialog.hide();
        if (typeof cb === 'function') cb(result);
    };

    this.cancel = function () {
        var cb = selfDialog.onCancel;
        selfDialog.hide();
        if (typeof cb === 'function') cb();
    };

    this.init = function () {
        dialogEl = document.getElementById('formulaDialog');
        headerEl = document.getElementById('formulaDialogHeader');
        textEl = document.getElementById('formulaText');
        previewEl = document.getElementById('formulaPreview');
        errEl = document.getElementById('formulaError');
        sizeEl = document.getElementById('formulaSize');
        colorEl = document.getElementById('formulaColor');
        okBtn = document.getElementById('formulaOk');
        cancelBtn = document.getElementById('formulaCancel');
        closeBtn = document.getElementById('formulaDialogClose');

        var box = document.getElementById('formulaSymbols');
        SYMBOLS.forEach(function (s) {
            var b = document.createElement('button');
            b.type = 'button';
            b.textContent = s[0];
            b.title = s[2];
            b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the cursor in the text box
            b.addEventListener('click', function () { insertSymbol(s[1]); });
            box.appendChild(b);
        });

        textEl.addEventListener('input', render);
        sizeEl.addEventListener('input', render);
        colorEl.addEventListener('input', render);
        okBtn.addEventListener('click', selfDialog.submit);
        cancelBtn.addEventListener('click', selfDialog.cancel);
        closeBtn.addEventListener('click', function (e) { e.stopPropagation(); selfDialog.cancel(); });
        document.getElementById('formulaDialogOverlay').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });

        headerEl.addEventListener('mousedown', function (e) {
            if (e.target === closeBtn) return;
            isDragging = true;
            var r = dialogEl.getBoundingClientRect();
            dialogStartX = r.left; dialogStartY = r.top; dragStartX = e.clientX; dragStartY = e.clientY;
            dialogEl.style.transform = 'none';
            dialogEl.style.left = dialogStartX + 'px';
            dialogEl.style.top = dialogStartY + 'px';
            e.preventDefault();
        });
        document.addEventListener('mousemove', function (e) {
            if (!isDragging) return;
            var x = Math.max(0, Math.min(window.innerWidth - dialogEl.offsetWidth, dialogStartX + e.clientX - dragStartX));
            var y = Math.max(0, Math.min(window.innerHeight - dialogEl.offsetHeight, dialogStartY + e.clientY - dragStartY));
            dialogEl.style.left = x + 'px';
            dialogEl.style.top = y + 'px';
        });
        document.addEventListener('mouseup', function () { isDragging = false; });
        document.addEventListener('keydown', function (e) {
            if (!selfDialog.isVisible) return;
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); selfDialog.cancel(); }
            else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); selfDialog.submit(); }
        }, true);
    };

    this.injectCSS();
    this.injectHTML();
    this.init();
}

var formulaDialog;
