"""Daily packet tests. No network. The skyfield case uses the local de421 file."""

from __future__ import annotations

import os
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from oracle.daily import (  # noqa: E402
    CARD_NAMES,
    DailyError,
    assemble_packet,
    moon_phase,
    preview,
    validate_spread,
)
from oracle.ephemeris.base import BodyPosition  # noqa: E402
from oracle.interpretation.synthesis import DAILY_SPREAD_SYSTEM, interpret_daily  # noqa: E402


def _body(name: str, longitude: float, retrograde: bool = False) -> BodyPosition:
    return BodyPosition(name, longitude, 0.0, 1.0, retrograde)


class FixedSky:
    """Ten bodies at fixed longitudes. Sun 0 Aries, Moon 0 Leo (trine)."""

    def __init__(self):
        self.calls = 0
        self.longitudes = {
            "sun": 0.0,
            "moon": 120.0,
            "mercury": 10.0,
            "venus": 40.0,
            "mars": 90.0,
            "jupiter": 180.0,
            "saturn": 200.0,
            "uranus": 230.0,
            "neptune": 300.0,
            "pluto": 330.0,
        }

    def positions(self, moment: datetime, bodies=None):
        self.calls += 1
        self.moment = moment
        return {name: _body(name, lon) for name, lon in self.longitudes.items()}


NATAL = {
    "placements": [
        {"body": "sun", "sign": "Aries", "degree": 0.0, "retrograde": False},
        {"body": "moon", "sign": "Cancer", "degree": 0.0, "retrograde": False},
    ],
    "aspects": [],
}


