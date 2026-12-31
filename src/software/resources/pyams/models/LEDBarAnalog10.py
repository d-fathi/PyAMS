#-------------------------------------------------------------------------------
# Name:        LEDBarAnalog10 (LED bar of 10 segments driven by a voltage)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current


class LEDBarAnalog10(model):
    """
    LED bar of 10 segments driven by the voltage of one pin (like a VU meter):
    segment k (k = 1 is the lowest) is lit when the voltage reaches
    Vmin + k * (Vmax - Vmin) / 10 (no segment below the first step).  With Dot = 1 only the highest lit
    segment is on (dot mode).  The pin draws (almost) no current.

    live() writes 1 (lit) or 0 to the parameters l1 ... l10 for the live
    segments of the symbol.  Needs the Live simulation.

    Terminals: LEDBarAnalog10(a)   (the second node is the ground "0")
    Parameters:
        Vmin   voltage below which no segment is lit (V)                 0
        Vmax   voltage at which the 10th segment lights up (V)           5
        Dot    0: bar mode;  1: dot mode                                 0
        Rin    input resistance of the pin (ohm)                         1e9
        l1 ... l10   1 when the segment is lit (outputs for the symbol)
    """
    def __init__(self, a, n='0'):
        self.Va = signal('in', voltage, a, n)
        self.Ia = signal('out', current, a, n)
        self.Vmin = param(0.0, 'V', 'Voltage below which no segment is lit')
        self.Vmax = param(5.0, 'V', 'Voltage of the last segment')
        self.Dot = param(0, '', '0: bar mode, 1: dot mode')
        self.Rin = param(1.0e9, 'Ω', 'Input resistance of the pin')
        self.l1 = param(0.0, '', '1 when segment 1 is lit')
        self.l2 = param(0.0, '', '1 when segment 2 is lit')
        self.l3 = param(0.0, '', '1 when segment 3 is lit')
        self.l4 = param(0.0, '', '1 when segment 4 is lit')
        self.l5 = param(0.0, '', '1 when segment 5 is lit')
        self.l6 = param(0.0, '', '1 when segment 6 is lit')
        self.l7 = param(0.0, '', '1 when segment 7 is lit')
        self.l8 = param(0.0, '', '1 when segment 8 is lit')
        self.l9 = param(0.0, '', '1 when segment 9 is lit')
        self.l10 = param(0.0, '', '1 when segment 10 is lit')

    def analog(self):
        # the pin draws only the tiny current of the input resistance Rin
        self.Ia += self.Va / self.Rin

    def live(self):
        """Called after every accepted step."""
        v = float(self.Va * 1.0)
        v0 = float(self.Vmin)
        step = (float(self.Vmax) - v0) / 10.0
        top = 0
        for k in range(1, 11):
            if v >= v0 + k * step - 1e-9:
                top = k
        dot = float(self.Dot) >= 0.5
        for k in range(1, 11):
            on = (k == top) if dot else (k <= top)
            setattr(self, 'l%d' % k, 1.0 if on else 0.0)
