"""Pydantic models exposed by the vehicle-codifier service."""

from typing import Any

from pydantic import BaseModel, Field


class ExtractedFields(BaseModel):
    """Broker-provided fields parsed from the source slip.

    These are the *left-column* inputs in the Claveteo table. They are sacred
    — they reflect what the broker actually sent us.
    """

    marca: str | None = None
    submarca: str | None = None
    modelo: str | None = None
    descveh: str | None = None
    tipveh: str | None = None
    vin: str | None = None


class AmisCandidate(BaseModel):
    cvegs: str
    descveh: str
    marca: str | None = None
    submarca: str | None = None
    modelo: int | str | None = None
    score: float | None = None
    sumabas: float | None = None


class VehicleRow(BaseModel):
    index: int
    row_idx: int
    extracted_fields: ExtractedFields
    suggested_cvegs: str | None = None
    manually_selected_cvegs: str | None = None
    decision: str = "FAIL"
    amis_status: str = "FAIL"
    original_amis_status: str | None = None
    candidates: list[AmisCandidate] = Field(default_factory=list)


class CorrectionInput(BaseModel):
    """Payload for `POST /v2/corrections`."""

    description: str
    year: int
    marca: str | None = None
    submarca: str | None = None
    tipveh: str | None = None


class CorrectionRequest(BaseModel):
    input: CorrectionInput
    original_cvegs: str
    new_cvegs: str


class CorrectionRecord(BaseModel):
    hash: str
    input: CorrectionInput
    original_cvegs: str
    new_cvegs: str

    def to_log_dict(self) -> dict[str, Any]:
        return self.model_dump()
