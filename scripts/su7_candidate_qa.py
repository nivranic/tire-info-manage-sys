"""Private loopback SU7 candidate acceptance using byte-pinned official captures."""
from __future__ import annotations

import argparse
from contextlib import ExitStack
from hashlib import sha256
import os
from pathlib import Path
import platform
import socket
import tempfile
import time
import sys
import traceback
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / ".artifacts"
sys.path[:0] = [str(ROOT / "apps/api"), str(ROOT / "apps/api/tests")]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--port", type=int, default=18986)
    parser.add_argument("--web-port", type=int, default=18987)
    args = parser.parse_args()
    output = args.output.absolute()
    if (ARTIFACTS.resolve() != ARTIFACTS or output.resolve() != output or output.parent != ARTIFACTS
            or output.exists() or not 1024 <= args.port <= 65535
            or args.port in {3000, 8000, args.web_port}):
        parser.error("Use a new direct .artifacts child and a dedicated loopback port")
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", args.port))
    output.mkdir()
    database_url = "sqlite:///" + (output / "qa.sqlite").as_posix()
    os.environ.update(TIRE_DATABASE_URL=database_url, DATABASE_URL=database_url,
                      TIRE_CORS_ORIGINS=f"http://127.0.0.1:{args.web_port}",
                      TI_AI_ENABLED="0", TI_EMBEDDINGS_ENABLED="0", TI_OBSERVABILITY_ENABLED="0",
                      TI_OBJECT_STORE_BACKEND="filesystem", TI_OBJECT_STORE_ROOT=str(output / "objects"),
                      TI_PARSER_BUNDLE_ROOT=str(output / "bundles"), TI_DISABLED_SOURCES="")
    temp = output / "temp"
    temp.mkdir()
    tempfile.tempdir = str(temp)
    platform.uname()

    def guard(event, values):
        if event in {"socket.connect", "socket.getaddrinfo"}:
            address = values[1] if event == "socket.connect" else values[0]
            host = address[0] if isinstance(address, tuple) else address
            if host not in {"127.0.0.1", "::1", "localhost"}:
                raise RuntimeError("SU7 QA only connects over loopback")
        if event == "sqlite3.connect" and values[0] != ":memory:":
            if not Path(values[0]).resolve().is_relative_to(output):
                raise RuntimeError("SU7 QA requires its private database")

    sys.addaudithook(guard)
    import uvicorn
    from test_pirelli import body, payload
    from test_vehicle_binary_ingestion import PrivatePDFReplay
    from test_vehicle_pdf_runtime import S2_PATH, S2_SHA, S2_SIZE, VEHICLE
    from tire_api import parser_bundles, parser_runtime, vehicle_raw
    from tire_api.adapters import pirelli, registry, xiaomi
    from tire_api.main import create_app
    from tire_api.vehicles import register_vehicle_routes

    def pinned(path, expected_hash, expected_size):
        raw = path.read_bytes()
        if len(raw) != expected_size or sha256(raw).hexdigest() != expected_hash:
            raise ValueError("QA original bytes do not match the recorded capture")
        return raw

    details = {
        "20": ("round31-us-new-p-zero-265-40-r20", 589650,
               "ed008f7664024f3495739f883ec666249fcb098bf91c7d525beb98779a069e61"),
        "21": ("round31-us-pz4-265-40-r21", 598355,
               "62ad2512ebde4a05e1089292f937896adec758c8814ee261825a7343003542bd"),
    }
    research = ARTIFACTS / "pirelli" / "research"

    class VehicleReplay(PrivatePDFReplay):
        @staticmethod
        def candidates():
            return [{**item, "status": "ready", "description": "QA 官方 PDF 回放"}
                    for item in xiaomi.candidates() if item["id"] == VEHICLE]

        async def fetch(self, *args, **kwargs):
            try:
                return await super().fetch(*args, **kwargs)
            except Exception as error:
                frames = [(Path(frame.filename).name, frame.lineno) for frame in traceback.extract_tb(error.__traceback__)]
                print({"failure": type(error).__name__, "code": getattr(error, "code", None), "frames": frames},
                      flush=True)
                raise

    class TireReplay:
        changed = False

        @staticmethod
        def sources():
            return [registry.SPECS[pirelli.SOURCE_CONFIG["id"]].public()]

        async def fetch(self, source_id, query, cached=None, *, on_observation=None):
            size = str(query.get("size", "")).removeprefix("HL")
            rim = size[-2:]
            if source_id != pirelli.SOURCE_CONFIG["id"] or size not in {
                "265/40R20", "265/40ZR20", "265/40R21", "265/40ZR21"
            }:
                return {"status": "unavailable", "reason": "source_size_required"}
            name, count, digest = details[rim]
            text = pinned(research / (name + ".body"), digest, count).decode("utf-8")
            if self.changed and rim == "21":
                props, product = payload(21)
                props["sizeList"]["ipcodes"][0]["ipcodeTechSpec"]["treadwear"] = "399"
                text = body(props, product)
            observation = {"body": text, "url": pirelli.build_query_url(query),
                           "content_type": "text/html", "parser_version": pirelli.PARSER_VERSION}
            if on_observation is not None:
                on_observation(observation)
            return {"status": "ok", **observation, "variants": pirelli.parse_html(text, query)}

    tire = TireReplay()
    vehicle = VehicleReplay(lambda: pinned(S2_PATH, S2_SHA, S2_SIZE))
    app = create_app(database_url, tire)
    register_vehicle_routes(app, vehicle)
    vehicle.database = app.state.database
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=args.port, access_log=False))
    original_policy = vehicle_raw._vehicle_original_policy
    consumer_rights = vehicle_raw._vehicle_consumer_rights

    @app.post("/fixture/advance")
    def advance():
        tire.changed = True
        return {"synthetic_change_enabled": True}

    @app.post("/fixture/shutdown")
    def shutdown():
        server.should_exit = True
        return {"shutdown_requested": True}

    @app.get("/fixture/state")
    def state():
        return {"fixture": "v1-su7-candidate", "controlled_change": tire.changed,
                "pdf_replays": len(vehicle.results)}

    def measure(stage, function):
        def timed(*args, **kwargs):
            start = time.monotonic()
            try:
                return function(*args, **kwargs)
            finally:
                print({"stage": stage, "ms": round((time.monotonic() - start) * 1000, 2)}, flush=True)
        return timed

    # Review permissions apply only to these loopback QA requests and the
    # pinned source. Existing policies continue to refuse Provider use and export.
    def private_original_policy(binding):
        return {**original_policy(binding), "local_original_read": "allowed",
                "structured_fact_use": "allowed"}

    def private_consumer_rights(capsule):
        return {**consumer_rights(capsule), "structured_fact_use": "allowed"}

    with ExitStack() as context:
        for target, method, stage in (
            (parser_bundles, "verify_bundle", "bundle_verify"),
            (parser_bundles, "copy_verified", "bundle_copy"),
            (parser_runtime, "WindowsJob", "job_start"),
        ):
            context.enter_context(patch.object(target, method, measure(stage, getattr(target, method))))
        context.enter_context(patch.object(vehicle_raw, "_vehicle_original_policy", private_original_policy))
        context.enter_context(patch.object(vehicle_raw, "_vehicle_consumer_rights", private_consumer_rights))
        server.run()


if __name__ == "__main__":
    main()
