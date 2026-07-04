"""
Doshas (Ayurveda) -- a questionnaire, not a birth-data calculation.

Vata / Pitta / Kapha constitution is normally assessed with a quiz: each answer
adds weight to one dosha, and the totals give the person's prakriti (dominant
constitution). So this is just weighted scoring -- no API, no ephemeris.

Replace SAMPLE_QUESTIONS with a full validated questionnaire. Each option maps
to the dosha it scores for.
"""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass

DOSHAS = ("vata", "pitta", "kapha")

# id -> {prompt, options: [(label, dosha)]}
SAMPLE_QUESTIONS = {
    "frame": {
        "prompt": "Your natural body frame is...",
        "options": [("thin / light", "vata"),
                    ("medium / athletic", "pitta"),
                    ("solid / sturdy", "kapha")],
    },
    "appetite": {
        "prompt": "Your appetite is usually...",
        "options": [("irregular / variable", "vata"),
                    ("strong / sharp", "pitta"),
                    ("steady / slow", "kapha")],
    },
    "under_stress": {
        "prompt": "Under stress you tend to feel...",
        "options": [("anxious / scattered / fearful", "vata"),
                    ("irritable / intense / angry", "pitta"),
                    ("withdrawn / heavy / lethargic", "kapha")],
    },
    "sleep_pattern": {
        "prompt": "Your sleep pattern is typically...",
        "options": [("light / interrupted / insomnia", "vata"),
                    ("moderate / sound but can wake alert", "pitta"),
                    ("deep / heavy / hard to wake up", "kapha")],
    },
    "skin_type": {
        "prompt": "Your skin tends to be...",
        "options": [("dry / rough / cool", "vata"),
                    ("warm / oily / prone to rashes", "pitta"),
                    ("cool / damp / thick / smooth", "kapha")],
    },
    "digestion": {
        "prompt": "Your digestion is...",
        "options": [("irregular / gas / bloating", "vata"),
                    ("strong / acidic / loose stools", "pitta"),
                    ("slow / heavy / constipation", "kapha")],
    },
    "body_temperature": {
        "prompt": "You generally feel...",
        "options": [("cold hands and feet", "vata"),
                    ("warm / hot", "pitta"),
                    ("cool / comfortable", "kapha")],
    },
    "speech": {
        "prompt": "Your speech pattern is...",
        "options": [("fast / talkative", "vata"),
                    ("sharp / precise / argumentative", "pitta"),
                    ("slow / measured / soft", "kapha")],
    },
    "memory": {
        "prompt": "Your memory is...",
        "options": [("quick to learn / quick to forget", "vata"),
                    ("sharp / good memory", "pitta"),
                    ("slow to learn / excellent long-term memory", "kapha")],
    },
    "activity_level": {
        "prompt": "Your natural activity level is...",
        "options": [("very active / always moving", "vata"),
                    ("moderate / goal-oriented", "pitta"),
                    ("slow / prefers rest", "kapha")],
    },
    "weather_preference": {
        "prompt": "You prefer weather that is...",
        "options": [("warm / humid", "vata"),
                    ("cool / dry", "pitta"),
                    ("warm / dry", "kapha")],
    },
    "joint_movement": {
        "prompt": "Your joints tend to be...",
        "options": [("stiff / crack / pop", "vata"),
                    ("loose / flexible", "pitta"),
                    ("stable / well-lubricated", "kapha")],
    },
    "emotional_nature": {
        "prompt": "Your emotional nature is...",
        "options": [("enthusiastic / changeable / moody", "vata"),
                    ("intense / passionate / driven", "pitta"),
                    ("calm / content / attached", "kapha")],
    },
    "weight_gain": {
        "prompt": "When you gain weight, it tends to...",
        "options": [("be difficult to gain / stay thin", "vata"),
                    ("gain evenly / lose with effort", "pitta"),
                    ("gain easily / hard to lose", "kapha")],
    },
    "eyes": {
        "prompt": "Your eyes are typically...",
        "options": [("small / nervous / dry", "vata"),
                    ("medium / sharp / sensitive to light", "pitta"),
                    ("large / calm / attractive", "kapha")],
    },
}


@dataclass(frozen=True)
class DoshaResult:
    scores: dict[str, int]
    dominant: str
    secondary: str

    def to_dict(self) -> dict:
        return {"scores": self.scores, "dominant": self.dominant,
                "secondary": self.secondary}


def score(answers: dict[str, str]) -> DoshaResult:
    """answers: {question_id: chosen_option_label}. Returns the constitution."""
    counts = Counter({d: 0 for d in DOSHAS})
    for qid, chosen in answers.items():
        q = SAMPLE_QUESTIONS.get(qid)
        if not q:
            continue
        for label, dosha in q["options"]:
            if label == chosen:
                counts[dosha] += 1
    ranked = counts.most_common()
    return DoshaResult(
        scores=dict(counts),
        dominant=ranked[0][0],
        secondary=ranked[1][0],
    )
