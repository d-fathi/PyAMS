'use strict';
/*
 * Tools > Python Manager...
 *   - install a private Python from a compressed archive (downloaded from a URL, or a file on the disk)
 *     and use it with the application;
 *   - install / update packages of the interpreter in use with pip (numpy and matplotlib for PyAMS).
 * The interpreter is stored in <user data>/python/<name> and is chosen with the setting "pythonPath".
 */
const { BrowserWindow, ipcMain, dialog, net, app } = require('electron');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const { spawn, spawnSync } = require('child_process');

let opts = { settings: null, icon: undefined, rendererDir: '', lock: () => {}, onChange: () => {}, parent: () => null };
let win = null;
let busy = false, cancelled = false, child = null, abort = null;

const GET_PIP_URL = 'https://bootstrap.pypa.io/get-pip.py';
const PBS_API = 'https://api.github.com/repos/astral-sh/python-build-standalone/releases/latest';
const EMBED_VERSION = '3.14.2';

function init(options) {
    opts = Object.assign(opts, options || {});
    ipcMain.handle('pyman:state', () => getState());
    ipcMain.handle('pyman:presets', () => presets());
    ipcMain.handle('pyman:resolvePreset', (_e, id) => resolvePreset(id));
    ipcMain.handle('pyman:browseArchive', async () => {
        const r = await dialog.showOpenDialog(win, {
            title: 'Select a compressed Python (.zip, .tar.gz, .tgz, .tar.xz, .tar.bz2)',
            properties: ['openFile'],
            filters: [{ name: 'Archives', extensions: ['zip', 'gz', 'tgz', 'xz', 'bz2'] }, { name: 'All files', extensions: ['*'] }]
        });
        return r.canceled || !r.filePaths.length ? '' : r.filePaths[0];
    });
    ipcMain.handle('pyman:install', (_e, req) => runTask(() => installFlow(req || {})));
    ipcMain.handle('pyman:pip', (_e, req) => runTask(() => pipAction(req || {})));
    ipcMain.handle('pyman:useAuto', async () => { opts.settings.set('pythonPath', ''); opts.onChange(); return getState(); });
    ipcMain.on('pyman:cancel', () => {
        cancelled = true;
        if (abort) { try { abort.abort(); } catch (e) { /* ignore */ } }
        if (child) { try { child.kill(); } catch (e) { /* ignore */ } }
    });
}

function open() {
    if (win && !win.isDestroyed()) { win.show(); win.focus(); return; }
    win = new BrowserWindow({
        width: 800, height: 880, minWidth: 620, minHeight: 560,
        parent: opts.parent() || undefined,
        show: false, backgroundColor: '#fdedbf', icon: opts.icon, title: 'Python Manager',
        webPreferences: {
            preload: path.join(__dirname, 'preload-pyman.js'),
            contextIsolation: true, sandbox: true, nodeIntegration: false
        }
    });
    win.setMenuBarVisibility(false);
    opts.lock(win.webContents);
    win.once('ready-to-show', () => win.show());
    win.on('close', (e) => {
        if (busy) {
            const c = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Keep working', 'Cancel and close'], defaultId: 0,
                message: 'An operation is running.', detail: 'Cancel it and close the window?' });
            if (c === 0) { e.preventDefault(); return; }
            cancelled = true;
            if (abort) abort.abort();
            if (child) child.kill();
        }
    });
    win.on('closed', () => { win = null; });
    win.loadFile(path.join(opts.rendererDir, 'pyman.html'));
}

// ------------------------------------------------------------------------------------------ helpers
function send(channel, ...args) { if (win && !win.isDestroyed()) win.webContents.send(channel, ...args); }
function log(text) { send('pyman:log', String(text)); }
function progress(label, pct) { send('pyman:progress', { label, pct }); }

async function runTask(fn) {
    if (busy) return { ok: false, error: 'Another operation is running.' };
    busy = true; cancelled = false;
    send('pyman:busy', true);
    let result;
    try {
        result = await fn();
    } catch (e) {
        result = { ok: false, error: cancelled ? 'Cancelled.' : (e && e.message ? e.message : String(e)) };
    }
    busy = false; child = null; abort = null;
    progress('', -1);
    send('pyman:busy', false);
    send('pyman:state', await getState());
    return result || { ok: true };
}

function baseDir() { return path.join(app.getPath('userData'), 'python'); }

function candidates() {
    const list = [];
    const p = opts.settings.get('pythonPath');
    if (p) list.push([p]);
    if (process.platform === 'win32') list.push(['python'], ['py', '-3'], ['python3']);
    else list.push(['python3'], ['python']);
    return list;
}

