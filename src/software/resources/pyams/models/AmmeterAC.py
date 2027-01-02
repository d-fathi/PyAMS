#-------------------------------------------------------------------------------
# Name:        AmmeterAC (AC instrument, RMS value)
# Author:      d.fathi
# Created:     02/01/2027
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from math import sqrt
from pyams.lib import signal, param, model, time
from pyams.lib import voltage, current


class AmmeterAC(model):
    """
    Ammeter AC: it is placed in series in a branch and measures the RMS value of the current that flows from its pin p to its pin n; it is shown on the value display of the symbol.  Inside it is a very small resistance Rm (a short circuit for the circuit).

    live() computes the RMS value of the current over one period (1 / Freq) and
    writes it x Scale to the parameter val for the value display of the symbol.
    The display is updated at the end of every period (before the first period
    has ended it shows the RMS value measured so far).  For a DC signal the
    RMS value is the DC value.  Needs the Live simulation.

    Terminals: AmmeterAC(p, n)
    Parameters:
        Rm      internal resistance (ohm)                               1e-3
        Freq    frequency of the signal to measure (Hz)                 50
        Scale   factor between the current and the displayed value  1000 (mA)
        val     displayed value (output for the value display)
    """
    def __init__(self, p, n):
        self.V = signal('in', voltage, p, n)
        self.I = signal('out', current, p, n)
        self.Rm = param(1.0e-3, 'Ω', 'Internal resistance')
        self.Freq = param(50.0, 'Hz', 'Frequency of the signal (the RMS value is computed over one period)')
        self.Scale = param(1000.0, '', 'Factor between the current and the displayed value')
        self.val = param(0.0, '', 'Displayed value (RMS, output for the value display)')
        self._acc = 0.0        # integral of the square over the current period
        self._el = 0.0         # time elapsed in the current period
        self._t = None         # time of the previous call
        self._pub_first = True # no period finished yet

    def analog(self):
        self.I += self.V / self.Rm

    def live(self):
        """Called after every accepted step."""
        t = float(time.value)
        if self._t is None or t < self._t:              # first call or restart
            self._acc, self._el, self._t = 0.0, 0.0, t
            self._pub_first = True
            self.val = 0.0
            return
        dt = t - self._t
        self._t = t
        if dt <= 0.0:
            return
        x = float(self.V * 1.0) / float(self.Rm)
        self._acc += x * x * dt
        self._el += dt
        T = 1.0 / max(1e-9, float(self.Freq))
        if self._el >= T * (1.0 - 1e-9):                # period finished: publish and start again
            self.val = sqrt(self._acc / self._el) * float(self.Scale)
            self._acc, self._el = 0.0, 0.0
            self._pub_first = False
        elif self._pub_first:
            self.val = sqrt(self._acc / self._el) * float(self.Scale)
