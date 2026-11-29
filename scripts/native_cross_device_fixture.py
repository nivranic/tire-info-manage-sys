"""Fresh loopback API for desktop/Web and Android emulator/Web Garage QA."""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import platform
import socket
import sys
from uuid import uuid4


ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / ".artifacts"
LOOPBACK_HOSTS = {"127.0.0.1", "::1", "localhost"}


def isolate_runtime(output: Path, web_port: int) -> None:
    database = "sqlite:///" + (output / "qa.db").as_posix()
    os.environ.update(TIRE_DATABASE_URL=database, DATABASE_URL=database,
                      TIRE_CORS_ORIGINS=f"http://127.0.0.1:{web_port}",
                      TI_AI_ENABLED="0", TI_EMBEDDINGS_ENABLED="0",
                      TI_OBSERVABILITY_ENABLED="0", TI_OBJECT_STORE_BACKEND="filesystem",
                      TI_OBJECT_STORE_ROOT=str(output / "objects"),
                      TI_PARSER_BUNDLE_ROOT=str(output / "bundles"))
    sys.path.insert(0, str(ROOT / "apps/api"))
    platform.uname()

    def guard(event: str, arguments: tuple) -> None:
        if event == "subprocess.Popen":
            raise RuntimeError("Native QA fixture may not launch child processes")
        if event in {"socket.connect", "socket.getaddrinfo"}:
            address = arguments[1] if event == "socket.connect" else arguments[0]
            host = address[0] if isinstance(address, tuple) else address
            if host not in LOOPBACK_HOSTS:
                raise RuntimeError("Native QA fixture may only use loopback")
        if event == "sqlite3.connect" and arguments[0] != ":memory:":
            if not Path(arguments[0]).resolve().is_relative_to(output):
                raise RuntimeError("Native QA fixture requires its own database")

    sys.addaudithook(guard)


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, required=True)
    cli.add_argument("--web-port", type=int, required=True)
    cli.add_argument("--output", type=Path, required=True)
    options = cli.parse_args()
    output = options.output.absolute()
    if (not ARTIFACTS.is_dir() or ARTIFACTS.resolve() != ARTIFACTS
            or output.parent.resolve() != ARTIFACTS or output.resolve() != output
            or output.exists() or output.is_symlink()):
        cli.error("Use a new direct child of the repository's .artifacts directory")
    if not 1024 <= options.port <= 65535 or options.port in {3000, 8000}:
        cli.error("Use a dedicated loopback fixture port")
    if not 1024 <= options.web_port <= 65535 or options.web_port == options.port:
        cli.error("Web must use a separate loopback port")
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", options.port))
    output.mkdir()
    isolate_runtime(output, options.web_port)

    from sqlalchemy import func, select
    from tire_api.db import GarageVehicle, User
    from desktop_acceptance_fixture import fixture

    fixture_id = uuid4().hex
    with fixture(output, options.port) as (app, server):
        @app.get("/fixture/cross-device")
        def cross_device_state():
            with app.state.database.sessions() as db:
                return {"schema": "native-cross-device-fixture@1", "fixture_id": fixture_id,
                        "synthetic": True, "users": db.scalar(select(func.count()).select_from(User)),
                        "garage_vehicles": db.scalar(select(func.count()).select_from(GarageVehicle))}

        server.run()


if __name__ == "__main__":
    main()
