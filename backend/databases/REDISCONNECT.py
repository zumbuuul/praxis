import logging
from collections.abc import AsyncIterator
from contextlib import AsyncExitStack, asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.responses import JSONResponse
from pydantic import Field, SecretStr
from redis.asyncio import Redis
from redis.exceptions import RedisError

from databases.redis.reports import ReportRepository
from settings import DatabaseSettings

logger = logging.getLogger(__name__)
_UNAVAILABLE = "Red za izradu izveštaja trenutno nije dostupan."


class RedisSettings(DatabaseSettings):
    redis_url: SecretStr
    redis_port: int = Field(default=6379, ge=1, le=65535)
    redis_username: str | None = None
    redis_password: SecretStr | None = None
    redis_ssl: bool = False
    redis_reports_prefix: str = Field(default="praxis:{reports}", min_length=1)
    redis_reports_claim_idle_ms: int = Field(default=30_000, ge=1_000)


@asynccontextmanager
async def connect_redis(settings: RedisSettings, *, verify: bool = True) -> AsyncIterator[Redis]:
    address = settings.redis_url.get_secret_value()
    options = {"decode_responses": True, "socket_connect_timeout": 5, "socket_timeout": 8}
    if "://" in address:
        client = Redis.from_url(address, **options)
    else:
        password = settings.redis_password
        client = Redis(
            host=address,
            port=settings.redis_port,
            username=settings.redis_username,
            password=password.get_secret_value() if password is not None else None,
            ssl=settings.redis_ssl,
            **options,
        )
    try:
        if verify:
            await client.ping()
        yield client
    finally:
        await client.aclose()


@asynccontextmanager
async def redis_lifespan(app: FastAPI) -> AsyncIterator[None]:
    async with AsyncExitStack() as stack:
        try:
            settings = RedisSettings()
            client = await stack.enter_async_context(connect_redis(settings, verify=False))
        except ValueError:
            logger.warning("Redis configuration for reports is missing or invalid.")
            yield
            return

        app.state.report_repository = ReportRepository(client, settings.redis_reports_prefix)
        try:
            yield
        finally:
            del app.state.report_repository


def get_report_repository(request: Request) -> ReportRepository:
    repository = getattr(request.app.state, "report_repository", None)
    if repository is None:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, _UNAVAILABLE)
    return repository


async def _redis_unavailable(_request: Request, _error: Exception) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content={"detail": _UNAVAILABLE})


REDIS_EXCEPTION_HANDLERS = {RedisError: _redis_unavailable}
