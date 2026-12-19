/*
#-------------------------------------------------------------------------------
# Name:        designByMouse.js
# Purpose:     Add and move elements in the design area
# Author:      d.fathi
# Created:     28/07/2021
# Update:      31/07/2026
# Copyright:  (c) PyAMS 2026
# Licence:    free (MIT)
#-------------------------------------------------------------------------------
*/


function addShape(nameShape) {
    drawing.shapes.design = {
        mouse: true,
        start: false,
        name: nameShape,
        end: false
    }
    elemNotByDown();
}
function elemNotByDown() {
    switch (drawing.shapes.design.name) {
    case 'probe':
	        drawing.shapes.addElement(drawing.shapes.design.name);
		    drawing.resize.setElement = drawing.shapes.svgSym.lastChild;
		    drawing.shapes.design.start = true;

		    break;
	case 'analysis':
	case 'liveScope':
	case 'liveWidget':
    case 'codeHTML':
    case 'formula':
	case 'codePy':
	      drawing.shapes.addElement(drawing.shapes.design.name);
	      drawing.shapes.design.start = true;
          drawing.resize.setElement = drawing.shapes.svgSym.lastChild;
	      break;
	case 'part':
	      drawing.shapes.design.start = true;
          drawing.resize.setElement = drawing.shapes.svgSym.lastChild;
	      break;

    case 'ioparam':
	      drawing.shapes.design.start = true;
        drawing.shapes.addElement(drawing.shapes.design.name);
		break;

    case 'pin':
        drawing.shapes.addElement(drawing.shapes.design.name);
        drawing.shapes.svgSym.lastChild;
        var xo =10;
        var yo =10;
        var x = xo+10;
        var y = yo;
        drawing.shapes.svgSym.lastChild.setAttribute("points", xo + "," + yo + " " + x + "," + y);
        drawing.shapes.resize.deletEllipse();
        drawingPin(drawing.shapes.svgSym.lastChild);
        drawing.shapes.design.start = true;
        drawing.resize.setElement = drawing.shapes.svgSym.lastChild;
        break;

    case 'image':
    case 'text':
    case 'param':
    case '.param':
    case 'modelSpice':
    case 'ref':

        if(multiRef() && drawing.shapes.design.name=='ref') {drawing.activeBtnSelect(); return;}
        if(multiModel() && drawing.shapes.design.name=='modelSpice') {drawing.activeBtnSelect(); return;}
        drawing.shapes.addElement(drawing.shapes.design.name);
        l=drawing.shapes.svgSym.lastChild;
        l.setAttribute("x", 10);
        l.setAttribute("y", 10);
        l.setAttribute("r", 0);
        l.setAttribute('transform', 'rotate(0 10 10)');
        drawing.shapes.design.start = true;
        drawing.resize.setElement = drawing.shapes.svgSym.lastChild;
        break;
    }
}
function designMouseDown(self, pos) {

   if((self.design.name=='net') && (self.design.start))
	{
   		self.points.push({x:pos.x,y:pos.y});
		  self.points.push({x:pos.x,y:pos.y});
      self.svgSym.lastChild.setAttribute("points",polylineToAttribute(self.points, 0, 0));
		  if (itConnect(self.svgSym.lastChild,self.points))
		  {
		   	self.design.start=false;
		  	// the wire tool stays active for the next wire (Esc / right click leaves it);
		  	// a wire started from a pin with the select tool ends the tool as before
		  	if(self.design.once) self.design.mouse=false;
			  drawing.saveData('Add :'+drawing.shapes.design.name);
      }

	return;
	}

    switch (self.design.name) {
    case 'ellipse':
        self.addElement(drawing.shapes.design.name);
        self.svgSym.lastChild;
        self.svgSym.lastChild.setAttribute("cx", pos.x);
        self.svgSym.lastChild.setAttribute("cy", pos.y);
        self.svgSym.lastChild.setAttribute("rx", 10);
        self.svgSym.lastChild.setAttribute("ry", 10);
        self.resize.deletEllipse();
        self.resize.setElement = drawing.shapes.svgSym.lastChild;
        self.resize.creatEllipse();
        self.design.start = true;
        break;

    case 'arc':
        self.addElement(drawing.shapes.design.name);
        self.resize.deletEllipse();
        self.resize.setElement = drawing.shapes.svgSym.lastChild;
        self.resize.creatEllipse();
        self.resize.ellps[0].x = pos.x;
        self.resize.ellps[0].y = pos.y;
        self.resize.ellps[3].x = pos.x + 30;
        self.resize.ellps[3].y = pos.y + 30;
        self.resize.pos = 3;
        self.resize.moveElementByPos();
        self.design.start = true;
        break;

    case 'rect':
        self.addElement(drawing.shapes.design.name);
        self.svgSym.lastChild;
        self.svgSym.lastChild.setAttribute("x", pos.x);
        self.svgSym.lastChild.setAttribute("y", pos.y);
        self.svgSym.lastChild.setAttribute("width", 10);
        self.svgSym.lastChild.setAttribute("height", 10);
        self.resize.deletEllipse();
        self.resize.setElement = drawing.shapes.svgSym.lastChild;
        self.resize.creatEllipse();
        self.design.start = true;
        break;

    case 'cpath':
        self.addElement('cpath');
        self.svgSym.lastChild.setAttribute("points", pos.x + "," + pos.y + " " + (pos.x + 10) + "," + pos.y + " " + (pos.x + 10) + "," + (pos.y + 20) + " " + pos.x + "," + (pos.y + 20));
        self.resize.deletEllipse();
        self.resize.setElement = drawing.shapes.svgSym.lastChild;
        self.resize.creatEllipse();
        self.design.start = true;
        break;

    case 'polyline':
  	case 'polygon':
        self.addElement(drawing.shapes.design.name);
        self.svgSym.lastChild;

        self.svgSym.lastChild.setAttribute("points", pos.x + "," + pos.y + " " + pos.x + "," + pos.y);
        self.resize.deletEllipse();

        self.resize.setElement = drawing.shapes.svgSym.lastChild;
        self.resize.creatEllipse();
        self.design.start = true;
        break;

    case 'net':
        self.addElement(drawing.shapes.design.name);
        self.svgSym.lastChild;
        self.points=[];
		    self.points.push({x:pos.x,y:pos.y});
		    self.points.push({x:pos.x,y:pos.y});
	    	self.points.push({x:pos.x,y:pos.y});
        self.svgSym.lastChild.setAttribute("points", pos.x + "," + pos.y + " " + pos.x + "," + pos.y);
	    	self.svgSym.lastChild.setAttribute("xdir",self.setNetXDir);
		    self.svgSym.lastChild.setAttribute("ref","n01");
		    self.svgSym.lastChild.setAttribute("parent",false);
	    	self.svgSym.lastChild.setAttribute("parentcolor",false);
		    self.svgSym.lastChild.setAttribute("used",false);
        self.resize.deletEllipse();
        self.design.start = true;
        break;
    }

}

