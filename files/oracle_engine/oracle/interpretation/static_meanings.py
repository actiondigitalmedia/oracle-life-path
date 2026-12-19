"""
Static interpretation data loader.

Loads interpretation meanings from JSON files for:
- Numerology (life path, expression, soul urge)
- Western Astrology (signs, planets)
- Vedic Astrology (rashis, nakshatras, grahas)
- Human Design (types, authorities, profiles, centers)
"""

import json
from pathlib import Path
from typing import Dict, Any, Optional

DATA_DIR = Path(__file__).parent.parent / "data"


def _load_json(filename: str) -> Dict[str, Any]:
    """Load a JSON file from the data directory."""
    filepath = DATA_DIR / filename
    if filepath.exists():
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


# Lazy-loaded data caches
_numerology_data: Optional[Dict] = None
_western_signs_data: Optional[Dict] = None
_western_planets_data: Optional[Dict] = None
_vedic_rashis_data: Optional[Dict] = None
_vedic_nakshatras_data: Optional[Dict] = None
_vedic_grahas_data: Optional[Dict] = None
_human_design_data: Optional[Dict] = None


def get_numerology_data() -> Dict:
    global _numerology_data
    if _numerology_data is None:
        _numerology_data = _load_json("numerology_meanings.json")
    return _numerology_data


def get_western_signs() -> Dict:
    global _western_signs_data
    if _western_signs_data is None:
        _western_signs_data = _load_json("western_signs.json")
    return _western_signs_data


def get_western_planets() -> Dict:
    global _western_planets_data
    if _western_planets_data is None:
        _western_planets_data = _load_json("western_planets.json")
    return _western_planets_data


def get_vedic_rashis() -> Dict:
    global _vedic_rashis_data
    if _vedic_rashis_data is None:
        _vedic_rashis_data = _load_json("vedic_rashis.json")
    return _vedic_rashis_data


def get_vedic_nakshatras() -> Dict:
    global _vedic_nakshatras_data
    if _vedic_nakshatras_data is None:
        _vedic_nakshatras_data = _load_json("vedic_nakshatras.json")
    return _vedic_nakshatras_data


def get_vedic_grahas() -> Dict:
    global _vedic_grahas_data
    if _vedic_grahas_data is None:
        _vedic_grahas_data = _load_json("vedic_grahas.json")
    return _vedic_grahas_data


def get_human_design_data() -> Dict:
    global _human_design_data
    if _human_design_data is None:
        _human_design_data = _load_json("human_design_meanings.json")
    return _human_design_data


def interpret_life_path(number: int) -> Dict[str, Any]:
    """Get interpretation for a life path number."""
    data = get_numerology_data()
    life_paths = data.get("life_path", {})
    return life_paths.get(str(number), {
        "name": f"Life Path {number}",
        "interpretation": f"Life path {number} carries unique vibrations."
    })


def interpret_expression(number: int) -> str:
    """Get interpretation for an expression number."""
    data = get_numerology_data()
    expressions = data.get("expression", {})
    return expressions.get(str(number), f"Expression {number} shapes your talents.")


def interpret_soul_urge(number: int) -> str:
    """Get interpretation for a soul urge number."""
    data = get_numerology_data()
    soul_urges = data.get("soul_urge", {})
    return soul_urges.get(str(number), f"Soul urge {number} drives your inner desires.")


def interpret_western_sign(sign: str) -> Dict[str, Any]:
    """Get interpretation for a Western zodiac sign."""
    data = get_western_signs()
    signs = data.get("signs", [])
    for s in signs:
        if s.get("name", "").lower() == sign.lower():
            return s
    return {"name": sign, "interpretation": f"{sign} energy influences this placement."}


def interpret_western_planet(planet: str) -> Dict[str, Any]:
    """Get interpretation for a planet."""
    data = get_western_planets()
    planets = data.get("planets", [])
    for p in planets:
        if p.get("name", "").lower() == planet.lower():
            return p
    return {"name": planet, "interpretation": f"{planet} represents specific life themes."}


def interpret_vedic_rashi(sign: str) -> Dict[str, Any]:
    """Get interpretation for a Vedic rashi."""
    data = get_vedic_rashis()
    rashis = data.get("rashis", [])
    for r in rashis:
        if r.get("english", "").lower() == sign.lower() or r.get("sanskrit", "").lower() == sign.lower():
            return r
    return {"english": sign, "interpretation": f"{sign} rashi influences this placement."}


def interpret_nakshatra(nakshatra_name: str) -> Dict[str, Any]:
    """Get interpretation for a nakshatra."""
    data = get_vedic_nakshatras()
    nakshatras = data.get("nakshatras", [])
    for n in nakshatras:
        if n.get("name", "").lower() == nakshatra_name.lower():
            return n
    return {"name": nakshatra_name, "interpretation": f"{nakshatra_name} nakshatra shapes this lunar placement."}


def interpret_graha(planet: str) -> Dict[str, Any]:
    """Get interpretation for a Vedic graha."""
    data = get_vedic_grahas()
    grahas = data.get("grahas", [])
    for g in grahas:
        if g.get("english", "").lower() == planet.lower() or g.get("sanskrit", "").lower() == planet.lower():
            return g
    return {"english": planet, "interpretation": f"{planet} graha influences this chart."}


