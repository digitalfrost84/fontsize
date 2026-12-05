"""Ergonomic font size calculator (DIN 1450, ISO 9241-303, ANSI/HFES 100, Legge & Bigelow)."""

from .calculator import (
    CalculationResult,
    CheckResult,
    DisplayConfig,
    StandardEvaluation,
    calculate_for_preset,
    check_font_size,
    compare_presets,
    ppi_from_diagonal,
)
from .fonts import FontMetrics, get_font, inspect_font_file, list_fonts
from .standards import LIGHTING_FACTORS, PRESETS, StandardPreset, get_preset, list_presets

__version__ = "1.0.0"

__all__ = [
    "CalculationResult",
    "CheckResult",
    "DisplayConfig",
    "FontMetrics",
    "LIGHTING_FACTORS",
    "PRESETS",
    "StandardEvaluation",
    "StandardPreset",
    "__version__",
    "calculate_for_preset",
    "check_font_size",
    "compare_presets",
    "get_font",
    "get_preset",
    "inspect_font_file",
    "list_fonts",
    "list_presets",
    "ppi_from_diagonal",
]
