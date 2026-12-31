#-------------------------------------------------------------------------------
# Name:        SevenSegmentBus2 (2-digit 7-segment display with a 8-bit bus)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class SevenSegmentBus2(model):
    """
    2-digit 7-segment display driven by a 8-bit binary bus (dsignal inputs,
    d0 = least significant bit).  The bus value is shown in hexadecimal
    (Base = 16) or in decimal (Base = 10; a value above 99 shows its last
    2 digits).

    live() writes the value to be shown to the parameter val for the 7-segment
    widget of the symbol.  Needs the Live simulation.

    Terminals: SevenSegmentBus2(d0, d1, d2, d3, d4, d5, d6, d7)
    Parameters:
        Base   16: hexadecimal display;  10: decimal display             16
        val    the displayed value (output for the widget)
    """
    def __init__(self, d0, d1, d2, d3, d4, d5, d6, d7):
        self.B0 = dsignal('in', d0)
        self.B1 = dsignal('in', d1)
        self.B2 = dsignal('in', d2)
        self.B3 = dsignal('in', d3)
        self.B4 = dsignal('in', d4)
        self.B5 = dsignal('in', d5)
        self.B6 = dsignal('in', d6)
        self.B7 = dsignal('in', d7)
        self.Base = param(16, '', '16: hexadecimal, 10: decimal')
        self.val = param(0.0, '', 'Displayed value (output for the widget)')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        v = 0
        for k in range(8):
            v |= (int(getattr(self, 'B%d' % k)) & 1) << k
        if float(self.Base) < 12:
            v = v % 100
        self.val = float(v)
