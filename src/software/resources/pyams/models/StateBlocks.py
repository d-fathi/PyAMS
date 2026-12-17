#-------------------------------------------------------------------------------
# Name:        Delay, rate limiter, sample & hold and hysteresis blocks
# Author:      d.fathi
# Created:     18/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from bisect import bisect_right
from pyams.lib import signal, param, model
from pyams.lib import voltage
from pyams.lib import ddt, accepting, time
from pyams.models.Comparator import Comparator


# Delay -------------------------------------------------------------------------
class Delay(model):
    """
    Pure time delay, in volts:  Vout(t) = Vin(t - Td)

    The accepted points of the input are stored and the output is read from
    them by linear interpolation; for t < Td the output is Ic.  If Td is
    shorter than the simulation step the output is interpolated towards the
    present input.

    Terminals: Delay(inp, out).

    Attributes:
        Td (param): delay, s (default 1 ms).
        Ic (param): output before the first delayed sample, V (default 0).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Td = param(1e-3, 's', 'Delay')
        self.Ic = param(0.0, 'V', 'Output before the first delayed sample')
        self._t = []          # accepted times
        self._v = []          # accepted input values

    def analog(self):
        vin = float(self.Vin)
        ddt(vin)              # makes the block a stateful element (see Diac)
        t = float(time)
        if accepting():
            if self._t and t < self._t[-1]:       # a new run starts
                self._t, self._v = [], []
            if not self._t or t > self._t[-1]:
                self._t.append(t)
                self._v.append(vin)
                lim = t - float(self.Td)
                while len(self._t) > 2 and self._t[1] < lim:
                    del self._t[0]
                    del self._v[0]
            return
        ts = t - float(self.Td)
        if not self._t or ts < self._t[0]:
            self.Vout += self.Ic
            return
        if ts >= self._t[-1]:
            t0, v0 = self._t[-1], self._v[-1]
            if t > t0:
                self.Vout += v0 + (vin - v0) * (ts - t0) / (t - t0)
            else:
                self.Vout += v0
            return
        k = bisect_right(self._t, ts)
        t0, t1 = self._t[k - 1], self._t[k]
        v0, v1 = self._v[k - 1], self._v[k]
        self.Vout += v0 + (v1 - v0) * (ts - t0) / (t1 - t0)


# Rate limiter ------------------------------------------------------------------
class RateLimiter(model):
    """
    Rate limiter (slew rate), in volts: the output follows the input but its
    slope is limited to +Rise when going up and -Fall when going down.

    Terminals: RateLimiter(inp, out).

    Attributes:
        Rise (param): maximum rising slope, V/s (default 1000).
        Fall (param): maximum falling slope (positive number), V/s (default 1000).
    """
    def __init__(self, inp, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Rise = param(1000.0, 'V/s', 'Maximum rising slope')
        self.Fall = param(1000.0, 'V/s', 'Maximum falling slope')
        self._y = None
        self._t = None

    def _value(self, x, t):
        if self._y is None or self._t is None or t < self._t:
            return x
        dt = t - self._t
        step = x - self._y
        up, down = self.Rise * dt, self.Fall * dt
        return self._y + max(-down, min(up, step))

    def analog(self):
        x = float(self.Vin)
        ddt(x)                # stateful element
        t = float(time)
        if accepting():
            y = self._value(x, t)
            self._y, self._t = y, t
            return
        self.Vout += self._value(x, t)


# Sample & hold -----------------------------------------------------------------
class SampleHold(model):
    """
    Sample and hold, in volts: on each rising edge of the clock input (clk
    crossing Vth upwards) the input is sampled, and the output keeps that
    value until the next edge.  The sample is taken at the first accepted
    point after the edge, so it is as accurate as the simulation step.

    Terminals: SampleHold(inp, clk, out).

    Attributes:
        Vth (param): clock threshold, V (default 2.5).
        Ic  (param): output before the first sample, V (default 0).
    """
    def __init__(self, inp, clk, out):
        self.Vin = signal('in', voltage, inp, '0')
        self.Vclk = signal('in', voltage, clk, '0')
        self.Vout = signal('out', voltage, out, '0')

        self.Vth = param(2.5, 'V', 'Clock threshold')
        self.Ic = param(0.0, 'V', 'Output before the first sample')
        self._held = None
        self._clk = None
        self._tlast = 0.0

    def analog(self):
        x = float(self.Vin)
        c = float(self.Vclk)
        ddt(x)                # stateful element
        if accepting():
            t = float(time)
            if t < self._tlast:                  # a new run starts
                self._held, self._clk = None, None
            self._tlast = t
            if self._clk is not None and self._clk < self.Vth <= c:
                self._held = x
            self._clk = c
            return
        self.Vout += self.Ic if self._held is None else self._held


# Hysteresis (relay with two thresholds) ----------------------------------------
class Hysteresis(Comparator):
    """
    Relay with hysteresis (Schmitt trigger), in volts: the output goes to Voh
    when the input rises above Von and to Vol when it falls below Voff; in
    between it keeps its last state.  It is a Comparator whose threshold and
    hysteresis are set from Von and Voff (the output is smoothed by Tau).

    Terminals: Hysteresis(inp, out).

    Attributes:
        Von  (param): upper switching threshold, V (default 0.5).
        Voff (param): lower switching threshold, V (default -0.5).
        Voh  (param): output when high, V (default 1).
        Vol  (param): output when low, V (default -1).
    plus the output parameters of the Comparator (Ro, Tau, A).
    """
    def __init__(self, inp, out):
        super().__init__(inp, '0', out)
        self.Voh = param(1.0, 'V', 'High output level')
        self.Vol = param(-1.0, 'V', 'Low output level')
        self.Von = param(0.5, 'V', 'Upper switching threshold')
        self.Voff = param(-0.5, 'V', 'Lower switching threshold')

    def analog(self):
        self.Vos = -0.5 * (float(self.Von) + float(self.Voff))
        self.Vhys = float(self.Von) - float(self.Voff)
        super().analog()
