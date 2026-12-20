import json,sys,os
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),"state.json"); s=json.load(open(p))
if "--advance" in sys.argv:
    s["sent"].append(s["next"]); s["next"]+=1; json.dump(s,open(p,"w"),ensure_ascii=False,indent=1); print("advanced to",s["next"]); sys.exit()
n=s["next"]
if n>48: print("DONE"); sys.exit()
print(f"LAW {n}/48: {s['laws'][n-1]}")
if n>1: print(f"PREVIOUS: Law {n-1}: {s['laws'][n-2]}")