/** First interpreter that works: the configured one, else python / py -3 / python3 */
function resolvePython() {
    for (const c of candidates()) {
        const r = spawnSync(c[0], c.slice(1).concat(['-c', 'import sys;print(sys.version.split()[0])']), { timeout: 10000, windowsHide: true, encoding: 'utf8' });
        if (!r.error && r.status === 0 && /^\d+\.\d+/.test((r.stdout || '').trim())) return c;
    }
    return null;
}

/** Run a command, streaming its output to the log. Resolves with the exit code. */
function stream(cmd, args, options = {}) {
    return new Promise((resolve, reject) => {
        log('\n$ ' + [cmd].concat(args).join(' ') + '\n');
        let p;
        try {
            p = spawn(cmd, args, { cwd: options.cwd, env: Object.assign({}, process.env, options.env || {}), windowsHide: true });
        } catch (e) { reject(e); return; }
        child = p;
        let tail = '';
        p.stdout.on('data', (d) => { const t = d.toString('utf8'); tail = (tail + t).slice(-4000); log(t); });
        p.stderr.on('data', (d) => { const t = d.toString('utf8'); tail = (tail + t).slice(-4000); log(t); });
        p.on('error', reject);
        p.on('close', (code) => { child = null; resolve({ code, tail }); });
    });
}

function capture(cmd, args, timeout) {
    const r = spawnSync(cmd, args, { timeout: timeout || 20000, windowsHide: true, encoding: 'utf8' });
    return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), error: r.error };
}

// ------------------------------------------------------------------------------------------ state
async function getState() {
    const st = { platform: process.platform, arch: process.arch, configured: opts.settings.get('pythonPath') || '',
        baseDir: baseDir(), version: '', exe: '', pip: '', numpy: '', matplotlib: '', ok: false, busy };
    const c = resolvePython();
    if (!c) return st;
    const script = [
        'import sys',
        'print("exe=" + sys.executable)',
        'print("version=" + sys.version.split()[0])',
        'for m in ("pip", "numpy", "matplotlib"):',
        '    try:',
        '        print(m + "=" + __import__(m).__version__)',
        '    except Exception:',
        '        print(m + "=")'
    ].join('\n');
    const r = capture(c[0], c.slice(1).concat(['-c', script]), 20000);
    for (const line of (r.out || '').split(/\r?\n/)) {
        const m = /^(exe|version|pip|numpy|matplotlib)=(.*)$/.exec(line.trim());
        if (m) st[m[1]] = m[2];
    }
    st.ok = !!st.version;
    return st;
}

// ------------------------------------------------------------------------------------------ presets
function presets() {
    const list = [
        { id: 'pbs:latest', label: 'Latest Python, standalone with pip (python-build-standalone, GitHub)' },
        { id: 'pbs:3.14', label: 'Python 3.14, standalone with pip' },
        { id: 'pbs:3.13', label: 'Python 3.13, standalone with pip' },
        { id: 'pbs:3.12', label: 'Python 3.12, standalone with pip' }
    ];
    if (process.platform === 'win32') list.push({ id: 'embed', label: 'Python ' + EMBED_VERSION + ' embeddable package (python.org, Windows zip)' });
    list.push({ id: 'custom', label: 'Other URL or file...' });
    return list;
}

function triple() {
    const a = process.arch === 'arm64' ? 'aarch64' : 'x86_64';
    if (process.platform === 'win32') return a + '-pc-windows-msvc';
    if (process.platform === 'darwin') return a + '-apple-darwin';
    return a + '-unknown-linux-gnu';
}

async function resolvePreset(id) {
    if (id === 'embed') {
        const arch = process.arch === 'arm64' ? 'arm64' : (process.arch === 'ia32' ? 'win32' : 'amd64');
        return { url: 'https://www.python.org/ftp/python/' + EMBED_VERSION + '/python-' + EMBED_VERSION + '-embed-' + arch + '.zip' };
    }
    if (/^pbs/.test(id)) {
        const want = id.split(':')[1] || 'latest';
        try {
            const res = await net.fetch(PBS_API, { headers: { 'User-Agent': 'PyAMS-software', 'Accept': 'application/vnd.github+json' } });
            if (!res.ok) throw new Error('GitHub answered ' + res.status);
            const data = await res.json();
            const t = triple();
            // stable releases only (an alpha / beta / rc has a letter in its version number), the highest version first
            const found = [];
            for (const x of (data.assets || [])) {
                const m = /^cpython-(3)\.(\d+)\.(\d+)\+/.exec(x.name);
                if (m && x.name.includes(t) && x.name.endsWith('-install_only.tar.gz')) found.push({ minor: +m[2], patch: +m[3], asset: x });
            }
            const pick = found.filter((f) => want === 'latest' || want === '3.' + f.minor)
                .sort((a, b) => b.minor - a.minor || b.patch - a.patch)[0];
            if (!pick) throw new Error('No ' + (want === 'latest' ? 'Python' : 'Python ' + want) + ' archive for ' + t + ' in the latest release (' + (data.tag_name || '?') + ').');
            return { url: pick.asset.browser_download_url, note: pick.asset.name };
        } catch (e) {
            return { error: 'Could not read the list of downloads: ' + e.message + '. Paste a download URL or choose an archive file.' };
        }
    }
    return {};
}

