"""Utility functions for vehicle corrections."""

import hashlib
import json
from typing import Any


def hash_input(input_dict: dict[str, Any]) -> str:
    """Return a deterministic SHA256 hash of the input dict (sorted JSON)."""
    normalized = {
        "description": input_dict.get("description"),
        "year": input_dict.get("year"),
        "marca": input_dict.get("marca"),
        "submarca": input_dict.get("submarca"),
        "tipveh": input_dict.get("tipveh"),
    }
    json_str = json.dumps(normalized, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(json_str.encode("utf-8")).hexdigest()


def hash_input_for_batch_item(item: Any) -> str:
    """Compute a stable correction key for a batch item."""
    return hash_input(
        {
            "description": getattr(item, "descveh", None) or getattr(item, "description", None),
            "year": item.year,
            "marca": item.marca,
            "submarca": getattr(item, "submarca", None),
            "tipveh": getattr(item, "tipveh", None),
        }
    )
