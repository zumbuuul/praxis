import asyncio
import logging
from uuid import uuid4

from neo4j.exceptions import DriverError, Neo4jError
from pydantic import ValidationError
from redis.exceptions import ConnectionError as RedisConnectionError
from redis.exceptions import RedisError, ResponseError
from redis.exceptions import TimeoutError as RedisTimeoutError

from databases.NEO4JCONNECT import Neo4jSettings, connect_neo4j
from databases.REDISCONNECT import RedisSettings, connect_redis
from databases.neo4j.patients import PatientRepository
from databases.redis.reports import ReportRepository
from models.report import ReportMessage
from services.report_files import ReportFiles
from services.report_pdf import render_patient_report
from settings import ReportFileSettings

logger = logging.getLogger(__name__)


async def process_message(
    reports: ReportRepository,
    patients: PatientRepository,
    files: ReportFiles,
    message_id: str,
    fields: dict[str, str],
) -> None:
    try:
        message = ReportMessage.model_validate(fields)
    except ValidationError:
        logger.warning("Discarding a malformed report message.")
        await reports.discard(message_id)
        return

    job = await reports.claim(message)
    if job is None:
        await reports.discard(message_id)
        return
    assert job.run_id is not None

    target = files.path(job.id, job.run_id)
    try:
        patient = await patients.get(job.patient_id)
        if patient is not None:
            await asyncio.to_thread(render_patient_report, patient, requested_at=job.created_at, destination=target)
    except Exception as error:
        await asyncio.to_thread(files.remove, target)
        logger.warning("Report %s failed (%s).", job.id, type(error).__name__)
        await reports.settle(message_id, job, "Izveštaj nije generisan. Pokušajte ponovo.")
        return

    if patient is None:
        await reports.settle(message_id, job, "Karton pacijenta nije pronađen.")
        return

    if await reports.settle(message_id, job):
        await asyncio.to_thread(files.prune, job.id, keep=target)
        logger.info("Report %s is ready.", job.id)
    else:
        await asyncio.to_thread(files.remove, target)


async def consume(
    reports: ReportRepository, patients: PatientRepository, files: ReportFiles, claim_idle_ms: int,
) -> None:
    consumer = f"pdf-{uuid4()}"
    cursor = "0-0"
    logger.info("PDF worker is waiting for jobs (%s).", consumer)
    while True:
        try:
            cursor, messages = await reports.reclaim(consumer, claim_idle_ms, cursor)
            for message_id, fields in messages or await reports.read_next(consumer):
                await process_message(reports, patients, files, message_id, fields)
        except (RedisConnectionError, RedisTimeoutError) as error:
            logger.warning("Redis temporarily unavailable (%s).", type(error).__name__)
            await asyncio.sleep(2)
        except ResponseError as error:
            if not str(error).startswith("NOGROUP"):
                raise
            await reports.ensure_group()
            cursor = "0-0"


async def run() -> None:
    redis_settings = RedisSettings()
    neo4j_settings = Neo4jSettings()
    files = ReportFiles(ReportFileSettings())
    files.directory.mkdir(parents=True, mode=0o700, exist_ok=True)

    async with connect_redis(redis_settings) as redis, connect_neo4j(neo4j_settings) as neo4j:
        reports = ReportRepository(redis, redis_settings.redis_reports_prefix)
        patients = PatientRepository(neo4j, neo4j_settings.neo4j_database)
        await reports.ensure_group()
        await consume(reports, patients, files, redis_settings.redis_reports_claim_idle_ms)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    try:
        asyncio.run(run())
    except KeyboardInterrupt:
        pass
    except (RedisError, DriverError, Neo4jError, OSError, ValueError) as error:
        logger.error("PDF worker stopped (%s). Check Redis, Neo4j and the report directory.", type(error).__name__)
        raise SystemExit(1) from None
