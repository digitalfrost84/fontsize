"""Font metrics database (x-height and cap-height ratios) and pure-Python TTF/OTF reader."""

from __future__ import annotations

import os
import struct
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional


@dataclass(frozen=True)
class FontMetrics:
    """Typographic height proportions relative to the em-square (font body size)."""

    id: str
    name: str
    category: str  # sans | serif | mono
    x_ratio: float
    cap_ratio: float
    css_family: str
    source: str = "curated"

    @property
    def x_to_cap(self) -> float:
        return self.x_ratio / self.cap_ratio


# Curated x-height and cap-height ratios (unitsPerEm normalized).
# Includes classic Windows/macOS fonts and modern UI/code fonts.
FONTS: Dict[str, FontMetrics] = {
    "typical": FontMetrics("typical", "Typical Fonts (Median · 0.50 / 0.70)", "sans", 0.500, 0.700, "'Inter', Arial, system-ui, sans-serif"),
    "generic": FontMetrics("generic", "Standard / Generic (0.47 / 0.70)", "sans", 0.470, 0.700, "system-ui, sans-serif"),
    "inter": FontMetrics("inter", "Inter", "sans", 0.545, 0.727, "'Inter', system-ui, sans-serif"),
    "segoe_ui": FontMetrics("segoe_ui", "Segoe UI", "sans", 0.500, 0.700, "'Segoe UI', system-ui, sans-serif"),
    "helvetica": FontMetrics("helvetica", "Helvetica / Neue", "sans", 0.523, 0.714, "'Helvetica Neue', Helvetica, Arial, sans-serif"),
    "arial": FontMetrics("arial", "Arial", "sans", 0.519, 0.716, "Arial, Helvetica, sans-serif"),
    "roboto": FontMetrics("roboto", "Roboto", "sans", 0.528, 0.711, "Roboto, Arial, sans-serif"),
    "ibm_plex_sans": FontMetrics("ibm_plex_sans", "IBM Plex Sans", "sans", 0.516, 0.698, "'IBM Plex Sans', system-ui, sans-serif"),
    "verdana": FontMetrics("verdana", "Verdana", "sans", 0.545, 0.727, "Verdana, sans-serif"),
    "tahoma": FontMetrics("tahoma", "Tahoma", "sans", 0.545, 0.727, "Tahoma, sans-serif"),
    "calibri": FontMetrics("calibri", "Calibri", "sans", 0.466, 0.632, "Calibri, sans-serif"),
    "trebuchet": FontMetrics("trebuchet", "Trebuchet MS", "sans", 0.523, 0.715, "'Trebuchet MS', sans-serif"),
    "candara": FontMetrics("candara", "Candara", "sans", 0.463, 0.639, "Candara, sans-serif"),
    "georgia": FontMetrics("georgia", "Georgia", "serif", 0.481, 0.693, "Georgia, serif"),
    "cambria": FontMetrics("cambria", "Cambria", "serif", 0.466, 0.667, "Cambria, Georgia, serif"),
    "times": FontMetrics("times", "Times New Roman", "serif", 0.448, 0.662, "'Times New Roman', Times, serif"),
    "garamond": FontMetrics("garamond", "Garamond", "serif", 0.384, 0.660, "Garamond, Georgia, serif"),
    "cascadia_code": FontMetrics("cascadia_code", "Cascadia Code / Mono", "mono", 0.526, 0.714, "'Cascadia Code', 'Cascadia Mono', Consolas, monospace"),
    "jetbrains_mono": FontMetrics("jetbrains_mono", "JetBrains Mono", "mono", 0.550, 0.730, "'JetBrains Mono', Consolas, monospace"),
    "consolas": FontMetrics("consolas", "Consolas", "mono", 0.495, 0.638, "Consolas, monospace"),
    "fira_code": FontMetrics("fira_code", "Fira Code", "mono", 0.527, 0.690, "'Fira Code', Consolas, monospace"),
    "courier_new": FontMetrics("courier_new", "Courier New", "mono", 0.423, 0.571, "'Courier New', Courier, monospace"),
}


def get_font(font_key: str) -> FontMetrics:
    """Look up a font by ID or partial name (case-insensitive)."""
    needle = font_key.strip().lower()
    if needle in FONTS:
        return FONTS[needle]
    for font in FONTS.values():
        if font.name.lower() == needle or needle in font.name.lower():
            return font
    available = ", ".join(FONTS.keys())
    raise KeyError(f"Unknown font {font_key!r}. Available: {available}")


def list_fonts() -> List[FontMetrics]:
    """Return all built-in font metric definitions."""
    return list(FONTS.values())


