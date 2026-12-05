import math
from typing import Dict, List, Tuple, Optional

"""-------------------------------------------------------------------------
Font‑size calculator based on visual angle (DIN/ISO/ANSI compliant)
Now with SCALE_FACTOR awareness: simply set SCALE_FACTOR to your OS/UI
zoom level (e.g. 1.25 for 125 %) and the script outputs **logical**
CSS pixels that, after OS scaling, halten den gewünschten Sehwinkel.
-------------------------------------------------------------------------"""

# =============================
# 1)  CONFIGURATION CONSTANTS
# =============================

VIEW_DISTANCE_CM = 70            # Distance eye‑to‑display [cm]
VISUAL_ACUITY    = 1.0           # 1.0 = 20/20 vision
MS_RATIO         = 0.47          # x‑height / point‑size ratio (≈ for many UI fonts)
PPI              = 93            # *Native* pixels‑per‑inch of the panel
SCALE_FACTOR     = 1.25          # Windows "Scale" or macOS "UI scaling" (1.25 → 125 %)
TEXT_TYPES: Optional[List[str]] = None  # e.g. ["BodyText"]; None → all types
LIGHTING         = "good"        # Ambient light category: "good", "medium", "poor"

# Minimum visual angles per text category (arc‑minutes)
# These follow DIN 1450 / ISO 9241 & HFES recommendations
MIN_ANGLES = {
    "DisplayHeadline": 24,   # ≈ 0.40°
    "LabelText"      : 12,   # small captions / UI controls
    "BodyText"       : 16,   # continuous reading text
}

# --------------------------------------------------------
# 2)  Luminance / acuity correction factors (DIN 1450 Annex A)
# --------------------------------------------------------
KLV_TABLE = {
    #   visus:  good   medium  poor  (lighting)
    1.0: {"good": 1.0,  "medium": 1.1,  "poor": 1.2},
    0.7: {"good": 1.2,  "medium": 1.3,  "poor": 1.4},
    0.5: {"good": 1.4,  "medium": 1.5,  "poor": 1.6},
    0.4: {"good": 1.75, "medium": 1.75, "poor": 1.75},
}

# ========================================================
# 3)  CORE GEOMETRY ROUTINES
# ========================================================

def calculate_xheight_mm(visual_angle_deg: float,
                         distance_cm: float,
                         acuity: float,
                         lighting: str) -> float:
    """Return required x‑height in **millimetres** for a given visual angle."""
    angle_rad = math.radians(visual_angle_deg)
    base_mm = 2 * (distance_cm * 10) * math.tan(angle_rad / 2)  # chord length
    klv = get_klv_factor(acuity, lighting)
    return base_mm * klv


def get_klv_factor(acuity: float, lighting: str) -> float:
    """Linear interpolation / extrapolation of KLV_TABLE."""
    levels = sorted(KLV_TABLE.keys())
    if acuity <= levels[0]:
        low, high = levels[0], levels[1]
    elif acuity >= levels[-1]:
        low, high = levels[-2], levels[-1]
    else:
        for i in range(len(levels) - 1):
            if levels[i] <= acuity <= levels[i + 1]:
                low, high = levels[i], levels[i + 1]
                break
    t = (acuity - low) / (high - low)
    return KLV_TABLE[low][lighting] + t * (KLV_TABLE[high][lighting] - KLV_TABLE[low][lighting])


def compute_metrics(xheight_mm: float,
                    ms_ratio: float,
                    effective_ppi: float) -> Tuple[float, float, float]:
    """Convert physical x‑height (mm) → typographic units (pt / CSS px / device px)."""
    # 1 pt = 0.3528 mm
    point_size_pt = xheight_mm / ms_ratio / 0.3528
    # CSS/logical pixels at current DPI density
    css_pixels = point_size_pt * (effective_ppi / 72)
    # Physical pixel count for x‑height
    x_pixels = xheight_mm * (effective_ppi / 25.4)
    return point_size_pt, css_pixels, x_pixels

# ========================================================
# 4)  PUBLIC API
# ========================================================

def calculate_for_type(distance_cm: float,
                       acuity: float,
                       ms_ratio: float,
                       ppi: float,
                       scale_factor: float,
                       text_type: str,
                       lighting: str) -> Dict[str, str]:
    """Compute typographic recommendations for a single text type."""
    arc_min = MIN_ANGLES[text_type]
    angle_deg = arc_min / 60.0
    x_mm = calculate_xheight_mm(angle_deg, distance_cm, acuity, lighting)

    # Account for OS/UI scaling → work with effective logical PPI
    eff_ppi = ppi / scale_factor

    pt, css_px, x_pixels = compute_metrics(x_mm, ms_ratio, eff_ppi)

    def _fmt(v: float) -> str:
        return f"{v:.2f}"

    return {
        "Text type"      : text_type,
        "x‑height (mm)"  : _fmt(x_mm),
        "x‑height (px)"  : _fmt(x_pixels),
        "Font size (pt)" : _fmt(pt),
        "Font size (px)" : _fmt(css_px),
        "Visual angle (°)": _fmt(angle_deg),
        "Visual angle (′)": _fmt(angle_deg * 60),
    }


def calculate_all(distance_cm: float,
                  acuity: float,
                  ms_ratio: float,
                  ppi: float,
                  scale_factor: float,
                  types: Optional[List[str]],
                  lighting: str) -> Tuple[Dict[str, str], List[Dict[str, str]]]:
    """Return settings summary + list of per‑type metric dictionaries."""
    text_types = types or list(MIN_ANGLES.keys())

    settings = {
        "Viewing distance" : f"{distance_cm} cm",
        "Visual acuity"    : acuity,
        "x‑height ratio"   : ms_ratio,
        "Native resolution": f"{ppi} ppi",
        "Scaling"          : f"×{scale_factor} (OS UI)",
        "Effective PPI"    : f"{ppi / scale_factor:.1f}",
        "Lighting"         : lighting,
        "Text types"       : ", ".join(text_types),
    }

    results = [
        calculate_for_type(distance_cm, acuity, ms_ratio, ppi, scale_factor, t, lighting)
        for t in text_types
    ]
    return settings, results


# ========================================================
# 5)  REPORTING UTILITIES
# ========================================================

def print_report(settings: Dict[str, str], results: List[Dict[str, str]]) -> None:
    """Pretty console output."""
    key_width = max(len(k) for k in settings.keys()) + 2
    for k, v in settings.items():
        print(f"{k:{key_width}}: {v}")
    print("\nResults:")
    for r in results:
        print("  " + "-" * (key_width + 20))
        for k, v in r.items():
            print(f"{k:{key_width}}: {v}")
    print()


# ========================================================
# 6)  CLI ENTRY POINT
# ========================================================

if __name__ == "__main__":
    cfg, data = calculate_all(
        distance_cm = VIEW_DISTANCE_CM,
        acuity       = VISUAL_ACUITY,
        ms_ratio     = MS_RATIO,
        ppi          = PPI,
        scale_factor = SCALE_FACTOR,
        types        = TEXT_TYPES,
        lighting     = LIGHTING,
    )
    print_report(cfg, data)

"""
FONT              X‑HEIGHT RATIO
--------------------------------
Tahoma            0.545
Verdana           0.545
Comic Sans MS     0.532
Helvetica         0.523
Trebuchet MS      0.523
Arial             0.519
Arial Unicode MS  0.518
Georgia           0.481
Calibri           0.466
Cambria           0.466
Candara           0.463
Times New Roman   0.448
Code2000          0.444
Courier           0.425
Courier New       0.423
Garamond          0.384
"""
