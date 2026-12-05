# Font Size Instrument (`fontsize`)

Ergonomic font size calculator and visual instrument based on **DIN 1450:2013** (*leserlich.info* / DBSV), **ISO 9241-303**, **ANSI/HFES 100-2007**, and **Legge & Bigelow (2011)**.

Includes:
- **Bilingual CLI (`fontsize`)** (`--lang de|en`) for forward calculations (`calc`), auditing existing font sizes (`check`), cross-standard tables (`compare`), and inspecting exact OpenType/TrueType `OS/2` metrics (`fonts --inspect`).
- **Lightweight Windows GUI (`fontsize-gui`)** powered by `pywebview` (Microsoft Edge WebView2, zero console window) with live SVG geometry, 1:1 calibrated type preview, and standards spectrum.

## Standards & Reference Dimensions

| Standard | Reference | Values (Visual Angle) |
|---|---|---|
| **DIN 1450:2013** / leserlich.info | x-height (*Mittellänge*) | Body `13′`, Consultation `10′`, Display `20′`, Signage `9′` (with $K_{LV} = \text{lighting} / \text{visus}$) |
| **ISO 9241-303** | Cap height (*Versalhöhe*) | Min `16′`, Recommended `20′–22′` |
| **ANSI/HFES 100-2007** | Character / cap height | Min `16′`, Footnote `10′`, Comfortable `22′–30′` |
| **Legge & Bigelow (2011)** | x-height | Critical Print Size `12′` (`0.20°`), Fluent Range `0.20°–2.00°` |

## Setup (Python 3.11+)

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\pip.exe install -e .[dev]
```

## Usage

### Graphical Instrument (Edge WebView2)

```powershell
.\.venv\Scripts\fontsize-gui.exe
# Or via CLI (with optional browser fallback):
.\.venv\Scripts\fontsize.exe gui
.\.venv\Scripts\fontsize.exe --lang en gui --web
```

### Command Line

```powershell
# Recommended DIN 1450 body size for 32" 1440p @ 100% scale, 70 cm viewing distance
.\.venv\Scripts\fontsize.exe calc -d 70 --diagonal 32 --resolution 2560x1440 -s 100% -f segoe_ui

# Audit an existing editor font size (e.g. 11 pt Consolas at 65 cm)
.\.venv\Scripts\fontsize.exe check 11 -u ui_pt -d 65 -f consolas --diagonal 32 --resolution 2560x1440 -s 100%

# Compare all standards side-by-side (English / JSON)
.\.venv\Scripts\fontsize.exe --lang en compare -d 70 --diagonal 32 --resolution 2560x1440 -s 100%

# Read exact x-height & cap-height directly from any local .ttf/.otf/.ttc font
.\.venv\Scripts\fontsize.exe fonts --inspect segoeui.ttf
```

## Tests

```powershell
.\.venv\Scripts\pytest.exe -v
```

Original prototype scripts are archived in `legacy/`.
