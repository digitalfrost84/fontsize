import math
from typing import Dict, List, Tuple, Optional

""" Edit config here """
VIEW_DISTANCE_CM = 70            # Distance from eye to display [cm]
VISUAL_ACUITY = 1.0              # 1.0 = normal vision (20/20)
MS_RATIO = 0.47                  # x-height / point-size ratio for values see EOF
PPI = 93                         # Virtual display resolution (pixels per inch)
SCALE_FACTOR = 1.5               # Windows "Scale" or macOS "UI scaling"
TEXT_TYPES: Optional[List[str]] = None  # e.g. ['BodyText']; None = all types
LIGHTING = 'good'                # Lighting conditions: 'good', 'medium', 'poor'

""" Minimal viewing angles α_min in decimal arc-minutes

DIN 1450 for print media specifies:
                    Arc Minutes Arc Degrees
    DisplayHeadline     24.0′       0.4°
    LabelText           18.0′       0.3°
    BodyText            16.0′       0.266667°
    
Other results I found are:    

    DisplayHeadline     22.0′       0.366666°
    LabelText           10.0′       0.166667°
    BodyText            16.0′       0.266667°
    
leserlich.info uses modified values for screens:
    DisplayHeadline     14.0′       0.233333°     
    LabelText           7.0′        0.116667°
    BodyText            9′10″       0.151667°

https://www.imarc.com/blog/best-font-size-for-any-device

    The “x-height critical size” of text—in other words,
    the minimum size—is about 4.5 points at 16″,
    or about 0.2° of visual arc, for readers with 20/20 vision.
    For older readers, this increases to 0.3° (~6 pts);
    for those with much older and less flexible eyes,
    it rises to as much as 1.0° (~20 pts).
    
https://jov.arvojournals.org/article.aspx?articleid=2191906

To achieve 0.2° arctang for body text, we need at least 12′

degrees = arc_minutes / 60
arc_minutes = degrees * 60

Arc minutes (′)  ->  Arc degrees (°)
6.0              ->  0.10
6.6              ->  0.11
7.2              ->  0.12
7.8              ->  0.13
8.4              ->  0.14
9.0              ->  0.15
9.6              ->  0.16
10.2             ->  0.17
10.8             ->  0.18
11.4             ->  0.19           # "Too small!"
12.0             ->  0.20           
12.6             ->  0.21           # A little small, but serviceable.
13.2             ->  0.22
13.8             ->  0.23
14.4             ->  0.24           # Not bad. 
15.0             ->  0.25
15.6             ->  0.26
16.2             ->  0.27           # Nicely readable.
16.8             ->  0.28
17.4             ->  0.29
18.0             ->  0.30          
18.6             ->  0.31           # "Very, very readable. Nice!"
19.2             ->  0.32
19.8             ->  0.33           
20.4             ->  0.34
21.0             ->  0.35
21.6             ->  0.36
22.2             ->  0.37
22.8             ->  0.38
23.4             ->  0.39
24.0             ->  0.40
24.6             ->  0.41
25.2             ->  0.42
25.8             ->  0.43
26.4             ->  0.44
27.0             ->  0.45
27.6             ->  0.46
28.2             ->  0.47
28.8             ->  0.48
29.4             ->  0.49
30.0             ->  0.50         # More makes no sense and will decrease readability

STANDARD_ANGLES = {
    "DIN_1450_min": 16,
    "DIN_1450_rec": 20,
    "ISO_9241_min": 16,
    "ISO_9241_rec": 21,   # Mittelwert 20–22
    "HFES_pref":    23,   # Mittelwert 22–24
}

"""

MIN_ANGLES = {
    'DisplayHeadline': 24,      #
    'LabelText': 10,            # ANSI / HFES-100 non critical info
    'BodyText': 20,             # minimum according to DIN 1450, ANSI / HFES-100
}

""" Don't touch below """

# DIN-1450 luminance/acuity correction (KLV) – Table A.1
# Differential factors based on visual acuity and ambient lighting
KLV_TABLE = {
    1.0: {'good': 1.0,  'medium': 1.1,  'poor': 1.2},
    0.7: {'good': 1.2,  'medium': 1.3,  'poor': 1.4},
    0.5: {'good': 1.4,  'medium': 1.5,  'poor': 1.6},
    0.4: {'good': 1.75, 'medium': 1.75, 'poor': 1.75},
}

