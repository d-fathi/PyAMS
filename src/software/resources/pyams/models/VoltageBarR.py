#-------------------------------------------------------------------------------
# Name:        VoltageBarR (one-pin voltage source with a series resistance)
# Author:      d.fathi
# Created:     28/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current


class VoltageBarR(model):
    """
    One-pin voltage source with a series resistance: a supply bar Vdc that
    feeds the node through R (for example a pull-up resistor to a supply).

        Vdc ---[ R ]--- p          I (into the element) = (V(p) - Vdc) / R

    Terminals: VoltageBarR(p)      (the reference is the ground node "0")
    Parameters:
        Vdc   voltage of the bar (V)                              5.0
        R     series resistance (ohm)                             1000
    """
    def __init__(self, p, n='0'):
        self.V = signal('in', voltage, p, n)
        self.I = signal('out', current, p, n)
        self.Vdc = param(5.0, 'V', 'Voltage of the bar relative to ground')
        self.R = param(1000.0, 'Ω', 'Series resistance')

    def analog(self):
        self.I += (self.V - self.Vdc) / self.R
