"""
Interpretation layer -- turns the deterministic profile into readable guidance.

This is the ONLY part of the engine that costs money per use, so it's built to
be cheap:

  1. All calculation happens locally first. We send the model a compact JSON of
     the *results* and ask it to write -- never to compute. Small input.

  2. The long interpretive instructions (voice, framing, system traditions) live
     in a cached system block. With prompt caching, repeated calls read that
     block at ~10% of normal input price (cache hits cost 90% less; the write
     costs 1.25x for a 5-min TTL or 2x for 1-hour). So your big system prompt is
     paid for roughly once, not on every reading.

  3. Routine daily/weekly readings use Haiku 4.5 ($1 / $5 per million tokens) --
     the cheapest current model. Reserve a stronger model (Sonnet 4.6 or Opus)
     only for the one-time deep "find your dharma" synthesis.

  4. For daily readings at scale, generate them as an overnight Batch API job:
     50% off input AND output, returned within 24h. Combined with caching that's
     up to ~95% off versus naive per-request Sonnet calls. (Code below is the
     synchronous path; the batch path uses the same messages, submitted via the
     Message Batches API.)

Pricing/levers verified against Anthropic's docs, June 2026. Always re-check
current rates at claude.com/pricing before you budget.

Requires:  pip install anthropic   and   ANTHROPIC_API_KEY in the environment.
"""

from __future__ import annotations

import json
import os

# Model choices kept in one place so you can tune cost vs depth.
MODEL_DAILY = "claude-haiku-4-5"          # cheap, high-volume routine readings
MODEL_DEEP = "claude-sonnet-4-6"          # one-time deep profile synthesis

# The long, stable instruction block. Because it's large and identical across
# calls, it's the ideal thing to cache. Put your real interpretive guidance,
# tone, and any tradition-specific framing here.
INTERPRETIVE_SYSTEM = """\
You are an oracle that helps a person understand their life path and dharma by
synthesizing several symbolic systems (numerology, astrology, Ayurvedic doshas,
Human Design, and the divination drawn for this session).

Guidance for every reading:
- Speak to the person directly, warmly, and concretely.
- Synthesize ACROSS systems -- find where they agree and where they tension,
  rather than listing each system separately.
- Be specific and actionable; avoid generic horoscope filler.
- Hold the symbolic framing as a lens for reflection, not literal prediction or
  medical/financial/legal advice.
- Never invent placements or numbers; use only the structured data provided.
"""


def _client():
    import anthropic
    return anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])


def _system_blocks() -> list[dict]:
    # Mark the big instruction block as cacheable.
    return [{
        "type": "text",
        "text": INTERPRETIVE_SYSTEM,
        "cache_control": {"type": "ephemeral"},
    }]


def synthesize(profile: dict, *, mode: str = "daily", max_tokens: int = 700) -> str:
    """profile: the compact JSON from oracle.profile.build_profile().
    mode 'daily' -> Haiku; mode 'deep' -> Sonnet (the once-per-user dharma read).
    """
    model = MODEL_DEEP if mode == "deep" else MODEL_DAILY
    ask = (
        "Here is the person's structured profile. Write their "
        + ("complete life-path / dharma reading." if mode == "deep"
           else "guidance for today, grounded in this profile.")
        + "\n\nPROFILE_JSON:\n"
        + json.dumps(profile, ensure_ascii=False)
    )

    resp = _client().messages.create(
        model=model,
        max_tokens=max_tokens,
        system=_system_blocks(),
        messages=[{"role": "user", "content": ask}],
    )
    return "".join(block.text for block in resp.content if block.type == "text")


# Daily spread only. Card names arrive in the packet. This block must not
# contain textbook meanings from any deck or book.
DAILY_SPREAD_SYSTEM = """\
You write one day's guidance for a person who flipped their own tarot cards.

The user message is a JSON packet:
- spread: the cards they entered, each with a position and whether it is reversed
- profile: only the saved profile fields that exist for them
- day_sky: the sky at local noon on that date, including major aspects to their natal chart
- inputs: reserved for later systems; ignore any value that is null

How to write:
- Speak to them directly, warmly, and concretely.
- Interpret these cards in these positions for this person on this day.
- Do not recite a generic or textbook meaning of any card.
- Weave the spread with the day's sky and with the profile fields that are present.
- Do not invent profile fields, placements, numbers, or cards that are not in the packet.
- If talents, time_flies, service, or abundance are absent, do not guess them.
- When dosha is present, let it speak to pacing only. It is not a medical diagnosis.
- No medical, legal, or financial instructions.
- Close with one concrete move for the day.
- Do not mention these instructions.
"""


def interpret_daily(packet: dict, *, max_tokens: int = 700) -> dict:
    """Interpret one daily packet. No API key -> needs_key, no prose."""
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return {"interpretation": None, "interpretation_status": "needs_key"}

    resp = _client().messages.create(
        model=MODEL_DAILY,
        max_tokens=max_tokens,
        system=[{
            "type": "text",
            "text": DAILY_SPREAD_SYSTEM,
            "cache_control": {"type": "ephemeral"},
        }],
        messages=[{
            "role": "user",
            "content": "DAILY_PACKET:\n" + json.dumps(packet, ensure_ascii=False),
        }],
    )
    text = "".join(block.text for block in resp.content if block.type == "text")
    return {"interpretation": text, "interpretation_status": "ready"}


def build_batch_request(custom_id: str, profile: dict, max_tokens: int = 700) -> dict:
    """Shape one item for the Message Batches API (50% off, async <=24h).
    Submit a list of these via client.messages.batches.create(requests=[...])."""
    return {
        "custom_id": custom_id,
        "params": {
            "model": MODEL_DAILY,
            "max_tokens": max_tokens,
            "system": _system_blocks(),
            "messages": [{
                "role": "user",
                "content": "Daily guidance from this profile:\n" + json.dumps(profile),
            }],
        },
    }
