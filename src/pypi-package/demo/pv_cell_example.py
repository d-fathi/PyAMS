#-------------------------------------------------------------------------------
# Name:        PV module I(V) and P(V): effect of irradiance and temperature
# Author:      d.fathi
# Created:     05/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# PVCell (single-diode model, 54 cells, 200 W at STC).  A DC sweep of a voltage source
# connected to the module gives I(V) and P(V); circuit.sweep() repeats it for several
# irradiances G (at 25 C) and several temperatures T (at 1000 W/m2).
import numpy as np
import matplotlib
import matplotlib.pyplot as plt
from pyams.lib import circuit
from pyams.models import PVCell, DCVoltage

def curves(name, values):
    pv = PVCell("a", "0"); src = DCVoltage("a", "0")
    c = circuit(); c.addElements({"PV": pv, "V1": src}); c.setOutPuts("PV.Rs.I")
    c.analysis(mode="dc", param="V1.Vdc", start=0, stop=37, step=0.1)
    c.sweep(param="PV." + name, list=values)
    out = []
    for r in c.run():
        V = np.array(r["sweep"]); I = np.array(r["PV.Rs.I"])
        voc = np.interp(0.0, I[::-1], V[::-1])               # I(Voc) = 0 (linear interpolation)
        ok = I > 0; V, I = V[ok], I[ok]
        out.append((V, I, V * I, voc))
    return out

G = [1000, 800, 600, 400, 200]
T = [0, 25, 50, 75]
cg, ct = curves("G", G), curves("T", T)

print("STC:  Isc = %.2f A  Voc = %.2f V  Pmax = %.1f W at %.1f V / %.2f A" % (
    cg[0][1][0], cg[0][3], cg[0][2].max(), cg[0][0][cg[0][2].argmax()], cg[0][1][cg[0][2].argmax()]))
for g, (V, I, P, voc) in zip(G, cg):
    print("G = %4d W/m2 : Isc = %5.2f A  Voc = %5.2f V  Pmax = %6.1f W" % (g, I[0], voc, P.max()))
for t, (V, I, P, voc) in zip(T, ct):
    print("T = %3d C     : Isc = %5.2f A  Voc = %5.2f V  Pmax = %6.1f W" % (t, I[0], voc, P.max()))
dv = (ct[-1][3] - ct[0][3]) / (T[-1] - T[0])
print("dVoc/dT = %.1f mV/K ;  dPmax/dT = %.2f W/K" % (1e3 * dv, (ct[-1][2].max() - ct[0][2].max()) / (T[-1] - T[0])))

surf, ink, grid = '#fcfcfb', '#0b0b0b', '#e1e0d9'
cols = ['#2a78d6', '#eb6834', '#1baf7a', '#8a63d2', '#c9a227']
fig, ax = plt.subplots(2, 2, figsize=(10, 7), facecolor=surf)
for j, (data, vals, lab, ttl) in enumerate([(cg, G, "%d W/m²", "Irradiance (T = 25 °C)"),
                                            (ct, T, "%d °C", "Temperature (G = 1000 W/m²)")]):
    for k, (v, (V, I, P, _)) in enumerate(zip(vals, data)):
        ax[0][j].plot(V, I, color=cols[k], label=lab % v)
        ax[1][j].plot(V, P, color=cols[k], label=lab % v)
        ax[1][j].plot(V[P.argmax()], P.max(), 'o', color=cols[k], ms=4)
    ax[0][j].set_title("I(V) — " + ttl, color=ink); ax[1][j].set_title("P(V) — " + ttl, color=ink)
    ax[0][j].set_ylabel("I (A)", color=ink); ax[1][j].set_ylabel("P (W)", color=ink)
    for a in ax[:, j]:
        a.set_facecolor(surf); a.grid(color=grid); a.set_xlabel("V (V)", color=ink)
        a.legend(frameon=False, fontsize=8)
fig.tight_layout(); fig.savefig("pv_cell_example.png", dpi=130, facecolor=surf)
if matplotlib.get_backend().lower() != "agg":
    plt.show()
