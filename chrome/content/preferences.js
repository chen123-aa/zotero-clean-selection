/* global Zotero, document, setTimeout */
(function () {
  "use strict";

  const DEFAULTS = {
    enabled: true,
    scope: "smart",
    filterHeaders: true,
    filterFooters: true,
    filterCaptions: true,
    filterFigureText: true,
    filterTables: true,
    filterFootnotes: true,
    repairHyphens: true,
    showPopupBadge: true,
    cleanNativeAnnotation: false,
    customRegexes: "",
    debug: false
  };

  function validateCustomRegexes(raw) {
    const errors = [];
    const lines = String(raw || "").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const pattern = lines[i].trim();
      if (!pattern) continue;
      try {
        new RegExp(pattern, "i");
      } catch (err) {
        errors.push(`第 ${i + 1} 行正则无效: ${err.message}`);
      }
    }
    return errors;
  }

  function getPrefValue(key) {
    if (Zotero.CleanSelection && typeof Zotero.CleanSelection.getPref === "function") {
      return Zotero.CleanSelection.getPref(key);
    }
    const val = Zotero.Prefs.get("cleanSelection." + key);
    return val !== undefined ? val : DEFAULTS[key];
  }

  function setPrefValue(key, value) {
    if (Zotero.CleanSelection && typeof Zotero.CleanSelection.setPref === "function") {
      Zotero.CleanSelection.setPref(key, value);
      return;
    }
    Zotero.Prefs.set("cleanSelection." + key, value);
  }

  function syncUIFromPrefs(doc) {
    const textarea = doc.getElementById("clean-selection-customRegexes");
    if (textarea) {
      const val = getPrefValue("customRegexes") || "";
      textarea.value = val;
      updateRegexStatus(doc, val);
    }

    for (const key of Object.keys(DEFAULTS)) {
      if (key === "customRegexes") continue;
      const el = doc.getElementById("clean-selection-" + key);
      if (!el) continue;
      const val = getPrefValue(key);
      if (key === "scope") {
        el.value = String(val);
      } else {
        el.checked = Boolean(val);
      }
    }
  }

  function updateRegexStatus(doc, raw) {
    const statusEl = doc.getElementById("clean-selection-regex-status");
    if (!statusEl) return;
    const errors = validateCustomRegexes(raw);
    if (errors.length) {
      statusEl.textContent = errors.join("；");
      statusEl.style.color = "#d93025";
    } else if (String(raw || "").trim()) {
      statusEl.textContent = "正则语法有效";
      statusEl.style.color = "#188038";
    } else {
      statusEl.textContent = "";
    }
  }

  function initPane(doc) {
    if (!doc) return;
    const textarea = doc.getElementById("clean-selection-customRegexes");
    const resetBtn = doc.getElementById("clean-selection-reset-btn");
    if (!textarea || !resetBtn) return;

    syncUIFromPrefs(doc);

    if (textarea.dataset.csBound === "1") {
      return;
    }
    textarea.dataset.csBound = "1";

    textarea.addEventListener("input", () => {
      const val = textarea.value;
      updateRegexStatus(doc, val);
      setPrefValue("customRegexes", val);
    });

    resetBtn.addEventListener("click", () => {
      for (const [key, val] of Object.entries(DEFAULTS)) {
        setPrefValue(key, val);
      }
      syncUIFromPrefs(doc);
    });
  }

  if (typeof Zotero !== "undefined" && Zotero.CleanSelection) {
    Zotero.CleanSelection._prefsInit = initPane;
  }

  if (typeof setTimeout === "function" && typeof document !== "undefined") {
    setTimeout(() => initPane(document), 0);
  }
})();
