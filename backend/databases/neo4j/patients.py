from uuid import UUID, uuid4

from neo4j import AsyncDriver, EagerResult, RoutingControl

from models.patient import Patient, PatientDetails

_PATIENT_ID_CONSTRAINT = """
CREATE CONSTRAINT patient_id_unique IF NOT EXISTS
FOR (p:Patient) REQUIRE p.id IS UNIQUE
"""

_RETURN_PATIENT = """
RETURN p {
    .id, .firstName, .lastName, .sex,
    dateOfBirth: toString(p.dateOfBirth),
    phone: coalesce(p.phone, '')
} AS patient
"""

_SET_PATIENT_DETAILS = """
SET p.firstName = $firstName,
    p.lastName = $lastName,
    p.dateOfBirth = date($dateOfBirth),
    p.sex = $sex,
    p.phone = $phone
"""


class PatientRepository:
    def __init__(self, driver: AsyncDriver, database: str | None):
        self.driver = driver
        self.database = database

    async def initialize(self) -> None:
        await self._execute_query(_PATIENT_ID_CONSTRAINT)

    async def _execute_query(
        self,
        query: str,
        *,
        routing: RoutingControl = RoutingControl.WRITE,
        **parameters: str,
    ) -> EagerResult:
        return await self.driver.execute_query(
            query,
            parameters_=parameters,
            database_=self.database,
            routing_=routing,
        )

    async def list(self) -> list[Patient]:
        result = await self._execute_query(
            "MATCH (p:Patient) " + _RETURN_PATIENT
            + "ORDER BY toLower(patient.lastName), toLower(patient.firstName), patient.id",
            routing=RoutingControl.READ,
        )
        return [Patient.model_validate(record["patient"]) for record in result.records]

    async def get(self, patient_id: UUID) -> Patient | None:
        result = await self._execute_query(
            "MATCH (p:Patient {id: $id}) " + _RETURN_PATIENT,
            id=str(patient_id),
            routing=RoutingControl.READ,
        )
        return Patient.model_validate(result.records[0]["patient"]) if result.records else None

    async def create(self, details: PatientDetails) -> Patient:
        result = await self._execute_query(
            "CREATE (p:Patient {id: $id}) " + _SET_PATIENT_DETAILS + _RETURN_PATIENT,
            id=str(uuid4()),
            **details.model_dump(by_alias=True, mode="json"),
        )
        return Patient.model_validate(result.records[0]["patient"])

    async def update(self, patient_id: UUID, details: PatientDetails) -> Patient | None:
        result = await self._execute_query(
            "MATCH (p:Patient {id: $id}) " + _SET_PATIENT_DETAILS + _RETURN_PATIENT,
            id=str(patient_id),
            **details.model_dump(by_alias=True, mode="json"),
        )
        return Patient.model_validate(result.records[0]["patient"]) if result.records else None

    async def delete(self, patient_id: UUID) -> bool:
        result = await self._execute_query(
            "MATCH (p:Patient {id: $id}) DETACH DELETE p",
            id=str(patient_id),
        )
        return result.summary.counters.nodes_deleted > 0