CSS_PX_PER_MM = 96 / 25.4            # 3.7795

def px_values(x_mm: float, ppi_physical: float) -> Tuple[float, float]:
    """
    Return a tuple:
      (css_px, device_px)
      css_px   – reference pixels (always 96/in)
      device_px – actual panel pixels after OS scaling
    """
    css_px   = x_mm * CSS_PX_PER_MM
    device_px = x_mm * (ppi_physical / 25.4)
    return css_px, device_px

def calculate_xheight_mm(
    visual_angle_deg: float,
    distance_cm: float,
    acuity: float,
    lighting: str
) -> float:
    """
    Convert a target visual angle (degrees) into an x-height size (mm).

    Steps:
      1. Convert degrees to radians.
      2. Compute chord length at viewing distance.
      3. Apply KLV correction for acuity and lighting.

    Returns:
      Adjusted x-height in millimeters.
    """
    angle_rad = math.radians(visual_angle_deg)
    # Chord length = 2 * R * tan(theta/2), R = distance in mm
    base_mm = 2 * (distance_cm * 10) * math.tan(angle_rad / 2)
    # Factor in luminance/acuity conditions
    klv = get_klv_factor(acuity, lighting)
    return base_mm * klv


''' OLD VERSION USING THE TABLE
def get_klv_factor(acuity: float, lighting: str) -> float:
    """
    Fetch KLV correction factor based on visual acuity and lighting.
    Falls back to lowest acuity bracket if none match.
    """
    # Sort thresholds descending to pick best fit
    for threshold in sorted(KLV_TABLE.keys(), reverse=True):
        if acuity >= threshold:
            return KLV_TABLE[threshold][lighting]
    # Default to smallest defined threshold
    return KLV_TABLE[min(KLV_TABLE)][lighting]'''

def get_klv_factor(acuity: float, lighting: str) -> float:
    """
    Fetch KLV correction factor based on visual acuity and lighting using
    linear interpolation (and extrapolation) between table entries.
    """
    # Sort thresholds ascending
    levels = sorted(KLV_TABLE.keys())
    # If only one level defined, just return it
    if len(levels) < 2:
        return KLV_TABLE[levels[0]][lighting]

    # Determine which two thresholds to interpolate/extrapolate between
    if acuity < levels[0]:
        low, high = levels[0], levels[1]
    elif acuity > levels[-1]:
        low, high = levels[-2], levels[-1]
    else:
        for i in range(len(levels) - 1):
            if levels[i] <= acuity <= levels[i+1]:
                low, high = levels[i], levels[i+1]
                break

    # Get the factor values at these two thresholds
    low_val  = KLV_TABLE[low][lighting]
    high_val = KLV_TABLE[high][lighting]

    # Compute interpolation parameter t in [0…1] (or outside for extrapolation)
    t = (acuity - low) / (high - low)
    return low_val + t * (high_val - low_val)


def compute_metrics(x_mm: float, ms_ratio: float,
                    ppi_phys: float) -> Tuple[float, float, float, float, float]:
    """
    Returns:
        pt_size,   x_height_css_px,  x_height_dev_px,
        font_css_px,  font_dev_px
    """
    pt = x_mm / ms_ratio / 0.3528           # 1 pt = 0.3528 mm

    css_px, dev_px = px_values(x_mm, ppi_phys)     # helper you already have
    font_css_px = pt * (96 / 72)                   # CSS px (= pt · 1⅓)
    font_dev_px = pt * (ppi_phys / 72)             # real panel dots

    return pt, css_px, dev_px, font_css_px, font_dev_px





def format_num(value: float, unit: str,
               decimals: int = 1) -> str:
    """Round & append unit."""
    fmt = f"{{:.{decimals}f}} {{}}"
    return fmt.format(value, unit).rstrip()



def evaluate_visual_arc(
    angle_deg: float
) -> str:
    """
    Provide qualitative feedback for a given visual angle.
    """
    if angle_deg >= 1:
        feedback = "Much, much too large. At this point, reading speed drops."
    elif angle_deg >= 0.5:
        feedback = "Now you're just getting silly."
    elif angle_deg >= 0.31:
        feedback = "Very, very readable. Nice!"
    elif angle_deg >= 0.27:
        feedback = "Nicely readable."
    elif angle_deg >= 0.24:
        feedback = "Not bad."
    elif angle_deg >= 0.21:
        feedback = "A little small, but serviceable."
    elif angle_deg <= 0.19:
        feedback = "Too small!"
    else:
        feedback = "Below critical threshold; likely too small."
    return f"Visual Arc: {angle_deg:.2f}º – {feedback}"

