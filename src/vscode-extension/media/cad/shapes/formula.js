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
    elem.setAttribute('rotwith', '0');
    elem.setAttribute('rot', '0');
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
    elem.setAttribute("cw", Math.ceil(w) + 2);       // size of the formula itself
    elem.setAttribute("ch", Math.ceil(h) + 2);
    layoutFormula(elem);
}

// Size of the element (turned or not) and place of the drawing inside it.
// rotwith="1": the formula turns with the symbol (rot = 0 or 90, like a Text); otherwise it stays upright.
function layoutFormula(elem) {
    var fo = elem.firstChild;
    var cw = parseFloat(elem.getAttribute("cw")) || parseFloat(elem.getAttribute("width")) || 40;
    var ch = parseFloat(elem.getAttribute("ch")) || parseFloat(elem.getAttribute("height")) || 20;
    var turn = elem.getAttribute("rotwith") == "1" && elem.getAttribute("rot") == "90";
    if (elem.getAttribute("rotwith") != "1") elem.setAttribute("rot", "0");
    var W = turn ? ch : cw, H = turn ? cw : ch;
    elem.setAttribute("width", W);
    elem.setAttribute("height", H);
    fo.setAttribute("width", cw);
    fo.setAttribute("height", ch);
    if (turn) fo.setAttribute("transform", "translate(" + (W / 2) + "," + (H / 2) + ") rotate(90) translate(" + (-cw / 2) + "," + (-ch / 2) + ")");
    else fo.removeAttribute("transform");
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

// Formulas of the drawing itself (the ones inside a symbol / part belong to that part).
function topFormulas() {
    var all = document.getElementsByClassName('formula'), out = [];
    for (var i = 0; i < all.length; i++)
        if (!(all[i].parentNode && all[i].parentNode.getAttribute && all[i].parentNode.getAttribute('name') == 'part')) out.push(all[i]);
    return out;
}

// Position of the element (x, y) and its transform.
function formulaSetPos(elem, x, y) {
    x = Math.round(x); y = Math.round(y);
    elem.setAttribute('x', x);
    elem.setAttribute('y', y);
    elem.setAttribute('transform', 'translate(' + x + ',' + y + ')');
}

// Part rotated by 90 degrees (x,y -> y,x): the centre of the formula follows.
// With "Rotate with symbol" the formula turns too (0 <-> 90, as a Text does); otherwise it stays upright.
function formulaTranspose(elem) {
    var x = parseFloat(elem.getAttribute('x')), y = parseFloat(elem.getAttribute('y'));
    var w = parseFloat(elem.getAttribute('width')), h = parseFloat(elem.getAttribute('height'));
    var cx = x + w / 2, cy = y + h / 2;
    if (elem.getAttribute('rotwith') == '1')
        elem.setAttribute('rot', elem.getAttribute('rot') == '90' ? '0' : '90');
    layoutFormula(elem);                                   // new width and height
    var nw = parseFloat(elem.getAttribute('width')), nh = parseFloat(elem.getAttribute('height'));
    formulaSetPos(elem, cy - nw / 2, cx - nh / 2);
}

// Part flipped: horizontally (dw = width of the part) or vertically (dh = height of the part).
function formulaMirror(elem, dw, dh) {
    var x = parseFloat(elem.getAttribute('x')), y = parseFloat(elem.getAttribute('y'));
    var w = parseFloat(elem.getAttribute('width')), h = parseFloat(elem.getAttribute('height'));
    if (dw) x = dw - x - w;
    if (dh) y = dh - y - h;
    formulaSetPos(elem, x, y);
}

// Double click on a formula: edit it.
document.addEventListener('dblclick', function (e) {
    var svg = document.getElementById('svg');
    if (!svg || !svg.contains(e.target)) return;
    var ctm = svg.getScreenCTM();
    if (!ctm) return;
    var pt = { x: (e.clientX - ctm.e) / ctm.a, y: (e.clientY - ctm.f) / ctm.d };
    var list = topFormulas();
    for (var i = list.length - 1; i >= 0; i--) {
        if (pointInRect(list[i], pt)) { openFormulaEditor(list[i]); return; }
    }
}, false);
