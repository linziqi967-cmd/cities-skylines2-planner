"""Record native rail vehicle, stop and carriage passenger data as UTF-8 JSONL."""
import argparse
import json
import sys
import time

from cityweaver_query import query


FLEET = "Game.Routes.RouteVehicle"
WAYPOINTS = "Game.Routes.RouteWaypoint"
PASSENGERS = "Game.Vehicles.Passenger"
LAYOUT = "Game.Vehicles.LayoutElement"
ROUTE = "Game.Routes.CurrentRoute"
TARGET = "Game.Common.Target"
TRANSFORM = "Game.Objects.Transform"
SERVICE = "Game.Vehicles.PublicTransport"
TRAIN = "Game.Vehicles.Train"
LANE = "Game.Vehicles.TrainCurrentLane"
CONNECTED = "Game.Routes.Connected"


def emit(row):
    print(json.dumps(row, ensure_ascii=True), flush=True)


def items(buffer):
    if buffer.get("next_offset") is not None:
        raise ValueError("Incomplete native buffer")
    return buffer.get("items", [])


def carriage_passengers(buffer):
    return items(buffer) if buffer.get("present") else None


class Recorder:
    def __init__(self, names):
        listing = query("query_entities", all_components=["Game.Routes.TransportLine"], limit=100)
        self.session = listing["meta"]["session_id"]
        self.frame = listing["meta"]["simulation_frame"]
        self.epoch = self.frame
        self.routes = {}
        self.stops = {}
        rows = items(listing["data"])
        for name in dict.fromkeys(names):
            matched = [row for row in rows if row["name"] == name]
            if len(matched) != 1:
                raise ValueError(f"Line name absent or ambiguous: {name}")
            route = matched[0]["entity_id"]
            self.routes[route] = name
            route_values = self.read(route, WAYPOINTS)
            for entry in items(route_values[WAYPOINTS]):
                waypoint = entry["m_Waypoint"]
                connection = self.read(waypoint, CONNECTED)[CONNECTED].get("fields", {})
                self.stops[waypoint] = connection.get("m_Connected")
        self.fleets = {}

    def read(self, entity, *components):
        result = query("get_entity_components", entity_id=entity, components=list(components), buffer_limit=100)
        meta = result["meta"]
        if meta["session_id"] != self.session or meta["simulation_frame"] < self.frame:
            raise ValueError("Simulation session changed or rewound")
        self.frame = meta["simulation_frame"]
        return result["data"]["components"]

    def sample_vehicle(self, route, vehicle):
        values = self.read(vehicle, ROUTE, TARGET, TRANSFORM, SERVICE, TRAIN, LANE, LAYOUT, PASSENGERS)
        frame = self.frame
        fields = {name: value.get("fields", {}) for name, value in values.items()}
        if fields[ROUTE].get("m_Route") != route or not fields[LANE] or not fields[SERVICE]:
            return
        waypoint = fields[TARGET].get("m_Target")
        cars = {item["m_Vehicle"] for item in items(values[LAYOUT])}
        cars.add(vehicle)
        passengers = {vehicle: carriage_passengers(values[PASSENGERS])}
        for car in sorted(cars - {vehicle}):
            passengers[car] = carriage_passengers(self.read(car, PASSENGERS)[PASSENGERS])
        emit({
            "event": "vehicle", "frame": frame, "passengerReadThroughFrame": self.frame,
            "line": self.routes[route], "route": route, "vehicle": vehicle,
            "waypoint": waypoint, "stop": self.stops.get(waypoint),
            "position": fields[TRANSFORM].get("m_Position"),
            "state": fields[SERVICE]["m_State"]["name"], "trainFlags": fields[TRAIN].get("m_Flags", {}).get("name"),
            "frontLane": fields[LANE]["m_Front"]["m_Lane"], "passengersByCar": passengers,
        })

    def record(self, seconds):
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            for route, name in self.routes.items():
                vehicles = [entry["m_Vehicle"] for entry in items(self.read(route, FLEET)[FLEET])]
                if self.fleets.get(route) != vehicles:
                    self.fleets[route] = vehicles
                    emit({"event": "fleet", "frame": self.frame, "line": name, "route": route, "vehicles": vehicles})
                for vehicle in vehicles:
                    try:
                        self.sample_vehicle(route, vehicle)
                    except ValueError as error:
                        detail = error.args[0]
                        if not isinstance(detail, dict) or detail.get("code") != "ENTITY_NOT_FOUND":
                            raise
                        emit({"event": "sampleLost", "frame": self.frame, "line": name, "route": route, "vehicle": vehicle})
            time.sleep(0.15)
        if self.frame == self.epoch:
            sys.exit("Simulation frame did not advance")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lines", nargs="+", help="Exact, unique in-game line names")
    parser.add_argument("--seconds", type=int, default=60)
    args = parser.parse_args()
    if args.seconds < 1:
        parser.error("seconds must be positive")
    Recorder(args.lines).record(args.seconds)
