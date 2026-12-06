'use strict';
/*
 * Checks the Python code of a model while it is typed (Open Python Model editor).
 *  - syntax errors (with the line and the column), also those found only when the code is compiled
 *    ('return' outside a function, ...);
 *  - warnings: undefined names (a name that is read but never assigned, defined, imported or built in).
 * The code is only parsed, never run (python -I, ast.parse + compile).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const LibrarySync = require('./librarySync');

const SCRIPT = String.raw`
import sys, ast, json, builtins
src = open(sys.argv[1], 'rb').read().decode('utf-8', 'replace')
lines = src.split('\n')
out = []

def char_col(line_no, byte_col):
    try:
        text = lines[line_no - 1].encode('utf-8')
        return len(text[:byte_col].decode('utf-8', 'ignore'))
    except Exception:
        return byte_col

def add(sev, line, col, end_line, end_col, msg):
    out.append({'severity': sev, 'line': line, 'col': col, 'endLine': end_line, 'endCol': end_col, 'message': msg})

def syntax(e):
    line = e.lineno or 1
    col = max((e.offset or 1) - 1, 0)
    end_line = getattr(e, 'end_lineno', None) or line
    end_col = getattr(e, 'end_offset', None)
    end_col = max(end_col - 1, col + 1) if end_col else col + 1
    add('error', line, col, end_line, end_col, e.msg or 'invalid syntax')

tree = None
try:
    tree = ast.parse(src, 'model.py')
    compile(tree, 'model.py', 'exec')
except SyntaxError as e:
    syntax(e)
    tree = None
except (ValueError, RecursionError, MemoryError) as e:
    add('error', 1, 0, 1, 1, str(e))
    tree = None

if tree is not None:
    bound = set(dir(builtins)) | {'__file__', '__name__', '__doc__', '__package__', '__spec__', '__loader__', '__builtins__', '__path__'}
    star = False
    for n in ast.walk(tree):
        if isinstance(n, ast.Name) and isinstance(n.ctx, (ast.Store, ast.Del)):
            bound.add(n.id)
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            bound.add(n.name)
        elif isinstance(n, ast.arg):
            bound.add(n.arg)
        elif isinstance(n, ast.Import):
            for a in n.names:
                bound.add(a.asname or a.name.split('.')[0])
        elif isinstance(n, ast.ImportFrom):
            for a in n.names:
                if a.name == '*':
                    star = True
                else:
                    bound.add(a.asname or a.name)
        elif isinstance(n, ast.ExceptHandler) and n.name:
            bound.add(n.name)
        elif isinstance(n, (ast.Global, ast.Nonlocal)):
            bound.update(n.names)
        else:
            for attr in ('name', 'rest'):
                v = getattr(n, attr, None)
                if isinstance(v, str) and type(n).__name__.startswith('Match'):
                    bound.add(v)
    if not star:
        for n in ast.walk(tree):
            if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load) and n.id not in bound:
                c = char_col(n.lineno, n.col_offset)
                add('warning', n.lineno, c, n.end_lineno or n.lineno, c + len(n.id), "Undefined name '%s'" % n.id)

out.sort(key=lambda d: (d['line'], d['col']))
sys.stdout.write(json.dumps(out))
`;

/** @returns {Promise<{problems: Array, error?: string}>} */
async function check(text) {
    const tmp = path.join(os.tmpdir(), 'pyams_check_' + process.pid + '_' + Date.now() + '_' +
        Math.random().toString(36).slice(2) + '.py');
    try {
        fs.writeFileSync(tmp, String(text == null ? '' : text), 'utf8');
        const run = await LibrarySync.runPython(['-I', '-c', SCRIPT, tmp], { timeout: 15000, cwd: os.tmpdir() });
        if (run.error && !run.stdout) return { problems: [], error: run.error };
        try {
            return { problems: JSON.parse(run.stdout || '[]') };
        } catch (e) {
            return { problems: [], error: (run.stderr || '').trim().split('\n').pop() || 'Invalid output from Python' };
        }
    } finally {
        try { fs.unlinkSync(tmp); } catch (e) { /* already gone */ }
    }
}

module.exports = { check };
