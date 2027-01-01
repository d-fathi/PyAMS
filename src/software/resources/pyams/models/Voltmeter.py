#-------------------------------------------------------------------------------
# Name:        Voltmeter (instrument with a gauge)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current, time
from math import exp, sqrt


class Voltmeter(model):
    """
    Voltmeter: it measures the voltage between its two pins (p positive,
    n negative) and shows it on the gauge of the symbol.  It draws (almost) no
    current (input resistance Rin).

    live() writes the measured voltage x Scale to the parameter val for the
    gauge of the symbol.  Needs the Live simulation.  The range and the unit of
    the gauge are set in the symbol editor (widget Gauge: min, max, unit).

    In the AC mode (parameter AC = 1, the DC / AC switch of the symbol) it shows
    the true RMS value over a sliding window of time constant Tw; in the DC mode
    (AC = 0) it shows the instantaneous value.

    Terminals: Voltmeter(p, n)
    Parameters:
        Rin     input resistance (ohm)                                  1e9
        Scale   factor between the voltage and the displayed value      1
        AC      0: DC (instantaneous value);  1: AC (RMS value)          0
        Tw      time constant of the RMS window (s)                      0.05
        val     displayed value (output for the gauge)
    """
    def __init__(self, p, n):
        self.V = signal('in', voltage, p, n)
        self.I = signal('out', current, p, n)
        self.Rin = param(1.0e9, 'Ω', 'Input resistance')
        self.Scale = param(1.0, '', 'Factor between the voltage and the displayed value')
        self.AC = param(0, '', '0: DC (instantaneous value), 1: AC (RMS value)')
        self.Tw = param(0.05, 's', 'Time constant of the RMS window (AC mode)')
        self._t = None
        self._m = None
        self.val = param(0.0, '', 'Displayed value (output for the gauge)')

    def analog(self):
        self.I += self.V / self.Rin

    def _measure(self, x):
        """DC: the instantaneous value;  AC: the true RMS value over a sliding window (time constant Tw)."""
        t = float(time)
        if float(self.AC) < 0.5:
            self._m = None
            return x
        dt = t - self._t if self._t is not None else -1.0
        self._t = t
        if self._m is None or dt < 0:                 # first sample (or the run was reset)
            self._m = x * x
        elif dt > 0:
            a = 1.0 - exp(-dt / max(float(self.Tw), 1e-12))
            self._m += (x * x - self._m) * a
        return sqrt(self._m)

    def live(self):
        """Called after every accepted step."""
        x = float(self.V * 1.0)
        self.val = self._measure(x) * float(self.Scale)
