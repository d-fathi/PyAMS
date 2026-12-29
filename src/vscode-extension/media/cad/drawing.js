/*
#--------------------------------------------------------------------------------------------
# Name:        drawing.js
# Author:      d.fathi
# Created:     05/06/2021
# Update:      09/09/2026
# Copyright:   (c) PyAMS 2026
# Licence:     free
#--------------------------------------------------------------------------------------------
*/


//--------------------------------Class  of drawing-------------------------------------------//
function fdrawing(div) {
var self = this;
 self.div = div;
 self.pageType='sym';
 self.pins=[];
 self.vars=[];
 self.showPolarity=false;
 self.pendingSave = false;
 self.selectPart= false;
 self.selectAnalysis= false;
 self.dataSyms = {}; 
 window.console.log('fdrawing initialized with div:', div);
 self.symbol = {
        name: "New Symbol",
        reference: "X",
        device: { type: "PyAMS", name: "None"}, 
        model:{name:"None",file:"None",dir:"None",local:false,setParams:""},
        description: {webPage:'',info:''}
    };

// Display the extension and workspace paths in the console for debugging
 self.extensionPath = window.extensionPath || '';
 self.libraryPath = window.libraryPath || '';
 self.workspacePath = window.workspacePath || ''; 

 //*************Creat body of drawing************************************************************//
 createBody(self);
 this.grid = new fgrid("svg", 1800, 1800);
 this.changPositionRuler = function () {
     self.grid.getRuler();
 };
 //**************Creat for adding shapes and resizing ******************//
this.shapes = new fshapes("svg", self, 1800, 1800);
this.resize = new fresize("svg", self, 1800, 1800);
this.grid.resize = self.resize;
this.shapes.resize = self.resize;
this.resize.grid=this.grid;

 //***********Grid with  tools*******************//
 this.showGrid=function(show){
 	self.grid.showGrid=show;
 	self.grid.getGrid();
 }
 this.zoomIn = function () {
     self.grid.zoomIn();
 }
 this.zoomOut = function () {
     self.grid.zoomOut();
 }

 document.getElementById("areaGlobal").addEventListener("scroll", self.changPositionRuler);

 self.setSize = function (w, h) {
     var r = (h) + 'px'
     document.getElementById("areaGlobal").style.height = r;
 }

//*******file action**************************//
 self.setFileType = function (type) {
     self.pageType = type;
     console.log('File type set to:', type);
     if (self.updateToolbar) self.updateToolbar();
 }
 
self.active=function()
	{
		clearSelectElms(self.shapes);
        self.resize.deletEllipse();
		refNetWithPart();
	}

self.setSymbolDescription = function () {
        var sym = document.getElementById("sym").firstChild;
        var width = sym.getAttribute("width");
        var height = sym.getAttribute("height");
        var zoom = parseFloat(sym.getAttribute("zoom"));
        var scrollLeft = parseInt(sym.getAttribute("left"));
        var scrollTop = parseInt(sym.getAttribute("top"));
        try { liveSimulation.setSettings({ step: sym.getAttribute("livestep"), rate: sym.getAttribute("liverate"), current: sym.getAttribute("livecurrent") }); } catch (e) {}
        self.grid.zoom = zoom;
        self.grid.pageSize(width, height);
        self.grid.area.areaGlobal.scrollTo({
            top: scrollTop,
            left: scrollLeft,
            behavior: 'smooth'
        });
        try
          {self.symbol=JSON.parse(sym.getAttribute("symbol"));}
        catch(e)
          {self.symbol={name:"New Symbol",reference:"X",device:{type:"PyAMS",name:"None"},model:{name:"None",file:"None",dir:"None",local:false,setParams:""},description:{webPage:'',info:''}};}
		
        if (!self.symbol || !self.symbol.device) 
          {self.symbol={name:"New Symbol",reference:"X",device:{type:"PyAMS",name:"None"},model:{name:"None",file:"None",dir:"None",local:false,setParams:""},description:{webPage:'',info:''}};}
        self.active();
    }

self.getSymbolDescription = function () {
        var sym = document.getElementById("sym").firstChild;
        var liveOld = { step: sym.getAttribute("livestep"), rate: sym.getAttribute("liverate"), current: sym.getAttribute("livecurrent") };
        [...sym.attributes].forEach(attr => {sym.removeAttribute(attr.name);});
        sym.setAttribute("width", self.grid.width);
        sym.setAttribute("height", self.grid.height);
        sym.setAttribute("zoom", self.grid.zoom);
        sym.setAttribute("left", self.grid.area.areaGlobal.scrollLeft);
        sym.setAttribute("top", self.grid.area.areaGlobal.scrollTop);
        sym.setAttribute("symbol", JSON.stringify(self.symbol));  
        // Step and Speed of the live simulation panel (the values read from the file are kept if the panel was not used)
        var ls = null;
        try { ls = liveSimulation.getSettings(); } catch (e) {}
        if (!ls) ls = liveOld;
        if (ls && ls.step) sym.setAttribute("livestep", ls.step);
        if (ls && ls.rate) sym.setAttribute("liverate", ls.rate);
        if (ls && ls.current === "1") sym.setAttribute("livecurrent", "1");
    }

 self.getSymbol = function () {
     self.getSymbolDescription();
     // the plots keep their layout and data in attributes (this is what is drawn again when the file is opened):
     // bring them up to date so that the saved file holds the final state of every plot (zoom, axes, results)
     try { if (typeof plotsSaveDataLayoutInDiv === 'function') plotsSaveDataLayoutInDiv(); } catch (e) { console.error(e); }
     return document.getElementById("sym").innerHTML;
 }
 self.setSymbol = function (data) {

     document.getElementById("sym").innerHTML = data;
     const sym = document.getElementById("sym");

     if (sym && !sym.querySelector(":scope > g")) {
        sym.innerHTML =
        '<g width="1550"  height="1550" top="0" left="0"   zoom="3" reference="X" description=" "></g>' +sym.innerHTML;

        

        if (self.pageType == 'sym') {
            self.grid.zoom = 6;
            self.grid.pageSize(350, 350);
        } else {
            self.grid.zoom = 3;
            self.grid.pageSize(1500, 1500);
        }
         
    }  else { 
        self.setSymbolDescription();
	    plotsOpenDataLayoutInDiv();
	    try { liveScope.initAll(document); } catch (e) { console.error(e); }
	    try { liveWidget.initAll(document); } catch (e) { console.error(e); }
        modifiedClassText();
        updateHtmlCode();
        try { updateAllFormulas(); } catch (e) { console.error(e); }
    }
        
}

self.saveData=function(data){

             try { liveWidgetRT.beforeSave(); } catch (e) {}
             var content = self.getSymbol();
             try { liveWidgetRT.afterSave(); } catch (e) {}
             // nothing changed since the file was loaded (or since the last change): do not mark the file as modified
             if (self.lastContent != null && content === self.lastContent) return;
             self.lastContent = content;
             // send the content to the extension for saving
             self.pendingSave =true;
             if (typeof vscode !== 'undefined') {
                 vscode.postMessage({
                     type: 'contentChanged',
                     content: content
                 });
            }
}


//*************Creat copy and paste function******************//
self.copy = function () {
    var copyList = [];

    // store the layout and data of the plots in their attributes, so that the copies can be drawn again
    try { if (typeof plotsSaveDataLayoutInDiv === 'function') plotsSaveDataLayoutInDiv(); } catch (e) { console.error(e); }

        if (self.shapes.lsg.elms.length > 0) {
            copyList = [];
            for (var i = 0; i < self.shapes.lsg.elms.length; i++) {
                copyList.push({
                    node: self.shapes.lsg.elms[i].outerHTML
                });
            }
        } else if (self.resize.setElement) {
            copyList = [];
            copyList.push({
                node: self.resize.setElement.outerHTML
            });
        }
    
    var data_ = { pageType: self.pageType, copyList: copyList };
    var clipboardData = JSON.stringify(data_);
    self.pasteFirst = 10;          // offset of the first paste when the pointer position is unknown (see pastePlace.js)
    self.lastPasteText = null;

    if (typeof vscode !== 'undefined') {
        vscode.postMessage({ type: 'copyData', data: clipboardData });
    }


    
};


self.paste = function (clipboardText) {
    try {
        
        let data = JSON.parse(clipboardText);

        if (!data.copyList?.length) {
            // No items to paste, exit the function;
            return;
        }

        if (data.pageType !== self.pageType) {
           // the data is from a different page type, ignore the paste operation;
            return;
        }

        try { if (pastePlace.active()) pastePlace.cancel(); } catch (e) {}
        // the successive pastes of the same copy are shifted so that they do not pile up
        self.pasteCount = (clipboardText === self.lastPasteText) ? (self.pasteCount || 1) + 1 : 1;
        self.lastPasteText = clipboardText;

        const svgContainer = document.getElementById("sym");
        const pasted = [];
        self.copyList = [];
        self.copyLength = data.copyList.length;

        for (const item of data.copyList) {
            if (!item.node) continue;

            // create  temp SVG
            const tempSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            tempSvg.innerHTML = item.node;
            
            // transfer all child nodes from tempSvg to the main svgContainer
            while (tempSvg.firstChild) {
                const node = tempSvg.firstChild;
                svgContainer.appendChild(node);
                pasted.push(node);
                self.copyData=true;
                // pasted plots are redrawn: a copy of the rendered plot is only a picture
                try { if (typeof plotsRestoreIn === 'function') plotsRestoreIn(node); } catch (e) { console.error(e); }
                try { liveScope.initAll(node); } catch (e) { console.error(e); }
                try { liveWidget.initAll(node); } catch (e) { console.error(e); }
            }
        }

        deletMultiRef();
        pastePlace.renameRefs(pasted);                  // a symbol never keeps the reference of another one
        pastePlace.begin(self, pasted, self.pasteFirst === undefined ? 10 : self.pasteFirst, self.pasteCount);
        
    } catch (err) {
        console.error(err);
       
    }
};

self.cut = function () {
        self.copy();
        self.pasteFirst = 0;           // after a cut the first paste is at the place of the cut
        if (self.shapes.lsg.elms.length > 0) {
            for (var i = 0; i < self.shapes.lsg.elms.length; i++)
                self.shapes.lsg.elms[i].remove();
            clearSelectElms(self.shapes);
            self.saveData('Cut ');
        } else if (self.resize.setElement) {
            self.resize.setElement.remove();
            self.resize.deletEllipse();
            self.saveData('Cut ');
        }



    };


//*****update data symbols from extension.js to drawing.js*********//

self.updateDataSymbols = function () {
    console.log(' Requesting symbols data update...');
    if (typeof vscode !== 'undefined') {
        vscode.postMessage({ type: 'updateDataSymbols' });
    } else {
        console.warn('vscode API not available');
    }
};

self.getDataSym = function(data) {
    if (data && typeof data === 'object' && data.dirs) {
        self.dataSyms = data;
        console.log('dataSyms updated:', self.dataSyms);
        
        // refresh the symbols panel if it's already open 
        if (typeof symbolsPanel !== 'undefined') {
            updateSymbolsPanel();
        }
        return self.dataSyms;
    }
    
    console.warn('Invalid or missing data in getDataSym');
    return null;
};



self.redSymFiles = function(index) {
    return new Promise((resolve, reject) => {
        if (!self.dataSyms || !self.dataSyms.dirs || index < 0 || index >= self.dataSyms.dirs.length) {
            reject('Invalid index or dataSyms not loaded');
            return;
        }
        
        var dir = self.dataSyms.dirs[index];
        var files = self.dataSyms[dir];
        
        if (!files || !Array.isArray(files) || files.length === 0) {
            resolve([]);
            return;
        }
        
        // use the resolve function to return the files to the caller
        self._symFilesResolve = resolve;
        self._symFilesDir = dir;
        
        vscode.postMessage({
            type: 'readSymFiles',
            dir: dir,
            files: files
        });
    });
};

self.redSymFilesFromWorkSpace = function() {
    return new Promise((resolve, reject) => {
        self._workspaceSymResolve = resolve;
        
        if (typeof vscode !== 'undefined') {
            vscode.postMessage({
                type: 'readSymFilesFromWorkSpace'
            });
        } else {
            reject('vscode API not available');
        }
    });
};
        
// *************Get List Models Dialog*******************************//
 self.getListModel = function(previousResult, onSubmit, onCancel) {
             if (typeof listModelsDialog === 'undefined' || !listModelsDialog) {
                 listModelsDialog = new fListModelsDialog(self);
             }
             listModelsDialog.setCallbacks(onSubmit, onCancel);
             listModelsDialog.initData(previousResult);
             listModelsDialog.show();
         };

// *************Get Formula Editor Dialog (LaTeX)*******************************//
self.getFormulaEditor = function(data, onSubmit, onCancel) {
    if (typeof formulaDialog === 'undefined' || !formulaDialog) {
        formulaDialog = new fFormulaDialog(self);
    }
    formulaDialog.setCallbacks(onSubmit, onCancel);
    formulaDialog.initData(data);
    formulaDialog.show();
};

// *************Get Code Editor Dialog*******************************//
self.getCodeEditor = function(code, language, onSubmit, onCancel) {
    if (typeof codeEditorDialog === 'undefined' || !codeEditorDialog) {
        codeEditorDialog = new fCodeEditorDialog(self);
    }
    codeEditorDialog.setCallbacks(onSubmit, onCancel);
    codeEditorDialog.initData(code, language); // language: 'html' or 'css'
    codeEditorDialog.show();
};

// ************* Get PyAMS Circuit Editor Dialog (self=this) *******************************//
self.getPyAMSCircuitEditor = function(data, onSubmit, onCancel) {
    if (typeof pyamsCircuitDialog === 'undefined' || !pyamsCircuitDialog) {
        pyamsCircuitDialog = new fpyamsCircuitDialog(self);
    }
    pyamsCircuitDialog.setCallbacks(onSubmit, onCancel);
    pyamsCircuitDialog.initData(data);
    pyamsCircuitDialog.show();
};

//****************check circuit by pyams.lib**********************************************************//
self.runOpCheck = function(data, signals, options) {
    return new Promise((resolve, reject) => {
        if (typeof opAnalysisDialog === 'undefined' || !opAnalysisDialog) {
            opAnalysisDialog = new fOpAnalysisDialog(self);
        }

        opAnalysisDialog.setCallbacks(
            function(result) {
                resolve(result);
            },
            function() {
                reject('OP analysis cancelled');
            }
        );

        opAnalysisDialog.initData(data, signals);
        opAnalysisDialog.show();
        if (options && options.autoStart) opAnalysisDialog.startAnalysis();
    });
};

//*************Run a PyAMS analysis (Python process) with the process dialog*******************************//
// code:     PyAMS code creating the elements (every model instance is an element of the circuit)
// analysis: { type:'Time Domain', start:'0.0s', step:'0.1us', stop:'5ms',
//             outputs:{ names:['Out1','Out2','C1.I'], color:['#00ff00','#ff0000','#0000ff'] } }
//           (type: 'Time Domain' | 'AC' | 'DC'; "oupouts" is accepted as a spelling of "outputs")
// options:  { autoStart:true } starts the analysis without pressing the Start button
// Returns a Promise resolved, after the user presses OK, with
//   { mode, xKey, xLabel, xUnit, x:[...], series:[{name, unit, y:[...]}], colors:[...] }
// and rejected if the dialog is cancelled.
self.runPyAMSAnalysis = function(code, analysis, options) {
    return new Promise((resolve, reject) => {
        if (typeof processAnalysisDialog === 'undefined' || !processAnalysisDialog) {
            processAnalysisDialog = new fProcessAnalysisDialog(self);
        }
        processAnalysisDialog.setCallbacks(
            function(result) {                       // OK
                resolve(result.data);
            },
            function() {                             // Cancel / close
                reject('Analysis cancelled');
            }
        );
        processAnalysisDialog.initPyAMS(code, analysis, options);
        processAnalysisDialog.show();
    });
};

// Build the Plotly traces / layout of a runPyAMSAnalysis() result.
// Outputs with the same unit share one plot (volts together, amperes together ...), plots are
// stacked and share the x axis. A parametric sweep draws one curve per value (different dashes).
// AC results: options.func (default results.func or 'db & phase') = 'db' | 'mag' | 'phase' | 'db & phase' | 'mag & phase'.
self.makePyAMSPlot = function(results, options) {
    options = options || {};
    var series = (results && results.series) || [];
    var isAC = results && results.mode === 'ac';
    var func = String(options.func || results.func || 'db & phase');
    var parts = func.split('&').map(function(t) { return t.trim(); }).filter(function(t) { return t; });
    if (parts.length === 0) parts = ['db', 'phase'];
    var base = (typeof setLayout_ === 'function') ? setLayout_() : {
        font: { color: '#333333', size: 11, family: 'Arial' },
        paper_bgcolor: '#ffffff', plot_bgcolor: '#f8f8f8', showlegend: true
    };
    var palette = ['#1f77b4', '#d62728', '#2ca02c', '#ff7f0e', '#9467bd', '#8c564b', '#e377c2', '#17becf'];
    var dashes = ['solid', 'dash', 'dot', 'dashdot', 'longdash', 'longdashdot'];

    // digital rows (bit / bus, Time Domain): drawn on top, the analog rows below
    var waves = (!isAC && options.waves) ? options.waves : [];
    var waveOnly = options.waveOnly || {};
    var nW = waves.length;

    // the curves to draw: one per (series, view); a view is the signal itself, or dB / magnitude / phase (AC)
    var views = [];
    series.forEach(function(sr, i) {
        if (waveOnly[sr.name]) return;                 // a node that only a wave row uses
        var list = isAC ? parts : ['y'];
        list.forEach(function(v, k) {
            var y, unit;
            if (!isAC) { y = sr.y; unit = sr.unit || ''; }
            else if (v === 'phase') { y = sr.phase; unit = '°'; }
            else if (v === 'mag') { y = sr.mag; unit = sr.unit || ''; }
            else { y = sr.db; unit = 'dB'; }
            views.push({ sr: sr, i: i, y: y, unit: unit, first: k === 0 });
        });
    });

    // one row per unit
    var units = [];
    views.forEach(function(v) {
        var k = units.indexOf(v.unit);
        if (k < 0) { units.push(v.unit); k = units.length - 1; }
        v.row = k + 1 + nW;
    });
    if (units.length === 0 && nW === 0) units.push('');

    var data = views.map(function(v) {
        var sr = v.sr;
        var idx = (sr.index !== undefined) ? sr.index : v.i;
        var color = (results.colors && results.colors[idx]) || palette[idx % palette.length];
        var run = sr.run || 0;
        return {
            type: 'scatter',
            mode: 'lines',
            name: sr.name + (sr.label ? '  ' + sr.label : '') + (v.unit ? ' [' + v.unit + ']' : ''),
            legendgroup: sr.name + '|' + (sr.label || ''),
            showlegend: !isAC || v.first,
            x: sr.x || results.x,
            y: v.y,
            line: { color: color, width: 1.5, dash: dashes[run % dashes.length] },
            xaxis: 'x' + (v.row > 1 ? v.row : ''),
            yaxis: 'y' + (v.row > 1 ? v.row : '')
        };
    });

    for (var j = 0; j < nW; j++)
        waveTraces(results, waves[j], options.vth, j + 1).forEach(function(t) { data.push(t); });

    var layout = Object.assign({}, base);
    delete layout.grid;                       // the rows are placed with explicit axis domains below
    layout.margin = { l: nW ? 110 : 70, r: 25, t: 35, b: 70 };
    layout.showlegend = true;
    var n = units.length + nW;
    var gap = n > 1 ? 0.06 : 0;
    // a digital row is lower than an analog one
    var weights = [], wsum = 0;
    for (var q = 1; q <= n; q++) { weights.push(q <= nW ? 0.45 : 1); wsum += weights[q - 1]; }
    var avail = 1 - gap * (n - 1), topAt = 1;
    var annotations = [];
    var xTitle = (results.xLabel || '') + (results.xUnit ? ' [' + results.xUnit + ']' : '');
    for (var r = 1; r <= n; r++) {
        var suffix = r > 1 ? r : '';
        var h = avail * weights[r - 1] / wsum;
        var top = topAt;
        topAt -= h + gap;
        var domain = [Math.max(0, top - h), top];
        layout['xaxis' + suffix] = {
            type: isAC ? 'log' : 'linear',
            domain: [0, 1], anchor: 'y' + suffix,
            gridcolor: '#e0e0e0', showgrid: true,
            exponentformat: 'SI',
            ticksuffix: results.xUnit && !isAC ? results.xUnit : '',
            matches: r > 1 ? 'x' : undefined,
            showticklabels: r === n,
            title: r === n ? { text: xTitle } : undefined
        };
        if (r <= nW) {                        // a digital row: no ticks, the label at the left
            layout['yaxis' + suffix] = {
                type: 'linear', domain: domain, anchor: 'x' + suffix, fixedrange: true,
                range: waves[r - 1].nodes.length == 1 ? [-0.2, 1.2] : [0, 1],
                showgrid: false, zeroline: false, showticklabels: false, ticks: ''
            };
            annotations.push({ xref: 'paper', yref: 'paper', x: -0.01, y: (domain[0] + domain[1]) / 2, xanchor: 'right',
                               yanchor: 'middle', showarrow: false, text: waves[r - 1].label, font: { size: 11 } });
            continue;
        }
        layout['yaxis' + suffix] = {
            type: 'linear', domain: domain, anchor: 'x' + suffix,
            gridcolor: '#e0e0e0', showgrid: true,
            exponentformat: 'SI',
            title: { text: (isAC && units[r - 1 - nW] === 'dB') ? 'Magnitude [dB]' : (isAC && units[r - 1 - nW] === '°') ? 'Phase [deg]' : units[r - 1 - nW] }
        };
    }
    if (annotations.length) layout.annotations = annotations;
    return { data: data, layout: layout, config: { responsive: true, displaylogo: false } };
};

// Draw the result of runPyAMSAnalysis() in an element with Plotly.
self.plotPyAMSResults = function(elem, results, options) {
    var p = self.makePyAMSPlot(results, options);
    self.keepPlotStyle(elem, p.layout);
    return Plotly.newPlot(elem, p.data, p.layout, p.config).then(function(gd) {
        if (p.layout.annotations) {                         // digital rows: values that fit the segments
            waveFitText(elem);
            waveWatch(elem);
        }
        return gd;
    });
};

// Keep the look of the plot (colors, fonts, title, legend, grid...) that the user set before running again:
// copy the style of the previous layout (drawn plot, or the layout saved in the file) into the new one.
// The data dependent parts (axis ranges, domains, titles, type) stay those of the new results.
self.keepPlotStyle = function(elem, layout) {
    var old = null;
    try {
        if (elem.layout) old = elem.layout;
        else if (elem.getAttribute && elem.getAttribute('layout')) old = JSON.parse(elem.getAttribute('layout'));
    } catch (e) { old = null; }
    if (!old) return layout;

    ['paper_bgcolor', 'plot_bgcolor', 'font', 'title', 'legend', 'hovermode', 'colorway', 'bordercolor', 'showlegend', 'hoverlabel']
        .forEach(function(k) { if (old[k] !== undefined) layout[k] = JSON.parse(JSON.stringify(old[k])); });
    if (old.margin) layout.margin = JSON.parse(JSON.stringify(old.margin));

    var styleKeys = ['gridcolor', 'gridwidth', 'showgrid', 'zeroline', 'zerolinecolor', 'zerolinewidth',
                     'linecolor', 'linewidth', 'showline', 'mirror', 'ticks', 'tickcolor', 'tickfont',
                     'showticklabels_', 'exponentformat', 'minor'];
    Object.keys(layout).forEach(function(k) {
        if (!/^[xy]axis\d*$/.test(k) || !old[k]) return;
        styleKeys.forEach(function(sk) { if (old[k][sk] !== undefined) layout[k][sk] = JSON.parse(JSON.stringify(old[k][sk])); });
        // font of the axis title (the text itself comes from the new results)
        if (old[k].title && old[k].title.font && layout[k].title) layout[k].title.font = JSON.parse(JSON.stringify(old[k].title.font));
    });
    return layout;
};

//*************Get List Parameter Dialog*******************************//
// code: PyAMS python code, e.g.
//   from pyams.models import Resistor
//   Rc1 = Resistor("Vcc", "Out1")
//   Rc1.setParams("R=1KΩ")
// Returns a Promise resolved with a JSON object describing every model created by the code:
//   { models: [ { name:"Rc1", class:"Resistor", init:[{name:"p",value:"Vcc"},...],
//                 setParams:["R=1KΩ"], signals:[...],
//                 params:[{name:"R", value:1000, default:1000, unit:"Ω", description:"Resistance", changed:false}] } ],
//     error: null }
// (JSON.stringify(result, null, 2) gives the text of the .json file)
self.getListParameter = function(code) {
    return new Promise((resolve, reject) => {
        if (typeof vscode === 'undefined') {
            reject('vscode API not available');
            return;
        }
        self._listParameterResolve = resolve;
        self._listParameterReject = reject;
        vscode.postMessage({
            type: 'getListParameter',
            code: code
        });
    });
}
//*************Signal dialog for PyAMS code*******************//
// data: result of getListParameter(code); preSelected: e.g. "R1.I" or a node name ("Vcc").
// onSubmit receives { selectedSignal, selectedFunction, selectedKind, selectedNodes }; options.digital lists the dsignal.
self.getSignalDialog = function(data, preSelected, acUsed, onSubmit, onCancel, options) {
    if (typeof signalDialog === 'undefined' || !signalDialog) {
        signalDialog = new fSignalDialog(self);
    }
    signalDialog.onSubmit = onSubmit || null;
    signalDialog.onCancel = onCancel || null;
    signalDialog.digital = !!(options && options.digital);     // list the digital signals (dsignal) too
    signalDialog.initData(data, preSelected, acUsed);
    signalDialog.show();
};

//*************Parameter selection dialog for PyAMS code*******************//
// data: result of getListParameter(code); preSelected: e.g. "R1.R".
// onSubmit(selected, info): selected = "R1.R", info = {element, class, param, value, default, unit, description}.
self.getElementDialog = function(data, preSelected, onSubmit, onCancel) {
    if (typeof elementDialog === 'undefined' || !elementDialog) {
        elementDialog = new fElementDialog(self);
    }
    elementDialog.onSubmit = onSubmit || null;
    elementDialog.onCancel = onCancel || null;
    elementDialog.initData(data, preSelected);
    elementDialog.show();
};

//*************Parameters dialog (edit the values returned by getListParameter)*******************//
// data: result of getListParameter(code). onSubmit receives only the values that differ from their default.
self.getParametersDialog = function(data, onSubmit, onCancel) {
    if (typeof listParametersDialog === 'undefined' || !listParametersDialog) {
        listParametersDialog = new fListParametersDialog(self);
    }
    listParametersDialog.setCallbacks(onSubmit, onCancel);
    listParametersDialog.initData(data);
    listParametersDialog.show();
};

//*************Options dialog (simulation options: reltol, vntol, ... order)*******************//
// current: options already set, e.g. { uic: true }.
// Resolves with { options: [ { name, type, default, value, description } ] } for getOptionsDialog.
self.getOptions = function(current) {
    current = current || {};
    return Promise.resolve({
        options: PYAMS_OPTIONS.map(function(d) {
            var o = {};
            for (var k in d) o[k] = d[k];
            o.value = Object.prototype.hasOwnProperty.call(current, d.name) ? current[d.name] : d['default'];
            return o;
        })
    });
};
// onSubmit receives { options: {only the values that differ from their default}, python: "uic=True, lte=0.001" }.
self.getOptionsDialog = function(data, onSubmit, onCancel) {
    if (typeof optionsDialog === 'undefined' || !optionsDialog) {
        optionsDialog = new fOptionsDialog(self);
    }
    optionsDialog.setCallbacks(onSubmit, onCancel);
    optionsDialog.initData(data);
    optionsDialog.show();
};

//*************Create properties and symbols panel*******************//
propertiesPanel = new fpropertiesPanel(self);
symbolsPanel = new fsymbolsPanel(self);

         
         
//self.grid.zoom = 3;
//self.grid.pageSize(1500, 1500);
//self.grid.includeGridChange();

         
}
//-------------------------------------------------creat page of drawing circuit or symbol-----------------------------------//
let drawing;
function creatPage(div) {
var d;
function resizeCanvas() {
var w = document.getElementById(div).offsetWidth - 20;
var h = document.getElementById(div).offsetHeight - 20;
d.setSize(w,h);
}
d = new fdrawing(div);
window.addEventListener('resize', resizeCanvas, false);
resizeCanvas();
return d;
}




window.addEventListener('DOMContentLoaded', () => {
    drawing = creatPage("content");
});



