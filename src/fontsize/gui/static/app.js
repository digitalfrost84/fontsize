/* Font Size Calculator — Restrained Instrument Controller */

(() => {
  const state = {
    lang: "de",
    themePref: localStorage.getItem("fontsize-theme") || "auto", // auto | light | dark
    mode: "recommend", // recommend (main instrument) | compare (standards & sources)
    customCheckActive: false,
    dragPointerId: null,
    dragAxisLock: null,
    profile: localStorage.getItem("fontsize-profile") || "normal", // compact | normal | reader
    // Monitor
    diagonal_in: 32,
    res_preset: "qhd",
    width_px: 2560,
    height_px: 1440,
    scale_factor: 1.0,
    // Distance
    distance_cm: 70,
    // Font
    font_id: "typical",
    font_name: "Gängige Schriften (Mitte)",
    css_family: "'Inter', Arial, system-ui, sans-serif",
    x_ratio: 0.5,
    cap_ratio: 0.7,
    // Fine-tuning
    visus: 0.7,
    lighting: "good",
    apply_klv_to_all: false,
    // Custom size check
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
  const hasLocalEngine = () => Boolean(window.FontSizeEngine);

  async function apiCall(method, ...args) {
    if (hasPyWebView()) {
      return await window.pywebview.api[method](...args);
    }
    if (hasLocalEngine() && typeof window.FontSizeEngine[method] === "function") {
      return window.FontSizeEngine[method](...args);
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
    document.title = state.lang === "de"
      ? "Schriftgrößenrechner · DIN 1450 & ISO 9241-303"
      : "Font Size Calculator · DIN 1450 & ISO 9241-303";

    const textMap = {
      "t-app-title": "app_title",
      "t-mode-cockpit": "mode_cockpit",
      "t-mode-sources": "mode_sources",
      "t-step-monitor": "step_monitor",
      "t-step-distance": "step_distance",
      "t-step-font": "step_font",
      "t-step-profile": "step_profile",
      "t-step-advanced": "step_advanced",
      "t-label-diagonal": "label_diagonal",
      "t-label-resolution": "label_resolution",
      "t-label-scale": "label_scale",
      "t-label-distance": "label_distance",
      "t-label-visus": "label_visus",
      "t-label-lighting": "label_lighting",
      "t-label-x-ratio": "label_x_ratio",
      "t-label-cap-ratio": "label_cap_ratio",
      "t-label-klv-all": "label_klv_all",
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
      "t-app-guide-browser": "app_guide_browser",
      "t-app-guide-browser-sub": "app_guide_browser_sub",
      "t-app-guide-os": "app_guide_os",
      "t-app-guide-term": "app_guide_term",
      "t-app-guide-vscode": "app_guide_vscode",
      "t-app-guide-vscode-sub": "app_guide_vscode_sub",
      "t-card-consult-title": "card_consult_title",
      "t-card-consult-desc": "card_consult_desc",
      "t-card-body-title": "card_body_title",
      "t-card-body-desc": "card_body_desc",
      "t-profile-compact": "profile_compact",
      "t-profile-normal": "profile_normal",
      "t-profile-reader": "profile_reader",
      "t-card-display-title": "card_display_title",
      "t-card-display-desc": "card_display_desc",
      "t-spectrum-heading": "spectrum_heading",
      "t-check-inline-label": "check_inline_label",
      "btn-reset-check": "check_inline_reset",
      "t-audit-drawer-short": "audit_drawer_short",
      "t-specimen-heading": "specimen_heading",
      "t-viz-geometry": "viz_geometry",
      "t-viz-compare": "viz_compare",
      "th-standard": "cli_standard",
      "th-ref": "cli_ref",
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
      "t-guide-units-title": "guide_units_title",
      "t-guide-units-1": "guide_units_1",
      "t-guide-units-2": "guide_units_2",
      "t-guide-units-3": "guide_units_3",
      "t-guide-paywall-1": "guide_paywall_note",
      "t-guide-paywall-2": "guide_paywall_note",
      "t-footer-local": "footer_local",
    };

    Object.entries(textMap).forEach(([elId, key]) => {
      const el = $(elId);
      if (el) el.textContent = tr(key);
    });

    $("btn-pick-font").textContent = tr("label_inspect_font");
    $("btn-theme-auto").textContent = tr("theme_auto");
    $("btn-theme-auto").title = tr("theme_auto_title");
    $("btn-theme-light").title = tr("theme_light_title");
    $("btn-theme-dark").title = tr("theme_dark_title");
    $("t-profile-compact").title = tr("profile_compact_hint");
    $("t-profile-normal").title = tr("profile_normal_hint");
    $("t-profile-reader").title = tr("profile_reader_hint");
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

  function fontDisplayName(f) {
    return f.id === "typical" ? tr("font_typical_label") : f.name;
  }

  function populateFonts() {
    const sel = $("input-font");
    if (!sel) return;
    sel.innerHTML = "";
    state.fonts.forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = fontDisplayName(f);
      sel.appendChild(opt);
    });
    sel.value = state.font_id;
    const cur = state.fonts.find((x) => x.id === state.font_id);
    if (cur) state.font_name = fontDisplayName(cur);
  }

  function selectFontById(fontId) {
    const f = state.fonts.find((x) => x.id === fontId);
    if (!f) return;
    state.font_id = f.id;
    state.font_name = fontDisplayName(f);
    state.css_family = f.css_family;
    state.x_ratio = f.x_ratio;
    state.cap_ratio = f.cap_ratio;
    $("input-font").value = f.id;
    $("input-x-ratio").value = f.x_ratio.toFixed(3);
    $("input-cap-ratio").value = f.cap_ratio.toFixed(3);
    updateFontBadge();
    recompute();
  }

  function applyInspectedFont(fm) {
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
  }

  function updateFontBadge() {
    $("live-font-ratio").textContent = `x ${fmt(state.x_ratio, 2)} · H ${fmt(state.cap_ratio, 2)}`;
  }

  function valueForUnitFromResult(res, unit) {
    switch (unit) {
      case "css_px": return Number(res.font_css_px.toFixed(1));
      case "phys_pt": return Number(res.pt_physical.toFixed(1));
      case "dev_px": return Number(res.font_dev_px.toFixed(1));
      case "x_mm": return Number(res.x_height_mm.toFixed(2));
      case "cap_mm": return Number(res.cap_height_mm.toFixed(2));
      default: return Number(res.pt_ui.toFixed(1));
    }
  }

  function stepForCheckUnit(unit) {
    return unit === "x_mm" || unit === "cap_mm" ? "0.1" : "0.5";
  }

  function updateModeVisibility() {
    const isCmp = state.mode === "compare";
    $("view-cockpit").classList.toggle("hidden", isCmp);
    $("view-compare").classList.toggle("hidden", !isCmp);
    document.querySelectorAll(".topbar [data-mode]").forEach((b) => {
      b.classList.toggle("active", isCmp ? b.dataset.mode === "compare" : b.dataset.mode === "recommend");
    });
  }

  function syncInlineCheckUI() {
    const active = state.customCheckActive;
    $("inline-check-bar").classList.toggle("is-active", active);
    $("inline-verdict").classList.toggle("hidden", !active);
    $("btn-reset-check").classList.toggle("hidden", !active);
    $("input-check-value").step = stepForCheckUnit(state.check_unit);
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

  // Everyday web/office typefaces defining the real-world x-height/cap-height spread
  const TYPICAL_FONT_IDS = ["inter", "arial", "segoe_ui", "georgia", "times", "calibri"];

  function typicalRoleSpread(bundle, role) {
    const ptPerBodyMm = bundle.body.pt_ui / bundle.body.font_body_mm;
    const cssPerPt = bundle.body.font_css_px / bundle.body.pt_ui;
    const fonts = TYPICAL_FONT_IDS.map((id) => state.fonts.find((f) => f.id === id)).filter(Boolean);
    if (!fonts.length) return null;

    const mins = [];
    const recs = [];
    const ress = [];
    fonts.forEach((f) => {
      const cMin = (bundle.consult.x_height_mm / f.x_ratio) * ptPerBodyMm;
      const bMin = (bundle.body.x_height_mm / f.x_ratio) * ptPerBodyMm;
      const dMin = (bundle.display.x_height_mm / f.x_ratio) * ptPerBodyMm;
      const iso16 = ((bundle.iso_rec.cap_height_mm * (16.0 / 21.0)) / f.cap_ratio) * ptPerBodyMm;
      const iso20 = ((bundle.iso_rec.cap_height_mm * (20.0 / 21.0)) / f.cap_ratio) * ptPerBodyMm;
      const iso22 = ((bundle.iso_rec.cap_height_mm * (22.0 / 21.0)) / f.cap_ratio) * ptPerBodyMm;
      const recBody = Math.max(bMin, iso20);
      const rec = { consult: cMin, body: recBody, display: Math.max(dMin, 1.5 * recBody) };
      const resBody = Math.max(recBody, iso22);
      const res = { consult: Math.max(cMin, iso16), body: resBody, display: Math.max(rec.display, 1.5 * resBody) };
      mins.push(role === "consult" ? cMin : role === "display" ? dMin : bMin);
      recs.push(rec[role]);
      ress.push(res[role]);
    });

    const span = (arr) => [Math.min(...arr), Math.max(...arr)];
    return {
      min: span(mins),
      rec: span(recs),
      res: span(ress),
      cssPerPt,
    };
  }

  // --- Render Top Readouts (1 Clear Value per Card) + Spectrum & Specimen ---
  function renderRecommend(bundle) {
    state.lastRecommend = bundle;
    $("live-ppi-badge").textContent = `${fmt(bundle.ppi_native, 1)} PPI`;

    const rec = bundle.recommended || {};
    const reserve = bundle.reserve || {};
    const compact = state.profile === "compact";
    const reader = state.profile === "reader";
    const activeTier = compact
      ? { consult: bundle.consult, body: bundle.body, display: bundle.display }
      : reader ? reserve : rec;
    const isTypical = state.font_id === "typical";

    document.querySelectorAll("[data-profile]").forEach((b) => {
      b.classList.toggle("active", b.dataset.profile === state.profile);
    });

    const minTypicalX = Math.min(...TYPICAL_FONT_IDS.map((id) => {
      const f = state.fonts.find((x) => x.id === id);
      return f ? f.x_ratio : 0.5;
    }));
    const loPt = bundle.body.pt_ui;
    const hiPt = Math.max(loPt * 1.15, (reserve.body || bundle.body).pt_ui);
    const safeLoPt = Math.min(hiPt, loPt * (bundle.body.x_ratio / minTypicalX));

    ["consult", "body", "display"].forEach((role) => {
      const m = bundle[role];
      const r = activeTier[role] || rec[role] || m;
      const sp = typicalRoleSpread(bundle, role);
      const curBand = sp ? (compact ? sp.min : reader ? sp.res : sp.rec) : null;

      $(`rec-${role}-pt`).textContent = `${fmt(r.pt_ui, 1)}\u00A0pt`;
      $(`rec-${role}-px`).textContent = `${Math.round(r.font_css_px)}\u00A0px`;

      const subEl = $(`rec-${role}-sub`);
      if (isTypical && curBand) {
        const rngStr = `${fmt(curBand[0], 1)}\u2060–\u2060${fmt(curBand[1], 1)}\u00A0pt`;
        subEl.textContent = role === "body"
          ? `${tr("role_spread_prefix")} ${rngStr} · ${tr("role_all_safe_prefix")} ${fmt(safeLoPt, 1)}\u00A0pt`
          : `${tr("role_spread_prefix")} ${rngStr}`;
      } else {
        subEl.textContent = `x ${fmt(r.x_height_mm, 2)} mm · Print ${fmt(r.pt_physical, 1)} pt`;
      }
    });

    renderAppSettings(bundle);
    syncInlineCheckUI();

    if (!state.customCheckActive) {
      const bodyRes = activeTier.body || rec.body || bundle.body;
      const consultRes = activeTier.consult || rec.consult || bundle.consult;
      const displayRes = activeTier.display || rec.display || bundle.display;

      if (document.activeElement !== $("input-check-value")) {
        state.check_value = valueForUnitFromResult(bodyRes, state.check_unit);
        $("input-check-value").value = state.check_value;
      }
      renderWarnings(bodyRes.warnings);
      renderSpectrumSVG(bodyRes);
      renderAudit(bodyRes.evaluations);
      renderSpecimen(bodyRes, consultRes, displayRes, false);
      updateKlvMeta(bodyRes);
    }
  }

  function updateKlvMeta(res) {
    const showKlv = res.klv_factor != null && Math.abs(res.klv_factor - 1.0) > 0.01;
    $("klv-meta").innerHTML = showKlv
      ? `K<sub>LV</sub> ×${fmt(res.klv_factor, 2)} · Visus ${fmt(res.visus, 2)}`
      : `Visus ${fmt(res.visus, 2)}`;
  }

  // --- Practical per-app starting settings ---
  function renderAppSettings(bundle) {
    const bEl = $("set-browser-val");
    const osEl = $("set-os-val");
    const osSub = $("set-os-sub");
    const tEl = $("set-term-val");
    const tSub = $("set-term-sub");
    const vEl = $("set-vscode-val");
    if (!bEl || !osEl || !tEl || !vEl) return;

    const de = state.lang === "de";
    const compact = state.profile === "compact";
    const reader = state.profile === "reader";
    const bodyMin = bundle.body;
    const bodyTarget = compact ? bundle.body : (reader ? bundle.reserve : bundle.recommended).body;

    // 1. Browser page zoom
    const round5 = (x) => Math.max(90, Math.round(x / 5) * 5);
    const zLo = round5((bodyMin.font_css_px / 16.0) * 100);
    const zHi = round5((bodyTarget.font_css_px / 16.0) * 100);
    if (zHi <= 105) {
      bEl.textContent = "100 % Zoom";
    } else if (compact || zLo >= zHi) {
      bEl.textContent = `${Math.max(100, zHi)} % Zoom`;
    } else {
      bEl.textContent = `${Math.max(100, zLo)}\u2060–\u2060${zHi} % Zoom`;
    }

    // 2. Windows / OS scaling & text size
    const ptPerBodyMm = bundle.body.pt_ui / bundle.body.font_body_mm;
    const osChromePtSegoe = (bundle.consult.x_height_mm * 0.75 / 0.5) * ptPerBodyMm;
    const ratio = osChromePtSegoe / 9.0;
    const curScalePct = Math.round(state.scale_factor * 100);
    if (ratio <= 1.05) {
      osEl.textContent = de ? `${curScalePct} % passt` : `${curScalePct}% fits well`;
      osSub.textContent = de ? "bekannte OS-UI gut lesbar" : "familiar OS chrome legible";
    } else if (ratio <= 1.25) {
      const txtPct = Math.min(125, Math.max(110, Math.round((ratio * 100) / 5) * 5));
      osEl.textContent = de ? `${curScalePct} % + Text ${txtPct} %` : `${curScalePct}% + Text ${txtPct}%`;
      osSub.textContent = de ? "Barrierefreiheit → Textgröße" : "Accessibility → Text size";
    } else {
      const steps = [100, 125, 150, 175, 200, 225, 250];
      const ideal = curScalePct * ratio;
      const suggested = steps.find((s) => s >= ideal * 0.94) || 250;
      osEl.textContent = de ? `Besser ${suggested} %` : `Prefer ${suggested}% scale`;
      osSub.textContent = de ? `aktuell ${curScalePct} % sehr klein` : `current ${curScalePct}% is small`;
    }

    // 3 & 4. Terminal / PyCharm (pt) & VS Code / CSS (px)
    const curFont = state.fonts.find((f) => f.id === state.font_id);
    const isMono = curFont && curFont.category === "mono";
    const monoX = isMono ? state.x_ratio : 0.526;
    const monoCap = isMono ? state.cap_ratio : 0.714;
    const cssPerPt = bundle.body.font_css_px / bundle.body.pt_ui;
    const monoDinPt = (bundle.body.x_height_mm / monoX) * ptPerBodyMm;
    const isoTargetFactor = reader ? 22.0 / 21.0 : 20.0 / 21.0;
    const monoTargetPt = compact
      ? monoDinPt
      : Math.max(monoDinPt, ((bundle.iso_rec.cap_height_mm * isoTargetFactor) / monoCap) * ptPerBodyMm);

    const ptLo = Math.round(monoDinPt);
    const ptHi = Math.max(ptLo, Math.round(monoTargetPt));
    tEl.textContent = compact || ptLo === ptHi ? `${ptHi}\u00A0pt` : `${ptLo}\u2060–\u2060${ptHi}\u00A0pt`;
    tSub.textContent = isMono ? state.font_name : "Cascadia / JetBrains Mono";

    const pxLo = Math.round(monoDinPt * cssPerPt);
    const pxHi = Math.max(pxLo, Math.round(monoTargetPt * cssPerPt));
    vEl.textContent = compact || pxLo === pxHi ? `${pxHi}\u00A0px` : `${pxLo}\u2060–\u2060${pxHi}\u00A0px`;
  }

  // --- Render Inline Custom Size Check ---
  function renderInlineCheck(res) {
    state.lastCheck = res;
    $("live-ppi-badge").textContent = `${fmt(res.ppi_native, 1)} PPI`;
    syncInlineCheckUI();

    const dinBody = res.evaluations.find((e) => e.preset_id === "din1450_body");
    const dinConsult = res.evaluations.find((e) => e.preset_id === "din1450_consult");
    const verdictEl = $("inline-verdict");
    verdictEl.classList.remove("verdict-ok", "verdict-warn", "verdict-fail");

    const ptPerArc = res.pt_ui / res.x_angle_arcmin;
    const xOverCap = res.x_ratio / res.cap_ratio;
    const optLoPt = res.recommended_body_pt_ui;
    const optHiPt = Math.max(optLoPt, 22.0 * xOverCap * ptPerArc);

    let badgeLabel;
    if (dinBody && dinBody.status === "pass") {
      verdictEl.classList.add("verdict-ok");
      badgeLabel = res.pt_ui > optHiPt * 1.03 ? tr("check_badge_reserve") : tr("check_badge_optimal");
    } else if (dinConsult && dinConsult.status === "pass") {
      verdictEl.classList.add("verdict-warn");
      badgeLabel = tr("check_badge_tight");
    } else {
      verdictEl.classList.add("verdict-fail");
      badgeLabel = tr("check_badge_small");
    }

    verdictEl.textContent = `${badgeLabel} · x ${fmt(res.x_angle_arcmin, 1)}′ · H ${fmt(res.cap_angle_arcmin, 1)}′`;
    verdictEl.title = dinBody && dinBody.status === "pass"
      ? (res.pt_ui > optHiPt * 1.03 ? tr("check_verdict_reserve") : tr("check_verdict_pass"))
      : (dinConsult && dinConsult.status === "pass" ? tr("check_verdict_small_body") : tr("check_verdict_too_small"));

    renderWarnings(res.warnings);
    renderSpectrumSVG(res);
    renderAudit(res.evaluations);
    renderSpecimen(res, null, null, true);
    updateKlvMeta(res);
  }

  function renderWarnings(warnings) {
    const box = $("warnings-box");
    if (!warnings || warnings.length === 0) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = warnings.map((w) => `<span>! ${tr(`warn_${w}`)}</span>`).join("");
  }

  function svgWidth(svg) {
    const w = Math.round((svg.parentElement && svg.parentElement.clientWidth) || 0);
    return w > 0 ? Math.max(260, Math.min(1600, w)) : 760;
  }

  // --- Honest 1:1 Specimen: Mathematically Exact SVG Baseline Gauge + Live Hierarchy ---
  function renderSpecimen(bodyRes, consultRes, displayRes, isCustomTest) {
    // 1. Scale honesty check (does the user's current screen & DPR match the configured display?)
    const dpr = window.devicePixelRatio || 1;
    const scaleMatches = Math.abs(dpr - state.scale_factor) < 0.06;
    const resMatches = !window.screen
      || (Math.abs(window.screen.width * dpr - state.width_px) <= 80
          && Math.abs(window.screen.height * dpr - state.height_px) <= 80);
    $("specimen-honesty-meta").textContent = scaleMatches && resMatches
      ? tr("specimen_honest_match")
      : tr("specimen_honest_diff");

    // 2. Mathematically exact SVG alphabetic-baseline gauge (H / x / 0)
    const svg = $("svg-specimen");
    const W = svgWidth(svg);
    const cssPx = Math.min(64, Math.max(8, bodyRes.font_css_px));
    const capPx = cssPx * bodyRes.cap_ratio;
    const xPx = cssPx * bodyRes.x_ratio;
    const padTop = 14;
    const baseY = Math.round(padTop + Math.max(capPx, cssPx * 0.78)) + 3;
    const svgH = Math.max(64, Math.round(baseY + cssPx * 0.28 + 8));
    const capY = baseY - capPx;
    const xY = baseY - xPx;
    const safeFamily = state.css_family.replace(/"/g, "'");

    svg.setAttribute("viewBox", `0 0 ${W} ${svgH}`);
    svg.innerHTML = `
      <line x1="20" y1="${capY}" x2="${W - 4}" y2="${capY}" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="3 3" />
      <text x="2" y="${capY + 3}" font-family="Consolas, monospace" font-size="9.5" fill="var(--ink-subtle)">H</text>

      <line x1="20" y1="${xY}" x2="${W - 4}" y2="${xY}" stroke="var(--signal)" stroke-width="1" stroke-dasharray="3 2" />
      <text x="${W - 2}" y="${xY - 3}" text-anchor="end" font-family="Consolas, monospace" font-size="9.5" font-weight="600" fill="var(--signal-ink)">x</text>

      <line x1="20" y1="${baseY}" x2="${W - 4}" y2="${baseY}" stroke="var(--ink-subtle)" stroke-width="1" />
      <text x="2" y="${baseY + 3}" font-family="Consolas, monospace" font-size="9.5" fill="var(--ink-subtle)">0</text>

      <text x="24" y="${baseY}" dominant-baseline="alphabetic" font-family="${safeFamily}" font-size="${cssPx}" fill="var(--ink)">Hamburgefonstiv</text>
    `;

    $("specimen-dims").innerHTML = `
      <span>em ${fmt(bodyRes.font_css_px, 1)} px (${fmt(bodyRes.font_dev_px, 1)} Panel)</span>
      <span>x ${fmt(bodyRes.x_height_mm, 2)} mm (${fmt(bodyRes.x_height_dev_px, 1)} px)</span>
      <span>H ${fmt(bodyRes.cap_height_mm, 2)} mm</span>
      <span>Print ${fmt(bodyRes.pt_physical, 1)} pt</span>
    `;

    // 3. Live 3-tier typographic hierarchy (or focused test specimen when testing custom size)
    const curFont = state.fonts.find((f) => f.id === state.font_id);
    const isMono = Boolean(curFont && curFont.category === "mono");
    const headEl = $("spec-sample-head");
    const bodyEl = $("spec-sample-body");
    const uiEl = $("spec-sample-ui");

    bodyEl.classList.toggle("is-code", isMono);
    bodyEl.style.fontFamily = state.css_family;

    if (isCustomTest) {
      const de = state.lang === "de";
      headEl.style.fontFamily = "var(--font-mono)";
      headEl.style.fontSize = "11.5px";
      headEl.style.color = "var(--ink-muted)";
      headEl.textContent = `${de ? "Prüfgröße" : "Test size"}: ${fmt(bodyRes.pt_ui, 1)} pt · ${fmt(bodyRes.font_css_px, 1)} CSS px`;

      bodyEl.style.fontSize = `${Math.min(54, Math.max(7, bodyRes.font_css_px))}px`;
      bodyEl.textContent = isMono
        ? "def visual_angle(h_mm: float, d_mm: float) -> float:\n    return 2.0 * math.atan(h_mm / (2.0 * d_mm))"
        : tr("specimen_sample_body");
      uiEl.classList.add("hidden");
    } else {
      headEl.style.fontFamily = state.css_family;
      headEl.style.fontSize = `${Math.min(38, Math.max(12, displayRes.font_css_px))}px`;
      headEl.style.color = "var(--ink)";
      headEl.textContent = isMono ? tr("specimen_sample_code_head") : tr("specimen_sample_heading");

      bodyEl.style.fontSize = `${Math.min(32, Math.max(9, bodyRes.font_css_px))}px`;
      bodyEl.textContent = isMono
        ? "def visual_angle(h_mm: float, d_mm: float) -> float:\n    return 2.0 * math.atan(h_mm / (2.0 * d_mm))"
        : tr("specimen_sample_body");

      uiEl.classList.remove("hidden");
      uiEl.style.fontFamily = state.css_family;
      uiEl.style.fontSize = `${Math.min(22, Math.max(8, consultRes.font_css_px))}px`;
      uiEl.textContent = tr("specimen_sample_ui");
    }
  }

  // --- Optical Geometry (inside "Normen & Quellen" background section) ---
  function renderGeometrySVG(res) {
    const svg = $("svg-geometry");
    if (!svg) return;
    const W = svgWidth(svg);
    const compact = W < 360;
    const Hd = 144;
    const H = compact ? Hd + 38 : Hd;
    const cy = 72;
    const eyeX = compact ? 40 : 50;
    const maxDispX = W - (compact ? 98 : 114);
    const minDispX = eyeX + Math.max(54, (maxDispX - eyeX) * 0.34);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const clampedD = Math.min(150, Math.max(30, res.distance_cm));
    const dispX = minDispX + ((clampedD - 30) / (150 - 30)) * (maxDispX - minDispX);

    const trueHalfRad = ((res.x_angle_arcmin / 60) * Math.PI) / 180 / 2;
    const trueHalfPx = (dispX - eyeX) * Math.tan(trueHalfRad);
    const visualFactor = Math.max(1, Math.min(40, 20 / Math.max(trueHalfPx, 0.5)));
    const xHalfPx = Math.min(34, Math.max(9, trueHalfPx * visualFactor));
    const capHalfPx = Math.min(44, xHalfPx * (res.cap_ratio / res.x_ratio));

    const de = state.lang === "de";
    $("geom-scale-note").textContent = `${de ? "Sehkegel" : "Cone"} ≈ ×${Math.round(visualFactor)}`;

    const arcRadius = Math.min(68, (dispX - eyeX) * 0.32);
    const coneAngleRad = Math.atan2(xHalfPx, dispX - eyeX);
    const arcX = eyeX + arcRadius * Math.cos(coneAngleRad);
    const arcY1 = cy - arcRadius * Math.sin(coneAngleRad);
    const arcY2 = cy + arcRadius * Math.sin(coneAngleRad);
    const angleLabelX = Math.max(eyeX + 54, (eyeX + dispX) / 2);
    const topLabelY = compact ? Hd + 16 : Math.max(15, cy - capHalfPx - 8);
    const botLabelY = compact ? Hd + 32 : Math.min(Hd - 26, cy + capHalfPx + 14);
    const angleX = compact ? 10 : angleLabelX;
    const angleAnchor = compact ? "start" : "middle";
    const xLabelY = Math.max(24, cy - xHalfPx + 4);
    const capLabelY = Math.min(Hd - 24, Math.max(cy + capHalfPx + 2, xLabelY + 26));

    svg.innerHTML = `
      <line x1="14" y1="${cy}" x2="${W - 12}" y2="${cy}" stroke="var(--grid-line)" stroke-width="1" />

      <polygon points="${eyeX},${cy} ${dispX},${cy - capHalfPx} ${dispX},${cy + capHalfPx}" fill="var(--bg-recess)" opacity="0.8" />
      <polygon points="${eyeX},${cy} ${dispX},${cy - xHalfPx} ${dispX},${cy + xHalfPx}" fill="var(--signal)" opacity="0.14" />

      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy - capHalfPx}" stroke="var(--ink-subtle)" stroke-width="1" stroke-dasharray="3 3" />
      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy + capHalfPx}" stroke="var(--ink-subtle)" stroke-width="1" stroke-dasharray="3 3" />
      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy - xHalfPx}" stroke="var(--signal)" stroke-width="1.5" />
      <line x1="${eyeX}" y1="${cy}" x2="${dispX}" y2="${cy + xHalfPx}" stroke="var(--signal)" stroke-width="1.5" />

      <path d="M ${arcX} ${arcY1} A ${arcRadius} ${arcRadius} 0 0 1 ${arcX} ${arcY2}" fill="none" stroke="var(--signal)" stroke-width="1.5" />
      <text x="${angleX}" y="${topLabelY}" text-anchor="${angleAnchor}" font-family="Consolas, monospace" font-size="11" font-weight="600" fill="var(--signal-ink)">
        α<tspan dy="2.5" font-size="8">x</tspan><tspan dy="-2.5"> = ${fmt(res.x_angle_arcmin, 1)}′ (${fmt(res.x_angle_deg, 2)}°)</tspan>
      </text>
      <text x="${angleX}" y="${botLabelY}" text-anchor="${angleAnchor}" font-family="Consolas, monospace" font-size="10" fill="var(--ink-muted)">
        α<tspan dy="2.5" font-size="8">H</tspan><tspan dy="-2.5"> = ${fmt(res.cap_angle_arcmin, 1)}′ (${fmt(res.cap_angle_deg, 2)}°)</tspan>
      </text>

      <path d="M ${eyeX - 22} ${cy} Q ${eyeX - 9} ${cy - 12} ${eyeX + 4} ${cy} Q ${eyeX - 9} ${cy + 12} ${eyeX - 22} ${cy} Z"
            fill="var(--bg-surface)" stroke="var(--ink)" stroke-width="1.5" />
      <circle cx="${eyeX - 7}" cy="${cy}" r="4" fill="var(--ink)" />
      <circle cx="${eyeX - 5.6}" cy="${cy - 1.3}" r="1.1" fill="var(--bg-surface)" />
      <text x="${eyeX - 9}" y="${cy + 25}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--ink-muted)">${tr("viz_eye")}</text>

      <line x1="${dispX}" y1="16" x2="${dispX}" y2="${Hd - 22}" stroke="var(--ink)" stroke-width="2" />
      <line x1="${dispX + 5}" y1="${cy - capHalfPx}" x2="${dispX + 5}" y2="${cy + capHalfPx}" stroke="var(--ink-muted)" stroke-width="2.8" />
      <line x1="${dispX}" y1="${cy - xHalfPx}" x2="${dispX}" y2="${cy + xHalfPx}" stroke="var(--signal)" stroke-width="3.6" />

      <text x="${dispX + 13}" y="${xLabelY}" font-family="Consolas, monospace" font-size="10.5" font-weight="600" fill="var(--signal-ink)">
        x = ${fmt(res.x_height_mm, 2)} mm
      </text>
      <text x="${dispX + 13}" y="${xLabelY + 12}" font-family="Consolas, monospace" font-size="9.5" fill="var(--ink-muted)">
        (${fmt(res.x_height_dev_px, 1)} px)
      </text>
      <text x="${dispX + 13}" y="${capLabelY}" font-family="Consolas, monospace" font-size="10" fill="var(--ink-muted)">
        H = ${fmt(res.cap_height_mm, 2)} mm
      </text>
      <text x="${dispX}" y="11" text-anchor="middle" font-size="10" font-weight="600" fill="var(--ink-muted)">${tr("viz_display")}</text>

      <line x1="${eyeX}" y1="${Hd - 12}" x2="${dispX}" y2="${Hd - 12}" stroke="var(--ink)" stroke-width="1" />
      <line x1="${eyeX}" y1="${Hd - 16}" x2="${eyeX}" y2="${Hd - 8}" stroke="var(--ink)" stroke-width="1" />
      <line x1="${dispX}" y1="${Hd - 16}" x2="${dispX}" y2="${Hd - 8}" stroke="var(--ink)" stroke-width="1" />
      <rect x="${(eyeX + dispX) / 2 - 40}" y="${Hd - 20}" width="80" height="15" fill="var(--bg-housing)" />
      <text x="${(eyeX + dispX) / 2}" y="${Hd - 9}" text-anchor="middle" font-family="Consolas, monospace" font-size="10.5" font-weight="600" fill="var(--ink)">
        D = ${fmt(res.distance_cm, 0)} cm
      </text>
    `;
  }

  // --- Standards Tuning Scale (with tactile fader cap; invariants in docs/tla/ui-sweep.mjs) ---
  function renderSpectrumSVG(res) {
    const svg = $("svg-spectrum");
    const W = svgWidth(svg);
    const compact = W < 560;
    const de = state.lang === "de";
    const xOverCap = res.x_ratio / res.cap_ratio;
    const ev = (id) => (res.evaluations || []).find((e) => e.preset_id === id);
    const dinBody = ev("din1450_body") ? ev("din1450_body").required_arcmin : 13.0;
    const H = (arc) => arc * xOverCap;
    const rows = [
      { name: "DIN 1450", ref: de ? "x-Höhe" : "x-height", min: dinBody, band: null, bandLabel: null },
      { name: "ISO 9241-303", ref: de ? "Versalhöhe" : "cap height", min: H(16), band: [H(20), H(22)], bandLabel: "20–22′ H" },
      { name: "ANSI/HFES 100", ref: de ? "Versalhöhe" : "cap height", min: H(16), band: [H(22), H(30)], bandLabel: "22–30′ H" },
      { name: "Legge & Bigelow", ref: de ? "x-Höhe" : "x-height", min: 12.0, band: [18.0, null], bandLabel: de ? "Ältere Augen 18′" : "Older eyes 18′" },
    ];

    const ptPerArc = res.pt_ui / res.x_angle_arcmin;
    const pt = (arc) => arc * ptPerArc;
    const cur = res.pt_ui;
    const allPts = [cur];
    rows.forEach((r) => { allPts.push(pt(r.min)); if (r.band) { allPts.push(pt(r.band[0])); if (r.band[1]) allPts.push(pt(r.band[1])); } });

    const tAnyMinNom = Math.min(...rows.map((r) => pt(r.min)));
    const tAnyMin = tAnyMinNom * 0.98;
    const tAllMinNom = Math.max(...rows.map((r) => pt(r.min)));
    const tOptLo = tAllMinNom * 0.98;
    const tOptHiNom = Math.max(tAllMinNom * 1.15, pt(H(22)));
    const tOptHi = tOptHiNom;
    const tResEnd = Math.max(tOptHi, pt(H(30)));
    allPts.push(tResEnd);

    const isTypical = state.font_id === "typical";
    let tSafeLo = null;
    if (isTypical) {
      const minTypicalX = Math.min(...TYPICAL_FONT_IDS.map((id) => {
        const f = state.fonts.find((x) => x.id === id);
        return f ? f.x_ratio : 0.5;
      }));
      const cand = tAllMinNom * (res.x_ratio / minTypicalX);
      if (cand > tOptLo && cand < tOptHi) tSafeLo = cand;
    }

    let lo, hi;
    if (state.dragAxisLock) {
      lo = state.dragAxisLock.lo;
      hi = state.dragAxisLock.hi;
    } else {
      const span = Math.max(...allPts) - Math.min(...allPts);
      const stepCalc = span > 24 ? 4 : span > 12 ? 2 : 1;
      lo = Math.max(0, Math.floor((Math.min(...allPts) - span * 0.15) / stepCalc) * stepCalc);
      hi = Math.ceil((Math.max(...allPts) + span * 0.12) / stepCalc) * stepCalc;
    }
    const axisSpan = hi - lo;
    const step = axisSpan > 28 ? 4 : axisSpan > 14 ? 2 : 1;

    const labelW = compact ? 0 : 148;
    const padL = compact ? 10 : labelW + 8;
    const padR = compact ? 10 : 84;
    const zoneTop = 36;
    const zoneH = 16;
    const top = zoneTop + zoneH + (compact ? 28 : 22);
    const rowH = compact ? 42 : 26;
    const barH = 10;
    const barOff = compact ? 20 : 8;
    const Hsvg = top + rows.length * rowH + 22;
    svg.setAttribute("viewBox", `0 0 ${W} ${Hsvg}`);
    const barW = W - padL - padR;
    const X = (p) => padL + ((Math.min(hi, Math.max(lo, p)) - lo) / (hi - lo)) * barW;
    const xEnd = padL + barW;
    const xc = X(cur);

    let out = "";
    // Vertical Optimal backdrop column across the 4 norm rows
    const xOpt0 = X(tOptLo);
    const xOpt1 = X(tOptHi);
    out += `<rect x="${xOpt0}" y="${top - 3}" width="${Math.max(2, xOpt1 - xOpt0)}" height="${rows.length * rowH + 1}" fill="var(--ok)" opacity="0.05" />`;
    out += `<line x1="${xOpt0}" y1="${top - 3}" x2="${xOpt0}" y2="${top + rows.length * rowH - 2}" stroke="var(--ok)" stroke-width="1" stroke-dasharray="3 3" opacity="0.22" />`;
    if (tSafeLo !== null) {
      const xSafe0 = X(tSafeLo);
      out += `<rect x="${xSafe0}" y="${top - 3}" width="${Math.max(2, xOpt1 - xSafe0)}" height="${rows.length * rowH + 1}" fill="var(--ok)" opacity="0.09" />`;
      out += `<line x1="${xSafe0}" y1="${top - 3}" x2="${xSafe0}" y2="${top + rows.length * rowH - 2}" stroke="var(--ok)" stroke-width="1.15" stroke-dasharray="3 2" opacity="0.45" />`;
    }
    out += `<line x1="${xOpt1}" y1="${top - 3}" x2="${xOpt1}" y2="${top + rows.length * rowH - 2}" stroke="var(--ok)" stroke-width="1" stroke-dasharray="3 3" opacity="0.3" />`;

    // 4-zone Optimal-Peak strip
    const zones = [
      { a: lo, b: tAnyMin, fill: "var(--fail-bg)", op: 1, h: 4, label: "", isPeak: false },
      { a: tAnyMin, b: tOptLo, fill: "var(--warn)", op: 0.45, h: 8, label: de ? "knapp" : "tight", isPeak: false },
      { a: tOptLo, b: tOptHi, fill: "var(--ok)", op: tSafeLo !== null ? 0.48 : 0.82, h: 16, label: "Optimal", isPeak: true },
      { a: tOptHi, b: hi, fill: "var(--ok)", op: 0.22, h: 9, label: de ? "groß / Reserve" : "large / reserve", isPeak: false },
    ];
    zones.forEach((z, i) => {
      if (z.b <= z.a) return;
      const x0 = X(z.a), x1 = X(z.b);
      out += `<rect class="tier-step" data-tier="${i}" x="${x0}" y="${zoneTop + zoneH - z.h}" width="${Math.max(0, x1 - x0)}" height="${z.h}" fill="${z.fill}" opacity="${z.op}" />`;
      if (z.isPeak && tSafeLo !== null) {
        const xs = X(tSafeLo);
        out += `<rect class="opt-safe-core" x="${xs}" y="${zoneTop + zoneH - z.h}" width="${Math.max(2, x1 - xs)}" height="${z.h}" fill="var(--ok)" opacity="0.9" />`;
        if (x1 - xs > 34) {
          out += `<text x="${(xs + x1) / 2}" y="${zoneTop + zoneH - 4.2}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--bg-surface)">${de ? "alle ✓" : "all ✓"}</text>`;
        }
      }
      if (z.label && x1 - x0 > 30) {
        const lColor = z.isPeak ? "var(--ok)" : "var(--ink-subtle)";
        const lWeight = z.isPeak ? "700" : "600";
        out += `<text x="${(x0 + x1) / 2}" y="${zoneTop + zoneH + 11.5}" text-anchor="middle" font-size="9.5" font-weight="${lWeight}" fill="${lColor}">${z.label}</text>`;
      }
    });

    // Zone boundary ticks (leave clean space around the tactile tuner cap)
    const curWord = state.customCheckActive
      ? "Test"
      : state.profile === "compact" ? (de ? "Kompakt" : "Compact")
      : state.profile === "reader" ? (de ? "Viel-Leser" : "Reader") : "Normal";
    const curLabel = `${curWord} ${fmt(cur, 1)} pt`;
    const capW = Math.max(88, curLabel.length * 6.3 + 26);
    const capX = Math.min(W - capW - 2, Math.max(2, xc - capW / 2));

    const tickDefs = tSafeLo !== null
      ? [[tAnyMin, tAnyMinNom, false], [tOptLo, tAllMinNom, false], [tSafeLo, tSafeLo, true], [tOptHi, tOptHiNom, false]]
      : [[tAnyMin, tAnyMinNom, false], [tOptLo, tAllMinNom, false], [tOptHi, tOptHiNom, false]];
    let lastTickX = -999;
    tickDefs.forEach(([v, shown, isSafe]) => {
      const x = X(v);
      out += `<line x1="${x}" y1="${zoneTop - 2}" x2="${x}" y2="${zoneTop + zoneH + 2}" stroke="${isSafe ? "var(--ok)" : "var(--ink-muted)"}" stroke-width="${isSafe ? "1.5" : "1.2"}" />`;
      const outsideCap = x < capX - 10 || x > capX + capW + 10;
      if (outsideCap && Math.abs(x - lastTickX) > 24) {
        out += `<text x="${x}" y="${zoneTop - 5}" text-anchor="middle" font-family="Consolas, monospace" font-size="9" font-weight="${isSafe ? "700" : "400"}" fill="${isSafe ? "var(--ok)" : "var(--ink-subtle)"}">${fmt(shown, 1)}</text>`;
        lastTickX = x;
      }
    });

    if (!compact) {
      out += `<text x="4" y="${zoneTop + 12}" font-size="11" font-weight="600" fill="var(--ink-muted)">${de ? "Bereich" : "Range"}</text>`;
    }

    // Subtle axis ticks + vertical grid
    const ptLabelRight = compact ? xEnd : W - 6;
    for (let t = lo; t <= hi + 1e-9; t += step) {
      const x = X(t);
      out += `<line x1="${x}" y1="${top - 3}" x2="${x}" y2="${top + rows.length * rowH}" stroke="var(--grid-line)" stroke-width="1" opacity="0.65" />`;
      if (ptLabelRight - x > 38) {
        out += `<text x="${x}" y="${Hsvg - 8}" text-anchor="middle" font-family="Consolas, monospace" font-size="9.5" fill="var(--ink-subtle)">${fmt(t, 0)}</text>`;
      }
    }
    out += `<text x="${ptLabelRight}" y="${Hsvg - 8}" text-anchor="end" font-size="9.5" fill="var(--ink-subtle)">pt (UI)</text>`;

    rows.forEach((r, i) => {
      const y0 = top + i * rowH;
      const by = y0 + barOff;
      const xMin = X(pt(r.min));
      const xB0 = r.band ? X(pt(r.band[0])) : null;
      const xB1 = r.band ? (r.band[1] ? X(pt(r.band[1])) : xEnd) : null;
      const minMet = cur >= pt(r.min) * 0.98;
      const bandMet = r.band ? cur >= pt(r.band[0]) * 0.98 : minMet;
      const status = bandMet ? "ok" : minMet ? "warn" : "fail";
      const statusText = bandMet
        ? (r.band ? (de ? "Komfort ✓" : "comfort ✓") : (de ? "erfüllt ✓" : "met ✓"))
        : minMet ? (de ? "Minimum ✓" : "minimum ✓") : (de ? "zu klein" : "too small");

      const lx = compact ? padL : 4;
      const ly = compact ? y0 + 12 : by + 8.5;
      out += `<text x="${lx}" y="${ly}" font-size="11" font-weight="600" fill="var(--ink)">${r.name}<tspan font-weight="400" font-size="9.5" fill="var(--ink-subtle)"> · ${r.ref}</tspan></text>`;
      out += `<text x="${compact ? xEnd : W - 6}" y="${ly}" text-anchor="end" font-size="10" font-weight="600" fill="var(--${status === "warn" ? "warn" : status})">${statusText}</text>`;

      out += `<rect x="${padL}" y="${by}" width="${Math.max(0, xMin - padL)}" height="${barH}" fill="var(--fail-bg)" />`;
      out += `<rect x="${xMin}" y="${by}" width="${Math.max(0, xEnd - xMin)}" height="${barH}" fill="var(--ok)" opacity="0.22" />`;
      if (r.band) {
        if (r.band[1]) {
          out += `<rect x="${xB0}" y="${by}" width="${Math.max(2, xB1 - xB0)}" height="${barH}" fill="var(--ok)" fill-opacity="0.14" stroke="var(--ok)" stroke-width="1.4" />`;
        } else {
          out += `<line x1="${xB0}" y1="${by - 2}" x2="${xB0}" y2="${by + barH + 2}" stroke="var(--ok)" stroke-width="1.4" stroke-dasharray="2 2" />`;
        }
      }
      out += `<line x1="${xMin}" y1="${by - 2}" x2="${xMin}" y2="${by + barH + 2}" stroke="var(--ink-muted)" stroke-width="1.3" />`;
      out += `<circle cx="${xc}" cy="${by + barH / 2}" r="3.8" fill="var(--${status === "warn" ? "warn" : status})" stroke="var(--bg-surface)" stroke-width="1.4" />`;
      if (!compact) {
        const t1 = `${fmt(pt(r.min), 1)}`;
        out += `<text x="${xMin}" y="${by + barH + 10}" text-anchor="middle" font-family="Consolas, monospace" font-size="8.5" fill="var(--ink-subtle)">${t1}</text>`;
        if (r.band && r.bandLabel) {
          const bx = r.band[1] ? (xB0 + xB1) / 2 : xB0 + 4;
          out += `<text x="${bx}" y="${by - 2.5}" text-anchor="${r.band[1] ? "middle" : "start"}" font-size="8.5" fill="var(--ok)">${r.bandLabel}</text>`;
        }
      }
    });

    // Tactile Braun tuner needle + draggable fader cap (self-explanatory affordance)
    out += `<line x1="${xc}" y1="20" x2="${xc}" y2="${top + rows.length * rowH - 3}" stroke="var(--signal)" stroke-width="2" />`;
    out += `<polygon points="${xc - 4.5},19 ${xc + 4.5},19 ${xc},24.5" fill="var(--signal)" />`;
    out += `<rect x="${capX}" y="2" width="${capW}" height="18" rx="2.5" fill="var(--signal)" />`;
    out += `<text x="${capX + capW / 2}" y="14.5" text-anchor="middle" font-family="Consolas, monospace" font-size="10.5" font-weight="700" fill="#FFFFFF">‹ ${curLabel} ›</text>`;

    // Hover read-out
    const hoverZones = tSafeLo !== null
      ? [
          { a: lo, b: tAnyMin, label: "" },
          { a: tAnyMin, b: tOptLo, label: de ? "knapp" : "tight" },
          { a: tOptLo, b: tSafeLo, label: de ? "Optimal (Mitte)" : "Optimal (median)" },
          { a: tSafeLo, b: tOptHi, label: de ? "Optimal · alle Schriften ✓" : "Optimal · all fonts ✓" },
          { a: tOptHi, b: hi, label: de ? "groß / Reserve" : "large / reserve" },
        ]
      : zones.map((z) => ({ a: z.a, b: z.b, label: z.label }));

    out += `<g id="ens-hover" style="display:none" pointer-events="none">
      <line id="ens-hover-line" y1="${zoneTop - 2}" y2="${top + rows.length * rowH - 3}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" opacity="0.65" />
      <rect id="ens-hover-bg" y="${top + rows.length * rowH - 1}" height="19" rx="3" fill="var(--bg-surface)" stroke="var(--border)" />
      <text id="ens-hover-text" y="${top + rows.length * rowH + 12}" font-family="Consolas, monospace" font-size="10.5" fill="var(--ink)"></text>
    </g>`;
    svg.innerHTML = out;
    svg._ens = {
      lo, hi, padL, barW, W,
      pxPerPt: res.font_css_px / res.pt_ui,
      physPerPt: res.pt_physical / res.pt_ui,
      devPerPt: res.font_dev_px / res.pt_ui,
      xMmPerPt: res.x_height_mm / res.pt_ui,
      capMmPerPt: res.cap_height_mm / res.pt_ui,
      zones: hoverZones,
    };
    bindSpectrumInteraction(svg, de);

    // Full prose summary inside the expandable detail drawer
    const pxPerPt = res.font_css_px / res.pt_ui;
    const olderPt = pt(18.0);
    const upper = pt(120.0);
    const sum = $("ensemble-summary");
    if (sum) {
      if (tSafeLo !== null) {
        sum.textContent = de
          ? `Optimal (Durchschnitt): ${fmt(tAllMinNom, 1)}–${fmt(tOptHiNom, 1)} pt (${fmt(tAllMinNom * pxPerPt, 0)}–${fmt(tOptHiNom * pxPerPt, 0)} CSS px). Sicher für alle gängigen Schriften inkl. Times/Calibri: ${fmt(tSafeLo, 1)}–${fmt(tOptHiNom, 1)} pt (${fmt(tSafeLo * pxPerPt, 0)}–${fmt(tOptHiNom * pxPerPt, 0)} CSS px) — volles Lesetempo (Legge ≥ 12′), DIN 1450 (13′ x) und ISO-Komfort (20–22′ H). Reserve ab > ${fmt(tOptHiNom, 1)} pt (ältere Augen ab 18′ x ≈ ${fmt(olderPt, 1)} pt).`
          : `Optimal (median): ${fmt(tAllMinNom, 1)}–${fmt(tOptHiNom, 1)} pt (${fmt(tAllMinNom * pxPerPt, 0)}–${fmt(tOptHiNom * pxPerPt, 0)} CSS px). Safe for all common fonts incl. Times/Calibri: ${fmt(tSafeLo, 1)}–${fmt(tOptHiNom, 1)} pt (${fmt(tSafeLo * pxPerPt, 0)}–${fmt(tOptHiNom * pxPerPt, 0)} CSS px) — full reading speed (Legge ≥ 12′), DIN 1450 (13′ x), and ISO comfort (20–22′ H). Reserve above ${fmt(tOptHiNom, 1)} pt (older eyes from 18′ x ≈ ${fmt(olderPt, 1)} pt).`;
      } else {
        sum.textContent = de
          ? `Optimaler Fließtext-Bereich: ${fmt(tAllMinNom, 1)}–${fmt(tOptHiNom, 1)} pt (${fmt(tAllMinNom * pxPerPt, 0)}–${fmt(tOptHiNom * pxPerPt, 0)} CSS px) — volles Lesetempo (Legge ≥ 12′), DIN 1450 (13′ x) und ISO-Komfort (20–22′ H) bei guter Übersicht. Darüber beginnt der Reserve-Bereich (ältere Augen ab 18′ x ≈ ${fmt(olderPt, 1)} pt); Obergrenze flüssiges Lesen: ~${fmt(upper, 0)} pt.`
          : `Optimal body-text range: ${fmt(tAllMinNom, 1)}–${fmt(tOptHiNom, 1)} pt (${fmt(tAllMinNom * pxPerPt, 0)}–${fmt(tOptHiNom * pxPerPt, 0)} CSS px) — full reading speed (Legge ≥ 12′), DIN 1450 (13′ x), and ISO comfort (20–22′ H) with good density. Above that is reserve (older eyes from 18′ x ≈ ${fmt(olderPt, 1)} pt); fluent reading ceiling: ~${fmt(upper, 0)} pt.`;
      }
    }
  }

  function convertPtToCurrentUnit(ptVal, ens) {
    switch (state.check_unit) {
      case "css_px": return Math.round(ptVal * ens.pxPerPt * 2) / 2;
      case "phys_pt": return Math.round(ptVal * ens.physPerPt * 10) / 10;
      case "dev_px": return Math.round(ptVal * ens.devPerPt * 2) / 2;
      case "x_mm": return Math.round(ptVal * ens.xMmPerPt * 20) / 20;
      case "cap_mm": return Math.round(ptVal * ens.capMmPerPt * 20) / 20;
      default: return Math.round(ptVal * 10) / 10;
    }
  }

  function bindSpectrumInteraction(svg, de) {
    svg._hoverDe = de;
    if (svg.dataset.hoverBound) return;
    svg.dataset.hoverBound = "1";

    const hideHover = () => {
      const g = svg.querySelector("#ens-hover");
      if (g) g.style.display = "none";
    };

    const svgPoint = (ev) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
    };

    const scrubAt = (ev) => {
      const e = svg._ens;
      const pnt = svgPoint(ev);
      if (!e || !pnt || e.barW <= 0) return;
      const clampedX = Math.min(e.padL + e.barW, Math.max(e.padL, pnt.x));
      const ptv = Math.max(1, e.lo + ((clampedX - e.padL) / e.barW) * (e.hi - e.lo));
      const converted = Math.max(0.5, convertPtToCurrentUnit(ptv, e));
      state.customCheckActive = true;
      state.check_value = converted;
      $("input-check-value").value = converted;
      recomputeCheckOnly();
    };

    svg.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      const e = svg._ens;
      const pnt = svgPoint(ev);
      if (!e || !pnt) return;
      if (pnt.x < e.padL - 20 || pnt.x > e.padL + e.barW + 20) return;
      state.dragPointerId = ev.pointerId;
      state.dragAxisLock = { lo: e.lo, hi: e.hi };
      try { svg.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
      hideHover();
      scrubAt(ev);
    });

    svg.addEventListener("pointermove", (ev) => {
      if (state.dragPointerId === ev.pointerId) {
        scrubAt(ev);
        return;
      }
      const e = svg._ens, g = svg.querySelector("#ens-hover");
      const pnt = svgPoint(ev);
      if (!e || !g || !pnt) return;
      if (pnt.x < e.padL || pnt.x > e.padL + e.barW) { hideHover(); return; }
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
    });

    const endDrag = (ev) => {
      if (state.dragPointerId !== ev.pointerId) return;
      state.dragPointerId = null;
      state.dragAxisLock = null;
      try { svg.releasePointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
      if (state.lastCheck) renderInlineCheck(state.lastCheck);
    };

    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);
    svg.addEventListener("pointerleave", () => {
      if (state.dragPointerId === null) hideHover();
    });
  }

  function renderAudit(evaluations) {
    const grid = $("audit-grid");
    grid.innerHTML = "";
    let passCount = 0;
    evaluations.forEach((ev) => {
      if (ev.status === "pass") passCount++;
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
    const countEl = $("audit-pass-count");
    if (countEl && evaluations.length > 0) {
      countEl.textContent = `(${passCount}/${evaluations.length} ✓)`;
    }
  }

  function renderCompare(rows) {
    state.lastCompare = rows;
    if (!rows || !rows.length) return;
    const r0 = rows[0];
    $("live-ppi-badge").textContent = `${fmt(r0.ppi_native, 1)} PPI`;
    $("compare-summary").textContent =
      `${fmt(state.diagonal_in, 0)}″ · ${state.width_px}×${state.height_px} (${fmt(r0.ppi_native, 1)} PPI) · ${Math.round(r0.scale_factor * 100)} % · D = ${fmt(r0.distance_cm, 0)} cm · ${state.font_name}`;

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

    const bodyRow = rows.find((r) => r.preset_id === "din1450_body") || r0;
    renderGeometrySVG(bodyRow);
  }

  async function recomputeCheckOnly() {
    const payload = buildPayload();
    try {
      if (!hasPyWebView() && hasLocalEngine() && typeof window.FontSizeEngine.check === "function") {
        const res = window.FontSizeEngine.check(payload);
        renderInlineCheck(res);
        return;
      }
      const res = await apiCall("check", payload);
      renderInlineCheck(res);
    } catch (err) {
      console.error("Check calculation error:", err);
    }
  }

  async function recompute() {
    const payload = buildPayload();
    try {
      if (state.mode === "compare") {
        const rows = await apiCall("compare", payload);
        renderCompare(rows);
        return;
      }
      const bundle = await apiCall("recommend", payload);
      renderRecommend(bundle);
      if (state.customCheckActive) {
        const chk = await apiCall("check", buildPayload());
        renderInlineCheck(chk);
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
    if (state.mode === "compare") {
      if (state.lastCompare) renderCompare(state.lastCompare);
      return;
    }
    if (state.lastRecommend) renderRecommend(state.lastRecommend);
    if (state.customCheckActive && state.lastCheck) renderInlineCheck(state.lastCheck);
  }

  function wireEvents() {
    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = btn.dataset.mode;
        if (m === "check") {
          state.mode = "recommend";
          state.customCheckActive = true;
          updateModeVisibility();
          $("input-check-value").focus();
          $("input-check-value").select();
          recompute();
          return;
        }
        state.mode = m;
        updateModeVisibility();
        recompute();
      });
    });

    $("btn-reset-check").addEventListener("click", () => {
      state.customCheckActive = false;
      if (state.lastRecommend) renderRecommend(state.lastRecommend);
      else recompute();
    });

    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.dataset.lang;
        document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("active", b === btn));
        applyTranslations();
        populateResolutions();
        populateFonts();
        rerenderCached();
      });
    });

    document.querySelectorAll("[data-profile]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.profile = btn.dataset.profile;
        state.customCheckActive = false;
        localStorage.setItem("fontsize-profile", state.profile);
        if (state.lastRecommend) renderRecommend(state.lastRecommend);
      });
    });

    document.querySelectorAll("[data-theme-pref]").forEach((btn) => {
      btn.addEventListener("click", () => applyTheme(btn.dataset.themePref));
    });
    darkMedia.addEventListener("change", () => {
      if (state.themePref === "auto") applyTheme("auto");
    });

    let resizeTimer = null;
    let lastWidth = window.innerWidth;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        rerenderCached();
      }, 120);
    });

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

    document.querySelectorAll("[data-scale]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scale_factor = parseFloat(btn.dataset.scale);
        document.querySelectorAll("[data-scale]").forEach((b) => b.classList.toggle("active", b === btn));
        recompute();
      });
    });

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

    $("input-font").addEventListener("change", (e) => selectFontById(e.target.value));

    $("btn-pick-font").addEventListener("click", async () => {
      if (hasPyWebView()) {
        try {
          const fm = await apiCall("pick_font_file");
          applyInspectedFont(fm);
        } catch (err) {
          alert(String(err));
        }
        return;
      }
      if ($("input-font-file")) {
        $("input-font-file").value = "";
        $("input-font-file").click();
      }
    });

    if ($("input-font-file")) {
      $("input-font-file").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !hasLocalEngine()) return;
        try {
          const buf = await file.arrayBuffer();
          const fm = window.FontSizeEngine.inspectFontBuffer(buf, file.name);
          applyInspectedFont(fm);
        } catch (err) {
          alert(String(err));
        }
      });
    }

    $("input-check-value").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v > 0) {
        state.customCheckActive = true;
        state.check_value = v;
        recomputeCheckOnly();
      }
    });
    $("input-check-unit").addEventListener("change", (e) => {
      const prevRes = state.customCheckActive ? state.lastCheck : null;
      state.check_unit = e.target.value;
      if (prevRes) {
        state.check_value = valueForUnitFromResult(prevRes, state.check_unit);
        $("input-check-value").value = state.check_value;
        recomputeCheckOnly();
      } else if (state.lastRecommend) {
        renderRecommend(state.lastRecommend);
      }
    });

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

    // Re-evaluate DPR honesty if browser zoom changes
    window.addEventListener("resize", () => {
      if (state.mode !== "compare" && state.lastRecommend && !state.customCheckActive) {
        const dpr = window.devicePixelRatio || 1;
        const scaleMatches = Math.abs(dpr - state.scale_factor) < 0.06;
        const resMatches = !window.screen
          || (Math.abs(window.screen.width * dpr - state.width_px) <= 80
              && Math.abs(window.screen.height * dpr - state.height_px) <= 80);
        $("specimen-honesty-meta").textContent = scaleMatches && resMatches
          ? tr("specimen_honest_match")
          : tr("specimen_honest_diff");
      }
    });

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
    state.supports_file_picker = Boolean(boot.supports_file_picker) || hasLocalEngine();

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
