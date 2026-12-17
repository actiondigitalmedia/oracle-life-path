"""
Astrology -- natal placements + aspects, computed from ephemeris longitudes.

What's implemented (all pure math on the longitudes the ephemeris gives us):
  - sign + degree for each body
  - retrograde flags (from the provider)
  - major aspects between bodies (conjunction/sextile/square/trine/opposition)
  - precise ayanamsha calculation for sidereal (Vedic) astrology

What's intentionally left as a TODO:
  - House cusps (Placidus, Whole Sign, etc). Whole Sign is trivial once you have
    the Ascendant. The Ascendant itself needs sidereal time + the birth latitude,
    which is a bit of spherical trig. If you'd rather not implement house systems
    yourself, this is the main reason people buy the Swiss Ephemeris license
    (swe.houses(...) returns all 23 systems for you). Decide per your roadmap.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

from ..ephemeris.base import BodyPosition

SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
]

# aspect name -> (exact angle, orb allowed in degrees)
_ASPECTS = {
    "conjunction": (0.0, 8.0),
    "sextile": (60.0, 4.0),
    "square": (90.0, 6.0),
    "trine": (120.0, 6.0),
    "opposition": (180.0, 8.0),
}


def calculate_ayanamsha(date: datetime, ayanamsha_type: str = "lahiri") -> float:
    """
    Calculate precise ayanamsha (offset between tropical and sidereal zodiacs)
    for a given date and ayanamsha system.
    
    The ayanamsha changes over time due to precession of the equinoxes.
    This uses the standard astronomical formula for precession.
    
    Args:
        date: The date for which to calculate ayanamsha
        ayanamsha_type: The ayanamsha system to use
            - lahiri: Chitrapaksha (most common, based on Spica)
            - raman: Raman ayanamsha
            - fagan-bradley: Fagan-Bradley (also known as Western sidereal)
    
    Returns:
        Ayanamsha value in degrees
    """
    # Handle timezone-aware datetimes by converting to naive for calculation
    if date.tzinfo is not None:
        date = date.replace(tzinfo=None)
    
    # J2000.0 epoch (January 1, 2000, 12:00 TT)
    j2000 = datetime(2000, 1, 1, 12, 0)
    
    # Calculate years since J2000.0
    years_since_j2000 = (date - j2000).total_seconds() / (365.25 * 24 * 3600)
    
    # Base ayanamsha values at J2000.0 epoch (in degrees)
    # These are the standard reference values used in Vedic astrology
    base_ayanamshas = {
        "lahiri": 23.85,      # Chitrapaksha (most widely used)
        "raman": 22.36,       # Raman ayanamsha
        "fagan-bradley": 24.05, # Fagan-Bradley (Western sidereal)
    }
    
    base = base_ayanamshas.get(ayanamsha_type, 23.85)
    
    # Precession rate: approximately 50.29 arcseconds per year
    # = 0.01396 degrees per year
    # The ayanamsha increases over time as the vernal point precesses westward
    precession_rate = 0.01396  # degrees per year
    
    # Calculate ayanamsha for the given date
    ayanamsha = base + (precession_rate * years_since_j2000)
    
    # Normalize to 0-360 range
    ayanamsha = ayanamsha % 360.0
    
    return round(ayanamsha, 4)


def sign_of(longitude: float) -> tuple[str, float]:
    longitude %= 360.0
    idx = int(longitude // 30) % 12
    return SIGNS[idx], round(longitude % 30, 2)


@dataclass(frozen=True)
class Placement:
    body: str
    sign: str
    degree: float
    longitude: float
    retrograde: bool


@dataclass(frozen=True)
class Aspect:
    body_a: str
    body_b: str
    kind: str
    orb: float  # how far from exact, degrees


@dataclass(frozen=True)
class NatalChart:
    placements: list[Placement]
    aspects: list[Aspect] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "placements": [
                {"body": p.body, "sign": p.sign, "degree": p.degree,
                 "retrograde": p.retrograde}
                for p in self.placements
            ],
            "aspects": [
                {"a": a.body_a, "b": a.body_b, "kind": a.kind, "orb": round(a.orb, 2)}
                for a in self.aspects
            ],
        }


def _angle(a: float, b: float) -> float:
    d = abs(a - b) % 360.0
    return min(d, 360.0 - d)


def aspect_between(lon_a: float, lon_b: float) -> tuple[str, float] | None:
    """Major aspect between two ecliptic longitudes, or None.

    Returns (kind, orb_degrees) using the same orbs as the natal chart.
    """
    sep = _angle(lon_a, lon_b)
    for kind, (exact, orb) in _ASPECTS.items():
        delta = abs(sep - exact)
        if delta <= orb:
            return kind, round(delta, 2)
    return None


def compute(positions: dict[str, BodyPosition]) -> NatalChart:
    placements = []
    for name, pos in positions.items():
        sign, deg = sign_of(pos.longitude)
        placements.append(Placement(name, sign, deg, pos.longitude, pos.retrograde))

    aspects = []
    names = list(positions)
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a, b = names[i], names[j]
            sep = _angle(positions[a].longitude, positions[b].longitude)
            for kind, (exact, orb) in _ASPECTS.items():
                if abs(sep - exact) <= orb:
                    aspects.append(Aspect(a, b, kind, abs(sep - exact)))
                    break

    return NatalChart(placements=placements, aspects=aspects)
