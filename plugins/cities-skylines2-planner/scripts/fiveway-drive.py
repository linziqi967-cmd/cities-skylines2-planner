"""Read-only CS2 single-bus road test. Run on the bridge host with a site-specific JSON test manifest."""
import argparse
import itertools
import json
import math
import os
from pathlib import Path
import time
import urllib.parse
import urllib.request

def validate(spec):
    ports = spec["ports"]
    if len(ports) != 5 or len(set(ports)) != 5 or not spec.get("revision"):
        raise ValueError("Supply five distinct ports and a geometry revision")
    expected = set(itertools.permutations(ports, 2))
    for row in spec["moves"]:
        pair = (row["from"], row["to"])
        if pair not in expected:
            raise ValueError("Unexpected or duplicate movement")
        expected.remove(pair)
        gates = row["gates"]
        if len(gates) != 5:
            raise ValueError("Need origin, three exclusive ramp gates and destination")
        area = spec["area"]
        for x,z,r in [area,*gates]:
            if not all(math.isfinite(v) for v in (x,z,r)) or r <= 0:
                raise ValueError("Invalid sensor geometry")
        for x,z,r in gates:
            if math.hypot(x-area[0],z-area[1])+r > area[2]:
                raise ValueError("Sensor outside isolation area")
        for a,b in itertools.combinations(gates,2):
            if math.dist(a[:2],b[:2]) <= a[2]+b[2]:
                raise ValueError("Overlapping detection gates")
    if expected:
        raise ValueError("Incomplete OD matrix")

def read(path, **args):
    base = os.environ.get("CS2_BRIDGE_URL","http://127.0.0.1:8642").rstrip("/")
    url = base+path+"?"+urllib.parse.urlencode(args)
    token = os.environ.get("CS2MCP_TOKEN")
    request = urllib.request.Request(url,headers={"X-CS2MCP-Token":token} if token else {})
    with urllib.request.urlopen(request,timeout=8) as response:
        return json.load(response)

def buses(circle):
    x,z,r = circle
    return read("/city/vehicles",x=x,z=z,radius=r)["inArea"]["byType"].get("bus",{}).get("total",0)

def observe(spec, move, deadline):
    events = []
    previous = -1
    while time.monotonic()<deadline:
        game = read("/state")
        if game.get("cityName") != spec["city"] or not game.get("cityLoaded") or game.get("isLoading"):
            raise ValueError("City changed")
        frame = game["simulation"]["frameIndex"]
        if frame < previous:
            raise ValueError("Simulation reloaded; start a fresh test")
        fleet = [l for l in read("/transit/lines",type="bus",includeStops="true")["lines"] if l["name"]==move["line"]]
        terminals = [g[:2] for g in (move["gates"][0],move["gates"][-1])]
        stops = [s["position"] for s in fleet[0].get("stopList",[]) if s["isStop"]] if len(fleet)==1 else []
        at_ends = len(stops)==2 and any(all(math.dist(t,[s["x"],s["z"]])<=2 for t,s in zip(terminals,order)) for order in itertools.permutations(stops))
        if not at_ends or fleet[0]["vehicles"]!=1 or not fleet[0]["active"] or buses(spec["area"])!=1:
            events.clear()
        elif not game["simulation"]["paused"] and frame>previous and buses(move["gates"][len(events)])==1:
            events.append({"frame":frame,"elapsedClock":time.time(),"gate":len(events)+1})
            if len(events)==5:
                return events
        previous = frame
        time.sleep(.15)
    return None

def main():
    import hashlib
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest",type=Path)
    parser.add_argument("result",type=Path)
    parser.add_argument("--pair",nargs=2,metavar=("FROM","TO"))
    parser.add_argument("--seconds",type=int,default=240)
    args=parser.parse_args()
    raw=args.manifest.read_bytes()
    spec=json.loads(raw.decode("utf-8-sig"))
    validate(spec)
    signature=hashlib.sha256(raw).hexdigest()
    data=json.loads(args.result.read_text(encoding="utf8")) if args.result.exists() else {"revision":spec["revision"],"manifestHash":signature,"passes":[]}
    if data["manifestHash"]!=signature:
        raise ValueError("Use a new result file for a changed test configuration")
    if args.pair:
        a,b=args.pair
        move=next(m for m in spec["moves"] if (m["from"],m["to"])==(a,b))
        # Drop the earlier record before a retest so an interrupted run cannot retain a stale pass.
        data["passes"]=[m for m in data["passes"] if (m["from"],m["to"])!=(a,b)]
        def write():
            tmp=args.result.with_suffix(args.result.suffix+".tmp")
            tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf8")
            tmp.replace(args.result)
        write()
        events=observe(spec,move,time.monotonic()+args.seconds)
        if events is None:
            raise SystemExit("Observation incomplete")
        data["passes"].append({"from":a,"to":b,"events":events});write()
    print(f'{len(data["passes"])}/20 recorded for {spec["revision"]}')
if __name__=="__main__":
    main()
