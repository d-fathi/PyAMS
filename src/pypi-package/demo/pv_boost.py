#-------------------------------------------------------------------------------
# Name:        PV module + boost converter (duty cycle and maximum power point)
# Author:      d.fathi
# Created:     05/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# A 200 W PV module (PVCell) feeds a boost converter that charges a 11.5 Ohm load
# (about 48 V at the maximum power point).
#
#     PV+ --- L ---+--- D --->|--- out --+--- R
#      |           |                    |
#     Cin      switch (PWM)            Cout
#      |           |                    |
#     GND         GND                  GND
#
# Seen from the PV, the converter is a resistor  Rin = R*(1-D)^2  (ideal, continuous
# conduction).  The duty cycle D therefore chooses the operating point on the I(V)
# curve of the module; the maximum power is delivered when Rin = Vmp/Imp, i.e. D ~ 0.45.
# The script runs one transient per duty cycle and compares it with the static
# prediction (intersection of the I(V) curve with the line I = V/Rin).
import numpy as np
import matplotlib
import matplotlib.pyplot as plt
from pyams.lib import circuit
from pyams.models import (PVCell, DCVoltage, TrapezoidVoltage, Switch, InductorIc, CapacitorIc,
                          Diode, Resistor)

G, TC = 1000.0, 25.0                         # irradiance (W/m2) and cell temperature (C)
L, Cin, Cout, R, f = 200e-6, 470e-6, 220e-6, 11.5, 50e3
Tp = 1 / f

OPT = dict(lte=1e-3)       # NOTE: lte=1e-2 is too loose here (it produced a false collapse of the PV voltage)
def converter(D, t_end, ic):
    """ic = (Vpv, Ipv, Vout): start near the static operating point, so a short run is enough."""
    pv = PVCell("pv", "0"); pv.setParams({'G': G, 'T': TC})
    gate = TrapezoidVoltage("g", "0")
    gate.setParams({'V0': 0, 'V1': 5, 'Td': 0, 'Tr': 20e-9, 'Tf': 20e-9, 'Tw': D * Tp - 20e-9, 'T': Tp})
    L1 = InductorIc("pv", "x"); L1.setParams({'L': L, 'Ic': ic[1]})
    Rl = Resistor("x", "sw"); Rl.setParams({'R': 0.05})
    Q1 = Switch("sw", "0", "g", "0"); Q1.setParams("Vt=2.5 Vw=0.1 Ron=20m Roff=10Meg")
    D1 = Diode("sw", "out"); D1.setParams("Iss=1e-8 n=1 Vt=0.026")
    C1 = CapacitorIc("pv", "0"); C1.setParams({'C': Cin, 'Ic': ic[0]})
    C2 = CapacitorIc("out", "0"); C2.setParams({'C': Cout, 'Ic': ic[2]})
    RL = Resistor("out", "0"); RL.setParams({'R': R})
    c = circuit()
    c.addElements({"PV": pv, "G": gate, "L1": L1, "Rl": Rl, "Q1": Q1, "D1": D1, "C1": C1, "C2": C2, "RL": RL})
    c.setOutPuts("pv", "out", "L1.I")
    c.analysis(mode="tran", start=0, stop=t_end, step=500e-9, adaptive=True, order=2,
               max_step=1e-6, **OPT, uic=True)
    return c.run()

def pv_curve():
    pv = PVCell("a", "0"); pv.setParams({'G': G, 'T': TC}); src = DCVoltage("a", "0")
    c = circuit(); c.addElements({"PV": pv, "V1": src}); c.setOutPuts("PV.Rs.I")
    c.analysis(mode="dc", param="V1.Vdc", start=0, stop=34, step=0.05)
    r = c.run(); V = np.array(r["sweep"]); I = np.array(r["PV.Rs.I"])
    return V[I > 0], I[I > 0]

V, I = pv_curve(); P = V * I
k = P.argmax(); print("PV module at %d W/m2, %d C:  Pmax = %.1f W at %.1f V / %.2f A (Rmpp = %.2f Ohm)" %
                       (G, TC, P[k], V[k], I[k], V[k] / I[k]))

