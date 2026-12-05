"""pywebview (Windows Edge WebView2) host and Python API bridge.

Also supports `--web` mode via Python's stdlib http.server so the exact same
UI and calculation engine can run in any browser with zero extra servers.
"""

from __future__ import annotations

import json
import os
import threading
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..calculator import (
    DisplayConfig,
    calculate_for_preset,
    check_font_size,
    compare_presets,
    ppi_from_diagonal,
)
from ..fonts import FontMetrics, get_font, inspect_font_file, list_fonts
from ..i18n import TRANSLATIONS
from ..standards import LIGHTING_FACTORS, list_presets

STATIC_DIR = Path(__file__).parent / "static"

RESOLUTION_PRESETS: List[Dict[str, Any]] = [
    {"id": "fhd", "label": "1080p · Full HD (1920×1080)", "width": 1920, "height": 1080},
    {"id": "qhd", "label": "1440p · QHD (2560×1440)", "width": 2560, "height": 1440},
    {"id": "wqxga", "label": "1600p · 16:10 (2560×1600)", "width": 2560, "height": 1600},
    {"id": "uwqhd", "label": "Ultrawide QHD (3440×1440)", "width": 3440, "height": 1440},
    {"id": "uhd4k", "label": "4K · UHD (3840×2160)", "width": 3840, "height": 2160},
    {"id": "5k", "label": "5K (5120×2880)", "width": 5120, "height": 2880},
    {"id": "custom", "label": "Custom…", "width": 2560, "height": 1440},
]


def _serialize_font(fm: FontMetrics) -> Dict[str, Any]:
    return {
        "id": fm.id,
        "name": fm.name,
        "category": fm.category,
        "x_ratio": fm.x_ratio,
        "cap_ratio": fm.cap_ratio,
        "css_family": fm.css_family,
        "source": fm.source,
    }


