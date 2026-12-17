#-------------------------------------------------------------------------------
# Name:        Sum (block of a block diagram)
# Author:      d.fathi
# Created:     16/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage


# Summing junction, two inputs --------------------------------------------------
class Sum(model):
    """
    Summing junction of a block diagram with two inputs, in volts:

        Vout = Ka * Va + Kb * Vb

    The inputs draw no current; the output is an ideal voltage source (against
    the ground).  With Ka = 1 and Kb = -1 it is a subtractor (the error of a
    feedback loop).

    Terminals: Sum(a, b, out).

    Attributes:
        Va, Vb (signal): input voltages, a and b to ground (no current).
        Vout   (signal): output voltage, out to ground.
        Ka, Kb (param): sign / weight of each input, V/V (default 1).
    """
    def __init__(self, a, b, out):
        self.Va = signal('in', voltage, a, '0')
        self.Vb = signal('in', voltage, b, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Ka = param(1.0, 'V/V', 'Weight of input a')
        self.Kb = param(1.0, 'V/V', 'Weight of input b')

    def analog(self):
        self.Vout += self.Ka * self.Va + self.Kb * self.Vb


# Summing junction, three inputs ------------------------------------------------
class Sum3(model):
    """
    Summing junction of a block diagram with three inputs, in volts:

        Vout = Ka * Va + Kb * Vb + Kc * Vc

    Same as Sum, with a third input c.

    Terminals: Sum3(a, b, c, out).

    Attributes:
        Va, Vb, Vc (signal): input voltages, to ground (no current).
        Vout       (signal): output voltage, out to ground.
        Ka, Kb, Kc (param): sign / weight of each input, V/V (default 1).
    """
    def __init__(self, a, b, c, out):
        self.Va = signal('in', voltage, a, '0')
        self.Vb = signal('in', voltage, b, '0')
        self.Vc = signal('in', voltage, c, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Ka = param(1.0, 'V/V', 'Weight of input a')
        self.Kb = param(1.0, 'V/V', 'Weight of input b')
        self.Kc = param(1.0, 'V/V', 'Weight of input c')

    def analog(self):
        self.Vout += self.Ka * self.Va + self.Kb * self.Vb + self.Kc * self.Vc