duties = [0.30, 0.38, 0.45, 0.52, 0.60]
t_end = 2e-3
res = {}
for D in duties:
    Rin = R * (1 - D) ** 2                                   # static prediction (ideal converter)
    Vs = V[np.argmin(np.abs(I - V / Rin))]; Is = np.interp(Vs, V, I)
    r = converter(D, t_end, (Vs, Is, np.sqrt(Vs * Is * R)))
    t = np.array(r["time"]); m = t > t_end - 10 * Tp
    vpv, il, vo = np.array(r["pv"])[m].mean(), np.array(r["L1.I"])[m].mean(), np.array(r["out"])[m].mean()
    res[D] = (r, vpv, il, vo, Vs)
    print("D = %.2f : Vpv = %5.2f V  Ipv = %5.2f A  Ppv = %6.1f W  Vout = %5.1f V   (static: Vpv = %5.2f V, Ppv = %6.1f W)" %
          (D, vpv, il, vpv * il, vo, Vs, Vs * Is))

surf, ink, grid = '#fcfcfb', '#0b0b0b', '#e1e0d9'
cols = ['#2a78d6', '#eb6834', '#1baf7a', '#8a63d2', '#c9a227']
fig, ax = plt.subplots(2, 2, figsize=(11, 7.5), facecolor=surf)
ax[0][0].plot(V, I, color='#0b0b0b', lw=1.5, label="PV I(V)")
for D, c_ in zip(duties, cols):
    _, vpv, il, vo, Vs = res[D]
    ax[0][0].plot(vpv, il, 'o', color=c_, label="D = %.2f" % D)
    ax[0][0].plot(V, V / (R * (1 - D) ** 2), color=c_, lw=.7, ls='--')
ax[0][0].set_ylim(0, 10); ax[0][0].set_xlabel("V (V)"); ax[0][0].set_ylabel("I (A)")
ax[0][0].set_title("Operating points on I(V) (dashed: load line V/Rin)", color=ink); ax[0][0].legend(frameon=False, fontsize=8, loc='lower left')
ax[0][1].plot(V, P, color='#0b0b0b', lw=1.5, label="P(V) of the module")
for D, c_ in zip(duties, cols):
    _, vpv, il, vo, Vs = res[D]
    ax[0][1].plot(vpv, vpv * il, 'o', color=c_, label="D = %.2f" % D)
ax[0][1].set_xlabel("V (V)"); ax[0][1].set_ylabel("P (W)"); ax[0][1].set_title("Power delivered by the PV", color=ink)
ax[0][1].legend(frameon=False, fontsize=8, loc='upper left')
r, *_ = res[0.45]; t = np.array(r["time"])
ax[1][0].plot(t * 1e3, np.array(r["pv"]), color=cols[0], label="V(PV)"); ax[1][0].plot(t * 1e3, np.array(r["out"]), color=cols[1], label="Vout")
ax[1][0].set_xlabel("t (ms)"); ax[1][0].set_ylabel("V"); ax[1][0].set_title("D = 0.45 (maximum power)", color=ink); ax[1][0].legend(frameon=False, fontsize=8)
ax[1][1].plot(t * 1e3, np.array(r["L1.I"]), color=cols[2], label="IL = PV current"); ax[1][1].set_xlim(t_end * 1e3 - 0.2, t_end * 1e3)
ax[1][1].set_xlabel("t (ms)"); ax[1][1].set_ylabel("A"); ax[1][1].set_title("Inductor current (last 10 cycles)", color=ink); ax[1][1].legend(frameon=False, fontsize=8)
for a in ax.flat:
    a.set_facecolor(surf); a.grid(color=grid)
    a.xaxis.label.set_color(ink); a.yaxis.label.set_color(ink)
fig.suptitle("PV module + boost converter: G = %d W/m², T = %d °C" % (G, TC), color=ink)
fig.tight_layout(); fig.savefig("pv_boost.png", dpi=130, facecolor=surf)
if matplotlib.get_backend().lower() != "agg":
    plt.show()
