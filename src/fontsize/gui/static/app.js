/* Font Size Calculator — UI Controller */

(() => {
  const state = {
    lang: "de",
    themePref: localStorage.getItem("fontsize-theme") || "auto", // auto | light | dark
    mode: "recommend", // recommend | check | compare
    profile: localStorage.getItem("fontsize-profile") || "normal", // normal | reader
    activeRole: "body", // consult | body | display
    // Step 1: Monitor
    diagonal_in: 32,
    res_preset: "qhd",
    width_px: 2560,
    height_px: 1440,
    scale_factor: 1.0,
    // Step 2: Distance
    distance_cm: 70,
    // Step 3: Font
    font_id: "segoe_ui",
    font_name: "Segoe UI",
    css_family: "'Segoe UI', system-ui, sans-serif",
    x_ratio: 0.5,
    cap_ratio: 0.7,
    // Fine-tuning
    visus: 0.7,
    lighting: "good",
    apply_klv_to_all: false,
    // Check mode
    check_value: 11,
    check_unit: "ui_pt",
    // Bootstrap & cached results
    translations: {},
    fonts: [],
    resolution_presets: [],
    supports_file_picker: false,
    lastRecommend: null,
    lastCheck: null,
    lastCompare: null,
  };

  const hasPyWebView = () => Boolean(window.pywebview && window.pywebview.api);

  async function apiCall(method, ...args) {
    if (hasPyWebView()) {
      return await window.pywebview.api[method](...args);
    }
    if (method === "get_bootstrap") {
      const r = await fetch("/api/bootstrap");
      return await r.json();
    }
    const r = await fetch(`/api/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(args[0] || {}),
    });
    return await r.json();
  }

  const $ = (id) => document.getElementById(id);
  const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");

  function applyTheme(pref) {
    state.themePref = pref;
    localStorage.setItem("fontsize-theme", pref);
    const isDark = pref === "dark" || (pref === "auto" && darkMedia.matches);
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    document.documentElement.dataset.themePref = pref;
    document.querySelectorAll("[data-theme-pref]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themePref === pref);
    });
  }

  function tr(key) {
    const dict = state.translations[state.lang] || state.translations.de || {};
    return dict[key] || key;
  }

  function fmt(num, digits = 1) {
    if (num == null || Number.isNaN(num)) return "—";
    const s = Number(num).toFixed(digits);
    return state.lang === "de" ? s.replace(".", ",") : s;
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang;
    const textMap = {
      "t-app-title": "app_title",
      "t-app-subtitle": "app_subtitle",
      "t-mode-recommend": "mode_recommend",
      "t-mode-check": "mode_check",
      "t-mode-compare": "mode_compare",
      "t-step-monitor": "step_monitor",
      "t-step-distance": "step_distance",
      "t-step-font": "step_font",
      "t-step-advanced": "step_advanced",
      "t-section-input-size": "section_input_size",
      "t-label-diagonal": "label_diagonal",
      "t-label-resolution": "label_resolution",
      "t-label-scale": "label_scale",
      "t-label-distance": "label_distance",
      "t-label-visus": "label_visus",
      "t-label-lighting": "label_lighting",
      "t-label-x-ratio": "label_x_ratio",
      "t-label-cap-ratio": "label_cap_ratio",
      "t-label-klv-all": "label_klv_all",
      "t-label-value": "label_value",
      "t-label-unit": "label_unit",
      "t-visus-normal": "visus_normal",
      "t-visus-din": "visus_din",
      "t-visus-senior": "visus_senior",
      "t-visus-low": "visus_low",
      "t-lighting-good": "lighting_good",
      "t-lighting-medium": "lighting_medium",
      "t-lighting-poor": "lighting_poor",
      "t-unit-ui-pt": "unit_ui_pt",
      "t-unit-css-px": "unit_css_px",
      "t-unit-phys-pt": "unit_phys_pt",
      "t-unit-dev-px": "unit_dev_px",
      "t-unit-x-mm": "unit_x_mm",
      "t-unit-cap-mm": "unit_cap_mm",
      "t-rec-heading": "rec_heading",
      "t-rec-explainer": "rec_explainer",
      "t-card-consult-title": "card_consult_title",
      "t-card-consult-desc": "card_consult_desc",
      "t-card-body-title": "card_body_title",
      "t-card-body-desc": "card_body_desc",
      "t-profile-normal": "profile_normal",
      "t-profile-reader": "profile_reader",
      "t-card-display-title": "card_display_title",
      "t-card-display-desc": "card_display_desc",
      "t-check-heading": "check_heading",
      "t-metric-x-angle": "metric_x_angle",
      "t-metric-cap-angle": "metric_cap_angle",
      "t-metric-x-mm": "metric_x_mm",
      "t-viz-preview": "viz_preview",
      "t-viz-geometry": "viz_geometry",
      "t-viz-spectrum": "viz_spectrum",
      "t-viz-compare": "viz_compare",
      "th-standard": "cli_standard",
      "th-ref": "cli_ref",
      "btn-jump-guide": "guide_jump",
      "t-guide-title": "guide_title",
      "t-guide-core-title": "guide_core_title",
      "t-guide-core-body": "guide_core_body",
      "t-guide-blog-link": "guide_blog_link",
      "t-guide-din-title": "guide_din_title",
      "t-guide-din-badge": "guide_din_badge",
      "t-guide-din-body": "guide_din_body",
      "t-guide-iso-title": "guide_iso_title",
      "t-guide-iso-badge": "guide_iso_badge",
      "t-guide-iso-body": "guide_iso_body",
      "t-guide-hfes-title": "guide_hfes_title",
      "t-guide-hfes-badge": "guide_hfes_badge",
      "t-guide-hfes-body": "guide_hfes_body",
      "t-guide-legge-title": "guide_legge_title",
      "t-guide-legge-badge": "guide_legge_badge",
      "t-guide-legge-body": "guide_legge_body",
      "t-guide-synth-title": "guide_synth_title",
      "t-guide-synth-1": "guide_synth_1",
      "t-guide-synth-2": "guide_synth_2",
      "t-guide-synth-3": "guide_synth_3",
      "t-guide-paywall-1": "guide_paywall_note",
      "t-guide-paywall-2": "guide_paywall_note",
    };

    Object.entries(textMap).forEach(([elId, key]) => {
      const el = $(elId);
      if (el) el.textContent = tr(key);
    });

    $("btn-pick-font").textContent = tr("label_inspect_font");
    $("specimen-paragraph").textContent = tr("specimen_sentence");
    $("btn-theme-auto").textContent = tr("theme_auto");
    $("btn-theme-auto").title = tr("theme_auto_title");
    $("btn-theme-light").title = tr("theme_light_title");
    $("btn-theme-dark").title = tr("theme_dark_title");
    updateFontBadge();
  }

  function populateResolutions() {
    const sel = $("input-resolution");
    sel.innerHTML = "";
    state.resolution_presets.forEach((rp) => {
      const opt = document.createElement("option");
      opt.value = rp.id;
      opt.textContent = rp.id === "custom" ? tr("label_res_custom") : rp.label;
      sel.appendChild(opt);
    });
    sel.value = state.res_preset;
  }

  function populateFonts() {
    const sel = $("input-font");
    sel.innerHTML = "";
    state.fonts.forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = f.name;
      sel.appendChild(opt);
    });
    sel.value = state.font_id;
  }

  function updateFontBadge() {
    $("live-font-ratio").textContent = `x ${fmt(state.x_ratio, 2)} · H ${fmt(state.cap_ratio, 2)}`;
  }

  function updateModeVisibility() {
    const isRec = state.mode === "recommend";
    const isChk = state.mode === "check";
    const isCmp = state.mode === "compare";

    $("group-check-input").classList.toggle("hidden", !isChk);
    $("view-recommend").classList.toggle("hidden", !isRec);
    $("view-check-banner").classList.toggle("hidden", !isChk);
    $("view-visuals").classList.toggle("hidden", isCmp);
    $("view-compare").classList.toggle("hidden", !isCmp);
  }

  function buildPayload() {
    return {
      diagonal_in: state.diagonal_in,
      width_px: state.width_px,
      height_px: state.height_px,
      scale_factor: state.scale_factor,
      distance_cm: state.distance_cm,
      font_id: state.font_id,
      font_name: state.font_name,
      css_family: state.css_family,
      x_ratio: state.x_ratio,
      cap_ratio: state.cap_ratio,
      visus: state.visus,
      lighting: state.lighting,
      apply_klv_to_all: state.apply_klv_to_all,
      value: state.check_value,
      unit: state.check_unit,
    };
  }

  // --- Render 3 Recommendation Cards + Selected Visuals ---
  function renderRecommend(bundle) {
    state.lastRecommend = bundle;
    $("live-ppi-badge").textContent = `${fmt(bundle.ppi_native, 1)} PPI`;

    const resShort = `${state.width_px}×${state.height_px}`;
    $("setup-summary").textContent =
      `${fmt(state.diagonal_in, 0)}″ · ${resShort} (${fmt(bundle.ppi_native, 1)} PPI) · ${Math.round(state.scale_factor * 100)} % · ${fmt(state.distance_cm, 0)} cm · ${state.font_name}`;
    // ISO range 20′–22′ H around the 21′ midpoint (size scales ~linearly with the small angle).
    const iso = bundle.iso_rec;
    const rec = bundle.recommended || {};
    const reserve = bundle.reserve || {};
    const reader = state.profile === "reader";
    const big = reader ? reserve : rec;
    document.querySelectorAll("[data-profile]").forEach((b) => b.classList.toggle("active", b.dataset.profile === state.profile));
    $("profile-hint").textContent = tr(reader ? "profile_reader_hint" : "profile_normal_hint");

    // Big number = chosen tier (Normal -> recommended, Viel-Leser -> reserve);
    // all three tiers listed small below.
    ["consult", "body", "display"].forEach((role) => {
      const m = bundle[role];
      const r = big[role] || rec[role] || m;
      $(`t-card-${role}-kind`).textContent = tr(reader ? "tier_reserve" : "tier_rec");
      $(`rec-${role}-pt`).textContent = `${fmt(r.pt_ui, 1)} pt`;
      $(`rec-${role}-px`).textContent = `CSS ${fmt(r.font_css_px, 1)} px`;
      const t = (k, v) => `${tr(k)}\u00A0${fmt(v, 1)}`;
      $(`rec-${role}-tiers`).textContent = [
        t("tier_min_short", m.pt_ui),
        rec[role] ? t("tier_rec_short", rec[role].pt_ui) : null,
        reserve[role] ? t("tier_reserve_short", reserve[role].pt_ui) : null,
      ].filter(Boolean).join(" · ") + "\u00A0pt";
      $(`rec-${role}-meta`).textContent = `x = ${fmt(r.x_height_mm, 2)} mm · ${fmt(r.x_angle_arcmin, 1)}′ · Print ${fmt(r.pt_physical, 1)} pt`;
    });

    const activeRes = big[state.activeRole] || rec[state.activeRole] || bundle[state.activeRole] || bundle.body;
    const activeTitle = tr(`card_${state.activeRole}_title`);
    $("preview-active-label").textContent = `${activeTitle} · ${fmt(activeRes.pt_ui, 1)} pt (${fmt(activeRes.font_css_px, 1)} CSS px)`;
    renderVisuals(activeRes);
  }

  // --- Render Check Mode Verdict + Visuals ---
  function renderCheck(res) {
    state.lastCheck = res;
    $("live-ppi-badge").textContent = `${fmt(res.ppi_native, 1)} PPI`;

    const dinBody = res.evaluations.find((e) => e.preset_id === "din1450_body");
    const dinConsult = res.evaluations.find((e) => e.preset_id === "din1450_consult");
    const card = $("verdict-card");
    card.classList.remove("verdict-warn", "verdict-fail");

    if (dinBody && dinBody.status === "pass") {
      $("verdict-text").textContent = tr("check_verdict_pass");
    } else if (dinConsult && dinConsult.status === "pass") {
      card.classList.add("verdict-warn");
      $("verdict-text").textContent = tr("check_verdict_small_body");
    } else {
      card.classList.add("verdict-fail");
      $("verdict-text").textContent = tr("check_verdict_too_small");
    }

    $("verdict-rec").textContent = `${tr("check_recommend_prefix")} ${fmt(res.recommended_body_pt_ui, 1)} pt (${fmt(res.recommended_body_css_px, 1)} CSS px)`;
    $("chk-x-angle").textContent = `${fmt(res.x_angle_arcmin, 1)}′`;
    $("chk-cap-angle").textContent = `${fmt(res.cap_angle_arcmin, 1)}′`;
    $("chk-x-mm").textContent = `${fmt(res.x_height_mm, 2)} mm`;
    $("preview-active-label").textContent = `${fmt(res.pt_ui, 1)} pt (${fmt(res.font_css_px, 1)} CSS px)`;

    renderVisuals(res);
  }

  function renderVisuals(res) {
    renderWarnings(res.warnings);
    renderSpecimen(res);
    renderGeometrySVG(res);
    renderSpectrumSVG(res);
    renderAudit(res.evaluations);
    $("klv-meta").textContent = res.klv_factor != null
      ? `${tr("metric_klv")}: ×${fmt(res.klv_factor, 2)} · Visus ${fmt(res.visus, 2)}`
      : `Visus ${fmt(res.visus, 2)}`;
  }

  function renderWarnings(warnings) {
    const box = $("warnings-box");
    if (!warnings || warnings.length === 0) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = warnings.map((w) => `<div>! ${tr(`warn_${w}`)}</div>`).join("");
  }

  // --- Visual 1: 1:1 Type Preview ---
  function renderSpecimen(res) {
    const el = $("specimen-text");
    const para = $("specimen-paragraph");
    const wrap = $("specimen-text-wrap");
    const cssPx = Math.min(160, Math.max(7, res.font_css_px));

    el.style.fontFamily = state.css_family;
    el.style.fontSize = `${cssPx}px`;
    para.style.fontFamily = state.css_family;
    para.style.fontSize = `${Math.min(48, cssPx)}px`;

    const capPx = cssPx * res.cap_ratio;
    const xPx = cssPx * res.x_ratio;
    const baselineFromBottom = cssPx * 0.16;

    wrap.querySelector(".guide-base").style.bottom = `${baselineFromBottom}px`;
    wrap.querySelector(".guide-x").style.bottom = `${baselineFromBottom + xPx}px`;
    wrap.querySelector(".guide-cap").style.bottom = `${baselineFromBottom + capPx}px`;

    $("specimen-dims").innerHTML = `
      <span>em: ${fmt(res.font_css_px, 1)} CSS px (${fmt(res.font_dev_px, 1)} Panel px)</span>
      <span>x: ${fmt(res.x_height_mm, 2)} mm (${fmt(res.x_height_dev_px, 1)} px)</span>
      <span>H: ${fmt(res.cap_height_mm, 2)} mm</span>
      <span>Print: ${fmt(res.pt_physical, 1)} pt</span>
    `;
  }

  // Draw SVGs in the container's real pixel width (1 user unit = 1 CSS px), so
  // labels keep their size on phones instead of shrinking with a fixed viewBox.
  function svgWidth(svg) {
    const w = Math.round((svg.parentElement && svg.parentElement.clientWidth) || 0);
    return w > 0 ? Math.max(300, Math.min(760, w)) : 760;
  }

  // --- Visual 2: Eye <-> Display Optical Geometry ---
  function renderGeometrySVG(res) {
    const svg = $("svg-geometry");
    const W = svgWidth(svg);
    const compact = W < 560;
    // Hd = drawing height; on narrow screens the angle labels move below the
    // drawing (H grows) because there is no room beside the cone.
    const Hd = 190;
    const H = compact ? Hd + 44 : Hd;
    const cy = 96;
    const eyeX = compact ? 46 : 68;
    const maxDispX = W - (compact ? 112 : 150);
    const minDispX = eyeX + (maxDispX - eyeX) * 0.32;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const clampedD = Math.min(150, Math.max(30, res.distance_cm));
    const dispX = minDispX + ((clampedD - 30) / (150 - 30)) * (maxDispX - minDispX);

    const trueHalfRad = ((res.x_angle_arcmin / 60) * Math.PI) / 180 / 2;
    const trueHalfPx = (dispX - eyeX) * Math.tan(trueHalfRad);
    const visualFactor = Math.max(1, Math.min(40, 25 / Math.max(trueHalfPx, 0.5)));
    const xHalfPx = Math.min(46, Math.max(11, trueHalfPx * visualFactor));
    const capHalfPx = Math.min(60, xHalfPx * (res.cap_ratio / res.x_ratio));

    $("geom-scale-note").textContent = `${tr("viz_geometry_note")} (≈ ×${Math.round(visualFactor)})`;

    const arcRadius = Math.min(88, (dispX - eyeX) * 0.30);
    const coneAngleRad = Math.atan2(xHalfPx, dispX - eyeX);
    const arcX = eyeX + arcRadius * Math.cos(coneAngleRad);
    const arcY1 = cy - arcRadius * Math.sin(coneAngleRad);
    const arcY2 = cy + arcRadius * Math.sin(coneAngleRad);
    const angleLabelX = Math.max(eyeX + 64, (eyeX + dispX) / 2);
    const topLabelY = compact ? Hd + 20 : Math.max(18, cy - capHalfPx - 12);
    const botLabelY = compact ? Hd + 38 : Math.min(Hd - 34, cy + capHalfPx + 17);
    const angleX = compact ? 14 : angleLabelX;
    const angleAnchor = compact ? "start" : "middle";
    // Keep "H = … mm" clear of the "(… px)" line when the cone is small.
    const xLabelY = cy - xHalfPx + 4;
    const capLabelY = Math.max(cy + capHalfPx - 2, xLabelY + 30);

    svg.innerHTML = `
      <line x1="20" y1="${cy}" x2="${W - 20}" y2="${cy}" stroke="var(--grid-line)" stroke-width="1" />

      <polygon points="${eyeX},${cy} ${dispX},${cy - capHalfPx} ${dispX},${cy + capHalfPx}" fill="var(--bg-recess)" opacity="0.8" />
      <polygon points="${eyeX},${cy} ${dispX},${cy - xHalfPx} ${dispX},${cy + xHalfPx}" fill="var(--signal)" opacity="0.16" />

      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy - capHalfPx}" stroke="var(--ink-subtle)" stroke-width="1" stroke-dasharray="3 3" />
      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy + capHalfPx}" stroke="var(--ink-subtle)" stroke-width="1" stroke-dasharray="3 3" />
      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy - xHalfPx}" stroke="var(--signal)" stroke-width="1.5" />
      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy + xHalfPx}" stroke="var(--signal)" stroke-width="1.5" />

      <path d="M ${arcX} ${arcY1} A ${arcRadius} ${arcRadius} 0 0 1 ${arcX} ${arcY2}" fill="none" stroke="var(--signal)" stroke-width="1.5" />
      <text x="${angleX}" y="${topLabelY}" text-anchor="${angleAnchor}" font-family="Consolas, monospace" font-size="11.5" font-weight="600" fill="var(--signal-ink)">
        αₓ = ${fmt(res.x_angle_arcmin, 1)}′ (${fmt(res.x_angle_deg, 2)}°)
      </text>
      <text x="${angleX}" y="${botLabelY}" text-anchor="${angleAnchor}" font-family="Consolas, monospace" font-size="10.5" fill="var(--ink-muted)">
        α_H = ${fmt(res.cap_angle_arcmin, 1)}′ (${fmt(res.cap_angle_deg, 2)}°)
      </text>

      <path d="M ${eyeX - 24} ${cy} Q ${eyeX - 10} ${cy - 14} ${eyeX + 4} ${cy} Q ${eyeX - 10} ${cy + 14} ${eyeX - 24} ${cy} Z"
            fill="var(--bg-surface)" stroke="var(--ink)" stroke-width="1.5" />
      <circle cx="${eyeX - 8}" cy="${cy}" r="4.5" fill="var(--ink)" />
      <circle cx="${eyeX - 6.5}" cy="${cy - 1.5}" r="1.2" fill="var(--bg-surface)" />
      <text x="${eyeX - 10}" y="${cy + 30}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ink-muted)">${tr("viz_eye")}</text>

      <line x1="${dispX}" y1="20" x2="${dispX}" y2="${Hd - 28}" stroke="var(--ink)" stroke-width="2" />
      <line x1="${dispX + 6}" y1="${cy - capHalfPx}" x2="${dispX + 6}" y2="${cy + capHalfPx}" stroke="var(--ink-muted)" stroke-width="3" />
      <line x1="${dispX}" y1="${cy - xHalfPx}" x2="${dispX}" y2="${cy + xHalfPx}" stroke="var(--signal)" stroke-width="4" />

      <text x="${dispX + 16}" y="${xLabelY}" font-family="Consolas, monospace" font-size="11.5" font-weight="600" fill="var(--signal-ink)">
        x = ${fmt(res.x_height_mm, 2)} mm
      </text>
      <text x="${dispX + 16}" y="${xLabelY + 14}" font-family="Consolas, monospace" font-size="10.5" fill="var(--ink-muted)">
        (${fmt(res.x_height_dev_px, 1)} px)
      </text>
      <text x="${dispX + 16}" y="${capLabelY}" font-family="Consolas, monospace" font-size="10.5" fill="var(--ink-muted)">
        H = ${fmt(res.cap_height_mm, 2)} mm
      </text>
      <text x="${dispX}" y="13" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ink-muted)">${tr("viz_display")}</text>

      <line x1="${eyeX}" y1="${Hd - 16}" x2="${dispX}" y2="${Hd - 16}" stroke="var(--ink)" stroke-width="1" />
      <line x1="${eyeX}" y1="${Hd - 21}" x2="${eyeX}" y2="${Hd - 11}" stroke="var(--ink)" stroke-width="1" />
      <line x1="${dispX}" y1="${Hd - 21}" x2="${dispX}" y2="${Hd - 11}" stroke="var(--ink)" stroke-width="1" />
      <rect x="${(eyeX + dispX) / 2 - 44}" y="${Hd - 25}" width="88" height="17" fill="var(--bg-surface)" />
      <text x="${(eyeX + dispX) / 2}" y="${Hd - 12}" text-anchor="middle" font-family="Consolas, monospace" font-size="11" font-weight="600" fill="var(--ink)">
        D = ${fmt(res.distance_cm, 0)} cm
      </text>
    `;
  }

  // --- Visual 3: Standards ensemble ("weather models") ---
  // One row per standard for body text, all on one shared pt axis for this setup.
  // Each row: below its minimum (red), minimum met (light green), its recommended
  // band (green). The vertical line is the current size across all rows.
  function renderSpectrumSVG(res) {
    const svg = $("svg-spectrum");
    const W = svgWidth(svg);
    const compact = W < 560;
    const de = state.lang === "de";
    const xOverCap = res.x_ratio / res.cap_ratio;
    const ev = (id) => (res.evaluations || []).find((e) => e.preset_id === id);
    // Required x-height angles (DIN includes K_LV via the backend evaluation).
    const dinBody = ev("din1450_body") ? ev("din1450_body").required_arcmin : 13.0;
    const H = (arc) => arc * xOverCap; // cap-height arcmin -> x-height arcmin
    const rows = [
      // DIN 1450 defines only a minimum (no comfort band of its own).
      { name: "DIN 1450", ref: de ? "x-Höhe" : "x-height", min: dinBody, band: null,
        minLabel: de ? "Lesetext" : "body", bandLabel: null },
      { name: "ISO 9241-303", ref: de ? "Versalhöhe" : "cap height", min: H(16), band: [H(20), H(22)],
        minLabel: "16′ H", bandLabel: "20–22′ H" },
      { name: "ANSI/HFES 100", ref: de ? "Versalhöhe" : "cap height", min: H(16), band: [H(22), H(30)],
        minLabel: "16′ H", bandLabel: "22–30′ H" },
      { name: "Legge & Bigelow", ref: de ? "x-Höhe" : "x-height", min: 12.0, band: [18.0, null],
        minLabel: "CPS 12′", bandLabel: de ? "Reserve 18′" : "reserve 18′" },
    ];

    // Angle (x-height arcmin) <-> UI pt for this exact setup (small-angle: linear).
    const ptPerArc = res.pt_ui / res.x_angle_arcmin;
    const pt = (arc) => arc * ptPerArc;
    const cur = res.pt_ui;
    const allPts = [cur];
    rows.forEach((r) => { allPts.push(pt(r.min)); if (r.band) { allPts.push(pt(r.band[0])); if (r.band[1]) allPts.push(pt(r.band[1])); } });
    // Tiers for body text (same rules as the backend recommendation).
    const tMin = pt(dinBody);
    const tRec = Math.max(tMin, pt(H(22)));
    const tRes = Math.max(tRec, pt(18.0));
    const tResEnd = Math.max(tRes, pt(H(30)));
    allPts.push(tResEnd);

    const span = Math.max(...allPts) - Math.min(...allPts);
    const step = span > 24 ? 4 : span > 12 ? 2 : 1;
    const lo = Math.max(0, Math.floor((Math.min(...allPts) - span * 0.15) / step) * step);
    const hi = Math.ceil((Math.max(...allPts) + span * 0.12) / step) * step;

    const labelW = compact ? 0 : 150;
    const padL = compact ? 12 : labelW + 12;
    const padR = compact ? 12 : 20;
    const zoneTop = 30;            // tier strip
    const zoneH = 20;
    const top = zoneTop + zoneH + (compact ? 34 : 28);
    const rowH = compact ? 46 : 34;
    const barH = compact ? 12 : 12;
    const barOff = compact ? 22 : 11; // bar y inside row
    const Hsvg = top + rows.length * rowH + 30;
    svg.setAttribute("viewBox", `0 0 ${W} ${Hsvg}`);
    const barW = W - padL - padR;
    const X = (p) => padL + ((Math.min(hi, Math.max(lo, p)) - lo) / (hi - lo)) * barW;
    const xEnd = padL + barW;

    let out = "";
    // Tier strip: lesbar (min) -> empfohlen -> Reserve, with what each is for.
    // Tier strip = OUR derivation from all rows, deliberately in its own (orange)
    // palette. Invariants (see docs/tla/FontTiersFixed.tla): red only if every
    // row is red; tiers never drop when the size grows; no upper cliff.
    // Same 98 % tolerance as the rows/cards, so strip and rows flip at the same size.
    const tAnyMinNom = Math.min(...rows.map((r) => pt(r.min)));
    const tAnyMin = tAnyMinNom * 0.98;
    const zones = [
      // Same colour language as the rows (red / yellow / greens); the strip is
      // told apart by its shape: a staircase that rises with each tier.
      { a: lo, b: tAnyMin, fill: "var(--fail-bg)", op: 1, h: 5, label: "" },
      { a: tAnyMin, b: tMin * 0.98, fill: "var(--warn)", op: 0.5, h: 8, label: de ? "teilweise" : "partial" },
      { a: tMin * 0.98, b: tRec, fill: "var(--ok)", op: 0.25, h: 12, label: de ? "lesbar" : "legible" },
      { a: tRec, b: tRes, fill: "var(--ok)", op: 0.5, h: 16, label: de ? "empfohlen" : "recommended" },
      { a: tRes, b: hi, fill: "var(--ok)", op: 0.8, h: 20, label: de ? "mit Reserve" : "with reserve" },
    ];
    zones.forEach((z, i) => {
      if (z.b <= z.a) return;
      const x0 = X(z.a), x1 = X(z.b);
      out += `<rect class="tier-step" data-tier="${i}" x="${x0}" y="${zoneTop + zoneH - z.h}" width="${Math.max(0, x1 - x0)}" height="${z.h}" fill="${z.fill}" opacity="${z.op}" />`;
      if (z.label && x1 - x0 > 30) {
        out += `<text x="${(x0 + x1) / 2}" y="${zoneTop + zoneH + 13}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--ink-muted)">${z.label}</text>`;
      }
    });
    [[tAnyMin, tAnyMinNom], [tMin * 0.98, tMin], [tRec, tRec], [tRes, tRes]].forEach(([v, shown]) => {
      const x = X(v);
      out += `<line x1="${x}" y1="${zoneTop - 3}" x2="${x}" y2="${zoneTop + zoneH + 3}" stroke="var(--ink-muted)" stroke-width="1.5" />`;
      out += `<text x="${x}" y="${zoneTop - 6}" text-anchor="middle" font-family="Consolas, monospace" font-size="9.5" fill="var(--ink-subtle)">${fmt(shown, 1)}</text>`;
    });
    if (!compact) {
      out += `<text x="12" y="${zoneTop + 12}" font-size="11" font-weight="600" fill="var(--ink)">${de ? "Stufen" : "Tiers"}<tspan font-weight="400" font-size="9.5" fill="var(--ink-subtle)"> · ${de ? "Fließtext" : "body text"}</tspan></text>`;
    }
    // Axis ticks + grid
    for (let t = lo; t <= hi + 1e-9; t += step) {
      const x = X(t);
      out += `<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${top + rows.length * rowH}" stroke="var(--grid-line)" stroke-width="1" />`;
      out += `<text x="${x}" y="${Hsvg - 12}" text-anchor="middle" font-family="Consolas, monospace" font-size="10" fill="var(--ink-subtle)">${fmt(t, 0)}</text>`;
    }
    out += `<text x="${xEnd}" y="${Hsvg - 1}" text-anchor="end" font-size="9.5" fill="var(--ink-subtle)">pt (UI)</text>`;

    let minOk = 0, bandOk = 0;
    const bandRows = rows.filter((r) => r.band).length;
    rows.forEach((r, i) => {
      const y0 = top + i * rowH;
      const by = y0 + barOff;
      const xMin = X(pt(r.min));
      const xB0 = r.band ? X(pt(r.band[0])) : null;
      const xB1 = r.band ? (r.band[1] ? X(pt(r.band[1])) : xEnd) : null;
      // Same rule as the audit cards (calculator.py): met at >= 98 % of the
      // threshold; a comfort band counts from its lower edge with no upper cliff.
      const minMet = cur >= pt(r.min) * 0.98;
      // Rows without their own comfort band: meeting the minimum is all the norm asks.
      const bandMet = r.band ? cur >= pt(r.band[0]) * 0.98 : minMet;
      if (minMet) minOk++;
      if (r.band && bandMet) bandOk++;
      const status = bandMet ? "ok" : minMet ? "warn" : "fail";
      const statusText = bandMet
        ? (r.band ? (de ? "Komfort ✓" : "comfort ✓") : (de ? "erfüllt ✓" : "met ✓"))
        : minMet ? (de ? "Minimum ✓" : "minimum ✓") : (de ? "zu klein" : "too small");

      // Label
      const lx = compact ? padL : 12;
      const ly = compact ? y0 + 13 : by + 10;
      out += `<text x="${lx}" y="${ly}" font-size="11" font-weight="600" fill="var(--ink)">${r.name}<tspan font-weight="400" font-size="9.5" fill="var(--ink-subtle)"> · ${r.ref}</tspan></text>`;
      if (compact) {
        out += `<text x="${xEnd}" y="${ly}" text-anchor="end" font-size="10" font-weight="600" fill="var(--${status === "warn" ? "warn" : status})">${statusText}</text>`;
      }
      // Zones
      out += `<rect x="${padL}" y="${by}" width="${Math.max(0, xMin - padL)}" height="${barH}" fill="var(--fail-bg)" />`;
      out += `<rect x="${xMin}" y="${by}" width="${Math.max(0, xEnd - xMin)}" height="${barH}" fill="var(--ok)" opacity="0.2" />`;
      if (r.band) {
        // Comfort from the band's lower edge onwards (no cliff above it) ...
        out += `<rect x="${xB0}" y="${by}" width="${Math.max(2, xEnd - xB0)}" height="${barH}" fill="var(--ok)" opacity="0.45" />`;
        // ... and the standard's preferred range marked on top of it.
        if (r.band[1]) out += `<rect x="${xB0}" y="${by}" width="${Math.max(2, xB1 - xB0)}" height="${barH}" fill="none" stroke="var(--ok)" stroke-width="2" />`;
      }
      out += `<line x1="${xMin}" y1="${by - 3}" x2="${xMin}" y2="${by + barH + 3}" stroke="var(--ink-muted)" stroke-width="1.5" />`;
      // Current-size dot on this row
      out += `<circle cx="${X(cur)}" cy="${by + barH / 2}" r="4.5" fill="var(--${status === "warn" ? "warn" : status})" stroke="var(--bg-surface)" stroke-width="1.5" />`;
      // Thresholds in pt under the bar (desktop) — keep text short
      if (!compact) {
        const t1 = `${fmt(pt(r.min), 1)}`;
        out += `<text x="${xMin}" y="${by + barH + 12}" text-anchor="middle" font-family="Consolas, monospace" font-size="9" fill="var(--ink-subtle)">${t1}</text>`;
        if (r.band && r.bandLabel) {
          const bx = r.band[1] ? (xB0 + xB1) / 2 : xB0 + 4;
          out += `<text x="${bx}" y="${by - 3}" text-anchor="${r.band[1] ? "middle" : "start"}" font-size="9" fill="var(--ok)">${r.bandLabel}</text>`;
        }
      }
    });

    // Current size line across all rows
    const xc = X(cur);
    out += `<line x1="${xc}" y1="${zoneTop - 2}" x2="${xc}" y2="${top + rows.length * rowH - 4}" stroke="var(--signal)" stroke-width="2" />`;
    const curWord = state.mode !== "recommend" ? (de ? "Deine Größe" : "Your size")
      : state.profile === "reader" ? (de ? "Mit Reserve" : "With reserve") : (de ? "Empfehlung" : "Recommended");
    const curLabel = `${curWord}: ${fmt(cur, 1)} pt`;
    const anchor = xc > W * 0.7 ? "end" : xc < W * 0.3 ? "start" : "middle";
    out += `<text x="${xc}" y="13" text-anchor="${anchor}" font-size="11" font-weight="600" fill="var(--signal-ink)">${curLabel}</text>`;

    // Hover read-out (drawn last so it sits on top; positioned by bindEnsembleHover)
    out += `<g id="ens-hover" style="display:none" pointer-events="none">
      <line id="ens-hover-line" y1="${zoneTop - 4}" y2="${top + rows.length * rowH - 4}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" opacity="0.7" />
      <rect id="ens-hover-bg" y="${top + rows.length * rowH - 2}" height="20" rx="3" fill="var(--bg-surface)" stroke="var(--border)" />
      <text id="ens-hover-text" y="${top + rows.length * rowH + 12}" font-family="Consolas, monospace" font-size="11" fill="var(--ink)"></text>
    </g>`;
    svg.innerHTML = out;
    svg._ens = {
      lo, hi, padL, barW, W,
      pxPerPt: res.font_css_px / res.pt_ui,
      devPerPt: res.font_dev_px / res.pt_ui,
      zones: zones.map((z) => ({ a: z.a, b: z.b, label: z.label })),
    };
    bindEnsembleHover(svg, de);

    // Consensus summary (like the spread of weather models)
    const allMin = Math.max(...rows.map((r) => pt(r.min)));
    const allBand = Math.max(...rows.filter((r) => r.band).map((r) => pt(r.band[0])));
    const sum = $("ensemble-summary");
    if (sum) {
      sum.textContent = de
        ? `Mindestwert bei ${minOk} von ${rows.length} Normen erfüllt, Komfortbereich bei ${bandOk} von ${bandRows}. Alle Mindestwerte ab ${fmt(allMin, 1)} pt, alle Komfortbereiche ab ${fmt(allBand, 1)} pt.`
        : `Minimum met for ${minOk} of ${rows.length} standards, comfort range for ${bandOk} of ${bandRows}. All minimums from ${fmt(allMin, 1)} pt, all comfort ranges from ${fmt(allBand, 1)} pt.`;
      // Upper limit: Legge & Bigelow — reading speed stays maximal up to ~2° x-height
      // and only declines above that.
      const upper = pt(120.0);
      sum.textContent += de
        ? ` Nach oben: Die Lesegeschwindigkeit bleibt laut Legge & Bigelow bis ca. 2° x-Höhe maximal und sinkt erst darüber – hier ab ca. ${fmt(upper, 0)} pt.`
        : ` Upper end: per Legge & Bigelow reading speed stays maximal up to ~2° x-height and only drops above that – here from ~${fmt(upper, 0)} pt.`;
    }
    const leg = $("ensemble-legend");
    if (leg) {
      const item = (cls, txt) => `<span class="lg"><i class="sw ${cls}"></i>${txt}</span>`;
      const row = (head, items) => `<div class="lg-row"><span class="lg-head">${head}</span>${items}</div>`;
      leg.innerHTML = de
        ? row("Stufen (alle Normen zusammen):",
            item("sw-t0", "zu klein für jede Norm") + item("sw-t1", "teilweise – manche Mindestwerte erfüllt") + item("sw-t2", "lesbar – alle Mindestwerte erfüllt") + item("sw-t3", "empfohlen – im Komfortbereich von ISO und HFES") + item("sw-t4", "mit Reserve – auch Legge-Reserve erreicht"))
          + row("Je Norm:",
            item("sw-fail", "unter dem Mindestwert") + item("sw-min", "Mindestwert erfüllt") + item("sw-band", "im Komfortbereich") + item("sw-pref", "von der Norm bevorzugt") + item("sw-cur", "orange Linie: " + curWord))
        : row("Tiers (all standards combined):",
            item("sw-t0", "too small for every standard") + item("sw-t1", "partial – some minimums met") + item("sw-t2", "legible – all minimums met") + item("sw-t3", "recommended – in ISO and HFES comfort range") + item("sw-t4", "with reserve – Legge reserve reached too"))
          + row("Per standard:",
            item("sw-fail", "below the minimum") + item("sw-min", "minimum met") + item("sw-band", "in the comfort range") + item("sw-pref", "preferred by the standard") + item("sw-cur", "orange line: " + curWord));
    }
  }

  // Mouse/touch over the norms chart: show pt, CSS px and panel px at that position.
  function bindEnsembleHover(svg, de) {
    if (svg.dataset.hoverBound) { svg._hoverDe = de; return; }
    svg.dataset.hoverBound = "1";
    svg._hoverDe = de;
    const hide = () => { const g = svg.querySelector("#ens-hover"); if (g) g.style.display = "none"; };
    const move = (ev) => {
      const e = svg._ens, g = svg.querySelector("#ens-hover");
      if (!e || !g) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pnt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      if (pnt.x < e.padL || pnt.x > e.padL + e.barW) { hide(); return; }
      const ptv = e.lo + ((pnt.x - e.padL) / e.barW) * (e.hi - e.lo);
      const z = e.zones.find((zz) => ptv >= zz.a && ptv < zz.b);
      const tier = z && z.label ? ` · ${z.label}` : (z ? (svg._hoverDe ? " · zu klein" : " · too small") : "");
      const txt = `${fmt(ptv, 1)} pt · ${fmt(ptv * e.pxPerPt, 1)} CSS px${Math.abs(e.devPerPt - e.pxPerPt) > 0.01 ? ` · ${fmt(ptv * e.devPerPt, 1)} ${svg._hoverDe ? "Panel-px" : "panel px"}` : ""}${tier}`;
      const t = svg.querySelector("#ens-hover-text"), bg = svg.querySelector("#ens-hover-bg"), ln = svg.querySelector("#ens-hover-line");
      g.style.display = "";
      t.textContent = txt;
      ln.setAttribute("x1", pnt.x); ln.setAttribute("x2", pnt.x);
      const w = t.getComputedTextLength() + 12;
      const bx = Math.min(e.W - w - 2, Math.max(2, pnt.x - w / 2));
      bg.setAttribute("x", bx); bg.setAttribute("width", w);
      t.setAttribute("x", bx + 6);
    };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", hide);
  }

  function renderAudit(evaluations) {
    const grid = $("audit-grid");
    grid.innerHTML = "";
    evaluations.forEach((ev) => {
      const card = document.createElement("div");
      card.className = "audit-item";
      const refTag = ev.reference === "x_height" ? "x" : "H";
      card.innerHTML = `
        <div class="audit-top">
          <span class="audit-name">${tr(`preset_${ev.preset_id}`).split("(")[0].trim()}</span>
          <span class="badge badge-${ev.status}">${tr(`status_${ev.status}`)}</span>
        </div>
        <div class="audit-nums">${refTag}: ${fmt(ev.actual_arcmin, 1)}′ / ${fmt(ev.required_arcmin, 1)}′ (${Math.round(ev.ratio * 100)} %)</div>
      `;
      grid.appendChild(card);
    });
  }

  function renderCompare(rows) {
    state.lastCompare = rows;
    if (!rows || !rows.length) return;
    const r0 = rows[0];
    $("live-ppi-badge").textContent = `${fmt(r0.ppi_native, 1)} PPI`;
    $("compare-summary").textContent =
      `${fmt(state.diagonal_in, 0)}″ · ${state.width_px}×${state.height_px} (${fmt(r0.ppi_native, 1)} PPI) · ${Math.round(r0.scale_factor * 100)} % · D = ${fmt(r0.distance_cm, 0)} cm · ${r0.font_name}`;

    const tbody = $("compare-tbody");
    tbody.innerHTML = "";
    rows.forEach((r) => {
      const trEl = document.createElement("tr");
      const refLabel = r.reference === "x_height" ? "x" : "H";
      trEl.innerHTML = `
        <td>${tr(`preset_${r.preset_id}`)}</td>
        <td>${refLabel}</td>
        <td class="num">${fmt(r.target_arcmin, 1)}′</td>
        <td class="num">${fmt(r.x_height_mm, 2)}</td>
        <td class="num">${fmt(r.cap_height_mm, 2)}</td>
        <td class="num"><strong>${fmt(r.pt_ui, 1)}</strong></td>
        <td class="num">${fmt(r.font_css_px, 1)}</td>
        <td class="num">${fmt(r.pt_physical, 1)}</td>
        <td class="num">${fmt(r.font_dev_px, 1)}</td>
      `;
      tbody.appendChild(trEl);
    });
  }

  async function recompute() {
    const payload = buildPayload();
    try {
      if (state.mode === "recommend") {
        const bundle = await apiCall("recommend", payload);
        renderRecommend(bundle);
      } else if (state.mode === "check") {
        const res = await apiCall("check", payload);
        renderCheck(res);
      } else {
        const rows = await apiCall("compare", payload);
        renderCompare(rows);
      }
    } catch (err) {
      console.error("Calculation error:", err);
    }
  }

  function syncDiagChips() {
    document.querySelectorAll("#diag-chips .chip").forEach((btn) => {
      btn.classList.toggle("active", parseFloat(btn.dataset.diag) === state.diagonal_in);
    });
  }

  function syncVisusChips() {
    document.querySelectorAll("#visus-chips .chip").forEach((btn) => {
      btn.classList.toggle("active", Math.abs(parseFloat(btn.dataset.visus) - state.visus) < 0.01);
    });
  }

  function rerenderCached() {
    if (state.mode === "recommend" && state.lastRecommend) renderRecommend(state.lastRecommend);
    else if (state.mode === "check" && state.lastCheck) renderCheck(state.lastCheck);
    else if (state.mode === "compare" && state.lastCompare) renderCompare(state.lastCompare);
  }

  function wireEvents() {
    // Top mode tabs
    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        updateModeVisibility();
        recompute();
      });
    });

    // Language switch
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.dataset.lang;
        document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("active", b === btn));
        applyTranslations();
        populateResolutions();
        rerenderCached();
      });
    });

    // Profile: Normal (recommended) vs. Viel-Leser (reserve)
    document.querySelectorAll("[data-profile]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.profile = btn.dataset.profile;
        localStorage.setItem("fontsize-profile", state.profile);
        if (state.lastRecommend) renderRecommend(state.lastRecommend);
      });
    });

    // Theme switch (Auto / Light / Dark) + live OS preference listener
    document.querySelectorAll("[data-theme-pref]").forEach((btn) => {
      btn.addEventListener("click", () => applyTheme(btn.dataset.themePref));
    });
    darkMedia.addEventListener("change", () => {
      if (state.themePref === "auto") applyTheme("auto");
    });

    // Re-draw the SVGs at the new width (phone rotation, window resize).
    let resizeTimer = null;
    let lastWidth = window.innerWidth;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        rerenderCached();
      }, 150);
    });

    // Clickable recommendation cards (select which role is shown 1:1 below)
    document.querySelectorAll("[data-role]").forEach((card) => {
      card.addEventListener("click", () => {
        state.activeRole = card.dataset.role;
        document.querySelectorAll("[data-role]").forEach((c) => c.classList.toggle("active", c === card));
        if (state.lastRecommend) renderRecommend(state.lastRecommend);
      });
    });

    // Step 1: Diagonal
    $("input-diagonal").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v > 3) {
        state.diagonal_in = v;
        syncDiagChips();
        recompute();
      }
    });
    document.querySelectorAll("#diag-chips .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.diagonal_in = parseFloat(btn.dataset.diag);
        $("input-diagonal").value = state.diagonal_in;
        syncDiagChips();
        recompute();
      });
    });

    // Step 1: Resolution
    $("input-resolution").addEventListener("change", (e) => {
      state.res_preset = e.target.value;
      const isCustom = state.res_preset === "custom";
      $("custom-res-row").classList.toggle("hidden", !isCustom);
      if (!isCustom) {
        const rp = state.resolution_presets.find((x) => x.id === state.res_preset);
        if (rp) {
          state.width_px = rp.width;
          state.height_px = rp.height;
          $("input-res-w").value = rp.width;
          $("input-res-h").value = rp.height;
        }
      }
      recompute();
    });
    $("input-res-w").addEventListener("input", (e) => {
      const v = parseInt(e.target.value, 10);
      if (v >= 320) { state.width_px = v; recompute(); }
    });
    $("input-res-h").addEventListener("input", (e) => {
      const v = parseInt(e.target.value, 10);
      if (v >= 240) { state.height_px = v; recompute(); }
    });

    // Step 1: OS Scale
    document.querySelectorAll("[data-scale]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scale_factor = parseFloat(btn.dataset.scale);
        document.querySelectorAll("[data-scale]").forEach((b) => b.classList.toggle("active", b === btn));
        recompute();
      });
    });

    // Step 2: Distance
    $("input-distance").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v >= 10) {
        state.distance_cm = v;
        $("range-distance").value = Math.min(150, Math.max(30, v));
        recompute();
      }
    });
    $("range-distance").addEventListener("input", (e) => {
      state.distance_cm = parseFloat(e.target.value);
      $("input-distance").value = state.distance_cm;
      recompute();
    });

    // Step 3: Font
    $("input-font").addEventListener("change", (e) => {
      const f = state.fonts.find((x) => x.id === e.target.value);
      if (!f) return;
      state.font_id = f.id;
      state.font_name = f.name;
      state.css_family = f.css_family;
      state.x_ratio = f.x_ratio;
      state.cap_ratio = f.cap_ratio;
      $("input-x-ratio").value = f.x_ratio.toFixed(3);
      $("input-cap-ratio").value = f.cap_ratio.toFixed(3);
      updateFontBadge();
      recompute();
    });

    $("btn-pick-font").addEventListener("click", async () => {
      if (!state.supports_file_picker) return;
      try {
        const fm = await apiCall("pick_font_file");
        if (!fm) return;
        const idx = state.fonts.findIndex((x) => x.id === fm.id);
        if (idx >= 0) state.fonts[idx] = fm;
        else state.fonts.unshift(fm);
        state.font_id = fm.id;
        state.font_name = fm.name;
        state.css_family = fm.css_family;
        state.x_ratio = fm.x_ratio;
        state.cap_ratio = fm.cap_ratio;
        populateFonts();
        $("input-x-ratio").value = fm.x_ratio.toFixed(4);
        $("input-cap-ratio").value = fm.cap_ratio.toFixed(4);
        updateFontBadge();
        recompute();
      } catch (err) {
        alert(String(err));
      }
    });

    // Check mode inputs
    $("input-check-value").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v > 0) { state.check_value = v; recompute(); }
    });
    $("input-check-unit").addEventListener("change", (e) => {
      state.check_unit = e.target.value;
      recompute();
    });

    // Fine-tuning: Visus, Lighting, Ratios, KLV
    $("input-visus").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v > 0.05) { state.visus = v; syncVisusChips(); recompute(); }
    });
    document.querySelectorAll("#visus-chips .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.visus = parseFloat(btn.dataset.visus);
        $("input-visus").value = state.visus;
        syncVisusChips();
        recompute();
      });
    });
    document.querySelectorAll("[data-lighting]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lighting = btn.dataset.lighting;
        document.querySelectorAll("[data-lighting]").forEach((b) => b.classList.toggle("active", b === btn));
        recompute();
      });
    });
    $("input-x-ratio").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v > 0.1 && v < 1.2) { state.x_ratio = v; updateFontBadge(); recompute(); }
    });
    $("input-cap-ratio").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v > 0.1 && v < 1.2) { state.cap_ratio = v; updateFontBadge(); recompute(); }
    });
    $("input-klv-all").addEventListener("change", (e) => {
      state.apply_klv_to_all = e.target.checked;
      recompute();
    });

    // Jump from Recommend card explainer to Standards & Sources guide
    $("btn-jump-guide").addEventListener("click", async () => {
      state.mode = "compare";
      document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === "compare"));
      updateModeVisibility();
      await recompute();
      $("standards-guide").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Open external reference links in the user's real default browser inside pywebview
    document.querySelectorAll("a.ext-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        if (hasPyWebView()) {
          e.preventDefault();
          apiCall("open_url", link.href);
        }
      });
    });
  }

  async function init() {
    const boot = await apiCall("get_bootstrap");
    state.lang = boot.initial_lang || "de";
    state.translations = boot.translations;
    state.fonts = boot.fonts;
    state.resolution_presets = boot.resolution_presets;
    state.supports_file_picker = Boolean(boot.supports_file_picker);

    $("btn-pick-font").classList.toggle("hidden", !state.supports_file_picker);
    document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("active", b.dataset.lang === state.lang));

    populateResolutions();
    populateFonts();
    applyTheme(state.themePref);
    applyTranslations();
    updateModeVisibility();
    wireEvents();
    await recompute();
  }

  if (hasPyWebView()) {
    init();
  } else {
    window.addEventListener("pywebviewready", init, { once: true });
    window.addEventListener("DOMContentLoaded", () => {
      setTimeout(() => {
        if (!state.fonts.length) init();
      }, 60);
    });
  }
})();
