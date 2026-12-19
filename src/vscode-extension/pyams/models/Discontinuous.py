#-------------------------------------------------------------------------------
# Name:        Dead zone, sign, minimum and maximum blocks
# Author:      d.fathi
# Created:     18/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from math import tanh
from pyams.lib import signal, param, model
from pyams.lib import voltage


class DeadZone(model):
    """
    Dead zone block, in volts: the output is zero inside the zone and follows
    the input (shifted by the edge) outside of it.

        Vout = Vin - Vmax   if Vin > Vmax
        Vout = Vin - Vmin   if Vin < Vmin
        Vout = 0            otherwise

    Terminals: DeadZone(inp, out).

    Attributes:
        Vmin (param): lower edge of the zone, V (default -0.5).
        Vmax (param): upper edge of the zone, V (default 0.5).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Vmin = param(-0.5, 'V', 'Lower edge of the dead zone')
        self.Vmax = param(0.5, 'V', 'Upper edge of the dead zone')

    def analog(self):
        x = float(self.Vin)
        if x > self.Vmax:
            self.Vout += x - self.Vmax
        elif x < self.Vmin:
            self.Vout += x - self.Vmin


class Sign(model):
    """
    Sign block, in volts:  Vout = Vh * tanh(Vin / Eps)

    With a small Eps this is the sign function (-Vh, 0 or +Vh) with a short
    smooth transition of width about Eps around zero; a perfectly sharp sign
    is hard for the solver.  Eps <= 0 gives the exact sign.

    Terminals: Sign(inp, out).

    Attributes:
        Vh  (param): output amplitude, V (default 1).
        Eps (param): width of the transition around zero, V (default 1 mV).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Vh = param(1.0, 'V', 'Output amplitude')
        self.Eps = param(1e-3, 'V', 'Width of the transition around zero')

    def analog(self):
        x = float(self.Vin)
        if self.Eps > 0:
            self.Vout += self.Vh * tanh(x / self.Eps)
        else:
            self.Vout += self.Vh * ((x > 0) - (x < 0))


class Min(model):
    """
    Minimum of two inputs, in volts:  Vout = min(Va, Vb)

    Terminals: Min(a, b, out).
    """
    def __init__(self, a, b, out):
        self.Va = signal('in', voltage, a, '0')
        self.Vb = signal('in', voltage, b, '0')
        self.Vout = signal('out', voltage, out, '0')

    def analog(self):
        self.Vout += min(float(self.Va), float(self.Vb))


class Max(model):
    """
    Maximum of two inputs, in volts:  Vout = max(Va, Vb)

    Terminals: Max(a, b, out).
    """
    def __init__(self, a, b, out):
        self.Va = signal('in', voltage, a, '0')
        self.Vb = signal('in', voltage, b, '0')
        self.Vout = signal('out', voltage, out, '0')

    def analog(self):
        self.Vout += max(float(self.Va), float(self.Vb))
