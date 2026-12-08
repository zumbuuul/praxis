from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator
from pydantic.alias_generators import to_camel

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Phone = Annotated[str, StringConstraints(strip_whitespace=True, max_length=64)]


class PatientDetails(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, extra="forbid")

    first_name: Name
    last_name: Name
    date_of_birth: date
    sex: Literal["male", "female", "nonbinary"]
    phone: Phone = ""

    @field_validator("date_of_birth")
    @classmethod
    def birth_date_is_not_in_the_future(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("Datum rođenja može biti najkasnije današnji.")
        return value


class Patient(PatientDetails):
    id: UUID
