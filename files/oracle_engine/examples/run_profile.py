"""
Demo: build a full profile from birth data and print the structured result.

    python examples/run_profile.py

This runs the entire deterministic engine (no API key needed). To also generate
the written reading, set ANTHROPIC_API_KEY and uncomment the synthesis block.
"""

import json
import sys
from datetime import datetime

sys.path.insert(0, ".")

from oracle.profile import BirthData, build_profile

birth = BirthData(
    full_name="Ada Lovelace",
    local_birth=datetime(1990, 5, 15, 14, 30),  # 2:30pm local
    utc_offset_hours=-6.0,                       # US Central-ish
    latitude=43.0389, longitude=-87.9065,        # Milwaukee
)

profile = build_profile(birth, tarot_seed=7)
print(json.dumps(profile, indent=2, ensure_ascii=False))

# --- written reading (needs: pip install anthropic + ANTHROPIC_API_KEY) ---
# from oracle.interpretation.synthesis import synthesize
# print("\n--- DAILY READING ---\n")
# print(synthesize(profile, mode="daily"))
