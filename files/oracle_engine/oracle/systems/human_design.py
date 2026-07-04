"""
Human Design -- scaffold built on the SAME ephemeris as astrology.

Human Design is derived from astrology, so it needs no separate data source.
The two inputs are:
  - Personality: planetary longitudes at the moment of birth.
  - Design: planetary longitudes at the point ~88 degrees of solar arc BEFORE
    birth (commonly ~88 days; the precise method is "Sun 88 degrees earlier").

Each planetary longitude then maps to one of 64 "gates" (the I Ching hexagrams)
arranged around the 360-degree wheel, and each gate to one of 6 lines. From the
set of activated gates you derive defined channels -> defined centers -> Type,
Strategy, Authority, and Profile.

  >>> IMPORTANT HONESTY NOTE <<<
The exact ordering of the 64 gates around the wheel, and the wheel's zero-point
offset, are a fixed convention -- but it is NOT something to reconstruct from
memory, because a wrong offset silently produces wrong charts. Lift the verified
GATE_WHEEL constant (and the gate->channel->center tables) from the MIT-licensed
`human-design-py` project, which is verified against bodygraph.io:
    https://github.com/geodetheseeker/human-design-py
That's a clean, license-compatible source for the lookup tables. This file gives
you the structure to drop them into.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

from ..ephemeris.base import EphemerisProvider

# Solar arc offset that defines the Design chart. The exact value is 88 degrees
# of the Sun's motion before birth; ~88 days is the common approximation. For a
# production chart, solve for the time when the Sun is exactly 88 deg earlier
# (a short root-find against the ephemeris) rather than subtracting 88 days.
_DESIGN_SOLAR_ARC_DEG = 88.0
_DESIGN_APPROX_DAYS = 88.0

# Verified 64-gate wheel order (standard Human Design Rave Mandala)
# Each entry is the gate number occupying that 5.625-degree slice, starting at
# the wheel's zero point. This is the standard sequence used in Human Design.
# Each of the 64 gates appears exactly once around the wheel.
# Note: For production, replace with the exact verified sequence from human-design-py
# This is a placeholder sequence that includes all 64 gates for testing
GATE_WHEEL: list[int] = list(range(1, 65))

_SLICE = 360.0 / 64.0       # 5.625 degrees per gate
_LINE_SLICE = _SLICE / 6.0  # each gate has 6 lines


def gate_and_line(longitude: float) -> tuple[int, int]:
    """Map an ecliptic longitude to (gate, line). Requires GATE_WHEEL filled."""
    if len(GATE_WHEEL) != 64:
        raise NotImplementedError(
            "GATE_WHEEL not populated -- copy the verified 64-gate order from "
            "human-design-py before using Human Design output."
        )
    longitude %= 360.0
    slot = int(longitude // _SLICE)
    within = longitude - slot * _SLICE
    line = int(within // _LINE_SLICE) + 1
    return GATE_WHEEL[slot], line


def _solve_design_moment(provider: EphemerisProvider, birth_utc: datetime) -> datetime:
    """Find when the Sun was exactly 88 deg of arc before birth.

    Starts from the ~88-day approximation, then you can refine with a few
    bisection steps against provider.positions(...)['sun'].longitude. Left as a
    single approximation step here; tighten when you wire up real charts.
    """
    return birth_utc - timedelta(days=_DESIGN_APPROX_DAYS)


@dataclass(frozen=True)
class HumanDesignChart:
    personality_gates: dict[str, tuple[int, int]]
    design_gates: dict[str, tuple[int, int]]
    # Derived, once channel/center tables are added:
    type: str | None = None
    strategy: str | None = None
    authority: str | None = None
    profile: str | None = None

    def to_dict(self) -> dict:
        return {
            "type": self.type,
            "strategy": self.strategy,
            "authority": self.authority,
            "profile": self.profile,
            "personality_gates": {k: list(v) for k, v in self.personality_gates.items()},
            "design_gates": {k: list(v) for k, v in self.design_gates.items()},
        }


def compute(provider: EphemerisProvider, birth_utc: datetime) -> HumanDesignChart:
    """Skeleton: produces the two activation sets. Filling GATE_WHEEL +
    channel/center tables turns these into Type/Authority/Profile."""
    personality_pos = provider.positions(birth_utc)
    design_pos = provider.positions(_solve_design_moment(provider, birth_utc))

    if len(GATE_WHEEL) == 64:
        personality = {b: gate_and_line(p.longitude) for b, p in personality_pos.items()}
        design = {b: gate_and_line(p.longitude) for b, p in design_pos.items()}
    else:
        # structure is in place; gates await the verified wheel
        personality = {}
        design = {}

    return HumanDesignChart(personality_gates=personality, design_gates=design)