def calculate_for_type(
    distance_cm: float,
    acuity: float,
    ms_ratio: float,
    ppi: float,
    text_type: str,
    lighting: str
) -> Dict[str, str]:
    """
    Compute all metrics for one text type (single α value from MIN_ANGLES).
    """
    arc_min  = MIN_ANGLES[text_type]          # e.g. 9.1 (arc-minutes)
    angle_deg = arc_min / 60.0                # convert to degrees
    x_mm = calculate_xheight_mm(angle_deg, distance_cm, acuity, lighting)




    note = evaluate_visual_arc(angle_deg)     # qualitative verdict
    # identical min/max because we have only one α for this type
    pt, x_css, x_dev, font_css_px, font_dev_px = compute_metrics(
        x_mm, ms_ratio, ppi / SCALE_FACTOR
    )

    # physical monitor PPI after Windows scaling
    ppi_phys = ppi / SCALE_FACTOR  # 74.4 in your case

    scale = SCALE_FACTOR  # e.g. 1.25 for 125 %
    ppi_phys = PPI  # native 93 PPI

    pt_exact = (x_mm * ppi_phys * 0.75) / (25.4 * MS_RATIO * scale)

    return {
        "Text type": text_type,
        "x-height": f"{x_mm:.2f} mm  (target)",
        "Visual angle": f"{angle_deg:.2f}°  /  {angle_deg * 60:.1f}′",

        # single number you actually type in any desktop field
        "Set font size": f"{pt_exact:.1f} pt",

        # diagnostics
        "Device pixels": f"{pt_exact * ppi_phys / 72:.1f} px",
        "Readability": note,
    }


def calculate_all(
    distance_cm: float,
    acuity: float,
    ms_ratio: float,
    ppi: float,
    types: Optional[List[str]],
    lighting: str
) -> Tuple[Dict[str, str], List[Dict[str, str]]]:
    """
    Generate settings summary and metrics for all text types.

    Returns:
      - settings: dict of input parameters
      - results: list of per-type metric dicts
    """
    text_types = types or list(MIN_ANGLES.keys())
    settings = {
        'Viewing distance': f"{distance_cm} cm",
        'Visual acuity': acuity,
        'x-height ratio': ms_ratio,
        'PPI': f"{ppi} ppi",
        'Effective PPI': f"{ppi / SCALE_FACTOR} ppi",
        'Text types': ', '.join(text_types),
        'Lighting': lighting,
    }
    results = [
        calculate_for_type(distance_cm, acuity, ms_ratio, ppi, t, lighting)
        for t in text_types
    ]
    return settings, results


def print_report(
    settings: Dict[str, str],
    results: List[Dict[str, str]]
) -> None:
    """
    Print a formatted report of settings and results to the console.
    """
    all_keys = list(settings.keys()) + [k for r in results for k in r.keys()]
    width = max(len(k) for k in all_keys) + 2
    for key, val in settings.items():
        print(f"{key:>{width}}: {val}")
    print('\nResults:')
    for result in results:
        print('  ' + '-' * (width + 20))
        for key, val in result.items():
            print(f"{key:>{width}}: {val}")
    print()


if __name__ == '__main__':
    # Run calculations using configuration constants
    cfg, data = calculate_all(
        distance_cm=VIEW_DISTANCE_CM,
        acuity=VISUAL_ACUITY,
        ms_ratio=MS_RATIO,
        ppi=PPI,
        types=TEXT_TYPES,
        lighting=LIGHTING
    )
    print_report(cfg, data)

"""
FONT	            X-HEIGHT RATIO
Tahoma	            0.545
Verdana	            0.545
Comics Sans MS	    0.532
Helvetica	        0.523
Trebuchet MS	    0.523
Arial	            0.519
Arial Unicode MS	0.518
Georgia	            0.481
Calibri	            0.466
Cambria	            0.466
Candara	            0.463
Times New Roman	    0.448
Code2000	        0.444
Courier	            0.425
Courier New	        0.423
Garamond	        0.384
"""