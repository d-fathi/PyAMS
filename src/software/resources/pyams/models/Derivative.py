#-------------------------------------------------------------------------------
# Name:        Derivative (block of a block diagram)
# Author:      d.fathi
# Created:     16/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage
from pyams.lib import ddt


# Derivative block --------------------------------------------------------------
class Derivative(model):
    """
    Ideal derivative block of a block diagram, in volts:

        Vout = K * dVin/dt

    The input draws no current; the output is an ideal voltage source (against
    the ground).  The derivative is 0 in a DC analysis and at the start of a
    transient run.  An ideal derivative amplifies noise and steps: drive it
    with a signal that has no jump, or keep K small.

    Terminals: Derivative(inp, out).

    Attributes:
        Vin  (signal): input voltage, inp to ground (no current).
        Vout (signal): output voltage, out to ground.
        K (param): derivative time, s (V.s/V, default 1).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, 's', 'Derivative time')

    def analog(self):
        self.Vout += self.K * ddt(self.Vin)
