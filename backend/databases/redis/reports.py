from datetime import UTC, datetime
from uuid import UUID, uuid4

from redis.asyncio import Redis
from redis.asyncio.client import Pipeline
from redis.exceptions import ResponseError

from models.report import ReportMessage, ReportRecord


class ReportNotFound(Exception):
    pass


class ReportConflict(Exception):
    pass


class ReportRepository:
    group = "report-workers"

    def __init__(self, client: Redis, prefix: str):
        self.client = client
        self.prefix = prefix
        self.stream = f"{prefix}:stream"

    def _job_key(self, job_id: UUID | str) -> str:
        return f"{self.prefix}:job:{job_id}"

    def _patient_key(self, patient_id: UUID) -> str:
        return f"{self.prefix}:patient:{patient_id}"

    @staticmethod
    def _parse(fields: dict[str, str]) -> ReportRecord | None:
        if not fields:
            return None
        return ReportRecord.model_validate({
            **fields,
            "error": fields.get("error") or None,
            "run_id": fields.get("run_id") or None,
        })

    @classmethod
    def _require(cls, fields: dict[str, str], patient_id: UUID) -> ReportRecord:
        record = cls._parse(fields)
        if record is None or record.patient_id != patient_id:
            raise ReportNotFound
        return record

    def _write(self, pipe: Pipeline, record: ReportRecord) -> None:
        fields = record.model_dump(mode="json")
        pipe.hset(self._job_key(record.id), mapping={
            field: "" if value is None else value for field, value in fields.items()
        })

    def _enqueue(self, pipe: Pipeline, record: ReportRecord) -> None:
        message = ReportMessage(job_id=record.id, patient_id=record.patient_id, attempt_id=record.attempt_id)
        self._write(pipe, record)
        pipe.xadd(self.stream, message.model_dump(mode="json"))

    async def create(self, patient_id: UUID) -> ReportRecord:
        now = datetime.now(UTC)
        record = ReportRecord(
            id=uuid4(), patient_id=patient_id, attempt_id=uuid4(),
            status="queued", created_at=now, updated_at=now,
        )
        async with self.client.pipeline(transaction=True) as pipe:
            self._enqueue(pipe, record)
            pipe.zadd(self._patient_key(patient_id), {str(record.id): now.timestamp()})
            await pipe.execute()
        return record

    async def list(self, patient_id: UUID) -> list[ReportRecord]:
        ids = await self.client.zrevrange(self._patient_key(patient_id), 0, -1)
        async with self.client.pipeline(transaction=False) as pipe:
            for job_id in ids:
                pipe.hgetall(self._job_key(job_id))
            hashes = await pipe.execute()
        return [
            record for fields in hashes
            if (record := self._parse(fields)) is not None and record.patient_id == patient_id
        ]

    async def get(self, patient_id: UUID, job_id: UUID) -> ReportRecord:
        return self._require(await self.client.hgetall(self._job_key(job_id)), patient_id)

    async def retry(self, patient_id: UUID, job_id: UUID) -> ReportRecord:
        key = self._job_key(job_id)

        async def requeue(pipe: Pipeline) -> ReportRecord:
            record = self._require(await pipe.hgetall(key), patient_id)
            if record.status != "failed":
                raise ReportConflict("Ponoviti se mogu samo neuspešni izvozi.")
            queued = record.model_copy(update={
                "status": "queued", "updated_at": datetime.now(UTC),
                "attempt_id": uuid4(), "run_id": None, "error": None,
            })
            pipe.multi()
            self._enqueue(pipe, queued)
            return queued

        return await self.client.transaction(requeue, key, value_from_callable=True)

    async def delete(self, patient_id: UUID, job_id: UUID) -> None:
        key = self._job_key(job_id)

        async def remove(pipe: Pipeline) -> None:
            record = self._require(await pipe.hgetall(key), patient_id)
            if record.status in ("queued", "processing"):
                raise ReportConflict("Izvoz se može obrisati kada se obrada završi.")
            pipe.multi()
            pipe.delete(key)
            pipe.zrem(self._patient_key(patient_id), str(job_id))

        await self.client.transaction(remove, key)

    async def ensure_group(self) -> None:
        try:
            await self.client.xgroup_create(self.stream, self.group, id="0-0", mkstream=True)
        except ResponseError as error:
            if not str(error).startswith("BUSYGROUP"):
                raise

    async def read_next(self, consumer: str) -> list[tuple[str, dict[str, str]]]:
        streams = await self.client.xreadgroup(self.group, consumer, {self.stream: ">"}, count=1, block=2_000)
        return streams[0][1] if streams else []

    async def reclaim(self, consumer: str, idle_ms: int, cursor: str) -> tuple[str, list[tuple[str, dict[str, str]]]]:
        result = await self.client.xautoclaim(self.stream, self.group, consumer, idle_ms, cursor, count=1)
        return result[0], result[1]

    async def claim(self, message: ReportMessage) -> ReportRecord | None:
        key = self._job_key(message.job_id)

        async def start(pipe: Pipeline) -> ReportRecord | None:
            record = self._parse(await pipe.hgetall(key))
            if (record is None or record.patient_id != message.patient_id
                    or record.attempt_id != message.attempt_id or record.status not in ("queued", "processing")):
                return None
            processing = record.model_copy(update={
                "status": "processing", "updated_at": datetime.now(UTC), "run_id": uuid4(),
            })
            pipe.multi()
            self._write(pipe, processing)
            return processing

        return await self.client.transaction(start, key, value_from_callable=True)

    async def settle(self, message_id: str, claim: ReportRecord, error: str | None = None) -> bool:
        key = self._job_key(claim.id)

        async def finish(pipe: Pipeline) -> bool:
            record = self._parse(await pipe.hgetall(key))
            if (record is None or record.status != "processing" or record.attempt_id != claim.attempt_id
                    or record.run_id != claim.run_id):
                return False
            finished = record.model_copy(update={
                "status": "failed" if error else "ready", "updated_at": datetime.now(UTC), "error": error,
            })
            pipe.multi()
            self._write(pipe, finished)
            self._acknowledge(pipe, message_id)
            return True

        return await self.client.transaction(finish, key, value_from_callable=True)

    def _acknowledge(self, pipe: Pipeline, message_id: str) -> None:
        pipe.xack(self.stream, self.group, message_id)
        pipe.xdel(self.stream, message_id)

    async def discard(self, message_id: str) -> None:
        async with self.client.pipeline(transaction=True) as pipe:
            self._acknowledge(pipe, message_id)
            await pipe.execute()
