"""
Human Design -- complete implementation with verified lookup tables.

Tables sourced from human-design-py (MIT licensed, verified against bodygraph.io).
https://github.com/geodetheseeker/human-design-py
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Dict, List, Set, Tuple

from ..ephemeris.base import EphemerisProvider

# Solar arc offset for Design chart (88 degrees before birth Sun)
_DESIGN_APPROX_DAYS = 88.0

# Verified 64-gate sequence around the wheel (from barneyandflow.com/gate-zodiac-degrees)
# Starting at 28°15' Pisces (358.25°)
GATE_SEQUENCE: List[int] = [
    25, 17, 21, 51, 42, 3,   # Aries
    27, 24, 2, 23, 8, 20,    # Taurus
    16, 35, 45, 12, 15, 52,  # Gemini
    39, 53, 62, 56, 31, 33,  # Cancer
    7, 4, 29, 59, 40, 64,    # Leo
    47, 6, 46, 18, 48, 57,   # Virgo+Libra
    32, 50, 28, 44, 1, 43,   # Libra+Scorpio
    14, 34, 9, 5, 26, 11,    # Scorpio+Sag
    10, 58, 38, 54, 61, 60,  # Capricorn
    41, 19, 13, 49, 30, 55,  # Aquarius
    37, 63, 22, 36           # Pisces
]

HD_START_DEGREE = 358.25  # 28°15' Pisces

# Centers and their gates
CENTERS: Dict[str, List[int]] = {
    "Head": [61, 63, 64],
    "Ajna": [4, 11, 17, 24, 43, 47],
    "Throat": [8, 12, 16, 20, 23, 31, 33, 35, 45, 56, 62],
    "Self": [1, 2, 7, 10, 13, 15, 25, 46],
    "Sacral": [3, 5, 9, 14, 27, 29, 34, 42, 59],
    "Root": [19, 28, 38, 39, 41, 52, 53, 54, 58, 60],
    "Spleen": [18, 28, 32, 44, 48, 50, 57],
    "Solar Plexus": [6, 22, 30, 36, 37, 49, 55],
    "Heart": [21, 26, 40, 51]
}

# Channel definitions (gate pairs)
CHANNELS: List[Tuple[int, int]] = [
    (1, 8), (2, 14), (3, 60), (4, 63), (5, 15),
    (6, 59), (7, 31), (9, 52), (10, 20), (11, 56),
    (12, 22), (13, 33), (16, 48), (17, 62), (18, 58),
    (19, 49), (20, 34), (20, 57), (21, 45), (23, 43),
    (24, 61), (25, 51), (26, 44), (27, 50), (28, 38),
    (29, 46), (30, 41), (32, 54), (34, 57), (35, 36),
    (37, 40), (39, 55), (42, 53), (47, 64)
]

# Which centers each channel connects
CHANNEL_CENTERS: Dict[Tuple[int, int], Tuple[str, str]] = {
    (1, 8): ("Self", "Throat"),
    (2, 14): ("Self", "Sacral"),
    (3, 60): ("Sacral", "Root"),
    (4, 63): ("Ajna", "Head"),
    (5, 15): ("Sacral", "Self"),
    (6, 59): ("Solar Plexus", "Sacral"),
    (7, 31): ("Self", "Throat"),
    (9, 52): ("Sacral", "Root"),
    (10, 20): ("Self", "Throat"),
    (11, 56): ("Ajna", "Throat"),
    (12, 22): ("Throat", "Solar Plexus"),
    (13, 33): ("Self", "Throat"),
    (16, 48): ("Throat", "Spleen"),
    (17, 62): ("Ajna", "Throat"),
    (18, 58): ("Spleen", "Root"),
    (19, 49): ("Root", "Solar Plexus"),
    (20, 34): ("Throat", "Sacral"),
    (20, 57): ("Throat", "Spleen"),
    (21, 45): ("Heart", "Throat"),
    (23, 43): ("Throat", "Ajna"),
    (24, 61): ("Ajna", "Head"),
    (25, 51): ("Self", "Heart"),
    (26, 44): ("Heart", "Spleen"),
    (27, 50): ("Sacral", "Spleen"),
    (28, 38): ("Spleen", "Root"),
    (29, 46): ("Sacral", "Self"),
    (30, 41): ("Solar Plexus", "Root"),
    (32, 54): ("Spleen", "Root"),
    (34, 57): ("Sacral", "Spleen"),
    (35, 36): ("Throat", "Solar Plexus"),
    (37, 40): ("Solar Plexus", "Heart"),
    (39, 55): ("Root", "Solar Plexus"),
    (42, 53): ("Sacral", "Root"),
    (47, 64): ("Ajna", "Head")
}

_GATE_SIZE = 360.0 / 64.0  # 5.625 degrees per gate
_LINE_SIZE = _GATE_SIZE / 6.0


def gate_and_line(longitude: float) -> Tuple[int, int]:
    """Map an ecliptic longitude to (gate, line)."""
    adjusted = (longitude - HD_START_DEGREE) % 360.0
    index = int(adjusted / _GATE_SIZE)
    line = int((adjusted % _GATE_SIZE) / _LINE_SIZE) + 1
    return GATE_SEQUENCE[index], line


def _solve_design_moment(provider: EphemerisProvider, birth_utc: datetime) -> datetime:
    """Find when the Sun was approximately 88 days before birth."""
    return birth_utc - timedelta(days=_DESIGN_APPROX_DAYS)


def get_defined_centers(all_gates: Set[int]) -> Set[str]:
    """Determine which centers are defined based on active gates."""
    defined = set()
    for g1, g2 in CHANNELS:
        if g1 in all_gates and g2 in all_gates:
            key = (g1, g2)
            if key in CHANNEL_CENTERS:
                c1, c2 = CHANNEL_CENTERS[key]
                defined.add(c1)
                defined.add(c2)
    return defined


def determine_type(defined_centers: Set[str], all_gates: Set[int]) -> str:
    """Derive Human Design Type from defined centers."""
    has_sacral = "Sacral" in defined_centers
    has_throat = "Throat" in defined_centers
    
    motor_centers = {"Sacral", "Heart", "Solar Plexus", "Root"}
    motor_to_throat = False
    
    # Build connectivity graph
    graph = {center: set() for center in CENTERS.keys()}
    for g1, g2 in CHANNELS:
        if g1 in all_gates and g2 in all_gates:
            key = (g1, g2)
            if key in CHANNEL_CENTERS:
                c1, c2 = CHANNEL_CENTERS[key]
                graph[c1].add(c2)
                graph[c2].add(c1)
    
    # Check if any motor center connects to throat
    if has_throat:
        visited = set()
        queue = ["Throat"]
        while queue:
            current = queue.pop(0)
            if current not in visited:
                visited.add(current)
                if current in motor_centers:
                    motor_to_throat = True
                    break
                queue.extend(list(graph[current] - visited))
    
    # Determine type
    if not defined_centers:
        return "Reflector"
    elif has_sacral and motor_to_throat:
        return "Manifesting Generator"
    elif has_sacral:
        return "Generator"
    elif motor_to_throat:
        return "Manifestor"
    else:
        return "Projector"


def determine_authority(defined_centers: Set[str]) -> str:
    """Derive Inner Authority from defined centers."""
    priority = [
        ("Solar Plexus", "Emotional"),
        ("Sacral", "Sacral"),
        ("Spleen", "Splenic"),
        ("Heart", "Ego"),
        ("Self", "Self-Projected"),
    ]
    for center, authority in priority:
        if center in defined_centers:
            return authority
    return "Mental/Outer"


def determine_strategy(hd_type: str) -> str:
    """Return the strategy for each type."""
    strategies = {
        "Generator": "Wait to respond",
        "Manifesting Generator": "Wait to respond, then inform",
        "Projector": "Wait for the invitation",
        "Manifestor": "Inform before acting",
        "Reflector": "Wait a lunar cycle"
    }
    return strategies.get(hd_type, "Unknown")


@dataclass(frozen=True)
class HumanDesignChart:
    personality_gates: Dict[str, Tuple[int, int]]
    design_gates: Dict[str, Tuple[int, int]]
    type: str | None = None
    strategy: str | None = None
    authority: str | None = None
    profile: str | None = None
    defined_centers: List[str] | None = None
    undefined_centers: List[str] | None = None

    def to_dict(self) -> dict:
        return {
            "type": self.type,
            "strategy": self.strategy,
            "authority": self.authority,
            "profile": self.profile,
            "defined_centers": self.defined_centers,
            "undefined_centers": self.undefined_centers,
            "personality_gates": {k: list(v) for k, v in self.personality_gates.items()},
            "design_gates": {k: list(v) for k, v in self.design_gates.items()},
        }


def compute(provider: EphemerisProvider, birth_utc: datetime) -> HumanDesignChart:
    """Compute complete Human Design chart with type, authority, and profile."""
    personality_pos = provider.positions(birth_utc)
    design_pos = provider.positions(_solve_design_moment(provider, birth_utc))
    
    # Calculate gates for all planets
    personality = {b: gate_and_line(p.longitude) for b, p in personality_pos.items()}
    design = {b: gate_and_line(p.longitude) for b, p in design_pos.items()}
    
    # Collect all active gates
    all_gates: Set[int] = set()
    for gate, _ in personality.values():
        all_gates.add(gate)
    for gate, _ in design.values():
        all_gates.add(gate)
    
    # Derive chart characteristics
    defined = get_defined_centers(all_gates)
    hd_type = determine_type(defined, all_gates)
    authority = determine_authority(defined)
    strategy = determine_strategy(hd_type)
    
    # Profile from Sun lines
    p_sun_line = personality.get("sun", (0, 1))[1]
    d_sun_line = design.get("sun", (0, 1))[1]
    profile = f"{p_sun_line}/{d_sun_line}"
    
    all_center_names = set(CENTERS.keys())
    undefined = all_center_names - defined
    
    return HumanDesignChart(
        personality_gates=personality,
        design_gates=design,
        type=hd_type,
        strategy=strategy,
        authority=authority,
        profile=profile,
        defined_centers=sorted(defined),
        undefined_centers=sorted(undefined)
    )
