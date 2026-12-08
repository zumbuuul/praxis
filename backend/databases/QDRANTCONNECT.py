from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from pydantic import SecretStr
from qdrant_client import AsyncQdrantClient

from settings import DatabaseSettings


class QdrantSettings(DatabaseSettings):
    qdrant_url: str
    qdrant_api_key: SecretStr


@asynccontextmanager
async def connect_qdrant(settings: QdrantSettings) -> AsyncIterator[AsyncQdrantClient]:
    client = AsyncQdrantClient(
        url=settings.qdrant_url,
        api_key=settings.qdrant_api_key.get_secret_value(),
    )
    try:
        await client.get_collections()
        yield client
    finally:
        await client.close()
