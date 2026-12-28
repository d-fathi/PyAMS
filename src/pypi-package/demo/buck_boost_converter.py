#-------------------------------------------------------------------------------
# Name:        Buck-boost converter (inverting DC-DC)
# Author:      d.fathi
# Created:     07/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# 24 V -> -24 V (D = 0.5), 100 kHz, continuous conduction, load 12 Ohm (2 A).
#
#   Vin --[ switch ]--+------- L ------- GND
#         (gate: g,sw)|
#                     +--->|--- out --+--- R --- GND        (diode from out to sw)
#                                     C
#                                     |
#                                    GND
#
# The output is NEGATIVE with respect to ground: while the switch is on the inductor
# is charged by Vin, while it is off the inductor current flows from GND through the
# inductor and the diode, taking charge from the output node.
# Ideal equations (CCM):  Vout = -D/(1-D)*Vin,  IL = Iout/(1-D),
#   dIL = Vin*D*T/L,   dVout = Iout*D*T/C.
# The duty cycle is then swept: D < 0.5 steps the voltage down, D > 0.5 steps it up.
import numpy as np
import matplotlib
import matplotlib.pyplot as plt
from pyams.lib import circuit
from pyams.models import (DCVoltage, TrapezoidVoltage, Switch, InductorIc, CapacitorIc,
                          Diode, Resistor)

Vin, L, C, R, f = 24.0, 100e-6, 220e-6, 12.0, 100e3
T = 1 / f

def converter(D, t_end, ic):
    """ic = (IL, Vout): start near the steady state so that a short run is enough."""
    src = DCVoltage("vin", "0"); src.setParams({'Vdc': Vin})
    gate = TrapezoidVoltage("g", "sw")                                   # floating gate drive
    gate.setParams({'V0': 0, 'V1': 5, 'Td': 0, 'Tr': 20e-9, 'Tf': 20e-9, 'Tw': D * T - 20e-9, 'T': T})
    Q1 = Switch("vin", "sw", "g", "sw"); Q1.setParams("Vt=2.5 Vw=0.1 Ron=20m Roff=10Meg")
    L1 = InductorIc("sw", "x"); L1.setParams({'L': L, 'Ic': ic[0]})
    Rl = Resistor("x", "0"); Rl.setParams({'R': 0.05})                   # inductor series resistance
    D1 = Diode("out", "sw"); D1.setParams("Iss=1e-8 n=1 Vt=0.026")       # anode on the output node
    C1 = CapacitorIc("out", "0"); C1.setParams({'C': C, 'Ic': ic[1]})
    RL = Resistor("out", "0"); RL.setParams({'R': R})
    c = circuit()
    c.addElements({"Vin": src, "G": gate, "Q1": Q1, "L1": L1, "Rl": Rl, "D1": D1, "C1": C1, "RL": RL})
    c.setOutPuts("g", "sw", "out", "L1.I", "D1.I")
    c.analysis(mode="tran", start=0, stop=t_end, step=500e-9, adaptive=True, order=2,
               max_step=1e-6, lte=1e-3, uic=True, progress=(t_end > 1e-3))
    return c.run()

def ideal(D):
    Vo = -D / (1 - D) * Vin
    return Vo, abs(Vo) / R / (1 - D)                        # Vout, mean inductor current

D0, t_end = 0.5, 1.5e-3
Vo_i, IL_i = ideal(D0)
r = converter(D0, t_end, (0.95 * IL_i, 0.95 * Vo_i))
t = np.array(r["time"]); m = t > t_end - 3 * T                           # last 3 cycles
vo, il = np.array(r["out"]), np.array(r["L1.I"])
def ripple(x):                                              # peak-to-peak after removing the slow LC drift
    return np.ptp(x[m] - np.polyval(np.polyfit(t[m], x[m], 1), t[m]))
Io = abs(vo[m].mean()) / R
print("Vout = %.2f V   (ideal %.2f V; the diode, Ron and Rl losses lower its magnitude)" % (vo[m].mean(), Vo_i))
print("ripple of Vout: %.0f mV   (ideal %.0f mV)" % (1e3 * ripple(vo), 1e3 * Io * D0 * T / C))
print("IL mean = %.2f A (ideal %.2f A) ;  ripple of IL = %.2f A (ideal %.2f A)" %
      (il[m].mean(), IL_i, ripple(il), Vin * D0 * T / L))

duties = [0.2, 0.3, 0.4, 0.5, 0.6]
vsw = []
for D in duties:
    Vi, ILi = ideal(D)
    rr = converter(D, 1.0e-3, (0.93 * ILi, 0.93 * Vi))
    tt = np.array(rr["time"]); mm = tt > 1.0e-3 - 3 * T
    vsw.append(np.array(rr["out"])[mm].mean())
    print("D = %.2f : Vout = %6.2f V   (ideal %6.2f V)" % (D, vsw[-1], Vi))

surf, ink, grid = '#fcfcfb', '#0b0b0b', '#e1e0d9'
c = ['#2a78d6', '#eb6834', '#1baf7a']
fig, ax = plt.subplots(2, 2, figsize=(11, 7), facecolor=surf)
ax[0][0].plot(t * 1e3, vo, color=c[0], label="Vout"); ax[0][0].plot(t * 1e3, np.array(r["sw"]), color=c[1], lw=.5, label="V(sw)")
ax[0][0].set_title("1.5 ms run", color=ink); ax[0][0].set_ylabel("V")
ax[1][0].plot(t * 1e3, il, color=c[2], label="IL"); ax[1][0].set_ylabel("A"); ax[1][0].set_xlabel("t (ms)")
ax[0][1].plot(t * 1e3, np.array(r["sw"]), color=c[1], lw=1, label="V(sw)"); ax[0][1].plot(t * 1e3, vo, color=c[0], label="Vout")
ax[0][1].set_title("Steady state (4 cycles)", color=ink)
ax[1][1].plot(t * 1e3, il, color=c[2], label="IL"); ax[1][1].plot(t * 1e3, np.array(r["D1.I"]), color=c[1], lw=1, label="diode current")
ax[1][1].set_xlabel("t (ms)")
for a in ax[:, 1]:
    a.set_xlim((t_end - 4 * T) * 1e3, t_end * 1e3)
for a in ax.flat:
    a.set_facecolor(surf); a.grid(color=grid); a.legend(frameon=False, fontsize=8, loc='best')
    a.xaxis.label.set_color(ink); a.yaxis.label.set_color(ink)
fig.suptitle("Inverting buck-boost converter 24 V -> -24 V, 100 kHz, D = 0.5", color=ink)
fig.tight_layout(); fig.savefig("buck_boost_converter.png", dpi=130, facecolor=surf)

fig2, a2 = plt.subplots(figsize=(5.5, 4), facecolor=surf); a2.set_facecolor(surf)
dd = np.linspace(0.15, 0.65, 50)
a2.plot(dd, [ideal(d)[0] for d in dd], '--', color=c[1], label="ideal  -D·Vin/(1-D)")
a2.plot(duties, vsw, 'o-', color=c[0], label="simulation"); a2.grid(color=grid)
a2.axhline(-Vin, color=grid); a2.set_xlabel("duty cycle D", color=ink); a2.set_ylabel("Vout (V)", color=ink); a2.legend(frameon=False)
a2.set_title("Vout versus duty cycle", color=ink); fig2.tight_layout(); fig2.savefig("buck_boost_duty.png", dpi=130, facecolor=surf)
if matplotlib.get_backend().lower() != "agg":
    plt.show()
