(function () {
    'use strict';
    var $ = function (id) { return document.getElementById(id); };
    var archive = '';
    var busy = false;

    function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }

    function renderState(st) {
        var h = '';
        if (!st || !st.ok) {
            h = '<span class="bad">No working Python was found.</span> Install one below, or choose an existing interpreter with Tools &gt; Set Python Path.';
        } else {
            h += '<div><b>Python</b> ' + esc(st.version) + '</div>';
            h += '<div><b>Interpreter</b> <code>' + esc(st.exe) + '</code></div>';
            h += '<div><b>Selected by</b> ' + (st.configured ? 'the settings (fixed path)' : 'automatic detection') + '</div>';
            var pk = function (n, v) { return '<div><b>' + n + '</b> ' + (v ? '<span class="ok">' + esc(v) + '</span>' : '<span class="bad">not installed</span>') + '</div>'; };
            h += pk('pip', st.pip) + pk('numpy', st.numpy) + pk('matplotlib', st.matplotlib);
        }
        $('status').innerHTML = h;
    }

    function setBusy(b) {
        busy = b;
        ['installBtn', 'pkInstall', 'pkRemove', 'pkReq', 'pkUp', 'pkList', 'fileBtn', 'autoBtn', 'refreshBtn', 'preset', 'url', 'pk'].forEach(function (id) { $(id).disabled = b; });
        $('cancelBtn').hidden = !b;
        $('fill').classList.toggle('indet', b && $('fill').dataset.det !== '1');
    }

    function addLog(t) {
        var l = $('log');
        var atEnd = l.scrollTop + l.clientHeight >= l.scrollHeight - 30;
        l.textContent += t;
        if (l.textContent.length > 200000) l.textContent = l.textContent.slice(-150000);
        if (atEnd) l.scrollTop = l.scrollHeight;
    }

    function refresh() { $('status').textContent = 'Checking...'; return window.pyMan.state().then(renderState); }

    function applyPreset() {
        var id = $('preset').value;
        if (id === 'custom') { $('url').focus(); return; }
        $('url').value = 'Looking up the download address...';
        window.pyMan.resolvePreset(id).then(function (r) {
            if (r.url) { $('url').value = r.url; archive = ''; $('fileName').textContent = 'or use a file on this computer:'; }
            else { $('url').value = ''; if (r.error) addLog(r.error + '\n'); }
        });
    }

    window.pyMan.presets().then(function (list) {
        $('preset').innerHTML = list.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.label) + '</option>'; }).join('');
        applyPreset();
    });
    refresh();

    window.pyMan.onLog(addLog);
    window.pyMan.onState(renderState);
    window.pyMan.onBusy(setBusy);
    window.pyMan.onProgress(function (p) {
        $('plabel').textContent = p.label || '';
        if (p.pct < 0) { $('fill').style.width = '0'; $('fill').dataset.det = ''; return; }
        $('fill').classList.remove('indet');
        $('fill').dataset.det = p.pct > 0 ? '1' : '';
        if (p.pct > 0) $('fill').style.width = Math.round(p.pct * 100) + '%';
        else $('fill').classList.add('indet');
    });

    $('preset').addEventListener('change', applyPreset);
    $('fileBtn').addEventListener('click', function () {
        window.pyMan.browseArchive().then(function (f) {
            if (!f) return;
            archive = f;
            $('fileName').textContent = 'File: ' + f;
        });
    });
    $('url').addEventListener('input', function () { archive = ''; $('fileName').textContent = 'or use a file on this computer:'; });
    $('installBtn').addEventListener('click', function () {
        var req = archive ? { source: 'file', file: archive } : { source: 'url', url: $('url').value };
        req.packages = $('withPk').checked;
        req.viaApp = $('viaApp').checked;
        addLog('\n=== Install Python ===\n');
        window.pyMan.install(req).then(function (r) { if (r && r.error) addLog('\n' + r.error + '\n'); });
    });
    function pip(action) {
        addLog('\n=== pip: ' + action + ' ===\n');
        window.pyMan.pip({ action: action, packages: $('pk').value, viaApp: $('viaApp').checked }).then(function (r) { if (r && r.error) addLog('\n' + r.error + '\n'); });
    }
    $('pkInstall').addEventListener('click', function () { pip('install'); });
    $('pkRemove').addEventListener('click', function () { pip('uninstall'); });
    $('pkReq').addEventListener('click', function () { pip('requirements'); });
    $('pkUp').addEventListener('click', function () { pip('upgradeAll'); });
    $('pkList').addEventListener('click', function () { pip('list'); });
    $('pk').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !busy) pip('install'); });
    $('autoBtn').addEventListener('click', function () { window.pyMan.useAuto().then(renderState); });
    $('refreshBtn').addEventListener('click', refresh);
    $('cancelBtn').addEventListener('click', function () { window.pyMan.cancel(); });
    $('closeBtn').addEventListener('click', function () { window.close(); });
})();
