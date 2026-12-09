import logging

logger = logging.getLogger(__name__)
_redis = None


async def get_redis():
    return None


async def close_redis():
    pass
