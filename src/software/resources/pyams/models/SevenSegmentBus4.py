#-------------------------------------------------------------------------------
# Name:        SevenSegmentBus4 (4-digit 7-segment display with a 16-bit bus)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class SevenSegmentBus4(model):
    """
    4-digit 7-segment display driven by a 16-bit binary bus (dsignal inputs,
    d0 = least significant bit).  The bus value is shown in hexadecimal
    (Base = 16) or in decimal (Base = 10; a value above 9999 shows its last
    4 digits).

    live() writes the value to be shown to the parameter val for the 7-segment
    widget of the symbol.  Needs the Live simulation.

    Terminals: SevenSegmentBus4(d0, d1, d2, d3, d4, d5, d6, d7, d8, d9, d10, d11, d12, d13, d14, d15)
    Parameters:
        Base   16: hexadecimal display;  10: decimal display             16
        val    the displayed value (output for the widget)
    """
    def __init__(self, d0, d1, d2, d3, d4, d5, d6, d7, d8, d9, d10, d11, d12, d13, d14, d15):
        self.B0 = dsignal('in', d0)
        self.B1 = dsignal('in', d1)
        self.B2 = dsignal('in', d2)
        self.B3 = dsignal('in', d3)
        self.B4 = dsignal('in', d4)
        self.B5 = dsignal('in', d5)
        self.B6 = dsignal('in', d6)
        self.B7 = dsignal('in', d7)
        self.B8 = dsignal('in', d8)
        self.B9 = dsignal('in', d9)
        self.B10 = dsignal('in', d10)
        self.B11 = dsignal('in', d11)
        self.B12 = dsignal('in', d12)
        self.B13 = dsignal('in', d13)
        self.B14 = dsignal('in', d14)
        self.B15 = dsignal('in', d15)
        self.Base = param(16, '', '16: hexadecimal, 10: decimal')
        self.val = param(0.0, '', 'Displayed value (output for the widget)')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        v = 0
        for k in range(16):
            v |= (int(getattr(self, 'B%d' % k)) & 1) << k
        if float(self.Base) < 12:
            v = v % 10000
        self.val = float(v)
