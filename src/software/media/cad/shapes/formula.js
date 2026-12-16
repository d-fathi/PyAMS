/*
#--------------------------------------------------------------------------------------------------
Name:        formula.js
Created:     16/12/2026
Copyright:   (c) PyAMS 2026
Licence:     free
#---------------------------------------------------------------------------------------------------
Description: "Formula" element: a mathematical formula written in LaTeX and drawn with KaTeX.
             <g name="formula" class="formula" x y width height latex="..." fsize="18" color="#000000">
               <foreignObject> <div name="formulaBox"> (KaTeX output) </div> </foreignObject>
             </g>
             The file keeps the LaTeX text (attribute "latex"); the drawing is made again when the file is
             opened.  The size of the element follows the formula (it cannot be resized by hand).
#---------------------------------------------------------------------------------------------------
*/

var FORMULA_DEFAULT = 'V_{out}=\\frac{R_2}{R_1+R_2}\\,V_{in}';

function addFormula(elem) {
    var fo = document.createElementNS("http://www.w3.org/2000/svg", 'foreignObject');
    fo.setAttribute("x", 0);
    fo.setAttribute("y", 0);
    fo.setAttribute("width", 120);
    fo.setAttribute("height", 40);
    fo.style.overflow = 'visible';
    fo.style.pointerEvents = 'none';                 // the clicks go to the drawing (selection, move)
    var box = document.createElement('div');
    box.setAttribute('name', 'formulaBox');
    fo.appendChild(box);
    elem.appendChild(fo);
    elem.setAttribute('latex', FORMULA_DEFAULT);
    elem.setAttribute('fsize', 12);
    elem.setAttribute('color', '#000000');
}

// Draw the LaTeX text of the element again and fit the element to the result.
function renderFormula(elem) {
    if (!elem || elem.getAttribute("name") != "formula") return;
    var fo = elem.firstChild;
    var box = fo && fo.firstChild;
    if (!box) return;
    var latex = elem.getAttribute('latex') || '';
    var size = parseFloat(elem.getAttribute('fsize')) || 12;
    var color = elem.getAttribute('color') || '#000000';

    box.style.cssText = 'display:inline-block; white-space:nowrap; line-height:1.2; padding:2px 4px;' +
                        'font-size:' + size + 'px; color:' + color + ';';
    var ok = false;
    if (typeof katex !== 'undefined' && latex.trim() !== '') {
        try {
            katex.render(latex, box, { throwOnError: false, displayMode: false, output: 'html' });
            ok = true;
        } catch (e) { console.warn('KaTeX:', e); }
    }
    if (!ok) box.textContent = latex.trim() === '' ? '(empty formula)' : latex;

    // size of the drawn formula (layout pixels = user units of the drawing)
    var w = box.offsetWidth, h = box.offsetHeight;
    if (!w || !h) {                                   // not displayed yet: rough estimate
        w = Math.max(40, latex.length * size * 0.55 + 8);
        h = size * 1.8;
    }
    w = Math.ceil(w) + 2;
    h = Math.ceil(h) + 2;
    elem.setAttribute("width", w);
    elem.setAttribute("height", h);
    fo.setAttribute("width", w);
    fo.setAttribute("height", h);
    var x = parseInt(elem.getAttribute("x")) || 0;
    var y = parseInt(elem.getAttribute("y")) || 0;
    elem.setAttribute('transform', "translate(" + x + "," + y + ")");
}

// Used when a file is opened.
function updateAllFormulas() {
    var list = document.getElementsByClassName('formula');
    for (var i = 0; i < list.length; i++) renderFormula(list[i]);
}

// Change the LaTeX text of the selected formula (and draw it again).
function setFormulaText(elem, latex) {
    elem.setAttribute('latex', latex);
    renderFormula(elem);
}

// Edit the formula: the dialog with the live preview.
function openFormulaEditor(elem) {
    elem = elem || ((typeof mtable !== 'undefined') ? mtable.select : null);
    if (!elem || elem.getAttribute("name") != "formula") return;
    drawing.getFormulaEditor(
        { latex: elem.getAttribute('latex') || '', size: elem.getAttribute('fsize') || 12, color: elem.getAttribute('color') || '#000000' },
        function (result) {
            elem.setAttribute('fsize', result.size);
            elem.setAttribute('color', result.color);
            setFormulaText(elem, result.latex);
            try { mtable.resize.updateSlect(); } catch (e) {}
            try { showDescriptionElemSelectInPanel(elem); } catch (e) {}
            drawing.saveData('Modify :formula');
        },
        function () { /* cancelled */ }
    );
}

// Double click on a formula: edit it.
document.addEventListener('dblclick', function (e) {
    var svg = document.getElementById('svg');
    if (!svg || !svg.contains(e.target)) return;
    var ctm = svg.getScreenCTM();
    if (!ctm) return;
    var pt = { x: (e.clientX - ctm.e) / ctm.a, y: (e.clientY - ctm.f) / ctm.d };
    var list = document.getElementsByClassName('formula');
    for (var i = list.length - 1; i >= 0; i--) {
        if (pointInRect(list[i], pt)) { openFormulaEditor(list[i]); return; }
    }
}, false);
