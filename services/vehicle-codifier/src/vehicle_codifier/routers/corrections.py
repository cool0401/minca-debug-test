"""Correction submission and listing."""

from fastapi import APIRouter

from vehicle_codifier.corrections.utils import hash_input
from vehicle_codifier.models import CorrectionRecord, CorrectionRequest
from vehicle_codifier.storage import storage

router = APIRouter()


@router.post("/corrections", response_model=CorrectionRecord)
def submit_correction(req: CorrectionRequest) -> CorrectionRecord:
    h = hash_input(req.input.model_dump())
    record = CorrectionRecord(
        hash=h,
        input=req.input,
        original_cvegs=req.original_cvegs,
        new_cvegs=req.new_cvegs,
    )
    storage.add_correction(record)
    return record


@router.get("/corrections", response_model=list[CorrectionRecord])
def list_corrections() -> list[CorrectionRecord]:
    return storage.list_corrections()
