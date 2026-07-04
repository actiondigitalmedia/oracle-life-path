"""
Numerology -- fully implemented, pure Python, no API, no cost.

This is the template for every "no API needed" system in the engine: the inputs
(name, birth date) fully determine the output, so you just compute it. Covers
the core Pythagorean chart: Life Path, Expression (Destiny), Soul Urge,
Personality, and Birthday numbers. Master numbers 11/22/33 are preserved.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from datetime import date

# Pythagorean letter -> digit
_LETTER_VALUE = {
    **{c: (i % 9) + 1 for i, c in enumerate("ABCDEFGHI")},
    **{c: (i % 9) + 1 for i, c in enumerate("JKLMNOPQR")},
    **{c: (i % 9) + 1 for i, c in enumerate("STUVWXYZ")},
}
_VOWELS = set("AEIOU")
_MASTER = {11, 22, 33}


def _reduce(n: int) -> int:
    """Reduce to a single digit, preserving master numbers 11/22/33."""
    while n > 9 and n not in _MASTER:
        n = sum(int(d) for d in str(n))
    return n


def _letters(name: str, predicate=lambda c: True) -> list[str]:
    return [c for c in name.upper() if c.isalpha() and predicate(c)]


def _name_number(name: str, predicate=lambda c: True) -> int:
    total = sum(_LETTER_VALUE[c] for c in _letters(name, predicate))
    return _reduce(total)


@dataclass(frozen=True)
class NumerologyChart:
    life_path: int
    expression: int     # full name
    soul_urge: int      # vowels
    personality: int    # consonants
    birthday: int

    def to_dict(self) -> dict:
        return asdict(self)


def life_path(birth: date) -> int:
    # reduce month, day, year separately, then combine (standard method)
    parts = [_reduce(birth.month), _reduce(birth.day), _reduce(birth.year)]
    return _reduce(sum(parts))


def compute(full_name: str, birth: date) -> NumerologyChart:
    return NumerologyChart(
        life_path=life_path(birth),
        expression=_name_number(full_name),
        soul_urge=_name_number(full_name, lambda c: c in _VOWELS),
        personality=_name_number(full_name, lambda c: c not in _VOWELS),
        birthday=_reduce(birth.day),
    )


if __name__ == "__main__":
    # quick self-test
    chart = compute("Lao Tzu", date(1990, 5, 15))
    print(chart.to_dict())
    # life path for 1990-05-15: month5 day(15->6) year(1990->19->10->1) =5+6+1=12->3
    assert life_path(date(1990, 5, 15)) == 3, life_path(date(1990, 5, 15))
    # master number preserved: 1992-11-29 -> 11 + 11 + 21->3 = 25 -> 7
    assert _reduce(11) == 11 and _reduce(29) == 11
    print("numerology self-test OK")
