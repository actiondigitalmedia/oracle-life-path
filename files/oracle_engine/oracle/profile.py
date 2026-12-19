"""
Profile orchestrator -- compose every system into one structured profile.

This is what your API/web layer calls. It runs the deterministic systems, builds
a compact dict, and that dict is what you hand to the interpretation layer.

Time handling: astrology/Human Design need the birth moment in UTC. Here we take
a naive local datetime plus a UTC offset (hours) for simplicity. In production,
derive the offset from the birth coordinates with `timezonefinder` + `zoneinfo`
so DST and historical zone changes are correct.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from .ephemeris.base import EphemerisProvider
from .ephemeris.skyfield_provider import SkyfieldProvider
from .systems import numerology, astrology, human_design, divination, cultural_zodiacs


@dataclass
class BirthData:
    full_name: str
    local_birth: datetime          # naive local wall-clock at birth
    utc_offset_hours: float        # e.g. -6.0 for US Central (no DST handling here)
    latitude: float | None = None  # needed later for house cusps
    longitude: float | None = None

    def to_utc(self) -> datetime:
        return (self.local_birth - timedelta(hours=self.utc_offset_hours)
                ).replace(tzinfo=timezone.utc)


def build_profile(
    birth: BirthData,
    *,
    provider: EphemerisProvider | None = None,
    tarot_seed: int | None = None,
) -> dict:
    provider = provider or SkyfieldProvider()
    birth_utc = birth.to_utc()

    # deterministic systems
    num = numerology.compute(birth.full_name, birth.local_birth.date())
    natal = astrology.compute(provider.positions(birth_utc))
    hd = human_design.compute(provider, birth_utc)
    cards = divination.draw_tarot(3, seed=tarot_seed)
    cultural = cultural_zodiacs.compute_all(birth.local_birth.date())

    return {
        "name": birth.full_name,
        "numerology": num.to_dict(),
        "astrology": natal.to_dict(),
        "human_design": hd.to_dict(),
        "cultural_zodiacs": cultural,
        "tarot": [
            {"card": c.name, "orientation": "reversed" if c.drawn_reversed else "upright",
             "meaning": c.meaning}
            for c in cards
        ],
        # doshas come from a questionnaire, so they're added separately once the
        # person completes the quiz: profile["doshas"] = doshas.score(answers).to_dict()
    }
