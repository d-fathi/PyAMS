/*
#--------------------------------------------------------------------------------------------------
Name:        modelOpen.js
Description: "Open Python Model" of the popup menu of the schematic: finds the .py file of the model of the
             selected symbol and opens it in an editor beside the schematic, on the line of its
             `class Name(model)`.
             The model of a symbol is described by { name, file, dir }:
               dir = 'library' : <extension>/pyams/models/<file>
               dir = 'project' : a file of the opened project; file is 'X.py' or 'Project/sub/X.py'
                                 ('Project[name]/...' when several folders are open)
#---------------------------------------------------------------------------------------------------
*/
const fs = require('fs');
const path = require('path');

// folders never searched for a model file
const SKIP = new Set(['__pycache__', 'node_modules', '.git', '.vscode', '.venv', 'venv', 'env', 'site-packages',
                      'dist-packages', 'lib-python', 'lib_pypy', 'dlls', 'tcl', 'include']);
const MAX_ENTRIES = 40000;
const MAX_DEPTH = 10;

function isFile(p) {
    try { return fs.statSync(p).isFile(); } catch (e) { return false; }
}

// the file called `base` somewhere under `root` (the first one found, shallow folders first)
function findByName(root, base) {
    let level = [root], seen = 0;
    for (let depth = 0; depth <= MAX_DEPTH && level.length; depth++) {
        const next = [];
        for (const dir of level) {
            let entries;
            try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { continue; }
            for (const e of entries) {
                if (++seen > MAX_ENTRIES) return null;
                if (e.isFile() && e.name === base) return path.join(dir, e.name);
            }
            for (const e of entries) {
                if (e.isDirectory() && !SKIP.has(e.name.toLowerCase()) && !e.name.startsWith('.')) next.push(path.join(dir, e.name));
            }
        }
        level = next;
    }
    return null;
}

/**
 * Full path of the Python file of a model, or null.
 * @param {string} extensionPath
 * @param {{file:string, dir:string}} model
 * @param {Array<{name:string, path:string}>} folders - the folders of the opened project
 */
function resolveModelFile(extensionPath, model, folders) {
    let file = String((model && model.file) || '').replace(/\\/g, '/');
    if (!file || file === 'None') return null;
    const base = path.posix.basename(file);

    if (model.dir !== 'project') {
        const lib = path.join(extensionPath, 'pyams', 'models', file);
        if (isFile(lib)) return lib;
        const lib2 = path.join(extensionPath, 'pyams', 'models', base);
        if (isFile(lib2)) return lib2;
    }
    // project: 'Project/sub/X.py' or 'Project[name]/sub/X.py' (the label of the folder is replaced by its path)
    const m = /^(Project(?:\[([^\]]*)\])?)\/(.+)$/.exec(file);
    if (m) {
        for (const f of folders || []) {
            if (m[2] !== undefined && f.name !== m[2]) continue;
            const p = path.join(f.path, m[3]);
            if (isFile(p)) return p;
        }
    } else {
        for (const f of folders || []) {
            const p = path.join(f.path, file);
            if (isFile(p)) return p;
        }
    }
    // not where it was saved (a moved file): the same file name anywhere in the project
    for (const f of folders || []) {
        const p = findByName(f.path, base);
        if (p) return p;
    }
    return null;
}

// 0-based line of `class Name(`, or 0
function classLine(text, name) {
    if (!name) return 0;
    const lines = String(text).split(/\r?\n/);
    const re = new RegExp('^\\s*class\\s+' + String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b');
    for (let i = 0; i < lines.length; i++) if (re.test(lines[i])) return i;
    return 0;
}

/**
 * Open the model beside the schematic.  Returns a message for the user when it cannot be opened.
 */
async function openModel(vscode, extensionPath, model) {
    const folders = (vscode.workspace.workspaceFolders || []).map((f) => ({ name: f.name, path: f.uri.fsPath }));
    const full = resolveModelFile(extensionPath, model || {}, folders);
    if (!full) {
        const msg = 'PyAMS: model file not found: ' + ((model && model.file) || '?');
        vscode.window.showWarningMessage(msg);
        return msg;
    }
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(full));
    const line = classLine(doc.getText(), model.name);
    const pos = new vscode.Position(line, 0);
    const editor = await vscode.window.showTextDocument(doc, {
        viewColumn: vscode.ViewColumn.Beside,
        preview: false,
        selection: new vscode.Range(pos, pos)
    });
    editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
    return null;
}

module.exports = { resolveModelFile, classLine, openModel };
