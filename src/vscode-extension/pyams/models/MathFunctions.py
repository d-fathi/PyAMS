#-------------------------------------------------------------------------------
# Name:        Math function blocks of a block diagram
# Author:      d.fathi
# Created:     17/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from math import exp, log, log10, sin, cos, tan, sqrt, atan, tanh
from pyams.lib import signal, param, model
from pyams.lib import voltage


class _Function(model):
    """
    Base of the function blocks:  Vout = K * f(Vin)  (volts, no input current,
    the output is an ideal voltage source against the ground).

    Terminals: Block(inp, out).

    Attributes:
        Vin  (signal): input voltage, inp to ground (no current).
        Vout (signal): output voltage, out to ground.
        K (param): scale factor of the output (default 1).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.K = param(1.0, 'V', 'Scale factor of the output')

    def analog(self):
        self.Vout += self.K * self.f(self.Vin)


class Exp(_Function):
    """Vout = K * exp(Vin)   (the argument is limited to 700 to avoid overflow)."""
    def f(self, x):
        return exp(min(x, 700.0))


class Log(_Function):
    """Vout = K * ln(Vin)   (natural logarithm; Vin is limited to >= 1e-30)."""
    def f(self, x):
        return log(max(x, 1e-30))


class Log10(_Function):
    """Vout = K * log10(Vin)   (Vin is limited to >= 1e-30)."""
    def f(self, x):
        return log10(max(x, 1e-30))


class Sin(_Function):
    """Vout = K * sin(Vin)   (Vin in radians)."""
    def f(self, x):
        return sin(x)


class Cos(_Function):
    """Vout = K * cos(Vin)   (Vin in radians)."""
    def f(self, x):
        return cos(x)


class Tan(_Function):
    """Vout = K * tan(Vin)   (Vin in radians)."""
    def f(self, x):
        return tan(x)


class Atan(_Function):
    """Vout = K * atan(Vin)   (result in radians)."""
    def f(self, x):
        return atan(x)


class Tanh(_Function):
    """Vout = K * tanh(Vin)."""
    def f(self, x):
        return tanh(x)


class Sqrt(_Function):
    """Vout = K * sqrt(Vin)   (Vin is limited to >= 0)."""
    def f(self, x):
        return sqrt(max(x, 0.0))


class Abs(_Function):
    """Vout = K * |Vin|."""
    def f(self, x):
        return abs(x)
