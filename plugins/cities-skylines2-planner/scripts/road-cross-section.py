"""Sample live terrain on both sides of a road at a chosen point on its cubic centerline."""
import argparse
import json
import math
from urllib.parse import urlencode
from urllib.request import urlopen

from cityweaver_query import query


def section(x, z, offset, fraction, prefab):
    params = urlencode({"x": x, "z": z, "radius": 250, "limit": 500})
    with urlopen("http://127.0.0.1:8642/city/road-graph?" + params, timeout=10) as stream:
        roads = json.load(stream)["roads"]
    session = query("get_game_status")["meta"]["session_id"]
    nearest = None
    for road in roads:
        if road["prefab"] != prefab:
            continue
        entity = road["road"]
        ref = f"{session}:{entity['index']}:{entity['version']}"
        data = query("get_entity_components", entity_id=ref, components=["Game.Net.Curve"])["data"]["components"]
        curve = data["Game.Net.Curve"]["fields"]["m_Bezier"]
        a,b,c,d = [[curve[key][axis] for axis in "xyz"] for key in "abcd"]
        t = fraction
        u = 1-t
        center = [u**3*p+3*u*u*t*q+3*u*t*t*r+t**3*s for p,q,r,s in zip(a,b,c,d)]
        distance = math.hypot(center[0]-x, center[2]-z)
        if nearest is None or distance < nearest[0]:
            tangent = [u*u*(q-p)+2*u*t*(r-q)+t*t*(s-r) for p,q,r,s in zip(a,b,c,d)]
            nearest = distance, ref, center, tangent
    if nearest is None or nearest[0] > 120:
        raise ValueError("No matching road section within 120 m. Select a point nearer the requested section.")
    distance, ref, (cx,cy,cz), (dx,_,dz) = nearest
    norm = math.hypot(dx,dz)
    if norm < 0.01:
        raise ValueError("Degenerate horizontal tangent")
    points = [{"x":cx-dz/norm*i,"z":cz+dx/norm*i} for i in [offset,0,-offset]]
    sample = query("sample_terrain", points=points)
    if sample["meta"]["session_id"] != session:
        raise ValueError("City changed during sampling")
    left, center, right = [row["height_m"] for row in sample["data"]["items"]]
    return dict(entity=ref, x=cx, z=cz, distanceFromQueryMetres=distance,
                flankOffsetMetres=offset, roadCenterlineHeightMetres=cy,
                terrainLeftCenterRightMetres=[left,center,right],
                roadAboveCenterTerrainMetres=cy-center, lowerFlankAboveRoadMetres=min(left,right)-cy)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("x", type=float)
    parser.add_argument("z", type=float)
    parser.add_argument("--offset", type=float, required=True)
    parser.add_argument("--fraction", type=float, default=.5)
    parser.add_argument("--prefab", required=True)
    args = parser.parse_args()
    if not 0 <= args.fraction <= 1 or not 0 < args.offset <= 250:
        parser.error("Use fraction 0..1 and flank offset in (0,250] metres")
    print(json.dumps(section(args.x,args.z,args.offset,args.fraction,args.prefab)))