def _read_sfnt_tables(data: bytes, offset: int = 0) -> Dict[str, tuple[int, int]]:
    """Parse SFNT table directory from a TTF/OTF buffer at the given offset."""
    if len(data) < offset + 12:
        raise ValueError("File is too small to be a valid TrueType/OpenType font.")
    sfnt_version, num_tables = struct.unpack_from(">4sH", data, offset)
    if sfnt_version not in (b"\x00\x01\x00\x00", b"OTTO", b"true", b"typ1"):
        raise ValueError(f"Unsupported font header signature: {sfnt_version!r}")

    tables: Dict[str, tuple[int, int]] = {}
    pos = offset + 12
    for _ in range(num_tables):
        if pos + 16 > len(data):
            break
        tag_bytes, _checksum, tbl_offset, tbl_length = struct.unpack_from(">4sIII", data, pos)
        tag = tag_bytes.decode("ascii", errors="replace")
        tables[tag] = (tbl_offset, tbl_length)
        pos += 16
    return tables


def _read_name_record(data: bytes, name_offset: int, target_id: int = 1) -> Optional[str]:
    """Extract a human-readable font family name from the OpenType 'name' table."""
    if name_offset + 6 > len(data):
        return None
    _fmt, count, string_offset = struct.unpack_from(">HHH", data, name_offset)
    storage = name_offset + string_offset
    fallback: Optional[str] = None
    for i in range(count):
        rec_pos = name_offset + 6 + i * 12
        if rec_pos + 12 > len(data):
            break
        platform_id, encoding_id, _lang_id, name_id, length, offset = struct.unpack_from(
            ">HHHHHH", data, rec_pos
        )
        if name_id != target_id:
            continue
        raw = data[storage + offset : storage + offset + length]
        if platform_id == 3 and encoding_id in (1, 10):
            return raw.decode("utf-16-be", errors="replace").strip()
        if platform_id == 1 and encoding_id == 0 and fallback is None:
            fallback = raw.decode("mac_roman", errors="replace").strip()
    return fallback


def inspect_font_file(path: str | Path) -> FontMetrics:
    """Read exact x-height and cap-height ratios directly from a .ttf/.otf/.ttc file.

    Uses the standard OpenType 'head' (unitsPerEm) and 'OS/2' (version >= 2:
    sxHeight, sCapHeight) tables without external dependencies.
    """
    font_path = Path(path)
    if not font_path.exists():
        # Convenience fallback: look inside Windows system fonts directory
        win_fonts = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts" / font_path.name
        if win_fonts.exists():
            font_path = win_fonts
        else:
            raise FileNotFoundError(f"Font file not found: {path}")

    data = font_path.read_bytes()
    if len(data) < 12:
        raise ValueError("Invalid font file (too short).")

    # Support TrueType Collection (.ttc): inspect the first font in the collection
    sfnt_offset = 0
    if data[:4] == b"ttcf":
        if len(data) < 16:
            raise ValueError("Invalid TrueType Collection header.")
        num_fonts = struct.unpack_from(">I", data, 8)[0]
        if num_fonts < 1:
            raise ValueError("Empty TrueType Collection.")
        sfnt_offset = struct.unpack_from(">I", data, 12)[0]

    tables = _read_sfnt_tables(data, sfnt_offset)
    if "head" not in tables or "OS/2" not in tables:
        raise ValueError("Font is missing required 'head' or 'OS/2' table.")

    head_offset, _ = tables["head"]
    units_per_em = struct.unpack_from(">H", data, head_offset + 18)[0]
    if units_per_em == 0:
        raise ValueError("Invalid unitsPerEm (0) in 'head' table.")

    os2_offset, os2_len = tables["OS/2"]
    os2_version = struct.unpack_from(">H", data, os2_offset)[0]
    if os2_version < 2 or os2_len < 90:
        raise ValueError(
            f"OS/2 table version {os2_version} does not store sxHeight/sCapHeight (requires >= 2)."
        )

    # In OS/2 v2+, sxHeight is at byte offset 86 (int16) and sCapHeight at 88 (int16)
    sx_height, s_cap_height = struct.unpack_from(">hh", data, os2_offset + 86)
    if sx_height <= 0 or s_cap_height <= 0:
        raise ValueError(
            f"Font reports non-positive OS/2 metrics (sxHeight={sx_height}, sCapHeight={s_cap_height})."
        )

    family_name = None
    if "name" in tables:
        name_offset, _ = tables["name"]
        family_name = _read_name_record(data, name_offset, target_id=1)

    display_name = family_name or font_path.stem
    x_ratio = round(sx_height / units_per_em, 4)
    cap_ratio = round(s_cap_height / units_per_em, 4)

    return FontMetrics(
        id=font_path.stem.lower(),
        name=display_name,
        category="custom",
        x_ratio=x_ratio,
        cap_ratio=cap_ratio,
        css_family=f"'{display_name}', system-ui, sans-serif",
        source=str(font_path),
    )
