#-------------------------------------------------------------------------------
# Name:        PID controller block
# Author:      d.fathi
# Created:     17/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model, idt, ddt
from pyams.lib import voltage


class PID(model):
    """
    PID controller of a block diagram, in volts (the input is the error):

        Vout = Kp*e + Ki * integral(e dt) + Kd * de/dt

    The input draws no current; the output is an ideal voltage source.  The
    derivative is not filtered: a noisy or stepped input gives large spikes.

    Terminals: PID(inp, out).

    Attributes:
        Kp (param): proportional gain, V/V (default 1).
        Ki (param): integral gain, 1/s (default 0).
        Kd (param): derivative gain, s (default 0).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Kp = param(1.0, 'V/V', 'Proportional gain')
        self.Ki = param(0.0, '1/s', 'Integral gain')
        self.Kd = param(0.0, 's', 'Derivative gain')

    def analog(self):
        integral = idt(self.Vin, 0.0)       # idt/ddt are always called
        derivative = ddt(self.Vin)
        self.Vout += self.Kp * self.Vin + self.Ki * integral + self.Kd * derivative
