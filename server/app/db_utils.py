import asyncio
import logging
from typing import TypeVar

from sqlalchemy.exc import OperationalError

logger = logging.getLogger(__name__)

T = TypeVar("T")

MAX_RETRIES = 5
BASE_DELAY = 0.1


async def retry_on_lock(coro, max_retries=MAX_RETRIES, base_delay=BASE_DELAY):
    last_exc = None
    for attempt in range(max_retries):
        try:
            return await coro
        except OperationalError as e:
            msg = str(e).lower()
            if "database is locked" in msg or "locking protocol" in msg:
                last_exc = e
                delay = base_delay * (2**attempt)
                logger.warning(
                    "DB locked, retrying in %.2fs (attempt %d/%d)",
                    delay,
                    attempt + 1,
                    max_retries,
                )
                await asyncio.sleep(delay)
                continue
            raise
    raise last_exc
