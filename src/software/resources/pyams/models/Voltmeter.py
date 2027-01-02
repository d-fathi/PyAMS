#-------------------------------------------------------------------------------
# Name:        Voltmeter (instrument with a gauge)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current


class Voltmeter(model):
    """
    Voltmeter: it measures the voltage between its two pins (p positive,
    n negative) and shows it on the gauge of the symbol.  It draws (almost) no
    current (input resistance Rin).

    live() writes the measured voltage x Scale to the parameter val for the
    gauge of the symbol.  Needs the Live simulation.  The range of the gauge is
    given by the parameters Min and Max (per instance); its unit is set in the
    symbol editor.

    Terminals: Voltmeter(p, n)
    Parameters:
        Rin     input resistance (ohm)                                  1e9
        Scale   factor between the voltage and the displayed value      1
        Min     lowest value of the gauge                               0
        Max     highest value of the gauge                              10
        val     displayed value (output for the gauge)
    """
    def __init__(self, p, n):
        self.V = signal('in', voltage, p, n)
        self.I = signal('out', current, p, n)
        self.Rin = param(1.0e9, 'Ω', 'Input resistance')
        self.Scale = param(1.0, '', 'Factor between the voltage and the displayed value')
        self.Min = param(0.0, '', 'Gauge range: lowest value')
        self.Max = param(10.0, '', 'Gauge range: highest value')
        self.val = param(0.0, '', 'Displayed value (output for the gauge)')

    def analog(self):
        self.I += self.V / self.Rin

    def live(self):
        """Called after every accepted step."""
        self.val = float(self.V * 1.0) * float(self.Scale)
