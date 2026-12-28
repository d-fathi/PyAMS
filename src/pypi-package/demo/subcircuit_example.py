#-------------------------------------------------------------------------------
# Name:        Hierarchical models: subcircuit() with sub-models and internal nodes
# Author:      d.fathi
# Created:     15/11/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# A hierarchical model is an ordinary model with a subcircuit() method (it may also have analog()).  subcircuit() creates the sub-models with self.add()
# and the internal nodes with self.node(); the circuit solves the flattened network.
#   1) RCLadder: N identical R-C sections (internal nodes n1 ... n(N-1)), compared with the same
#      network written element by element: the AC responses are identical.  Two instances in the
#      same circuit do not short their internal nodes.  The parameters R, C of the subcircuit are
#      swept with ckt.sweep().
#   2) PowerSupply: a subcircuit that contains another one (a diode bridge) + a smoothing capacitor;
#      transient identical to the flat circuit, and sub-model signals are recorded as "PS.BR.D1.I".
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pyams.lib import circuit, model, param
from pyams.models import ACVoltage, SinVoltage, Resistor, Capacitor, Diode


class RCLadder(model):
    """N sections  in --R--(n1)--R--(n2) ... --R--out  with a capacitor C from every node to gnd."""
    def __init__(self, inp, out, gnd="0"):
        self.inp, self.out, self.gnd = inp, out, gnd              # terminals
        self.N = param(3.0, ' ', 'Number of sections')
        self.R = param(1e3, 'Ω', 'Resistance of a section')
        self.C = param(1e-6, 'F', 'Capacitance of a section')

    def subcircuit(self):
        n = int(float(self.N))
        prev = self.inp
        for k in range(1, n + 1):
            node = self.out if k == n else self.node("n%d" % k)   # internal nodes n1 ... n(N-1)
            self.add("R%d" % k, Resistor(prev, node), R=self.R)
            self.add("C%d" % k, Capacitor(node, self.gnd), C=self.C)
            prev = node


class BridgeRectifier(model):
    """Diode bridge: ac1, ac2 -> dc+, dc-  (4 diodes)."""
    def __init__(self, ac1, ac2, plus, minus):
        self.ac1, self.ac2, self.plus, self.minus = ac1, ac2, plus, minus

    def subcircuit(self):
        self.add("D1", Diode(self.ac1, self.plus))
        self.add("D2", Diode(self.ac2, self.plus))
        self.add("D3", Diode(self.minus, self.ac1))
        self.add("D4", Diode(self.minus, self.ac2))


class PowerSupply(model):
    """Bridge rectifier + smoothing capacitor C + load resistor RL (a subcircuit inside a subcircuit).
    Terminals: ac1, ac2, out (the negative side is the node gnd)."""
    def __init__(self, ac1, ac2, out, gnd="0"):
        self.ac1, self.ac2, self.out, self.gnd = ac1, ac2, out, gnd
        self.C = param(100e-6, 'F', 'Smoothing capacitor')
        self.RL = param(1e3, 'Ω', 'Load resistor')

    def subcircuit(self):
        self.add("BR", BridgeRectifier(self.ac1, self.ac2, self.out, self.gnd))
        self.add("C1", Capacitor(self.out, self.gnd), C=self.C)
        self.add("RL", Resistor(self.out, self.gnd), R=self.RL)


# ---------------------------------------------------------------- 1) RC ladder: AC response
def ladder_ac(use_sub, R=1e3, C=1e-6, sections=3, two=False):
    v = ACVoltage("in", "0")
    els = {"V1": v}
    if use_sub:
        L = RCLadder("in", "out"); L.setParams("N=%d R=%g C=%g" % (sections, R, C)); els["L1"] = L
        if two:                                               # a second instance: its nodes are private
            L2 = RCLadder("in", "out2"); L2.setParams("N=%d R=%g C=%g" % (sections, 2 * R, C)); els["L2"] = L2
    else:                                                     # the same network, element by element
        prev = "in"
        for k in range(1, sections + 1):
            node = "out" if k == sections else "n%d" % k
            r = Resistor(prev, node); r.setParams("R=%g" % R)
            c = Capacitor(node, "0"); c.setParams("C=%g" % C)
            els["R%d" % k] = r; els["C%d" % k] = c
            prev = node
    ckt = circuit(); ckt.addElements(els)
    ckt.setOutPuts("out", "out2") if two else ckt.setOutPuts("out")
    ckt.analysis(mode="ac", start=1, stop=1e4, step=20)
    return ckt.run()

rs = ladder_ac(True); rf = ladder_ac(False)
f = np.array(rs["freq"])
print("1) RC ladder (3 sections) as subcircuit vs flat network: max |H_sub - H_flat| = %.2e" %
      np.max(np.abs(np.array(rs["out"]) - np.array(rf["out"]))))
