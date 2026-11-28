"""Metadata events to the hub. Fire-and-forget: a dead hub never breaks a verification (C7)."""
import asyncio
import os

import httpx

from . import config, internal
from .schemas import HubEvent
from .util import now

_tasks: set[asyncio.Task] = set()


async def _post(event: dict) -> None:
    try:
        async with httpx.AsyncClient(timeout=0.2) as client:
            await client.post(config.HUB_URL + "/internal/event", json=event,
                              headers={internal.HEADER: internal.secret()})
    except Exception:
        pass


def emit(**fields) -> None:
    if os.environ.get("ARCO_NO_HUB"):
        return
    event = HubEvent(ts=now(), **fields).model_dump()  # validates the metadata-only shape
    task = asyncio.get_running_loop().create_task(_post(event))
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)
