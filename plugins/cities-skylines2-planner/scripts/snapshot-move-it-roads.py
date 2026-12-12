"""Capture native road curves, connected edges and lanes, or compare two JSON captures."""
import argparse
import json
import math
import re
from pathlib import Path

from cityweaver_query import query


EDGE = "Game.Net.Edge"
CURVE = "Game.Net.Curve"
LANES = "Game.Net.SubLane"
NEIGHBORS = "Game.Net.ConnectedEdge"


def buffer(component):
    if not component.get("present") or component.get("next_offset") is not None:
        raise ValueError("Missing or incomplete native buffer")
    return component["items"]


def capture(references):
    status = query("get_game_status")
    session = status["meta"]["session_id"]
    edges, nodes = {}, {}

    def read(entity, *names):
        response = query("get_entity_components", entity_id=entity, components=list(names), buffer_limit=100)
        if response["meta"]["session_id"] != session:
            raise ValueError("The game reloaded during capture")
        return response["data"]["components"]

    def edge(ref):
        parts = read(ref, EDGE, CURVE, LANES)
        endpoints = parts[EDGE]["fields"]
        return {
            "start": endpoints["m_Start"], "end": endpoints["m_End"],
            "curve": parts[CURVE]["fields"]["m_Bezier"],
            "lanes": sorted(item["m_SubLane"] for item in buffer(parts[LANES])),
        }

    for ref in references:
        qualified = f"{session}:{ref}"
        row = edges[qualified] = edge(qualified)
        for node in (row["start"], row["end"]):
            if node not in nodes:
                nodes[node] = sorted(item["m_Edge"] for item in buffer(read(node, NEIGHBORS)[NEIGHBORS]))
    for neighbor in sorted(set().union(*nodes.values()) - edges.keys()):
        edges[neighbor] = edge(neighbor)
    return {"session":session, "seeds":sorted(set(references)), "nodes":nodes, "edges":edges}


def vector(p):
    return tuple(p[axis] for axis in "xyz")


def subtract(a, b):
    return tuple(x-y for x, y in zip(a, b))


def metrics(curve):
    a, b, c, d = (vector(curve[k]) for k in "abcd")
    u, v, w = subtract(b, a), subtract(c, b), subtract(d, c)
    grades, radii = [], []
    for step in range(101):
        t = step/100
        s = 1-t
        dx, dy, dz = (3*(s*s*i+2*s*t*j+t*t*k) for i, j, k in zip(u, v, w))
        d2x, _, d2z = (6*(s*(j-i)+t*(k-j)) for i, j, k in zip(u, v, w))
        speed = math.hypot(dx, dz)
        if speed < 1e-6:
            continue
        grades.append(100*abs(dy)/speed)
        cross = abs(dx*d2z-dz*d2x)
        if cross >= 1e-9:
            radii.append(speed**3/cross)
    return {
        "sampledMaxAbsGradePercent": round(max(grades), 2) if grades else None,
        "sampledMinPlanRadiusM": round(min(radii), 2) if radii else None,
        "validPlanSamples": len(grades),
    }


def compare(before, after):
    if before["session"] != after["session"] or before["seeds"] != after["seeds"]:
        raise ValueError("Use the same live session and seed edges. After reload, match edges by measured geometry.")
    a, b = before["edges"], after["edges"]
    changed = {}
    for ref in sorted(a.keys() & b.keys()):
        old, new = a[ref], b[ref]
        if old == new:
            continue
        drift = {k: math.dist(vector(old["curve"][k]),vector(new["curve"][k])) for k in "abcd"}
        changed[ref] = {
            "controlPointOffsetsM": drift,
            "laneCountBefore": len(old["lanes"]), "laneCountAfter": len(new["lanes"]),
            "laneReferencesChanged": old["lanes"] != new["lanes"],
            "edgeNodesChanged": (old["start"],old["end"]) != (new["start"],new["end"]),
            "before": metrics(old["curve"]), "after": metrics(new["curve"]),
        }
    return {
        "changes": changed, "missingEdges": sorted(a.keys()-b.keys()), "newEdges": sorted(b.keys()-a.keys()),
        "seedNodeConnectionsChanged": before["nodes"] != after["nodes"],
        "note": "Cubic geometry is sampled, and lane regeneration requires a separate lane and route check.",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command",required=True)
    cmd = commands.add_parser("capture")
    cmd.add_argument("references",nargs="+",help="index:version values from the live road graph")
    cmd = commands.add_parser("compare")
    cmd.add_argument("before",type=Path)
    cmd.add_argument("after",type=Path)
    args = parser.parse_args()
    if args.command == "capture":
        if not all(re.fullmatch(r"[1-9]\d*:\d+", ref) for ref in args.references):
            parser.error("Expected index:version references from the loaded city")
        result = capture(args.references)
    else:
        result = compare(*(json.loads(path.read_text(encoding="utf-8-sig")) for path in (args.before,args.after)))
    print(json.dumps(result,ensure_ascii=True,indent=2))
