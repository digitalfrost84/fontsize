"""Core geometric and typographic calculation engine.

All physical dimensions use exact SI / DTP conversions:
    1 inch = 25.4 mm
    1 DTP point (pt) = 25.4 / 72 mm = 0.352777... mm
    1 CSS reference pixel @ 100% OS scaling = 1/96 inch = 0.75 DTP pt
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass, field
from typing import Dict, List, Literal, Optional

from .fonts import FontMetrics, get_font
from .standards import LightingLevel, PRESETS, StandardPreset, get_preset, list_presets

MM_PER_INCH = 25.4
PT_PER_INCH = 72.0
MM_PER_PT = MM_PER_INCH / PT_PER_INCH  # 0.3527777777777778
CSS_DPI = 96.0
CSS_PX_PER_PT = CSS_DPI / PT_PER_INCH  # 4/3

InputUnit = Literal["ui_pt", "phys_pt", "css_px", "dev_px", "x_mm", "cap_mm"]
ComplianceStatus = Literal["pass", "marginal", "fail", "large"]


@dataclass(frozen=True)
class DisplayConfig:
    """Physical display parameters and OS UI scaling."""

    ppi_native: float = 96.0
    scale_factor: float = 1.0
    diagonal_in: Optional[float] = None
    width_px: Optional[int] = None
    height_px: Optional[int] = None

    def __post_init__(self) -> None:
        if self.ppi_native <= 0:
            raise ValueError("Native PPI must be greater than 0.")
        if self.scale_factor <= 0:
            raise ValueError("Scale factor must be greater than 0.")

    @property
    def logical_ppi(self) -> float:
        """Effective physical pixels per logical inch divided by OS scaling."""
        return self.ppi_native / self.scale_factor

    @property
    def ui_scale_compensation(self) -> float:
        """Ratio of scaled display density to the 96-DPI OS/CSS assumption.

        > 1.0 means native text renders physically smaller than nominal pt
        (so UI pt must be increased to achieve the same physical height).
        """
        return self.logical_ppi / CSS_DPI


def ppi_from_diagonal(diagonal_in: float, width_px: int, height_px: int) -> float:
    """Compute native panel PPI from screen diagonal (inches) and pixel resolution."""
    if diagonal_in <= 0 or width_px <= 0 or height_px <= 0:
        raise ValueError("Diagonal and resolution dimensions must be positive.")
    return math.hypot(width_px, height_px) / diagonal_in


def height_mm_from_arcmin(arcmin: float, distance_cm: float) -> float:
    """Exact chord height [mm] subtending `arcmin` at viewing distance `distance_cm`."""
    if distance_cm <= 0:
        raise ValueError("Viewing distance must be greater than 0.")
    if arcmin <= 0:
        raise ValueError("Visual angle must be greater than 0.")
    distance_mm = distance_cm * 10.0
    angle_rad = math.radians(arcmin / 60.0)
    return 2.0 * distance_mm * math.tan(angle_rad / 2.0)


def arcmin_from_height_mm(height_mm: float, distance_cm: float) -> float:
    """Exact visual angle [arcmin] subtended by `height_mm` at `distance_cm`."""
    if distance_cm <= 0:
        raise ValueError("Viewing distance must be greater than 0.")
    if height_mm <= 0:
        raise ValueError("Height must be greater than 0.")
    distance_mm = distance_cm * 10.0
    angle_rad = 2.0 * math.atan(height_mm / (2.0 * distance_mm))
    return math.degrees(angle_rad) * 60.0


@dataclass(frozen=True)
class StandardEvaluation:
    """Compliance result of an achieved text size against one normative preset."""

    preset_id: str
    standard_group: str
    standard_code: str
    reference: str
    required_arcmin: float
    actual_arcmin: float
    ratio: float  # actual / required
    status: ComplianceStatus

    def to_dict(self) -> Dict[str, object]:
        return asdict(self)


@dataclass(frozen=True)
class CalculationResult:
    """Complete typographic and ergonomic result for a forward calculation."""

    preset_id: str
    standard_group: str
    standard_code: str
    reference: str
    distance_cm: float
    visus: float
    lighting: str
    klv_factor: float
    font_name: str
    x_ratio: float
    cap_ratio: float
    ppi_native: float
    scale_factor: float
    # Visual angles
    base_arcmin: float
    target_arcmin: float
    x_angle_arcmin: float
    x_angle_deg: float
    cap_angle_arcmin: float
    cap_angle_deg: float
    # Physical dimensions [mm / DTP pt]
    x_height_mm: float
    cap_height_mm: float
    font_body_mm: float
    pt_physical: float
    # Screen dimensions [device px / logical CSS px / UI pt]
    x_height_dev_px: float
    cap_height_dev_px: float
    font_dev_px: float
    x_height_css_px: float
    cap_height_css_px: float
    font_css_px: float
    pt_ui: float
    # Diagnostics
    warnings: List[str] = field(default_factory=list)
    evaluations: List[StandardEvaluation] = field(default_factory=list)

    def to_dict(self) -> Dict[str, object]:
        data = asdict(self)
        data["evaluations"] = [e.to_dict() for e in self.evaluations]
        return data


@dataclass(frozen=True)
class CheckResult:
    """Reverse-mode evaluation result for a user-supplied font size."""

    input_value: float
    input_unit: InputUnit
    distance_cm: float
    visus: float
    lighting: str
    font_name: str
    x_ratio: float
    cap_ratio: float
    ppi_native: float
    scale_factor: float
    # Resulting visual angles
    x_angle_arcmin: float
    x_angle_deg: float
    cap_angle_arcmin: float
    cap_angle_deg: float
    # Resulting physical & screen sizes
    x_height_mm: float
    cap_height_mm: float
    font_body_mm: float
    pt_physical: float
    x_height_dev_px: float
    cap_height_dev_px: float
    font_dev_px: float
    x_height_css_px: float
    cap_height_css_px: float
    font_css_px: float
    pt_ui: float
    # Cross-standard check
    warnings: List[str] = field(default_factory=list)
    evaluations: List[StandardEvaluation] = field(default_factory=list)

    def to_dict(self) -> Dict[str, object]:
        data = asdict(self)
        data["evaluations"] = [e.to_dict() for e in self.evaluations]
        return data


def _evaluate_against_standards(
    x_angle_arcmin: float,
    cap_angle_arcmin: float,
    visus: float,
    lighting: LightingLevel,
    apply_klv_to_all: bool = False,
) -> List[StandardEvaluation]:
    """Compare achieved x-height and cap-height visual angles against key standards."""
    eval_ids = [
        "din1450_consult",
        "din1450_body",
        "din1450_display",
        "iso9241_min",
        "iso9241_rec",
        "hfes100_min",
        "hfes100_rec",
        "legge_cps",
        "legge_comfort",
    ]
    evaluations: List[StandardEvaluation] = []
    for pid in eval_ids:
        preset = PRESETS[pid]
        k = preset.correction_factor(visus, lighting, apply_klv_to_all=apply_klv_to_all)
        req = preset.base_arcmin * k
        # Presets that specify a recommended band (e.g. ISO 9241-303 20'-22',
        # ANSI/HFES 22'-30') are met from the band's lower edge, not its midpoint.
        if preset.max_arcmin is not None and preset.max_arcmin < 60.0 and preset.min_arcmin < preset.base_arcmin:
            req = preset.min_arcmin * k
        actual = x_angle_arcmin if preset.reference == "x_height" else cap_angle_arcmin
        ratio = actual / req

        if pid == "legge_cps" and actual > 120.0:
            status: ComplianceStatus = "large"
        elif ratio >= 0.98:
            status = "pass"
        elif ratio >= 0.85:
            status = "marginal"
        else:
            status = "fail"

        evaluations.append(
            StandardEvaluation(
                preset_id=preset.id,
                standard_group=preset.standard_group,
                standard_code=preset.standard_code,
                reference=preset.reference,
                required_arcmin=req,
                actual_arcmin=actual,
                ratio=ratio,
                status=status,
            )
        )
    return evaluations


def _collect_warnings(
    preset: Optional[StandardPreset],
    distance_cm: float,
    visus: float,
    x_angle_arcmin: float,
    x_height_dev_px: float,
) -> List[str]:
    """Generate machine-readable warning codes for UI & CLI localization."""
    warnings: List[str] = []
    if x_height_dev_px < 9.0:
        warnings.append("low_device_px")
    if visus < 0.4 and (preset is None or preset.id != "din1450_signage"):
        warnings.append("visus_below_04")
    if preset is not None and preset.min_distance_cm is not None and distance_cm < preset.min_distance_cm:
        warnings.append("signage_close_distance")
    if preset is not None and preset.id == "din1450_signage" and visus > 0.15:
        warnings.append("signage_visus_hint")
    if x_angle_arcmin > 120.0:
        warnings.append("above_fluent_range")
    elif x_angle_arcmin < 12.0:
        warnings.append("below_legge_cps")
    return warnings


def _derive_sizes_from_body_mm(
    font_body_mm: float,
    x_ratio: float,
    cap_ratio: float,
    display: DisplayConfig,
) -> Dict[str, float]:
    """Compute all physical and display metrics from em-square body size [mm]."""
    x_height_mm = font_body_mm * x_ratio
    cap_height_mm = font_body_mm * cap_ratio
    pt_physical = font_body_mm / MM_PER_PT

    dev_px_per_mm = display.ppi_native / MM_PER_INCH
    font_dev_px = font_body_mm * dev_px_per_mm
    x_height_dev_px = x_height_mm * dev_px_per_mm
    cap_height_dev_px = cap_height_mm * dev_px_per_mm

    font_css_px = font_dev_px / display.scale_factor
    x_height_css_px = x_height_dev_px / display.scale_factor
    cap_height_css_px = cap_height_dev_px / display.scale_factor
    pt_ui = font_css_px / CSS_PX_PER_PT

    return {
        "x_height_mm": x_height_mm,
        "cap_height_mm": cap_height_mm,
        "font_body_mm": font_body_mm,
        "pt_physical": pt_physical,
        "x_height_dev_px": x_height_dev_px,
        "cap_height_dev_px": cap_height_dev_px,
        "font_dev_px": font_dev_px,
        "x_height_css_px": x_height_css_px,
        "cap_height_css_px": cap_height_css_px,
        "font_css_px": font_css_px,
        "pt_ui": pt_ui,
    }


def calculate_for_preset(
    preset_id: str,
    distance_cm: float = 70.0,
    visus: float = 0.7,
    lighting: LightingLevel = "good",
    font: Optional[FontMetrics] = None,
    x_ratio: Optional[float] = None,
    cap_ratio: Optional[float] = None,
    display: Optional[DisplayConfig] = None,
    apply_klv_to_all: bool = False,
) -> CalculationResult:
    """Forward calculation: target standard -> physical & screen font sizes."""
    preset = get_preset(preset_id)
    disp = display or DisplayConfig()
    font_obj = font or get_font("generic")
    xr = x_ratio if x_ratio is not None else font_obj.x_ratio
    cr = cap_ratio if cap_ratio is not None else font_obj.cap_ratio
    if xr <= 0 or cr <= 0 or xr > 1.2 or cr > 1.2:
        raise ValueError("x_ratio and cap_ratio must be positive ratios (typically 0.35 - 0.80).")

    klv = preset.correction_factor(visus, lighting, apply_klv_to_all=apply_klv_to_all)
    target_arcmin = preset.base_arcmin * klv
    target_mm = height_mm_from_arcmin(target_arcmin, distance_cm)

    if preset.reference == "x_height":
        font_body_mm = target_mm / xr
    else:
        font_body_mm = target_mm / cr

    metrics = _derive_sizes_from_body_mm(font_body_mm, xr, cr, disp)
    x_angle_arcmin = arcmin_from_height_mm(metrics["x_height_mm"], distance_cm)
    cap_angle_arcmin = arcmin_from_height_mm(metrics["cap_height_mm"], distance_cm)

    warnings = _collect_warnings(
        preset=preset,
        distance_cm=distance_cm,
        visus=visus,
        x_angle_arcmin=x_angle_arcmin,
        x_height_dev_px=metrics["x_height_dev_px"],
    )
    evaluations = _evaluate_against_standards(
        x_angle_arcmin=x_angle_arcmin,
        cap_angle_arcmin=cap_angle_arcmin,
        visus=visus,
        lighting=lighting,
        apply_klv_to_all=apply_klv_to_all,
    )

    return CalculationResult(
        preset_id=preset.id,
        standard_group=preset.standard_group,
        standard_code=preset.standard_code,
        reference=preset.reference,
        distance_cm=distance_cm,
        visus=visus,
        lighting=lighting,
        klv_factor=klv,
        font_name=font_obj.name,
        x_ratio=xr,
        cap_ratio=cr,
        ppi_native=disp.ppi_native,
        scale_factor=disp.scale_factor,
        base_arcmin=preset.base_arcmin,
        target_arcmin=target_arcmin,
        x_angle_arcmin=x_angle_arcmin,
        x_angle_deg=x_angle_arcmin / 60.0,
        cap_angle_arcmin=cap_angle_arcmin,
        cap_angle_deg=cap_angle_arcmin / 60.0,
        warnings=warnings,
        evaluations=evaluations,
        **metrics,
    )


def check_font_size(
    value: float,
    unit: InputUnit = "ui_pt",
    distance_cm: float = 70.0,
    visus: float = 0.7,
    lighting: LightingLevel = "good",
    font: Optional[FontMetrics] = None,
    x_ratio: Optional[float] = None,
    cap_ratio: Optional[float] = None,
    display: Optional[DisplayConfig] = None,
    apply_klv_to_all: bool = False,
) -> CheckResult:
    """Reverse calculation: given font size -> visual angles and multi-standard audit."""
    if value <= 0:
        raise ValueError("Font size value must be greater than 0.")
    disp = display or DisplayConfig()
    font_obj = font or get_font("generic")
    xr = x_ratio if x_ratio is not None else font_obj.x_ratio
    cr = cap_ratio if cap_ratio is not None else font_obj.cap_ratio
    if xr <= 0 or cr <= 0:
        raise ValueError("x_ratio and cap_ratio must be positive.")

    dev_px_per_mm = disp.ppi_native / MM_PER_INCH

    if unit == "ui_pt":
        font_css_px = value * CSS_PX_PER_PT
        font_body_mm = (font_css_px * disp.scale_factor) / dev_px_per_mm
    elif unit == "css_px":
        font_body_mm = (value * disp.scale_factor) / dev_px_per_mm
    elif unit == "dev_px":
        font_body_mm = value / dev_px_per_mm
    elif unit == "phys_pt":
        font_body_mm = value * MM_PER_PT
    elif unit == "x_mm":
        font_body_mm = value / xr
    elif unit == "cap_mm":
        font_body_mm = value / cr
    else:
        raise ValueError(f"Unsupported unit: {unit!r}")

    metrics = _derive_sizes_from_body_mm(font_body_mm, xr, cr, disp)
    x_angle_arcmin = arcmin_from_height_mm(metrics["x_height_mm"], distance_cm)
    cap_angle_arcmin = arcmin_from_height_mm(metrics["cap_height_mm"], distance_cm)

    warnings = _collect_warnings(
        preset=None,
        distance_cm=distance_cm,
        visus=visus,
        x_angle_arcmin=x_angle_arcmin,
        x_height_dev_px=metrics["x_height_dev_px"],
    )
    evaluations = _evaluate_against_standards(
        x_angle_arcmin=x_angle_arcmin,
        cap_angle_arcmin=cap_angle_arcmin,
        visus=visus,
        lighting=lighting,
        apply_klv_to_all=apply_klv_to_all,
    )

    return CheckResult(
        input_value=value,
        input_unit=unit,
        distance_cm=distance_cm,
        visus=visus,
        lighting=lighting,
        font_name=font_obj.name,
        x_ratio=xr,
        cap_ratio=cr,
        ppi_native=disp.ppi_native,
        scale_factor=disp.scale_factor,
        x_angle_arcmin=x_angle_arcmin,
        x_angle_deg=x_angle_arcmin / 60.0,
        cap_angle_arcmin=cap_angle_arcmin,
        cap_angle_deg=cap_angle_arcmin / 60.0,
        warnings=warnings,
        evaluations=evaluations,
        **metrics,
    )


def compare_presets(
    distance_cm: float = 70.0,
    visus: float = 0.7,
    lighting: LightingLevel = "good",
    font: Optional[FontMetrics] = None,
    x_ratio: Optional[float] = None,
    cap_ratio: Optional[float] = None,
    display: Optional[DisplayConfig] = None,
    preset_ids: Optional[List[str]] = None,
    apply_klv_to_all: bool = False,
) -> List[CalculationResult]:
    """Calculate results across all (or selected) standards for side-by-side comparison."""
    ids = preset_ids or [p.id for p in list_presets()]
    return [
        calculate_for_preset(
            preset_id=pid,
            distance_cm=distance_cm,
            visus=visus,
            lighting=lighting,
            font=font,
            x_ratio=x_ratio,
            cap_ratio=cap_ratio,
            display=display,
            apply_klv_to_all=apply_klv_to_all,
        )
        for pid in ids
    ]
