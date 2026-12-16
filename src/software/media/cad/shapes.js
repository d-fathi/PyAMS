/*
#------------------------------------------------------------------------------------------------
# Name:        shapes.js
# Author:      d.fathi
# Created:     28/05/2021
# Update:      30/07/2026
# Copyright:   (c) PyAMS 2026
# Licence:     free
#-------------------------------------------------------------------------------------------------
*/

//-------------------------element of select----------------------------------------------------------//

function rectOfSelectAll(p) {
    document.getElementById("select").setAttribute("d", "M " + p.xo + " " + p.yo + " L " + p.xo + " " + p.y + " L " + p.x + " " + p.y + " L " + p.x + " " + p.yo + " L " + p.xo + " " + p.yo);
}


//-----------------------functions of move and down shapes------------------------------------------// 

function evtDown(self) {

    switch (self.selectedElement.getAttribute("name")) {
        case "rect":
        case "image":
	    case "liveScope":
	    case "liveWidget":
	    case "codePy":
        case "codeHTML":
        case "formula":
      	case "analysis":
      	case "ioparam":
              self.offset.x -= parseInt(self.selectedElement.getAttribute("x"));
              self.offset.y -= parseInt(self.selectedElement.getAttribute("y"));
        break;

    case 'text':
    case 'param':
    case '.param':
    case 'modelSpice':
    case 'ref':
        self.offset.x -= parseInt(self.selectedElement.getAttribute("x"));
        self.offset.y -= parseInt(self.selectedElement.getAttribute("y"));
        break;

    case "ellipse":
        self.offset.x -= parseInt(self.selectedElement.getAttribute("cx"));
        self.offset.y -= parseInt(self.selectedElement.getAttribute("cy"));
        break;

    case "arc":
        self.offset.x -= parseFloat(self.selectedElement.getAttribute("cx"));
        self.offset.y -= parseFloat(self.selectedElement.getAttribute("cy"));
        break;

    case "part":
        self.offset.x -= parseInt(self.selectedElement.getAttribute("x"));
        self.offset.y -= parseInt(self.selectedElement.getAttribute("y"));
        self.offset.x = self.pr * Math.round(self.offset.x / self.pr);
        self.offset.y = self.pr * Math.round(self.offset.y / self.pr);
        break;

   case "probe":
        self.offset.x -= parseInt(self.selectedElement.getAttribute("x"));
        self.offset.y -= parseInt(self.selectedElement.getAttribute("y"));
        break;

    case "pin":
        self.offset.x = self.pr * Math.round(self.offset.x / self.pr);
        self.offset.y = self.pr * Math.round(self.offset.y / self.pr);

        break;

	case "polygon":
	   self.points = getArrayPoints(self.selectedElement);
	   break;

    case "net":
        self.px = self.pr;
        getPolyPointsOfNet(self);
        break;
    }

//*****showDescriptionElemSelectInPanel(self.selectedElement);

}

