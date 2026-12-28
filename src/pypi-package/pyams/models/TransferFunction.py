#-------------------------------------------------------------------------------
# Name:        Transfer function blocks (first and second order)
# Author:      d.fathi
# Created:     17/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from math import sqrt
from pyams.lib import signal, param, model, idt
from pyams.lib import voltage


# First order -------------------------------------------------------------------
class TF1(model):
    """
    Transfer function of the first order, in volts:

        Vout / Vin = K / (1 + tau*s)

    The input draws no current; the output is an ideal voltage source (against
    the ground).  The output is read back from its own node, so the accuracy
    follows the simulation step: take a step much smaller than tau.

    Terminals: TF1(inp, out).

    Attributes:
        Vin  (signal): input voltage, inp to ground (no current).
        Vout (signal): output voltage, out to ground.
        K   (param): DC gain, V/V (default 1).
        tau (param): time constant, s (default 1 ms).
        Ic  (param): initial value of the output, V (default 0).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')
        self.Vy = signal('in', voltage, out, '0')      # the output node (read back)

        self.K = param(1.0, 'V/V', 'DC gain')
        self.tau = param(1e-3, 's', 'Time constant')
        self.Ic = param(0.0, 'V', 'Initial value of the output')

    def analog(self):
        self.Vout += idt((self.K * self.Vin - self.Vy) / self.tau, self.Ic)


# Second order ------------------------------------------------------------------
class TF2(model):
    """
    Transfer function of the second order, in volts:

        Vout / Vin = K * wn^2 / (s^2 + 2*zeta*wn*s + wn^2)

    The input draws no current; the output is an ideal voltage source.  The
    block uses one hidden node (named after the output node plus "__v") for
    the derivative of the output.  Take a simulation step much smaller than
    1/wn.

    Terminals: TF2(inp, out).

    Attributes:
        K    (param): DC gain, V/V (default 1).
        wn   (param): natural pulsation, rad/s (default 1000).
        zeta (param): damping ratio (default 0.7).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')
        self.Vy = signal('in', voltage, out, '0')
        inner = '%s__v' % out
        self.Vdo = signal('out', voltage, inner, '0')  # state: derivative of the output
        self.Vd = signal('in', voltage, inner, '0')

        self.K = param(1.0, 'V/V', 'DC gain')
        self.wn = param(1000.0, 'rad/s', 'Natural pulsation')
        self.zeta = param(0.7, '', 'Damping ratio')

    def analog(self):
        w = self.wn
        self.Vout += idt(self.Vd, 0.0)
        self.Vdo += idt(self.K * w * w * self.Vin
                        - 2.0 * self.zeta * w * self.Vd - w * w * self.Vy, 0.0)
