import asyncio
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse

from controllers.patients import Repository as Patients, patient_not_found
from databases.REDISCONNECT import get_report_repository
from databases.redis.reports import ReportConflict, ReportNotFound, ReportRepository
from models.report import ReportJob
from services.report_files import ReportFiles
from settings import ReportFileSettings


async def require_patient(patient_id: UUID, patients: Patients) -> None:
    if await patients.get(patient_id) is None:
        raise patient_not_found()


router = APIRouter(
    prefix="/api/patients/{patient_id}/reports",
    tags=["reports"],
    dependencies=[Depends(require_patient)],
)
Reports = Annotated[ReportRepository, Depends(get_report_repository)]


@router.get("")
async def list_reports(patient_id: UUID, reports: Reports) -> list[ReportJob]:
    return await reports.list(patient_id)


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def create_report(patient_id: UUID, reports: Reports, response: Response) -> ReportJob:
    job = await reports.create(patient_id)
    response.headers["Location"] = f"/api/patients/{patient_id}/reports/{job.id}"
    return job


@router.get("/{job_id}")
async def get_report(patient_id: UUID, job_id: UUID, reports: Reports) -> ReportJob:
    return await reports.get(patient_id, job_id)


@router.post("/{job_id}/retry", status_code=status.HTTP_202_ACCEPTED)
async def retry_report(patient_id: UUID, job_id: UUID, reports: Reports, response: Response) -> ReportJob:
    job = await reports.retry(patient_id, job_id)
    response.headers["Location"] = f"/api/patients/{patient_id}/reports/{job.id}"
    return job


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_report(patient_id: UUID, job_id: UUID, reports: Reports) -> Response:
    await reports.delete(patient_id, job_id)
    files = ReportFiles(ReportFileSettings())
    await asyncio.to_thread(files.prune, job_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{job_id}/pdf", response_class=Response, responses={200: {"content": {"application/pdf": {}}}})
async def download_report(patient_id: UUID, job_id: UUID, reports: Reports) -> Response:
    job = await reports.get(patient_id, job_id)
    if job.status != "ready" or job.run_id is None:
        raise ReportConflict("PDF izveštaj još nije spreman.")

    files = ReportFiles(ReportFileSettings())
    path = files.path(job.id, job.run_id)
    try:
        data = await asyncio.to_thread(path.read_bytes)
    except FileNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Datoteka izveštaja nije pronađena.") from None
    except OSError:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Datoteka izveštaja trenutno nije dostupna.") from None

    return Response(content=data, media_type="application/pdf", headers={
        "Content-Disposition": 'attachment; filename="izvestaj-o-pacijentu.pdf"',
        "Cache-Control": "no-store",
    })


async def _not_found(_request: Request, _error: Exception) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_404_NOT_FOUND, content={"detail": "Izveštaj nije pronađen."})


async def _conflict(_request: Request, error: Exception) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_409_CONFLICT, content={"detail": str(error)})


REPORT_EXCEPTION_HANDLERS = {ReportNotFound: _not_found, ReportConflict: _conflict}
