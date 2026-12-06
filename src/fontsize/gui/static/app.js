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
    font_id: "typical",
    font_name: "Gängige Schriften (Mitte)",
    css_family: "'Inter', Arial, system-ui, sans-serif",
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
      "t-app-subtitle": "app_subtitle",
      "t-mode-recommend": "mode_recommend",
      "t-mode-check": "mode_check",
      "t-mode-compare": "mode_compare",
      "t-step-monitor": "step_monitor",
      "t-step-distance": "step_distance",
      "t-step-font": "step_font",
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
      "t-label-value": "label_value",
      "t-label-unit": "label_unit",
      "t-check-font-label": "label_font",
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
    $("specimen-paragraph").textContent = tr("specimen_sentence");
    $("btn-theme-auto").textContent = tr("theme_auto");
    $("btn-theme-auto").title = tr("theme_auto_title");
    $("btn-theme-light").title = tr("theme_light_title");
    $("btn-theme-dark").title = tr("theme_dark_title");
    updateFontBadge();
    renderCheckPresets();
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
    ["input-font", "input-check-font"].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      sel.innerHTML = "";
      state.fonts.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f.id;
        opt.textContent = fontDisplayName(f);
        sel.appendChild(opt);
      });
      sel.value = state.font_id;
    });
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
    if ($("input-check-font")) $("input-check-font").value = f.id;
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

  // --- Check mode slider & quick preset chips (unit-aware) ---
  const CHECK_UNIT_CONFIG = {
    ui_pt: { min: 6, max: 32, step: 0.5, unit: "pt", chips: [9, 10, 11, 12, 14, 16, 18, 20] },
    phys_pt: { min: 6, max: 32, step: 0.5, unit: "pt", chips: [9, 10, 11, 12, 14, 16, 18, 20] },
    css_px: { min: 8, max: 44, step: 1, unit: "px", chips: [12, 14, 16, 18, 20, 22, 24, 28] },
    dev_px: { min: 8, max: 64, step: 1, unit: "px", chips: [14, 16, 18, 20, 24, 28, 32, 36] },
    x_mm: { min: 1, max: 8, step: 0.1, unit: "mm", chips: [1.5, 2.0, 2.5, 3.0, 3.5, 4.0] },
    cap_mm: { min: 1.5, max: 12, step: 0.1, unit: "mm", chips: [2.5, 3.0, 3.5, 4.0, 4.5, 5.5] },
  };

  function syncCheckRange() {
    const cfg = CHECK_UNIT_CONFIG[state.check_unit] || CHECK_UNIT_CONFIG.ui_pt;
    const range = $("range-check-value");
    if (!range) return;
    range.min = String(cfg.min);
    range.max = String(cfg.max);
    range.step = String(cfg.step);
    range.value = String(Math.min(cfg.max, Math.max(cfg.min, state.check_value)));
    document.querySelectorAll("#check-size-chips .chip").forEach((btn) => {
      btn.classList.toggle("active", Math.abs(parseFloat(btn.dataset.checkVal) - state.check_value) < 0.05);
    });
  }

  function renderCheckPresets() {
    const wrap = $("check-size-chips");
    if (!wrap) return;
    const cfg = CHECK_UNIT_CONFIG[state.check_unit] || CHECK_UNIT_CONFIG.ui_pt;
    const digits = cfg.step < 0.5 ? 1 : 0;
    wrap.innerHTML = cfg.chips
      .map((v) => {
        const active = Math.abs(v - state.check_value) < 0.05 ? " active" : "";
        return `<button type="button" class="chip${active}" data-check-val="${v}">${fmt(v, digits)} ${cfg.unit}</button>`;
      })
      .join("");
    wrap.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.check_value = parseFloat(btn.dataset.checkVal);
        $("input-check-value").value = state.check_value;
        syncCheckRange();
        recompute();
      });
    });
    syncCheckRange();
  }

  function updateModeVisibility() {
    const isRec = state.mode === "recommend";
    const isChk = state.mode === "check";
    const isCmp = state.mode === "compare";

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

  function setupSummaryText(ppiNative) {
    const resShort = `${state.width_px}×${state.height_px}`;
    return `${fmt(state.diagonal_in, 0)}″ · ${resShort} (${fmt(ppiNative, 1)} PPI) · ${Math.round(state.scale_factor * 100)} % · ${fmt(state.distance_cm, 0)} cm · ${state.font_name}`;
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

  // --- Render 3 Recommendation Cards + Selected Visuals ---
  function renderRecommend(bundle) {
    state.lastRecommend = bundle;
    $("live-ppi-badge").textContent = `${fmt(bundle.ppi_native, 1)} PPI`;
    $("setup-summary").textContent = setupSummaryText(bundle.ppi_native);

    const rec = bundle.recommended || {};
    const reserve = bundle.reserve || {};
    const compact = state.profile === "compact";
    const reader = state.profile === "reader";
    const big = compact
      ? { consult: bundle.consult, body: bundle.body, display: bundle.display }
      : reader ? reserve : rec;
    const isTypical = state.font_id === "typical";
    document.querySelectorAll("[data-profile]").forEach((b) => b.classList.toggle("active", b.dataset.profile === state.profile));
    $("profile-hint").textContent = tr(
      compact ? "profile_compact_hint" : reader ? "profile_reader_hint" : "profile_normal_hint"
    );

    const optLine = $("optimal-range-line");
    if (optLine && bundle.body && reserve.body) {
      const de = state.lang === "de";
      const loPt = bundle.body.pt_ui;
      const hiPt = Math.max(loPt * 1.15, reserve.body.pt_ui);
      const pxPerPt = bundle.body.font_css_px / bundle.body.pt_ui;
      const fmtRng = (a, b, unit, d = 1) => Math.abs(b - a) < (d === 0 ? 0.5 : 0.05)
        ? `${fmt(a, d)}\u00A0${unit}`
        : `${fmt(a, d)}\u2060–\u2060${fmt(b, d)}\u00A0${unit}`;
      if (isTypical) {
        const minTypicalX = Math.min(...TYPICAL_FONT_IDS.map((id) => {
          const f = state.fonts.find((x) => x.id === id);
          return f ? f.x_ratio : 0.5;
        }));
        const safeLoPt = Math.min(hiPt, loPt * (bundle.body.x_ratio / minTypicalX));
        const optLbl = de ? "Optimal (Mitte):" : "Optimal (median):";
        const safeLbl = de ? "Alle Schriften sicher (inkl. Times/Calibri):" : "Safe for all common fonts (incl. Times/Calibri):";
        optLine.innerHTML =
          `<span class="opt-dot"></span><span>${optLbl}</span> <strong>${fmtRng(loPt, hiPt, "pt")}</strong> <span>(${fmtRng(loPt * pxPerPt, hiPt * pxPerPt, "px", 0)})</span>`
          + `<span class="opt-safe-pill"><span>${safeLbl}</span> <strong>${fmtRng(safeLoPt, hiPt, "pt")}</strong> <span>(${fmtRng(safeLoPt * pxPerPt, hiPt * pxPerPt, "px", 0)})</span></span>`;
      } else {
        const label = de ? "Optimaler Fließtext-Bereich:" : "Optimal body-text range:";
        optLine.innerHTML = `<span class="opt-dot"></span><span>${label}</span> <strong>${fmtRng(loPt, hiPt, "pt")}</strong> <span>(${fmtRng(loPt * pxPerPt, hiPt * pxPerPt, "px", 0)} CSS)</span>`;
      }
    }

    let activeSpread = null;
    ["consult", "body", "display"].forEach((role) => {
      const m = bundle[role];
      const r = big[role] || rec[role] || m;
      const sp = typicalRoleSpread(bundle, role);
      const curBand = sp ? (compact ? sp.min : reader ? sp.res : sp.rec) : null;
      if (role === state.activeRole) activeSpread = curBand;

      const ptEl = $(`rec-${role}-pt`);
      ptEl.classList.toggle("is-range", isTypical && Boolean(curBand));

      const rng = (a, b, d = 1) => `${fmt(a, d)}\u2060–\u2060${fmt(b, d)}`;
      if (isTypical && curBand) {
        ptEl.textContent = `${rng(curBand[0], curBand[1])}\u00A0pt`;
        $(`rec-${role}-px`).textContent =
          `${tr("font_median_short")} ${fmt(r.pt_ui, 1)}\u00A0pt · CSS\u00A0${rng(curBand[0] * sp.cssPerPt, curBand[1] * sp.cssPerPt, 0)}\u00A0px`;
        $(`rec-${role}-tiers`).textContent =
          `${tr("tier_min_short")}\u00A0${rng(sp.min[0], sp.min[1])} · ${tr("tier_rec_short")}\u00A0${rng(sp.rec[0], sp.rec[1])} · ${tr("tier_reserve_short")}\u00A0${rng(sp.res[0], sp.res[1])}\u00A0pt`;
      } else {
        ptEl.textContent = `${fmt(r.pt_ui, 1)}\u00A0pt`;
        const ctx = curBand ? ` · ${tr("font_range_short")}\u00A0${rng(curBand[0], curBand[1])}\u00A0pt` : "";
        $(`rec-${role}-px`).textContent = `CSS\u00A0${fmt(r.font_css_px, 1)}\u00A0px${ctx}`;
        const t = (k, v) => `${tr(k)}\u00A0${fmt(v, 1)}`;
        $(`rec-${role}-tiers`).textContent = [
          t("tier_min_short", m.pt_ui),
          rec[role] ? t("tier_rec_short", rec[role].pt_ui) : null,
          reserve[role] ? t("tier_reserve_short", reserve[role].pt_ui) : null,
        ].filter(Boolean).join(" · ") + "\u00A0pt";
      }
    });

    const activeRes = big[state.activeRole] || rec[state.activeRole] || bundle[state.activeRole] || bundle.body;
    const activeTitle = tr(`card_${state.activeRole}_title`);
    $("preview-active-label").textContent = isTypical && activeSpread
      ? `${activeTitle} · ${tr("font_median_short")} ${fmt(activeRes.pt_ui, 1)} pt (${fmt(activeSpread[0], 1)}–${fmt(activeSpread[1], 1)} pt)`
      : `${activeTitle} · ${fmt(activeRes.pt_ui, 1)} pt (${fmt(activeRes.font_css_px, 1)} CSS px)`;
    renderAppSettings(bundle);
    renderVisuals(activeRes, isTypical ? activeSpread : null);
  }

  // --- Practical per-app starting settings (Browser zoom, Windows scale/text, Terminal, VS Code) ---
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

    // 1. Browser page zoom (relative to 16 px root font size; rounded to 5 % steps)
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

    // 2. Windows / OS scaling & text size: static OS chrome is familiar and scanned
    // by position/shape (ANSI/HFES allows ~10' H ≈ 7.5' x for non-critical labels,
    // scaled with K_LV), unlike unfamiliar body text on websites/documents.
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

    // 3 & 4. Terminal / PyCharm (pt) & VS Code / CSS (px) using mono metrics
    const curFont = state.fonts.find((f) => f.id === state.font_id);
    const isMono = curFont && curFont.category === "mono";
    const monoX = isMono ? state.x_ratio : 0.526; // Cascadia Mono / JetBrains Mono range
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

  // --- Render Check Mode Verdict + Visuals ---
  function renderCheck(res) {
    state.lastCheck = res;
    $("live-ppi-badge").textContent = `${fmt(res.ppi_native, 1)} PPI`;
    if ($("check-setup-summary")) {
      $("check-setup-summary").textContent = setupSummaryText(res.ppi_native);
    }

    const dinBody = res.evaluations.find((e) => e.preset_id === "din1450_body");
    const dinConsult = res.evaluations.find((e) => e.preset_id === "din1450_consult");
    const card = $("verdict-card");
    card.classList.remove("verdict-warn", "verdict-fail");

    const ptPerArc = res.pt_ui / res.x_angle_arcmin;
    const xOverCap = res.x_ratio / res.cap_ratio;
    const optLoPt = res.recommended_body_pt_ui;
    const optHiPt = Math.max(optLoPt, 22.0 * xOverCap * ptPerArc);
    const pxPerPt = res.font_css_px / res.pt_ui;

    if (dinBody && dinBody.status === "pass") {
      $("verdict-text").textContent = res.pt_ui > optHiPt * 1.03
        ? tr("check_verdict_reserve")
        : tr("check_verdict_pass");
    } else if (dinConsult && dinConsult.status === "pass") {
      card.classList.add("verdict-warn");
      $("verdict-text").textContent = tr("check_verdict_small_body");
    } else {
      card.classList.add("verdict-fail");
      $("verdict-text").textContent = tr("check_verdict_too_small");
    }

    const optPtStr = Math.abs(optHiPt - optLoPt) < 0.05
      ? `${fmt(optLoPt, 1)} pt`
      : `${fmt(optLoPt, 1)}–${fmt(optHiPt, 1)} pt`;
    const optPxStr = Math.abs(optHiPt - optLoPt) < 0.05
      ? `${fmt(optLoPt * pxPerPt, 0)} CSS px`
      : `${fmt(optLoPt * pxPerPt, 0)}–${fmt(optHiPt * pxPerPt, 0)} CSS px`;
    $("verdict-rec").textContent = `${tr("check_recommend_prefix")} ${optPtStr} (${optPxStr})`;
    $("chk-x-angle").textContent = `${fmt(res.x_angle_arcmin, 1)}′`;
    $("chk-cap-angle").textContent = `${fmt(res.cap_angle_arcmin, 1)}′`;
    $("chk-x-mm").textContent = `${fmt(res.x_height_mm, 2)} mm`;
    $("preview-active-label").textContent = `${fmt(res.pt_ui, 1)} pt (${fmt(res.font_css_px, 1)} CSS px)`;

    renderVisuals(res);
  }

  function renderVisuals(res, fontSpread = null) {
    renderWarnings(res.warnings);
    renderSpecimen(res);
    renderGeometrySVG(res);
    renderSpectrumSVG(res, fontSpread);
    renderAudit(res.evaluations);
    $("klv-meta").innerHTML = res.klv_factor != null
      ? `K<sub>LV</sub> ×${fmt(res.klv_factor, 2)} · Visus ${fmt(res.visus, 2)}`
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
        α<tspan dy="2.5" font-size="8.5">x</tspan><tspan dy="-2.5"> = ${fmt(res.x_angle_arcmin, 1)}′ (${fmt(res.x_angle_deg, 2)}°)</tspan>
      </text>
      <text x="${angleX}" y="${botLabelY}" text-anchor="${angleAnchor}" font-family="Consolas, monospace" font-size="10.5" fill="var(--ink-muted)">
        α<tspan dy="2.5" font-size="8">H</tspan><tspan dy="-2.5"> = ${fmt(res.cap_angle_arcmin, 1)}′ (${fmt(res.cap_angle_deg, 2)}°)</tspan>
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

  // --- Visual 3: Standards Ensemble Chart ---
  // One row per standard for body text on a shared pt axis.
  // Invariants verified in docs/tla/FontTiersFixed.tla & docs/tla/ui-sweep.mjs.
  function renderSpectrumSVG(res, fontSpread = null) {
    const svg = $("svg-spectrum");
    const W = svgWidth(svg);
    const compact = W < 560;
    const de = state.lang === "de";
    const xOverCap = res.x_ratio / res.cap_ratio;
    const ev = (id) => (res.evaluations || []).find((e) => e.preset_id === id);
    const dinBody = ev("din1450_body") ? ev("din1450_body").required_arcmin : 13.0;
    const H = (arc) => arc * xOverCap;
    const rows = [
      { name: "DIN 1450", ref: de ? "x-Höhe" : "x-height", min: dinBody, band: null,
        minLabel: de ? "Lesetext" : "body", bandLabel: null },
      { name: "ISO 9241-303", ref: de ? "Versalhöhe" : "cap height", min: H(16), band: [H(20), H(22)],
        minLabel: "16′ H", bandLabel: "20–22′ H" },
      { name: "ANSI/HFES 100", ref: de ? "Versalhöhe" : "cap height", min: H(16), band: [H(22), H(30)],
        minLabel: "16′ H", bandLabel: "22–30′ H" },
      { name: "Legge & Bigelow", ref: de ? "x-Höhe" : "x-height", min: 12.0, band: [18.0, null],
        minLabel: "CPS 12′", bandLabel: de ? "Ältere Augen 18′" : "Older eyes 18′" },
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

    // Option 3: In "Common typefaces" mode, compute the font-safe intersection inside Optimal
    // where even small everyday fonts (Times New Roman, Calibri) meet DIN 1450 body >= 13' x.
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

    const span = Math.max(...allPts) - Math.min(...allPts);
    const step = span > 24 ? 4 : span > 12 ? 2 : 1;
    const lo = Math.max(0, Math.floor((Math.min(...allPts) - span * 0.15) / step) * step);
    const hi = Math.ceil((Math.max(...allPts) + span * 0.12) / step) * step;

    const labelW = compact ? 0 : 152;
    const padL = compact ? 12 : labelW + 12;
    const padR = compact ? 12 : 20;
    const zoneTop = 36;
    const zoneH = 20;
    const top = zoneTop + zoneH + (compact ? 36 : 30);
    const rowH = compact ? 46 : 35;
    const barH = 12;
    const barOff = compact ? 22 : 11;
    const Hsvg = top + rows.length * rowH + 30;
    svg.setAttribute("viewBox", `0 0 ${W} ${Hsvg}`);
    const barW = W - padL - padR;
    const X = (p) => padL + ((Math.min(hi, Math.max(lo, p)) - lo) / (hi - lo)) * barW;
    const xEnd = padL + barW;
    const xc = X(cur);

    let out = "";
    // Vertical Optimal backdrop column across the 4 norm rows (with intensified font-safe core in typical mode)
    const xOpt0 = X(tOptLo);
    const xOpt1 = X(tOptHi);
    out += `<rect x="${xOpt0}" y="${top - 4}" width="${Math.max(2, xOpt1 - xOpt0)}" height="${rows.length * rowH + 2}" fill="var(--ok)" opacity="0.05" />`;
    out += `<line x1="${xOpt0}" y1="${top - 4}" x2="${xOpt0}" y2="${top + rows.length * rowH - 2}" stroke="var(--ok)" stroke-width="1" stroke-dasharray="3 3" opacity="0.2" />`;
    if (tSafeLo !== null) {
      const xSafe0 = X(tSafeLo);
      out += `<rect x="${xSafe0}" y="${top - 4}" width="${Math.max(2, xOpt1 - xSafe0)}" height="${rows.length * rowH + 2}" fill="var(--ok)" opacity="0.09" />`;
      out += `<line x1="${xSafe0}" y1="${top - 4}" x2="${xSafe0}" y2="${top + rows.length * rowH - 2}" stroke="var(--ok)" stroke-width="1.15" stroke-dasharray="3 2" opacity="0.45" />`;
    }
    out += `<line x1="${xOpt1}" y1="${top - 4}" x2="${xOpt1}" y2="${top + rows.length * rowH - 2}" stroke="var(--ok)" stroke-width="1" stroke-dasharray="3 3" opacity="0.3" />`;

    // 4-zone Optimal-Peak strip: low red/amber left -> tall green Optimal peak -> calmer light green Reserve right
    const zones = [
      { a: lo, b: tAnyMin, fill: "var(--fail-bg)", op: 1, h: 5, label: "", isPeak: false },
      { a: tAnyMin, b: tOptLo, fill: "var(--warn)", op: 0.5, h: 9, label: de ? "knapp" : "tight", isPeak: false },
      { a: tOptLo, b: tOptHi, fill: "var(--ok)", op: tSafeLo !== null ? 0.48 : 0.85, h: 20, label: de ? "Optimal" : "Optimal", isPeak: true },
      { a: tOptHi, b: hi, fill: "var(--ok)", op: 0.24, h: 11, label: de ? "groß / Reserve" : "large / reserve", isPeak: false },
    ];
    zones.forEach((z, i) => {
      if (z.b <= z.a) return;
      const x0 = X(z.a), x1 = X(z.b);
      out += `<rect class="tier-step" data-tier="${i}" x="${x0}" y="${zoneTop + zoneH - z.h}" width="${Math.max(0, x1 - x0)}" height="${z.h}" fill="${z.fill}" opacity="${z.op}" />`;
      if (z.isPeak && tSafeLo !== null) {
        const xs = X(tSafeLo);
        out += `<rect class="opt-safe-core" x="${xs}" y="${zoneTop + zoneH - z.h}" width="${Math.max(2, x1 - xs)}" height="${z.h}" fill="var(--ok)" opacity="0.92" />`;
        if (x1 - xs > 36) {
          out += `<text x="${(xs + x1) / 2}" y="${zoneTop + zoneH - 6}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--bg-surface)">${de ? "alle ✓" : "all ✓"}</text>`;
        }
      }
      if (z.label && x1 - x0 > 30) {
        const lColor = z.isPeak ? "var(--ok)" : "var(--ink-muted)";
        const lWeight = z.isPeak ? "700" : "600";
        out += `<text x="${(x0 + x1) / 2}" y="${zoneTop + zoneH + 13}" text-anchor="middle" font-size="10" font-weight="${lWeight}" fill="${lColor}">${z.label}</text>`;
      }
    });

    // Clean zone boundary ticks (include font-safe start tick when in typical mode)
    const tickDefs = tSafeLo !== null
      ? [[tAnyMin, tAnyMinNom, false], [tOptLo, tAllMinNom, false], [tSafeLo, tSafeLo, true], [tOptHi, tOptHiNom, false]]
      : [[tAnyMin, tAnyMinNom, false], [tOptLo, tAllMinNom, false], [tOptHi, tOptHiNom, false]];
    let lastTickX = -999;
    tickDefs.forEach(([v, shown, isSafe]) => {
      const x = X(v);
      out += `<line x1="${x}" y1="${zoneTop - 2}" x2="${x}" y2="${zoneTop + zoneH + 2}" stroke="${isSafe ? "var(--ok)" : "var(--ink-muted)"}" stroke-width="${isSafe ? "1.5" : "1.25"}" />`;
      if (Math.abs(x - xc) > 20 && Math.abs(x - lastTickX) > 24) {
        out += `<text x="${x}" y="${zoneTop - 6}" text-anchor="middle" font-family="Consolas, monospace" font-size="9.5" font-weight="${isSafe ? "700" : "400"}" fill="${isSafe ? "var(--ok)" : "var(--ink-subtle)"}">${fmt(shown, 1)}</text>`;
        lastTickX = x;
      }
    });

    if (!compact) {
      out += `<text x="12" y="${zoneTop + 13}" font-size="11" font-weight="600" fill="var(--ink)">${de ? "Bereich" : "Range"}<tspan font-weight="400" font-size="9.5" fill="var(--ink-subtle)"> · ${de ? "Fließtext" : "body text"}</tspan></text>`;
    }

    // Subtle axis ticks + vertical grid
    for (let t = lo; t <= hi + 1e-9; t += step) {
      const x = X(t);
      out += `<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${top + rows.length * rowH}" stroke="var(--grid-line)" stroke-width="1" opacity="0.65" />`;
      out += `<text x="${x}" y="${Hsvg - 12}" text-anchor="middle" font-family="Consolas, monospace" font-size="10" fill="var(--ink-subtle)">${fmt(t, 0)}</text>`;
    }
    out += `<text x="${xEnd}" y="${Hsvg - 1}" text-anchor="end" font-size="9.5" fill="var(--ink-subtle)">pt (UI)</text>`;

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

      const lx = compact ? padL : 12;
      const ly = compact ? y0 + 13 : by + 10;
      out += `<text x="${lx}" y="${ly}" font-size="11" font-weight="600" fill="var(--ink)">${r.name}<tspan font-weight="400" font-size="9.5" fill="var(--ink-subtle)"> · ${r.ref}</tspan></text>`;
      if (compact) {
        out += `<text x="${xEnd}" y="${ly}" text-anchor="end" font-size="10" font-weight="600" fill="var(--${status === "warn" ? "warn" : status})">${statusText}</text>`;
      }

      out += `<rect x="${padL}" y="${by}" width="${Math.max(0, xMin - padL)}" height="${barH}" fill="var(--fail-bg)" />`;
      out += `<rect x="${xMin}" y="${by}" width="${Math.max(0, xEnd - xMin)}" height="${barH}" fill="var(--ok)" opacity="0.24" />`;
      if (r.band) {
        if (r.band[1]) {
          // Bounded comfort range (ISO / ANSI): subtle tint + crisp outline so it never competes with the Optimal peak
          out += `<rect x="${xB0}" y="${by}" width="${Math.max(2, xB1 - xB0)}" height="${barH}" fill="var(--ok)" fill-opacity="0.14" stroke="var(--ok)" stroke-width="1.5" />`;
        } else {
          // Open reserve threshold (Legge older eyes 18'): clean dashed marker instead of dark-green block
          out += `<line x1="${xB0}" y1="${by - 2.5}" x2="${xB0}" y2="${by + barH + 2.5}" stroke="var(--ok)" stroke-width="1.5" stroke-dasharray="2 2" />`;
        }
      }
      out += `<line x1="${xMin}" y1="${by - 2.5}" x2="${xMin}" y2="${by + barH + 2.5}" stroke="var(--ink-muted)" stroke-width="1.4" />`;
      out += `<circle cx="${xc}" cy="${by + barH / 2}" r="4.2" fill="var(--${status === "warn" ? "warn" : status})" stroke="var(--bg-surface)" stroke-width="1.5" />`;
      if (!compact) {
        const t1 = `${fmt(pt(r.min), 1)}`;
        out += `<text x="${xMin}" y="${by + barH + 12}" text-anchor="middle" font-family="Consolas, monospace" font-size="9" fill="var(--ink-subtle)">${t1}</text>`;
        if (r.band && r.bandLabel) {
          const bx = r.band[1] ? (xB0 + xB1) / 2 : xB0 + 4;
          out += `<text x="${bx}" y="${by - 3}" text-anchor="${r.band[1] ? "middle" : "start"}" font-size="9" fill="var(--ok)">${r.bandLabel}</text>`;
        }
      }
    });

    // Current size marker across all rows (single crisp indicator — font safety lives directly inside the green Optimal peak)
    out += `<line x1="${xc}" y1="${zoneTop - 4}" x2="${xc}" y2="${top + rows.length * rowH - 4}" stroke="var(--signal)" stroke-width="2" />`;
    const curWord = state.mode !== "recommend" ? (de ? "Deine Größe" : "Your size")
      : state.profile === "compact" ? (de ? "Kompakt" : "Compact")
      : state.profile === "reader" ? (de ? "Viel-Leser" : "Heavy reader") : (de ? "Normal" : "Normal");
    const curLabel = `${curWord}: ${fmt(cur, 1)} pt`;
    const anchor = xc > W * 0.72 ? "end" : xc < W * 0.28 ? "start" : "middle";
    out += `<text x="${xc}" y="15" text-anchor="${anchor}" font-size="11.5" font-weight="600" fill="var(--signal-ink)">${curLabel}</text>`;

    // Hover read-out (distinguishes Optimal median vs. Optimal safe-for-all-fonts)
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
      <line id="ens-hover-line" y1="${zoneTop - 4}" y2="${top + rows.length * rowH - 4}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" opacity="0.7" />
      <rect id="ens-hover-bg" y="${top + rows.length * rowH - 2}" height="20" rx="3" fill="var(--bg-surface)" stroke="var(--border)" />
      <text id="ens-hover-text" y="${top + rows.length * rowH + 12}" font-family="Consolas, monospace" font-size="11" fill="var(--ink)"></text>
    </g>`;
    svg.innerHTML = out;
    svg._ens = {
      lo, hi, padL, barW, W,
      pxPerPt: res.font_css_px / res.pt_ui,
      devPerPt: res.font_dev_px / res.pt_ui,
      zones: hoverZones,
    };
    bindEnsembleHover(svg, de);

    // Simplified unified horizontal legend (one unmistakable Optimal peak + font-safe core in typical mode)
    const leg = $("ensemble-legend");
    if (leg) {
      const item = (cls, label, tip) =>
        `<span class="lg-item" title="${tip}"><i class="sw ${cls}"></i><span>${label}</span></span>`;
      const optItems = tSafeLo !== null
        ? (de
          ? item("sw-optimal-mid", "Optimal (Mitte)", "13′ x bis 22′ H für durchschnittliche Schriften (Segoe UI, Arial)")
            + item("sw-optimal", "Alle Schriften sicher", "Schnittmenge: selbst kleine Alltagsschriften (Times, Calibri) erfüllen DIN 1450")
          : item("sw-optimal-mid", "Optimal (median)", "13′ x to 22′ H for typical fonts (Segoe UI, Arial)")
            + item("sw-optimal", "Safe for all fonts", "Intersection: even small everyday fonts (Times, Calibri) meet DIN 1450"))
        : (de
          ? item("sw-optimal", "Optimal", "13′ x bis 22′ H — 100 % Lesetempo, alle Normen, gute Übersicht")
          : item("sw-optimal", "Optimal", "13′ x to 22′ H — 100% reading speed, all standards met, high density"));
      leg.innerHTML = de
        ? item("sw-fail", "Zu klein", "Unter dem Mindestwert — bremst das Lesetempo")
          + item("sw-partial", "Knapp", "Zwischen erstem Minimum und DIN 1450")
          + optItems
          + item("sw-legible", "Lesbar / Reserve", "Norm erfüllt; rechts vom Optimalbereich = Reserve für müde/ältere Augen")
          + item("sw-pref", "Norm-Komfortband", "Von ISO / ANSI genannter Komfortbereich")
          + item("sw-cur", curWord, "Aktuell gewählte Schriftgröße")
        : item("sw-fail", "Too small", "Below minimum — slows reading down")
          + item("sw-partial", "Tight", "Between first minimum and DIN 1450")
          + optItems
          + item("sw-legible", "Legible / Reserve", "Minimum met; above Optimal = reserve for tired or older eyes")
          + item("sw-pref", "Standard band", "Comfort range defined by ISO / ANSI")
          + item("sw-cur", curWord, "Currently selected font size");
    }

    // Optimal-first summary (highlights font-safe intersection when in typical mode)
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
        if (state.mode === "check") renderCheckPresets();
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
        populateFonts();
        rerenderCached();
      });
    });

    // Profile: Normal vs. Heavy reader
    document.querySelectorAll("[data-profile]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.profile = btn.dataset.profile;
        localStorage.setItem("fontsize-profile", state.profile);
        if (state.lastRecommend) renderRecommend(state.lastRecommend);
      });
    });

    // Theme switch (Auto / Light / Dark)
    document.querySelectorAll("[data-theme-pref]").forEach((btn) => {
      btn.addEventListener("click", () => applyTheme(btn.dataset.themePref));
    });
    darkMedia.addEventListener("change", () => {
      if (state.themePref === "auto") applyTheme("auto");
    });

    // Re-draw SVGs on viewport width change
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

    // Clickable recommendation cards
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

    // Step 3: Font (synced between sidebar and Check mode panel)
    $("input-font").addEventListener("change", (e) => selectFontById(e.target.value));
    if ($("input-check-font")) {
      $("input-check-font").addEventListener("change", (e) => selectFontById(e.target.value));
    }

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

    // Check mode inputs (front-and-center in right panel)
    $("input-check-value").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (v > 0) {
        state.check_value = v;
        syncCheckRange();
        recompute();
      }
    });
    $("range-check-value").addEventListener("input", (e) => {
      state.check_value = parseFloat(e.target.value);
      $("input-check-value").value = state.check_value;
      syncCheckRange();
      recompute();
    });
    $("input-check-unit").addEventListener("change", (e) => {
      state.check_unit = e.target.value;
      renderCheckPresets();
      recompute();
    });

    // Fine-tuning: Visus, Lighting, Ratios, K_LV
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