function designMouseMouve(self, pos) {
    if (!drawing.shapes.design.start)
        return;

    switch (drawing.shapes.design.name) {
     case 'rect':
     case 'ellipse':
     case 'arc':
        self.resize.ellps[3].x = pos.x;
        self.resize.ellps[3].y = pos.y;
        self.resize.pos = 3;
        self.resize.moveElementByPos();
        break;

     case 'polyline':
	   case 'polygon':
        self.resize.ellps[1].x = pos.x;
        self.resize.ellps[1].y = pos.y;
        self.resize.pos = 1;
        self.resize.moveElementByPos();
        break;


	    case 'ioparam':
	        setparamPos(pos.x,pos.y,drawing.shapes.svgSym.lastChild);
	        break;

      case 'pin':
          var xo = pos.x;
          var yo = pos.y;
          var x = xo + 10;
          var y = yo;
          drawing.shapes.svgSym.lastChild.setAttribute("points", xo + "," + yo + " " + x + "," + y);
          drawingPin(drawing.shapes.svgSym.lastChild);
        break;

      case 'probe':
	  case 'part':
      case 'liveScope':
      case 'liveWidget':
      case 'codeHTML':
      case 'formula':
      case 'analysis':
	  case 'codePy':
	       var x=pos.x;
		   var y=pos.y;
	       drawing.shapes.svgSym.lastChild.setAttribute("x", x);
           drawing.shapes.svgSym.lastChild.setAttribute("y", y);
		   drawing.shapes.svgSym.lastChild.setAttribute('transform',"translate("+x+","+y+")");
		  break;
    case 'image':
    case 'text':
    case 'param':
    case '.param':
	case 'modelSpice':
  	case 'ref':
        l=drawing.shapes.svgSym.lastChild;
        l.setAttribute("x", pos.x);
        l.setAttribute("y", pos.y);
        l.setAttribute('transform', 'rotate(0 '+pos.x+' '+pos.y+')');
        drawing.shapes.design.start = true;
        drawing.resize.setElement = drawing.shapes.svgSym.lastChild;
        break;

  	case 'net':
	     var n=self.points.length-1
	     self.points[n]={x:pos.x,y:pos.y};
	     setDirectionNetByType(self.points,self.setNetXDir);
	     self.svgSym.lastChild.setAttribute("points", polylineToAttribute(self.points, 0, 0));
	     break;
    }
}

// End the wire being drawn (Esc or right mouse button).  The last point
// (the one following the cursor) is kept, so the wire ends where the cursor is.
// A wire of zero length is removed.  The wire tool stays active.
function netFinishDrawing(self)
{
  var elem=self.svgSym.lastChild;
  var p=self.points.map(function(q){return {x:q.x,y:q.y};});
  p=netSimplifyPoints(p);
  self.design.start=false;
  if(p.length<2 || (p[0].x==p[p.length-1].x && p[0].y==p[p.length-1].y && p.length==2))
  {
    elem.remove();
    return;
  }
  elem.setAttribute("points",polylineToAttribute(p, 0, 0));
  elem.setAttribute("xdir",(p[0].x==p[1].x)?'true':'false');
  drawing.saveData('Add :net');
}

function designMouseUp(self, pos) {
	if(drawing.shapes.design.name=='net')
	{
	  if(drawing.shapes.design.start) return;
	  if(!drawing.shapes.design.once) return;     // the wire tool stays active
	}

	var placedFormula = null;
	if(drawing.shapes.design.mouse && drawing.shapes.design.name=='formula')
	  placedFormula = drawing.resize.setElement;

	if(drawing.shapes.design.mouse) 
 	  drawing.saveData('Add :'+drawing.shapes.design.name);

	// a new formula: open the editor at once
	if(placedFormula && placedFormula.getAttribute && placedFormula.getAttribute('name')=='formula')
	  setTimeout(function(){ openFormulaEditor(placedFormula); }, 0);
    
    drawing.shapes.design.mouse = false;
    drawing.shapes.design.start = false;
}
