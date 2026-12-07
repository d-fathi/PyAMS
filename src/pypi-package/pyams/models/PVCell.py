#-------------------------------------------------------------------------------
# Name:        PVCell
# Author:      d.fathi
# Created:     05/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------

from math import exp
from pyams.lib import signal, model, param
from pyams.lib import voltage, current
from pyams.models.Resistor import Resistor

# Core of the single-diode photovoltaic model (without Rs)----------------------
class _PVCore(model):
    """Photo-current source, diode and shunt resistance: I = Id + V/Rsh - Iph."""
    def __init__(self, p, n):
        self.V = signal('in', voltage, p, n)
        self.I = signal('out', current, p, n)
        self.Iph = param(0.0, 'A', 'Photo-current')
        self.I0 = param(1e-9, 'A', 'Diode saturation current')
        self.Vt = param(1.0, 'V', 'Thermal voltage of the whole string n*Ns*k*T/q')
        self.Rsh = param(1e3, 'Ω', 'Shunt resistance')

    def analog(self):
        x = min(self.V / self.Vt, 80.0)            # limits exp() during Newton iterations
        self.I += self.I0 * (exp(x) - 1) + self.V / self.Rsh - self.Iph

# Photovoltaic cell / module (single-diode model)-------------------------------
class PVCell(model):
    """
    Photovoltaic cell, module or string: single-diode model with series and
    shunt resistance, including the effect of irradiance and temperature.

        I = Iph - I0*(exp((V + I*Rs)/(n*Ns*k*T/q)) - 1) - (V + I*Rs)/Rsh

        Iph = (Iph_ref + Ki*(T - Tref)) * G / Gref
        I0  = I0_ref * (T/Tref)^3 * exp( q*Eg/(n*k) * (1/Tref - 1/T) )

    I0_ref is computed so that the open-circuit voltage at (Gref, Tref) is exactly
    Voc_ref, and Iph_ref so that the short-circuit current is Isc_ref.
    The default values are those of a 200 W, 54-cell module (data sheet values at
    STC: 1000 W/m2, 25 C).

    Terminals:
        p : positive terminal.   n : negative terminal.
        The cell is a generator: the current I flows out of p, through the load,
        and back into n.  The terminal current is the signal "Rs.I" (positive when
        delivered), e.g. setOutPuts("PV.Rs.I") ; the power is V * I.

    Parameters:
        G       (W/m2) : irradiance on the cell (default 1000).
        T       (°C)   : cell temperature (default 25).
        Isc_ref (A)    : short-circuit current at (Gref, Tref).
        Voc_ref (V)    : open-circuit voltage at (Gref, Tref) of the whole string.
        Ns             : number of cells in series.
        n              : diode ideality factor.
        Rs, Rsh (Ω)    : series and shunt resistance of the whole string.
        Ki      (A/K)  : temperature coefficient of the short-circuit current.
        Eg      (eV)   : band-gap energy (1.12 for silicon).
        Gref (W/m2), Tref (°C) : reference conditions (1000 W/m2, 25 °C).

    The model is hierarchical: subcircuit() builds the photo-current + diode + Rsh
    core and the series resistance Rs (internal node "PV.m"), and is evaluated
    again before every analysis, so G and T can be swept with
    circuit.sweep(param="PV.G", list=[...]).
    """
    def __init__(self, p, n):
        self.p, self.n = p, n
        self.G = param(1000.0, 'W/m2', 'Irradiance')
        self.T = param(25.0, '°C', 'Cell temperature')
        self.Isc_ref = param(8.21, 'A', 'Short-circuit current at reference conditions')
        self.Voc_ref = param(32.9, 'V', 'Open-circuit voltage at reference conditions')
        self.Ns = param(54, ' ', 'Number of cells in series')
        self.n_id = param(1.3, ' ', 'Diode ideality factor')
        self.Rs = param(0.221, 'Ω', 'Series resistance')
        self.Rsh = param(415.4, 'Ω', 'Shunt resistance')
        self.Ki = param(3.18e-3, 'A/K', 'Isc temperature coefficient')
        self.Eg = param(1.12, 'eV', 'Band-gap energy')
        self.Gref = param(1000.0, 'W/m2', 'Reference irradiance')
        self.Tref = param(25.0, '°C', 'Reference temperature')

    def subcircuit(self):
        q, k = 1.602176634e-19, 1.380649e-23
        T = float(self.T) + 273.15
        Tr = float(self.Tref) + 273.15
        a = float(self.n_id) * float(self.Ns) * k / q                      # Vt = a*T
        Rs, Rsh = float(self.Rs), float(self.Rsh)
        Iph_ref = float(self.Isc_ref) * (Rsh + Rs) / Rsh
        I0_ref = (Iph_ref - float(self.Voc_ref) / Rsh) / (exp(float(self.Voc_ref) / (a * Tr)) - 1)
        Iph = (Iph_ref + float(self.Ki) * (T - Tr)) * float(self.G) / float(self.Gref)
        I0 = I0_ref * (T / Tr) ** 3 * exp(q * float(self.Eg) / (float(self.n_id) * k) * (1 / Tr - 1 / T))
        m = self.node("m")
        self.add("Core", _PVCore(m, self.n), Iph=Iph, I0=I0, Vt=a * T, Rsh=Rsh)
        self.add("Rs", Resistor(m, self.p), R=Rs)
