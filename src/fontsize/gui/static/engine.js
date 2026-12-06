/* Font Size Calculator — Client-Side Calculation & OpenType Metrics Engine
 * Mirrors the Python package (standards.py, fonts.py, calculator.py, gui/app.py, i18n.py)
 * so the web application runs fully standalone on GitHub Pages without a backend.
 */

(function (root) {
  "use strict";

  const MM_PER_INCH = 25.4;
  const PT_PER_INCH = 72.0;
  const MM_PER_PT = MM_PER_INCH / PT_PER_INCH;
  const CSS_DPI = 96.0;
  const CSS_PX_PER_PT = CSS_DPI / PT_PER_INCH;

  const LIGHTING_FACTORS = {
    good: 0.70,
    medium: 0.85,
    poor: 1.00,
  };

  const RESOLUTION_PRESETS = [
    { id: "fhd", label: "1080p · Full HD (1920×1080)", width: 1920, height: 1080 },
    { id: "qhd", label: "1440p · QHD (2560×1440)", width: 2560, height: 1440 },
    { id: "wqxga", label: "1600p · 16:10 (2560×1600)", width: 2560, height: 1600 },
    { id: "uwqhd", label: "Ultrawide QHD (3440×1440)", width: 3440, height: 1440 },
    { id: "uhd4k", label: "4K · UHD (3840×2160)", width: 3840, height: 2160 },
    { id: "5k", label: "5K (5120×2880)", width: 5120, height: 2880 },
    { id: "custom", label: "Custom…", width: 2560, height: 1440 },
  ];

  const PRESETS = {
    din1450_body: {
      id: "din1450_body",
      standard_group: "DIN 1450",
      standard_code: "DIN 1450:2013",
      reference: "x_height",
      base_arcmin: 13.0,
      min_arcmin: 13.0,
      max_arcmin: null,
      supports_klv: true,
      norm_visus: 0.7,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "DIN 1450 / leserlich.info (DBSV) — Lesetext, Visus 0.7",
    },
    din1450_consult: {
      id: "din1450_consult",
      standard_group: "DIN 1450",
      standard_code: "DIN 1450:2013",
      reference: "x_height",
      base_arcmin: 10.0,
      min_arcmin: 10.0,
      max_arcmin: null,
      supports_klv: true,
      norm_visus: 0.7,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "DIN 1450 / leserlich.info (DBSV) — Konsultationstext, Visus 0.7",
    },
    din1450_display: {
      id: "din1450_display",
      standard_group: "DIN 1450",
      standard_code: "DIN 1450:2013",
      reference: "x_height",
      base_arcmin: 20.0,
      min_arcmin: 20.0,
      max_arcmin: null,
      supports_klv: true,
      norm_visus: 0.7,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "DIN 1450 / leserlich.info (DBSV) — Schautext (>= 150% Lesetext)",
    },
    din1450_signage: {
      id: "din1450_signage",
      standard_group: "DIN 1450",
      standard_code: "DIN 1450 / DIN 32975",
      reference: "x_height",
      base_arcmin: 9.0,
      min_arcmin: 9.0,
      max_arcmin: null,
      supports_klv: true,
      norm_visus: 0.7,
      min_distance_cm: 100.0,
      recommended_visus: 0.1,
      source_note: "DIN 1450 / DIN 32975 — Signalisationstext (>= 1 m; DBSV empfiehlt Visus 0,1)",
    },
    iso9241_min: {
      id: "iso9241_min",
      standard_group: "ISO 9241-303",
      standard_code: "ISO 9241-303",
      reference: "cap_height",
      base_arcmin: 16.0,
      min_arcmin: 16.0,
      max_arcmin: 22.0,
      supports_klv: false,
      norm_visus: 1.0,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "ISO 9241-303 — Minimum Latin character height (cap height)",
    },
    iso9241_rec: {
      id: "iso9241_rec",
      standard_group: "ISO 9241-303",
      standard_code: "ISO 9241-303",
      reference: "cap_height",
      base_arcmin: 21.0,
      min_arcmin: 20.0,
      max_arcmin: 22.0,
      supports_klv: false,
      norm_visus: 1.0,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "ISO 9241-303 — Recommended character height 20'-22' (cap height)",
    },
    hfes100_min: {
      id: "hfes100_min",
      standard_group: "ANSI/HFES 100",
      standard_code: "ANSI/HFES 100-2007",
      reference: "cap_height",
      base_arcmin: 16.0,
      min_arcmin: 16.0,
      max_arcmin: 30.0,
      supports_klv: false,
      norm_visus: 1.0,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "ANSI/HFES 100-2007 §7.2.6.1 — Minimum body text (16')",
    },
    hfes100_rec: {
      id: "hfes100_rec",
      standard_group: "ANSI/HFES 100",
      standard_code: "ANSI/HFES 100-2007",
      reference: "cap_height",
      base_arcmin: 24.0,
      min_arcmin: 22.0,
      max_arcmin: 30.0,
      supports_klv: false,
      norm_visus: 1.0,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "ANSI/HFES 100-2007 §7.2.6.1 — Comfortable reading 22'-30'",
    },
    hfes100_footnote: {
      id: "hfes100_footnote",
      standard_group: "ANSI/HFES 100",
      standard_code: "ANSI/HFES 100-2007",
      reference: "cap_height",
      base_arcmin: 10.0,
      min_arcmin: 10.0,
      max_arcmin: 16.0,
      supports_klv: false,
      norm_visus: 1.0,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "ANSI/HFES 100-2007 §7.2.6.1 — Non-critical / footnotes (10')",
    },
    legge_cps: {
      id: "legge_cps",
      standard_group: "Legge & Bigelow",
      standard_code: "Legge & Bigelow (2011)",
      reference: "x_height",
      base_arcmin: 12.0,
      min_arcmin: 12.0,
      max_arcmin: 120.0,
      supports_klv: false,
      norm_visus: 1.0,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "Legge & Bigelow (JOV 2011) — Critical Print Size (0.20° x-height, 20/20)",
    },
    legge_comfort: {
      id: "legge_comfort",
      standard_group: "Legge & Bigelow",
      standard_code: "Legge & Bigelow (2011)",
      reference: "x_height",
      base_arcmin: 18.0,
      min_arcmin: 12.0,
      max_arcmin: 120.0,
      supports_klv: false,
      norm_visus: 1.0,
      min_distance_cm: null,
      recommended_visus: null,
      source_note: "Legge & Bigelow (JOV 2011) — Comfortable / older-reader reserve (0.30° x-height)",
    },
  };

  const FONTS = [
    { id: "typical", name: "Typical Fonts (Median · 0.50 / 0.70)", category: "sans", x_ratio: 0.500, cap_ratio: 0.700, css_family: "'Inter', Arial, system-ui, sans-serif", source: "curated" },
    { id: "generic", name: "Standard / Generic (0.47 / 0.70)", category: "sans", x_ratio: 0.470, cap_ratio: 0.700, css_family: "system-ui, sans-serif", source: "curated" },
    { id: "inter", name: "Inter", category: "sans", x_ratio: 0.545, cap_ratio: 0.727, css_family: "'Inter', system-ui, sans-serif", source: "curated" },
    { id: "segoe_ui", name: "Segoe UI", category: "sans", x_ratio: 0.500, cap_ratio: 0.700, css_family: "'Segoe UI', system-ui, sans-serif", source: "curated" },
    { id: "helvetica", name: "Helvetica / Neue", category: "sans", x_ratio: 0.523, cap_ratio: 0.714, css_family: "'Helvetica Neue', Helvetica, Arial, sans-serif", source: "curated" },
    { id: "arial", name: "Arial", category: "sans", x_ratio: 0.519, cap_ratio: 0.716, css_family: "Arial, Helvetica, sans-serif", source: "curated" },
    { id: "roboto", name: "Roboto", category: "sans", x_ratio: 0.528, cap_ratio: 0.711, css_family: "Roboto, Arial, sans-serif", source: "curated" },
    { id: "ibm_plex_sans", name: "IBM Plex Sans", category: "sans", x_ratio: 0.516, cap_ratio: 0.698, css_family: "'IBM Plex Sans', system-ui, sans-serif", source: "curated" },
    { id: "verdana", name: "Verdana", category: "sans", x_ratio: 0.545, cap_ratio: 0.727, css_family: "Verdana, sans-serif", source: "curated" },
    { id: "tahoma", name: "Tahoma", category: "sans", x_ratio: 0.545, cap_ratio: 0.727, css_family: "Tahoma, sans-serif", source: "curated" },
    { id: "calibri", name: "Calibri", category: "sans", x_ratio: 0.466, cap_ratio: 0.632, css_family: "Calibri, sans-serif", source: "curated" },
    { id: "trebuchet", name: "Trebuchet MS", category: "sans", x_ratio: 0.523, cap_ratio: 0.715, css_family: "'Trebuchet MS', sans-serif", source: "curated" },
    { id: "candara", name: "Candara", category: "sans", x_ratio: 0.463, cap_ratio: 0.639, css_family: "Candara, sans-serif", source: "curated" },
    { id: "georgia", name: "Georgia", category: "serif", x_ratio: 0.481, cap_ratio: 0.693, css_family: "Georgia, serif", source: "curated" },
    { id: "cambria", name: "Cambria", category: "serif", x_ratio: 0.466, cap_ratio: 0.667, css_family: "Cambria, Georgia, serif", source: "curated" },
    { id: "times", name: "Times New Roman", category: "serif", x_ratio: 0.448, cap_ratio: 0.662, css_family: "'Times New Roman', Times, serif", source: "curated" },
    { id: "garamond", name: "Garamond", category: "serif", x_ratio: 0.384, cap_ratio: 0.660, css_family: "Garamond, Georgia, serif", source: "curated" },
    { id: "cascadia_code", name: "Cascadia Code / Mono", category: "mono", x_ratio: 0.526, cap_ratio: 0.714, css_family: "'Cascadia Code', 'Cascadia Mono', Consolas, monospace", source: "curated" },
    { id: "jetbrains_mono", name: "JetBrains Mono", category: "mono", x_ratio: 0.550, cap_ratio: 0.730, css_family: "'JetBrains Mono', Consolas, monospace", source: "curated" },
    { id: "consolas", name: "Consolas", category: "mono", x_ratio: 0.495, cap_ratio: 0.638, css_family: "Consolas, monospace", source: "curated" },
    { id: "fira_code", name: "Fira Code", category: "mono", x_ratio: 0.527, cap_ratio: 0.690, css_family: "'Fira Code', Consolas, monospace", source: "curated" },
    { id: "courier_new", name: "Courier New", category: "mono", x_ratio: 0.423, cap_ratio: 0.571, css_family: "'Courier New', Courier, monospace", source: "curated" },
  ];

  const FONT_MAP = Object.fromEntries(FONTS.map((f) => [f.id, f]));

  const TRANSLATIONS = {
    de: {
      app_title: "Schriftgrößenrechner",
      app_subtitle: "Optimale Schriftgrößen für dein Setup · DIN 1450, ISO 9241-303, ANSI/HFES 100",
      mode_recommend: "Empfehlung",
      mode_cockpit: "Rechner",
      mode_sources: "Normen & Quellen",
      mode_calc: "Berechnen",
      mode_check: "Größe prüfen",
      mode_compare: "Alle Normen",
      step_monitor: "Mein Monitor",
      step_distance: "Sitzabstand",
      step_font: "Schriftart",
      step_profile: "Leseprofil",
      step_advanced: "Feinabstimmung (Sehschärfe, Licht, Norm)",
      section_viewing: "Betrachtung & Sehen",
      section_standard: "Norm & Textart",
      section_font: "Schriftart & Proportionen",
      section_display: "Display & Skalierung",
      section_input_size: "Aktuell eingestellte Größe",
      label_diagonal: "Diagonale",
      label_resolution: "Auflösung",
      label_res_custom: "Eigene Auflösung",
      label_scale: "Windows / OS-Skalierung",
      label_distance: "Abstand Auge ↔ Bildschirm",
      label_visus: "Sehschärfe (Visus)",
      label_lighting: "Raumbeleuchtung (DIN 1450)",
      label_standard: "Norm / Textart",
      label_klv_all: "DIN-1450-Korrektur (K_LV) auch auf ISO/HFES/Legge anwenden",
      label_font: "Schriftart",
      label_x_ratio: "Mittellänge (x / em)",
      label_cap_ratio: "Versalhöhe (H / em)",
      label_ppi: "Native PPI",
      label_inspect_font: "TTF/OTF…",
      label_value: "Größe",
      label_unit: "Einheit",
      label_print_mode: "Print / Papier (ohne Monitor-Skalierung)",
      rec_heading: "Empfohlene Schriftgrößen für dein Setup",
      rec_explainer: "Konkrete Startwerte für dein Setup (Monitor & Skalierung sind bereits eingerechnet):",
      rec_strip_label: "Praxis-Startwerte (Monitor & Skalierung eingerechnet)",
      guide_jump_short: "Normen & Quellen →",
      app_guide_browser: "Browser",
      app_guide_browser_sub: "Basis 16 px · Min. 10–12 px",
      app_guide_os: "Windows / OS",
      app_guide_term: "Terminal & PyCharm",
      app_guide_vscode: "VS Code & CSS",
      app_guide_vscode_sub: "editor.fontSize / body",
      card_consult_title: "Kleintext & UI",
      card_consult_desc: "Menüs, Fußnoten, Labels",
      card_body_title: "Fließtext & Lesen",
      card_body_desc: "Dokumente, Code, Artikel",
      card_display_title: "Überschriften",
      card_display_desc: "Titel & Hervorhebungen",
      card_iso_note: "ISO 9241-303 Empfehlungsbereich (20–22′ Versalhöhe)",
      profile_compact: "Kompakt",
      profile_normal: "Normal",
      profile_reader: "Viel-Leser",
      profile_compact_hint: "Unterkante Optimal · max. Übersicht bei 100 % Lesetempo (DIN 13′ x).",
      profile_normal_hint: "Mitte Optimal · bester Allround-Wert für Alltag & Web (ISO 20′ H).",
      profile_reader_hint: "Oberkante Optimal · entspannt für lange Lesesessions (ISO 22′ H).",
      tier_rec: "Empfohlen",
      tier_reserve: "Mit Reserve",
      tier_min_short: "Komp.",
      tier_rec_short: "Norm.",
      tier_reserve_short: "Lang",
      card_active_hint: "Klicke auf eine Karte, um sie unten 1:1 zu sehen",
      font_typical_label: "Gängige Schriften (Mitte)",
      font_median_short: "Mitte",
      font_range_short: "Gängige Schriften",
      check_heading: "Deine Schriftgröße prüfen",
      check_size_hint: "Aktuelle Größe und Einheit wählen — Vorschau und Normen-Abgleich aktualisieren sich live.",
      check_verdict_pass: "Optimal für Fließtext — volles Lesetempo, DIN 1450 & ISO erfüllt.",
      check_verdict_reserve: "Gut lesbar (groß / Reserve) — alle Normen erfüllt, größer als der kompakte Optimalbereich.",
      check_verdict_small_body: "Zu klein für längeren Fließtext — reicht eher nur für Kleintext/UI.",
      check_verdict_too_small: "Deutlich zu klein — unterschreitet kritische Lesegrenzen.",
      check_recommend_prefix: "Optimaler Fließtext-Bereich für dein Setup:",
      check_inline_label: "Größe testen",
      check_inline_reset: "↺ Empfehlung",
      check_drag_hint: "Im Chart klicken/ziehen oder Wert eingeben",
      check_badge_optimal: "Optimal ✓",
      check_badge_reserve: "Groß / Reserve ✓",
      check_badge_tight: "Knapp (nur UI)",
      check_badge_small: "Zu klein",
      audit_drawer_summary: "Alle 9 Einzelkriterien im Detail",
      audit_drawer_short: "9 Einzelkriterien",
      spectrum_heading: "Normen-Skala · Fließtext (UI pt)",
      specimen_heading: "1:1-Leseprobe & Maßlinien",
      specimen_honest_match: "Maßstab 1:1 bei 100 % Browser-Zoom",
      specimen_honest_diff: "Berechnete CSS-Größe (1:1 auf gewähltem Display bei 100 % Zoom)",
      specimen_sample_heading: "Typografie im richtigen Sehwinkel",
      specimen_sample_body: "Gute Typografie ist unaufdringlich — sie tritt hinter den Inhalt zurück und lässt das Auge auch über lange Strecken ermüdungsfrei lesen.",
      specimen_sample_ui: "Datei · Bearbeiten · Ansicht · Zeile 42, Spalte 8 · UTF-8 · 100 %",
      specimen_sample_code_head: "angle.py — Code & Terminal",
      role_spread_prefix: "Schriften",
      role_all_safe_prefix: "alle sicher ab",
      lighting_good: "Gut",
      lighting_medium: "Mittel",
      lighting_poor: "Schlecht",
      visus_normal: "Normal (1,0)",
      visus_din: "DIN-Norm (0,7)",
      visus_senior: "Komfort (0,5)",
      visus_low: "Barrierefrei (0,4)",
      unit_ui_pt: "pt (Windows / Word / IDE)",
      unit_css_px: "px (Web / CSS)",
      unit_phys_pt: "pt (Print / physisch)",
      unit_dev_px: "px (Panel-Gerätepixel)",
      unit_x_mm: "mm (Mittellänge x)",
      unit_cap_mm: "mm (Versalhöhe H)",
      ref_x_height: "Mittellänge (x-Höhe)",
      ref_cap_height: "Versalhöhe (H)",
      metric_ui_pt: "Einstellen (UI pt)",
      metric_css_px: "CSS-Größe (px)",
      metric_phys_pt: "Physisch (Print pt)",
      metric_dev_px: "Gerätepixel (Panel)",
      metric_x_mm: "Mittellänge (x)",
      metric_cap_mm: "Versalhöhe (H)",
      metric_x_angle: "Sehwinkel x-Höhe",
      metric_cap_angle: "Sehwinkel Versalhöhe",
      metric_klv: "Korrekturfaktor K_LV",
      metric_logical_ppi: "Effektive PPI",
      viz_preview: "1:1-Vorschau auf deinem Monitor",
      viz_preview_note: "Exakte berechnete CSS-Pixel · links H (Versal), rechts x (Mittel) & 0 (Grundlinie)",
      viz_geometry: "Geometrie · Auge ↔ Display",
      viz_geometry_note: "Sehkegel optisch gespreizt · wahrer Winkel exakt angegeben",
      viz_spectrum: "Was sagen die Normen? Fließtext im Vergleich (in pt)",
      viz_audit: "Normen-Abgleich",
      viz_compare: "Alle Standards im direkten Vergleich",
      viz_eye: "Auge",
      viz_display: "Display",
      specimen_sentence: "Gute Typografie ist so unauffällig wie möglich — sie macht Text mühelos lesbar.",
      preset_din1450_body: "DIN 1450 · Lesetext (13′ x-Höhe)",
      preset_din1450_consult: "DIN 1450 · Konsultationstext (10′ x-Höhe)",
      preset_din1450_display: "DIN 1450 · Schautext (20′ x-Höhe)",
      preset_din1450_signage: "DIN 1450 · Signalisationstext (9′ x-Höhe)",
      preset_iso9241_min: "ISO 9241-303 · Minimum (16′ Versalhöhe)",
      preset_iso9241_rec: "ISO 9241-303 · Empfohlen (20–22′ Versalhöhe)",
      preset_hfes100_min: "ANSI/HFES 100 · Minimum (16′ Versalhöhe)",
      preset_hfes100_rec: "ANSI/HFES 100 · Komfort (22–30′ Versalhöhe)",
      preset_hfes100_footnote: "ANSI/HFES 100 · Fußnote (10′ Versalhöhe)",
      preset_legge_cps: "Legge & Bigelow · Kritische Grenze CPS (12′ x-Höhe)",
      preset_legge_comfort: "Legge & Bigelow · Ältere Augen (18′ x-Höhe)",
      status_pass: "Erfüllt",
      status_marginal: "Grenzwertig",
      status_fail: "Zu klein",
      status_large: "Über Plateau",
      warn_low_device_px: "Mittellänge unter 9 Gerätepixeln — Rasterung/Hinting kann Lesbarkeit mindern.",
      warn_visus_below_04: "Visus < 0,4: DIN 1450 / DBSV empfiehlt max. Faktor 1,75 für Fließtext (Gesichtsfeld- & Spaltengrenze).",
      warn_signage_close_distance: "Signalisationstext nach DIN 1450 ist ab ≥ 100 cm Betrachtungsabstand vorgesehen.",
      warn_signage_visus_hint: "Hinweis: Für öffentliche Leitsysteme fordert der DBSV nach DIN 32975 Visus 0,1.",
      warn_above_fluent_range: "Sehwinkel > 2,0° (120′) x-Höhe: Über dem flüssigen Lesebereich nach Legge & Bigelow.",
      warn_below_legge_cps: "x-Höhen-Sehwinkel unter 12′ (0,20°): Unter der kritischen Lesegrenze (CPS) nach Legge & Bigelow.",
      cli_settings: "Eingaben",
      cli_results: "Ergebnisse",
      cli_audit: "Normen-Abgleich",
      cli_warnings: "Hinweise",
      cli_standard: "Norm / Textart",
      cli_ref: "Bezug",
      cli_required: "Soll",
      cli_actual: "Ist",
      cli_status: "Status",
      guide_jump: "Warum diese Werte? Normen & Quellen →",
      guide_title: "Hintergrund: Idee, Gemeinsamkeiten & Unterschiede der Normen",
      guide_core_title: "Der gemeinsame Gedanke: Sehwinkel statt Punkt",
      guide_core_body: "Eine Angabe wie „12 pt“ sagt allein wenig aus — auf dem Smartphone (30 cm), einem 32″-Monitor (70 cm) und einem Schild (3 m) wirkt sie völlig verschieden. Entscheidend für das Auge ist allein der Sehwinkel α auf der Netzhaut (über α = 2 · arctan(h / (2 · D)), in Bogenminuten ′ = 1/60°). Erst mit der echten Buchstabenhöhe, dem Sitzabstand D, der Monitor-PPI und der OS-Skalierung wird daraus eine konkrete Punkt- oder Pixelgröße.",
      guide_blog_link: "Praxis-Erklärung: Visual Arc, Arkustangens & x-Höhe (imarc.com)",
      guide_din_title: "DIN 1450:2013 (Deutschland)",
      guide_din_badge: "Bezug: Mittellänge (x-Höhe)",
      guide_din_body: "Leitnorm für inklusives Kommunikationsdesign (Print, Web, Beschilderung). Plant bewusst für die breite Bevölkerung (Norm-Visus 0,7 statt perfektem 1,0) und bezieht sich seit 2013 auf die x-Höhe, da Fließtext vor allem aus Kleinbuchstaben besteht und Schriften bei gleicher pt-Größe bis zu 40 % variieren. Skaliert über K_LV nach Sehschärfe und Beleuchtung.",
      guide_iso_title: "ISO 9241-303 (International)",
      guide_iso_badge: "Bezug: Versalhöhe (H)",
      guide_iso_body: "Internationale Bildschirm-Ergonomie für Büro- und Computerarbeitsplätze. Fordert mindestens 16′ und empfiehlt 20′–22′ für ermüdungsfreies Lesen bei normaler oder korrigierter Sehschärfe. Wichtig: Misst an der Großbuchstabenhöhe (H), nicht an der x-Höhe — umgerechnet (x/H ≈ 0,7) sind 20′–22′ H etwa 14′–15,5′ x-Höhe, also rund 10–20 % mehr als DIN-1450-Lesetext (13′). ISO ist damit die strengere Norm; eine DIN-Empfehlung kann gegen ISO „grenzwertig“ ausfallen.",
      guide_hfes_title: "ANSI/HFES 100-2007 (USA)",
      guide_hfes_badge: "Bezug: Zeichen-/Versalhöhe (H)",
      guide_hfes_body: "US-amerikanisches Ergonomie-Pendant für Computerarbeitsplätze (§ 7.2.6.1). Teilt die 16′-Untergrenze der ISO 9241-303, empfiehlt für komfortables Dauerlesen aber noch großzügigere 22′–30′. Für unkritische Fußnoten, Indizes oder Hochstellungen sind Ausnahmen bis 10′ zulässig.",
      guide_legge_title: "Legge & Bigelow (2011)",
      guide_legge_badge: "Bezug: Mittellänge (x-Höhe)",
      guide_legge_body: "Keine Industrienorm, sondern der maßgebliche Review aus der Sehforschung (Journal of Vision). Zeigt empirisch: Unter 0,20° (12′) x-Höhe — der Critical Print Size — bricht die Lesegeschwindigkeit abrupt ein. Zwischen 0,20° und 2,0° bleibt sie maximal flüssig; für ältere Augen steigt die Schwelle auf ca. 0,30° (18′) bis 1,0°.",
      guide_synth_title: "Gemeinsamkeiten & Unterschiede auf einen Blick",
      guide_synth_1: "Gemeinsam: Alle vier arbeiten abstandsunabhängig über den Sehwinkel und landen für normalen Desktop-Fließtext erstaunlich nah beieinander (ca. 13′–15′ x-Höhe bzw. 19′–21′ Versalhöhe).",
      guide_synth_2: "Wichtigster Unterschied: Das Bezugsmaß. DIN 1450 und Legge/Bigelow messen die x-Höhe, ISO 9241-303 und ANSI/HFES 100 die Versalhöhe (H). Wer beides mischt, liegt typischerweise ~40 % daneben.",
      guide_synth_3: "Zielgruppe & Kontext: DIN 1450 rechnet Sehschärfe (Visus) und Raumlicht explizit ein; ISO/HFES definieren feste Büro-Ergonomiewerte; Legge & Bigelow liefern die biologischen Grenzen des menschlichen Auges.",
      guide_units_title: "Welchen Wert wo einstellen? (UI pt vs. CSS px vs. Print pt)",
      guide_units_1: "UI pt: Native Windows-Programme, Office (Word bei 100 % Zoom, Outlook, LibreOffice), Windows Terminal sowie JetBrains-IDEs (PyCharm, IntelliJ).",
      guide_units_2: "CSS px (Web, VS Code & Browser): Zielgröße für Fließtext in CSS (font-size) und Electron-Apps wie VS Code (editor.fontSize), Obsidian oder Slack. Fester Faktor: 1 UI pt = 4/3 CSS px (12 pt = 16 px). Wichtig für Browser-Einstellungen: Die Standard-Schriftgröße (normal 16 px) wirkt als 1rem-Multiplikator auf ganze Websites — bei Werten deutlich über 18–20 px lieber den Seiten-Zoom nutzen, und die Mindestschriftgröße im Browser niedrig lassen (8–12 px), sonst brechen kleine UI-Elemente.",
      guide_units_3: "Print pt & macOS: Für Ausdrucke auf Papier gilt der physische Print-pt-Wert (1 pt = 0,353 mm, unabhängig vom Monitor). Auf macOS entspricht 1 pt in vielen nativen Apps direkt 1 CSS px statt 1,333 px.",
      guide_paywall_note: "(Normtext kostenpflichtig)",
      theme_auto: "Auto",
      theme_auto_title: "System-Design automatisch übernehmen",
      theme_light_title: "Heller Modus",
      theme_dark_title: "Dunkler Modus",
      footer_local: "Berechnung & TTF/OTF-Analyse laufen vollständig lokal im Browser.",
    },
    en: {
      app_title: "Font Size Calculator",
      app_subtitle: "Optimal Font Sizes for Your Setup · DIN 1450, ISO 9241-303, ANSI/HFES 100",
      mode_recommend: "Recommend",
      mode_cockpit: "Calculator",
      mode_sources: "Standards & Sources",
      mode_calc: "Calculate",
      mode_check: "Check Size",
      mode_compare: "All Standards",
      step_monitor: "My Monitor",
      step_distance: "Viewing Distance",
      step_font: "Typeface",
      step_profile: "Reading Profile",
      step_advanced: "Fine-Tuning (Acuity, Lighting, Norms)",
      section_viewing: "Viewing & Vision",
      section_standard: "Standard & Text Type",
      section_font: "Typeface & Proportions",
      section_display: "Display & Scaling",
      section_input_size: "Current Font Size",
      label_diagonal: "Diagonal",
      label_resolution: "Resolution",
      label_res_custom: "Custom Resolution",
      label_scale: "Windows / OS Scaling",
      label_distance: "Distance Eye ↔ Screen",
      label_visus: "Visual Acuity (Visus)",
      label_lighting: "Room Lighting (DIN 1450)",
      label_standard: "Standard / Text Type",
      label_klv_all: "Also apply DIN 1450 K_LV correction to ISO/HFES/Legge",
      label_font: "Typeface",
      label_x_ratio: "x-Height Ratio (x / em)",
      label_cap_ratio: "Cap-Height Ratio (H / em)",
      label_ppi: "Native PPI",
      label_inspect_font: "TTF/OTF…",
      label_value: "Size",
      label_unit: "Unit",
      label_print_mode: "Print / Paper (ignore screen scaling)",
      rec_heading: "Recommended Font Sizes for Your Setup",
      rec_explainer: "Practical starting settings for your setup (monitor & OS scaling already factored in):",
      rec_strip_label: "Practical starting settings (monitor & OS scaling factored in)",
      guide_jump_short: "Standards & sources →",
      app_guide_browser: "Browser",
      app_guide_browser_sub: "Base 16 px · Min 10–12 px",
      app_guide_os: "Windows / OS",
      app_guide_term: "Terminal & JetBrains",
      app_guide_vscode: "VS Code & CSS",
      app_guide_vscode_sub: "editor.fontSize / body",
      card_consult_title: "Small / UI Text",
      card_consult_desc: "Menus, captions, labels",
      card_body_title: "Body / Reading",
      card_body_desc: "Documents, code, articles",
      card_display_title: "Headings",
      card_display_desc: "Titles & emphasis",
      card_iso_note: "ISO 9241-303 recommended range (20–22′ cap height)",
      profile_compact: "Compact",
      profile_normal: "Normal",
      profile_reader: "Heavy reader",
      profile_compact_hint: "Lower edge of Optimal · max density at full reading speed (DIN 13′ x).",
      profile_normal_hint: "Center of Optimal · best everyday balance for web & work (ISO 20′ H).",
      profile_reader_hint: "Upper edge of Optimal · relaxed for long reading sessions (ISO 22′ H).",
      tier_rec: "Recommended",
      tier_reserve: "With reserve",
      tier_min_short: "Comp.",
      tier_rec_short: "Norm.",
      tier_reserve_short: "Long",
      card_active_hint: "Click any card to inspect it 1:1 below",
      font_typical_label: "Common typefaces (median)",
      font_median_short: "Median",
      font_range_short: "Common fonts",
      check_heading: "Check Your Font Size",
      check_size_hint: "Enter your current size and unit — preview and standards audit update live.",
      check_verdict_pass: "Optimal for body text — full reading speed, DIN 1450 & ISO met.",
      check_verdict_reserve: "Well legible (large / reserve) — all standards met, larger than the compact optimal range.",
      check_verdict_small_body: "Small for continuous reading — better suited for UI labels/captions.",
      check_verdict_too_small: "Significantly too small — falls below critical reading thresholds.",
      check_recommend_prefix: "Optimal body-text range for your setup:",
      check_inline_label: "Test size",
      check_inline_reset: "↺ Recommended",
      check_drag_hint: "Click/drag chart or enter size",
      check_badge_optimal: "Optimal ✓",
      check_badge_reserve: "Large / Reserve ✓",
      check_badge_tight: "Tight (UI only)",
      check_badge_small: "Too small",
      audit_drawer_summary: "All 9 individual criteria in detail",
      audit_drawer_short: "9 individual criteria",
      spectrum_heading: "Standards Scale · Body Text (UI pt)",
      specimen_heading: "1:1 Reading Specimen & Metrics",
      specimen_honest_match: "True 1:1 scale at 100% browser zoom",
      specimen_honest_diff: "Computed CSS size (1:1 on selected display at 100% zoom)",
      specimen_sample_heading: "Typography at the right visual angle",
      specimen_sample_body: "Good typography is unobtrusive — it steps back behind the content and lets the eye read effortlessly over long sessions.",
      specimen_sample_ui: "File · Edit · View · Ln 42, Col 8 · UTF-8 · 100%",
      specimen_sample_code_head: "angle.py — Code & Terminal",
      role_spread_prefix: "Fonts",
      role_all_safe_prefix: "all safe from",
      lighting_good: "Good",
      lighting_medium: "Medium",
      lighting_poor: "Poor",
      visus_normal: "Normal (1.0)",
      visus_din: "DIN Norm (0.7)",
      visus_senior: "Comfort (0.5)",
      visus_low: "Accessible (0.4)",
      unit_ui_pt: "pt (Windows / Word / IDE)",
      unit_css_px: "px (Web / CSS)",
      unit_phys_pt: "pt (Print / physical)",
      unit_dev_px: "px (Panel device pixels)",
      unit_x_mm: "mm (x-height)",
      unit_cap_mm: "mm (Cap height H)",
      ref_x_height: "x-height",
      ref_cap_height: "cap height",
      metric_ui_pt: "Set Size (UI pt)",
      metric_css_px: "CSS Size (px)",
      metric_phys_pt: "Physical (Print pt)",
      metric_dev_px: "Device Pixels (Panel)",
      metric_x_mm: "x-Height (x)",
      metric_cap_mm: "Cap Height (H)",
      metric_x_angle: "Visual Angle (x-height)",
      metric_cap_angle: "Visual Angle (cap height)",
      metric_klv: "Correction Factor K_LV",
      metric_logical_ppi: "Effective PPI",
      viz_preview: "1:1 Preview on Your Monitor",
      viz_preview_note: "Exact computed CSS pixels · left H (cap), right x (x-height) & 0 (baseline)",
      viz_geometry: "Geometry · Eye ↔ Display",
      viz_geometry_note: "Optical cone exaggerated · true visual angle shown exactly",
      viz_spectrum: "What do the standards say? Body text compared (in pt)",
      viz_audit: "Standards Compliance",
      viz_compare: "All Standards Side-by-Side",
      viz_eye: "Eye",
      viz_display: "Display",
      specimen_sentence: "Good typography is unobtrusive — it lets you read effortlessly without eye strain.",
      preset_din1450_body: "DIN 1450 · Body Text (13′ x-height)",
      preset_din1450_consult: "DIN 1450 · Consultation Text (10′ x-height)",
      preset_din1450_display: "DIN 1450 · Display Headline (20′ x-height)",
      preset_din1450_signage: "DIN 1450 · Signage Text (9′ x-height)",
      preset_iso9241_min: "ISO 9241-303 · Minimum (16′ cap height)",
      preset_iso9241_rec: "ISO 9241-303 · Recommended (20–22′ cap height)",
      preset_hfes100_min: "ANSI/HFES 100 · Minimum (16′ cap height)",
      preset_hfes100_rec: "ANSI/HFES 100 · Comfortable (22–30′ cap height)",
      preset_hfes100_footnote: "ANSI/HFES 100 · Footnote (10′ cap height)",
      preset_legge_cps: "Legge & Bigelow · Critical Print Size (12′ x-height)",
      preset_legge_comfort: "Legge & Bigelow · Older eyes (18′ x-height)",
      status_pass: "Pass",
      status_marginal: "Marginal",
      status_fail: "Too small",
      status_large: "Above plateau",
      warn_low_device_px: "x-height is below 9 device pixels — rasterization/hinting may degrade legibility.",
      warn_visus_below_04: "Visus < 0.4: DIN 1450 / DBSV recommends max factor 1.75 for body text (field-of-view limit).",
      warn_signage_close_distance: "DIN 1450 signage text applies to viewing distances >= 100 cm.",
      warn_signage_visus_hint: "Note: DBSV recommends Visus 0.1 per DIN 32975 for public wayfinding signage.",
      warn_above_fluent_range: "Visual angle > 2.0° (120′) x-height: exceeds Legge & Bigelow fluent reading plateau.",
      warn_below_legge_cps: "x-height visual angle below 12′ (0.20°): below Legge & Bigelow Critical Print Size (CPS).",
      cli_settings: "Inputs",
      cli_results: "Results",
      cli_audit: "Standards Audit",
      cli_warnings: "Notes",
      cli_standard: "Standard / Text Type",
      cli_ref: "Ref",
      cli_required: "Target",
      cli_actual: "Actual",
      cli_status: "Status",
      guide_jump: "Why these values? Standards & sources →",
      guide_title: "Background: Rationale, Commonalities & Differences",
      guide_core_title: "The Shared Idea: Visual Angle Instead of Points",
      guide_core_body: "A bare value like '12 pt' means very different things on a phone (30 cm), a 32″ monitor (70 cm), and a wall sign (3 m). What matters to the human eye is the visual angle α subtended on the retina (α = 2 · arctan(h / (2 · D)), measured in arcminutes ′ = 1/60°). Only by combining actual letter height, viewing distance D, native panel PPI, and OS scaling do we arrive at the exact pt or px value to set.",
      guide_blog_link: "Practical explainer: Visual Arc, Arctangent & x-Height (imarc.com)",
      guide_din_title: "DIN 1450:2013 (Germany)",
      guide_din_badge: "Reference: x-height",
      guide_din_body: "German legibility standard for inclusive print, web, and wayfinding typography. Targets the broader population (norm visual acuity 0.7 rather than perfect 1.0) and switched in 2013 to x-height because body text is mostly lowercase and typefaces vary up to 40% at the same point size. Adjusts via K_LV for acuity and ambient lighting.",
      guide_iso_title: "ISO 9241-303 (International)",
      guide_iso_badge: "Reference: Cap height (H)",
      guide_iso_body: "International ergonomics standard specifically for electronic visual displays. Requires at least 16′ and recommends 20′–22′ for comfortable viewing with normal or corrected vision. Crucially, it measures uppercase letter height (H), not x-height — once converted (x/H ≈ 0.7), 20′–22′ H is roughly 14′–15.5′ x-height, about 10–20 % above DIN 1450 body text (13′). ISO is therefore the stricter standard; a DIN-based recommendation may rate as “borderline” against ISO.",
      guide_hfes_title: "ANSI/HFES 100-2007 (USA)",
      guide_hfes_badge: "Reference: Character / cap height (H)",
      guide_hfes_body: "US human-factors workstation standard (§ 7.2.6.1). Shares ISO 9241-303's 16′ minimum for body text, but recommends a more generous 22′–30′ for comfortable sustained reading, while allowing down to 10′ for non-critical footnotes, subscripts, and superscripts.",
      guide_legge_title: "Legge & Bigelow (2011)",
      guide_legge_badge: "Reference: x-height",
      guide_legge_body: "Not an industrial standard, but the landmark vision-science review (Journal of Vision). Shows empirically that reading speed drops sharply below 0.20° (12′) x-height (Critical Print Size), stays maximally fluent from 0.20° to 2.0°, and shifts toward 0.30° (18′)–1.0° for older or less flexible eyes.",
      guide_synth_title: "Commonalities & Differences at a Glance",
      guide_synth_1: "In common: All four specify distance-independent visual angles and converge remarkably closely for desktop body text (~13′–15′ x-height, or ~19′–21′ cap height).",
      guide_synth_2: "Biggest difference: Reference dimension. DIN 1450 and Legge & Bigelow measure x-height; ISO 9241-303 and ANSI/HFES 100 measure cap height (H). Mixing them introduces a ~40% error.",
      guide_synth_3: "Scope & audience: DIN 1450 explicitly scales for visual acuity and lighting; ISO/HFES define fixed ergonomic workstation targets; Legge & Bigelow establish the biological floor and ceiling of fluent reading.",
      guide_units_title: "Which value goes where? (UI pt vs. CSS px vs. Print pt)",
      guide_units_1: "UI pt: Native Windows apps, office suites (Word at 100% zoom, Outlook, LibreOffice), Windows Terminal, and JetBrains IDEs (PyCharm, IntelliJ).",
      guide_units_2: "CSS px (Web, VS Code & Browsers): Target body size for CSS (font-size) and Electron apps like VS Code (editor.fontSize), Obsidian, or Slack. Fixed ratio: 1 UI pt = 4/3 CSS px (12 pt = 16 px). Browser tip: Changing the browser's default font size (normally 16 px) scales 1rem across entire sites — if your target is well above 18–20 px, prefer page zoom instead, and keep the browser's minimum font size low (8–12 px) so small UI badges don't break.",
      guide_units_3: "Print pt & macOS: For printed documents, use the physical Print pt value (1 pt = 0.353 mm, independent of monitor PPI). On macOS, 1 pt in many native apps maps directly to 1 CSS px rather than 1.333 px.",
      guide_paywall_note: "(Standard text is paywalled)",
      theme_auto: "Auto",
      theme_auto_title: "Follow system theme automatically",
      theme_light_title: "Light mode",
      theme_dark_title: "Dark mode",
      footer_local: "All calculations & TTF/OTF inspection run locally in your browser.",
    },
  };

  function correctionFactor(preset, visus, lighting, applyKlvToAll) {
    if (visus <= 0) throw new Error("Visus must be greater than 0.");
    if (!(lighting in LIGHTING_FACTORS)) throw new Error(`Unknown lighting level: ${lighting}`);
    if (preset.supports_klv) {
      return LIGHTING_FACTORS[lighting] / visus;
    }
    if (applyKlvToAll) {
      const lightRatio = LIGHTING_FACTORS[lighting] / LIGHTING_FACTORS.good;
      return lightRatio * (preset.norm_visus / visus);
    }
    return 1.0;
  }

  function ppiFromDiagonal(diagonalIn, widthPx, heightPx) {
    if (diagonalIn <= 0 || widthPx <= 0 || heightPx <= 0) {
      throw new Error("Diagonal and resolution dimensions must be positive.");
    }
    return Math.hypot(widthPx, heightPx) / diagonalIn;
  }

  function heightMmFromArcmin(arcmin, distanceCm) {
    if (distanceCm <= 0) throw new Error("Viewing distance must be greater than 0.");
    if (arcmin <= 0) throw new Error("Visual angle must be greater than 0.");
    const distanceMm = distanceCm * 10.0;
    const angleRad = ((arcmin / 60.0) * Math.PI) / 180.0;
    return 2.0 * distanceMm * Math.tan(angleRad / 2.0);
  }

  function arcminFromHeightMm(heightMm, distanceCm) {
    if (distanceCm <= 0) throw new Error("Viewing distance must be greater than 0.");
    if (heightMm <= 0) throw new Error("Height must be greater than 0.");
    const distanceMm = distanceCm * 10.0;
    const angleRad = 2.0 * Math.atan(heightMm / (2.0 * distanceMm));
    return ((angleRad * 180.0) / Math.PI) * 60.0;
  }

  function evaluateAgainstStandards(xAngleArcmin, capAngleArcmin, visus, lighting, applyKlvToAll) {
    const evalIds = [
      "din1450_consult",
      "din1450_body",
      "din1450_display",
      "iso9241_min",
      "iso9241_rec",
      "hfes100_min",
      "hfes100_rec",
      "legge_cps",
      "legge_comfort",
    ];
    return evalIds.map((pid) => {
      const preset = PRESETS[pid];
      const k = correctionFactor(preset, visus, lighting, applyKlvToAll);
      let req = preset.base_arcmin * k;
      if (preset.max_arcmin !== null && preset.max_arcmin < 60.0 && preset.min_arcmin < preset.base_arcmin) {
        req = preset.min_arcmin * k;
      }
      const actual = preset.reference === "x_height" ? xAngleArcmin : capAngleArcmin;
      const ratio = actual / req;

      let status;
      if (pid === "legge_cps" && actual > 120.0) {
        status = "large";
      } else if (ratio >= 0.98) {
        status = "pass";
      } else if (ratio >= 0.85) {
        status = "marginal";
      } else {
        status = "fail";
      }

      return {
        preset_id: preset.id,
        standard_group: preset.standard_group,
        standard_code: preset.standard_code,
        reference: preset.reference,
        required_arcmin: req,
        actual_arcmin: actual,
        ratio,
        status,
      };
    });
  }

  function collectWarnings(preset, distanceCm, visus, xAngleArcmin, xHeightDevPx) {
    const warnings = [];
    if (xHeightDevPx < 9.0) warnings.push("low_device_px");
    if (visus < 0.4 && (!preset || preset.id !== "din1450_signage")) {
      warnings.push("visus_below_04");
    }
    if (preset && preset.min_distance_cm !== null && distanceCm < preset.min_distance_cm) {
      warnings.push("signage_close_distance");
    }
    if (preset && preset.id === "din1450_signage" && visus > 0.15) {
      warnings.push("signage_visus_hint");
    }
    if (xAngleArcmin > 120.0) {
      warnings.push("above_fluent_range");
    } else if (xAngleArcmin < 12.0) {
      warnings.push("below_legge_cps");
    }
    return warnings;
  }

  function deriveSizesFromBodyMm(fontBodyMm, xRatio, capRatio, display) {
    const xHeightMm = fontBodyMm * xRatio;
    const capHeightMm = fontBodyMm * capRatio;
    const ptPhysical = fontBodyMm / MM_PER_PT;

    const devPxPerMm = display.ppi_native / MM_PER_INCH;
    const fontDevPx = fontBodyMm * devPxPerMm;
    const xHeightDevPx = xHeightMm * devPxPerMm;
    const capHeightDevPx = capHeightMm * devPxPerMm;

    const fontCssPx = fontDevPx / display.scale_factor;
    const xHeightCssPx = xHeightDevPx / display.scale_factor;
    const capHeightCssPx = capHeightDevPx / display.scale_factor;
    const ptUi = fontCssPx / CSS_PX_PER_PT;

    return {
      x_height_mm: xHeightMm,
      cap_height_mm: capHeightMm,
      font_body_mm: fontBodyMm,
      pt_physical: ptPhysical,
      x_height_dev_px: xHeightDevPx,
      cap_height_dev_px: capHeightDevPx,
      font_dev_px: fontDevPx,
      x_height_css_px: xHeightCssPx,
      cap_height_css_px: capHeightCssPx,
      font_css_px: fontCssPx,
      pt_ui: ptUi,
    };
  }

  function fontFromPayload(payload) {
    const fid = String(payload.font_id || "typical");
    if (FONT_MAP[fid]) return FONT_MAP[fid];
    return {
      id: "custom",
      name: String(payload.font_name || "Custom"),
      category: "custom",
      x_ratio: Number(payload.x_ratio ?? 0.50),
      cap_ratio: Number(payload.cap_ratio ?? 0.70),
      css_family: String(payload.css_family || "system-ui, sans-serif"),
      source: "custom",
    };
  }

  function displayFromPayload(payload) {
    let ppi;
    if (payload.ppi_override) {
      ppi = Number(payload.ppi_override);
    } else if (payload.diagonal_in && payload.width_px && payload.height_px) {
      ppi = ppiFromDiagonal(Number(payload.diagonal_in), Number(payload.width_px), Number(payload.height_px));
    } else {
      ppi = Number(payload.ppi_native ?? 96.0);
    }
    const scaleFactor = Number(payload.scale_factor ?? 1.0);
    if (ppi <= 0) throw new Error("Native PPI must be greater than 0.");
    if (scaleFactor <= 0) throw new Error("Scale factor must be greater than 0.");
    return {
      ppi_native: ppi,
      scale_factor: scaleFactor,
      logical_ppi: ppi / scaleFactor,
      diagonal_in: payload.diagonal_in ? Number(payload.diagonal_in) : null,
      width_px: payload.width_px ? Number(payload.width_px) : null,
      height_px: payload.height_px ? Number(payload.height_px) : null,
    };
  }

  function calculateForPreset({
    preset_id,
    distance_cm = 70.0,
    visus = 0.7,
    lighting = "good",
    font = FONT_MAP.generic,
    x_ratio = null,
    cap_ratio = null,
    display = { ppi_native: 96.0, scale_factor: 1.0 },
    apply_klv_to_all = false,
  }) {
    const preset = PRESETS[String(preset_id).trim().toLowerCase()];
    if (!preset) throw new Error(`Unknown preset: ${preset_id}`);
    const xr = x_ratio !== null && x_ratio !== undefined ? Number(x_ratio) : font.x_ratio;
    const cr = cap_ratio !== null && cap_ratio !== undefined ? Number(cap_ratio) : font.cap_ratio;
    if (xr <= 0 || cr <= 0 || xr > 1.2 || cr > 1.2) {
      throw new Error("x_ratio and cap_ratio must be positive ratios.");
    }
    const klv = correctionFactor(preset, visus, lighting, apply_klv_to_all);
    const targetArcmin = preset.base_arcmin * klv;
    const targetMm = heightMmFromArcmin(targetArcmin, distance_cm);
    const fontBodyMm = preset.reference === "x_height" ? targetMm / xr : targetMm / cr;

    const metrics = deriveSizesFromBodyMm(fontBodyMm, xr, cr, display);
    const xAngleArcmin = arcminFromHeightMm(metrics.x_height_mm, distance_cm);
    const capAngleArcmin = arcminFromHeightMm(metrics.cap_height_mm, distance_cm);
    const warnings = collectWarnings(preset, distance_cm, visus, xAngleArcmin, metrics.x_height_dev_px);
    const evaluations = evaluateAgainstStandards(xAngleArcmin, capAngleArcmin, visus, lighting, apply_klv_to_all);

    return {
      preset_id: preset.id,
      standard_group: preset.standard_group,
      standard_code: preset.standard_code,
      reference: preset.reference,
      distance_cm,
      visus,
      lighting,
      klv_factor: klv,
      font_name: font.name,
      x_ratio: xr,
      cap_ratio: cr,
      ppi_native: display.ppi_native,
      scale_factor: display.scale_factor,
      base_arcmin: preset.base_arcmin,
      target_arcmin: targetArcmin,
      x_angle_arcmin: xAngleArcmin,
      x_angle_deg: xAngleArcmin / 60.0,
      cap_angle_arcmin: capAngleArcmin,
      cap_angle_deg: capAngleArcmin / 60.0,
      warnings,
      evaluations,
      ...metrics,
    };
  }

  function checkFontSize({
    value,
    unit = "ui_pt",
    distance_cm = 70.0,
    visus = 0.7,
    lighting = "good",
    font = FONT_MAP.generic,
    x_ratio = null,
    cap_ratio = null,
    display = { ppi_native: 96.0, scale_factor: 1.0 },
    apply_klv_to_all = false,
  }) {
    if (value <= 0) throw new Error("Font size value must be greater than 0.");
    const xr = x_ratio !== null && x_ratio !== undefined ? Number(x_ratio) : font.x_ratio;
    const cr = cap_ratio !== null && cap_ratio !== undefined ? Number(cap_ratio) : font.cap_ratio;
    if (xr <= 0 || cr <= 0) throw new Error("x_ratio and cap_ratio must be positive.");

    const devPxPerMm = display.ppi_native / MM_PER_INCH;
    let fontBodyMm;
    if (unit === "ui_pt") {
      const fontCssPx = value * CSS_PX_PER_PT;
      fontBodyMm = (fontCssPx * display.scale_factor) / devPxPerMm;
    } else if (unit === "css_px") {
      fontBodyMm = (value * display.scale_factor) / devPxPerMm;
    } else if (unit === "dev_px") {
      fontBodyMm = value / devPxPerMm;
    } else if (unit === "phys_pt") {
      fontBodyMm = value * MM_PER_PT;
    } else if (unit === "x_mm") {
      fontBodyMm = value / xr;
    } else if (unit === "cap_mm") {
      fontBodyMm = value / cr;
    } else {
      throw new Error(`Unsupported unit: ${unit}`);
    }

    const metrics = deriveSizesFromBodyMm(fontBodyMm, xr, cr, display);
    const xAngleArcmin = arcminFromHeightMm(metrics.x_height_mm, distance_cm);
    const capAngleArcmin = arcminFromHeightMm(metrics.cap_height_mm, distance_cm);
    const warnings = collectWarnings(null, distance_cm, visus, xAngleArcmin, metrics.x_height_dev_px);
    const evaluations = evaluateAgainstStandards(xAngleArcmin, capAngleArcmin, visus, lighting, apply_klv_to_all);

    return {
      input_value: value,
      input_unit: unit,
      distance_cm,
      visus,
      lighting,
      font_name: font.name,
      x_ratio: xr,
      cap_ratio: cr,
      ppi_native: display.ppi_native,
      scale_factor: display.scale_factor,
      x_angle_arcmin: xAngleArcmin,
      x_angle_deg: xAngleArcmin / 60.0,
      cap_angle_arcmin: capAngleArcmin,
      cap_angle_deg: capAngleArcmin / 60.0,
      warnings,
      evaluations,
      ...metrics,
    };
  }

  function commonFromPayload(payload) {
    const font = fontFromPayload(payload);
    const display = displayFromPayload(payload);
    return {
      distance_cm: Number(payload.distance_cm ?? 70.0),
      visus: Number(payload.visus ?? 0.7),
      lighting: String(payload.lighting || "good"),
      font,
      x_ratio: Number(payload.x_ratio ?? font.x_ratio),
      cap_ratio: Number(payload.cap_ratio ?? font.cap_ratio),
      display,
      apply_klv_to_all: Boolean(payload.apply_klv_to_all),
    };
  }

  function get_bootstrap(initialLang = "de") {
    const browserLang =
      typeof navigator !== "undefined" && navigator.language && !navigator.language.toLowerCase().startsWith("de")
        ? "en"
        : initialLang;
    return {
      initial_lang: browserLang in TRANSLATIONS ? browserLang : "de",
      translations: TRANSLATIONS,
      presets: Object.values(PRESETS).map((p) => ({
        id: p.id,
        standard_group: p.standard_group,
        standard_code: p.standard_code,
        reference: p.reference,
        base_arcmin: p.base_arcmin,
        supports_klv: p.supports_klv,
        norm_visus: p.norm_visus,
        source_note: p.source_note,
      })),
      fonts: FONTS.map((f) => ({ ...f })),
      resolution_presets: RESOLUTION_PRESETS.map((r) => ({ ...r })),
      lighting_factors: { ...LIGHTING_FACTORS },
      supports_file_picker: true,
    };
  }

  function recommend(payload) {
    const common = commonFromPayload(payload);
    const consult = calculateForPreset({ preset_id: "din1450_consult", ...common });
    const body = calculateForPreset({ preset_id: "din1450_body", ...common });
    const displayH = calculateForPreset({ preset_id: "din1450_display", ...common });
    const isoMin = calculateForPreset({ preset_id: "iso9241_min", ...common });
    const isoRec = calculateForPreset({ preset_id: "iso9241_rec", ...common });

    const recBodyPt = Math.max(body.pt_ui, (isoRec.pt_ui * 20.0) / 21.0);
    const recPt = {
      consult: consult.pt_ui,
      body: recBodyPt,
      display: Math.max(displayH.pt_ui, 1.5 * recBodyPt),
    };

    const xOverCap = common.x_ratio / common.cap_ratio;
    const ptPerXArcmin = body.pt_ui / body.x_angle_arcmin;
    const resBodyPt = Math.max(recBodyPt, (isoRec.pt_ui * 22.0) / 21.0);
    const reservePt = {
      consult: Math.max(consult.pt_ui, isoMin.pt_ui),
      body: resBodyPt,
      display: Math.max(recPt.display, 1.5 * resBodyPt),
    };
    const reserveCeilingPt = Math.max(resBodyPt, 30.0 * xOverCap * ptPerXArcmin);

    const recommended = {};
    const reserve = {};
    for (const role of ["consult", "body", "display"]) {
      recommended[role] = checkFontSize({ value: recPt[role], unit: "ui_pt", ...common });
      reserve[role] = checkFontSize({ value: reservePt[role], unit: "ui_pt", ...common });
    }

    return {
      ppi_native: Math.round(common.display.ppi_native * 100) / 100,
      logical_ppi: Math.round(common.display.logical_ppi * 100) / 100,
      consult,
      body,
      display: displayH,
      iso_rec: isoRec,
      legge_cps: calculateForPreset({ preset_id: "legge_cps", ...common }),
      recommended,
      reserve,
      reserve_ceiling_body_pt: reserveCeilingPt,
    };
  }

  function calculate(payload) {
    const common = commonFromPayload(payload);
    return calculateForPreset({ preset_id: String(payload.preset_id || "din1450_body"), ...common });
  }

  function check(payload) {
    const common = commonFromPayload(payload);
    const res = checkFontSize({
      value: Number(payload.value ?? 12.0),
      unit: String(payload.unit || "ui_pt"),
      ...common,
    });
    const bodyRef = calculateForPreset({ preset_id: "din1450_body", ...common });
    return {
      ...res,
      recommended_body_pt_ui: bodyRef.pt_ui,
      recommended_body_css_px: bodyRef.font_css_px,
    };
  }

  function compare(payload) {
    const common = commonFromPayload(payload);
    return Object.keys(PRESETS).map((pid) => calculateForPreset({ preset_id: pid, ...common }));
  }

  function compute_ppi(diagonalIn, widthPx, heightPx) {
    return { ppi: Math.round(ppiFromDiagonal(Number(diagonalIn), Number(widthPx), Number(heightPx)) * 100) / 100 };
  }

  // --- Pure-JS OpenType / TrueType (head + OS/2 v2+ + name) Inspector ---
  function readTag(view, offset) {
    return String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3)
    );
  }

  function readNameRecord(view, nameOffset, targetId) {
    if (nameOffset + 6 > view.byteLength) return null;
    const count = view.getUint16(nameOffset + 2, false);
    const stringOffset = view.getUint16(nameOffset + 4, false);
    const storage = nameOffset + stringOffset;
    let fallback = null;
    for (let i = 0; i < count; i++) {
      const recPos = nameOffset + 6 + i * 12;
      if (recPos + 12 > view.byteLength) break;
      const platformId = view.getUint16(recPos, false);
      const encodingId = view.getUint16(recPos + 2, false);
      const nameId = view.getUint16(recPos + 6, false);
      const length = view.getUint16(recPos + 8, false);
      const offset = view.getUint16(recPos + 10, false);
      if (nameId !== targetId) continue;
      const start = storage + offset;
      if (start + length > view.byteLength) continue;
      if (platformId === 3 && (encodingId === 1 || encodingId === 10)) {
        let str = "";
        for (let j = 0; j + 1 < length; j += 2) {
          str += String.fromCharCode(view.getUint16(start + j, false));
        }
        return str.trim();
      }
      if (platformId === 1 && encodingId === 0 && fallback === null) {
        let str = "";
        for (let j = 0; j < length; j++) {
          str += String.fromCharCode(view.getUint8(start + j));
        }
        fallback = str.trim();
      }
    }
    return fallback;
  }

  function inspectFontBuffer(arrayBuffer, fileName) {
    const view = new DataView(arrayBuffer);
    if (view.byteLength < 12) throw new Error("Invalid font file (too short).");

    let sfntOffset = 0;
    if (readTag(view, 0) === "ttcf") {
      if (view.byteLength < 16) throw new Error("Invalid TrueType Collection header.");
      const numFonts = view.getUint32(8, false);
      if (numFonts < 1) throw new Error("Empty TrueType Collection.");
      sfntOffset = view.getUint32(12, false);
    }

    if (sfntOffset + 12 > view.byteLength) {
      throw new Error("File is too small to be a valid TrueType/OpenType font.");
    }
    const sig = view.getUint32(sfntOffset, false);
    const sigTag = readTag(view, sfntOffset);
    if (sig !== 0x00010000 && sigTag !== "OTTO" && sigTag !== "true" && sigTag !== "typ1") {
      throw new Error(`Unsupported font header signature: ${sigTag}`);
    }

    const numTables = view.getUint16(sfntOffset + 4, false);
    const tables = {};
    let pos = sfntOffset + 12;
    for (let i = 0; i < numTables; i++) {
      if (pos + 16 > view.byteLength) break;
      const tag = readTag(view, pos);
      const tblOffset = view.getUint32(pos + 8, false);
      const tblLength = view.getUint32(pos + 12, false);
      tables[tag] = [tblOffset, tblLength];
      pos += 16;
    }

    if (!tables.head || !tables["OS/2"]) {
      throw new Error("Font is missing required 'head' or 'OS/2' table.");
    }

    const [headOffset] = tables.head;
    const unitsPerEm = view.getUint16(headOffset + 18, false);
    if (unitsPerEm === 0) throw new Error("Invalid unitsPerEm (0) in 'head' table.");

    const [os2Offset, os2Len] = tables["OS/2"];
    const os2Version = view.getUint16(os2Offset, false);
    if (os2Version < 2 || os2Len < 90) {
      throw new Error(`OS/2 table version ${os2Version} does not store sxHeight/sCapHeight (requires >= 2).`);
    }

    const sxHeight = view.getInt16(os2Offset + 86, false);
    const sCapHeight = view.getInt16(os2Offset + 88, false);
    if (sxHeight <= 0 || sCapHeight <= 0) {
      throw new Error(`Font reports non-positive OS/2 metrics (sxHeight=${sxHeight}, sCapHeight=${sCapHeight}).`);
    }

    let familyName = null;
    if (tables.name) {
      familyName = readNameRecord(view, tables.name[0], 1);
    }

    const stem = String(fileName || "custom").replace(/\.[^.]+$/, "");
    const displayName = familyName || stem;
    const xRatio = Math.round((sxHeight / unitsPerEm) * 10000) / 10000;
    const capRatio = Math.round((sCapHeight / unitsPerEm) * 10000) / 10000;

    return {
      id: stem.toLowerCase(),
      name: displayName,
      category: "custom",
      x_ratio: xRatio,
      cap_ratio: capRatio,
      css_family: `'${displayName}', system-ui, sans-serif`,
      source: fileName || "local",
    };
  }

  const engine = {
    LIGHTING_FACTORS,
    RESOLUTION_PRESETS,
    PRESETS,
    FONTS,
    TRANSLATIONS,
    get_bootstrap,
    recommend,
    calculate,
    check,
    compare,
    compute_ppi,
    inspectFontBuffer,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = engine;
  }
  root.FontSizeEngine = engine;
})(typeof globalThis !== "undefined" ? globalThis : window);
