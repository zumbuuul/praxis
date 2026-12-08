from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from pydantic import SecretStr
from redis.asyncio import Redis

from settings import DatabaseSettings


class RedisSettings(DatabaseSettings):
    redis_url: SecretStr


@asynccontextmanager
async def connect_redis(settings: RedisSettings) -> AsyncIterator[Redis]:
    client = Redis.from_url(settings.redis_url.get_secret_value())
    try:
        await client.ping()
        yield client
    finally:
        await client.aclose()
