# Oracle Life Path Engine — starter scaffold

A profile-and-guidance engine combining numerology, astrology, Ayurvedic doshas,
Human Design, and divination (tarot / I Ching / Kabbalah), with an AI layer that
turns the result into readable life-path guidance.

It's built around one core idea:

> **The calculation is free and local. Only the writing costs money — and that
> cost scales with users, so it's the only thing to optimize.**

Nothing here calls a paid astrology API. The one place real computation happens
(planetary positions) runs locally on the free, MIT-licensed Skyfield library.

---

## Two layers

**1. Calculation engine (deterministic, $0).** Given birth data or a name, the
output is fixed, so we just compute it.

| System | How it's produced | Status in this scaffold |
|---|---|---|
| Numerology | pure arithmetic | ✅ fully implemented + tested |
| Astrology (signs, aspects) | math on ephemeris longitudes | ✅ implemented (house cusps = TODO) |
| Human Design | derived from the same ephemeris | 🟡 scaffold (needs the verified gate wheel) |
| Tarot / I Ching | data file + seeded RNG | ✅ working (sample data; add full decks) |
| Kabbalah (gematria) | arithmetic over a letter table | ✅ working (romanized helper; swap Hebrew table) |
| Doshas | questionnaire + weighted scoring | ✅ scaffold (add full quiz) |

**2. Interpretation layer (per-use cost).** A single model call turns the
structured profile into guidance. Built to be cheap (see below).

---

## The ephemeris decision (important for a proprietary product)

Astrology and Human Design both need planetary positions. Every option computes
the *same* NASA JPL numbers; they differ on license and effort.

- **This scaffold uses Skyfield (MIT).** Free, no copyleft, safe to ship
  closed-source. You build the thin astrology layer yourself (sign placement and
  aspects are done here; house systems are the main remaining piece).
- **Swiss Ephemeris (`pyswisseph`)** gives you house systems and Vedic ayanamsha
  out of the box, but it's **AGPL-3.0** — a closed-source networked app needs the
  one-time **Swiss Ephemeris Professional license (CHF 750, ~$830)**. Worth it if
  you'd rather buy back the engineering time. To switch, implement a
  `SwissEphProvider(EphemerisProvider)` and change one line in `build_profile`.

Everything in the engine talks to the `EphemerisProvider` interface, so this is a
one-file swap, not a rewrite.

> `de421.bsp` (bundled via `skyfield-data`) covers **1900–2050** — fine for living
> people. For wider ranges, drop in a `de440s.bsp` and point the provider at it.

---

## Keeping the AI layer cheap

The only cost that grows with your user count is the writing. Levers used in
`oracle/interpretation/synthesis.py`:

- **Compute locally, send only results.** The model writes; it never calculates.
  Small inputs.
- **Prompt caching** on the big interpretive system prompt — cached input reads
  at ~10% of normal price, so that block is paid for roughly once, not per call.
- **Haiku 4.5 ($1 / $5 per 1M tokens)** for routine daily/weekly readings; a
  stronger model only for the one-time deep "dharma" synthesis.
- **Batch API** for daily readings generated in bulk overnight — 50% off, async.
  Combined with caching that's up to ~95% off naive per-request Sonnet calls.

A daily reading done this way costs a fraction of a cent — which is what makes
"affordable and accessible" actually viable. *(Verify current rates at
claude.com/pricing before budgeting.)*

---

## Run it

```bash
python -m venv venv && . venv/bin/activate
pip install -r requirements.txt
python examples/run_profile.py          # full engine, no API key needed
```

To generate the written reading, set `ANTHROPIC_API_KEY` (copy `.env.example`)
and uncomment the synthesis block in `examples/run_profile.py`.

---

## Layout

```
oracle/
  profile.py                 # orchestrator: birth data -> structured profile
  ephemeris/
    base.py                  # EphemerisProvider interface (the swap point)
    skyfield_provider.py     # free MIT provider (validated)
  systems/
    numerology.py            # ✅ implemented
    astrology.py             # ✅ signs + aspects (houses TODO)
    human_design.py          # 🟡 scaffold (drop in verified gate wheel)
    divination.py            # ✅ tarot / I Ching / gematria
    doshas.py                # ✅ questionnaire scoring scaffold
  interpretation/
    synthesis.py             # Anthropic call: profile JSON -> reading
  data/tarot_min.json        # sample deck (replace with full 78 cards)
examples/run_profile.py      # demo
```

## Honest next steps

1. **Human Design gate wheel** — copy the verified 64-gate order + channel/center
   tables from the MIT-licensed `human-design-py`. Don't hand-enter from memory.
2. **House cusps** — implement Whole Sign (easy, once you compute the Ascendant)
   or buy the Swiss Ephemeris license for all systems.
3. **Full data** — swap in a complete 78-card tarot deck, the 64 I Ching texts,
   and a real dosha questionnaire.
4. **Time zones** — add `timezonefinder` so local birth time → UTC handles DST
   and historical zone changes correctly.
