'use strict';
/* Templates of "New Python Model". */
const KEYWORDS = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
    'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not',
    'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);

/** An error message when `name` cannot be the name of a class, otherwise null. */
function checkName(name) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name || '')) return 'The name must start with a letter or _ and contain only letters, digits and _.';
    if (KEYWORDS.has(name)) return "'" + name + "' is a Python keyword.";
    return null;
}

function header(name, kind) {
    const d = new Date();
    const date = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    return [
        '#-------------------------------------------------------------------------------',
        '# Name:        ' + name,
        '# Description: ' + kind,
        '# Created:     ' + date,
        '# Licence:     free  "MIT"',
        '#-------------------------------------------------------------------------------',
        ''
    ];
}

function template(name, type) {
    let body;
    if (type === 'digital') {
        body = header(name, 'Digital model').concat([
            'from pyams.lib import model, param, dsignal',
            '',
            '',
            'class ' + name + '(model):',
            '    """',
            '    Digital model: Y is the inverse of A (after the propagation delay Tpd).',
            '',
            '    Terminals: ' + name + '(a, y)',
            '    """',
            '    def __init__(self, a, y):',
            "        # Digital signals declarations------------------------------------------",
            "        self.A = dsignal('in', a)",
            "        self.Y = dsignal('out', y)",
            '',
            '    def digital(self):',
            '        """Called when an input changes."""',
            '        self.Y <<= (~self.A) & 1',
            ''
        ]);
    } else if (type === 'blank') {
        body = header(name, 'Model').concat([
            'from pyams.lib import model',
            '',
            '',
            'class ' + name + '(model):',
            '    """',
            '    Describe the model here.',
            '    """',
            '    def __init__(self):',
            '        pass',
            ''
        ]);
    } else {
        body = header(name, 'Analog model (two-terminal)').concat([
            'from pyams.lib import model, signal, param',
            'from pyams.lib import voltage, current',
            '',
            '',
            'class ' + name + '(model):',
            '    """',
            '    Analog model between the nodes p and n: the current is proportional to the voltage (a resistor).',
            '',
            '    Attributes:',
            '        V (signal): Voltage across the terminals (p, n).',
            '        I (signal): Current through the terminals (p, n).',
            '        R (param): Resistance in Ohms, default 1000.',
            '',
            '    Terminals: ' + name + '(p, n)',
            '    """',
            '    def __init__(self, p, n):',
            "        # Signals declarations---------------------------------------------------",
            "        self.V = signal('in', voltage, p, n)",
            "        self.I = signal('out', current, p, n)",
            '',
            "        # Parameters declarations------------------------------------------------",
            "        self.R = param(1000.0, 'Ω', 'Resistance')",
            '',
            '    def analog(self):',
            '        """Equations of the model."""',
            '        self.I += self.V / self.R',
            ''
        ]);
    }
    return body.join('\n');
}

module.exports = { checkName, template };
