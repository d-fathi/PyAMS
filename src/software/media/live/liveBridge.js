/*
#------------------------------------------------------------------------------------------------
# Name:        liveBridge.js
# Purpose:     Stage 3c-3 - links the Live panel to the Python session (pyams/liveSession.py):
#                * builds the circuit code and the session settings from the drawing
#                  (widget bindings, scope channels, step, speed)
#                * input widgets   (liveWidgetRT.onInput)  -> {"cmd":"input"} to Python
#                * output widgets  <- "widgets" events      (liveWidgetRT.setValues)
#                * scope channels  <- "scope" events        (liveScope.push, liveProbe.push)
#              The extension host (pyamsEditor.js) starts the process and relays the JSON lines:
#                webview -> host : liveStart {code, config} | liveSend {cmd} | liveStop
#                host -> webview : liveEvent {event}
#              Public:  liveBridge.available()  -> true when something in the drawing can be simulated
#                       liveBridge.start(opts) / pause() / resume() / reset() / stop() / setRate(r)
#                       liveBridge.isActive() / state()      liveBridge.onState = function (state, info) {}
# Copyright:   (c) PyAMS 2026
# Licence:     free
#-------------------------------------------------------------------------------------------------
*/
var liveBridge = (function () {
    'use strict';
    var api = { onState: null, onLog: null };
    var active = false, state = 'idle', session = 0, gotCurrents = false, inputsSent = false;

    function post(m) { if (typeof vscode !== 'undefined' && vscode && vscode.postMessage) { vscode.postMessage(m); return true; } return false; }
    function setState(s, info) { state = s; if (typeof api.onState === 'function') { try { api.onState(s, info || {}); } catch (e) {} } }
    function log(msg, level) { if (typeof api.onLog === 'function') { try { api.onLog(msg, level || 'info'); } catch (e) {} } }

    // ------------------------------------------------------------------ what is in the drawing
    function pageIsCircuit() { try { return drawing.pageType !== 'sym'; } catch (e) { return false; } }
    function widgetEls() { return Array.prototype.slice.call(document.querySelectorAll('#sym [name="liveWidget"], #sym polygon[wlive]')); }
    function partOf(g) { var p = g.parentNode; return (p && p.getAttribute && p.getAttribute('name') === 'part') ? p : null; }

    // pin name -> net name for a part (from the net list of the circuit)
    function pinNets(list, sref) {
        for (var i = 0; i < list.length; i++) if (list[i].ref === sref) {
            var m = {};
            list[i].pinsName.forEach(function (n, k) { m[n] = list[i].pins[k]; });
            return m;
        }
        return {};
    }

    function scopeChannels() {
        var names = [];
        Array.prototype.slice.call(document.querySelectorAll('#sym [name="liveScope"]')).forEach(function (el) {
            try { liveScope.getConfig(el).channels.forEach(function (c) { if (c.on !== false && c.signal && names.indexOf(c.signal) < 0) names.push(c.signal); }); } catch (e) {}
        });
        try { liveProbe.signals().forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); } catch (e) {}   // signals of the probes
        return names;
    }

    // the "widgets" part of the session settings + warnings about what could not be bound
    function widgetConfig() {
        var list = [], warns = [], out = {};
        try { list = netList(); } catch (e) {}
        widgetEls().forEach(function (g) {
            var p = partOf(g), ref = liveWidgetRT.refOf(g);
            var b = liveWidget.getBinding(g);
            if (!p) return;                                    // a widget drawn directly in the page has no model
            if (!b) { warns.push(ref + ': not bound (set Binding in the symbol editor)'); return; }
            var input = liveWidget.isInputType(liveWidget.getType(g)), el = p.getAttribute('sref'), w = { dir: input ? 'in' : 'out', element: el };
            if (b.kind === 'param') {
                w.kind = 'param'; w.name = b.name;
            } else if (b.kind === 'signal') {
                if (input) { warns.push(ref + ': an input must be bound to a parameter'); return; }
                w.kind = 'signal'; w.name = b.name; w.scale = b.scale; w.offset = b.offset;
            } else if (b.kind === 'pin') {
                if (input) { warns.push(ref + ': an input must be bound to a parameter'); return; }
                var node = pinNets(list, el)[b.name];
                if (node === undefined) { warns.push(ref + ': pin "' + b.name + '" not found'); return; }
                w.kind = 'node'; w.node = node; w.scale = b.scale; w.offset = b.offset;
            } else return;
            if (input) { var v = liveWidgetRT.valueOf(g); if (isFinite(v)) w.value = v; }
            out[ref] = w;
            // a gauge or a bar whose range (Min / Max) comes from two parameters of the model
            var wt = liveWidget.getType(g);
            if (!input && (wt === 'gauge' || wt === 'bar')) {
                var wc = liveWidget.getCfg(g);
                if (wc.minParam) out[ref + '#min'] = { dir: 'out', element: el, kind: 'param', name: wc.minParam };
                if (wc.maxParam) out[ref + '#max'] = { dir: 'out', element: el, kind: 'param', name: wc.maxParam };
            }
        });
        return { widgets: out, warnings: warns };
    }

    function available() {
        return pageIsCircuit() && (Object.keys(widgetConfig().widgets).length > 0 || scopeChannels().length > 0);
    }

    // ------------------------------------------------------------------ the circuit is edited while it runs
    // Moving wires / parts changes nothing for the simulation.  A changed parameter value is sent to the running
    // Python session (time and state go on).  A changed structure (element added / deleted, wire connected or
    // disconnected, other model) cannot be applied: the panel offers "Restart" and restarts by itself after 2 s.
    var AUTO_RESTART_MS = 2000, editObs = null, editTimer = 0, restartTimer = 0, baseline = null, lastOpts = null, structPending = false;
    function parseCode(code) {
        var params = {}, struct = [];
        String(code).split('\n').forEach(function (l) {
            var m = /^\s*(\w+)\.setParams\("(.*)"\);?\s*$/.exec(l);
            if (m) params[m[1]] = m[2].trim().split(/\s+/).filter(Boolean).sort().join(' ');
            else if (l.trim()) struct.push(l.trim());
        });
        return { struct: struct.join('\n'), params: params };
    }
    function readCircuit() {          // generating the code can touch the drawing: do not watch ourselves
        var sym = document.getElementById('sym'), code = null;
        if (editObs) editObs.disconnect();
        try { code = generateCodePyofCircuit(); } catch (e) { code = null; }
        if (editObs && sym) { editObs.takeRecords(); observeEdits(sym); }
        if (code === null) return null;
        var r = parseCode(code);
        try { r.struct += '\n#probes:' + liveProbe.signals().join(','); } catch (e) {}   // another signal of a probe = new output: restart
        return r;
    }
    function observeEdits(sym) {
        editObs.observe(sym, { childList: true, subtree: true, characterData: true, attributes: true,
            attributeFilter: ['points', 'transform', 'paramvalue', 'paramname', 'ref', 'sref', 'netid', 'netId', 'symbol', 'd'] });
    }
    function notifyStructure(on) { structPending = on; if (typeof api.onStructure === 'function') { try { api.onStructure(on, AUTO_RESTART_MS); } catch (e) {} } }
    function checkEdits() {
        editTimer = 0;
        if (!active || !baseline) return;
        var now = readCircuit(); if (!now) return;
        if (now.struct !== baseline.struct) {
            if (!structPending) notifyStructure(true);
            if (restartTimer) clearTimeout(restartTimer);
            restartTimer = setTimeout(function () { restartTimer = 0; if (active && structPending) api.restart(); }, AUTO_RESTART_MS);
            return;
        }
        if (structPending) { notifyStructure(false); if (restartTimer) { clearTimeout(restartTimer); restartTimer = 0; } }   // edit undone
        Object.keys(now.params).forEach(function (el) {
            if (now.params[el] !== baseline.params[el]) {
                var text = now.params[el];
                baseline.params[el] = text;
                cmd({ cmd: 'setparams', element: el, text: text });
                log('Parameters of ' + el + ' changed: ' + text, 'info');
            }
        });
    }
    function watchEdits(code) {
        unwatchEdits();
        baseline = parseCode(code); try { baseline.struct += '\n#probes:' + liveProbe.signals().join(','); } catch (e) {}
        var sym = document.getElementById('sym'); if (!sym || typeof MutationObserver === 'undefined') return;
        editObs = new MutationObserver(function (recs) {
            // the value text that the live probes write every frame is not an edit (it would keep the timer from ever firing)
            var real = recs.some(function (r) {
                var n = r.target && r.target.nodeType === 3 ? r.target.parentNode : r.target;
                var pr = n && n.closest ? n.closest('[name="probe"]') : null;
                return !(pr && liveProbe.isValueText(pr));
            });
            if (!real) return;
            if (editTimer) clearTimeout(editTimer);
            editTimer = setTimeout(checkEdits, 250);
        });
        observeEdits(sym);
    }
    function unwatchEdits() {
        if (editObs) { editObs.disconnect(); editObs = null; }
        if (editTimer) { clearTimeout(editTimer); editTimer = 0; }
        if (restartTimer) { clearTimeout(restartTimer); restartTimer = 0; }
        baseline = null;
        if (structPending) notifyStructure(false);
    }
    api.restart = function () {
        var o = lastOpts; if (!o) return;
        if (restartTimer) { clearTimeout(restartTimer); restartTimer = 0; }
        stop(); start(o);
    };

    // ------------------------------------------------------------------ control
    function start(opts) {
        opts = opts || {};
        if (active) stop();
        var wc = widgetConfig(), ch = scopeChannels();
        wc.warnings.forEach(function (w) { log(w, 'warn'); });
        var code;
        try { code = generateCodePyofCircuit(); } catch (e) { log('Cannot build the circuit code: ' + e.message, 'error'); return false; }
        var config = {
            step: opts.step || '1ms', rate: (opts.rate === undefined ? 1 : opts.rate), report: 0.04,
            outputs: ch, widgets: wc.widgets, currents: liveCurrent.isEnabled()
        };
        if (opts.stop) config.stop = opts.stop;
        session++; active = true; inputsSent = false; lastOpts = opts;
        try { liveScope.clear(); } catch (e) {}
        try { liveProbe.begin(); } catch (e) {}
        gotCurrents = false;
        try { if (liveCurrent.isEnabled()) { if (!liveCurrent.begin()) log('Current flow: cannot build the wire graph (see the console)', 'warn'); else { var d = liveCurrent._dbg(); log('Current flow: ' + d.nets + ' nets, ' + d.stubs + ' pins', 'info'); } } } catch (e) { log('Current flow: ' + e.message, 'warn'); }
        liveWidgetRT.demo = false;
        liveWidgetRT.start();
        liveWidgetRT.onInput = function (ref, value) { if (active) post({ type: 'liveSend', cmd: { cmd: 'input', ref: ref, value: value } }); };
        watchEdits(code);
        setState('starting');
        if (!post({ type: 'liveStart', code: code, config: config })) { active = false; setState('idle'); return false; }
        return true;
    }
    function cmd(o) { if (active) post({ type: 'liveSend', cmd: o }); }
    function pause() { cmd({ cmd: 'pause' }); liveWidgetRT.pause(); try { liveCurrent.pause(true); } catch (e) {} }
    function resume() { cmd({ cmd: 'resume' }); liveWidgetRT.start(); try { liveCurrent.pause(false); } catch (e) {} setState('running'); }
    function reset() { cmd({ cmd: 'reset' }); try { liveCurrent.begin(); } catch (e) {} try { liveScope.clear(); } catch (e) {} try { liveProbe.clear(); } catch (e) {} liveWidgetRT.reset(); }
    function setRate(r) { cmd({ cmd: 'rate', value: r }); }
    function stop() {
        if (!active) return;
        active = false; unwatchEdits(); post({ type: 'liveStop' });
        try { liveProbe.end(); } catch (e) {}
        try { liveCurrent.end(); } catch (e) {}
        liveWidgetRT.onInput = null; liveWidgetRT.demo = true; liveWidgetRT.stop();
        setState('idle');
    }
    // "Current flow" option changed while a run is going on
    api.setCurrents = function (on) {
        if (!active) return;
        cmd({ cmd: 'currents', value: !!on });
        try { if (on) liveCurrent.begin(); else liveCurrent.end(); } catch (e) {}
    };
    api.available = available; api.start = start; api.pause = pause; api.resume = resume; api.reset = reset;
    api.setRate = setRate; api.stop = stop;
    api.isActive = function () { return active; };
    api.state = function () { return state; };
    api.widgetConfig = widgetConfig;

    // ------------------------------------------------------------------ events from Python
    function onEvent(ev) {
        if (!active) return;
        switch (ev.event) {
            case 'ready': setState('running', { elements: ev.elements }); var sn = session; if (liveCurrent.isEnabled()) setTimeout(function () { if (active && sn === session && !gotCurrents) log('Current flow: Python sent no currents (is resources/pyams/live.py and liveSession.py the new version?)', 'warn'); }, 3000); break;
            case 'widgets': liveWidgetRT.setValues(ev.values || {}); break;
            case 'currents': gotCurrents = true; try { liveCurrent.update(ev.values || {}); } catch (e) { log('Current flow: ' + e.message, 'warn'); } break;
            case 'scope': {
                var t = ev.t || [], s = ev.series || {};
                for (var i = 0; i < t.length; i++) {
                    var v = {};
                    for (var k in s) if (s[k][i] !== null && s[k][i] !== undefined) v[k] = s[k][i];
                    try { liveScope.push(t[i], v); } catch (e) {}
                    try { liveProbe.push(t[i], v); } catch (e) {}
                }
                break;
            }
            case 'status': setState(ev.state === 'paused' ? 'paused' : 'running', { t: ev.t, speed: ev.speed, late: ev.late }); break;
            case 'log': log(ev.message, ev.level); break;
            case 'error': unwatchEdits(); try { liveProbe.end(); } catch (e) {} try { liveCurrent.end(); } catch (e) {} log(ev.message + (ev.line ? ' (line ' + ev.line + ')' : ''), 'error'); active = false; liveWidgetRT.onInput = null; liveWidgetRT.demo = true; liveWidgetRT.stop(); setState('error', { message: ev.message }); break;
            case 'end': unwatchEdits(); try { liveProbe.end(); } catch (e) {} try { liveCurrent.end(); } catch (e) {} active = false; liveWidgetRT.onInput = null; liveWidgetRT.demo = true; liveWidgetRT.stop(); setState('idle', { t: ev.t }); break;
        }
    }
    window.addEventListener('message', function (e) {
        var m = e.data;
        if (m && m.type === 'liveEvent' && m.event) onEvent(m.event);
    });
    return api;
})();
