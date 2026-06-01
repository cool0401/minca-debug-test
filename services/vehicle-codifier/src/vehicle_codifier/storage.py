"""In-memory storage for the demo. State resets on restart."""

from __future__ import annotations

import json
from pathlib import Path
from threading import RLock
from typing import Any

from vehicle_codifier.models import CorrectionRecord, VehicleRow

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
FIXTURE_PATH = DATA_DIR / "fleet.json"


class _Storage:
    def __init__(self) -> None:
        self._lock = RLock()
        self._fleet: list[VehicleRow] = []
        self._corrections: list[CorrectionRecord] = []

    # ---- fleet -------------------------------------------------------------

    def load_fixture(self) -> None:
        with self._lock:
            with FIXTURE_PATH.open("r", encoding="utf-8") as fh:
                raw: list[dict[str, Any]] = json.load(fh)
            self._fleet = [VehicleRow(**row) for row in raw]

    def fleet(self) -> list[VehicleRow]:
        with self._lock:
            return [VehicleRow(**row.model_dump()) for row in self._fleet]

    def candidates_for(self, row_idx: int) -> list[dict[str, Any]] | None:
        with self._lock:
            for row in self._fleet:
                if row.row_idx == row_idx:
                    return [c.model_dump() for c in row.candidates]
            return None

    # ---- corrections -------------------------------------------------------

    def add_correction(self, record: CorrectionRecord) -> None:
        with self._lock:
            self._corrections.append(record)

    def list_corrections(self) -> list[CorrectionRecord]:
        with self._lock:
            return list(self._corrections)

    def reset(self) -> None:
        with self._lock:
            self._corrections = []
            self.load_fixture()


storage = _Storage()