// ------------------------------------------------------------------------------------------ download / extract
async function download(url, dest) {
    abort = new AbortController();
    log('Downloading ' + url + '\n');
    const res = await net.fetch(url, { signal: abort.signal, headers: { 'User-Agent': 'PyAMS-software' } });
    if (!res.ok) throw new Error('Download failed: HTTP ' + res.status + ' ' + res.statusText);
    const total = Number(res.headers.get('content-length')) || 0;
    const out = fs.createWriteStream(dest);
    let got = 0;
    const reader = res.body.getReader();
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            got += value.length;
            if (!out.write(Buffer.from(value))) await new Promise((r) => out.once('drain', r));
            progress('Downloading... ' + (got / 1048576).toFixed(1) + (total ? ' / ' + (total / 1048576).toFixed(1) : '') + ' MB', total ? got / total : 0);
        }
    } finally {
        await new Promise((r) => out.end(r));
    }
    abort = null;
    log('Downloaded ' + (got / 1048576).toFixed(1) + ' MB\n');
}

function archiveKind(file) {
    const n = file.toLowerCase();
    if (n.endsWith('.zip')) return 'zip';
    if (/\.(tar\.gz|tgz|tar\.xz|txz|tar\.bz2|tbz2|tar)$/.test(n)) return 'tar';
    if (n.endsWith('.zst') || n.endsWith('.tar.zst')) return 'zst';
    return '';
}

async function extract(archive, dest) {
    const kind = archiveKind(archive);
    if (kind === 'zst') throw new Error('.zst archives are not supported. Use a .tar.gz or .zip archive.');
    if (!kind) throw new Error('Unknown archive type. Use .zip, .tar.gz, .tgz, .tar.xz or .tar.bz2.');
    fs.mkdirSync(dest, { recursive: true });
    progress('Extracting...', 0);
    let r;
    if (kind === 'zip' && process.platform !== 'win32') {
        r = await stream('unzip', ['-q', '-o', archive, '-d', dest]);
    } else if (kind === 'zip' && process.platform === 'win32') {
        // tar.exe of Windows 10+ reads zip files; PowerShell is the fallback
        r = await stream('tar', ['-xf', archive, '-C', dest]).catch(() => ({ code: 1 }));
        if (r.code !== 0) {
            r = await stream('powershell', ['-NoProfile', '-Command',
                'Expand-Archive -LiteralPath "' + archive + '" -DestinationPath "' + dest + '" -Force']);
        }
    } else {
        r = await stream('tar', ['-xf', archive, '-C', dest]);
    }
    if (cancelled) throw new Error('Cancelled.');
    if (r.code !== 0) throw new Error('Extraction failed (code ' + r.code + ').');
}

function findPython(root) {
    const names = process.platform === 'win32' ? ['python.exe'] : ['bin/python3', 'bin/python'];
    let level = [root];
    for (let depth = 0; depth < 4 && level.length; depth++) {
        const next = [];
        for (const dir of level) {
            for (const n of names) {
                const f = path.join(dir, n);
                if (fs.existsSync(f)) return f;
            }
            let entries = [];
            try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { /* ignore */ }
            for (const e of entries) if (e.isDirectory() && !/^(Lib|lib|site-packages|include|share|Scripts|DLLs|tcl)$/i.test(e.name)) next.push(path.join(dir, e.name));
        }
        level = next;
    }
    return '';
}

