from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from databases.neo4j.patients import PatientRepository
from models.patient import Patient, PatientDetails

router = APIRouter(prefix="/api/patients", tags=["patients"])


def get_repository(request: Request) -> PatientRepository:
    return request.app.state.patient_repository


Repository = Annotated[PatientRepository, Depends(get_repository)]


def patient_not_found() -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, "Karton pacijenta nije pronađen.")


@router.get("")
async def list_patients(repository: Repository) -> list[Patient]:
    return await repository.list()


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_patient(details: PatientDetails, repository: Repository, response: Response) -> Patient:
    patient = await repository.create(details)
    response.headers["Location"] = f"/api/patients/{patient.id}"
    return patient


@router.get("/{patient_id}")
async def get_patient(patient_id: UUID, repository: Repository) -> Patient:
    patient = await repository.get(patient_id)
    if patient is None:
        raise patient_not_found()
    return patient


@router.put("/{patient_id}")
async def update_patient(patient_id: UUID, details: PatientDetails, repository: Repository) -> Patient:
    patient = await repository.update(patient_id, details)
    if patient is None:
        raise patient_not_found()
    return patient


@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_patient(patient_id: UUID, repository: Repository) -> Response:
    if not await repository.delete(patient_id):
        raise patient_not_found()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
