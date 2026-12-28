#-------------------------------------------------------------------------------
# Name:        Diode bridge rectifier example
# Author:      d.fathi
# Created:     15/11/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# DiodeBridge (4 diodes) + smoothing capacitor + load: a floating AC source (a-b); the bridge minus terminal is the ground.
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pyams.lib import circuit
from pyams.models import SinVoltage, DiodeBridge, Capacitor, Resistor

def run(C=None):
    ckt = circuit()
    src = SinVoltage("a", "b"); src.setParams({'Voff': 0, 'Va': 12, 'Fr': 50})
    els = {"V1": src, "B1": DiodeBridge("a", "b", "out", "0"),
           "RL": Resistor("out", "0"), "Rb": Resistor("b", "0")}
    els["RL"].setParams({'R': 1e3}); els["Rb"].setParams({'R': 1e6})
    if C:
        els["C1"] = Capacitor("out", "0"); els["C1"].setParams({'C': C})
    ckt.addElements(els)
    ckt.setOutPuts("a", "out", "B1.D1.I")
    ckt.analysis(mode="tran", start=0, stop=0.06, step=2e-5)
    return ckt.run()

r0, r1 = run(), run(100e-6)
t = r1['time']; m = t > 0.04
print("without C: peak %.3f V (expected 12 - 2Vd)" % r0['out'].max())
print("with 100uF: mean %.3f V, ripple %.3f V" % (r1['out'][m].mean(), np.ptp(r1['out'][m])))
print("D1 conducts: peak %.1f mA" % (1e3 * r1['B1.D1.I'].max()))

surf, ink, grid = '#fcfcfb', '#0b0b0b', '#e1e0d9'
fig, ax = plt.subplots(figsize=(8, 4), facecolor=surf)
ax.set_facecolor(surf)
ax.plot(t, r1['a'], '#2a78d6', label="AC input")
ax.plot(r0['time'], r0['out'], '#eb6834', label="bridge output")
ax.plot(t, r1['out'], '#1baf7a', label="output + 100 µF")
ax.grid(color=grid); ax.set_xlabel("t (s)", color=ink); ax.set_ylabel("V", color=ink)
ax.set_title("DiodeBridge", color=ink); ax.legend(frameon=False)
fig.tight_layout(); fig.savefig("diode_bridge_example.png", dpi=130, facecolor=surf)