function evtMouve(self) {
    var x = (self.coord.x - self.offset.x);
    var y = (self.coord.y - self.offset.y);
    var appDscription = true;
    self.px = 1;



    switch (self.selectedElement.getAttribute("name")) {
    case "rect":
    case "image":
        self.selectedElement.setAttribute("x", x);
        self.selectedElement.setAttribute("y", y);
        break;

	case "analysis":
        appDscription = false;
    case "liveScope":
    case "liveWidget":
    case "codeHTML":
    case "formula":
	case "codePy":
        self.selectedElement.setAttribute("x", x);
        self.selectedElement.setAttribute("y", y);
		self.selectedElement.setAttribute("transform", "translate(" + x + "," + y + ")");
		break;

    case 'text':
    case 'param':
    case '.param':
    case 'modelSpice':
    case 'ref':
        self.selectedElement.setAttribute("x", x);
        self.selectedElement.setAttribute("y", y);
        var r=self.selectedElement.getAttribute("r");
        self.selectedElement.setAttribute("transform", 'rotate(' + r + ' ' + x + ' ' + y + ')');
        break;

    case "ellipse":
        self.selectedElement.setAttribute("cx", x);
        self.selectedElement.setAttribute("cy", y);
        break;

    case "polyline":
        self.selectedElement.setAttribute("points", polylineToAttribute(self.points, x, y));
        break;

    case "polygon":
        self.selectedElement.setAttribute("points", polylineToAttribute(self.points, x, y));
        break;

    case "net":
        self.px = self.pr;
        setPolyPointsNetDierction(self);
        self.selectedElement.setAttribute("points", polylineToAttribute(self.points, 0, 0));
        break;

    case "pin":
	    self.px = self.pr;
        self.points[0].x= self.pr * Math.round(self.points[0].x / self.pr);
		self.points[0].y= self.pr * Math.round(self.points[0].y / self.pr);
		self.points[1].x= self.pr * Math.round(self.points[1].x / self.pr);
		self.points[1].y= self.pr * Math.round(self.points[1].y / self.pr);
		x= self.pr * Math.round(x / self.pr);
		y= self.pr * Math.round(y / self.pr);
        self.selectedElement.setAttribute("points", polylineToAttribute(self.points, x, y));
        drawingPin(self.selectedElement);
        break;

    case "ioparam":
	    self.px = self.pr;
        setparamPos(x,y,self.selectedElement);
        break;

    case "arc":
	     self.arcPoints.cx= x;
		 self.arcPoints.cy= y;
         self.selectedElement.setAttribute("d", arcToAttribute(self.arcPoints, 0, 0));
         setArcPoints(self.selectedElement,self.arcPoints);
        break;

    case "part":
        self.px = self.pr;
        self.selectedElement.setAttribute("x", x);
        self.selectedElement.setAttribute("y", y);
        self.selectedElement.setAttribute('transform', "translate(" + x + "," + y + ")");
        movePartWithConnectNets(self);
		    findPosProb();
        appDscription = false;
        break;

    case "probe":
        self.selectedElement.setAttribute("x", x);
        self.selectedElement.setAttribute("y", y);
        self.selectedElement.setAttribute("transform", "translate(" + x + "," + y + ")");
		    findPosProb();
        break;
    }

    self.resize.setElement = self.selectedElement;
    
    
    self.resize.moveObject();
  //if(self.selectedElement)
    //******showDescriptionElemSelectInPanel(self.selectedElement);


	

}

//-------------------------Class  for creat, select and move shapes---------------------------------//

