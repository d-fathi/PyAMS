#-------------------------------------------------------------------------------
# Name:        LogicProbe (logic level indicator)
# Author:      d.fathi
# Created:     31/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from pyams.lib import model, dsignal, param


class LogicProbe(model):
    """
    Logic probe: it shows the logic level of a digital node.  The parameter hi
    is 1 while the node is at 1 (the H light) and the parameter lo is 1 while
    it is at 0 (the L light).  It draws no current.

    live() writes hi and lo for the two lights of the symbol.  Needs the Live
    simulation.

    Terminals: LogicProbe(a)
    Parameters:
        hi   1 when the node is at 1 (output for the symbol)
        lo   1 when the node is at 0 (output for the symbol)
    """
    def __init__(self, a):
        self.A = dsignal('in', a)
        self.hi = param(0.0, '', '1 when the node is at logic 1 (output for the widget)')
        self.lo = param(1.0, '', '1 when the node is at logic 0 (output for the widget)')

    def digital(self):
        pass

    def live(self):
        """Called after every accepted step."""
        one = (int(self.A) & 1) == 1
        self.hi = 1.0 if one else 0.0
        self.lo = 0.0 if one else 1.0
