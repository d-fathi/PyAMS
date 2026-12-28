#-------------------------------------------------------------------------------
# Name:        Saturation, Division and Power blocks
# Author:      d.fathi
# Created:     17/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage


class Saturation(model):
    """
    Saturation (limiter) block, in volts:

        Vout = min(max(Vin, Vmin), Vmax)

    Terminals: Saturation(inp, out).

    Attributes:
        Vmin (param): lower limit, V (default -1).
        Vmax (param): upper limit, V (default 1).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Vmin = param(-1.0, 'V', 'Lower limit')
        self.Vmax = param(1.0, 'V', 'Upper limit')

    def analog(self):
        self.Vout += min(max(float(self.Vin), self.Vmin), self.Vmax)


class Division(model):
    """
    Divider block with two inputs, in volts:

        Vout = K * Va / Vb

    The denominator is kept away from zero (|Vb| >= 1e-12).

    Terminals: Division(a, b, out).  a is the numerator, b the denominator.

    Attributes:
        K (param): scale factor, V (default 1).
    """
    def __init__(self, a, b, out):
        self.Va = signal('in', voltage, a, '0')
        self.Vb = signal('in', voltage, b, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, 'V', 'Scale factor')

    def analog(self):
        b = float(self.Vb)
        if abs(b) < 1e-12:
            b = 1e-12 if b >= 0 else -1e-12
        self.Vout += self.K * float(self.Va) / b


class Pow(model):
    """
    Power block, in volts:

        Vout = K * Vin ** n

    For a negative input and a non-integer n the input is taken as 0 (no
    complex result).

    Terminals: Pow(inp, out).

    Attributes:
        n (param): exponent (default 2).
        K (param): scale factor (default 1).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.n = param(2.0, '', 'Exponent')
        self.K = param(1.0, '', 'Scale factor')

    def analog(self):
        x = float(self.Vin)
        n = float(self.n)
        if x < 0 and n != int(n):
            x = 0.0
        if x == 0 and n < 0:
            x = 1e-12
        self.Vout += self.K * x ** n
