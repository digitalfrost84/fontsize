# Font Size Calculator (`fontsize`)

Ergonomic font size calculator based on **DIN 1450:2013** (*leserlich.info* / DBSV), **ISO 9241-303**, **ANSI/HFES 100-2007**, and **Legge & Bigelow (2011)**.

**Web App (GitHub Pages):** [digitalfrost84.github.io/fontsize](https://digitalfrost84.github.io/fontsize/) — runs 100% locally in your browser (including OpenType/TrueType `.ttf`/`.otf` metric inspection).

Includes:
- **Static Web App (`src/fontsize/gui/static/`)** with live 1:1 calibrated type preview, eye-to-display optical geometry, multi-standard comparison chart, dark/light theme, and local `.ttf`/`.otf` inspection.
- **Bilingual CLI (`fontsize`)** (`--lang de|en`) for forward calculations (`calc`), auditing existing font sizes (`check`), cross-standard tables (`compare`), and inspecting exact OpenType/TrueType `OS/2` metrics (`fonts --inspect`).
- **Desktop GUI (`fontsize-gui`)** powered by `pywebview` (Microsoft Edge WebView2 on Windows, or `--web` browser mode).

## Standards & Reference Dimensions

### The Shared Idea: Visual Angle Instead of Bare Points

A bare size like `12 pt` behaves completely differently on a smartphone (30 cm), a 32″ desktop monitor (70 cm), and a wall sign (3 m). What matters to the human eye is the **visual angle $\alpha$** subtended on the retina:

$$\alpha = 2 \cdot \arctan\left(\frac{h}{2 \cdot D}\right) \quad \Longleftrightarrow \quad h = 2 \cdot D \cdot \tan\left(\frac{\alpha}{2}\right)$$

measured in **arcminutes** (`′` = `1/60°`). Combining the physical letter height $h$, viewing distance $D$, native display PPI, and OS UI scaling gives the exact `pt` or CSS `px` size to configure. A concise practical walkthrough of this geometry (visual arc, arctangent, and x-height) is given in [imarc: Best Font Size for Any Device](https://www.imarc.com/blog/best-font-size-for-any-device).

### Overview & Comparison

| Standard | Reference | Visual Angle | Rationale & Sources |
|---|---|---|---|
| **DIN 1450:2013** *(Germany)* | **x-height** (*Mittellänge*) | Body `13′`, Consultation `10′`, Display `20′`, Signage `9′` (with $K_{LV} = \text{lighting} / \text{visus}$) | Inclusive legibility for print, web, and wayfinding targeting the general population (norm visual acuity `0.7`). Switched to x-height in 2013 because body text is predominantly lowercase and typefaces vary up to 40% at the same point size. Sources: [leserlich.info · Schriftgröße](https://leserlich.info/zeichen/schriftgroesse), [leserlich.info · Schriftgrößenrechner](https://leserlich.info/schriftgroessenrechner). |
| **ISO 9241-303** *(International)* | **Cap height** (*Versalhöhe `H`*) | Min `16′`, Recommended `20′–22′` | International display ergonomics for computer workstations (normal or corrected vision). Measures uppercase height (`H`) rather than x-height — once converted via `x/H` (≈ 0.7), `20′–22′` cap height is roughly `14′–15.5′` x-height — about 10–20 % stricter than DIN 1450's `13′` body text. Source: [ISO 9241 Overview](https://en.wikipedia.org/wiki/ISO_9241) *(standard text paywalled)*. |
| **ANSI/HFES 100-2007** *(USA)* | **Character / cap height** (`H`) | Min `16′`, Footnote `10′`, Comfortable `22′–30′` | US human-factors workstation standard (§ 7.2.6.1). Shares ISO's `16′` floor, recommends a more generous `22′–30′` for sustained reading, and allows `10′` for non-critical footnotes/subscripts. Source: [HFES Technical Standards](https://www.hfes.org/Publications/Technical-Standards) *(standard text paywalled)*. |
| **Legge & Bigelow (2011)** *(Vision Science)* | **x-height** | Critical Print Size `12′` (`0.20°`), Fluent Range `0.20°–2.00°` | Landmark psychophysical review (*Journal of Vision*). Demonstrates empirically that reading speed drops abruptly below `0.20°` (`12′`) x-height and stays maximally fluent across `0.20°–2.00°`; older/less flexible eyes require `0.30°` (`18′`) to `1.0°`. Sources: [PubMed Central (Open Access)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3428264/), [Journal of Vision (DOI 10.1167/11.5.8)](https://doi.org/10.1167/11.5.8). |

**Key takeaway:** All four converge closely for desktop body text (`~13′–15′` x-height / `~19′–21′` cap height). The single most common pitfall in font-size calculators is mixing **x-height** standards (DIN 1450, Legge & Bigelow) with **cap-height** standards (ISO 9241-303, ANSI/HFES 100), which introduces a ~40% size error.

## Setup (Python 3.11+)

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\pip.exe install -e .[dev]
```

## Usage

### Desktop GUI (Edge WebView2) & Local Web Mode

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

## Tests & Formal Invariants

```powershell
.\.venv\Scripts\pytest.exe -v
```

TLA+ models and UI invariant checks for the multi-standard comparison chart live in [`docs/tla/`](docs/tla/README.md). Original prototype scripts are archived in `legacy/`.

## License

Licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE) (`PolyForm-Noncommercial-1.0.0`) — free for personal, educational, and noncommercial use; commercial use requires a separate license from the author.

Required Notice: Copyright (c) 2026 digitalfrost84 (https://github.com/digitalfrost84/fontsize)

Bundled Inter Variable font files (`src/fontsize/gui/static/fonts/`) are licensed separately under the [SIL Open Font License 1.1](src/fontsize/gui/static/fonts/LICENSE-Inter-OFL.txt).
