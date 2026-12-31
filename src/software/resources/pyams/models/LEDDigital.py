#-------------------------------------------------------------------------------
# Name:        LEDDigital (LED with a digital input)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class LEDDigital(model):
    """
    Light emitting diode with a digital input (dsignal): it lights up when the
    bit on its pin is 1 (Active = 1) or 0 (Active = 0, for a low-active
    output).  It draws no current: it is only an indicator for the digital
    outputs (gates, counters, flip-flops ...).

    live() writes 1 (lit) or 0 to the parameter lit for the LED widget of the
    symbol.  Needs the Live simulation.

    Terminals: LEDDigital(a)
    Parameters:
        Active   1: lit when the bit is 1;  0: lit when the bit is 0       1
        lit      1 when the LED is lit (output for the widget)
    """
    def __init__(self, a):
        self.A = dsignal('in', a)
        self.Active = param(1, '', '1: lit when the bit is 1, 0: lit when the bit is 0')
        self.lit = param(0.0, '', '1 when the LED is lit (output for the widget)')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        high = float(self.Active) >= 0.5
        self.lit = 1.0 if (bool(int(self.A) & 1) == high) else 0.0
