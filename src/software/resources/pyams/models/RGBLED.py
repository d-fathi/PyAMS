#-------------------------------------------------------------------------------
# Name:        RGBLED (LED with three digital inputs: red, green, blue)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class RGBLED(model):
    """
    RGB LED with three digital inputs (dsignal): r, g and b.  Every input that
    is at 1 (Active = 1) or at 0 (Active = 0, common anode) switches its colour
    on, so the LED shows 8 colours: off, red, green, yellow, blue, magenta, cyan
    and white.  It draws no current.

    live() writes the colour as a bit mask to the parameter val for the LED
    widget of the symbol (bit0 = red, bit1 = green, bit2 = blue).  Needs the
    Live simulation.

    Terminals: RGBLED(r, g, b)
    Parameters:
        Active   1: a colour is on when its bit is 1;  0: when its bit is 0     1
        val      colour mask (output for the widget)
    """
    def __init__(self, r, g, b):
        self.R = dsignal('in', r)
        self.G = dsignal('in', g)
        self.B = dsignal('in', b)
        self.Active = param(1, '', '1: a colour is on when its bit is 1, 0: when its bit is 0')
        self.val = param(0.0, '', 'Colour mask: 1 = red, 2 = green, 4 = blue (output for the widget)')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        high = float(self.Active) >= 0.5
        m = 0
        for k, v in enumerate((int(self.R) & 1, int(self.G) & 1, int(self.B) & 1)):
            if bool(v) == high:
                m |= (1 << k)
        self.val = float(m)
