"""Read-only registry; nodes verify its bytes against their own pinned trust anchors."""
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Response

ROOT = Path(__file__).resolve().parent.parent


def create_app(path: Path | None = None) -> FastAPI:
    path = path or Path(os.environ.get("ARCO_GLOBAL_CONFIG", ROOT / "config/global_config.yaml"))
    app = FastAPI(title="ARCO trust registry")

    @app.get("/global_config.yaml")
    async def global_config() -> Response:
        try:
            raw = path.read_bytes()
        except OSError:
            raise HTTPException(503, "CONFIG_UNAVAILABLE") from None
        return Response(raw, media_type="application/yaml", headers={"Cache-Control": "no-store"})

    return app


app = create_app()
