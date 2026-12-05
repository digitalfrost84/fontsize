"""Bilingual command-line interface for the ergonomic font size calculator."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import List, Optional, Sequence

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
from .i18n import t
from .standards import LIGHTING_FACTORS, PRESETS, list_presets


def _parse_scale(raw: str) -> float:
    text = raw.strip()
    if text.endswith("%"):
        return float(text[:-1].replace(",", ".")) / 100.0
    val = float(text.replace(",", "."))
    if val > 10.0:
        # Convenience: allow "125" as 125%
        return val / 100.0
    return val


def _parse_resolution(raw: str) -> tuple[int, int]:
    match = re.fullmatch(r"\s*(\d+)\s*[xX×]\s*(\d+)\s*", raw)
    if not match:
        raise argparse.ArgumentTypeError(
            f"Invalid resolution {raw!r}. Expected format WIDTHxHEIGHT, e.g. 3840x2160."
        )
    return int(match.group(1)), int(match.group(2))


def _resolve_font(font_arg: Optional[str]) -> FontMetrics:
    if not font_arg:
        return get_font("generic")
    candidate = Path(font_arg)
    if candidate.suffix.lower() in {".ttf", ".otf", ".ttc"} or candidate.exists():
        return inspect_font_file(candidate)
    return get_font(font_arg)


def _resolve_display(args: argparse.Namespace) -> DisplayConfig:
    scale = args.scale
    if args.diagonal is not None or args.resolution is not None:
        if args.diagonal is None or args.resolution is None:
            raise ValueError("Both --diagonal and --resolution must be provided together.")
        w, h = args.resolution
        ppi = ppi_from_diagonal(args.diagonal, w, h)
        return DisplayConfig(
            ppi_native=ppi,
            scale_factor=scale,
            diagonal_in=args.diagonal,
            width_px=w,
            height_px=h,
        )
    return DisplayConfig(ppi_native=args.ppi, scale_factor=scale)


def _status_badge(status: str, lang: str) -> str:
    label = t(f"status_{status}", lang)
    marks = {"pass": "[OK]", "marginal": "[~ ]", "fail": "[!!]", "large": "[++]" }
    return f"{marks.get(status, '[  ]')} {label}"


def _print_table(headers: Sequence[str], rows: Sequence[Sequence[str]], right_align: Sequence[int] = ()) -> None:
    widths = [len(h) for h in headers]
    for row in rows:
        for idx, cell in enumerate(row):
            widths[idx] = max(widths[idx], len(cell))

    def fmt_row(cols: Sequence[str]) -> str:
        parts = []
        for idx, cell in enumerate(cols):
            if idx in right_align:
                parts.append(cell.rjust(widths[idx]))
            else:
                parts.append(cell.ljust(widths[idx]))
        return "  ".join(parts)

    print(fmt_row(headers))
    print("  ".join("-" * w for w in widths))
    for row in rows:
        print(fmt_row(row))


def _print_audit(evaluations: Sequence[StandardEvaluation], lang: str) -> None:
    print(f"\n{t('cli_audit', lang)}:")
    headers = [
        t("cli_standard", lang),
        t("cli_ref", lang),
        t("cli_required", lang),
        t("cli_actual", lang),
        t("cli_status", lang),
    ]
    rows = []
    for ev in evaluations:
        ref = "x" if ev.reference == "x_height" else "H"
        rows.append(
            [
                t(f"preset_{ev.preset_id}", lang),
                ref,
                f"{ev.required_arcmin:.1f}'",
                f"{ev.actual_arcmin:.1f}'",
                _status_badge(ev.status, lang),
            ]
        )
    _print_table(headers, rows, right_align=(2, 3))


def _print_warnings(warnings: Sequence[str], lang: str) -> None:
    if not warnings:
        return
    print(f"\n{t('cli_warnings', lang)}:")
    for code in warnings:
        print(f"  ! {t(f'warn_{code}', lang)}")


def _print_calc_report(res: CalculationResult, lang: str, show_audit: bool = True) -> None:
    print(f"\n== {t('app_title', lang)} ==")
    print(f"   {t(f'preset_{res.preset_id}', lang)}\n")

    kv_in = [
        (t("label_distance", lang), f"{res.distance_cm:.1f} cm"),
        (t("label_visus", lang), f"{res.visus:.2f}"),
        (t("label_lighting", lang), t(f"lighting_{res.lighting}", lang)),
        (t("metric_klv", lang), f"{res.klv_factor:.2f}x"),
        (t("label_font", lang), f"{res.font_name} (x={res.x_ratio:.3f}, H={res.cap_ratio:.3f})"),
        (t("label_ppi", lang), f"{res.ppi_native:.1f} ppi @ {res.scale_factor * 100:.0f}% ({res.ppi_native / res.scale_factor:.1f} eff.)"),
    ]
    w_in = max(len(k) for k, _ in kv_in)
    print(f"{t('cli_settings', lang)}:")
    for k, v in kv_in:
        print(f"  {k:<{w_in}} : {v}")

    kv_out = [
        (t("metric_ui_pt", lang), f"{res.pt_ui:.2f} pt"),
        (t("metric_css_px", lang), f"{res.font_css_px:.2f} px  (x: {res.x_height_css_px:.1f} px, H: {res.cap_height_css_px:.1f} px)"),
        (t("metric_phys_pt", lang), f"{res.pt_physical:.2f} pt  ({res.font_body_mm:.2f} mm em)"),
        (t("metric_dev_px", lang), f"{res.font_dev_px:.1f} px  (x: {res.x_height_dev_px:.1f} px, H: {res.cap_height_dev_px:.1f} px)"),
        (t("metric_x_mm", lang), f"{res.x_height_mm:.2f} mm"),
        (t("metric_cap_mm", lang), f"{res.cap_height_mm:.2f} mm"),
        (t("metric_x_angle", lang), f"{res.x_angle_arcmin:.2f}'  ({res.x_angle_deg:.3f} deg)"),
        (t("metric_cap_angle", lang), f"{res.cap_angle_arcmin:.2f}'  ({res.cap_angle_deg:.3f} deg)"),
    ]
    w_out = max(len(k) for k, _ in kv_out)
    print(f"\n{t('cli_results', lang)}:")
    for k, v in kv_out:
        print(f"  {k:<{w_out}} : {v}")

    _print_warnings(res.warnings, lang)
    if show_audit:
        _print_audit(res.evaluations, lang)
    print()


def _print_check_report(res: CheckResult, lang: str) -> None:
    print(f"\n== {t('app_title', lang)} ({t('mode_check', lang)}) ==\n")
    kv_in = [
        (t("section_input_size", lang), f"{res.input_value:g} {t(f'unit_{res.input_unit}', lang)}"),
        (t("label_distance", lang), f"{res.distance_cm:.1f} cm"),
        (t("label_visus", lang), f"{res.visus:.2f}"),
        (t("label_lighting", lang), t(f"lighting_{res.lighting}", lang)),
        (t("label_font", lang), f"{res.font_name} (x={res.x_ratio:.3f}, H={res.cap_ratio:.3f})"),
        (t("label_ppi", lang), f"{res.ppi_native:.1f} ppi @ {res.scale_factor * 100:.0f}%"),
    ]
    w_in = max(len(k) for k, _ in kv_in)
    print(f"{t('cli_settings', lang)}:")
    for k, v in kv_in:
        print(f"  {k:<{w_in}} : {v}")

    kv_out = [
        (t("metric_x_angle", lang), f"{res.x_angle_arcmin:.2f}'  ({res.x_angle_deg:.3f} deg)"),
        (t("metric_cap_angle", lang), f"{res.cap_angle_arcmin:.2f}'  ({res.cap_angle_deg:.3f} deg)"),
        (t("metric_x_mm", lang), f"{res.x_height_mm:.2f} mm  ({res.x_height_dev_px:.1f} dev px)"),
        (t("metric_cap_mm", lang), f"{res.cap_height_mm:.2f} mm  ({res.cap_height_dev_px:.1f} dev px)"),
        (t("metric_ui_pt", lang), f"{res.pt_ui:.2f} pt  |  CSS {res.font_css_px:.2f} px  |  Print {res.pt_physical:.2f} pt"),
    ]
    w_out = max(len(k) for k, _ in kv_out)
    print(f"\n{t('cli_results', lang)}:")
    for k, v in kv_out:
        print(f"  {k:<{w_out}} : {v}")

    _print_warnings(res.warnings, lang)
    _print_audit(res.evaluations, lang)
    print()


def _print_compare_report(results: Sequence[CalculationResult], lang: str) -> None:
    if not results:
        return
    r0 = results[0]
    print(f"\n== {t('viz_compare', lang)} ==")
    print(
        f"   D={r0.distance_cm:.1f} cm | Visus={r0.visus:.2f} | "
        f"{t(f'lighting_{r0.lighting}', lang)} | {r0.font_name} "
        f"(x={r0.x_ratio:.3f}, H={r0.cap_ratio:.3f}) | "
        f"{r0.ppi_native:.1f} ppi @ {r0.scale_factor * 100:.0f}%\n"
    )
    headers = [
        t("cli_standard", lang),
        t("cli_ref", lang),
        "α (′)",
        "x (mm)",
        "UI pt",
        "CSS px",
        "Print pt",
        "Dev px",
    ]
    rows = []
    for r in results:
        ref = "x" if r.reference == "x_height" else "H"
        rows.append(
            [
                t(f"preset_{r.preset_id}", lang),
                ref,
                f"{r.target_arcmin:.1f}'",
                f"{r.x_height_mm:.2f}",
                f"{r.pt_ui:.1f}",
                f"{r.font_css_px:.1f}",
                f"{r.pt_physical:.1f}",
                f"{r.font_dev_px:.1f}",
            ]
        )
    _print_table(headers, rows, right_align=(2, 3, 4, 5, 6, 7))
    print()


def _add_common_calc_args(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("-d", "--distance", type=float, default=70.0, help="Viewing distance in cm (default: 70)")
    parser.add_argument("-v", "--visus", type=float, default=0.7, help="Visual acuity / Visus (default: 0.7)")
    parser.add_argument(
        "-l",
        "--lighting",
        choices=list(LIGHTING_FACTORS.keys()),
        default="good",
        help="Ambient lighting per DIN 1450 (default: good)",
    )
    parser.add_argument("-f", "--font", default="generic", help="Font ID/name or path to .ttf/.otf/.ttc file")
    parser.add_argument("--x-ratio", type=float, default=None, help="Override x-height / em ratio")
    parser.add_argument("--cap-ratio", type=float, default=None, help="Override cap-height / em ratio")
    parser.add_argument("--ppi", type=float, default=96.0, help="Native panel PPI (default: 96)")
    parser.add_argument("--diagonal", type=float, default=None, help="Display diagonal in inches (use with --resolution)")
    parser.add_argument("--resolution", type=_parse_resolution, default=None, help="Display resolution WxH, e.g. 3840x2160")
    parser.add_argument("-s", "--scale", type=_parse_scale, default=1.0, help="OS UI scale factor, e.g. 1.25 or 125%% (default: 1.0)")
    parser.add_argument(
        "--apply-klv-all",
        action="store_true",
        help="Also apply DIN 1450 visus/lighting correction to ISO/HFES/Legge presets",
    )
    parser.add_argument("--json", action="store_true", dest="as_json", help="Output structured JSON")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="fontsize",
        description="Ergonomic font size calculator (DIN 1450, ISO 9241-303, ANSI/HFES 100, Legge & Bigelow).",
    )
    parser.add_argument("--lang", choices=["de", "en"], default="de", help="Output language (default: de)")

    sub = parser.add_subparsers(dest="command")

    # calc
    p_calc = sub.add_parser("calc", help="Calculate optimal font size for a standard/text type")
    p_calc.add_argument(
        "-p",
        "--preset",
        choices=list(PRESETS.keys()),
        default="din1450_body",
        help="Normative preset (default: din1450_body)",
    )
    p_calc.add_argument("--no-audit", action="store_true", help="Omit cross-standard compliance table")
    _add_common_calc_args(p_calc)

    # check
    p_check = sub.add_parser("check", help="Audit an existing font size against all standards")
    p_check.add_argument("size", type=float, help="Font size value to audit")
    p_check.add_argument(
        "-u",
        "--unit",
        choices=["ui_pt", "phys_pt", "css_px", "dev_px", "x_mm", "cap_mm"],
        default="ui_pt",
        help="Unit of the supplied size (default: ui_pt)",
    )
    _add_common_calc_args(p_check)

    # compare
    p_cmp = sub.add_parser("compare", help="Compare all standards side-by-side for one setup")
    p_cmp.add_argument(
        "--presets",
        nargs="+",
        choices=list(PRESETS.keys()),
        default=None,
        help="Subset of presets to compare (default: all)",
    )
    _add_common_calc_args(p_cmp)

    # fonts
    p_fonts = sub.add_parser("fonts", help="List built-in font metrics or inspect a .ttf/.otf/.ttc file")
    p_fonts.add_argument("--inspect", metavar="FILE", default=None, help="Inspect exact OS/2 metrics of a local font file")
    p_fonts.add_argument("--json", action="store_true", dest="as_json", help="Output JSON")

    # gui
    p_gui = sub.add_parser("gui", help="Launch the WebView2 desktop GUI (or local web app with --web)")
    p_gui.add_argument("--web", action="store_true", help="Open in default web browser instead of WebView2 window")
    p_gui.add_argument("--port", type=int, default=0, help="Port for --web mode (default: random free port)")

    return parser


def main(argv: Optional[List[str]] = None) -> int:
    # Ensure UTF-8 output on Windows consoles for symbols like ′, °, ↔
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    parser = build_parser()
    args = parser.parse_args(argv)
    lang = args.lang

    if args.command is None:
        parser.print_help()
        return 0

    try:
        if args.command == "calc":
            font = _resolve_font(args.font)
            display = _resolve_display(args)
            res = calculate_for_preset(
                preset_id=args.preset,
                distance_cm=args.distance,
                visus=args.visus,
                lighting=args.lighting,
                font=font,
                x_ratio=args.x_ratio,
                cap_ratio=args.cap_ratio,
                display=display,
                apply_klv_to_all=args.apply_klv_all,
            )
            if args.as_json:
                print(json.dumps(res.to_dict(), indent=2, ensure_ascii=False))
            else:
                _print_calc_report(res, lang, show_audit=not args.no_audit)
            return 0

        if args.command == "check":
            font = _resolve_font(args.font)
            display = _resolve_display(args)
            res = check_font_size(
                value=args.size,
                unit=args.unit,
                distance_cm=args.distance,
                visus=args.visus,
                lighting=args.lighting,
                font=font,
                x_ratio=args.x_ratio,
                cap_ratio=args.cap_ratio,
                display=display,
                apply_klv_to_all=args.apply_klv_all,
            )
            if args.as_json:
                print(json.dumps(res.to_dict(), indent=2, ensure_ascii=False))
            else:
                _print_check_report(res, lang)
            return 0

        if args.command == "compare":
            font = _resolve_font(args.font)
            display = _resolve_display(args)
            results = compare_presets(
                distance_cm=args.distance,
                visus=args.visus,
                lighting=args.lighting,
                font=font,
                x_ratio=args.x_ratio,
                cap_ratio=args.cap_ratio,
                display=display,
                preset_ids=args.presets,
                apply_klv_to_all=args.apply_klv_all,
            )
            if args.as_json:
                print(json.dumps([r.to_dict() for r in results], indent=2, ensure_ascii=False))
            else:
                _print_compare_report(results, lang)
            return 0

        if args.command == "fonts":
            if args.inspect:
                fm = inspect_font_file(args.inspect)
                if args.as_json:
                    print(
                        json.dumps(
                            {
                                "id": fm.id,
                                "name": fm.name,
                                "x_ratio": fm.x_ratio,
                                "cap_ratio": fm.cap_ratio,
                                "x_to_cap": round(fm.x_to_cap, 4),
                                "source": fm.source,
                            },
                            indent=2,
                            ensure_ascii=False,
                        )
                    )
                else:
                    print(f"\n{fm.name} ({fm.source})")
                    print(f"  x-height ratio  : {fm.x_ratio:.4f}")
                    print(f"  cap-height ratio: {fm.cap_ratio:.4f}")
                    print(f"  x / cap ratio   : {fm.x_to_cap:.4f}\n")
                return 0

            fonts = list_fonts()
            if args.as_json:
                print(
                    json.dumps(
                        [
                            {
                                "id": f.id,
                                "name": f.name,
                                "category": f.category,
                                "x_ratio": f.x_ratio,
                                "cap_ratio": f.cap_ratio,
                            }
                            for f in fonts
                        ],
                        indent=2,
                        ensure_ascii=False,
                    )
                )
            else:
                headers = ["ID", "Name", "Category", "x-ratio", "cap-ratio", "x/cap"]
                rows = [
                    [f.id, f.name, f.category, f"{f.x_ratio:.3f}", f"{f.cap_ratio:.3f}", f"{f.x_to_cap:.3f}"]
                    for f in fonts
                ]
                print()
                _print_table(headers, rows, right_align=(3, 4, 5))
                print()
            return 0

        if args.command == "gui":
            from .gui.app import launch

            launch(lang=lang, web=args.web, port=args.port)
            return 0

    except (ValueError, KeyError, FileNotFoundError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
