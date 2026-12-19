"""
Free, MIT-licensed ephemeris provider built on Skyfield + NASA JPL data.

Validated: Sun tropical longitude resolves to 0.0000 deg Aries at the 2025
spring equinox and 90.0000 deg (0 Cancer) at the summer solstice, matching
standard astrology software.

Ephemeris file:
  We load de421.bsp from the `skyfield-data` PyPI package so this works with no
  external download (handy in sandboxed / CI environments). de421 covers
  1900-2050 -- fine for living people's birth charts. If you need a wider range
  (historical figures, far-future transits), install a de440s.bsp and point
  `ephemeris_path` at it; the rest of the code is unchanged.
"""

from __future__ import annotations

import os
from datetime import datetime, timezone

from skyfield.api import load, load_file

from .base import BodyPosition, EphemerisProvider, DEFAULT_BODIES

# Skyfield SPK target names for each body we expose.
# Outer planets resolve fine via their barycenter for astrological precision.
_SKYFIELD_TARGET = {
    "sun": "sun",
    "moon": "moon",
    "mercury": "mercury",
    "venus": "venus",
    "mars": "mars",
    "jupiter": "jupiter barycenter",
    "saturn": "saturn barycenter",
    "uranus": "uranus barycenter",
    "neptune": "neptune barycenter",
    "pluto": "pluto barycenter",
}


def _default_ephemeris_path() -> str:
    from skyfield_data import get_skyfield_data_path
    return os.path.join(get_skyfield_data_path(), "de421.bsp")


class SkyfieldProvider(EphemerisProvider):
    def __init__(self, ephemeris_path: str | None = None):
        path = ephemeris_path or _default_ephemeris_path()
        self._eph = load_file(path)
        self._earth = self._eph["earth"]
        self._ts = load.timescale()
        # tiny delta for retrograde detection (1 hour either side)
        self._dt_hours = 1.0

    def _lon_at(self, target, t) -> float:
        astrometric = self._earth.at(t).observe(target).apparent()
        _, lon, _ = astrometric.ecliptic_latlon(epoch="date")
        return lon.degrees

    def positions(
        self,
        moment: datetime,
        bodies: tuple[str, ...] = DEFAULT_BODIES,
    ) -> dict[str, BodyPosition]:
        if moment.tzinfo is None:
            raise ValueError("moment must be timezone-aware UTC")
        moment = moment.astimezone(timezone.utc)
        t = self._ts.from_datetime(moment)

        # neighbours for retrograde test
        jd = t.tt
        t_minus = self._ts.tt_jd(jd - self._dt_hours / 24.0)
        t_plus = self._ts.tt_jd(jd + self._dt_hours / 24.0)

        out: dict[str, BodyPosition] = {}
        for name in bodies:
            target = self._eph[_SKYFIELD_TARGET[name]]
            astrometric = self._earth.at(t).observe(target).apparent()
            lat, lon, dist = astrometric.ecliptic_latlon(epoch="date")

            # retrograde = ecliptic longitude decreasing across the interval
            lon_before = self._lon_at(target, t_minus)
            lon_after = self._lon_at(target, t_plus)
            delta = ((lon_after - lon_before + 180.0) % 360.0) - 180.0
            retro = bool(delta < 0) and name not in ("sun", "moon")

            # coerce numpy scalars -> native Python so the profile is JSON-safe
            out[name] = BodyPosition(
                name=name,
                longitude=float(lon.degrees) % 360.0,
                latitude=float(lat.degrees),
                distance_au=float(dist.au),
                retrograde=retro,
            )
        return out
