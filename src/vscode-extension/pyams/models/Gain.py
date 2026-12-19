#-------------------------------------------------------------------------------
# Name:        Gain (block of a block diagram)
# Author:      d.fathi
# Created:     16/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage


# Gain block --------------------------------------------------------------------
class Gain(model):
    """
    Ideal gain block of a block diagram, in volts:

        Vout = K * Vin

    The input draws no current; the output is an ideal voltage source (against
    the ground), so its current is set by the circuit that it drives.
    A negative K gives an inverting block.

    Terminals: Gain(inp, out).

    Attributes:
        Vin  (signal): input voltage, inp to ground (no current).
        Vout (signal): output voltage, out to ground.
        K (param): gain, V/V (default 1).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, 'V/V', 'Gain')

    def analog(self):
        self.Vout += self.K * self.Vin