async function ensurePip(exe, viaApp) {
    if (capture(exe, ['-m', 'pip', '--version']).code === 0) return;
    log('\npip is not installed in this Python. Installing it...\n');
    // the embeddable package ignores site-packages until "import site" is enabled in its ._pth file
    const dir = path.dirname(exe);
    for (const f of fs.readdirSync(dir)) {
        if (/\._pth$/i.test(f)) {
            const p = path.join(dir, f);
            const t = fs.readFileSync(p, 'utf8');
            const n = t.replace(/^#\s*import site/m, 'import site');
            if (n !== t) { fs.writeFileSync(p, n, 'utf8'); log('Enabled "import site" in ' + f + '\n'); }
        }
    }
    let r = await stream(exe, ['-m', 'ensurepip', '--upgrade']);
    if (r.code === 0) return;
    const tmp = path.join(os.tmpdir(), 'get-pip.py');
    await download(GET_PIP_URL, tmp);
    // get-pip.py carries pip itself; setuptools and wheel are not needed (they would be downloaded again),
    // and a broken connection is retried
    r = await runPip(exe, [tmp, '--no-warn-script-location', '--no-setuptools', '--no-wheel', '--retries', '3', '--timeout', '30'], viaApp);
    try { fs.unlinkSync(tmp); } catch (e) { /* ignore */ }
    if (r.code !== 0) throw new Error('Could not install pip. Check the internet connection and press "Download and install" again.');
}

// ------------------------------------------------------------------------------------------ pip through the application
/*
 * Some networks (antivirus scanners, proxies) break the connections of Python ("IncompleteRead", "Connection broken")
 * while the connections of the application itself work.  The relay is a tiny HTTP server on 127.0.0.1 that fetches
 * pypi.org and files.pythonhosted.org with the network stack of the application and hands them to pip:
 *     pip install --index-url http://127.0.0.1:<port>/simple ...
 */
function startRelay() {
    return new Promise((resolve, reject) => {
        let port = 0;
        const server = http.createServer(async (req, res) => {
            try {
                const isFile = req.url.startsWith('/files/');
                const target = isFile ? 'https://files.pythonhosted.org/' + req.url.slice(7) : 'https://pypi.org' + req.url;
                const headers = { 'User-Agent': 'PyAMS-software' };
                if (req.headers.accept && !isFile) headers.Accept = req.headers.accept;
                let r;
                for (let attempt = 1; ; attempt++) {
                    try { r = await net.fetch(target, { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers }); break; }
                    catch (e) { if (attempt >= 3) throw e; }
                }
                const type = r.headers.get('content-type') || 'application/octet-stream';
                let body = Buffer.alloc(0);
                if (req.method !== 'HEAD') {
                    if (!isFile && /json|html|text/i.test(type)) {
                        // the links to the files of an index page are redirected to this relay too
                        const text = (await r.text()).split('https://files.pythonhosted.org/').join('http://127.0.0.1:' + port + '/files/');
                        body = Buffer.from(text, 'utf8');
                    } else {
                        body = Buffer.from(await r.arrayBuffer());
                    }
                }
                const out = { 'Content-Type': type, 'Content-Length': req.method === 'HEAD' ? (r.headers.get('content-length') || 0) : body.length };
                res.writeHead(r.status, out);
                res.end(body);
            } catch (e) {
                log('[relay] ' + (e && e.message ? e.message : e) + '\n');
                res.writeHead(502); res.end();
            }
        });
        server.on('error', reject);
        server.listen(0, '127.0.0.1', () => { port = server.address().port; resolve({ port, close: () => server.close() }); });
    });
}

const NET_ERRORS = /IncompleteRead|Connection broken|ConnectionResetError|Connection aborted|SSLError|ReadTimeout|Read timed out|ProxyError|Max retries exceeded|RemoteDisconnected|NewConnectionError/i;

/** pip (or get-pip.py) with the given arguments: directly, then through the relay when the connection of Python fails. */
async function runPip(exe, args, viaApp) {
    const common = ['--disable-pip-version-check'];
    let r = null;
    if (!viaApp) {
        r = await stream(exe, args.concat(common));
        if (r.code === 0 || cancelled || !NET_ERRORS.test(r.tail)) return r;
        log('\nThe connection of Python to the internet is broken on this computer (antivirus or proxy?).\n' +
            'Trying again through the connection of the application...\n');
    }
    const relay = await startRelay();
    try {
        r = await stream(exe, args.concat(common, ['--index-url', 'http://127.0.0.1:' + relay.port + '/simple', '--trusted-host', '127.0.0.1']));
    } finally {
        relay.close();
    }
    return r;
}

// ------------------------------------------------------------------------------------------ actions
async function installFlow(req) {
    let archive = '';
    let temp = false;
    if (req.source === 'file') {
        archive = String(req.file || '');
        if (!archive || !fs.existsSync(archive)) throw new Error('Choose an archive file first.');
    } else {
        const url = String(req.url || '').trim();
        if (!/^https?:\/\//i.test(url)) throw new Error('Enter a download address that starts with https://');
        const name = decodeURIComponent(url.split('?')[0].split('/').pop() || 'python.zip');
        archive = path.join(os.tmpdir(), 'pyams_dl_' + Date.now() + '_' + name.replace(/[^\w.\-+]/g, '_'));
        temp = true;
        await download(url, archive);
    }
    try {
        const stem = path.basename(archive).replace(/^pyams_dl_\d+_/, '').replace(/\.(tar\.gz|tgz|tar\.xz|txz|tar\.bz2|tbz2|tar|zip)$/i, '').replace(/[^\w.\-]/g, '_').slice(0, 60) || 'python';
        const dest = path.join(baseDir(), stem);
        log('Installing into ' + dest + '\n');
        let exe = fs.existsSync(dest) ? findPython(dest) : '';
        if (exe && capture(exe, ['--version']).code === 0) {
            log('This Python is already unpacked: it is used again (an earlier installation did not finish).\n');
        } else {
            try { fs.rmSync(dest, { recursive: true, force: true }); } catch (e) { /* ignore */ }
            try {
                await extract(archive, dest);
            } catch (e) {
                try { fs.rmSync(dest, { recursive: true, force: true }); } catch (e2) { /* ignore */ }
                throw e;
            }
            exe = findPython(dest);
        }
        if (!exe) throw new Error('No Python interpreter found inside the archive.');
        const v = capture(exe, ['--version']);
        if (v.code !== 0) throw new Error('This interpreter does not run on this computer: ' + (v.out || '').trim());
        log('Found ' + exe + '  (' + v.out.trim() + ')\n');
        progress('Preparing pip...', 0);
        await ensurePip(exe, !!req.viaApp);
        opts.settings.set('pythonPath', exe);
        opts.onChange();
        log('\nThis Python is now the interpreter of PyAMS.\n');
        if (req.packages) {
            progress('Installing numpy and matplotlib...', 0);
            const r = await runPip(exe, ['-m', 'pip', 'install', '--no-warn-script-location', '--retries', '3', '--timeout', '30', 'numpy', 'matplotlib'], !!req.viaApp);
            if (r.code !== 0) throw new Error('pip could not install numpy and matplotlib.');
        }
        log('\nDone.\n');
        return { ok: true };
    } finally {
        if (temp) { try { fs.unlinkSync(archive); } catch (e) { /* ignore */ } }
    }
}

function splitArgs(text) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(String(text || '')))) out.push(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : m[3]));
    return out;
}

