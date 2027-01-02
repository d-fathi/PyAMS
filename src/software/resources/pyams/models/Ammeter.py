#-------------------------------------------------------------------------------
# Name:        Ammeter (instrument with a gauge)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current


class Ammeter(model):
    """
    Ammeter: it is placed in series in a branch and measures the current that
    flows from its pin p to its pin n; the current is shown on the gauge of the
    symbol.  Inside it is a very small resistance Rm (a short circuit for the
    circuit).

    live() writes the current x Scale to the parameter val for the gauge of the
    symbol (Scale = 1000 gives milliamperes).  Needs the Live simulation.  The
    range of the gauge is given by the parameters Min and Max (per instance);
    its unit is set in the symbol editor.

    Terminals: Ammeter(p, n)
    Parameters:
        Rm      internal resistance (ohm)                               1e-3
        Scale   factor between the current (A) and the displayed value  1000  (mA)
        Min     lowest value of the gauge                               0
        Max     highest value of the gauge                              100
        val     displayed value (output for the gauge)
    """
    def __init__(self, p, n):
        self.V = signal('in', voltage, p, n)
        self.I = signal('out', current, p, n)
        self.Rm = param(1.0e-3, 'Ω', 'Internal resistance')
        self.Scale = param(1000.0, '', 'Factor between the current (A) and the displayed value')
        self.Min = param(0.0, '', 'Gauge range: lowest value')
        self.Max = param(100.0, '', 'Gauge range: highest value')
        self.val = param(0.0, '', 'Displayed value (output for the gauge)')

    def analog(self):
        self.I += self.V / self.Rm

    def live(self):
        """Called after every accepted step."""
        self.val = float(self.V * 1.0) / float(self.Rm) * float(self.Scale)
