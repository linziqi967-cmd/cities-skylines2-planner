"""Local, read-only CityWeaver requests for road field checks."""
import json
import socket
from pathlib import Path

def query(tool, **args):
    endpoint = Path.home() / "AppData/LocalLow/Colossal Order/Cities Skylines II/ModsData/CityWeaver/bridge.json"
    config = json.loads(endpoint.read_text(encoding="utf-8-sig"))
    if config["host"] != "127.0.0.1":
        raise ValueError("The CityWeaver endpoint must be on loopback")

    message = {"protocol_version": 1, "token": config["token"], "tool": tool, "arguments": args}
    with socket.create_connection(("127.0.0.1", config["port"]), timeout=12) as sock:
        sock.sendall(json.dumps(message).encode() + b"\n")
        with sock.makefile("rb") as stream:
            response = json.loads(stream.readline())
    if not response.get("ok"):
        raise ValueError(response.get("error"))
    return response

