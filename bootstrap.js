/* global Zotero, Services */

function install(_data, _reason) {}

async function startup({ id, version, resourceURI, rootURI }, _reason) {
  await Zotero.initializationPromise;

  const baseURI = rootURI || (resourceURI && resourceURI.spec) || "";
  const ctx = {
    rootURI: baseURI,
    Zotero,
    Services
  };
  ctx._globalThis = ctx;

  Services.scriptloader.loadSubScript(
    `${baseURI}chrome/content/scripts/filter-engine.js`,
    ctx
  );
  Services.scriptloader.loadSubScript(
    `${baseURI}chrome/content/scripts/reader-hook.js`,
    ctx
  );

  if (typeof Zotero.getMainWindows === "function") {
    for (const win of Zotero.getMainWindows()) {
      if (win && win.MozXULElement && typeof win.MozXULElement.insertFTLIfNeeded === "function") {
        win.MozXULElement.insertFTLIfNeeded("clean-selection.ftl");
      }
    }
  }

  const controller =
    ctx.CleanSelectionController ||
    (typeof globalThis !== "undefined" ? globalThis.CleanSelectionController : null);
  if (!controller) {
    throw new Error("CleanSelectionController failed to initialize during startup");
  }
  controller.startup({
    id,
    version,
    rootURI: baseURI
  });
}

function onMainWindowLoad({ window }, _reason) {
  if (window && window.MozXULElement && typeof window.MozXULElement.insertFTLIfNeeded === "function") {
    window.MozXULElement.insertFTLIfNeeded("clean-selection.ftl");
  }
}

function onMainWindowUnload(_data, _reason) {}

function shutdown(_data, reason) {
  if (typeof APP_SHUTDOWN !== "undefined" && reason === APP_SHUTDOWN) {
    return;
  }
  if (typeof Zotero !== "undefined" && Zotero.CleanSelection) {
    Zotero.CleanSelection.shutdown();
  }
}

function uninstall(_data, _reason) {}
