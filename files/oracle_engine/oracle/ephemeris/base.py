"""
Ephemeris abstraction layer.

The whole point of this module is that NOTHING else in the engine should ever
import Skyfield (or Swiss Ephemeris) directly. Everything goes through this
interface. That means you can start on the free MIT-licensed Skyfield provider
today, and if you later buy a Swiss Ephemeris Professional license to get
built-in house systems / Vedic ayanamsha, you just write a SwissEphProvider
that implements this same interface and swap one line in your config.

Licensing reminder:
  - SkyfieldProvider  -> MIT + public-domain NASA JPL data. Safe for a closed
    source commercial product. $0.
  - SwissEphProvider  -> pyswisseph is AGPL-3.0. Using it in a closed-source
    networked app requires the one-time Swiss Ephemeris Professional license
    (CHF 750, ~$830). Don't ship closed-source on AGPL without it.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime


# The bodies every downstream system needs. Add Chiron / nodes later if wanted.
DEFAULT_BODIES = (
    "sun", "moon", "mercury", "venus", "mars",
    "jupiter", "saturn", "uranus", "neptune", "pluto",
)


@dataclass(frozen=True)
class BodyPosition:
    """Ecliptic position of one body at one instant."""
    name: str
    longitude: float   # tropical ecliptic longitude of date, 0-360 degrees
    latitude: float    # ecliptic latitude, degrees
    distance_au: float
    retrograde: bool


class EphemerisProvider(ABC):
    """Implement this once per backend (Skyfield, Swiss Ephemeris, hosted API)."""

    @abstractmethod
    def positions(
        self,
        moment: datetime,
        bodies: tuple[str, ...] = DEFAULT_BODIES,
    ) -> dict[str, BodyPosition]:
        """Return {body_name: BodyPosition} for the given UTC datetime.

        `moment` MUST be timezone-aware UTC. Convert local birth time -> UTC
        before calling (see oracle.profile for where that happens).
        """
        raise NotImplementedError
