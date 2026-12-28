#-------------------------------------------------------------------------------
# Name:        Buck converter (DC-DC step-down)
# Author:      d.fathi
# Created:     07/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# 24 V -> 12 V (D = 0.5), 100 kHz, continuous conduction, load 6 Ohm (2 A).
#
#   Vin --[ switch ]--+--- L ---+--- out --+--- R
#         (gate: g,sw)|         |          |
#                   D (to GND)  |          C
#                     |         |          |
#                    GND       GND        GND
#
# The gate drive is a floating source between the nodes g and sw (high-side switch).
# Ideal equations (CCM):  Vout = D*Vin,  Iin = D*Iout,
#   dIL = (Vin-Vout)*D*T/L,   dVout = dIL*T/(8*C).
# After the main run the duty cycle is swept to show Vout = D*Vin.
import numpy as np
import matplotlib
import matplotlib.pyplot as plt
from pyams.lib import circuit
from pyams.models import (DCVoltage, TrapezoidVoltage, Switch, InductorIc, CapacitorIc,
                          Diode, Resistor)

Vin, L, C, R, f = 24.0, 100e-6, 100e-6, 6.0, 100e3
T = 1 / f

def buck(D, t_end, ic):
    src = DCVoltage("vin", "0"); src.setParams({'Vdc': Vin})
    gate = TrapezoidVoltage("g", "sw")                                   # floating gate drive
    gate.setParams({'V0': 0, 'V1': 5, 'Td': 0, 'Tr': 20e-9, 'Tf': 20e-9, 'Tw': D * T - 20e-9, 'T': T})
    Q1 = Switch("vin", "sw", "g", "sw"); Q1.setParams("Vt=2.5 Vw=0.1 Ron=20m Roff=10Meg")
    D1 = Diode("0", "sw"); D1.setParams("Iss=1e-8 n=1 Vt=0.026")         # freewheeling diode (GND -> sw)
    L1 = InductorIc("sw", "x"); L1.setParams({'L': L, 'Ic': ic[0]})
    Rl = Resistor("x", "out"); Rl.setParams({'R': 0.05})                 # inductor series resistance
    C1 = CapacitorIc("out", "0"); C1.setParams({'C': C, 'Ic': ic[1]})
    RL = Resistor("out", "0"); RL.setParams({'R': R})
    c = circuit()
    c.addElements({"Vin": src, "G": gate, "Q1": Q1, "D1": D1, "L1": L1, "Rl": Rl, "C1": C1, "RL": RL})
    c.setOutPuts("g", "sw", "out", "L1.I", "D1.I")
    c.analysis(mode="tran", start=0, stop=t_end, step=500e-9, adaptive=True, order=2,
               max_step=1e-6, lte=1e-3, uic=True, progress=(t_end > 1e-3))
    return c.run()

D0, t_end = 0.5, 1.5e-3
r = buck(D0, t_end, (1.95, 11.68))
t = np.array(r["time"]); m = t > t_end - 3 * T                                      # last 3 cycles
vo, il = np.array(r["out"]), np.array(r["L1.I"])
def ripple(x):                                              # peak-to-peak after removing the slow LC drift
    return np.ptp(x[m] - np.polyval(np.polyfit(t[m], x[m], 1), t[m]))
Io = vo[m].mean() / R
print("Vout = %.2f V   (ideal %.2f V; the diode, Ron and Rl losses lower it)" % (vo[m].mean(), D0 * Vin))
print("ripple of Vout: %.1f mV   (ideal %.1f mV)" % (1e3 * ripple(vo), 1e3 * (Vin - D0 * Vin) * D0 * T / L / (8 * f * C)))
print("IL mean = %.2f A (ideal %.2f A) ;  ripple of IL = %.2f A (ideal %.2f A)" %
      (il[m].mean(), Io, ripple(il), (Vin - D0 * Vin) * D0 * T / L))

duties = [0.2, 0.35, 0.5, 0.65, 0.8]
vsw = []
for D in duties:
    rr = buck(D, 1.0e-3, (0.97 * D * Vin / R, 0.97 * D * Vin))
    tt = np.array(rr["time"]); mm = tt > 1.0e-3 - 10 * T
    vsw.append(np.array(rr["out"])[mm].mean())
    print("D = %.2f : Vout = %5.2f V   (ideal %5.2f V)" % (D, vsw[-1], D * Vin))

surf, ink, grid = '#fcfcfb', '#0b0b0b', '#e1e0d9'
c = ['#2a78d6', '#eb6834', '#1baf7a']
fig, ax = plt.subplots(2, 2, figsize=(11, 7), facecolor=surf)
ax[0][0].plot(t * 1e3, vo, color=c[0], label="Vout"); ax[0][0].plot(t * 1e3, np.array(r["sw"]), color=c[1], lw=.5, label="V(sw)")
ax[0][0].set_title("Start of the run (1.5 ms)", color=ink); ax[0][0].set_ylabel("V")
ax[1][0].plot(t * 1e3, il, color=c[2], label="IL"); ax[1][0].set_ylabel("A"); ax[1][0].set_xlabel("t (ms)")
ax[0][1].plot(t * 1e3, np.array(r["sw"]), color=c[1], lw=1, label="V(sw)"); ax[0][1].plot(t * 1e3, vo, color=c[0], label="Vout")
ax[0][1].set_title("Steady state (4 cycles)", color=ink)
ax[1][1].plot(t * 1e3, il, color=c[2], label="IL"); ax[1][1].plot(t * 1e3, np.array(r["D1.I"]), color=c[1], lw=1, label="diode current")
ax[1][1].set_xlabel("t (ms)")
for a in ax[:, 1]:
    a.set_xlim((t_end - 4 * T) * 1e3, t_end * 1e3)
for a in ax.flat:
    a.set_facecolor(surf); a.grid(color=grid); a.legend(frameon=False, fontsize=8, loc='upper left')
    a.xaxis.label.set_color(ink); a.yaxis.label.set_color(ink)
fig.suptitle("Buck converter 24 V -> 12 V, 100 kHz, D = 0.5", color=ink)
fig.tight_layout(); fig.savefig("buck_converter.png", dpi=130, facecolor=surf)

fig2, a2 = plt.subplots(figsize=(5.5, 4), facecolor=surf); a2.set_facecolor(surf)
a2.plot(duties, [d * Vin for d in duties], '--', color=c[1], label="ideal  D·Vin")
a2.plot(duties, vsw, 'o-', color=c[0], label="simulation"); a2.grid(color=grid)
a2.set_xlabel("duty cycle D", color=ink); a2.set_ylabel("Vout (V)", color=ink); a2.legend(frameon=False)
a2.set_title("Vout versus duty cycle", color=ink); fig2.tight_layout(); fig2.savefig("buck_converter_duty.png", dpi=130, facecolor=surf)
if matplotlib.get_backend().lower() != "agg":
    plt.show()