def interpret_hd_type(hd_type: str) -> Dict[str, Any]:
    """Get interpretation for a Human Design type."""
    data = get_human_design_data()
    types = data.get("types", {})
    return types.get(hd_type, {
        "description": f"{hd_type} type.",
        "interpretation": f"As a {hd_type}, you have unique gifts and strategy."
    })


def interpret_hd_authority(authority: str) -> Dict[str, Any]:
    """Get interpretation for a Human Design authority."""
    data = get_human_design_data()
    authorities = data.get("authorities", {})
    return authorities.get(authority, {
        "interpretation": f"{authority} authority guides your decision-making."
    })


def interpret_hd_profile(profile: str) -> Dict[str, Any]:
    """Get interpretation for a Human Design profile."""
    data = get_human_design_data()
    profiles = data.get("profiles", {})
    return profiles.get(profile, {
        "name": f"Profile {profile}",
        "interpretation": f"Profile {profile} combines two line energies in your design."
    })


def interpret_hd_center(center: str, is_defined: bool) -> str:
    """Get interpretation for a Human Design center."""
    data = get_human_design_data()
    centers = data.get("centers", {})
    center_data = centers.get(center, {})
    key = "defined" if is_defined else "undefined"
    return center_data.get(key, f"{'Defined' if is_defined else 'Undefined'} {center} center.")


def add_numerology_interpretations(numerology_data: Dict) -> Dict:
    """Add interpretations to numerology data."""
    result = dict(numerology_data)
    
    if "life_path" in result:
        lp = interpret_life_path(result["life_path"])
        result["life_path_interpretation"] = lp
    
    if "expression" in result:
        result["expression_interpretation"] = interpret_expression(result["expression"])
    
    if "soul_urge" in result:
        result["soul_urge_interpretation"] = interpret_soul_urge(result["soul_urge"])
    
    return result


def add_western_interpretations(astrology_data: Dict) -> Dict:
    """Add interpretations to Western astrology data."""
    result = dict(astrology_data)
    
    placements = result.get("placements", [])
    interpretations = {}
    
    # Handle list of placement dicts
    if isinstance(placements, list):
        for placement in placements:
            planet = placement.get("body", "")
            sign = placement.get("sign", "")
            planet_info = interpret_western_planet(planet)
            sign_info = interpret_western_sign(sign)
            
            interpretations[planet] = {
                "planet": planet_info.get("interpretation", ""),
                "sign": sign_info.get("interpretation", ""),
                "combined": f"{planet.capitalize()} in {sign}: The {planet_info.get('type', 'energy').lower()} of {planet.capitalize()} expresses through {sign}'s {sign_info.get('element', 'elemental')} nature."
            }
    
    result["interpretations"] = interpretations
    return result


def add_vedic_interpretations(jyotish_data: Dict) -> Dict:
    """Add interpretations to Vedic/Jyotish astrology data."""
    result = dict(jyotish_data)
    
    placements = result.get("placements", [])
    interpretations = {}
    
    # Handle list of placement dicts
    if isinstance(placements, list):
        for placement in placements:
            planet = placement.get("body", "")
            sign = placement.get("sign", "")
            rashi_info = interpret_vedic_rashi(sign)
            graha_info = interpret_graha(planet)
            
            interpretations[planet] = {
                "graha": graha_info.get("interpretation", ""),
                "rashi": rashi_info.get("interpretation", ""),
                "combined": f"{graha_info.get('sanskrit', planet)} in {rashi_info.get('sanskrit', sign)}: {graha_info.get('karaka', 'influences')} expressed through {rashi_info.get('element', 'elemental').lower()} energy."
            }
    
    # Add nakshatra interpretation
    nakshatras = result.get("nakshatras", {})
    if isinstance(nakshatras, dict) and "moon" in nakshatras:
        nakshatra = nakshatras["moon"]
        nakshatra_info = interpret_nakshatra(nakshatra)
        result["nakshatra_interpretation"] = {
            "name": nakshatra,
            "ruling_planet": nakshatra_info.get("ruling_planet", ""),
            "deity": nakshatra_info.get("deity", ""),
            "interpretation": nakshatra_info.get("interpretation", "")
        }
    
    result["interpretations"] = interpretations
    return result


def add_human_design_interpretations(hd_data: Dict) -> Dict:
    """Add interpretations to Human Design data."""
    result = dict(hd_data)
    
    # Type interpretation
    if "type" in result:
        result["type_interpretation"] = interpret_hd_type(result["type"])
    
    # Authority interpretation
    if "authority" in result:
        result["authority_interpretation"] = interpret_hd_authority(result["authority"])
    
    # Profile interpretation
    if "profile" in result:
        result["profile_interpretation"] = interpret_hd_profile(result["profile"])
    
    # Center interpretations
    center_meanings = {}
    for center in result.get("defined_centers", []):
        center_meanings[center] = {
            "defined": True,
            "interpretation": interpret_hd_center(center, True)
        }
    for center in result.get("undefined_centers", []):
        center_meanings[center] = {
            "defined": False,
            "interpretation": interpret_hd_center(center, False)
        }
    result["center_interpretations"] = center_meanings
    
    return result
