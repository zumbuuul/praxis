from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


ReportStatus = Literal["queued", "processing", "ready", "failed"]


class ReportJob(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)

    id: UUID
    status: ReportStatus
    created_at: datetime
    updated_at: datetime
    error: str | None = None


class ReportRecord(ReportJob):
    patient_id: UUID
    attempt_id: UUID
    run_id: UUID | None = None


class ReportMessage(BaseModel):
    job_id: UUID
    patient_id: UUID
    attempt_id: UUID
