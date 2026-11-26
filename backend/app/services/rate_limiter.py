"""
Thread-safe sliding-window rate limiter for voice and AI endpoints.
Enforces settings.VOICE_SESSION_RATE_LIMIT_PER_MINUTE per client key.
"""
import threading
import time
from collections import deque
from typing import Deque, Dict, Tuple


class SlidingWindowRateLimiter:
    """In-memory per-client 60-second sliding-window rate limiter."""

    def __init__(self, window_seconds: float = 60.0):
        self.window_seconds = window_seconds
        self._buckets: Dict[str, Deque[float]] = {}
        self._lock = threading.Lock()

    def check_and_consume(self, key: str, limit: int, now: float | None = None) -> Tuple[bool, int]:
        """
        Records a request if under `limit` within `window_seconds`.
        Returns (allowed, retry_after_seconds).
        """
        if limit <= 0:
            return False, int(self.window_seconds)

        ts = now if now is not None else time.monotonic()
        cutoff = ts - self.window_seconds

        with self._lock:
            q = self._buckets.setdefault(key, deque())
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= limit:
                retry_after = max(1, int(self.window_seconds - (ts - q[0])) + 1)
                return False, retry_after
            q.append(ts)
            return True, 0

    def reset(self) -> None:
        """Clears all tracked windows (for isolated unit tests)."""
        with self._lock:
            self._buckets.clear()


voice_rate_limiter = SlidingWindowRateLimiter(window_seconds=60.0)
