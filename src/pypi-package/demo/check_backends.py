#-------------------------------------------------------------------------------
# Name:        Backend check and benchmark (numpy / list)
# Author:      d.fathi
# Created:     10/12/2026
# Copyright:   (c) PyAMS
# Licence:     free  "MIT"
#-------------------------------------------------------------------------------
# Runs the same circuits with the numpy backend and with the list backend (the one
# used automatically on PyPy) in separate processes, compares the results and prints
# the run times.   Usage:   python check_backends.py        (or:  pypy3 check_backends.py)
import os, sys, subprocess, json, time

JOB = r'''
import sys, json, time
from pyams import _backend as be
from pyams.lib import circuit
from pyams.models import (Resistor, SinVoltage, Diode, Capacitor, DCVoltage, DigitalClock,
                          Counter, TrapezoidVoltage, Switch, InductorIc, CapacitorIc)
out = {"backend": be.NAME}
t0 = time.time()
# 1) rectifier + filter (diode, adaptive BDF2)
V1 = SinVoltage("In", "0"); V1.setParams("Va=10V Fr=50Hz")
c = circuit(); C1 = Capacitor("Out", "0"); C1.setParams("C=100u"); R1 = Resistor("Out", "0")
c.addElements({"V1": V1, "D1": Diode("In", "Out"), "R1": R1, "C1": C1}); c.setOutPuts("Out")
c.analysis(mode="tran", start=0, stop=0.1, step=1e-4, adaptive=True, order=2)
out["rect"] = [round(float(v), 6) for v in c.run()["Out"][::40]]
# 2) DC sweep of a diode
v = DCVoltage("a", "0"); r = Resistor("k", "0")
c = circuit(); c.addElements({"V": v, "D": Diode("a", "k"), "R": r}); c.setOutPuts("D.I")
c.analysis(mode="dc", param="V.Vdc", start=0, stop=2, step=0.1)
out["dc"] = [round(float(a), 9) for a in c.run()["D.I"]]
# 3) digital counter (events + mixed signal)
ck = DigitalClock("clk"); ck.setParams("Freq=1MEG Duty=0.5 Td=0.5u")
c = circuit(); c.addElements({"CK": ck, "CN": Counter("clk", ["s0", "s1", "s2"])}); c.setOutPuts("s0", "s1", "s2")
c.analysis(mode="tran", start=0, stop=10e-6, step=20e-9, adaptive=True, order=2, max_step=40e-9)
r = c.run(); out["count"] = [round(float(r["s%d" % i][len(r["time"]) // 2]), 3) for i in range(3)]
# 4) boost converter (switching, 40 cycles)
T = 10e-6
g = TrapezoidVoltage("g", "0"); g.setParams({'V0': 0, 'V1': 5, 'Td': 0, 'Tr': 20e-9, 'Tf': 20e-9, 'Tw': 0.5 * T - 20e-9, 'T': T})
src = DCVoltage("vin", "0"); src.setParams({'Vdc': 12})
L1 = InductorIc("vin", "sw"); L1.setParams({'L': 100e-6, 'Ic': 2.3})
Q = Switch("sw", "0", "g", "0"); Q.setParams("Vt=2.5 Vw=0.1 Ron=20m Roff=10Meg")
D = Diode("sw", "out"); D.setParams("Iss=1e-8 n=1 Vt=0.026")
C2 = CapacitorIc("out", "0"); C2.setParams({'C': 47e-6, 'Ic': 23}); RL = Resistor("out", "0"); RL.setParams({'R': 20})
c = circuit(); c.addElements({"Vin": src, "G": g, "L1": L1, "Q1": Q, "D1": D, "C1": C2, "RL": RL}); c.setOutPuts("out", "L1.I")
c.analysis(mode="tran", start=0, stop=400e-6, step=500e-9, adaptive=True, order=2, max_step=1e-6, lte=1e-3, uic=True)
r = c.run(); out["boost"] = [round(float(r["out"][-1]), 4), round(float(r["L1.I"][-1]), 4)]
out["seconds"] = round(time.time() - t0, 2)
print(json.dumps(out))
'''

def run(backend):
    env = dict(os.environ, PYAMS_BACKEND=backend, PYTHONPATH=os.path.dirname(os.path.abspath(__file__)))
    p = subprocess.run([sys.executable, "-c", JOB], env=env, capture_output=True, text=True)
    if p.returncode:
        print(p.stderr); raise SystemExit("run with backend %s failed" % backend)
    return json.loads(p.stdout.strip().splitlines()[-1])

try:
    import numpy
    backends = ["numpy", "list"]
except ImportError:
    backends = ["list"]
res = {b: run(b) for b in backends}
for b, r in res.items():
    print("%-6s backend: %6.2f s   boost: Vout = %s V, IL = %s A" % (b, r["seconds"], r["boost"][0], r["boost"][1]))
if len(res) == 2:
    a, b = res["numpy"], res["list"]
    worst = 0.0
    for k in ("rect", "dc", "count", "boost"):
        worst = max([worst] + [abs(x - y) for x, y in zip(a[k], b[k])])
    print("largest difference between the two backends: %.2e  (%s)" % (worst, "OK" if worst < 1e-3 else "CHECK"))
print("interpreter: %s %s" % (sys.implementation.name, sys.version.split()[0]))
