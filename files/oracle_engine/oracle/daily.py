"""
Daily guidance packet.

The person enters cards they flipped. This module checks those names, computes
the sky at local noon, and assembles the packet the interpreter is allowed to
see. It does not draw cards and it does not store card meanings.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from .ephemeris.base import DEFAULT_BODIES
from .systems.astrology import SIGNS, aspect_between, sign_of

# Traditional 78 names only. No meanings.
_MAJORS = (
    "The Fool",
    "The Magician",
    "The High Priestess",
    "The Empress",
    "The Emperor",
    "The Hierophant",
    "The Lovers",
    "The Chariot",
    "Strength",
    "The Hermit",
    "Wheel of Fortune",
    "Justice",
    "The Hanged Man",
    "Death",
    "Temperance",
    "The Devil",
    "The Tower",
    "The Star",
    "The Moon",
    "The Sun",
    "Judgement",
    "The World",
)

_RANKS = (
    "Ace", "Two", "Three", "Four", "Five", "Six", "Seven",
    "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King",
)
_SUITS = ("Wands", "Cups", "Swords", "Pentacles")

CARD_NAMES: tuple[str, ...] = _MAJORS + tuple(
    f"{rank} of {suit}" for suit in _SUITS for rank in _RANKS
)
_CARD_SET = set(CARD_NAMES)

POSITIONS: tuple[tuple[str, str], ...] = (
    ("present", "What is present"),
    ("work", "What to work with"),
    ("opens", "What opens next"),
)
_POSITION_IDS = tuple(position_id for position_id, _label in POSITIONS)
_POSITION_ORDER = {position_id: index for index, position_id in enumerate(_POSITION_IDS)}

_NARRATIVE_KEYS = ("talents", "time_flies", "service", "abundance")
_PROFILE_KEYS = ("numerology", "astrology", "dosha")


class DailyError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


def card_catalog() -> dict:
    return {
        "cards": list(CARD_NAMES),
        "positions": [
            {"id": position_id, "label": label} for position_id, label in POSITIONS
        ],
    }


def validate_spread(cards: list) -> list[dict]:
    if not isinstance(cards, list) or not cards:
        raise DailyError("invalid_spread", "Enter at least one card.")
    if len(cards) > 3:
        raise DailyError("invalid_spread", "This reading takes at most three cards.")

    seen_names: set[str] = set()
    seen_positions: set[str] = set()
    cleaned: list[dict] = []

    for card in cards:
        if not isinstance(card, dict):
            raise DailyError("invalid_spread", "Each card needs a name and a position.")
        position = card.get("position")
        name = str(card.get("name", "")).strip()
        if position not in _POSITION_ORDER:
            raise DailyError("invalid_spread", f"Unknown position: {position}")
        if position in seen_positions:
            raise DailyError("invalid_spread", f"Position already used: {position}")
        if name not in _CARD_SET:
            raise DailyError("invalid_spread", f"Unknown card: {name}")
        if name in seen_names:
            raise DailyError("invalid_spread", f"That card is already in the spread: {name}")
        reversed_ = card.get("reversed", False)
        if not isinstance(reversed_, bool):
            raise DailyError("invalid_spread", "reversed must be true or false.")
        seen_positions.add(position)
        seen_names.add(name)
        cleaned.append({"position": position, "name": name, "reversed": reversed_})

    cleaned.sort(key=lambda item: _POSITION_ORDER[item["position"]])
    return cleaned


def noon_utc(reading_date: str, utc_offset_hours: float) -> datetime:
    local_noon = datetime.fromisoformat(f"{reading_date}T12:00:00")
    return (local_noon - timedelta(hours=float(utc_offset_hours))).replace(tzinfo=timezone.utc)


def moon_phase(sun_longitude: float, moon_longitude: float) -> str:
    """Four phases from the moon's elongation past the sun."""
    elongation = (moon_longitude - sun_longitude) % 360.0
    if elongation < 45.0 or elongation >= 315.0:
        return "new"
    if elongation < 135.0:
        return "waxing"
    if elongation < 225.0:
        return "full"
    return "waning"


def natal_longitudes(astrology: dict | None) -> dict[str, float]:
    placements = (astrology or {}).get("placements") or []
    found: dict[str, float] = {}
    for placement in placements:
        if not isinstance(placement, dict):
            continue
        body = placement.get("body")
        sign = placement.get("sign")
        degree = placement.get("degree")
        if body not in DEFAULT_BODIES or sign not in SIGNS or degree is None:
            continue
        found[body] = SIGNS.index(sign) * 30.0 + float(degree)
    if not found:
        raise DailyError(
            "natal_chart_missing",
            "Save your profile before a daily reading.",
        )
    return found


def _placement_dict(name: str, position) -> dict:
    sign, degree = sign_of(position.longitude)
    return {
        "body": name,
        "sign": sign,
        "degree": degree,
        "longitude": round(position.longitude % 360.0, 4),
        "retrograde": bool(position.retrograde),
    }


def build_day_sky(
    reading_date: str,
    utc_offset_hours: float,
    natal: dict[str, float],
    provider=None,
) -> dict:
    moment = noon_utc(reading_date, utc_offset_hours)
    if provider is None:
        from .ephemeris.skyfield_provider import SkyfieldProvider
        provider = SkyfieldProvider()

    positions = provider.positions(moment)
    if "sun" not in positions or "moon" not in positions:
        raise DailyError("ephemeris", "The sky for this date could not be computed.")

    bodies = [
        _placement_dict(name, positions[name])
        for name in DEFAULT_BODIES
        if name in positions
    ]
    moon = next(body for body in bodies if body["body"] == "moon")
    sun = next(body for body in bodies if body["body"] == "sun")

    transits = []
    for body in bodies:
        for natal_body, natal_longitude in natal.items():
            hit = aspect_between(body["longitude"], natal_longitude)
            if not hit:
                continue
            kind, orb = hit
            transits.append({
                "transit": body["body"],
                "natal": natal_body,
                "kind": kind,
                "orb": orb,
            })
    transits.sort(key=lambda item: (item["orb"], item["transit"], item["natal"], item["kind"]))

    return {
        "reading_date": reading_date,
        "local_noon": f"{reading_date}T12:00:00",
        "utc_offset_hours": float(utc_offset_hours),
        "moon": {
            "sign": moon["sign"],
            "degree": moon["degree"],
            "phase": moon_phase(sun["longitude"], moon["longitude"]),
            "longitude": moon["longitude"],
        },
        "bodies": bodies,
        "transits": transits,
    }


def _present(value) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, dict)):
        return len(value) > 0
    return True


def assemble_packet(spread: list[dict], profile: dict, day_sky: dict) -> dict:
    snapshot = {}
    source = profile or {}
    for key in _PROFILE_KEYS:
        if _present(source.get(key)):
            snapshot[key] = source[key]
    for key in _NARRATIVE_KEYS:
        value = source.get(key)
        if isinstance(value, str) and value.strip():
            snapshot[key] = value.strip()

    return {
        "spread": spread,
        "profile": snapshot,
        "day_sky": day_sky,
        "inputs": {"numerology": None, "iching": None, "kabbalah": None},
    }


def preview(
    reading_date: str,
    utc_offset_hours: float,
    cards: list,
    profile: dict | None,
    provider=None,
) -> dict:
    spread = validate_spread(cards)
    natal = natal_longitudes((profile or {}).get("astrology"))
    sky = build_day_sky(reading_date, utc_offset_hours, natal, provider=provider)
    return assemble_packet(spread, profile or {}, sky)
