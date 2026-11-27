"""Per-officer token bucket, with a rolling-hour cap matching issue #14 exactly."""
import math
import threading
import time
from collections import deque
from dataclasses import dataclass, field


@dataclass
class Bucket:
    tokens: float
    updated: float
    accepted: deque = field(default_factory=deque)


class OfficerRateLimiter:
    """One charge per local verification, independent of the number of custodians.

    A classic continuously refilled bucket alone can admit more than 30 queries in
    a rolling hour. The timestamp cap also rejects the 31st when calls are spaced out.
    State is demo-local memory and resets when the node process restarts.
    """
    def __init__(self, capacity: int = 30, period: float = 3600, clock=None):
        if capacity <= 0 or period <= 0:
            raise ValueError("capacity and period must be positive")
        self.capacity, self.period = capacity, period
        self.clock = clock or time.monotonic
        self._buckets: dict[str, Bucket] = {}
        self._lock = threading.Lock()

    def consume(self, officer_ref: str, limit: int | None = None) -> int:
        """Return 0 on success or an integer Retry-After in seconds. Thread-safe."""
        cap = self.capacity if limit is None else min(self.capacity, limit)
        if cap <= 0:
            raise ValueError("limit must be positive")
        with self._lock:
            t = self.clock()
            # Bound memory to officers with activity in the current rolling hour.
            self._buckets = {k: b for k, b in self._buckets.items() if t - b.updated < self.period}
            bucket = self._buckets.setdefault(officer_ref, Bucket(float(cap), t))
            bucket.tokens = min(float(cap), bucket.tokens + (t - bucket.updated) * cap / self.period)
            bucket.updated = t
            while bucket.accepted and bucket.accepted[0] <= t - self.period:
                bucket.accepted.popleft()
            wait = max(0.0, (1 - bucket.tokens) * self.period / cap)
            if len(bucket.accepted) >= cap:
                wait = max(wait, bucket.accepted[-cap] + self.period - t)
            if wait > 0:
                return max(1, math.ceil(wait))
            bucket.tokens -= 1
            bucket.accepted.append(t)
            return 0
