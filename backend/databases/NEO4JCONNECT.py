from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from neo4j import AsyncDriver, AsyncGraphDatabase
from neo4j.exceptions import ServiceUnavailable, SessionExpired, TransientError
from pydantic import AliasChoices, Field, SecretStr

from databases.neo4j.patients import PatientRepository
from settings import DatabaseSettings


class Neo4jSettings(DatabaseSettings):
    neo4j_uri: str = Field(
        validation_alias=AliasChoices("NEO4J_URI", "NEO4J_CONNECTION_URI"),
    )
    neo4j_username: str
    neo4j_password: SecretStr
    neo4j_database: str | None = None


@asynccontextmanager
async def connect_neo4j(settings: Neo4jSettings) -> AsyncIterator[AsyncDriver]:
    auth = (settings.neo4j_username, settings.neo4j_password.get_secret_value())
    async with AsyncGraphDatabase.driver(settings.neo4j_uri, auth=auth) as driver:
        await driver.verify_connectivity()
        yield driver


@asynccontextmanager
async def neo4j_lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = Neo4jSettings()
    async with connect_neo4j(settings) as driver:
        repository = PatientRepository(driver, settings.neo4j_database)
        await repository.initialize()
        app.state.patient_repository = repository
        try:
            yield
        finally:
            del app.state.patient_repository


async def _neo4j_unavailable(_request: Request, _error: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": "Baza pacijenata trenutno nije dostupna."},
    )


def register_neo4j_exception_handlers(app: FastAPI) -> None:
    for error in (ServiceUnavailable, SessionExpired, TransientError):
        app.add_exception_handler(error, _neo4j_unavailable)
