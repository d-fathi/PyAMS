#-------------------------------------------------------------------------------
# Name:        Astable multivibrator with a digital gate (logic levels Voh, Vol, Vil, Vih)
# Author:      d.fathi
# Created:     20/11/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# One NOT gate + R + C:  out --R--> in,  C from in to ground.
# The input of a digital model keeps its value between the thresholds
#     Vlo = Vol + Vil*(Voh-Vol)   and   Vhi = Vol + Vih*(Voh-Vol)
# (hysteresis), so the gate works as a Schmitt trigger and the circuit oscillates.
# The frequency depends on the logic family chosen with Voh, Vol, Vil, Vih.
#   T = (R+Rout)*C*[ ln((Voh-Vlo)/(Voh-Vhi)) + ln((Vhi-Vol)/(Vlo-Vol)) ] + 2*Tpd
import numpy as np
from pyams.lib import circuit
from pyams.models import NOT, Resistor, Capacitor
from pyams.wave import plot_wave

R, C = 10e3, 10e-9

def run(label, par, stop):
    g = NOT("x", "out"); g.setParams(par)
    r = Resistor("out", "x"); r.setParams({'R': R})
    c = Capacitor("x", "0"); c.setParams({'C': C})
    ck = circuit(); ck.addElements({"G": g, "R": r, "C": c}); ck.setOutPuts("out", "x")
    ck.analysis(mode="tran", start=0, stop=stop, step=0.2e-6, adaptive=True, order=2,
                max_step=0.5e-6)
    res = ck.run()
    t, v = np.array(res["time"]), np.array(res["out"])
    Voh, Vol = float(g.Voh), float(g.Vol)
    Vlo, Vhi = Vol + float(g.Vil) * (Voh - Vol), Vol + float(g.Vih) * (Voh - Vol)
    tau = (R + float(g.Rout)) * C
    T_th = tau * (np.log((Voh - Vlo) / (Voh - Vhi)) + np.log((Vhi - Vol) / (Vlo - Vol))) \
        + 2 * float(g.Tpd)
    up = t[1:][(v[:-1] < (Voh + Vol) / 2) & (v[1:] >= (Voh + Vol) / 2)]     # rising edges
    T_sim = np.mean(np.diff(up[2:]))                                       # skip start-up
    print("%-28s Vlo=%.2f V Vhi=%.2f V   T_sim = %6.1f us   T_theory = %6.1f us   (%.2f %%)" %
          (label, Vlo, Vhi, T_sim * 1e6, T_th * 1e6, 100 * (T_sim - T_th) / T_th))
    return res, Voh

fams = [("CMOS 5 V (0.3 / 0.7)", "Voh=5 Vol=0 Vil=0.3 Vih=0.7"),
        ("3.3 V logic (0.3 / 0.7)", "Voh=3.3 Vol=0 Vil=0.3 Vih=0.7"),
        ("5 V, wide hysteresis (0.2 / 0.8)", "Voh=5 Vol=0 Vil=0.2 Vih=0.8"),
        ("TTL-like (0.25 / 0.6)", "Voh=3.4 Vol=0.2 Vil=0.25 Vih=0.6")]
runs = [run(lbl, p, 1.6e-3) for lbl, p in fams]

# one wave window: logic output of every family and the capacitor voltages together
res = {"time": runs[0][0]["time"]}
names = ["CMOS 5 V", "3.3 V", "5 V wide", "TTL-like"]
for n, (r_, _) in zip(names, runs):
    res["out " + n] = np.interp(res["time"], r_["time"], r_["out"])
    res["x " + n] = np.interp(res["time"], r_["time"], r_["x"])
rows = [("out " + n, "out " + n) for n in names] + [("capacitor voltage", ["x " + n for n in names], "analog")]
plot_wave(res, rows, vth=1.0, tscale=1e3, tunit="ms", tlim=(0, 0.8),
          title="Digital astable (NOT + R + C): the period follows Voh, Vol, Vil, Vih",
          filename="digital_astable.png", show=True)
