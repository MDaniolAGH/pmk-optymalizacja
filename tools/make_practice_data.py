"""Build src/practice_data.js from the ACTES graded-exercise dataset (PhysioNet, ODC-By 1.0).

usage: python3 tools/make_practice_data.py <test_measure.csv> <subject-info.csv> > src/practice_data.js

Source: Chabert, C., Mongin, D., Hermand, E., Collado, A., & Hue, O. (2022). Cardiorespiratory measurement
from graded cycloergometer exercise testing (version 1.0.0). PhysioNet. https://doi.org/10.13026/2qs3-kh43

What is kept: for every athlete the loaded phase of the test, one row per breath (time, mean heart rate,
power, oxygen uptake), and for six athletes the heart rate of every beat after the end of the effort.
Beats with a missing or implausible R-R interval (outside 250-2000 ms) are dropped. Of the personal
attributes only body mass and height are kept, because the page uses them as model features.
"""
import csv
import json
import statistics
import sys

RECOVERY_IDS = [16, 12, 5, 3, 10, 1]
beats = {}
for r in csv.DictReader(open(sys.argv[1], newline="")):
    if not r["RR"] or r["RR"] == "NA":
        continue
    rr = float(r["RR"])
    if 250 < rr < 2000:
        beats.setdefault(int(r["ID"]), []).append((float(r["time"]), 60000.0 / rr, float(r["VO2"]), float(r["power"])))
info = {int(r["ID"]): r for r in csv.DictReader(open(sys.argv[2], newline=""))}

people, breaths, recovery = [], {}, {}
for pid in sorted(beats):
    b = sorted(beats[pid])
    pmax = max(x[3] for x in b)
    tend = max(x[0] for x in b if x[3] == pmax)
    load = [x for x in b if 0 <= x[0] <= tend]
    t, hr, p, v, grp = [], [], [], [], []

    def flush():
        if grp:
            t.append(round(statistics.fmean(x[0] for x in grp)))
            hr.append(round(10 * statistics.fmean(x[1] for x in grp)))
            p.append(round(statistics.fmean(x[3] for x in grp)))
            v.append(round(1000 * grp[0][2]))

    for x in load:                      # consecutive beats with the same oxygen uptake belong to one breath
        if grp and x[2] != grp[0][2]:
            flush()
            grp = []
        grp.append(x)
    flush()
    breaths[pid] = {"t": t, "hr": hr, "p": p, "v": v}
    people.append({"id": pid, "w": round(float(info[pid]["Weight"])), "h": round(float(info[pid]["Height"])), "pmax": round(pmax), "tend": round(tend)})
    if pid in RECOVERY_IDS:
        rec = [(x[0] - tend, x[1]) for x in b if x[0] > tend]
        recovery[pid] = {"y0": round(statistics.median(y for s, y in rec if s < 5), 1), "t": [round(s, 1) for s, _ in rec], "hr": [round(y, 1) for _, y in rec]}

print("""/* Graded exercise tests of 18 young athletes on a cycle ergometer, derived from:
   Chabert, C., Mongin, D., Hermand, E., Collado, A., & Hue, O. (2022). Cardiorespiratory measurement from graded
   cycloergometer exercise testing (version 1.0.0). PhysioNet. https://doi.org/10.13026/2qs3-kh43
   Licence: Open Data Commons Attribution License (ODC-By) v1.0. Modified: see tools/make_practice_data.py.
   people: id, body mass w [kg], height h [cm], highest power pmax [W], end of the effort tend [s].
   breaths[id]: the loaded phase, one entry per breath: time t [s], heart rate hr [0.1 beats/min], power p [W],
                oxygen uptake v [ml/min].
   recovery[id]: every heart beat after the end of the effort: time since the end t [s], heart rate hr [beats/min];
                 y0 is the median heart rate of the first 5 s. */""")
print("const ACTES = " + json.dumps({"people": people, "order": RECOVERY_IDS, "breaths": breaths, "recovery": recovery}, separators=(",", ":")) + ";")
