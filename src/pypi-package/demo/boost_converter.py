#-------------------------------------------------------------------------------
# Name:        Boost converter (DC-DC step-up)
# Author:      d.fathi
# Created:     05/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# 12 V -> 24 V (ideal, D = 0.5), 100 kHz, continuous conduction.
#   Vin --- L ---+--- D --->|--- Vout --+--- R
#                |                      |
#              switch (gate PWM)        C
#                |                      |
#               GND                    GND
# The inductor current and the capacitor voltage start near the steady state (InductorIc / CapacitorIc),
# so a short run is enough; a start from zero shows a large LC start-up overshoot.
# Ideal equations (CCM):  Vout = Vin/(1-D) (losses lower it),  Iin = Iout/(1-D),
#   dIL = Vin*D*T/L,  dVout = Iout*D*T/C.
import numpy as np
import matplotlib
import matplotlib.pyplot as plt
from pyams.lib import circuit
from pyams.models import (DCVoltage, TrapezoidVoltage, Switch, InductorIc, CapacitorIc,
                          Diode, Resistor)

Vin, L, C, R, f, D = 12.0, 100e-6, 47e-6, 20.0, 100e3, 0.5
T = 1 / f

gate = TrapezoidVoltage("g", "0"); gate.setParams({'V0': 0, 'V1': 5, 'Td': 0, 'Tr': 20e-9, 'Tf': 20e-9,
                                                   'Tw': D * T - 20e-9, 'T': T})
src = DCVoltage("vin", "0"); src.setParams({'Vdc': Vin})
L1 = InductorIc("vin", "x"); L1.setParams({'L': L, 'Ic': 2.5})      # start near the steady state
RLs = Resistor("x", "sw"); RLs.setParams({'R': 0.1})                                     # inductor series resistance (damping + loss)
Q1 = Switch("sw", "0", "g", "0"); Q1.setParams("Vt=2.5 Vw=0.1 Ron=20m Roff=10Meg")   # MOSFET-like switch
D1 = Diode("sw", "out"); D1.setParams("Iss=1e-8 n=1 Vt=0.026")                          # Schottky-like diode
C1 = CapacitorIc("out", "0"); C1.setParams({'C': C, 'Ic': 22})
RL = Resistor("out", "0"); RL.setParams({'R': R})

ckt = circuit()
ckt.addElements({"Vin": src, "G": gate, "L1": L1, "RLs": RLs, "Q1": Q1, "D1": D1, "C1": C1, "RL": RL})
ckt.setOutPuts("g", "sw", "out", "L1.I", "D1.I")
t_end = 2.5e-3
ckt.analysis(mode="tran", start=0, stop=t_end, step=500e-9, adaptive=True, order=2,
             max_step=1e-6, lte=1e-2, reltol=1e-4, uic=True, progress=True)
r = ckt.run()

t = np.array(r["time"]); vo = np.array(r["out"]); il = np.array(r["L1.I"])
m = t > t_end - 10 * T                                   # last 10 cycles = steady state
Vo, Io = vo[m].mean(), vo[m].mean() / R
print("Vout  = %.2f V   (ideal %.2f V; the diode and Ron losses lower it)" % (Vo, Vin / (1 - D)))
print("ripple of Vout: %.0f mV   (ideal %.0f mV)" % (1e3 * np.ptp(vo[m]), 1e3 * Io * D * T / C))
print("IL mean = %.2f A (ideal %.2f A) ;  ripple of IL = %.2f A (ideal %.2f A)" %
      (il[m].mean(), Io / (1 - D), np.ptp(il[m]), Vin * D * T / L))
print("efficiency = %.1f %%" % (100 * Vo * Io / (Vin * il[m].mean())))

surf, ink, grid = '#fcfcfb', '#0b0b0b', '#e1e0d9'
c = ['#2a78d6', '#eb6834', '#1baf7a']
fig, ax = plt.subplots(3, 2, figsize=(11, 7.5), facecolor=surf, sharex='col')
tz = (t_end - 4 * T, t_end)
for j, (lim, ttl) in enumerate([((0, t_end), "2.5 ms (250 cycles)"), (tz, "steady state (4 cycles)")]):
    ax[0][j].plot(t * 1e3, vo, color=c[0], label="Vout"); ax[0][j].plot(t * 1e3, np.array(r["sw"]), color=c[1], lw=.6, label="V(sw)")
    ax[1][j].plot(t * 1e3, il, color=c[2], label="IL (inductor)")
    ax[2][j].plot(t * 1e3, np.array(r["D1.I"]), color=c[1], label="diode current")
    ax[0][j].set_title(ttl, color=ink)
    for a, yl in zip(ax[:, j], ["V", "A", "A"]):
        a.set_facecolor(surf); a.grid(color=grid); a.set_ylabel(yl, color=ink); a.legend(frameon=False, fontsize=8, loc='upper left')
        a.set_xlim(lim[0] * 1e3, lim[1] * 1e3)
    ax[2][j].set_xlabel("t (ms)", color=ink)
fig.suptitle("Boost converter 12 V -> 24 V, 100 kHz, D = 0.5", color=ink)
fig.tight_layout(); fig.savefig("boost_converter.png", dpi=130, facecolor=surf)
if matplotlib.get_backend().lower() != "agg":
    plt.show()
