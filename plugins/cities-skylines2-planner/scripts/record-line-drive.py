"""Record distinct native vehicles on a named transit line. One UTF-8 JSON record per simulation frame and vehicle."""
import argparse
import json
import sys
import time

from cityweaver_query import query


def record(name, seconds):
    fleet = query("query_entities", all_components=["Game.Routes.TransportLine"], limit=100)
    rows = [row for row in fleet["data"]["items"] if row["name"] == name]
    if len(rows) != 1 or fleet["data"]["next_offset"] is not None:
        raise ValueError("Line name ambiguous, absent or list truncated")
    route = rows[0]["entity_id"]
    session = fleet["meta"]["session_id"]
    start = time.monotonic()
    previous = -1
    count = 0
    while time.monotonic() - start < seconds:
        data = query("get_entity_components", entity_id=route, components=["Game.Routes.RouteVehicle"], buffer_limit=100)
        vehicles = data["data"]["components"]["Game.Routes.RouteVehicle"]
        if data["meta"]["session_id"] != session or vehicles["next_offset"] is not None:
            raise ValueError("Session changed or incomplete fleet")
        frame = data["meta"]["simulation_frame"]
        if frame < previous:
            raise ValueError("Simulation rewound")
        if frame != previous:
            for item in vehicles["items"]:
                vehicle = item["m_Vehicle"]
                state = query("get_entity_components", entity_id=vehicle, components=["Game.Vehicles.CarCurrentLane","Game.Objects.Transform","Game.Routes.CurrentRoute"])
                fields = state["data"]["components"]
                if not all(c.get("present") for c in fields.values()) or fields["Game.Routes.CurrentRoute"]["fields"]["m_Route"] != route:
                    continue
                record = {"frame":state["meta"]["simulation_frame"], "vehicle":vehicle, "route":route,
                          "lane":fields["Game.Vehicles.CarCurrentLane"]["fields"]["m_Lane"],
                          "position":fields["Game.Objects.Transform"]["fields"]["m_Position"]}
                print(json.dumps(record), flush=True)
                count += 1
        previous = frame
        time.sleep(.12)
    if not count:
        sys.exit("No driving vehicle observed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("line")
    parser.add_argument("--seconds", type=int, default=60)
    args = parser.parse_args()
    if args.seconds < 1:
        parser.error("seconds must be positive")
    record(args.line, args.seconds)
