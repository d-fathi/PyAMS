#-------------------------------------------------------------------------------
# Name:        Ammeter (instrument with a gauge)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current, time
from math import exp, sqrt


class Ammeter(model):
    """
    Ammeter: it is placed in series in a branch and measures the current that
    flows from its pin p to its pin n; the current is shown on the gauge of the
    symbol.  Inside it is a very small resistance Rm (a short circuit for the
    circuit).

    live() writes the current x Scale to the parameter val for the gauge of the
    symbol (Scale = 1000 gives milliamperes).  Needs the Live simulation.  The
    range and the unit of the gauge are set in the symbol editor (widget Gauge:
    min, max, unit).

    In the AC mode (parameter AC = 1, the DC / AC switch of the symbol) it shows
    the true RMS value over a sliding window of time constant Tw; in the DC mode
    (AC = 0) it shows the instantaneous value.

    Terminals: Ammeter(p, n)
    Parameters:
        Rm      internal resistance (ohm)                               1e-3
        Scale   factor between the current (A) and the displayed value  1000  (mA)
        AC      0: DC (instantaneous value);  1: AC (RMS value)          0
        Tw      time constant of the RMS window (s)                      0.05
        val     displayed value (output for the gauge)
    """
    def __init__(self, p, n):
        self.V = signal('in', voltage, p, n)
        self.I = signal('out', current, p, n)
        self.Rm = param(1.0e-3, 'Ω', 'Internal resistance')
        self.Scale = param(1000.0, '', 'Factor between the current (A) and the displayed value')
        self.AC = param(0, '', '0: DC (instantaneous value), 1: AC (RMS value)')
        self.Tw = param(0.05, 's', 'Time constant of the RMS window (AC mode)')
        self._t = None
        self._m = None
        self.val = param(0.0, '', 'Displayed value (output for the gauge)')

    def analog(self):
        self.I += self.V / self.Rm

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
        x = float(self.V * 1.0) / float(self.Rm)
        self.val = self._measure(x) * float(self.Scale)
