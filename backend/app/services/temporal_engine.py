from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone


@dataclass
class NormalizedTimestamp:
    raw: str
    utc_dt: datetime | None
    precision: str  # "second" | "minute" | "hour" | "day" | "relative" | "unknown"
    offset_applied_sec: int = 0


_FORMATS: list[tuple[str, str]] = [
    ("%Y-%m-%dT%H:%M:%SZ", "second"),
    ("%Y-%m-%d %H:%M:%S UTC", "second"),
    ("%Y-%m-%d %H:%M:%S", "second"),
    ("%Y-%m-%d %H:%M UTC", "minute"),
    ("%Y-%m-%d %H:%M", "minute"),
    ("%Y-%m-%d %H UTC", "hour"),
    ("%Y-%m-%d", "day"),
]


def normalize_timestamp(raw: str, clock_offset_seconds: int = 0) -> NormalizedTimestamp:
    """Parse raw timestamp to UTC, preserve precision, and apply known clock offset."""
    cleaned = (raw or "").strip()
    if not cleaned:
        return NormalizedTimestamp(raw=raw, utc_dt=None, precision="unknown")

    # Relative video offsets like "12.5s" or "02:14 - 02:19 UTC"
    if re.match(r"^\d+(\.\d+)?s(\s*-\s*\d+(\.\d+)?s)?$", cleaned):
        return NormalizedTimestamp(
            raw=cleaned, utc_dt=None, precision="relative", offset_applied_sec=clock_offset_seconds
        )

    for fmt, precision in _FORMATS:
        try:
            dt = datetime.strptime(cleaned, fmt).replace(tzinfo=timezone.utc)
            if clock_offset_seconds:
                dt = dt + timedelta(seconds=clock_offset_seconds)
            return NormalizedTimestamp(
                raw=cleaned,
                utc_dt=dt,
                precision=precision,
                offset_applied_sec=clock_offset_seconds,
            )
        except ValueError:
            continue

    return NormalizedTimestamp(raw=cleaned, utc_dt=None, precision="unknown")


def compare_temporal_events(
    a: NormalizedTimestamp,
    b: NormalizedTimestamp,
    tolerance_seconds: int = 120,
) -> dict:
    """Compare two normalized timestamps; a time difference alone never proves contradiction."""
    if a.utc_dt is None or b.utc_dt is None:
        return {
            "relation": "insufficient_precision",
            "delta_seconds": None,
            "precision_a": a.precision,
            "precision_b": b.precision,
            "note": "One or both timestamps lack absolute UTC precision; cannot compare directly.",
        }

    delta = abs((a.utc_dt - b.utc_dt).total_seconds())
    if delta <= tolerance_seconds:
        relation = "aligned_within_tolerance"
        note = f"Events fall within {tolerance_seconds}s tolerance (delta {int(delta)}s)."
    else:
        # Never treat a timestamp difference alone as proof of contradiction
        relation = "offset_or_sequence_difference"
        note = (
            f"Observed {int(delta)}s difference; may reflect sequence, travel time, "
            "or uncalibrated clock offset—requires corroboration."
        )

    return {
        "relation": relation,
        "delta_seconds": int(delta),
        "precision_a": a.precision,
        "precision_b": b.precision,
        "note": note,
    }
