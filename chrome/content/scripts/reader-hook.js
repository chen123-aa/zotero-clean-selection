(function (globalScope) {
  "use strict";

  const PREF_BRANCH = "extensions.zotero.cleanSelection.";
  const PREF_PREFIX_SHORT = "cleanSelection.";

  function getEngine(deps) {
    if (deps && deps.engine) return deps.engine;
    if (globalScope && globalScope.CleanSelectionEngine) {
      return globalScope.CleanSelectionEngine;
    }
    if (typeof globalThis !== "undefined" && globalThis.CleanSelectionEngine) {
      return globalThis.CleanSelectionEngine;
    }
    if (typeof require === "function") {
      return require("./filter-engine.js");
    }
    throw new Error("CleanSelectionEngine is not available");
  }

  function createController(deps) {
    const ZoteroRef =
      (deps && deps.Zotero) ||
      (globalScope && globalScope.Zotero) ||
      (typeof globalThis !== "undefined" ? globalThis.Zotero : undefined);
    const engine = getEngine(deps);

    const state = {
      pluginID: "clean-selection@zotero.local",
      version: "1.0.3",
      rootURI: "",
      menuID: "clean-selection-tools-menu",
      paneID: "zotero-prefpane-clean-selection",
      origDispatchEvent: null,
      wrapped: false,
      lastResult: null
    };

    function log(msg) {
      if (getPref("debug") && ZoteroRef && typeof ZoteroRef.debug === "function") {
        ZoteroRef.debug(`[CleanSelection] ${msg}`);
      }
    }

    function getPref(key) {
      const defaults = engine.DEFAULT_PREFS;
      const fallback = Object.prototype.hasOwnProperty.call(defaults, key)
        ? defaults[key]
        : undefined;
      if (!ZoteroRef || !ZoteroRef.Prefs || typeof ZoteroRef.Prefs.get !== "function") {
        return fallback;
      }
      try {
        // Zotero.Prefs.get("cleanSelection.key") reads extensions.zotero.cleanSelection.key
        const val = ZoteroRef.Prefs.get(PREF_PREFIX_SHORT + key);
        if (val !== undefined) {
          return val;
        }
        const globalVal = ZoteroRef.Prefs.get(PREF_BRANCH + key, true);
        return globalVal !== undefined ? globalVal : fallback;
      } catch (_err) {
        return fallback;
      }
    }

    function setPref(key, value) {
      if (!ZoteroRef || !ZoteroRef.Prefs || typeof ZoteroRef.Prefs.set !== "function") {
        return;
      }
      try {
        ZoteroRef.Prefs.set(PREF_PREFIX_SHORT + key, value);
      } catch (_err) {
        ZoteroRef.Prefs.set(PREF_BRANCH + key, value, true);
      }
    }

    function getAllPrefs() {
      const out = {};
      for (const key of Object.keys(engine.DEFAULT_PREFS)) {
        out[key] = getPref(key);
      }
      return out;
    }

    function normalizeTaskRaw(text) {
      return (text || "").replace(/[\u0000-\u001F\u007F-\u009F]/gu, " ").normalize("NFKC");
    }

    function retranslateText(text) {
      const pdfTranslate = ZoteroRef && ZoteroRef.PDFTranslate;
      if (!pdfTranslate) {
        return false;
      }
      const normalized = normalizeTaskRaw(text);
      try {
        if (pdfTranslate.data && pdfTranslate.data.translate) {
          pdfTranslate.data.translate.selectedText = normalized;
          const queue = pdfTranslate.data.translate.queue;
          if (Array.isArray(queue)) {
            let lastTask = null;
            for (let i = queue.length - 1; i >= 0; i--) {
              if (queue[i] && queue[i].type === "text") {
                lastTask = queue[i];
                break;
              }
            }
            if (lastTask) {
              lastTask.raw = normalized;
              lastTask.result = "";
              lastTask.audio = [];
              lastTask.status = "waiting";
              if (Array.isArray(lastTask.extraTasks)) {
                for (const ext of lastTask.extraTasks) {
                  ext.raw = normalized;
                  ext.result = "";
                  ext.audio = [];
                  ext.status = "waiting";
                }
              }
              pdfTranslate.hooks?.onReaderPopupRefresh?.();
              pdfTranslate.hooks?.onReaderTabPanelRefresh?.();
              if (typeof pdfTranslate.hooks?.onTranslate === "function") {
                Promise.resolve(pdfTranslate.hooks.onTranslate(lastTask)).catch((err) => {
                  log("retranslate error: " + err);
                });
              }
              return true;
            }
          }
        }
        if (typeof pdfTranslate.api?.translate === "function") {
          Promise.resolve(pdfTranslate.api.translate(normalized)).catch(() => {});
          return true;
        }
      } catch (err) {
        log("Failed to update Zotero.PDFTranslate: " + err);
      }
      return false;
    }

    function stopPopupDismissal(el) {
      const stop = (ev) => {
        if (ev && typeof ev.stopPropagation === "function") {
          ev.stopPropagation();
        }
      };
      for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click"]) {
        el.addEventListener(type, stop);
      }
    }

    function summarizeRemovedCategories(removed) {
      const seen = [];
      for (const item of removed) {
        if (item.label && !seen.includes(item.label)) {
          seen.push(item.label);
        }
      }
      return seen.slice(0, 3).join("、") + (seen.length > 3 ? "等" : "");
    }

    function buildBadgeElement(doc, result) {
      const container = doc.createElement("div");
      container.className = "clean-selection-badge";
      container.style.cssText = [
        "display: flex",
        "flex-direction: column",
        "gap: 4px",
        "margin-top: 6px",
        "padding: 5px 7px",
        "border-radius: 6px",
        "font-size: 11px",
        "line-height: 1.35",
        "background: var(--fill-quinary, rgba(127, 127, 127, 0.1))",
        "border: 1px solid var(--material-border, rgba(127, 127, 127, 0.2))",
        "color: var(--fill-primary, inherit)",
        "max-width: 340px"
      ].join("; ");
      stopPopupDismissal(container);

      const headerRow = doc.createElement("div");
      headerRow.style.cssText =
        "display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: nowrap;";

      const summary = doc.createElement("span");
      summary.className = "clean-selection-summary";
      const catSummary = summarizeRemovedCategories(result.removed);
      summary.textContent = `已过滤 ${result.removed.length} 处（${catSummary}）`;
      summary.style.cssText = "font-weight: 500; opacity: 0.9; white-space: nowrap; flex-shrink: 1; overflow: hidden; text-overflow: ellipsis;";

      const btnGroup = doc.createElement("div");
      btnGroup.style.cssText = "display: flex; align-items: center; gap: 4px; flex-shrink: 0; white-space: nowrap;";

      const detailBtn = doc.createElement("button");
      detailBtn.type = "button";
      detailBtn.className = "toolbar-button clean-selection-detail-btn";
      detailBtn.textContent = "详情";
      detailBtn.style.cssText = "font-size: 11px; padding: 1px 6px; height: auto; white-space: nowrap; flex-shrink: 0; min-width: max-content;";

      const toggleBtn = doc.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "toolbar-button clean-selection-toggle-btn";
      toggleBtn.textContent = "翻译原文";
      toggleBtn.style.cssText = "font-size: 11px; padding: 1px 6px; height: auto; white-space: nowrap; flex-shrink: 0; min-width: max-content;";

      const detailsBox = doc.createElement("div");
      detailsBox.className = "clean-selection-details";
      detailsBox.style.cssText =
        "display: none; flex-direction: column; gap: 3px; max-height: 120px; overflow-y: auto; padding-top: 3px; border-top: 1px dashed rgba(127,127,127,0.25);";
      detailsBox.style.display = "none";

      for (const item of result.removed) {
        const line = doc.createElement("div");
        const snippet =
          item.text.length > 72 ? item.text.slice(0, 72) + "…" : item.text;
        line.textContent = `[${item.label}] ${snippet}`;
        line.style.cssText = "opacity: 0.85; word-break: break-word;";
        detailsBox.appendChild(line);
      }

      let detailsOpen = false;
      detailBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        detailsOpen = !detailsOpen;
        detailsBox.style.display = detailsOpen ? "flex" : "none";
        detailBtn.textContent = detailsOpen ? "收起" : "详情";
      });

      let showingRaw = false;
      toggleBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        showingRaw = !showingRaw;
        if (showingRaw) {
          retranslateText(result.originalText);
          summary.textContent = "当前：未过滤原文";
          toggleBtn.textContent = "切回净化";
        } else {
          retranslateText(result.cleanedText);
          summary.textContent = `已过滤 ${result.removed.length} 处（${catSummary}）`;
          toggleBtn.textContent = "翻译原文";
        }
      });

      btnGroup.appendChild(detailBtn);
      btnGroup.appendChild(toggleBtn);
      headerRow.appendChild(summary);
      headerRow.appendChild(btnGroup);
      container.appendChild(headerRow);
      container.appendChild(detailsBox);
      return container;
    }

    function wrapDispatchEvent() {
      const Reader = ZoteroRef && ZoteroRef.Reader;
      if (!Reader || typeof Reader._dispatchEvent !== "function") {
        log("Zotero.Reader._dispatchEvent not available");
        return false;
      }
      if (state.wrapped) {
        return true;
      }
      state.origDispatchEvent = Reader._dispatchEvent;
      Reader._dispatchEvent = function cleanSelectionDispatch(event) {
        if (
          !event ||
          event.type !== "renderTextSelectionPopup" ||
          !event.params ||
          !event.params.annotation ||
          !event.params.annotation.text
        ) {
          return state.origDispatchEvent.call(this, event);
        }

        const prefs = getAllPrefs();
        if (!prefs.enabled) {
          return state.origDispatchEvent.call(this, event);
        }

        let result = null;
        try {
          result = engine.cleanReaderSelection(
            event.reader,
            event.params.annotation,
            prefs
          );
        } catch (err) {
          log("cleanReaderSelection error: " + err);
          return state.origDispatchEvent.call(this, event);
        }

        state.lastResult = result;
        if (!result || !result.changed) {
          return state.origDispatchEvent.call(this, event);
        }

        log(
          `Filtered ${result.removed.length} blocks (${result.mode}), len ${result.originalText.length} -> ${result.cleanedText.length}`
        );

        if (prefs.cleanNativeAnnotation) {
          event.params.annotation.text = result.cleanedText;
        }

        const cleanedEvent = {
          ...event,
          params: {
            ...event.params,
            annotation: {
              ...event.params.annotation,
              text: result.cleanedText
            }
          }
        };

        const ret = state.origDispatchEvent.call(this, cleanedEvent);

        if (prefs.showPopupBadge && event.doc && typeof event.append === "function") {
          try {
            const badge = buildBadgeElement(event.doc, result);
            event.append(badge);
          } catch (err) {
            log("append badge failed: " + err);
          }
        }
        return ret;
      };
      state.wrapped = true;
      return true;
    }

    function registerUI() {
      if (ZoteroRef && ZoteroRef.PreferencePanes && typeof ZoteroRef.PreferencePanes.register === "function") {
        try {
          const isZh = typeof ZoteroRef.locale === "string" && ZoteroRef.locale.startsWith("zh");
          ZoteroRef.PreferencePanes.register({
            pluginID: state.pluginID,
            id: state.paneID,
            src: state.rootURI + "chrome/content/preferences.xhtml",
            label: isZh ? "选区净化翻译" : "Clean Selection",
            image: state.rootURI + "icon.svg",
            scripts: [state.rootURI + "chrome/content/preferences.js"]
          });
        } catch (err) {
          log("PreferencePanes.register error: " + err);
        }
      }

      if (ZoteroRef && ZoteroRef.MenuManager && typeof ZoteroRef.MenuManager.registerMenu === "function") {
        try {
          const initialArgs = JSON.stringify({ enabled: String(Boolean(getPref("enabled"))) });
          ZoteroRef.MenuManager.registerMenu({
            menuID: state.menuID,
            pluginID: state.pluginID,
            target: "main/menubar/tools",
            menus: [
              {
                menuType: "menuitem",
                l10nID: "clean-selection-menu-toggle",
                l10nArgs: initialArgs,
                icon: state.rootURI ? state.rootURI + "icon.svg" : undefined,
                onShowing(_ev, ctx) {
                  if (ctx) {
                    ctx.menuElem?.ownerGlobal?.MozXULElement?.insertFTLIfNeeded?.("clean-selection.ftl");
                    ctx.setL10nArgs?.(JSON.stringify({ enabled: String(Boolean(getPref("enabled"))) }));
                  }
                },
                onCommand() {
                  setPref("enabled", !Boolean(getPref("enabled")));
                }
              }
            ]
          });
        } catch (err) {
          log("MenuManager.registerMenu error: " + err);
        }
      }
    }

    function startup(options) {
      if (options) {
        if (options.id) state.pluginID = options.id;
        if (options.version) state.version = options.version;
        if (options.rootURI) state.rootURI = options.rootURI;
      }
      wrapDispatchEvent();
      registerUI();
      if (ZoteroRef) {
        ZoteroRef.CleanSelection = controller;
      }
    }

    function shutdown() {
      if (state.wrapped && ZoteroRef && ZoteroRef.Reader && state.origDispatchEvent) {
        ZoteroRef.Reader._dispatchEvent = state.origDispatchEvent;
      }
      state.wrapped = false;
      state.origDispatchEvent = null;

      if (ZoteroRef && ZoteroRef.MenuManager && typeof ZoteroRef.MenuManager.unregisterMenu === "function") {
        try {
          ZoteroRef.MenuManager.unregisterMenu(state.menuID);
        } catch (_err) {
          // Ignore if already unregistered
        }
      }

      if (ZoteroRef && ZoteroRef.CleanSelection === controller) {
        delete ZoteroRef.CleanSelection;
      }
    }

    function onPrefsLoad(ev) {
      const doc = ev && ev.target ? ev.target.ownerDocument : null;
      if (doc && typeof controller._prefsInit === "function") {
        controller._prefsInit(doc);
      }
    }

    const controller = {
      state,
      getPref,
      setPref,
      getAllPrefs,
      retranslateText,
      buildBadgeElement,
      onPrefsLoad,
      _prefsInit: null,
      startup,
      shutdown
    };

    return controller;
  }

  if (globalScope && globalScope.Zotero) {
    globalScope.CleanSelectionController = createController({});
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { createController };
  }
})(
  typeof _globalThis !== "undefined"
    ? _globalThis
    : this || (typeof globalThis !== "undefined" ? globalThis : {})
);
