#-------------------------------------------------------------------------------
# Name:        Integrator (block of a block diagram)
# Author:      d.fathi
# Created:     16/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage
from pyams.lib import idt


# Integrator block --------------------------------------------------------------
class Integrator(model):
    """
    Ideal integrator block of a block diagram, in volts:

        Vout(t) = Ic + K * integral of Vin dt        (from the start of the run)

    The input draws no current; the output is an ideal voltage source (against
    the ground).  In a DC analysis, and at the start of a transient run, the
    output is the initial value Ic.

    Terminals: Integrator(inp, out).

    Attributes:
        Vin  (signal): input voltage, inp to ground (no current).
        Vout (signal): output voltage, out to ground.
        K  (param): integration gain, 1/s (default 1).
        Ic (param): initial output voltage, V (default 0).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, '1/s', 'Integration gain')
        self.Ic = param(0.0, 'V', 'Initial output voltage')

    def analog(self):
        self.Vout += idt(self.K * self.Vin, self.Ic)
