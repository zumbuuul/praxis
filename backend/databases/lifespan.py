from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from databases.NEO4JCONNECT import neo4j_lifespan
from databases.REDISCONNECT import redis_lifespan

# ovde bi trebalo da se doda i qdrant kad se odrade rute za njega u /controllers
@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    async with neo4j_lifespan(app), redis_lifespan(app):
        yield