function fshapes(svg, setDrawing, width, height) {

    this.svg = svg;
    this.resize = 1;
    this.px = 1;
    this.pr = 5;
    this.drawing = setDrawing;
    this.svgElem = document.getElementById("svg");
    this.svgSym = document.getElementById("sym");
    this.coord = {
        x: 0,
        y: 0
    };
    this.design = {
        mouse: false,
        start: false,
        name: 'nonName',
        end: false
    };
    this.lsg = {
        elms: [],
        xo: 0,
        yo: 0,
        x: 0,
        y: 0,
        oldPos: [],
        move: false
    }; //list Select Group of Element
    this.selectAll = {
        used: false,
        xo: 0,
        yo: 0,
        x: 0,
        y: 0
    };

    this.selectedElement;
    this.offset;
    this.coord;
    this.points = [];
    this.part = '';
    this.setNetXDir = true;
    var self = this;

    const style = document.createElement('style');
    style.innerHTML = ".draggable {  cursor: move;  }";
    document.head.appendChild(style);

    this.displayDate = function (evt) {

        var etargSVG = evt;

        function getMousePosition(evt) {
            var CTM = etargSVG.getScreenCTM();
            return {
                x: self.px * Math.round(((evt.clientX - CTM.e) / (self.px * CTM.a))),
                y: self.px * Math.round(((evt.clientY - CTM.f) / (self.px * CTM.d)))
            };
        }

        evt.addEventListener('mousedown', startDrag);
        evt.addEventListener('mousemove', drag);
        evt.addEventListener('mouseup', endDrag);
        evt.addEventListener('mouseleave', endDrag);

        // Report the cursor position on the grid to VS Code (status bar)
        var posPending = null;
        var posLast = '';
        function sendPos(p) {
            try {
                if (typeof vscode === 'undefined' || !vscode.postMessage) return;
                var key = p ? p.x + ',' + p.y : '';
                if (key === posLast) return;
                posLast = key;
                vscode.postMessage({ type: 'cursorPos', pos: p });
            } catch (e) {}
        }
        evt.addEventListener('mousemove', function (ev) {
            if (posPending) return;
            posPending = requestAnimationFrame(function () {
                posPending = null;
                sendPos(getMousePosition(ev));
            });
        });
        evt.addEventListener('mouseleave', function () { sendPos(null); });

        // right mouse button: end the wire being drawn (or leave the wire tool)
        evt.addEventListener('contextmenu', function (ev) {
            if (!(self.design.mouse && self.design.name == 'net')) return;
            ev.preventDefault();
            // some systems send contextmenu on button down and again on button up
            if (ev.timeStamp - (self.lastNetFinish || -1000) < 400) return;
            if (self.design.start) { netFinishDrawing(self); self.lastNetFinish = ev.timeStamp; }
            else {
                var b = document.getElementById('btnSelect');
                if (b) b.click();   // back to the select tool
            }
        });

        function startDrag(evt) {
            if (evt.button === 2 && self.design.mouse) return;

            if (self.design.mouse) {
                designMouseDown(self, getMousePosition(evt));
                return;
            }

            self.selectAll.used = false;
            if (self.resize) {
                if (self.resize.selectEllipse(getMousePosition(evt)))
                    return;
            }
            self.resize.deletEllipse();

            self.offset = getMousePosition(evt);
			if (netAddInThisPos(getMousePosition(evt))) {
                designMouseDown(self, getMousePosition(evt));
                return;
            } else
            if (self.getPosCriticalElement(evt.target)) {
                //	if()
                self.selectedElement = self.setCritElem;
                if (!thisSelectElemItInGroup(self, self.selectedElement)) {
                    if (self.resize) {
                        self.resize.setElement = self.setCritElem;
                        self.resize.creatEllipse();
                    }
                    clearSelectElms(self);
                }

                evtDown(self);

            } else  {
                var p=getMousePosition(evt);
                self.selectAll.used = true;
                self.selectAll.xo = p.x;
                self.selectAll.yo = p.y;
                self.selectAll.x = p.x;
                self.selectAll.y = p.y;
				//******showDescriptionElemSelectInPanel(null);
            }

         //   getListElementsAddToPageDescription();
        }

        function drag(evt) {
            if (self.design.mouse) {
                self.svgElem.style.cursor = 'crosshair';
                designMouseMouve(self, getMousePosition(evt));
                return;
            }

            if (self.resize)
                if (self.resize.select)
                    return;

            if (self.selectedElement) {
                self.svgElem.style.cursor = getCursor(self, true);
                evt.preventDefault();
                self.coord = getMousePosition(evt);
                if (moveElemGroup(self))
                    return;
                evtMouve(self);
            } else {
                self.offset = getMousePosition(evt);
                if (self.resize.cursorInEllps(self.offset))
                    getCursorByResize(self.resize);
				else if(netItIsPosOfPin(getMousePosition(evt)))
					self.svgElem.style.cursor = 'crosshair';
                else if (self.getPosCriticalElement(evt.target))
                    self.svgElem.style.cursor = getCursor(self, false);
                else
				{
                    self.svgElem.style.cursor = 'default';
					//showDescriptionElemSelectInPanel(null);
				}
            }

            if (self.selectAll.used) {
                var p = getMousePosition(evt);
                self.selectAll.x = p.x;
                self.selectAll.y = p.y;
                rectOfSelectAll(self.selectAll);
            } else {
                self.selectAll.xo = 0;
                self.selectAll.yo = 0;
                self.selectAll.x = 0;
                self.selectAll.y = 0;
                rectOfSelectAll(self.selectAll);
            }


        }

        function endDrag(evt) {
            if (evt.button === 2 && self.design.mouse) return;
            self.coord = getMousePosition(evt);
            upElemGroup(self);
            if (self.selectedElement && itMouved(self))
                self.drawing.saveData('Move :' + self.selectedElement.getAttribute("name"));
            self.selectedElement = null;
            if (self.selectAll.used)
                selectElementsInRect(self, self.selectAll);
            self.selectAll.used = false;
            refNetWithPart();
			showPolarity(drawing.showPolarity);
            drawing.partUp = false;
		//	      getListElementsAddToPageDescription();
        }

    }

    this.addElement = function (element) {

        function getRandomInt(max) {
            return Math.floor(Math.random() * max) * 10;
        }

        var svg = document.getElementById("sym");



        switch (element) {
        case 'ellipse':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'ellipse');
            newElement.style.stroke = "#2196f3";
            newElement.style.fill = "#ff7b00";
            newElement.style.strokeWidth = "1px";
            newElement.setAttribute("class", "draggable");
            newElement.setAttribute("name", "ellipse");
            newElement.setAttribute("cx", 50 + getRandomInt(5));
            newElement.setAttribute("cy", 50 + getRandomInt(5));
            newElement.setAttribute("rx", 60);
            newElement.setAttribute("ry", 60);
            svg.appendChild(newElement);
            break;

        case 'arc':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'path');
            newElement.style.stroke = "#2196f3";
            newElement.style.fill = "none";

            newElement.style.strokeWidth = "1px";
            newElement.setAttribute("class", "arc");
            newElement.setAttribute("name", "arc");
            newElement.setAttribute("d", f_svg_ellipse_arc([50 + getRandomInt(5), 50 + getRandomInt(5)], [60, 60], [pi/2, pi],0));

			self.arcPoints={
				           cx: 50+getRandomInt(5),
						   cy: 50+getRandomInt(5),
			               rx: 60,ry: 60,
						   startAngle: pi/2,deltaAngle: pi, endAngle: pi
						   };
			setArcPoints(newElement,self.arcPoints);
			svg.appendChild(newElement);
            break;

        case 'rect':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'rect');
            newElement.style.stroke = "#2196f3";
            newElement.style.fill = "#ff7b00";
            newElement.style.strokeWidth = "1px";
            newElement.setAttribute("class", "draggable");  //draggable shadow
            newElement.setAttribute("x", 50+getRandomInt(5));
            newElement.setAttribute("y", 50+getRandomInt(5));
            newElement.setAttribute("name", "rect");
            newElement.setAttribute("width", 120);
            newElement.setAttribute("height", 80);
            svg.appendChild(newElement);
            break;

        case 'image':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'image');
            newElement.style.stroke = "#2196f3";
            newElement.style.fill = "#ff7b00";
            newElement.style.strokeWidth = "1px";
            newElement.setAttribute("class", "draggable");  //draggable shadow
            newElement.setAttribute("x", 50+getRandomInt(5));
            newElement.setAttribute("y", 50+getRandomInt(5));
            newElement.setAttribute("name", "image");
            newElement.setAttribute("width", 40);
            newElement.setAttribute("height",40);
            newElement.setAttribute("preserveAspectRatio","none");
            newElement.setAttribute("href", data_logo_svg);
            svg.appendChild(newElement);
            break;




        case 'liveWidget':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
            newElement.setAttribute('transform', "translate(10,10)");
            newElement.setAttribute("x", 10);
            newElement.setAttribute("y", 10);
            newElement.setAttribute("class", "liveWidget");
            newElement.setAttribute("name", "liveWidget");
            addLiveWidget(newElement);
            svg.appendChild(newElement);
            break;

        case 'liveScope':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
            newElement.setAttribute('transform', "translate(10,10)");
            newElement.setAttribute("x", 10);
            newElement.setAttribute("y", 10);
            newElement.setAttribute("width", 200);
            newElement.setAttribute("height", 150);
            newElement.setAttribute("class", "liveScope");
            newElement.setAttribute("name", "liveScope");
            addLiveScope(newElement);
            svg.appendChild(newElement);
            modifedSizeLiveScope(newElement);
            break;

        case "codeHTML":
            self.px = self.pr;
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
            newElement.setAttribute('transform', "translate(10,10)");
            newElement.setAttribute("x", 10);
            newElement.setAttribute("y", 10);
            newElement.setAttribute("title", "codeHTML");
            newElement.setAttribute("width", 200);
            newElement.setAttribute("height", 100);
            newElement.setAttribute("class", "codeHTML");
            newElement.setAttribute("name", "codeHTML");
            newElement.setAttribute("rot", "0");
            addCodeHtml(newElement);
            svg.appendChild(newElement);
            modifedSizeCodeHtml(newElement);
      //newPlots(newElement);
            break;

        case "formula":
            self.px = self.pr;
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
            newElement.setAttribute('transform', "translate(10,10)");
            newElement.setAttribute("x", 10);
            newElement.setAttribute("y", 10);
            newElement.setAttribute("title", "Formula");
            newElement.setAttribute("width", 100);
            newElement.setAttribute("height", 30);
            newElement.setAttribute("class", "formula");
            newElement.setAttribute("name", "formula");
            newElement.setAttribute("rot", "0");
            addFormula(newElement);
            svg.appendChild(newElement);
            renderFormula(newElement);
            break;

        case 'codePy':
		    self.px = self.pr;
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
			newElement.setAttribute('transform', "translate(10,10)");
            newElement.setAttribute("x", 10);
            newElement.setAttribute("y", 10);
			newElement.setAttribute("title", "CodePy");
            newElement.setAttribute("width", 100);
            newElement.setAttribute("height", 50);
            newElement.setAttribute("class", "codePy");
            newElement.setAttribute("name", "codePy");
			newElement.setAttribute("rot", "0");


            addCode(newElement);
            svg.appendChild(newElement);
			addCodeMirror();
			modifedSizeCodePy(newElement);
			//newPlots(newElement);
            break;

		case 'analysis':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
			newElement.setAttribute('transform', "translate(10,10)");
            newElement.setAttribute("x", 10);
            newElement.setAttribute("y", 10);
            newElement.setAttribute("width", 145);
            newElement.setAttribute("height", 145);
            newElement.setAttribute("class", "analysis");
            newElement.setAttribute("name", "analysis");
			addAnalysis(newElement);
            addPlotAnalysis(newElement);
            svg.appendChild(newElement);
			newPlots(newElement);
			modifedSizeAnalysis(newElement);
            break;

        case 'text':
        case 'param':
        case '.param':
        case 'modelSpice':
        case 'ref':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'text');
            //  newElement.style.stroke = "#000000";
            if ((element == 'text')||(element == '.param')){
                newElement.style.fill = "#ff7b00";
				        newElement.style.fontWeight="normal";
				        newElement.style.fontStyle="normal";
			      }
            else
            newElement.style.fill = "#11a229";
            newElement.style.fontSize = "10";
            newElement.style.fontFamily = "Times New Roman";
            newElement.setAttribute("class", "draggable");
            newElement.setAttribute("name", element);
            newElement.setAttribute("x", 100);
            newElement.setAttribute("y", 100);
            newElement.setAttribute("r", 0);
			newElement.setAttribute("rtemp", 0);
          //  newElement.setAttribute("alignment-baseline","middle");
            newElement.textContent = getTextContentByType(element);
            if(element=='param')
            {
                // bind chosen by the toolbar button: param (setParams) | init (constructor argument) | method (El.name(value))
                var bindNew = (typeof pendingParamBind !== 'undefined' && pendingParamBind) ? pendingParamBind : 'param';
                pendingParamBind = 'param';
                // initial state of the element: see PARAM_DEFAULTS in codePy.js
                var dflt = PARAM_DEFAULTS[bindNew] || PARAM_DEFAULTS.param;
                newElement.setAttribute("paramname", dflt.name);
                newElement.setAttribute("paramvalue", dflt.value);
                newElement.setAttribute("show", "Name and value");
                if (bindNew !== 'param') {
                    newElement.setAttribute("bind", bindNew);   // 'param' is the default: no attribute
                    newElement.style.fill = dflt.color;
                    newElement.textContent = paramDisplayText(newElement);
                }
            }

            if(element=='modelSpice')
            {
                newElement.setAttribute("modelname", "modelname");
                newElement.setAttribute("modelfile", "None");
                newElement.setAttribute("modellist", "None");
            }
            newElement.setAttribute('transform', 'rotate(0 100 100)');
            svg.appendChild(newElement);
            break;

        case 'net':
        case 'polyline':
            if (element == 'net')
                self.px = self.pr;
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'polyline');
            var xo = 50 + getRandomInt(5);
            var yo = 50 + getRandomInt(5);
            var x = xo + 180;
            var y = yo + 140;
            newElement.setAttribute("points", xo + "," + yo + " " + x + "," + y);
            newElement.style.stroke = "#2196f3";
            newElement.style.strokeWidth = "1px";
            if (element == 'net'){
                newElement.style.stroke = "#630811";
                newElement.style.strokeWidth = "1.3px";
            }
            newElement.style.fill = "none";
            
            newElement.setAttribute("class", "polyline");
            newElement.setAttribute("name", element);
            svg.appendChild(newElement);
            break;

        case 'polygon':
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'polygon');
            var xo = 50 + getRandomInt(5);
            var yo = 50 + getRandomInt(5);
            var x = xo + 180;
            var y = yo + 140;
            newElement.setAttribute("points", xo + "," + yo + " " + x + "," + y);
            newElement.style.stroke = "#2196f3";
            newElement.style.fill = "#ff7b00";
            newElement.style.strokeWidth = "1px";
            newElement.setAttribute("class", "draggable");
            newElement.setAttribute("name", element);
            svg.appendChild(newElement);
            break;

        case 'cpath':
            // closed path: a polygon whose segments can be curved (see polyline.js)
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'path');
            newElement.style.stroke = "#2196f3";
            newElement.style.fill = "rgb(255, 255, 127)";
            newElement.style.strokeWidth = "1px";
            newElement.setAttribute("class", "draggable");
            newElement.setAttribute("name", "polygon");
            newElement.setAttribute("bulges", "0,1,0,0");
            newElement.setAttribute("points", "50,50 60,50 60,70 50,70");
            svg.appendChild(newElement);
            break;

        case 'getPart':
            alert(document.getElementById("sym").innerHTML);
            break;

        case 'part':
            self.px = self.pr;
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
            newElement.setAttribute("x", 0);
            newElement.setAttribute("y", 0);
            newElement.setAttribute('transform', "translate(0,0)");
            newElement.setAttribute("width", 145);
            newElement.setAttribute("height", 145);
            newElement.setAttribute("class", "part");
            newElement.setAttribute("name", "part");
            newPart(newElement, self.part);
            svg.appendChild(newElement);
            addName(newElement);
            updateInternalParts(newElement);
			updateVarPin(newElement);
            break;

	     case 'probe':
		    var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
            newElement.setAttribute("x", 0);
            newElement.setAttribute("y", 0);
			newElement.setAttribute("width", 100);
            newElement.setAttribute("height", 100);
            newElement.setAttribute('transform', "translate(0,0)");
            newElement.setAttribute("class", "probe");
			newElement.setAttribute("name", "probe");
			newElement.setAttribute("display","All");
			newProbe(newElement);
            svg.appendChild(newElement);
			structProbe(svg.lastChild);
            break;

        case 'pin':
            self.px = self.pr;
            var newElement = document.createElementNS("http://www.w3.org/2000/svg", 'g');
            var xo = 50 + getRandomInt(4);
            var yo = 50 + getRandomInt(4);
            var x = xo;
            var y = yo + 20;
            newElement.setAttribute("points", xo + "," + yo + " " + x + "," + y);
            newElement.setAttribute("class", "polyline");
            newElement.setAttribute("name", "pin");
			newElement.setAttribute("type", "simple");

            var newElement1 = document.createElementNS("http://www.w3.org/2000/svg", 'polyline');
            newElement1.style.stroke = "#ff0000";
            newElement1.style.strokeWidth = "1px";
            newElement.appendChild(newElement1);

            var newElement2 = document.createElementNS("http://www.w3.org/2000/svg", 'rect');
            newElement2.style.stroke = "#00ff00";
            newElement2.style.fill = "none";
            newElement2.style.strokeWidth = "1px";
            newElement2.setAttribute("width", 6);
            newElement2.setAttribute("height", 6);
            newElement2.setAttribute("class", "pin");
            newElement.appendChild(newElement2);

            var els = document.getElementById(self.svg).getElementsByClassName("pin");

            var newElement3 = document.createElementNS("http://www.w3.org/2000/svg", 'text');
            newElement3.style.fontSize = "7px";
            newElement3.style.fontFamily = "Arial";
            newElement3.style.display = "block";
			newElement3.style.fill="#000000";
            newElement3.setAttribute("r", 0);
            newElement3.textContent = 'pin' + (els.length + 1);
            newElement.appendChild(newElement3);



            var newElement4 = document.createElementNS("http://www.w3.org/2000/svg", 'text');
            newElement4.style.fontSize = "7px";
            newElement4.style.fontFamily = "Arial";
            newElement4.style.display = "block";
			      newElement4.style.fill="#000000";
            newElement4.setAttribute("r", 0);
            newElement4.textContent = ' ';
            newElement.appendChild(newElement4);

		    var newElement5 = document.createElementNS("http://www.w3.org/2000/svg", 'ellipse');
            newElement5.style.stroke = "#ff0000";
            newElement5.style.fill = "#ff0000";
            newElement5.style.strokeWidth = "1px";
            newElement5.setAttribute("cx", x);
            newElement5.setAttribute("cy", y);
            newElement5.setAttribute("rx", 3.5);
            newElement5.setAttribute("ry",3.5);
            newElement.appendChild(newElement5);




			var newElement6 = document.createElementNS("http://www.w3.org/2000/svg", 'polygon');
            newElement6.style.stroke = "#ff0000";
            newElement6.style.fill = "#ff0000";
            newElement6.style.strokeWidth = "1px";
            newElement.appendChild(newElement6);
            svg.appendChild(newElement);
            ///drawingPin(newElement);
            break;

		case 'ioparam':
		      svg.appendChild(addIOParam(100,100,'text','out'));
			break;

        }
      if(element!="net")
        drawing.activeBtnSelect();

    }

    self.getPosCriticalElement = function (evtTarget) {

        var els = document.getElementById(self.svg).getElementsByClassName("arc");
        self.arcPoints = [];
        for (var i = 0; i < els.length; i++) 
            if(els[i].parentElement.getAttribute("name")=="sym")
            {
            self.arcPoints=getArcPoints(els[i]);
            if (pointInArc(self.arcPoints, self.offset)) {
                self.setCritElem = els[i];
                return true;
            }
        }
        //******************************PolyLine**************************************************//
        //var els = document.getElementById(self.svg).getElementsByClassName("polyline");
		//

        //select the closest polyline or polygon to the mouse position
        var threshold = 2; // define a threshold distance for selection
        var els = document.getElementById("sym").children;
        var closestElem = null;
        var minDistance = Infinity;
        var bestPoints = null;
        var bestClosestPoint = null;

        for (var i = 0; i < els.length; i++) {
            if ((els[i].getAttribute("class") == 'polyline')||(els[i].getAttribute("name") == 'polygon')) {
                var points = getArrayPoints(els[i]);
                var result = getClosestPointOnPolyline(points, self.offset);
                
                if (result.distance < minDistance) {
                    minDistance = result.distance;
                    closestElem = els[i];
                    bestPoints = points;
                    bestClosestPoint = result.point;
                }
            }
        }

        // just check if the closest element is within the threshold distance
        if (closestElem && minDistance <= threshold) {
            self.setCritElem = closestElem;
            self.points = bestPoints;
            self.closestPoint = bestClosestPoint;   //the closest point on the polyline or polygon to the mouse position
            self.closestDistance = minDistance;     // the distance from the mouse position to the closest point on the polyline or polygon
            return true;
        }

        //no polyline or polygon is close enough to the mouse position
        self.setCritElem = null;
        self.closestPoint = null;
        self.closestDistance = null;


     //****************************************************end polyline******************************************************************//
        if (evtTarget.classList.contains('var')) {
			if(evtTarget.getAttribute("name")!="text")
            self.setCritElem = evtTarget;
            return true;
        }

        var els = document.getElementById(self.svg).getElementsByClassName("part");
        for (var i =  els.length-1; i >=0; i--)
            if (pointInRect(els[i], self.offset)) {
                self.setCritElem = els[i];
                return true;
            }

		var els = document.getElementById(self.svg).getElementsByClassName("probe");
        for (var i = els.length-1; i >=0 ; i--)
            if (pointInRect(els[i], self.offset)) {
                self.setCritElem = els[i];
                return true;
            }

		var els = document.getElementById(self.svg).getElementsByClassName("ioparam");
        for (var i = els.length-1; i >=0 ; i--)
            if (pointInIOParam(els[i], self.offset)) {
                self.setCritElem = els[i];
				console.log(i);
                return true;
            }





		var els = document.querySelectorAll('[name="analysis"]');
        for (var i = els.length-1; i >=0 ; i--)
            if (pointInRect(els[i], self.offset)) {
                self.setCritElem = els[i];
                return true;
            }

		// live widget (LED, switch, ...): found by position
		var els = document.querySelectorAll('[name="liveWidget"]');
        for (var i = els.length-1; i >=0 ; i--)
            if (pointInRect(els[i], self.offset)) {
                self.setCritElem = els[i];
                return true;
            }

		// live scope: found by position (the canvas inside the foreignObject is the event target)
		var els = document.querySelectorAll('[name="liveScope"]');
        for (var i = els.length-1; i >=0 ; i--)
            if (pointInRect(els[i], self.offset)) {
                self.setCritElem = els[i];
                return true;
            }




       var els = document.getElementsByClassName("formula");
        for (var i = els.length-1; i >=0 ; i--){
            if (pointInRect(els[i], self.offset)) {
                  self.setCritElem = els[i];
                  return true;
            }
        }

       var els = document.getElementsByClassName("codeHTML");
        for (var i = els.length-1; i >=0 ; i--){ 
            if (pointInRect(els[i], self.offset)) {
                  self.setCritElem = els[i];
                  return true;
            }
        }



        if (evtTarget.classList.contains('draggable')) {

			if(evtTarget.parentElement.getAttribute("name")=="sym")
			{
            self.setCritElem = evtTarget;
            return true;
			}
        }

        return false;
    };



    self.selectPolylines = function () {}


   this.displayDate(document.getElementById(self.svg));
}


