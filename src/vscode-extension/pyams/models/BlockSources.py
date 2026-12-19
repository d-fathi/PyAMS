#-------------------------------------------------------------------------------
# Name:        Step and ramp sources for block diagrams
# Author:      d.fathi
# Created:     18/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model, time
from pyams.lib import voltage


class Step(model):
    """
    Step source, in volts (output against the ground):

        Vout = V0                       for t <= Td
        Vout = V0 -> V1, linearly       for Td < t < Td + Tr
        Vout = V1                       for t >= Td + Tr

    Terminal: Step(out).

    Attributes:
        V0 (param): value before the step, V (default 0).
        V1 (param): value after the step, V (default 1).
        Td (param): time of the step, s (default 0).
        Tr (param): rise time, s (default 0 = ideal jump).
    """
    def __init__(self, out):
        self.V = signal('out', voltage, out, '0')

        self.V0 = param(0.0, 'V', 'Value before the step')
        self.V1 = param(1.0, 'V', 'Value after the step')
        self.Td = param(0.0, 's', 'Time of the step')
        self.Tr = param(0.0, 's', 'Rise time')

    def analog(self):
        t = float(time)
        if t <= self.Td:
            self.V += self.V0
        elif t >= self.Td + self.Tr:
            self.V += self.V1
        else:
            self.V += self.V0 + (self.V1 - self.V0) * (t - self.Td) / self.Tr


class Ramp(model):
    """
    Ramp source, in volts (output against the ground):

        Vout = V0                          for t <= Td
        Vout = V0 + Slope * (t - Td)       for t > Td

    Terminal: Ramp(out).

    Attributes:
        V0    (param): value before the ramp, V (default 0).
        Slope (param): slope, V/s (default 1000).
        Td    (param): start time, s (default 0).
    """
    def __init__(self, out):
        self.V = signal('out', voltage, out, '0')

        self.V0 = param(0.0, 'V', 'Value before the ramp')
        self.Slope = param(1000.0, 'V/s', 'Slope')
        self.Td = param(0.0, 's', 'Start time')

    def analog(self):
        t = float(time)
        self.V += self.V0 + (self.Slope * (t - self.Td) if t > self.Td else 0.0)
