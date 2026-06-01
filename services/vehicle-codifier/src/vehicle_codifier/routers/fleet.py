"""Fleet read endpoints."""

from fastapi import APIRouter, HTTPException

from vehicle_codifier.models import AmisCandidate, VehicleRow
from vehicle_codifier.storage import storage

router = APIRouter()


@router.get("/fleet", response_model=list[VehicleRow])
def get_fleet() -> list[VehicleRow]:
    return storage.fleet()


@router.get("/fleet/{row_idx}/candidates", response_model=list[AmisCandidate])
def get_candidates(row_idx: int) -> list[AmisCandidate]:
    candidates = storage.candidates_for(row_idx)
    if candidates is None:
        raise HTTPException(status_code=404, detail=f"row_idx={row_idx} not found")
    return [AmisCandidate(**c) for c in candidates]


@router.post("/fleet/reset")
def reset_fleet() -> dict[str, str]:
    storage.reset()
    return {"status": "reset"}