r2 = ladder_ac(True, two=True)
print("   two instances in one circuit: both work, H(out) unchanged: max difference = %.2e, "
      "H(out2) differs (R doubled): |H| at 100 Hz = %.4f vs %.4f"
      % (np.max(np.abs(np.array(r2["out"]) - np.array(rs["out"]))),
         np.interp(100, f, np.abs(r2["out2"])), np.interp(100, f, np.abs(r2["out"]))))

# parametric sweep of the subcircuit parameter R
v = ACVoltage("in", "0"); L = RCLadder("in", "out")
ckt = circuit(); ckt.addElements({"V1": v, "L1": L}); ckt.setOutPuts("out", "L1.n1", "L1.R1.I")
ckt.analysis(mode="ac", start=1, stop=1e4, step=20)
ckt.sweep(param="L1.R", list=[500.0, 1000.0, 2000.0])
runs = ckt.run()
f3 = []
for run in runs:
    mag = np.abs(np.array(run["out"])); k = np.where(mag < mag[0] / np.sqrt(2))[0][0]
    f3.append(np.interp(mag[0] / np.sqrt(2), mag[k:k - 2:-1], np.array(run["freq"])[k:k - 2:-1]))
print("   sweep of L1.R = 500, 1000, 2000 ohm: -3 dB frequency = %s Hz (inversely proportional to R: %s)"
      % (", ".join("%.1f" % x for x in f3), "yes" if abs(f3[0] / f3[1] - 2) < 0.02 and abs(f3[1] / f3[2] - 2) < 0.02 else "no"))
print("   internal node recorded as 'L1.n1' and sub-element current as 'L1.R1.I' at 1 Hz: %.3e V, %.3e A"
      % (abs(runs[1]["L1.n1"][0]), abs(runs[1]["L1.R1.I"][0])))

# ---------------------------------------------------------------- 2) PowerSupply (nested)
def supply(use_sub):
    s = SinVoltage("a", "b"); s.setParams("Voff=0 Va=10 Fr=50")
    gnd_tie = Resistor("b", "0"); gnd_tie.setParams("R=1G")     # reference for the floating source
    els = {"VS": s, "RT": gnd_tie}
    if use_sub:
        ps = PowerSupply("a", "b", "out"); els["PS"] = ps
    else:
        for nm, (p, n) in {"D1": ("a", "out"), "D2": ("b", "out"), "D3": ("0", "a"), "D4": ("0", "b")}.items():
            els[nm] = Diode(p, n)
        c = Capacitor("out", "0"); c.setParams("C=100u"); els["C1"] = c
        rl = Resistor("out", "0"); rl.setParams("R=1k"); els["RL"] = rl
    ckt = circuit(); ckt.addElements(els)
    ckt.setOutPuts("a", "out", "PS.BR.D1.I") if use_sub else ckt.setOutPuts("a", "out", "D1.I")
    ckt.analysis(mode="tran", start=0, stop=60e-3, step=20e-6, adaptive=True, order=2, max_step=100e-6, lte=1e-4, uic=True)
    return ckt.run()
ps = supply(True); fl = supply(False)
t = np.array(ps["time"]); tf = np.array(fl["time"])
o_sub = np.array(ps["out"]); o_flat = np.interp(t, tf, np.array(fl["out"]))
print("2) PowerSupply (bridge inside a supply): V_out = %.3f V at 60 ms, ripple %.3f V; largest difference to the flat circuit: %.1e V (different node order, same solver tolerance)"
      % (o_sub[-1], np.ptp(o_sub[t > 40e-3]), np.max(np.abs(o_sub - o_flat))))
print("   peak of the bridge diode D1 current (sub-model 'PS.BR.D1'): %.1f mA" % (1e3 * np.max(np.array(ps["PS.BR.D1.I"]))))

ink, grid, surf = '#0b0b0b', '#e1e0d9', '#fcfcfb'
fig, ax = plt.subplots(1, 2, figsize=(11, 4), facecolor=surf)
for a in ax:
    a.set_facecolor(surf); a.grid(color=grid, which="both"); a.tick_params(colors=ink)
for run, R in zip(runs, (500, 1000, 2000)):
    ax[0].semilogx(run["freq"], 20 * np.log10(np.abs(run["out"])), label="R = %d Ω" % R)
ax[0].set_xlabel("f (Hz)"); ax[0].set_ylabel("|H| (dB)"); ax[0].legend(fontsize=8)
ax[0].set_title("RCLadder subcircuit: sweep of R", color=ink)
ax[1].plot(t * 1e3, np.array(ps["a"]), color='#8a63d2', lw=1, label="node a (bridge input)")
ax[1].plot(t * 1e3, o_sub, color='#2a78d6', label="PowerSupply (sub)")
ax[1].plot(tf * 1e3, np.array(fl["out"]), color='#eb6834', ls="--", lw=1, label="flat")
ax[1].set_xlabel("t (ms)"); ax[1].set_ylabel("V"); ax[1].legend(fontsize=8)
ax[1].set_title("Rectifier supply (nested subcircuit)", color=ink)
fig.tight_layout(); fig.savefig("subcircuit_example.png", dpi=130, facecolor=surf)