class FontSizeApi:
    """Bridge exposed to JavaScript as `window.pywebview.api`."""

    def __init__(self, initial_lang: str = "de") -> None:
        self._lang = initial_lang if initial_lang in TRANSLATIONS else "de"
        self._window: Any = None

    def bind_window(self, window: Any) -> None:
        self._window = window

    def get_bootstrap(self) -> Dict[str, Any]:
        presets = [
            {
                "id": p.id,
                "standard_group": p.standard_group,
                "standard_code": p.standard_code,
                "reference": p.reference,
                "base_arcmin": p.base_arcmin,
                "supports_klv": p.supports_klv,
                "norm_visus": p.norm_visus,
                "source_note": p.source_note,
            }
            for p in list_presets()
        ]
        return {
            "initial_lang": self._lang,
            "translations": TRANSLATIONS,
            "presets": presets,
            "fonts": [_serialize_font(f) for f in list_fonts()],
            "resolution_presets": RESOLUTION_PRESETS,
            "lighting_factors": LIGHTING_FACTORS,
            "supports_file_picker": self._window is not None,
        }

    def _font_from_payload(self, payload: Dict[str, Any]) -> FontMetrics:
        font_id = str(payload.get("font_id", "typical"))
        try:
            return get_font(font_id)
        except KeyError:
            return FontMetrics(
                id="custom",
                name=str(payload.get("font_name", "Custom")),
                category="custom",
                x_ratio=float(payload.get("x_ratio", 0.50)),
                cap_ratio=float(payload.get("cap_ratio", 0.70)),
                css_family=str(payload.get("css_family", "system-ui, sans-serif")),
                source="custom",
            )

    def _display_from_payload(self, payload: Dict[str, Any]) -> DisplayConfig:
        if payload.get("ppi_override"):
            ppi = float(payload["ppi_override"])
        elif payload.get("diagonal_in") and payload.get("width_px") and payload.get("height_px"):
            ppi = ppi_from_diagonal(
                float(payload["diagonal_in"]),
                int(payload["width_px"]),
                int(payload["height_px"]),
            )
        else:
            ppi = float(payload.get("ppi_native", 96.0))
        return DisplayConfig(
            ppi_native=ppi,
            scale_factor=float(payload.get("scale_factor", 1.0)),
            diagonal_in=float(payload["diagonal_in"]) if payload.get("diagonal_in") else None,
            width_px=int(payload["width_px"]) if payload.get("width_px") else None,
            height_px=int(payload["height_px"]) if payload.get("height_px") else None,
        )

    def recommend(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Return the 3 practical setup recommendations (UI, Body, Heading) + ISO reference."""
        font = self._font_from_payload(payload)
        display = self._display_from_payload(payload)
        common = dict(
            distance_cm=float(payload.get("distance_cm", 70.0)),
            visus=float(payload.get("visus", 0.7)),
            lighting=str(payload.get("lighting", "good")),
            font=font,
            x_ratio=float(payload.get("x_ratio", font.x_ratio)),
            cap_ratio=float(payload.get("cap_ratio", font.cap_ratio)),
            display=display,
            apply_klv_to_all=bool(payload.get("apply_klv_to_all", False)),
        )
        consult = calculate_for_preset("din1450_consult", **common)
        body = calculate_for_preset("din1450_body", **common)
        display_h = calculate_for_preset("din1450_display", **common)
        iso_min = calculate_for_preset("iso9241_min", **common)
        iso_rec = calculate_for_preset("iso9241_rec", **common)

        # Recommended sizes (what the UI shows big). DIN 1450 only defines minimums,
        # so each role is raised to the stricter display-ergonomics value:
        #   small/UI : DIN consultation min, at least ISO 9241-303 minimum (16' cap height)
        #   body     : DIN body min, at least 22' cap height = where the ISO 9241-303
        #              band (20'-22') meets the ANSI/HFES 100 comfort band (22'-30'),
        #              so DIN, ISO and HFES are all satisfied at once
        #   headings : DIN display min, at least 1.5 x recommended body (DIN: >= 150 % body)
        # Size scales linearly with the (small) visual angle, so 22' = 21' * 22/21.
        rec_body_pt = max(body.pt_ui, iso_rec.pt_ui * 22.0 / 21.0)
        rec_pt = {
            "consult": max(consult.pt_ui, iso_min.pt_ui),
            "body": rec_body_pt,
            "display": max(display_h.pt_ui, 1.5 * rec_body_pt),
        }
        # Reserve ("with headroom": long days, tired or older eyes): body at least
        # Legge & Bigelow's 0.3 deg (18') x-height; other roles scale with body.
        # The reserve zone ends at the ANSI/HFES 100 comfort ceiling (30' cap height).
        x_over_cap = common["x_ratio"] / common["cap_ratio"]
        pt_per_x_arcmin = body.pt_ui / body.x_angle_arcmin
        res_body_pt = max(rec_body_pt, 18.0 * pt_per_x_arcmin)
        res_scale = res_body_pt / rec_body_pt
        reserve_pt = {
            "consult": rec_pt["consult"] * res_scale,
            "body": res_body_pt,
            "display": max(rec_pt["display"], 1.5 * res_body_pt),
        }
        reserve_ceiling_pt = max(res_body_pt, 30.0 * x_over_cap * pt_per_x_arcmin)
        check_common = {k: v for k, v in common.items()}
        recommended = {
            role: check_font_size(value=pt, unit="ui_pt", **check_common).to_dict()
            for role, pt in rec_pt.items()
        }
        reserve = {
            role: check_font_size(value=pt, unit="ui_pt", **check_common).to_dict()
            for role, pt in reserve_pt.items()
        }
        return {
            "ppi_native": round(display.ppi_native, 2),
            "logical_ppi": round(display.logical_ppi, 2),
            "consult": consult.to_dict(),
            "body": body.to_dict(),
            "display": display_h.to_dict(),
            "iso_rec": iso_rec.to_dict(),
            "legge_cps": calculate_for_preset("legge_cps", **common).to_dict(),
            "recommended": recommended,
            "reserve": reserve,
            "reserve_ceiling_body_pt": reserve_ceiling_pt,
        }

    def calculate(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        font = self._font_from_payload(payload)
        display = self._display_from_payload(payload)
        res = calculate_for_preset(
            preset_id=str(payload.get("preset_id", "din1450_body")),
            distance_cm=float(payload.get("distance_cm", 70.0)),
            visus=float(payload.get("visus", 0.7)),
            lighting=str(payload.get("lighting", "good")),  # type: ignore[arg-type]
            font=font,
            x_ratio=float(payload.get("x_ratio", font.x_ratio)),
            cap_ratio=float(payload.get("cap_ratio", font.cap_ratio)),
            display=display,
            apply_klv_to_all=bool(payload.get("apply_klv_to_all", False)),
        )
        return res.to_dict()

    def check(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        font = self._font_from_payload(payload)
        display = self._display_from_payload(payload)
        res = check_font_size(
            value=float(payload.get("value", 12.0)),
            unit=str(payload.get("unit", "ui_pt")),  # type: ignore[arg-type]
            distance_cm=float(payload.get("distance_cm", 70.0)),
            visus=float(payload.get("visus", 0.7)),
            lighting=str(payload.get("lighting", "good")),  # type: ignore[arg-type]
            font=font,
            x_ratio=float(payload.get("x_ratio", font.x_ratio)),
            cap_ratio=float(payload.get("cap_ratio", font.cap_ratio)),
            display=display,
            apply_klv_to_all=bool(payload.get("apply_klv_to_all", False)),
        )
        body_ref = calculate_for_preset(
            preset_id="din1450_body",
            distance_cm=float(payload.get("distance_cm", 70.0)),
            visus=float(payload.get("visus", 0.7)),
            lighting=str(payload.get("lighting", "good")),  # type: ignore[arg-type]
            font=font,
            x_ratio=float(payload.get("x_ratio", font.x_ratio)),
            cap_ratio=float(payload.get("cap_ratio", font.cap_ratio)),
            display=display,
            apply_klv_to_all=bool(payload.get("apply_klv_to_all", False)),
        )
        data = res.to_dict()
        data["recommended_body_pt_ui"] = body_ref.pt_ui
        data["recommended_body_css_px"] = body_ref.font_css_px
        return data

    def compare(self, payload: Dict[str, Any]) -> List[Dict[str, Any]]:
        font = self._font_from_payload(payload)
        display = self._display_from_payload(payload)
        results = compare_presets(
            distance_cm=float(payload.get("distance_cm", 70.0)),
            visus=float(payload.get("visus", 0.7)),
            lighting=str(payload.get("lighting", "good")),  # type: ignore[arg-type]
            font=font,
            x_ratio=float(payload.get("x_ratio", font.x_ratio)),
            cap_ratio=float(payload.get("cap_ratio", font.cap_ratio)),
            display=display,
            apply_klv_to_all=bool(payload.get("apply_klv_to_all", False)),
        )
        return [r.to_dict() for r in results]

    def compute_ppi(self, diagonal_in: float, width_px: int, height_px: int) -> Dict[str, float]:
        return {"ppi": round(ppi_from_diagonal(float(diagonal_in), int(width_px), int(height_px)), 2)}

    def open_url(self, url: str) -> bool:
        """Open a verified https:// reference link in the system default browser."""
        if not isinstance(url, str) or not url.startswith("https://"):
            return False
        webbrowser.open(url)
        return True

    def pick_font_file(self) -> Optional[Dict[str, Any]]:
        """Open a native file dialog to measure an installed .ttf/.otf/.ttc font."""
        if self._window is None:
            return None
        import webview

        dialog_type = (
            webview.FileDialog.OPEN
            if hasattr(webview, "FileDialog")
            else webview.OPEN_DIALOG
        )
        fonts_dir = str(Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts")
        selected = self._window.create_file_dialog(
            dialog_type,
            directory=fonts_dir if Path(fonts_dir).exists() else "",
            allow_multiple=False,
            file_types=("Font Files (*.ttf;*.otf;*.ttc)", "All files (*.*)"),
        )
        if not selected:
            return None
        path = selected[0] if isinstance(selected, (list, tuple)) else str(selected)
        fm = inspect_font_file(path)
        return _serialize_font(fm)


def _run_web_fallback(api: FontSizeApi, port: int = 0) -> None:
    """Serve static assets + JSON API on localhost and open default browser."""
    mime_types = {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
    }

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:
            return

        def _send_json(self, obj: Any, status: int = 200) -> None:
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self) -> None:
            if self.path == "/api/bootstrap":
                self._send_json(api.get_bootstrap())
                return
            rel = "index.html" if self.path in ("/", "") else self.path.lstrip("/")
            target = (STATIC_DIR / rel).resolve()
            if not str(target).startswith(str(STATIC_DIR.resolve())) or not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            data = target.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", mime_types.get(target.suffix, "application/octet-stream"))
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self) -> None:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            payload = json.loads(raw.decode("utf-8"))
            try:
                if self.path == "/api/recommend":
                    self._send_json(api.recommend(payload))
                elif self.path == "/api/calculate":
                    self._send_json(api.calculate(payload))
                elif self.path == "/api/check":
                    self._send_json(api.check(payload))
                elif self.path == "/api/compare":
                    self._send_json(api.compare(payload))
                elif self.path == "/api/compute_ppi":
                    self._send_json(
                        api.compute_ppi(payload["diagonal_in"], payload["width_px"], payload["height_px"])
                    )
                else:
                    self.send_error(HTTPStatus.NOT_FOUND)
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    actual_port = server.server_address[1]
    url = f"http://127.0.0.1:{actual_port}/"
    print(f"Font Size Calculator running at {url}  (Ctrl+C to stop)")
    threading.Timer(0.2, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


def _detect_windows_dark_mode() -> bool:
    """Read Windows AppsUseLightTheme registry flag to avoid launch flash."""
    try:
        import winreg

        with winreg.OpenKey(
            winreg.HKEY_CURRENT_USER,
            r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize",
        ) as key:
            val, _ = winreg.QueryValueEx(key, "AppsUseLightTheme")
            return int(val) == 0
    except Exception:
        return False


def launch(lang: str = "de", web: bool = False, port: int = 0) -> None:
    """Launch the desktop GUI in Edge WebView2 (or local browser with web=True)."""
    api = FontSizeApi(initial_lang=lang)
    if web:
        _run_web_fallback(api, port=port)
        return

    import webview

    index_path = STATIC_DIR / "index.html"
    bg_color = "#161614" if _detect_windows_dark_mode() else "#F4F3EF"
    window = webview.create_window(
        title="Schriftgrößenrechner — DIN 1450 / ISO 9241-303",
        url=index_path.as_uri(),
        js_api=api,
        width=1260,
        height=860,
        min_size=(960, 680),
        background_color=bg_color,
    )
    api.bind_window(window)
    webview.start(gui="edgechromium")
