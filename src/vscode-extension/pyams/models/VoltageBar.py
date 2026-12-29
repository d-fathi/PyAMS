#-------------------------------------------------------------------------------
# Name:        VoltageBar (one-pin voltage source, supply bar)
# Author:      d.fathi
# Created:     28/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage


class VoltageBar(model):
    """
    One-pin ideal voltage source: it sets the voltage of the node it is
    connected to, relative to the ground node "0" (a supply rail drawn as a
    bar, like VCC).

        V(p) = Vdc

    Terminals: VoltageBar(p)       (the second terminal n is the ground "0")
    Parameters:
        Vdc   voltage of the pin (V)                              5.0
    """
    def __init__(self, p, n='0'):
        self.V = signal('out', voltage, p, n)
        self.Vdc = param(5.0, 'V', 'Voltage of the pin relative to ground')

    def analog(self):
        self.V += self.Vdc
