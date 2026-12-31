#-------------------------------------------------------------------------------
# Name:        SevenSegmentAnalogEnable (7-segment display with an enable pin, common cathode)
# Author:      d.fathi
# Created:     30/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import signal, param, model
from pyams.lib import voltage, current


class SevenSegmentAnalogEnable(model):
    """
    7-segment display with its segments a ... g driven by the voltage of their
    pins (the common cathode is the ground node "0").  A segment is lit when
    the voltage of its pin is above the threshold Vth (or below it when
    Active = 0, for an active-low driver).  The pins draw (almost) no current.

    The extra pin "en" enables the display: while the voltage of en is below
    Ven (or above it when EnActive = 0) the display is off (all segments
    dark, val = 0), whatever the segment pins do.

    live() writes the lit segments as a bit mask to the parameter val for the
    7-segment widget of the symbol (bit0 = a ... bit6 = g).

    Terminals: SevenSegmentAnalogEnable(a, b, c, d, e, f, g, en)
    Parameters:
        Vth      threshold voltage of a segment (V)               1.5
        Active   1: lit above Vth (common cathode);  0: lit below Vth   1
        Ven      threshold voltage of the enable pin en (V)       1.5
        EnActive 1: enabled above Ven;  0: enabled below Ven      1
        Rin      input resistance of every segment pin (ohm)      1e9
        val      bit mask of the lit segments (output for the widget)
    """
    def __init__(self, a, b, c, d, e, f, g, en, n='0'):
        self.Vsel = signal('in', voltage, en, n)
        self.Isel = signal('out', current, en, n)
        self.Va = signal('in', voltage, a, n)
        self.Vb = signal('in', voltage, b, n)
        self.Vc = signal('in', voltage, c, n)
        self.Vd = signal('in', voltage, d, n)
        self.Ve = signal('in', voltage, e, n)
        self.Vf = signal('in', voltage, f, n)
        self.Vg = signal('in', voltage, g, n)
        self.Ia = signal('out', current, a, n)
        self.Ib = signal('out', current, b, n)
        self.Ic = signal('out', current, c, n)
        self.Id = signal('out', current, d, n)
        self.Ie = signal('out', current, e, n)
        self.If = signal('out', current, f, n)
        self.Ig = signal('out', current, g, n)
        self.Vth = param(1.5, 'V', 'Threshold voltage of a segment')
        self.Ven = param(1.5, 'V', 'Threshold voltage of the enable pin en')
        self.EnActive = param(1, '', '1: enabled above Ven, 0: enabled below Ven')
        self.Active = param(1, '', '1: lit above Vth, 0: lit below Vth')
        self.Rin = param(1.0e9, 'Ω', 'Input resistance of a segment pin')
        self.val = param(0.0, '', 'Lit segments as a bit mask (output for the widget)')

    def analog(self):
        # the pins draw only the tiny current of the input resistance Rin
        self.Isel += self.Vsel / self.Rin
        self.Ia += self.Va / self.Rin
        self.Ib += self.Vb / self.Rin
        self.Ic += self.Vc / self.Rin
        self.Id += self.Vd / self.Rin
        self.Ie += self.Ve / self.Rin
        self.If += self.Vf / self.Rin
        self.Ig += self.Vg / self.Rin

    def live(self):
        """Called after every accepted step."""
        en = float(self.Vsel * 1.0) >= float(self.Ven)
        if float(self.EnActive) < 0.5:
            en = not en
        if not en:
            self.val = 0.0
            return
        high = float(self.Active) >= 0.5
        th = float(self.Vth)
        m = 0
        vs = (self.Va * 1.0, self.Vb * 1.0, self.Vc * 1.0, self.Vd * 1.0,
              self.Ve * 1.0, self.Vf * 1.0, self.Vg * 1.0)
        for k, v in enumerate(vs):
            v = float(v)
            if (v >= th) == high:
                m |= (1 << k)
        self.val = float(m)
