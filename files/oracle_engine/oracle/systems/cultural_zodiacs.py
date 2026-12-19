"""
Cultural / folk zodiacs from birth date (deterministic, no ephemeris).

Traditions covered:
  - Chinese: animal + element (approximate solar-year boundaries)
  - Mayan: Tzolkin day sign + tone (260-day count)
  - Druidic/Celtic: tree month from Gregorian date windows
  - Egyptian: traditional month / decan-band associations
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Union

DateLike = Union[date, datetime]

ANIMALS = [
    "Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake",
    "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig",
]
ELEMENTS = ["Wood", "Fire", "Earth", "Metal", "Water"]

# Approximate Chinese New Year (Gregorian) for common years; fallback Jan 28
_CNY = {
    1970: (2, 6), 1971: (1, 27), 1972: (2, 15), 1973: (2, 3), 1974: (1, 23),
    1975: (2, 11), 1976: (1, 31), 1977: (2, 18), 1978: (2, 7), 1979: (1, 28),
    1980: (2, 16), 1981: (2, 5), 1982: (1, 25), 1983: (2, 13), 1984: (2, 2),
    1985: (2, 20), 1986: (2, 9), 1987: (1, 29), 1988: (2, 17), 1989: (2, 6),
    1990: (1, 27), 1991: (2, 15), 1992: (2, 4), 1993: (1, 23), 1994: (2, 10),
    1995: (1, 31), 1996: (2, 19), 1997: (2, 7), 1998: (1, 28), 1999: (2, 16),
    2000: (2, 5), 2001: (1, 24), 2002: (2, 12), 2003: (2, 1), 2004: (1, 22),
    2005: (2, 9), 2006: (1, 29), 2007: (2, 18), 2008: (2, 7), 2009: (1, 26),
    2010: (2, 14), 2011: (2, 3), 2012: (1, 23), 2013: (2, 10), 2014: (1, 31),
    2015: (2, 19), 2016: (2, 8), 2017: (1, 28), 2018: (2, 16), 2019: (2, 5),
    2020: (1, 25), 2021: (2, 12), 2022: (2, 1), 2023: (1, 22), 2024: (2, 10),
    2025: (1, 29), 2026: (2, 17), 2027: (2, 6), 2028: (1, 26), 2029: (2, 13),
    2030: (2, 3),
}

TZOLKIN_SIGNS = [
    "Imix (Crocodile)", "Ik (Wind)", "Akbal (Night)", "Kan (Seed)",
    "Chicchan (Serpent)", "Cimi (Death)", "Manik (Deer)", "Lamat (Star)",
    "Muluc (Water)", "Oc (Dog)", "Chuen (Monkey)", "Eb (Road)",
    "Ben (Reed)", "Ix (Jaguar)", "Men (Eagle)", "Cib (Wisdom)",
    "Caban (Earth)", "Etznab (Flint)", "Cauac (Storm)", "Ahau (Sun)",
]

# Celtic tree calendar (approx. month windows)
TREE_MONTHS = [
    ((1, 21), (2, 17), "Rowan", "Insight and protection"),
    ((2, 18), (3, 17), "Ash", "Connection between worlds"),
    ((3, 18), (4, 14), "Alder", "Courage and foundation"),
    ((4, 15), (5, 12), "Willow", "Intuition and flexibility"),
    ((5, 13), (6, 9), "Hawthorn", "Hope and cleansing"),
    ((6, 10), (7, 7), "Oak", "Strength and endurance"),
    ((7, 8), (8, 4), "Holly", "Balance and consecration"),
    ((8, 5), (9, 1), "Hazel", "Wisdom and poetry"),
    ((9, 2), (9, 29), "Vine", "Prophecy and celebration"),
    ((9, 30), (10, 27), "Ivy", "Resilience and fidelity"),
    ((10, 28), (11, 24), "Reed", "Action and harmony"),
    ((11, 25), (12, 23), "Elder", "Transition and renewal"),
    ((12, 24), (1, 20), "Birch", "New beginnings"),
]

EGYPTIAN_MONTHS = [
    ((1, 1), (1, 31), "Thoth", "Wisdom, writing, and sacred measure"),
    ((2, 1), (2, 28), "Ptah", "Creation, craft, and manifestation"),
    ((3, 1), (3, 31), "Auset (Isis)", "Magic, devotion, and restoration"),
    ((4, 1), (4, 30), "Anubis", "Guidance through thresholds"),
    ((5, 1), (5, 31), "Hathor", "Love, joy, and artistic flow"),
    ((6, 1), (6, 30), "Sekhmet", "Power, healing fire, and protection"),
    ((7, 1), (7, 31), "Ma'at", "Truth, balance, and right order"),
    ((8, 1), (8, 31), "Ra", "Vitality, purpose, and illumination"),
    ((9, 1), (9, 30), "Bastet", "Grace, intuition, and home sanctuary"),
    ((10, 1), (10, 31), "Osiris", "Renewal, ancestry, and deep roots"),
    ((11, 1), (11, 30), "Nephthys", "Mystery, transition, and shadow wisdom"),
    ((12, 1), (12, 31), "Horus", "Vision, sovereignty, and clear sight"),
]


def _as_date(d: DateLike) -> date:
    return d.date() if isinstance(d, datetime) else d


def _md(d: date) -> tuple[int, int]:
    return (d.month, d.day)


def chinese_zodiac(d: DateLike) -> dict:
    d = _as_date(d)
    mm, dd = _CNY.get(d.year, (1, 28))
    animal_year = d.year if (d.month, d.day) >= (mm, dd) else d.year - 1
    # 1984 was Rat / Wood in common reckoning
    animal = ANIMALS[(animal_year - 1984) % 12]
    element = ELEMENTS[((animal_year - 1984) // 2) % 5]
    yin_yang = "Yang" if animal_year % 2 == 0 else "Yin"
    return {
        "system": "chinese",
        "animal": animal,
        "element": element,
        "yin_yang": yin_yang,
        "animal_year": animal_year,
        "label": f"{element} {animal}",
        "summary": f"Born in the year of the {element} {animal} ({yin_yang}).",
    }


def mayan_tzolkin(d: DateLike) -> dict:
    """Tzolkin from days since a known correlation (approx. GMT-style)."""
    d = _as_date(d)
    # Correlation: 2000-01-01 ≈ 8 Muluc in a common online calculator family;
    # use Julian day offset from known epoch 1618-09-18 = 1 Imix tone 1 (approx).
    epoch = date(1618, 9, 18)
    days = (d - epoch).days
    tone = (days % 13) + 1
    sign_idx = days % 20
    sign = TZOLKIN_SIGNS[sign_idx]
    return {
        "system": "mayan",
        "tone": tone,
        "day_sign": sign,
        "sign_index": sign_idx,
        "label": f"{tone} {sign}",
        "summary": f"Tzolkin day sign {tone} {sign}.",
    }


def druidic_tree(d: DateLike) -> dict:
    d = _as_date(d)
    md = _md(d)
    for start, end, tree, theme in TREE_MONTHS:
        if start <= end:
            if start <= md <= end:
                return {
                    "system": "druidic",
                    "tree": tree,
                    "theme": theme,
                    "label": f"{tree} Tree",
                    "summary": f"Celtic tree month of {tree}: {theme}.",
                }
        else:
            # wraps year (Birch Dec 24 – Jan 20)
            if md >= start or md <= end:
                return {
                    "system": "druidic",
                    "tree": tree,
                    "theme": theme,
                    "label": f"{tree} Tree",
                    "summary": f"Celtic tree month of {tree}: {theme}.",
                }
    return {
        "system": "druidic",
        "tree": "Oak",
        "theme": "Strength and endurance",
        "label": "Oak Tree",
        "summary": "Celtic tree month of Oak: Strength and endurance.",
    }


def egyptian_deity(d: DateLike) -> dict:
    d = _as_date(d)
    md = _md(d)
    for start, end, deity, theme in EGYPTIAN_MONTHS:
        # handle Feb 29 under Feb 28 band
        end_adj = (2, 29) if end == (2, 28) and d.month == 2 and d.day == 29 else end
        if start <= md <= end_adj:
            return {
                "system": "egyptian",
                "deity": deity,
                "theme": theme,
                "label": deity,
                "summary": f"Egyptian current of {deity}: {theme}.",
            }
    return {
        "system": "egyptian",
        "deity": "Thoth",
        "theme": "Wisdom, writing, and sacred measure",
        "label": "Thoth",
        "summary": "Egyptian current of Thoth: Wisdom, writing, and sacred measure.",
    }


def compute_all(d: DateLike) -> dict:
    return {
        "chinese": chinese_zodiac(d),
        "mayan": mayan_tzolkin(d),
        "druidic": druidic_tree(d),
        "egyptian": egyptian_deity(d),
    }
