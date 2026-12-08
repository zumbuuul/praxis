from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from pydantic import Field, SecretStr
from redis.asyncio import Redis

from settings import DatabaseSettings


class RedisSettings(DatabaseSettings):
    redis_url: SecretStr
    redis_port: int = Field(default=6379, ge=1, le=65535)
    redis_username: str | None = None
    redis_password: SecretStr | None = None
    redis_ssl: bool = False


@asynccontextmanager
async def connect_redis(settings: RedisSettings) -> AsyncIterator[Redis]:
    address = settings.redis_url.get_secret_value()
    if "://" in address:
        client = Redis.from_url(address)
    else:
        password = settings.redis_password
        client = Redis(
            host=address,
            port=settings.redis_port,
            username=settings.redis_username,
            password=password.get_secret_value() if password is not None else None,
            ssl=settings.redis_ssl,
        )
    try:
        await client.ping()
        yield client
    finally:
        await client.aclose()
