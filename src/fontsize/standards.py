"""Normative font-size standards and visual angle definitions.

Sources verified against primary references:
- DIN 1450:2013-04 & DBSV leserlich.info (https://leserlich.info/schriftgroessenrechner):
  Reference dimension: x-height (Mittellaenge).
  Base visual angles at norm visus 0.7 and good lighting (factor 0.7 / 0.7 = 1.0):
    - Lesetext (Body text):           13.0'
    - Konsultationstext (Consult):    10.0'
    - Schautext (Display headline):   20.0'
    - Signalisationstext (Signage):    9.0' (DBSV recommends visus 0.1 per DIN 32975 -> 63')
  Correction factor: K_LV = lighting_factor / visus
    lighting_factor: good = 0.7, medium = 0.85, poor = 1.0
- ISO 9241-303:2011 (Ergonomics of human-system interaction - Electronic visual displays):
  Reference dimension: cap height (uppercase character height, e.g. 'H').
    - Minimum:     16.0'
    - Recommended: 20.0'-22.0' (nominal midpoint 21.0')
- ANSI/HFES 100-2007 (Section 7.2.6.1 Character Height):
  Reference dimension: character / uppercase height.
    - Minimum (body / general):      16.0'
    - Non-critical / footnotes:      10.0'
    - Recommended (comfortable):     22.0'-30.0' (nominal midpoint 26.0')
- Legge & Bigelow (2011), Journal of Vision 11(5):8
  "Does print size matter for reading? A review of findings from vision science and typography":
  Reference dimension: x-height.
    - Critical Print Size (CPS, 20/20): 12.0' (0.20 deg)
    - Comfortable reading reference:    18.0' (0.30 deg)
    - Fluent reading plateau:           12.0'-120.0' (0.20 deg - 2.00 deg)
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Literal, Optional

ReferenceMetric = Literal["x_height", "cap_height"]
LightingLevel = Literal["good", "medium", "poor"]

# Exact lighting factors from DBSV / leserlich.info DIN 1450 calculator
LIGHTING_FACTORS: Dict[str, float] = {
    "good": 0.70,
    "medium": 0.85,
    "poor": 1.00,
}


@dataclass(frozen=True)
class StandardPreset:
    """Single normative visual-angle specification."""

    id: str
    standard_group: str
    standard_code: str
    reference: ReferenceMetric
    base_arcmin: float
    min_arcmin: Optional[float]
    max_arcmin: Optional[float]
    supports_klv: bool
    norm_visus: float
    min_distance_cm: Optional[float] = None
    recommended_visus: Optional[float] = None
    source_note: str = ""

    def correction_factor(
        self,
        visus: float,
        lighting: LightingLevel,
        apply_klv_to_all: bool = False,
    ) -> float:
        """Compute visual-acuity and lighting correction multiplier."""
        if visus <= 0:
            raise ValueError("Visus must be greater than 0.")
        if lighting not in LIGHTING_FACTORS:
            raise ValueError(f"Unknown lighting level: {lighting!r}")

        if self.supports_klv:
            # Exact DIN 1450 / leserlich.info formula: lighting_factor / visus
            return LIGHTING_FACTORS[lighting] / visus

        if apply_klv_to_all:
            # Optional user-requested K_LV transfer normalized to the standard's norm visus
            light_ratio = LIGHTING_FACTORS[lighting] / LIGHTING_FACTORS["good"]
            return light_ratio * (self.norm_visus / visus)

        return 1.0


PRESETS: Dict[str, StandardPreset] = {
    # --- DIN 1450:2013 / leserlich.info (x-height) ---
    "din1450_body": StandardPreset(
        id="din1450_body",
        standard_group="DIN 1450",
        standard_code="DIN 1450:2013",
        reference="x_height",
        base_arcmin=13.0,
        min_arcmin=13.0,
        max_arcmin=None,
        supports_klv=True,
        norm_visus=0.7,
        source_note="DIN 1450 / leserlich.info (DBSV) — Lesetext, Visus 0.7",
    ),
    "din1450_consult": StandardPreset(
        id="din1450_consult",
        standard_group="DIN 1450",
        standard_code="DIN 1450:2013",
        reference="x_height",
        base_arcmin=10.0,
        min_arcmin=10.0,
        max_arcmin=None,
        supports_klv=True,
        norm_visus=0.7,
        source_note="DIN 1450 / leserlich.info (DBSV) — Konsultationstext, Visus 0.7",
    ),
    "din1450_display": StandardPreset(
        id="din1450_display",
        standard_group="DIN 1450",
        standard_code="DIN 1450:2013",
        reference="x_height",
        base_arcmin=20.0,
        min_arcmin=20.0,
        max_arcmin=None,
        supports_klv=True,
        norm_visus=0.7,
        source_note="DIN 1450 / leserlich.info (DBSV) — Schautext (>= 150% Lesetext)",
    ),
    "din1450_signage": StandardPreset(
        id="din1450_signage",
        standard_group="DIN 1450",
        standard_code="DIN 1450 / DIN 32975",
        reference="x_height",
        base_arcmin=9.0,
        min_arcmin=9.0,
        max_arcmin=None,
        supports_klv=True,
        norm_visus=0.7,
        min_distance_cm=100.0,
        recommended_visus=0.1,
        source_note="DIN 1450 / DIN 32975 — Signalisationstext (>= 1 m; DBSV empfiehlt Visus 0,1)",
    ),
    # --- ISO 9241-303 (cap height) ---
    "iso9241_min": StandardPreset(
        id="iso9241_min",
        standard_group="ISO 9241-303",
        standard_code="ISO 9241-303",
        reference="cap_height",
        base_arcmin=16.0,
        min_arcmin=16.0,
        max_arcmin=22.0,
        supports_klv=False,
        norm_visus=1.0,
        source_note="ISO 9241-303 — Minimum Latin character height (cap height)",
    ),
    "iso9241_rec": StandardPreset(
        id="iso9241_rec",
        standard_group="ISO 9241-303",
        standard_code="ISO 9241-303",
        reference="cap_height",
        base_arcmin=21.0,
        min_arcmin=20.0,
        max_arcmin=22.0,
        supports_klv=False,
        norm_visus=1.0,
        source_note="ISO 9241-303 — Recommended character height 20'-22' (cap height)",
    ),
    # --- ANSI/HFES 100-2007 (character / cap height) ---
    "hfes100_min": StandardPreset(
        id="hfes100_min",
        standard_group="ANSI/HFES 100",
        standard_code="ANSI/HFES 100-2007",
        reference="cap_height",
        base_arcmin=16.0,
        min_arcmin=16.0,
        max_arcmin=30.0,
        supports_klv=False,
        norm_visus=1.0,
        source_note="ANSI/HFES 100-2007 §7.2.6.1 — Minimum body text (16')",
    ),
    "hfes100_rec": StandardPreset(
        id="hfes100_rec",
        standard_group="ANSI/HFES 100",
        standard_code="ANSI/HFES 100-2007",
        reference="cap_height",
        base_arcmin=24.0,
        min_arcmin=22.0,
        max_arcmin=30.0,
        supports_klv=False,
        norm_visus=1.0,
        source_note="ANSI/HFES 100-2007 §7.2.6.1 — Comfortable reading 22'-30'",
    ),
    "hfes100_footnote": StandardPreset(
        id="hfes100_footnote",
        standard_group="ANSI/HFES 100",
        standard_code="ANSI/HFES 100-2007",
        reference="cap_height",
        base_arcmin=10.0,
        min_arcmin=10.0,
        max_arcmin=16.0,
        supports_klv=False,
        norm_visus=1.0,
        source_note="ANSI/HFES 100-2007 §7.2.6.1 — Non-critical / footnotes (10')",
    ),
    # --- Legge & Bigelow 2011 (x-height, vision science) ---
    "legge_cps": StandardPreset(
        id="legge_cps",
        standard_group="Legge & Bigelow",
        standard_code="Legge & Bigelow (2011)",
        reference="x_height",
        base_arcmin=12.0,
        min_arcmin=12.0,
        max_arcmin=120.0,
        supports_klv=False,
        norm_visus=1.0,
        source_note="Legge & Bigelow (JOV 2011) — Critical Print Size (0.20° x-height, 20/20)",
    ),
    "legge_comfort": StandardPreset(
        id="legge_comfort",
        standard_group="Legge & Bigelow",
        standard_code="Legge & Bigelow (2011)",
        reference="x_height",
        base_arcmin=18.0,
        min_arcmin=12.0,
        max_arcmin=120.0,
        supports_klv=False,
        norm_visus=1.0,
        source_note="Legge & Bigelow (JOV 2011) — Comfortable / older-reader reserve (0.30° x-height)",
    ),
}


def get_preset(preset_id: str) -> StandardPreset:
    """Return a preset by ID (case-insensitive)."""
    key = preset_id.strip().lower()
    if key not in PRESETS:
        available = ", ".join(PRESETS.keys())
        raise KeyError(f"Unknown preset {preset_id!r}. Available: {available}")
    return PRESETS[key]


def list_presets() -> List[StandardPreset]:
    """Return all presets in display order."""
    return list(PRESETS.values())