async function pipAction(req) {
    const c = resolvePython();
    if (!c) throw new Error('No Python found. Install one first.');
    const base = c.slice(1).concat(['-m', 'pip']);
    const net = ['--retries', '3', '--timeout', '30'];   // a slow or unstable connection
    let args;
    switch (req.action) {
        case 'install': {
            const pk = splitArgs(req.packages);
            if (!pk.length) throw new Error('Type the names of the packages to install, for example: numpy scipy');
            args = base.concat(['install', '--no-warn-script-location'], net, pk);
            break;
        }
        case 'requirements': args = base.concat(['install', '--no-warn-script-location'], net, ['numpy', 'matplotlib']); break;
        case 'upgradeAll': args = base.concat(['install', '--upgrade', '--no-warn-script-location'], net, ['pip', 'numpy', 'matplotlib']); break;
        case 'uninstall': {
            const pk = splitArgs(req.packages);
            if (!pk.length) throw new Error('Type the names of the packages to remove.');
            args = base.concat(['uninstall', '-y'], pk);
            break;
        }
        case 'list': args = base.concat(['list']); break;
        default: throw new Error('Unknown action.');
    }
    progress('pip is working...', 0);
    const isInstall = /^(install|requirements|upgradeAll)$/.test(req.action);
    const r = isInstall ? await runPip(c[0], args, !!req.viaApp) : await stream(c[0], args);
    if (cancelled) throw new Error('Cancelled.');
    if (/externally-managed-environment/.test(r.tail)) {
        log('\nThis Python is managed by the operating system, which does not allow pip to install into it.\n' +
            'Use "Install Python" above: it installs a private Python that PyAMS can modify freely.\n');
    }
    if (r.code !== 0) throw new Error('pip finished with an error (code ' + r.code + ').');
    log('\nDone.\n');
    return { ok: true };
}

module.exports = { init, open };
