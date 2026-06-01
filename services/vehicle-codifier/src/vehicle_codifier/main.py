"""Vehicle codifier service — minimal extract.

Wires the fleet, candidates, and corrections routers behind a small FastAPI
app. State lives in-memory; restarting the container resets the fixture.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from vehicle_codifier.routers import corrections, fleet
from vehicle_codifier.storage import storage

app = FastAPI(title="vehicle-codifier", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _seed() -> None:
    storage.load_fixture()


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(fleet.router, prefix="/v2", tags=["fleet"])
app.include_router(corrections.router, prefix="/v2", tags=["corrections"])
