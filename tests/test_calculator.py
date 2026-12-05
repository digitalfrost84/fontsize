"""Unit and integration tests for the ergonomic font size calculator."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from fontsize.calculator import (
    DisplayConfig,
    MM_PER_PT,
    arcmin_from_height_mm,
    calculate_for_preset,
    check_font_size,
    compare_presets,
    height_mm_from_arcmin,
    ppi_from_diagonal,
)
from fontsize.cli import main as cli_main
from fontsize.fonts import get_font, inspect_font_file
from fontsize.gui.app import FontSizeApi


def test_din1450_matches_leserlich_info_reference() -> None:
    """Verify exact numerical match with leserlich.info DIN 1450 JS formula."""
    # D = 70 cm, Visus = 0.7, lighting = good (0.7), Lesetext = 13'
    res = calculate_for_preset(
        preset_id="din1450_body",
        distance_cm=70.0,
        visus=0.7,
        lighting="good",
        x_ratio=0.47,
        cap_ratio=0.70,
        display=DisplayConfig(ppi_native=96.0, scale_factor=1.0),
    )
    expected_mm = 2.0 * 700.0 * math.tan(13.0 * math.pi / 21600.0)
    assert res.klv_factor == pytest.approx(1.0, rel=1e-6)
    assert res.target_arcmin == pytest.approx(13.0, rel=1e-6)
    assert res.x_height_mm == pytest.approx(expected_mm, rel=1e-6)
    assert res.pt_physical == pytest.approx(expected_mm / 0.47 / MM_PER_PT, rel=1e-6)
    # At 96 PPI & 100% scale, UI pt equals physical pt
    assert res.pt_ui == pytest.approx(res.pt_physical, rel=1e-6)


def test_din1450_visus_and_lighting_factors() -> None:
    """Visus 0.5 -> 1.4x, Visus 0.4 -> 1.75x, Visus 1.0 -> 0.7x (matches leserlich.info)."""
    r_05 = calculate_for_preset("din1450_body", distance_cm=70.0, visus=0.5, lighting="good")
    r_04 = calculate_for_preset("din1450_body", distance_cm=70.0, visus=0.4, lighting="good")
    r_10 = calculate_for_preset("din1450_body", distance_cm=70.0, visus=1.0, lighting="good")
    r_poor = calculate_for_preset("din1450_body", distance_cm=70.0, visus=0.7, lighting="poor")

    assert r_05.klv_factor == pytest.approx(1.4, rel=1e-6)
    assert r_04.klv_factor == pytest.approx(1.75, rel=1e-6)
    assert r_10.klv_factor == pytest.approx(0.7, rel=1e-6)
    assert r_10.target_arcmin == pytest.approx(9.1, rel=1e-6)
    assert r_poor.klv_factor == pytest.approx(1.0 / 0.7, rel=1e-6)


def test_iso9241_uses_cap_height_not_x_height() -> None:
    """ISO 9241-303 specifies 20'-22' cap height, NOT x-height."""
    res = calculate_for_preset(
        preset_id="iso9241_rec",
        distance_cm=70.0,
        visus=0.7,
        lighting="good",
        x_ratio=0.47,
        cap_ratio=0.70,
        display=DisplayConfig(ppi_native=96.0, scale_factor=1.0),
    )
    assert res.reference == "cap_height"
    assert res.klv_factor == pytest.approx(1.0)
    assert res.cap_angle_arcmin == pytest.approx(21.0, rel=1e-5)
    # Corresponding x-height angle must be 21 * (0.47 / 0.70) ≈ 14.1' (close to DIN 1450!)
    assert res.x_angle_arcmin == pytest.approx(21.0 * (0.47 / 0.70), rel=1e-3)
    assert 16.0 < res.pt_physical < 18.0


def test_os_scaling_and_forward_reverse_roundtrip() -> None:
    """Forward calculation followed by reverse check in every unit reproduces exact dimensions."""
    ppi_4k_27 = ppi_from_diagonal(27.0, 3840, 2160)
    assert ppi_4k_27 == pytest.approx(163.178, rel=1e-3)

    disp = DisplayConfig(ppi_native=ppi_4k_27, scale_factor=1.5)
    fwd = calculate_for_preset(
        preset_id="din1450_body",
        distance_cm=70.0,
        visus=0.7,
        lighting="good",
        font=get_font("segoe_ui"),
        display=disp,
    )
    # Identity: pt_ui == pt_physical * (ppi_native / (scale * 96))
    assert fwd.pt_ui == pytest.approx(fwd.pt_physical * (ppi_4k_27 / (1.5 * 96.0)), rel=1e-6)

    for unit, val in [
        ("ui_pt", fwd.pt_ui),
        ("css_px", fwd.font_css_px),
        ("dev_px", fwd.font_dev_px),
        ("phys_pt", fwd.pt_physical),
        ("x_mm", fwd.x_height_mm),
        ("cap_mm", fwd.cap_height_mm),
    ]:
        rev = check_font_size(
            value=val,
            unit=unit,  # type: ignore[arg-type]
            distance_cm=70.0,
            visus=0.7,
            lighting="good",
            font=get_font("segoe_ui"),
            display=disp,
        )
        assert rev.x_height_mm == pytest.approx(fwd.x_height_mm, rel=1e-6)
        assert rev.x_angle_arcmin == pytest.approx(fwd.x_angle_arcmin, rel=1e-6)
        assert rev.cap_angle_arcmin == pytest.approx(fwd.cap_angle_arcmin, rel=1e-6)


def test_geometry_inverse_identity() -> None:
    h = height_mm_from_arcmin(18.5, 65.0)
    back = arcmin_from_height_mm(h, 65.0)
    assert back == pytest.approx(18.5, rel=1e-9)


def test_windows_ttf_os2_parser() -> None:
    """Verify pure-Python OpenType OS/2 table inspection on a real Windows system font."""
    arial = Path(r"C:\Windows\Fonts\arial.ttf")
    if not arial.exists():
        pytest.skip("C:\\Windows\\Fonts\\arial.ttf not present on this machine")
    fm = inspect_font_file(arial)
    assert "Arial" in fm.name
    assert 0.50 < fm.x_ratio < 0.54
    assert 0.70 < fm.cap_ratio < 0.74


def test_cli_calc_check_compare_json(capsys: pytest.CaptureFixture[str]) -> None:
    rc = cli_main(["--lang", "en", "calc", "-p", "din1450_body", "-d", "70", "--diagonal", "27", "--resolution", "3840x2160", "-s", "150%", "--json"])
    assert rc == 0
    data = json.loads(capsys.readouterr().out)
    assert data["preset_id"] == "din1450_body"
    assert data["ppi_native"] == pytest.approx(163.178, rel=1e-3)
    assert data["scale_factor"] == pytest.approx(1.5)

    rc2 = cli_main(["check", "11", "-u", "ui_pt", "-d", "65", "-f", "consolas", "--diagonal", "27", "--resolution", "3840x2160", "-s", "150%", "--json"])
    assert rc2 == 0
    audit = json.loads(capsys.readouterr().out)
    assert len(audit["evaluations"]) >= 7

    rc3 = cli_main(["compare", "-d", "70", "--json"])
    assert rc3 == 0
    rows = json.loads(capsys.readouterr().out)
    assert len(rows) == len(compare_presets(distance_cm=70.0))


def test_gui_api_bridge() -> None:
    api = FontSizeApi(initial_lang="de")
    boot = api.get_bootstrap()
    assert boot["initial_lang"] == "de"
    assert "de" in boot["translations"] and "en" in boot["translations"]
    rec = api.recommend({
        "diagonal_in": 32,
        "width_px": 2560,
        "height_px": 1440,
        "scale_factor": 1.0,
        "distance_cm": 70,
        "font_id": "segoe_ui",
        "visus": 0.7,
        "lighting": "good",
    })
    assert rec["ppi_native"] == pytest.approx(91.79, abs=0.05)
    assert rec["consult"]["pt_ui"] < rec["body"]["pt_ui"] < rec["display"]["pt_ui"]
    calc = api.calculate({"preset_id": "din1450_body", "distance_cm": 70, "visus": 0.7, "lighting": "good", "ppi_native": 96, "scale_factor": 1.0})
    assert calc["target_arcmin"] == pytest.approx(13.0)
    chk = api.check({"value": 11, "unit": "ui_pt", "diagonal_in": 32, "width_px": 2560, "height_px": 1440, "distance_cm": 70, "scale_factor": 1.0})
    assert chk["x_angle_arcmin"] > 0
    assert chk["recommended_body_pt_ui"] > 0
    ppi_res = api.compute_ppi(27.0, 3840, 2160)
    assert ppi_res["ppi"] == pytest.approx(163.18, abs=0.05)


def test_js_engine_matches_python_api() -> None:
    """Verify the standalone GitHub Pages JS engine produces identical numbers to Python."""
    import shutil
    import subprocess

    node = shutil.which("node")
    if not node:
        pytest.skip("node not available on PATH")

    engine_path = Path(__file__).resolve().parents[1] / "src" / "fontsize" / "gui" / "static" / "engine.js"
    payload = {
        "diagonal_in": 32,
        "width_px": 2560,
        "height_px": 1440,
        "scale_factor": 1.25,
        "distance_cm": 70,
        "font_id": "segoe_ui",
        "visus": 0.7,
        "lighting": "good",
        "apply_klv_to_all": False,
        "value": 14.0,
        "unit": "ui_pt",
    }
    script = f"""
    const fs = require('fs');
    const eng = require({json.dumps(str(engine_path))});
    const payload = {json.dumps(payload)};
    const out = {{
      recommend: eng.recommend(payload),
      check: eng.check(payload),
      compare: eng.compare(payload),
      de_keys: Object.keys(eng.TRANSLATIONS.de).sort(),
      en_keys: Object.keys(eng.TRANSLATIONS.en).sort(),
    }};
    console.log(JSON.stringify(out));
    """
    proc = subprocess.run([node, "-e", script], capture_output=True, text=True, check=True)
    js_out = json.loads(proc.stdout)

    api = FontSizeApi(initial_lang="de")
    py_rec = api.recommend(payload)
    py_chk = api.check(payload)
    py_cmp = api.compare(payload)
    py_boot = api.get_bootstrap()

    assert js_out["recommend"]["ppi_native"] == pytest.approx(py_rec["ppi_native"], rel=1e-9)
    for role in ("consult", "body", "display"):
        assert js_out["recommend"][role]["pt_ui"] == pytest.approx(py_rec[role]["pt_ui"], rel=1e-9)
        assert js_out["recommend"]["recommended"][role]["pt_ui"] == pytest.approx(py_rec["recommended"][role]["pt_ui"], rel=1e-9)
        assert js_out["recommend"]["reserve"][role]["pt_ui"] == pytest.approx(py_rec["reserve"][role]["pt_ui"], rel=1e-9)
    assert js_out["check"]["x_angle_arcmin"] == pytest.approx(py_chk["x_angle_arcmin"], rel=1e-9)
    assert js_out["check"]["recommended_body_pt_ui"] == pytest.approx(py_chk["recommended_body_pt_ui"], rel=1e-9)
    assert [e["status"] for e in js_out["check"]["evaluations"]] == [e["status"] for e in py_chk["evaluations"]]
    assert len(js_out["compare"]) == len(py_cmp)
    for j_row, p_row in zip(js_out["compare"], py_cmp):
        assert j_row["preset_id"] == p_row["preset_id"]
        assert j_row["pt_ui"] == pytest.approx(p_row["pt_ui"], rel=1e-9)
    assert js_out["de_keys"] == sorted(py_boot["translations"]["de"].keys())
    assert js_out["en_keys"] == sorted(py_boot["translations"]["en"].keys())

