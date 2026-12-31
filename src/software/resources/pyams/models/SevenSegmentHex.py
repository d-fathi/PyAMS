#-------------------------------------------------------------------------------
# Name:        SevenSegmentHex (7-segment display, 4-bit hexadecimal input)
# Author:      d.fathi
# Created:     30/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class SevenSegmentHex(model):
    """
    7-segment display with a 4-bit digital input: it shows the value of the
    input as one hexadecimal digit (0 ... 9 A b C d E F).  The decoder is
    inside the display (it needs no Seven Segment Decoder).

    live() writes the value 0 ... 15 to the parameter val for the 7-segment
    widget of the symbol (format Hex).

    Terminals: SevenSegmentHex(d0, d1, d2, d3)        d0 = LSB, d3 = MSB
               (the four nodes are a bit each; a bus can be used with the node list)
    Parameters:
        val   value shown, 0 ... 15 (output for the widget)
    """
    def __init__(self, d0, d1, d2, d3):
        self.D0 = dsignal('in', d0)
        self.D1 = dsignal('in', d1)
        self.D2 = dsignal('in', d2)
        self.D3 = dsignal('in', d3)
        self.val = param(0.0, '', 'Value shown, 0 ... 15 (output for the widget)')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        v = ((int(self.D0) & 1) | ((int(self.D1) & 1) << 1)
             | ((int(self.D2) & 1) << 2) | ((int(self.D3) & 1) << 3))
        self.val = float(v)
