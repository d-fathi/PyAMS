/*
 * liveCurrent - animation of the current flow during the live simulation.
 *
 * Moving dots run along the wires and the pins of the parts, in the direction of the conventional current
 * (from + to -), faster when the current is larger. The Python session sends, for every element, the current
 * that flows INTO it at each of its nodes ({"event":"currents","values":{"R1":{"out":0.01,"0":-0.01}}});
 * here the current of every wire segment is found from them (Kirchhoff's current law on the wires of each net).
 *
 * The dots are drawn in their own group (#liveFlow) of the page svg, outside #sym, so they are never saved in the file.
 *
 *   liveCurrent.setEnabled(bool) / isEnabled()   the "Current flow" option of the Live panel
 *   liveCurrent.begin()      build the wire graph of the drawing (call when a run starts)
 *   liveCurrent.update(vals) new currents from Python
 *   liveCurrent.pause(bool)  freeze / release the motion
 *   liveCurrent.end()        remove the dots
 */
var liveCurrent = (function () {
    'use strict';
    var api = {};
    var enabled = false, active = false, paused = false;
    var layer = null, nets = [], stubs = [], raf = 0, lastT = 0;
    var MIN_I = 1e-9;                      // below this the current is not shown (numerical noise)
    var NS = 'http://www.w3.org/2000/svg';

    // ------------------------------------------------------------------ geometry helpers
    function pairs(str) {
        var n = String(str || '').trim().split(/[\s,]+/).map(Number), p = [];
        for (var i = 0; i + 1 < n.length; i += 2) if (isFinite(n[i]) && isFinite(n[i + 1])) p.push([n[i], n[i + 1]]);
        return p;
    }
    function key(p) { return (Math.round(p[0] * 100) / 100) + ',' + (Math.round(p[1] * 100) / 100); }
    function onSegment(p, a, b) {            // p strictly inside the segment a-b
        var dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy;
        if (len2 < 1e-9) return -1;
        var t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2;
        if (t <= 1e-6 || t >= 1 - 1e-6) return -1;
        var cx = a[0] + t * dx - p[0], cy = a[1] + t * dy - p[1];
        return (cx * cx + cy * cy < 0.01) ? t : -1;
    }
    function toGlobal(part, p) {
        try {
            var tl = part.transform.baseVal;
            if (tl.numberOfItems) { var m = tl.consolidate().matrix; return [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; }
        } catch (e) {}
        return [p[0], p[1]];
    }
    function line(cls) {
        var l = document.createElementNS(NS, 'line');
        l.setAttribute('class', cls || 'liveFlowDots');
        l.setAttribute('stroke', '#ffd400'); l.setAttribute('stroke-width', '2.6');
        l.setAttribute('stroke-linecap', 'round'); l.setAttribute('stroke-dasharray', '0.01 6');
        l.setAttribute('fill', 'none'); l.setAttribute('pointer-events', 'none');
        l.style.filter = 'drop-shadow(0 0 1.2px rgba(60,30,0,.9))';
        l.style.display = 'none';
        return l;
    }
    function seg(a, b) {
        var l = line();
        l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
        layer.appendChild(l);
        return { el: l, off: 0, flow: 0, dir: 1, speed: 0 };
    }

    // ------------------------------------------------------------------ the wire graph of every net
    function build() {
        var svg = document.getElementById('sym').ownerSVGElement;
        layer = document.getElementById('liveFlow');
        if (layer) layer.parentNode.removeChild(layer);
        layer = document.createElementNS(NS, 'g');
        layer.setAttribute('id', 'liveFlow'); layer.setAttribute('pointer-events', 'none');
        svg.appendChild(layer);
        nets = []; stubs = [];

        // wires by net id
        var byId = {}, idRef = {};
        Array.prototype.forEach.call(document.querySelectorAll('#sym polyline[name="net"]'), function (w) {
            var id = w.getAttribute('id'); if (id === null) return;
            var ref = w.getAttribute('ref'), pts = pairs(w.getAttribute('points'));
            idRef[id] = ref;
            // wires with the same net name are one electrical node (several wires can be joined at a T)
            (byId[ref] = byId[ref] || { id: ref, ref: ref, segs: [], pins: [] });
            for (var i = 0; i + 1 < pts.length; i++) byId[ref].segs.push([pts[i], pts[i + 1]]);
        });

        // pins of the simulated parts (std parts: ground, ports ... carry no current)
        var counts = {};
        Array.prototype.forEach.call(document.querySelectorAll('#sym g.part'), function (part) {
            var sym; try { sym = getPartModel(part); } catch (e) { return; }
            if (!sym || !sym.device || sym.device.type === 'std') return;
            var sref = part.getAttribute('sref'), pins;
            try { pins = getListPins(part); } catch (e) { return; }
            pins.forEach(function (pin) {
                var g = pin.elem;
                if (!g.childNodes[1] || g.childNodes[1].style.display !== 'none') return;     // not connected
                var net = byId[idRef[g.getAttribute('netId')]];
                if (!net) return;
                var p = pairs(g.getAttribute('points'));
                if (p.length < 2) return;
                var a = toGlobal(part, p[0]), b = toGlobal(part, p[1]);
                var node = net.ref, ck = sref + '|' + node;
                counts[ck] = (counts[ck] || 0) + 1;
                net.pins.push({ sref: sref, node: node, a: a, b: b, first: counts[ck] === 1 });
            });
        });

        Object.keys(byId).forEach(function (id) {
            var net = byId[id];
            if (!net.pins.length) return;
            // special points: ends of the segments and the connection points of the pins
            var special = [];
            net.segs.forEach(function (s) { special.push(s[0], s[1]); });
            net.pins.forEach(function (p) { special.push(p.a); });
            var nodes = {}, edges = [];
            function node(p) { var k = key(p); return nodes[k] || (nodes[k] = { k: k, p: p, adj: [], d: 0 }); }
            net.segs.forEach(function (s) {
                var cuts = [{ t: 0, p: s[0] }, { t: 1, p: s[1] }];
                special.forEach(function (q) { var t = onSegment(q, s[0], s[1]); if (t > 0) cuts.push({ t: t, p: q }); });
                cuts.sort(function (x, y) { return x.t - y.t; });
                for (var i = 0; i + 1 < cuts.length; i++) {
                    var A = node(cuts[i].p), B = node(cuts[i + 1].p);
                    if (A === B) continue;
                    var e = seg(A.p, B.p); e.a = A; e.b = B;
                    A.adj.push(e); B.adj.push(e); edges.push(e);
                }
            });
            net.nodes = nodes; net.edges = edges;
            net.pins.forEach(function (p) {
                p.node_g = nodes[key(p.a)];
                p.stub = seg(p.a, p.b);
                stubs.push(p.stub);
            });
            // spanning tree of every connected piece (loops of a net get no current)
            var seen = {}, order = [];
            Object.keys(nodes).forEach(function (k) {
                if (seen[k]) return;
                seen[k] = true;
                var stack = [nodes[k]]; nodes[k].parent = null;
                while (stack.length) {
                    var v = stack.pop(); order.push(v);
                    v.adj.forEach(function (e) {
                        var w = (e.a === v) ? e.b : e.a;
                        if (seen[w.k]) return;
                        seen[w.k] = true; w.parent = v; w.pedge = e; stack.push(w);
                    });
                }
            });
            net.order = order;
            nets.push(net);
        });
    }

    // ------------------------------------------------------------------ currents -> flow of every segment
    var lastValues = null, mo = null, rebuildTimer = 0;
    api.update = function (values) {
        if (!active || !layer || !values) return;
        lastValues = values;
        nets.forEach(function (net) {
            Object.keys(net.nodes).forEach(function (k) { net.nodes[k].d = 0; });
            net.pins.forEach(function (p) {
                var i = (values[p.sref] && p.first) ? (values[p.sref][p.node] || 0) : 0;   // current into the element
                p.I = i;
                if (p.node_g) p.node_g.d += i;
                p.stub.flow = i;                                                         // connection point -> inside
            });
            net.edges.forEach(function (e) { e.flow = 0; });
            net.order.forEach(function (v) { v.sub = v.d; });
            for (var j = net.order.length - 1; j >= 0; j--) {
                var w = net.order[j];
                if (w.parent) {
                    w.parent.sub += w.sub;
                    // the current that goes from the parent to w supplies everything below w
                    w.pedge.flow = (w.pedge.a === w.parent) ? w.sub : -w.sub;              // + : a -> b
                }
            }
        });
        paint();
    };

    function paint() {
        var all = [];
        nets.forEach(function (n) { n.edges.forEach(function (e) { all.push(e); }); });
        stubs.forEach(function (s) { all.push(s); });
        all.forEach(function (e) {
            var a = Math.abs(e.flow);
            e.el.style.display = '';
            if (a > 0) e.dir = e.flow > 0 ? 1 : -1;
            // the dots slow down as the current falls: 24 units/s at 100 mA and above, 0 (stopped) at 1 uA and below
            e.speed = a > 1e-6 ? 24 * Math.min(1, (Math.log(a) / Math.LN10 + 6) / 5) : 0;
        });
        kick();
    }

    // ------------------------------------------------------------------ animation
    function frame(now) {
        raf = 0;
        if (!active) return;
        var dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0; lastT = now;
        if (!paused) {
            var move = function (e) {
                if (!e.speed) return;
                e.off -= e.dir * e.speed * dt;
                e.el.setAttribute('stroke-dashoffset', e.off.toFixed(2));
            };
            nets.forEach(function (n) { n.edges.forEach(move); });
            stubs.forEach(move);
        }
        kick();
    }
    function kick() { if (!raf && active) raf = requestAnimationFrame(frame); }

    // ------------------------------------------------------------------ control
    api.setEnabled = function (on) { enabled = !!on; if (!enabled) api.end(); };
    api.isEnabled = function () { return enabled; };
    // the circuit was edited while the simulation runs (a wire or a part was moved): rebuild the graph
    function watch() {
        unwatch();
        var sym = document.getElementById('sym'); if (!sym || typeof MutationObserver === 'undefined') return;
        mo = new MutationObserver(function () {
            if (!active) return;
            if (rebuildTimer) clearTimeout(rebuildTimer);
            rebuildTimer = setTimeout(function () {
                rebuildTimer = 0;
                if (!active) return;
                try { build(); if (lastValues) api.update(lastValues); } catch (e) { console.error('liveCurrent', e); }
            }, 120);
        });
        mo.observe(sym, { childList: true, subtree: true, attributes: true, attributeFilter: ['points', 'transform', 'd', 'x1', 'y1', 'x2', 'y2'] });
    }
    function unwatch() { if (mo) { mo.disconnect(); mo = null; } if (rebuildTimer) { clearTimeout(rebuildTimer); rebuildTimer = 0; } }
    api.begin = function () {
        api.end();
        if (!enabled) return false;
        try { build(); } catch (e) { console.error('liveCurrent', e); layer = null; return false; }
        active = true; paused = false; lastT = 0; lastValues = null;
        watch();
        return true;
    };
    api.pause = function (p) { paused = !!p; lastT = 0; };
    api.end = function () {
        active = false; unwatch(); lastValues = null;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        var l = document.getElementById('liveFlow'); if (l && l.parentNode) l.parentNode.removeChild(l);
        layer = null; nets = []; stubs = [];
    };
    api.isActive = function () { return active; };
    api._flows = function () { var o = []; nets.forEach(function (n) { n.edges.forEach(function (e) { o.push(n.ref + ' ' + e.el.getAttribute('x1') + ',' + e.el.getAttribute('y1') + '>' + e.el.getAttribute('x2') + ',' + e.el.getAttribute('y2') + ' ' + e.flow.toExponential(2)); }); }); stubs.forEach(function (e) { o.push('pin ' + e.el.getAttribute('x1') + ',' + e.el.getAttribute('y1') + '>' + e.el.getAttribute('x2') + ',' + e.el.getAttribute('y2') + ' ' + e.flow.toExponential(2)); }); return o; };
    api._dbg = function () { return { active: active, nets: nets.length, stubs: stubs.length, pins: nets.map(function (n) { return n.pins.map(function (p) { return p.sref + ':' + p.node + ':' + p.first + ':' + (p.node_g ? 'g' : 'x'); }).join(','); }), order: nets.map(function (n) { return n.order.length; }) }; };
    return api;
})();
