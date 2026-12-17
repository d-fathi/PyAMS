#-------------------------------------------------------------------------------
# Name:        Mul (multiplier block of a block diagram)
# Author:      d.fathi
# Created:     17/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage


# Multiplier, two inputs --------------------------------------------------------
class Mul(model):
    """
    Multiplier of a block diagram with two inputs, in volts:

        Vout = K * Va * Vb

    The inputs draw no current; the output is an ideal voltage source (against
    the ground).

    Terminals: Mul(a, b, out).

    Attributes:
        Va, Vb (signal): input voltages, a and b to ground (no current).
        Vout   (signal): output voltage, out to ground.
        K      (param): scale factor, 1/V (default 1).
    """
    def __init__(self, a, b, out):
        self.Va = signal('in', voltage, a, '0')
        self.Vb = signal('in', voltage, b, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, '1/V', 'Scale factor')

    def analog(self):
        self.Vout += self.K * self.Va * self.Vb


# Multiplier, three inputs ------------------------------------------------------
class Mul3(model):
    """
    Multiplier of a block diagram with three inputs, in volts:

        Vout = K * Va * Vb * Vc

    Terminals: Mul3(a, b, c, out).

    Attributes:
        Va, Vb, Vc (signal): input voltages, to ground (no current).
        Vout       (signal): output voltage, out to ground.
        K          (param): scale factor, 1/V^2 (default 1).
    """
    def __init__(self, a, b, c, out):
        self.Va = signal('in', voltage, a, '0')
        self.Vb = signal('in', voltage, b, '0')
        self.Vc = signal('in', voltage, c, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, '1/V^2', 'Scale factor')

    def analog(self):
        self.Vout += self.K * self.Va * self.Vb * self.Vc
