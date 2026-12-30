#-------------------------------------------------------------------------------
# Name:        SevenSegmentDigital (7-segment display with digital inputs)
# Author:      d.fathi
# Created:     30/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class SevenSegmentDigital(model):
    """
    7-segment display whose segments a ... g are digital inputs (dsignal, one
    bit each), for example the outputs of SevenSegmentDecoder.  A segment is
    lit when its bit is 1 (Active = 1) or 0 (Active = 0, common anode with a
    low-active driver).

    live() writes the lit segments as a bit mask to the parameter val for the
    7-segment widget of the symbol (bit0 = a ... bit6 = g).

    Terminals: SevenSegmentDigital(a, b, c, d, e, f, g)
    Parameters:
        Active   1: lit when the bit is 1;  0: lit when the bit is 0       1
        val      bit mask of the lit segments (output for the widget)
    """
    def __init__(self, a, b, c, d, e, f, g):
        self.A = dsignal('in', a)
        self.B = dsignal('in', b)
        self.C = dsignal('in', c)
        self.D = dsignal('in', d)
        self.E = dsignal('in', e)
        self.F = dsignal('in', f)
        self.G = dsignal('in', g)
        self.Active = param(1, '', '1: lit when the bit is 1, 0: lit when the bit is 0')
        self.val = param(0.0, '', 'Lit segments as a bit mask (output for the widget)')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        high = float(self.Active) >= 0.5
        bits = (int(self.A) & 1, int(self.B) & 1, int(self.C) & 1, int(self.D) & 1,
                int(self.E) & 1, int(self.F) & 1, int(self.G) & 1)
        m = 0
        for k, v in enumerate(bits):
            if bool(v) == high:
                m |= (1 << k)
        self.val = float(m)
