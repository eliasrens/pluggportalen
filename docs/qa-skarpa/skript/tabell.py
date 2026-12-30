# Sammanfattar utskrifter från fall.mjs: en rad per fall med antal körningar, tid till full skärpa och faktorn i slutet.
#   python3 tabell.py utskrift.txt …      rader som börjar med == blir rubriker, och samma rubrik läggs ihop
import re, sys
from collections import OrderedDict

grupper = OrderedDict()
for fil in sys.argv[1:]:
    rubrik = fil
    for rad in open(fil):
        if rad.startswith("=="):
            rubrik = rad.strip("= \n")
            continue
        m = re.match(r"(\d\w?)( .*?)\s+start ([\d.]+)\s+slut ([\d.]+)\s+full efter (ALDRIG|[\d.]+)", rad)
        if m:
            grupper.setdefault(rubrik, OrderedDict()).setdefault(m[1] + m[2], []).append((m[5], m[4]))
        elif " FEL" in rad:
            print("FEL:", rubrik, rad.strip())
for rubrik, fall in grupper.items():
    print(f"\n{rubrik}")
    for namn, k in sorted(fall.items()):
        tider = [float(t) for t, _ in k if t != "ALDRIG"]
        aldrig = len(k) - len(tider)
        tid = f"{min(tider):.1f}–{max(tider):.1f} s" if tider else ""
        if aldrig:
            tid = f"{tid + ', ' if tid else ''}aldrig {aldrig} av {len(k)}"
        slut = sorted({s for _, s in k})
        print(f"  {namn:<34} {len(k)} st   full efter {tid:<18} slut {' och '.join(slut)}")