class DailyPacketTests(unittest.TestCase):
    def test_catalog_is_names_only(self):
        self.assertEqual(len(CARD_NAMES), 78)
        self.assertEqual(len(set(CARD_NAMES)), 78)
        self.assertIn("The Fool", CARD_NAMES)
        self.assertIn("King of Pentacles", CARD_NAMES)
        self.assertNotIn("Ace of Coins", CARD_NAMES)

    def test_unknown_card_and_duplicates_fail(self):
        with self.assertRaises(DailyError) as unknown:
            validate_spread([{"position": "present", "name": "The Unicorn", "reversed": False}])
        self.assertEqual(unknown.exception.code, "invalid_spread")

        with self.assertRaises(DailyError) as duplicate:
            validate_spread([
                {"position": "present", "name": "The Star", "reversed": False},
                {"position": "work", "name": "The Star", "reversed": True},
            ])
        self.assertIn("already", duplicate.exception.message)

        with self.assertRaises(DailyError):
            validate_spread([
                {"position": "present", "name": "The Star", "reversed": False},
                {"position": "present", "name": "The Moon", "reversed": False},
            ])

    def test_spread_keeps_position_order(self):
        spread = validate_spread([
            {"position": "opens", "name": "The World", "reversed": False},
            {"position": "present", "name": "The Star", "reversed": True},
        ])
        self.assertEqual([card["position"] for card in spread], ["present", "opens"])

    def test_null_narratives_are_omitted(self):
        sky = {"moon": {"sign": "Leo", "phase": "waxing"}, "transits": []}
        packet = assemble_packet(
            [{"position": "present", "name": "The Star", "reversed": False}],
            {
                "numerology": {"life_path": 3},
                "astrology": NATAL,
                "dosha": None,
                "talents": None,
                "time_flies": "",
                "service": "   ",
                "abundance": None,
            },
            sky,
        )
        self.assertEqual(set(packet["profile"]), {"numerology", "astrology"})
        self.assertEqual(
            packet["inputs"],
            {"numerology": None, "iching": None, "kabbalah": None},
        )
        self.assertNotIn("meaning", packet["spread"][0])

    def test_fixed_noon_sky_is_stable(self):
        sky = FixedSky()
        profile = {"astrology": NATAL, "talents": None, "abundance": None}
        cards = [
            {"position": "present", "name": "The Star", "reversed": False},
            {"position": "work", "name": "Three of Cups", "reversed": True},
        ]
        first = preview("2026-12-17", -6.0, cards, profile, provider=sky)
        second = preview("2026-12-17", -6.0, cards, profile, provider=sky)

        self.assertEqual(first["day_sky"], second["day_sky"])
        self.assertEqual(first["day_sky"]["moon"]["sign"], "Leo")
        self.assertEqual(first["day_sky"]["moon"]["phase"], "waxing")
        self.assertEqual(first["day_sky"]["local_noon"], "2026-12-17T12:00:00")
        # Local noon at UTC-6 is 18:00 UTC.
        self.assertEqual(sky.moment, datetime(2026, 12, 17, 18, 0, tzinfo=timezone.utc))

        moon_sun = next(
            item for item in first["day_sky"]["transits"]
            if item["transit"] == "moon" and item["natal"] == "sun"
        )
        self.assertEqual(moon_sun["kind"], "trine")
        self.assertEqual(moon_sun["orb"], 0.0)
        self.assertNotIn("talents", first["profile"])
        self.assertNotIn("abundance", first["profile"])

    def test_missing_natal_chart(self):
        with self.assertRaises(DailyError) as missing:
            preview("2026-12-17", 0, [
                {"position": "present", "name": "The Fool", "reversed": False},
            ], {"astrology": {"placements": []}}, provider=FixedSky())
        self.assertEqual(missing.exception.code, "natal_chart_missing")

    def test_prompt_does_not_embed_card_meanings(self):
        self.assertNotIn("The Fool", DAILY_SPREAD_SYSTEM)
        self.assertIn("textbook", DAILY_SPREAD_SYSTEM)
        self.assertNotIn("Waite", DAILY_SPREAD_SYSTEM)

    def test_interpret_without_key_does_not_invent_prose(self):
        previous = os.environ.pop("ANTHROPIC_API_KEY", None)
        try:
            result = interpret_daily({"spread": [], "profile": {}, "day_sky": {}, "inputs": {}})
        finally:
            if previous is not None:
                os.environ["ANTHROPIC_API_KEY"] = previous
        self.assertEqual(result["interpretation_status"], "needs_key")
        self.assertIsNone(result["interpretation"])

    def test_phase_bands(self):
        self.assertEqual(moon_phase(0, 0), "new")
        self.assertEqual(moon_phase(0, 90), "waxing")
        self.assertEqual(moon_phase(0, 180), "full")
        self.assertEqual(moon_phase(0, 270), "waning")
        self.assertEqual(moon_phase(10, 350), "new")


class SkyfieldNoonTests(unittest.TestCase):
    def test_local_ephemeris_noon_is_stable(self):
        try:
            from oracle.ephemeris.skyfield_provider import SkyfieldProvider
        except ImportError:
            self.skipTest("skyfield is not installed")

        provider = SkyfieldProvider()
        profile = {"astrology": NATAL}
        cards = [{"position": "present", "name": "The Hermit", "reversed": False}]
        first = preview("2024-06-21", 0.0, cards, profile, provider=provider)
        second = preview("2024-06-21", 0.0, cards, profile, provider=provider)
        self.assertEqual(first["day_sky"], second["day_sky"])
        # Sun is at the Cancer ingress on the June solstice. Locked so a
        # provider change cannot silently move the day sky.
        sun = next(body for body in first["day_sky"]["bodies"] if body["body"] == "sun")
        self.assertEqual(sun["sign"], "Cancer")
        self.assertLess(sun["degree"], 1.0)
        # Local noon UTC on 2024-06-21, de421: Moon in Sagittarius, full.
        moon = first["day_sky"]["moon"]
        self.assertEqual(moon["sign"], "Sagittarius")
        self.assertEqual(moon["phase"], "full")
        self.assertGreater(moon["degree"], 23.0)
        self.assertLess(moon["degree"], 25.0)
        self.assertTrue(first["day_sky"]["transits"])


if __name__ == "__main__":
    unittest.main()
