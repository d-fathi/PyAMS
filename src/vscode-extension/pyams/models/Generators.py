#-------------------------------------------------------------------------------
# Name:        Signal generators with one output (time, constant, waves)
# Author:      d.fathi
# Created:     18/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from math import sin, cos, tanh, pi
from pyams.lib import signal, param, model, time
from pyams.lib import voltage


class _Wave(model):
    """
    Base of the periodic generators: one output, a voltage against the ground.

        phase = F * t + Ph/360          (in cycles)
        Vout  = Off + A * shape(phase)

    Terminal: Generator(out).

    Attributes:
        A   (param): amplitude, V (default 1).
        F   (param): frequency, Hz (default 1 kHz); the period is 1/F.
        Ph  (param): phase, degrees (default 0).
        Off (param): offset, V (default 0).
    """
    def __init__(self, out):
        self.V = signal('out', voltage, out, '0')

        self.A = param(1.0, 'V', 'Amplitude')
        self.F = param(1000.0, 'Hz', 'Frequency (the period is 1/F)')
        self.Ph = param(0.0, 'deg', 'Phase')
        self.Off = param(0.0, 'V', 'Offset')

    def _phase(self):
        """Phase in cycles, reduced to [0, 1)."""
        x = float(self.F) * float(time) + float(self.Ph) / 360.0
        return x - int(x // 1)

    def analog(self):
        self.V += self.Off + self.A * self.shape(self._phase())


class Constant(model):
    """
    Constant generator:  Vout = V

    Terminal: Constant(out).

    Attributes:
        Value (param): value, V (default 1).
    """
    def __init__(self, out):
        self.V = signal('out', voltage, out, '0')
        self.Value = param(1.0, 'V', 'Value')

    def analog(self):
        self.V += self.Value


class Time(model):
    """
    Time generator: the output is the simulation time,  Vout = K * t.

    Terminal: Time(out).

    Attributes:
        K (param): scale factor, V/s (default 1).
    """
    def __init__(self, out):
        self.V = signal('out', voltage, out, '0')
        self.K = param(1.0, 'V/s', 'Scale factor')

    def analog(self):
        self.V += self.K * float(time)


class Sine(_Wave):
    """Sine wave:  Vout = Off + A*sin(2*pi*(F*t + Ph/360))."""
    def shape(self, x):
        return sin(2.0 * pi * x)


class Cosine(_Wave):
    """Cosine wave:  Vout = Off + A*cos(2*pi*(F*t + Ph/360))."""
    def shape(self, x):
        return cos(2.0 * pi * x)


class Square(_Wave):
    """
    Square wave between Off-A and Off+A (high for the first Duty of the cycle).

    Extra attribute: Duty (param), the high fraction of the period, 0..1
    (default 0.5).
    """
    def __init__(self, out):
        super().__init__(out)
        self.Duty = param(0.5, '', 'High fraction of the period')

    def shape(self, x):
        return 1.0 if x < self.Duty else -1.0


class Sawtooth(_Wave):
    """Sawtooth wave: rises linearly from Off-A to Off+A in each period, then jumps back."""
    def shape(self, x):
        return 2.0 * x - 1.0


class Triangle(_Wave):
    """Triangle wave between Off-A and Off+A (starts at Off-A, peaks at half period)."""
    def shape(self, x):
        return 4.0 * x - 1.0 if x < 0.5 else 3.0 - 4.0 * x


class TanhStep(model):
    """
    Smooth step (hyperbolic tangent):

        Vout = Off + A * tanh((t - Td) / Tau)

    It goes from Off-A to Off+A around t = Td; the transition lasts a few Tau.

    Terminal: TanhStep(out).

    Attributes:
        A   (param): half of the swing, V (default 1).
        Td  (param): time of the middle of the step, s (default 1 ms).
        Tau (param): time constant of the transition, s (default 0.1 ms).
        Off (param): offset, V (default 0).
    """
    def __init__(self, out):
        self.V = signal('out', voltage, out, '0')

        self.A = param(1.0, 'V', 'Half of the swing')
        self.Td = param(1e-3, 's', 'Time of the middle of the step')
        self.Tau = param(1e-4, 's', 'Time constant of the transition')
        self.Off = param(0.0, 'V', 'Offset')

    def analog(self):
        self.V += self.Off + self.A * tanh((float(time) - self.Td) / self.Tau)
