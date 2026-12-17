#!/usr/bin/env python3
"""
CLI interface for the Oracle Life Path Engine.
Accepts JSON input via stdin and outputs JSON to stdout.
"""

import sys
import json
from datetime import datetime
from pathlib import Path

# Add the oracle_engine to the path
script_dir = Path(__file__).resolve().parent
oracle_engine_path = script_dir.parent / "files" / "oracle_engine"
sys.path.insert(0, str(oracle_engine_path))

from oracle.profile import build_profile, BirthData
from oracle.systems import doshas
from oracle.daily import DailyError, card_catalog, preview
from oracle.interpretation.synthesis import interpret_daily


def main():
    try:
        # Read JSON input from stdin
        input_data = json.load(sys.stdin)
        
        command = input_data.get("command")
        
        if command == "build_profile":
            # Build complete profile
            birth_data = input_data["birth_data"]
            birth = BirthData(
                full_name=birth_data["full_name"],
                local_birth=datetime.fromisoformat(birth_data["local_birth"]),
                utc_offset_hours=birth_data["utc_offset_hours"],
                latitude=birth_data.get("latitude"),
                longitude=birth_data.get("longitude"),
            )
            tarot_seed = input_data.get("tarot_seed")
            profile = build_profile(birth, tarot_seed=tarot_seed)
            print(json.dumps(profile))
            
        elif command == "numerology":
            # Numerology only
            from oracle.systems.numerology import compute
            birth_data = input_data["birth_data"]
            chart = compute(
                birth_data["full_name"],
                datetime.fromisoformat(birth_data["local_birth"]).date()
            )
            print(json.dumps(chart.to_dict()))
            
        elif command == "astrology":
            # Western astrology
            from oracle.ephemeris.skyfield_provider import SkyfieldProvider
            
            birth_data = input_data["birth_data"]
            birth = BirthData(
                full_name=birth_data["full_name"],
                local_birth=datetime.fromisoformat(birth_data["local_birth"]),
                utc_offset_hours=birth_data["utc_offset_hours"],
                latitude=birth_data.get("latitude"),
                longitude=birth_data.get("longitude"),
            )
            
            provider = SkyfieldProvider()
            birth_utc = birth.to_utc()
            positions = provider.positions(birth_utc)
            
            from oracle.systems.astrology import compute
            natal = compute(positions)
            print(json.dumps(natal.to_dict()))
            
        elif command == "jyotish":
            # Jyotish (Vedic) astrology with ayanamsha
            from oracle.ephemeris.skyfield_provider import SkyfieldProvider
            from oracle.systems.astrology import compute, sign_of, calculate_ayanamsha
            
            birth_data = input_data["birth_data"]
            ayanamsha_type = input_data.get("ayanamsha", "lahiri")  # lahiri, raman, fagan-bradley
            
            birth = BirthData(
                full_name=birth_data["full_name"],
                local_birth=datetime.fromisoformat(birth_data["local_birth"]),
                utc_offset_hours=birth_data["utc_offset_hours"],
                latitude=birth_data.get("latitude"),
                longitude=birth_data.get("longitude"),
            )
            
            provider = SkyfieldProvider()
            birth_utc = birth.to_utc()
            positions = provider.positions(birth_utc)
            
            # Calculate precise ayanamsha for the birth date
            offset = calculate_ayanamsha(birth_utc, ayanamsha_type)
            
            # Apply ayanamsha to get sidereal positions
            sidereal_positions = {}
            for name, pos in positions.items():
                sidereal_longitude = (pos.longitude - offset) % 360
                sidereal_positions[name] = type(pos)(
                    name=pos.name,
                    longitude=sidereal_longitude,
                    latitude=pos.latitude,
                    distance_au=pos.distance_au,
                    retrograde=pos.retrograde
                )
            
            natal = compute(sidereal_positions)
            
            # Calculate nakshatras (27 lunar mansions)
            nakshatras = [
                "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira",
                "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
                "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati",
                "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
                "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
                "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"
            ]
            
            moon_nakshatra_idx = int(sidereal_positions["moon"].longitude // (360 / 27)) % 27
            moon_nakshatra = nakshatras[moon_nakshatra_idx]
            
            result = natal.to_dict()
            result["ayanamsha_used"] = ayanamsha_type
            result["ayanamsha_value"] = round(offset, 4)
            result["nakshatras"] = {
                "moon": moon_nakshatra,
                "moon_pada": int((sidereal_positions["moon"].longitude % (360 / 27)) / (360 / 27 / 4)) + 1
            }
            print(json.dumps(result))
            
        elif command == "human_design":
            # Human Design
            from oracle.ephemeris.skyfield_provider import SkyfieldProvider
            
            birth_data = input_data["birth_data"]
            birth = BirthData(
                full_name=birth_data["full_name"],
                local_birth=datetime.fromisoformat(birth_data["local_birth"]),
                utc_offset_hours=birth_data["utc_offset_hours"],
                latitude=birth_data.get("latitude"),
                longitude=birth_data.get("longitude"),
            )
            
            provider = SkyfieldProvider()
            birth_utc = birth.to_utc()
            
            from oracle.systems.human_design import compute
            hd = compute(provider, birth_utc)
            print(json.dumps(hd.to_dict()))
            
        elif command == "doshas":
            # Ayurvedic dosha assessment
            answers = input_data.get("answers", {})
            result = doshas.score(answers)
            print(json.dumps(result.to_dict()))
            
        elif command == "dosha_questions":
            # Get dosha questionnaire
            print(json.dumps(doshas.SAMPLE_QUESTIONS))

        elif command == "daily_cards":
            print(json.dumps(card_catalog()))

        elif command in ("daily_preview", "daily_interpret"):
            profile = input_data.get("profile") or {}
            packet = preview(
                input_data["reading_date"],
                input_data["utc_offset_hours"],
                input_data.get("cards") or [],
                profile,
            )
            if command == "daily_preview":
                print(json.dumps(packet))
            else:
                written = interpret_daily(packet)
                packet["interpretation_status"] = written["interpretation_status"]
                print(json.dumps({
                    "reading_data": packet,
                    "interpretation": written["interpretation"],
                    "interpretation_status": written["interpretation_status"],
                }))

        else:
            print(json.dumps({"error": f"Unknown command: {command}"}), file=sys.stderr)
            sys.exit(1)
            
    except DailyError as e:
        print(json.dumps({"error": e.code, "message": e.message}), file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
