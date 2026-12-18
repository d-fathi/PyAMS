#-------------------------------------------------------------------------------
# Name:        Current-to-voltage and voltage-to-current converters (blocks)
# Author:      d.fathi
# Created:     18/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current


class I2V(model):
    """
    Current-to-voltage converter of a block diagram: it measures the current of
    a branch and gives it as a voltage against the ground:

        Vout = K * I

    The measuring branch (p, n) is an ideal ammeter (a zero-volt source), so
    connect it IN SERIES with the branch to measure; I is the current that
    enters at p and leaves at n.  The output is an ideal voltage source.

    Terminals: I2V(p, n, out).

    Attributes:
        Vs   (signal): the 0 V measuring branch between p and n.
        I    (signal): its current, from p to n.
        Vout (signal): output voltage, out to ground.
        K    (param): conversion factor, V/A (default 1).
    """
    def __init__(self, p, n, out):
        self.Vs = signal('out', voltage, p, n)         # zero-volt ammeter
        self.I = signal('in', current, p, n)
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, 'V/A', 'Conversion factor')

    def analog(self):
        self.Vs += 0.0
        self.Vout += self.K * self.I


class V2I(model):
    """
    Voltage-to-current converter of a block diagram: the input voltage
    (against the ground, no current drawn) sets the current of a source:

        I = K * Vin

    The current flows through the source from p to n: it is taken from the
    node p and delivered to the node n.

    Terminals: V2I(inp, p, n).

    Attributes:
        Vin (signal): input voltage, inp to ground.
        I   (signal): output current, from p to n.
        K   (param): conversion factor, A/V (default 1).
    """
    def __init__(self, inp, p, n):
        self.Vin = signal('in', voltage, inp, '0')
        self.I = signal('out', current, p, n)

        self.K = param(1.0, 'A/V', 'Conversion factor')

    def analog(self):
        self.I += self.K * self.Vin
