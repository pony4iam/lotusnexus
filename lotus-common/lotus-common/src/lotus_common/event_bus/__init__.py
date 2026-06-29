"""异步事件总线（发布/订阅模式）

Event bus: publish → consume pattern.
支持内存队列（开发/单进程）和 PG LISTEN/NOTIFY（生产）。
"""

import asyncio
import json
import logging
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable, Optional

logger = logging.getLogger("lotus.event_bus")

# STRIPPED

@dataclass
class Event:
    type: str          # document.created / document.updated / document.deleted / …
    source: str        # e.g. lotusnexus / pipeline / …
    user_id: str
    target_type: str   # document / api_key / system / …
    target_id: str
    payload: dict = field(default_factory=dict)
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    id: Optional[str] = None


EventHandler = Callable[[Event], Awaitable[None]]


# STRIPPED

class MemoryEventBus:
    """内存事件总线（单进程开发用）。

    用法:
        bus = MemoryEventBus()

        async def handle_doc_created(event: Event):
            print(f"Document created: {event.target_id}")

        bus.subscribe("document.created", handle_doc_created)

        await bus.publish(Event(
            type="document.created",
            source="lotusnexus",
            user_id="admin",
            target_type="document",
            target_id="42",
        ))
    """

    def __init__(self):
        self._handlers: dict[str, list[EventHandler]] = {}

    def subscribe(self, event_type: str, handler: EventHandler):
        """STRIPPED"""
        self._handlers.setdefault(event_type, []).append(handler)
        logger.info(f"Event bus: subscribed to '{event_type}'")

    def unsubscribe(self, event_type: str, handler: EventHandler):
        if event_type in self._handlers:
            self._handlers[event_type].remove(handler)

    async def publish(self, event: Event):
        """STRIPPED"""
        logger.info(f"Event bus: publishing '{event.type}' (target={event.target_id})")

        # STRIPPED
        for handler in self._handlers.get(event.type, []):
            try:
                await handler(event)
            except Exception as e:
                logger.error(f"Event handler failed for '{event.type}': {e}")

        # STRIPPED
        wildcard = event.type.rsplit(".", 1)[0] + ".*"
        for handler in self._handlers.get(wildcard, []):
            try:
                await handler(event)
            except Exception as e:
                logger.error(f"Event handler failed for '{wildcard}': {e}")

    def clear(self):
        self._handlers.clear()
