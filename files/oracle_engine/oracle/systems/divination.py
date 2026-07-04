"""
Divination -- tarot, I Ching, and Kabbalah (gematria).

None of these need an API. They are static data plus a draw/lookup:
  - Tarot: a deck (data) + a random draw. A tiny sample deck ships in
    oracle/data/tarot_min.json; replace it with a full 78-card dataset.
  - I Ching: the 3-coin method yields a hexagram number 1-64 (+ changing lines).
    The 64 hexagram texts are a data file you add (King Wen sequence).
  - Kabbalah: gematria is arithmetic over a letter->value table.

`seed` is exposed so a person's "daily card" can be made deterministic per day
(e.g. seed = hash of user_id + date) instead of pure chance, if you want
stable daily readings.
"""

from __future__ import annotations

import json
import os
import random
from dataclasses import dataclass

_DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")


# ---------------------------------------------------------------- Tarot
@dataclass(frozen=True)
class TarotCard:
    name: str
    upright: str
    reversed: str
    drawn_reversed: bool

    @property
    def meaning(self) -> str:
        return self.reversed if self.drawn_reversed else self.upright


def _load_deck() -> list[dict]:
    with open(os.path.join(_DATA_DIR, "tarot_min.json"), encoding="utf-8") as f:
        return json.load(f)


def draw_tarot(n: int = 3, seed: int | None = None) -> list[TarotCard]:
    rng = random.Random(seed)
    deck = _load_deck()
    picks = rng.sample(deck, min(n, len(deck)))
    cards = []
    for card in picks:
        reversed_ = rng.random() < 0.5
        cards.append(TarotCard(
            name=card["name"],
            upright=card["upright"],
            reversed=card["reversed"],
            drawn_reversed=reversed_,
        ))
    return cards


# ---------------------------------------------------------------- I Ching
@dataclass(frozen=True)
class HexagramCast:
    lines: list[int]          # bottom->top, each 6/7/8/9
    number_primary: int | None = None   # fill via King Wen lookup table
    changing_lines: list[int] = None    # 1-based positions that are moving


def cast_iching(seed: int | None = None) -> HexagramCast:
    """Three-coin method. heads=3, tails=2; sum of three coins per line.
    6 = old yin (changing), 7 = young yang, 8 = young yin, 9 = old yang (changing).
    """
    rng = random.Random(seed)
    lines, changing = [], []
    for i in range(6):
        coins = sum(rng.choice([2, 3]) for _ in range(3))
        lines.append(coins)
        if coins in (6, 9):
            changing.append(i + 1)
    # TODO: map the 6 line values to a King Wen hexagram number via a 64-entry
    # lookup keyed on the binary yin/yang pattern. Add data/iching.json.
    return HexagramCast(lines=lines, changing_lines=changing)


# ---------------------------------------------------------------- Kabbalah
# Hebrew gematria (standard/mispar hechrachi). Latin-key helper provided so you
# can run gematria on a romanized name; swap for a Hebrew table for real work.
_GEMATRIA = {
    "A": 1, "B": 2, "G": 3, "D": 4, "H": 5, "V": 6, "Z": 7, "CH": 8, "T": 9,
    "Y": 10, "K": 20, "L": 30, "M": 40, "N": 50, "S": 60, "O": 70, "P": 80,
    "TZ": 90, "Q": 100, "R": 200, "SH": 300, "TH": 400,
}


def gematria(text: str) -> int:
    total, s = 0, text.upper()
    i = 0
    while i < len(s):
        two = s[i:i + 2]
        if two in _GEMATRIA:
            total += _GEMATRIA[two]; i += 2
        elif s[i] in _GEMATRIA:
            total += _GEMATRIA[s[i]]; i += 1
        else:
            i += 1
    return total


if __name__ == "__main__":
    for c in draw_tarot(3, seed=42):
        print(f"{c.name} ({'rev' if c.drawn_reversed else 'upright'}): {c.meaning}")
    print("hexagram:", cast_iching(seed=42))
    print("gematria('shalom') [romanized helper]:", gematria("shalom"))
