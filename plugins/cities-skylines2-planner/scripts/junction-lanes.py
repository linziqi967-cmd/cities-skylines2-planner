"""Read one junction's actual road lane connections and cubic curves using the desktop's two local game bridges."""
import argparse
import json
import math
from urllib.parse import urlencode
from urllib.request import urlopen


def inspect_junction(x, z, radius):
    from cityweaver_query import query
    params = urlencode({"x": x, "z": z, "radius": radius, "limit": 300})
    with urlopen("http://127.0.0.1:8642/city/road-graph?" + params, timeout=10) as stream:
        graph = json.load(stream)
    candidates = [node for node in graph["junctions"] if node["roadsConnected"] >= 3]
    if not candidates:
        raise ValueError("No branching junction found")
    def distance(node):
        return math.hypot(node["position"]["x"] - x, node["position"]["z"] - z)
    junction = min(candidates, key=distance)
    if distance(junction) > radius:
        raise ValueError("Nearest junction outside search radius")
    session = query("get_game_status")["meta"]["session_id"]
    node = junction["node"]
    ref = f"{session}:{node['index']}:{node['version']}"
    def components(entity, names):
        return query("get_entity_components", entity_id=entity, components=names, buffer_limit=100)["data"]["components"]
    sub = components(ref, ["Game.Net.SubLane"])["Game.Net.SubLane"]
    if not sub.get("present") or sub["next_offset"] is not None:
        raise ValueError("Unavailable or incomplete lane buffer")
    result = []
    for entry in sub["items"]:
        if not entry["m_PathMethods"]["value"] & 2:
            continue
        lane = entry["m_SubLane"]
        info = components(lane, ["Game.Net.Curve", "Game.Net.CarLane"])
        if not all(value.get("present") for value in info.values()):
            continue
        result.append({"entity": lane, "curve": info["Game.Net.Curve"]["fields"]["m_Bezier"],
                       "flags": info["Game.Net.CarLane"]["fields"]["m_Flags"]["name"]})
    return {"junction": junction, "distance": distance(junction), "vehicleLaneCount": len(result), "lanes": result}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("x", type=float)
    parser.add_argument("z", type=float)
    parser.add_argument("--radius", type=float, default=100)
    args = parser.parse_args()
    if not 1 <= args.radius <= 500:
        parser.error("radius must be within 1..500 metres")
    print(json.dumps(inspect_junction(args.x, args.z, args.radius), ensure_ascii=False))
