"""Read-only registry; nodes verify its bytes against their own pinned trust anchors."""
from pathlib import Path

from fastapi import FastAPI, HTTPException, Response

from common import config, headers


def create_app(path: Path | None = None) -> FastAPI:
    path = path or config.GLOBAL_CONFIG  # env var, else data/authority/, else config/
    app = FastAPI(title="ARCO trust registry")
    headers.add_security_headers(app, api_prefixes=("/",))  # YAML only: everything is API

    @app.get("/global_config.yaml")
    async def global_config() -> Response:
        try:
            raw = path.read_bytes()
        except OSError:
            raise HTTPException(503, "CONFIG_UNAVAILABLE") from None
        return Response(raw, media_type="application/yaml", headers={"Cache-Control": "no-store"})

    return app


app = create_app()
