#-------------------------------------------------------------------------------
# Name:        LEDBarDigital8 (LED bar with 8 digital inputs)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class LEDBarDigital8(model):
    """
    LED bar of 8 segments, every segment is a digital input (dsignal, one bit
    each), for example the outputs of a counter or of a decoder.  A segment is
    lit when its bit is 1 (Active = 1) or 0 (Active = 0, for low-active
    outputs).  It draws no current.

    live() writes 1 (lit) or 0 to the parameters l1 ... l8 for the live
    segments of the symbol (l1 = pin a).  Needs the Live simulation.

    Terminals: LEDBarDigital8(a, b, c, d, e, f, g, h)
    Parameters:
        Active   1: lit when the bit is 1;  0: lit when the bit is 0       1
        l1 ... l8   1 when the segment is lit (outputs for the symbol)
    """
    def __init__(self, a, b, c, d, e, f, g, h):
        self.B1 = dsignal('in', a)
        self.B2 = dsignal('in', b)
        self.B3 = dsignal('in', c)
        self.B4 = dsignal('in', d)
        self.B5 = dsignal('in', e)
        self.B6 = dsignal('in', f)
        self.B7 = dsignal('in', g)
        self.B8 = dsignal('in', h)
        self.Active = param(1, '', '1: lit when the bit is 1, 0: lit when the bit is 0')
        self.l1 = param(0.0, '', '1 when segment 1 (pin a) is lit')
        self.l2 = param(0.0, '', '1 when segment 2 (pin b) is lit')
        self.l3 = param(0.0, '', '1 when segment 3 (pin c) is lit')
        self.l4 = param(0.0, '', '1 when segment 4 (pin d) is lit')
        self.l5 = param(0.0, '', '1 when segment 5 (pin e) is lit')
        self.l6 = param(0.0, '', '1 when segment 6 (pin f) is lit')
        self.l7 = param(0.0, '', '1 when segment 7 (pin g) is lit')
        self.l8 = param(0.0, '', '1 when segment 8 (pin h) is lit')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        high = float(self.Active) >= 0.5
        for k in range(1, 8 + 1):
            bit = int(getattr(self, 'B%d' % k)) & 1
            setattr(self, 'l%d' % k, 1.0 if (bool(bit) == high) else 0.0)
