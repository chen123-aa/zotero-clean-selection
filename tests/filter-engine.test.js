"use strict";

const assert = require("assert");
const Engine = require("../chrome/content/scripts/filter-engine.js");
const { createController } = require("../chrome/content/scripts/reader-hook.js");

/**
 * Helper to synthesize realistic Zotero pdfPages char objects for a line.
 */
function makeLineChars(text, opts) {
  const {
    pageIndex = 0,
    x = 50,
    y = 400,
    charWidth = 4.8,
    height = 9.5,
    fontSize = 9.5,
    fontName = "ABCDEF+NimbusRomNo9L-Regu",
    bold = false,
    italic = false,
    rotation = 0,
    diagonal = false,
    isolated = false,
    paragraphBreakAfter = false,
    ignorableTrailingHyphen = false,
    startOffset = 0
  } = opts || {};

  const chars = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === " ") {
      if (chars.length) {
        chars[chars.length - 1].spaceAfter = true;
      }
      continue;
    }
    const x1 = rotation === 0 ? x + i * charWidth : x;
    const x2 = rotation === 0 ? x1 + charWidth : x + height;
    const y1 = rotation === 0 ? y : y + i * charWidth;
    const y2 = rotation === 0 ? y + height : y1 + charWidth;
    chars.push({
      c: ch,
      u: ch,
      rect: [x1, y1, x2, y2],
      inlineRect: [x1, y1, x2, y2],
      fontSize,
      fontName,
      bold,
      italic,
      baseline: y + 2,
      rotation,
      diagonal,
      isolated,
      pageIndex,
      offset: startOffset + chars.length,
      spaceAfter: false,
      lineBreakAfter: false,
      paragraphBreakAfter: false,
      ignorable: false
    });
  }
  if (chars.length) {
    const last = chars[chars.length - 1];
    last.lineBreakAfter = true;
    last.paragraphBreakAfter = Boolean(paragraphBreakAfter);
    if (ignorableTrailingHyphen && last.c === "-") {
      last.ignorable = true;
    }
  }
  return chars;
}

function buildPage(pageIndex, lineSpecs, viewBox = [0, 0, 612, 792]) {
  const chars = [];
  for (const spec of lineSpecs) {
    const lineChars = makeLineChars(spec.text, {
      ...spec,
      pageIndex,
      startOffset: chars.length
    });
    chars.push(...lineChars);
  }
  return { viewBox, chars };
}

function createFakeDoc() {
  function makeNode(tagName) {
    const listeners = new Map();
    const children = [];
    const node = {
      tagName: tagName.toUpperCase(),
      className: "",
      textContent: "",
      type: "",
      style: { cssText: "", display: "" },
      children,
      dataset: {},
      appendChild(child) {
        children.push(child);
        return child;
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      dispatchEvent(ev) {
        const list = listeners.get(ev.type) || [];
        for (const fn of list) {
          fn(ev);
        }
      },
      click() {
        node.dispatchEvent({ type: "click", stopPropagation() {} });
      },
      querySelector(sel) {
        const cls = sel.startsWith(".") ? sel.slice(1) : "";
        if (node.className.split(/\s+/).includes(cls)) return node;
        for (const c of children) {
          const hit = c.querySelector(sel);
          if (hit) return hit;
        }
        return null;
      }
    };
    return node;
  }
  return {
    createElement(tag) {
      return makeNode(tag);
    }
  };
}

let passed = 0;
function runTest(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// ---------------------------------------------------------------------------
// 1. IEEE Two-Column Cross-Page Selection (Headers, Footers, Captions, Axis)
// ---------------------------------------------------------------------------
runTest("IEEE cross-page selection strips header, footer, captions, and figure labels while keeping body and prose Fig. 3 shows", () => {
  const page1 = buildPage(0, [
    { text: "SMITH et al.: INVESTIGATION OF SELC DEGRADATION IN DOUBLE TRENCH", y: 760, x: 50, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    { text: "6593", y: 760, x: 540, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    { text: "In planar SiC MOSFETs, SELC degradation has been extensively studied across", y: 500, x: 50, fontSize: 9.5 }
  ]);

  const page2 = buildPage(1, [
    { text: "6594", y: 760, x: 50, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    { text: "IEEE TRANSACTIONS ON ELECTRON DEVICES, VOL. 73, NO. 11, NOVEMBER 2026", y: 760, x: 140, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    { text: "Fig. 3 shows the blocking characteristics of devices irradiated at VDS = 200 V.", y: 210, x: 320, fontSize: 9.5 },
    { text: "The leakage current still exhibits IDSS >> IGSS in the blocking state [31].", y: 196, x: 320, fontSize: 9.5, paragraphBreakAfter: true },
    { text: "Authorized licensed use limited to: Example University Library.", y: 36, x: 50, fontSize: 6.5, fontName: "NimbusSanL-Regu" },
    { text: "Downloaded on December 07,2026 at 07:23:34 UTC from IEEE Xplore. Restrictions apply.", y: 27, x: 50, fontSize: 6.5, fontName: "NimbusSanL-Regu" }
  ]);

  const page3 = buildPage(2, [
    { text: "SMITH et al.: INVESTIGATION OF SELC DEGRADATION IN DOUBLE TRENCH", y: 760, x: 50, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    { text: "6595", y: 760, x: 540, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    // Fig. 3 graphic labels at top of page 3 left column
    { text: "Leakage Current (A)", y: 650, x: 65, fontSize: 7.5, fontName: "NimbusSanL-Regu", rotation: 90 },
    { text: "10-3 10-5 10-7", y: 660, x: 90, fontSize: 7.0, fontName: "NimbusSanL-Regu" },
    { text: "(a)", y: 615, x: 130, fontSize: 7.5, fontName: "NimbusSanL-Regu" },
    { text: "(b)", y: 615, x: 220, fontSize: 7.5, fontName: "NimbusSanL-Regu" },
    { text: "Fig. 3. Blocking characteristics of the devices irradiated under (a) VDS = 200 V", y: 590, x: 50, fontSize: 8.0, fontName: "NimbusSanL-Regu", bold: true },
    { text: "and (b) VDS = 350 V.", y: 579, x: 50, fontSize: 8.0, fontName: "NimbusSanL-Regu", paragraphBreakAfter: true },
    // Fig. 4 labels & caption
    { text: "Pristine", y: 520, x: 110, fontSize: 7.5, fontName: "NimbusSanL-Regu" },
    { text: "200V", y: 508, x: 110, fontSize: 7.5, fontName: "NimbusSanL-Regu" },
    { text: "350V", y: 496, x: 110, fontSize: 7.5, fontName: "NimbusSanL-Regu" },
    { text: "Fig. 4. (a) Transfer characteristics measured at VDS = 0.5 V.", y: 470, x: 50, fontSize: 8.0, fontName: "NimbusSanL-Regu", paragraphBreakAfter: true },
    // Continuing body text
    { text: "This indicates that when the device is in the OFF-state, two leakage paths", y: 420, x: 50, fontSize: 9.5 },
    { text: "exist between the drain and gate and between the drain and source.", y: 406, x: 50, fontSize: 9.5 }
  ]);

  const fullP2Text = Engine.buildLinesFromChars(page2.chars, page2.viewBox).map((l) => l.text).join(" ");
  const fullP3Text = Engine.buildLinesFromChars(page3.chars, page3.viewBox).map((l) => l.text).join(" ");
  const fig3StartOffset = page2.chars.findIndex((c) => c.c === "F");

  const reader = {
    _internalReader: {
      _primaryView: {
        _pdfPages: { 0: page1, 1: page2, 2: page3 },
        _selectionRanges: [
          { pageIndex: 1, anchorOffset: fig3StartOffset, headOffset: page2.chars.length, text: fullP2Text },
          { pageIndex: 2, anchorOffset: 0, headOffset: page3.chars.length, text: fullP3Text }
        ]
      }
    }
  };

  const res = Engine.cleanReaderSelection(reader, { text: fullP2Text + " " + fullP3Text }, {});
  assert.strictEqual(res.changed, true);
  assert.ok(res.cleanedText.includes("Fig. 3 shows the blocking characteristics"), "Prose Fig. 3 shows must remain");
  assert.ok(res.cleanedText.includes("This indicates that when the device is in the OFF-state"), "Continuing body must remain");
  assert.ok(!res.cleanedText.includes("IEEE TRANSACTIONS ON ELECTRON DEVICES"), "Header must be stripped");
  assert.ok(!res.cleanedText.includes("Authorized licensed use limited to"), "Footer must be stripped");
  assert.ok(!res.cleanedText.includes("Leakage Current (A)"), "Rotated Y-axis must be stripped");
  assert.ok(!res.cleanedText.includes("10-3 10-5 10-7"), "Tick numbers must be stripped");
  assert.ok(!res.cleanedText.includes("Fig. 3. Blocking characteristics"), "Fig. 3 caption must be stripped");
  assert.ok(!res.cleanedText.includes("Pristine"), "Figure legend label must be stripped");
  assert.ok(!res.cleanedText.includes("Fig. 4. (a) Transfer"), "Fig. 4 caption must be stripped");
});

// ---------------------------------------------------------------------------
// 2. Cross-page selection sweeping across TABLE I + Title + Rows
// ---------------------------------------------------------------------------
runTest("Cross-page selection strips TABLE I, ALL-CAPS title, and table cells", () => {
  const page1 = buildPage(0, [
    { text: "The electrical parameters of the DUT before irradiation are tested carefully.", y: 120, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
    { text: "6593", y: 35, x: 540, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true }
  ]);
  const page2 = buildPage(1, [
    { text: "SMITH et al.: DOUBLE TRENCH SiC MOSFETs", y: 760, x: 140, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    { text: "TABLE I", y: 710, x: 140, fontSize: 8.5, bold: true, paragraphBreakAfter: true },
    { text: "DEVICE ELECTRICAL PERFORMANCE AND PARAMETERS OF RDT-MOS", y: 696, x: 60, fontSize: 8.0, paragraphBreakAfter: true },
    { text: "PARAMETERS", y: 676, x: 75, fontSize: 8.0 },
    { text: "RDT-MOS", y: 676, x: 210, fontSize: 8.0, paragraphBreakAfter: true },
    { text: "Cell pitch", y: 660, x: 75, fontSize: 8.0 },
    { text: "2.0 um", y: 660, x: 210, fontSize: 8.0, paragraphBreakAfter: true },
    { text: "On-state resistance", y: 646, x: 75, fontSize: 8.0 },
    { text: "36 mOhm", y: 646, x: 210, fontSize: 8.0, paragraphBreakAfter: true },
    { text: "Different drain biases were applied during heavy-ion irradiation to evaluate damage.", y: 580, x: 50, fontSize: 9.5 },
    { text: "The drift region has a thickness of 12 um to sustain 1200 V breakdown voltage.", y: 566, x: 50, fontSize: 9.5 }
  ]);

  const reader = {
    _internalReader: {
      _primaryView: {
        _pdfPages: { 0: page1, 1: page2 },
        _selectionRanges: [
          { pageIndex: 0, anchorOffset: 0, headOffset: page1.chars.length },
          { pageIndex: 1, anchorOffset: 0, headOffset: page2.chars.length }
        ]
      }
    }
  };
  const res = Engine.cleanReaderSelection(reader, { text: "dummy raw" }, {});
  assert.strictEqual(res.changed, true);
  assert.ok(res.cleanedText.includes("The electrical parameters of the DUT"));
  assert.ok(res.cleanedText.includes("Different drain biases were applied"));
  assert.ok(!res.cleanedText.includes("TABLE I"));
  assert.ok(!res.cleanedText.includes("DEVICE ELECTRICAL PERFORMANCE"));
  assert.ok(!res.cleanedText.includes("Cell pitch"));
  assert.ok(!res.cleanedText.includes("36 mOhm"));
});

// ---------------------------------------------------------------------------
// 3. Cross-page hyphenated word repair (both explicit '-' and ignorable dash)
// ---------------------------------------------------------------------------
runTest("Cross-page hyphenated word repair stitches split words cleanly", () => {
  const page1 = buildPage(0, [
    { text: "This is consistent with previous studies on typical postir-", y: 120, x: 50, fontSize: 9.5 },
    { text: "Authorized licensed use limited to IEEE. Restrictions apply.", y: 35, x: 50, fontSize: 6.5, fontName: "NimbusSanL-Regu" }
  ]);
  const page2 = buildPage(1, [
    { text: "6594", y: 760, x: 50, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
    { text: "radiation blocking characteristics of planar SiC MOSFETs.", y: 700, x: 50, fontSize: 9.5 }
  ]);

  const reader = {
    _internalReader: {
      _primaryView: {
        _pdfPages: { 0: page1, 1: page2 },
        _selectionRanges: [
          { pageIndex: 0, anchorOffset: 0, headOffset: page1.chars.length },
          { pageIndex: 1, anchorOffset: 0, headOffset: page2.chars.length }
        ]
      }
    }
  };
  const res = Engine.cleanReaderSelection(reader, { text: "raw" }, {});
  assert.strictEqual(res.changed, true);
  assert.ok(res.cleanedText.includes("typical postirradiation blocking characteristics"));

  // Also verify Zotero's ignorableTrailingHyphen case across page break
  const p1Soft = buildPage(0, [
    { text: "measured postir-", y: 120, x: 50, fontSize: 9.5, ignorableTrailingHyphen: true },
    { text: "6594", y: 35, x: 50, fontSize: 7.5, isolated: true }
  ]);
  const p2Soft = buildPage(1, [
    { text: "radiation leakage.", y: 700, x: 50, fontSize: 9.5 }
  ]);
  const resSoft = Engine.cleanReaderSelection(
    {
      _internalReader: {
        _primaryView: {
          _pdfPages: { 0: p1Soft, 1: p2Soft },
          _selectionRanges: [
            { pageIndex: 0, anchorOffset: 0, headOffset: p1Soft.chars.length },
            { pageIndex: 1, anchorOffset: 0, headOffset: p2Soft.chars.length }
          ]
        }
      }
    },
    { text: "raw" },
    {}
  );
  assert.strictEqual(resSoft.cleanedText, "measured postirradiation leakage.");
});

// ---------------------------------------------------------------------------
// 4. Same-page cross-column selection sweeping across a figure (smart vs crossPageOnly)
// ---------------------------------------------------------------------------
runTest("Same-page multi-block selection respects smart vs crossPageOnly scope", () => {
  const page = buildPage(0, [
    { text: "First column explains that drain current increases rapidly with fluence.", y: 400, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
    { text: "Gate", y: 690, x: 340, fontSize: 7.5, fontName: "NimbusSanL-Regu" },
    { text: "Source", y: 690, x: 400, fontSize: 7.5, fontName: "NimbusSanL-Regu" },
    { text: "Fig. 5. Cross-sectional view of FIB cut image of source trench damage.", y: 640, x: 320, fontSize: 8.0, fontName: "NimbusSanL-Regu", paragraphBreakAfter: true },
    { text: "Second column continues with the physical damage mechanism at the corner.", y: 580, x: 320, fontSize: 9.5 }
  ]);

  const reader = {
    _internalReader: {
      _primaryView: {
        _pdfPages: { 0: page },
        _selectionRanges: [{ pageIndex: 0, anchorOffset: 0, headOffset: page.chars.length }]
      }
    }
  };

  const smartRes = Engine.cleanReaderSelection(reader, { text: "raw" }, { scope: "smart" });
  assert.strictEqual(smartRes.changed, true);
  assert.ok(!smartRes.cleanedText.includes("Fig. 5."));
  assert.ok(!smartRes.cleanedText.includes("Gate Source"));
  assert.ok(smartRes.cleanedText.includes("First column explains"));
  assert.ok(smartRes.cleanedText.includes("Second column continues"));

  const crossOnlyRes = Engine.cleanReaderSelection(reader, { text: "raw" }, { scope: "crossPageOnly" });
  assert.strictEqual(crossOnlyRes.changed, false);
});

// ---------------------------------------------------------------------------
// 5. Intentional non-body selection guard (must NOT strip to empty)
// ---------------------------------------------------------------------------
runTest("Intentional selection of ONLY a caption or ONLY a header is preserved untouched", () => {
  const page = buildPage(0, [
    { text: "IEEE TRANSACTIONS ON ELECTRON DEVICES, VOL. 73", y: 760, x: 100, fontSize: 7.5, isolated: true },
    { text: "Fig. 3. Blocking characteristics of the devices irradiated under 200 V and 350 V.", y: 590, x: 50, fontSize: 8.0, fontName: "NimbusSanL-Regu" },
    { text: "This body paragraph is not selected.", y: 400, x: 50, fontSize: 9.5 }
  ]);

  const capStart = page.chars.findIndex((c, idx) => idx > 40 && c.c === "F");
  const capEnd = page.chars.findIndex((c, idx) => idx > capStart && c.c === "T");
  const capText = "Fig. 3. Blocking characteristics of the devices irradiated under 200 V and 350 V.";

  const resCap = Engine.cleanReaderSelection(
    {
      _internalReader: {
        _primaryView: {
          _pdfPages: { 0: page },
          _selectionRanges: [{ pageIndex: 0, anchorOffset: capStart, headOffset: capEnd }]
        }
      }
    },
    { text: capText },
    {}
  );
  assert.strictEqual(resCap.changed, false);
  assert.strictEqual(resCap.cleanedText, capText);
});

// ---------------------------------------------------------------------------
// 6. Chinese academic paper cross-page selection
// ---------------------------------------------------------------------------
runTest("Chinese paper filters headers, Chinese captions, and funding footnotes without inserting CJK spaces", () => {
  const p1 = buildPage(0, [
    { text: "第 42 卷 第 5 期  电子学报  2026 年 5 月", y: 760, x: 160, fontSize: 8.0, fontName: "SimHei", isolated: true },
    { text: "如图 1 所示，器件采用改进型双沟槽结构。通过仿真分析", y: 120, x: 60, fontSize: 10.5, fontName: "SimSun" },
    { text: "基金项目：国家自然科学基金资助项目 (60000001)", y: 50, x: 60, fontSize: 8.0, fontName: "SimSun" },
    { text: "第 3 页", y: 30, x: 290, fontSize: 8.0, fontName: "SimSun" }
  ]);
  const p2 = buildPage(1, [
    { text: "第 42 卷 第 5 期  电子学报  2026 年 5 月", y: 760, x: 160, fontSize: 8.0, fontName: "SimHei", isolated: true },
    { text: "源极金属", y: 690, x: 260, fontSize: 8.0, fontName: "SimHei" },
    { text: "图 1 器件结构示意图与电场分布特征。", y: 650, x: 180, fontSize: 9.0, fontName: "SimHei", paragraphBreakAfter: true },
    { text: "可知该结构能够有效降低沟槽拐角处的峰值电场强度。", y: 580, x: 60, fontSize: 10.5, fontName: "SimSun" }
  ]);

  const res = Engine.cleanReaderSelection(
    {
      _internalReader: {
        _primaryView: {
          _pdfPages: { 0: p1, 1: p2 },
          _selectionRanges: [
            { pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length },
            { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
          ]
        }
      }
    },
    { text: "raw" },
    {}
  );
  assert.strictEqual(res.changed, true);
  assert.strictEqual(
    res.cleanedText,
    "如图 1 所示，器件采用改进型双沟槽结构。通过仿真分析可知该结构能够有效降低沟槽拐角处的峰值电场强度。"
  );
});

// ---------------------------------------------------------------------------
// 7. Author/Funding footnote block at bottom of page
// ---------------------------------------------------------------------------
runTest("Bottom manuscript/funding footnotes are filtered cleanly", () => {
  const p1 = buildPage(0, [
    { text: "SiC MOSFETs show great potential in aerospace due to wide bandgap properties.", y: 260, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
    { text: "Manuscript received 27 July 2026; accepted 31 August 2026.", y: 95, x: 50, fontSize: 7.5 },
    { text: "This work was supported in part by the National Natural Science Foundation of China.", y: 85, x: 50, fontSize: 7.5 },
    { text: "1557-9646 © 2026 IEEE. All rights reserved.", y: 40, x: 50, fontSize: 7.0 }
  ]);
  const p2 = buildPage(1, [
    { text: "However, single-event burnout limits reliability under heavy-ion irradiation.", y: 700, x: 50, fontSize: 9.5 }
  ]);

  const res = Engine.cleanReaderSelection(
    {
      _internalReader: {
        _primaryView: {
          _pdfPages: { 0: p1, 1: p2 },
          _selectionRanges: [
            { pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length },
            { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
          ]
        }
      }
    },
    { text: "raw" },
    {}
  );
  assert.strictEqual(res.changed, true);
  assert.ok(!res.cleanedText.includes("Manuscript received"));
  assert.ok(!res.cleanedText.includes("National Natural Science"));
  assert.ok(res.cleanedText.includes("SiC MOSFETs show great potential"));
  assert.ok(res.cleanedText.includes("However, single-event burnout"));
});

// ---------------------------------------------------------------------------
// 8. Custom regex exclusion rules (including invalid regex tolerance)
// ---------------------------------------------------------------------------
runTest("Custom regex rules filter matching lines and safely ignore invalid regex syntax", () => {
  const p1 = buildPage(0, [
    { text: "Body sentence one explains the doping dependence clearly.", y: 300, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
    { text: "Preprint submitted to Nuclear Instruments and Methods A", y: 120, x: 50, fontSize: 9.5, paragraphBreakAfter: true }
  ]);
  const p2 = buildPage(1, [
    { text: "Body sentence two continues the physical modeling derivation.", y: 700, x: 50, fontSize: 9.5 }
  ]);
  const res = Engine.cleanReaderSelection(
    {
      _internalReader: {
        _primaryView: {
          _pdfPages: { 0: p1, 1: p2 },
          _selectionRanges: [
            { pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length },
            { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
          ]
        }
      }
    },
    { text: "raw" },
    { customRegexes: "[invalid(regex\n^Preprint submitted to" }
  );
  assert.strictEqual(res.changed, true);
  assert.ok(!res.cleanedText.includes("Preprint submitted to"));
  assert.ok(res.cleanedText.includes("Body sentence one"));
  assert.ok(res.cleanedText.includes("Body sentence two"));
});

// ---------------------------------------------------------------------------
// 9. Text-only fallback when _pdfPages is unavailable
// ---------------------------------------------------------------------------
runTest("Text-only fallback strips IEEE stamp and repairs hyphens cleanly", () => {
  const raw =
    "The accumulated holes cause postir- Authorized licensed use limited to: Example University. Downloaded on Dec 07 from IEEE Xplore. Restrictions apply. radiation damage.";
  const res = Engine.cleanReaderSelection({}, { text: raw }, {});
  assert.strictEqual(res.changed, true);
  assert.strictEqual(res.mode, undefined); // fallback object
  assert.strictEqual(res.cleanedText, "The accumulated holes cause postirradiation damage.");
});

// ---------------------------------------------------------------------------
// 10. End-to-end mock Zotero.Reader._dispatchEvent + Zotero.PDFTranslate
// ---------------------------------------------------------------------------
runTest("E2E reader hook non-mutating clone, Zotero.PDFTranslate handoff, popup badge toggle, and clean shutdown", () => {
  const prefStore = { ...Engine.DEFAULT_PREFS };
  const fakeDoc = createFakeDoc();
  const translateTasks = [];
  let translatedCalls = 0;
  let popupRefreshes = 0;
  let tabRefreshes = 0;
  let pdfTranslateReceivedText = "";

  const origDispatch = function (event) {
    // Simulate Translate for Zotero listener reading event.params.annotation.text
    if (event.type === "renderTextSelectionPopup") {
      pdfTranslateReceivedText = event.params.annotation.text.trim();
      mockZotero.PDFTranslate.data.translate.selectedText = pdfTranslateReceivedText;
      const task = {
        id: "t1",
        type: "text",
        raw: pdfTranslateReceivedText,
        result: "译文占位",
        audio: [],
        status: "success",
        extraTasks: [{ id: "e1", type: "text", raw: pdfTranslateReceivedText, result: "e", audio: [], status: "success" }]
      };
      translateTasks.push(task);
      mockZotero.PDFTranslate.data.translate.queue.push(task);
    }
  };

  const mockZotero = {
    locale: "zh-CN",
    debug() {},
    Prefs: {
      get(k) {
        return prefStore[k.replace(/^cleanSelection\./, "")];
      },
      set(k, v) {
        prefStore[k.replace(/^cleanSelection\./, "")] = v;
      }
    },
    PreferencePanes: {
      registered: [],
      register(opts) {
        this.registered.push(opts);
      }
    },
    MenuManager: {
      registered: [],
      registerMenu(opts) {
        this.registered.push(opts);
      },
      unregisterMenu(id) {
        this.registered = this.registered.filter((m) => m.menuID !== id);
      }
    },
    Reader: {
      _dispatchEvent: origDispatch
    },
    PDFTranslate: {
      data: { translate: { selectedText: "", queue: [] } },
      hooks: {
        onReaderPopupRefresh() {
          popupRefreshes++;
        },
        onReaderTabPanelRefresh() {
          tabRefreshes++;
        },
        onTranslate() {
          translatedCalls++;
          return Promise.resolve();
        }
      }
    }
  };

  const controller = createController({ Zotero: mockZotero, engine: Engine });
  controller.startup({ id: "clean-selection@zotero.local", version: "1.0.3", rootURI: "jar://test/" });

  assert.strictEqual(mockZotero.PreferencePanes.registered.length, 1);
  assert.strictEqual(mockZotero.MenuManager.registered.length, 1);
  assert.notStrictEqual(mockZotero.Reader._dispatchEvent, origDispatch);

  const p1 = buildPage(0, [
    { text: "First page body sentence.", y: 150, x: 50, fontSize: 9.5 },
    { text: "Authorized licensed use limited to IEEE. Restrictions apply.", y: 35, x: 50, fontSize: 6.5 }
  ]);
  const p2 = buildPage(1, [
    { text: "6595", y: 760, x: 540, fontSize: 7.5, isolated: true },
    { text: "Fig. 2. Monitored gate current.", y: 660, x: 50, fontSize: 8.0, paragraphBreakAfter: true },
    { text: "Second page body sentence.", y: 600, x: 50, fontSize: 9.5 }
  ]);

  const rawText =
    "First page body sentence. Authorized licensed use limited to IEEE. Restrictions apply. 6595 Fig. 2. Monitored gate current. Second page body sentence.";
  const liveAnnotation = { text: rawText, type: "highlight" };
  const appended = [];

  mockZotero.Reader._dispatchEvent({
    type: "renderTextSelectionPopup",
    doc: fakeDoc,
    append(el) {
      appended.push(el);
    },
    reader: {
      _internalReader: {
        _primaryView: {
          _pdfPages: { 0: p1, 1: p2 },
          _selectionRanges: [
            { pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length },
            { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
          ]
        }
      }
    },
    params: { annotation: liveAnnotation }
  });

  // Live annotation must stay untouched by default
  assert.strictEqual(liveAnnotation.text, rawText);
  // Translate for Zotero receives cleaned text
  assert.strictEqual(pdfTranslateReceivedText, "First page body sentence. Second page body sentence.");
  // Badge element appended synchronously
  assert.strictEqual(appended.length, 1);
  const badge = appended[0];
  const detailBtn = badge.querySelector(".clean-selection-detail-btn");
  const detailsBox = badge.querySelector(".clean-selection-details");
  const toggleBtn = badge.querySelector(".clean-selection-toggle-btn");

  assert.strictEqual(detailsBox.style.display, "none");
  detailBtn.click();
  assert.strictEqual(detailsBox.style.display, "flex");

  // Click [翻译原文]
  toggleBtn.click();
  assert.strictEqual(mockZotero.PDFTranslate.data.translate.selectedText, rawText);
  assert.strictEqual(translateTasks[0].raw, rawText);
  assert.strictEqual(translateTasks[0].status, "waiting");
  assert.strictEqual(translateTasks[0].extraTasks[0].raw, rawText);
  assert.strictEqual(popupRefreshes, 1);
  assert.strictEqual(tabRefreshes, 1);
  assert.strictEqual(translatedCalls, 1);
  assert.strictEqual(toggleBtn.textContent, "切回净化");

  // Click [切回净化]
  toggleBtn.click();
  assert.strictEqual(
    mockZotero.PDFTranslate.data.translate.selectedText,
    "First page body sentence. Second page body sentence."
  );
  assert.strictEqual(translatedCalls, 2);

  // Clean shutdown restores original _dispatchEvent
  controller.shutdown();
  assert.strictEqual(mockZotero.Reader._dispatchEvent, origDispatch);
  assert.strictEqual(mockZotero.CleanSelection, undefined);
});

// ---------------------------------------------------------------------------
// 11. Bootstrap & Gecko loadSubScript scope simulation (this !== ctx)
// ---------------------------------------------------------------------------
const fs = require("fs");
const path = require("path");
const vm = require("vm");

(async function runBootstrapTest() {
  try {
    const rootDir = path.resolve(__dirname, "..");
    const bootstrapSrc = fs.readFileSync(path.join(rootDir, "bootstrap.js"), "utf8");
    const insertedFTLs = [];
    const registeredMenus = [];
    const registeredPanes = [];
    const prefStore = { ...Engine.DEFAULT_PREFS };
    const origDispatch = () => {};

    const mockZotero = {
      locale: "zh-CN",
      initializationPromise: Promise.resolve(),
      debug() {},
      getMainWindows() {
        return [{ MozXULElement: { insertFTLIfNeeded(f) { insertedFTLs.push(f); } } }];
      },
      Prefs: {
        get(k) {
          return prefStore[k.replace(/^cleanSelection\./, "")];
        },
        set(k, v) {
          prefStore[k.replace(/^cleanSelection\./, "")] = v;
        }
      },
      PreferencePanes: {
        register(opts) {
          registeredPanes.push(opts);
        }
      },
      MenuManager: {
        registerMenu(opts) {
          registeredMenus.push(opts);
        },
        unregisterMenu() {}
      },
      Reader: {
        _dispatchEvent: origDispatch
      }
    };

    const mockServices = {
      scriptloader: {
        loadSubScript(url, targetCtx) {
          const rel = url.replace("jar://test/", "");
          const code = fs.readFileSync(path.join(rootDir, rel), "utf8");
          // Simulate Gecko loadSubScript: targetCtx is on scope chain, while top-level `this` is a distinct object
          const wrapped = `(function() { with (targetCtx) {\n${code}\n} }).call(unrelatedThis);`;
          const unrelatedThis = {};
          vm.runInNewContext(wrapped, { targetCtx, unrelatedThis });
        }
      }
    };

    const bootstrapSandbox = { Zotero: mockZotero, Services: mockServices };
    vm.runInNewContext(bootstrapSrc, bootstrapSandbox);

    await bootstrapSandbox.startup({
      id: "clean-selection@zotero.local",
      version: "1.0.3",
      rootURI: "jar://test/"
    });

    assert.ok(insertedFTLs.includes("clean-selection.ftl"), "Hot-install must inject FTL into open windows");
    assert.strictEqual(registeredPanes.length, 1, "PreferencePane must be registered");
    assert.strictEqual(registeredMenus.length, 1, "Tools menu must be registered");
    assert.strictEqual(registeredMenus[0].menus[0].l10nID, "clean-selection-menu-toggle");
    assert.strictEqual(registeredMenus[0].menus[0].l10nArgs, JSON.stringify({ enabled: "true" }));

    // Verify onShowing refreshes FTL & updates l10nArgs after toggling
    let shownArgs = null;
    const menuItem = registeredMenus[0].menus[0];
    menuItem.onCommand();
    assert.strictEqual(prefStore.enabled, false);
    menuItem.onShowing(null, {
      menuElem: { ownerGlobal: { MozXULElement: { insertFTLIfNeeded(f) { insertedFTLs.push(f); } } } },
      setL10nArgs(a) {
        shownArgs = a;
      }
    });
    assert.strictEqual(shownArgs, JSON.stringify({ enabled: "false" }));
    assert.ok(mockZotero.CleanSelection, "Zotero.CleanSelection must be mounted");

    bootstrapSandbox.shutdown({}, 0);
    assert.strictEqual(mockZotero.Reader._dispatchEvent, origDispatch);
    passed++;
    console.log("PASS: Bootstrap loadSubScript scope (_globalThis), hot-install FTL, and Tools menu lifecycle");
  } catch (err) {
    console.error("FAIL: Bootstrap loadSubScript scope (_globalThis), hot-install FTL, and Tools menu lifecycle");
    console.error(err);
    process.exitCode = 1;
  }

  // ---------------------------------------------------------------------------
  // 12. IEEE Page 1 full copyright block including overlapping "See https://www.ieee.org/..."
  // ---------------------------------------------------------------------------
  runTest("IEEE page 1 full 4-line copyright and rights URL footer are completely stripped across pages", () => {
    const p1 = buildPage(0, [
      { text: "This article investigates the SELC II degradation of SiC MOSFETs during Ta", y: 200, x: 312, fontSize: 10.0 },
      { text: "irradiation and explores the underlying degradation mechanisms.", y: 186, x: 312, fontSize: 10.0, paragraphBreakAfter: true },
      { text: "1557-9646 © 2025 IEEE. All rights reserved, including rights for text and data mining, and training of artificial intelligence", y: 40, x: 75, fontSize: 8.0, charWidth: 3.8 },
      { text: "and similar technologies. Personal use is permitted, but republication/redistribution requires IEEE permission.", y: 31, x: 105, fontSize: 8.0, charWidth: 3.8, paragraphBreakAfter: true },
      { text: "See https://www.ieee.org/publications/rights/index.html for more information.", y: 22, x: 170, fontSize: 8.0, charWidth: 3.6, paragraphBreakAfter: true },
      { text: "Authorized licensed use limited to: Example University Library. Downloaded on December 08,2026 at 02:44:25 UTC from IEEE Xplore. Restrictions apply.", y: 20, x: 33, fontSize: 7.0, fontName: "NimbusSanL-Regu", charWidth: 3.4 }
    ]);
    const p2 = buildPage(1, [
      { text: "CHEN et al.: MICROSTRUCTURE DAMAGE FOR SELC II IN SiC MOSFETs", y: 760, x: 120, fontSize: 7.5, fontName: "NimbusSanL-Regu", isolated: true },
      { text: "Furthermore, TEM observations confirm the microstructure damage responsible for SELC II.", y: 710, x: 50, fontSize: 10.0 }
    ]);

    const res = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1, 1: p2 },
            _selectionRanges: [
              { pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length },
              { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
            ]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(res.changed, true);
    assert.ok(res.cleanedText.includes("explores the underlying degradation mechanisms. Furthermore, TEM observations"));
    assert.ok(!res.cleanedText.includes("1557-9646"));
    assert.ok(!res.cleanedText.includes("Personal use is permitted"));
    assert.ok(!res.cleanedText.includes("https://www.ieee.org/publications/rights/index.html"));
    assert.ok(!res.cleanedText.includes("Authorized licensed use limited to"));
    assert.ok(!res.cleanedText.includes("MICROSTRUCTURE DAMAGE FOR SELC II"));
  });

  // ---------------------------------------------------------------------------
  // 13. IEEE first-page high-zone left-column footnotes + bold Abstract baseline guard
  // ---------------------------------------------------------------------------
  runTest("IEEE first-page high-zone author/grant/DOI footnotes and bold Abstract do not leak or skew baseline", () => {
    const p1 = buildPage(0, [
      // Bold abstract in top region
      { text: "Abstract—Single-event leakage current II degradation in SiC MOSFETs is studied.", y: 600, x: 50, fontSize: 9.0, bold: true },
      { text: "Microstructural observations directly reveal p-n junction damage mechanisms.", y: 588, x: 50, fontSize: 9.0, bold: true, paragraphBreakAfter: true },
      // Regular 10pt body lines in left and right columns (realistic page 1 body density)
      { text: "Silicon carbide MOSFETs have attracted wide attention in aerospace applications", y: 556, x: 50, fontSize: 10.0 },
      { text: "due to their superior breakdown electric field and high thermal conductivity.", y: 542, x: 50, fontSize: 10.0 },
      { text: "However, single-event leakage current under heavy-ion irradiation remains a", y: 528, x: 50, fontSize: 10.0 },
      { text: "critical reliability bottleneck for high-voltage power electronics systems.", y: 514, x: 50, fontSize: 10.0, paragraphBreakAfter: true },
      { text: "During SELC I degradation, IGSS increases identically with IDSS during irradiation.", y: 556, x: 312, fontSize: 10.0 },
      { text: "While during SELC II degradation, IDSS degrades at a much larger rate than IGSS.", y: 542, x: 312, fontSize: 10.0 },
      { text: "Past studies inferred that the drain-source leakage involves the body p-n junction,", y: 528, x: 312, fontSize: 10.0 },
      { text: "whereas microstructural damage had not previously been observed directly.", y: 514, x: 312, fontSize: 10.0, paragraphBreakAfter: true },
      // Left-column footnote block starting around bottomFrac = 0.40
      { text: "Received 21 February 2025; accepted 19 March 2025. Date of publication 1 April 2025.", y: 318, x: 50, fontSize: 8.0 },
      { text: "This work was supported under Grant 2025EXAMPLE001. (Corresponding authors: Alice Wang; Bob Chen.)", y: 306, x: 50, fontSize: 8.0, paragraphBreakAfter: true },
      { text: "Carol Li and David Zhang are with the Department of Microelectronics,", y: 280, x: 50, fontSize: 8.0 },
      { text: "Example Institute of Technology, City 100000, Country.", y: 268, x: 50, fontSize: 8.0, paragraphBreakAfter: true },
      { text: "Alice Wang and Bob Chen are with the Department of Microelectronics, City", y: 245, x: 50, fontSize: 8.0 },
      { text: "100000, Country (e-mail: alice@example.edu; bob@example.edu).", y: 233, x: 50, fontSize: 8.0, paragraphBreakAfter: true },
      { text: "Eve Wu is with Example Power Semiconductor Laboratory,", y: 210, x: 50, fontSize: 8.0 },
      { text: "Example City 412000, Country.", y: 198, x: 50, fontSize: 8.0, paragraphBreakAfter: true },
      { text: "Digital Object Identifier 10.1109/TED.2025.0000001", y: 76, x: 50, fontSize: 8.0, paragraphBreakAfter: true },
      // Right-column continuing body at mid/lower page
      { text: "This article investigates the electrical characteristics of SiC MOSFETs after Ta", y: 160, x: 312, fontSize: 10.0 },
      { text: "irradiation across drain biases from 450 to 600 V.", y: 146, x: 312, fontSize: 10.0 }
    ]);
    const p2 = buildPage(1, [
      { text: "Electrical analyses of SiC p-i-n diodes are also presented for comparison.", y: 710, x: 50, fontSize: 10.0 }
    ]);

    const selStart = p1.chars.findIndex((c) => c.rect[1] < 330);
    const res = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1, 1: p2 },
            _selectionRanges: [
              { pageIndex: 0, anchorOffset: selStart, headOffset: p1.chars.length },
              { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
            ]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(res.changed, true);
    assert.ok(res.cleanedText.includes("This article investigates the electrical characteristics"));
    assert.ok(res.cleanedText.includes("Electrical analyses of SiC p-i-n diodes"));
    assert.ok(!res.cleanedText.includes("Received 21 February 2025"));
    assert.ok(!res.cleanedText.includes("Carol Li and David Zhang"));
    assert.ok(!res.cleanedText.includes("alice@example.edu"));
    assert.ok(!res.cleanedText.includes("Example Power Semiconductor"));
    assert.ok(!res.cleanedText.includes("10.1109/TED.2025.0000001"));
  });

  // ---------------------------------------------------------------------------
  // 14. Ultra-bottom unknown footer, sandwiched footer line, and prose safety guard
  // ---------------------------------------------------------------------------
  runTest("Bottom margin and footer-band rules strip unknown footers while preserving low body lines and prose URLs", () => {
    const p1 = buildPage(0, [
      { text: "First paragraph defines the simulation methodology and boundary conditions.", y: 650, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
      { text: "See https://github.com/example/repo for more information.", y: 400, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
      { text: "Final body line near page bottom remains part of main content cleanly.", y: 70, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
      // Sandwiched small-font line right above a recognized footer block
      { text: "Document ID: AP-2026-9918 Archive Copy.", y: 48, x: 50, fontSize: 7.5, paragraphBreakAfter: true },
      { text: "Printed on 2026-12-08 by Academic Press Archive. All rights reserved.", y: 30, x: 50, fontSize: 7.5 }
    ]);
    const p2 = buildPage(1, [
      { text: "Next page continues with discussion of carrier recombination dynamics.", y: 710, x: 50, fontSize: 9.5 }
    ]);

    const res = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1, 1: p2 },
            _selectionRanges: [
              { pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length },
              { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
            ]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(res.changed, true);
    assert.ok(res.cleanedText.includes("See https://github.com/example/repo for more information."));
    assert.ok(res.cleanedText.includes("Final body line near page bottom remains part of main content cleanly."));
    assert.ok(!res.cleanedText.includes("Document ID: AP-2026-9918"));
    assert.ok(!res.cleanedText.includes("Academic Press Archive"));
  });

  // ---------------------------------------------------------------------------
  // 15. Text fallback strips full IEEE copyright block & rights URL without hurting GitHub URLs
  // ---------------------------------------------------------------------------
  runTest("Text-only fallback strips full IEEE copyright notice and rights URL safely", () => {
    const raw =
      "Source code is at https://github.com/example/repo for reference. 1557-9646 © 2025 IEEE. All rights reserved, including rights for text and data mining, and training of artificial intelligence and similar technologies. Personal use is permitted, but republication/redistribution requires IEEE permission. See https://www.ieee.org/publications/rights/index.html for more information. Authorized licensed use limited to: Example University. Downloaded on Dec 08 from IEEE Xplore. Restrictions apply. Next body sentence continues.";
    const res = Engine.cleanReaderSelection({}, { text: raw }, {});
    assert.strictEqual(res.changed, true);
    assert.ok(res.cleanedText.includes("https://github.com/example/repo"));
    assert.ok(res.cleanedText.includes("Next body sentence continues."));
    assert.ok(!res.cleanedText.includes("1557-9646"));
    assert.ok(!res.cleanedText.includes("ieee.org/publications/rights"));
    assert.ok(!res.cleanedText.includes("Authorized licensed use limited to"));
  });

  // ---------------------------------------------------------------------------
  // 16. Mid-paragraph line starting with "Fig. 1(c)." must NOT truncate body prose
  // ---------------------------------------------------------------------------
  runTest("Mid-paragraph line starting with Fig. 1(c). and Fig. 2 (a) and (b) shows keeps full paragraph", () => {
    const lineSpecs = [
      { text: "In the experiments, self-designed 1200-V 4H-SiC MOS-", y: 310, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "FETs were utilized as devices under test (DUT 1). Fig. 1(a)", y: 298, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "shows the top view of the packaged device, while Fig. 1(b)", y: 286, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "presents the cross-sectional schematic of DUT 1. Additionally,", y: 274, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "the cross-sectional SEM image of DUT 1 is presented in", y: 262, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "Fig. 1(c). A 4-um buffer layer with a doping concentration", y: 250, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "of 1 x 10^17 /cm^3 was introduced into the wafer to enhance", y: 238, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "its tolerance to SEB [18], [19]. The TO-258 packaged DUTs", y: 226, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "were decapsulated before the experiment to minimize energy", y: 214, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "loss before ions reached the die surface. Before irradiation, the", y: 202, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "static electrical characteristics of these DUTs were also tested", y: 190, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "using the Agilent B1505A. Fig. 2 (a) and (b) shows the I-V", y: 178, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "curves for IDSS with reverse drain bias and IGSS with positive", y: 166, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "gate bias of SiC MOSFETs, respectively. During preirradiation", y: 154, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "testing, IDSS and IGSS of DUT 1 remained very low, indicating", y: 142, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "the good quality of these devices.", y: 130, x: 50, fontSize: 9.5, charWidth: 4.5, paragraphBreakAfter: true },
      { text: "Authorized licensed use limited to: Example University Library. Downloaded on December 08 from IEEE Xplore.", y: 24, x: 33, fontSize: 7.0, fontName: "NimbusSanL-Regu", charWidth: 3.4 }
    ];
    const p1 = buildPage(0, lineSpecs);
    const footerStart = p1.chars.findIndex((c) => c.rect[1] < 50);

    // Scenario A: Selecting all 16 body lines + IEEE footer
    const resWithFooter = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1 },
            _selectionRanges: [{ pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length }]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(resWithFooter.changed, true);
    assert.ok(resWithFooter.cleanedText.includes("Fig. 1(c). A 4-um buffer layer"));
    assert.ok(resWithFooter.cleanedText.includes("Fig. 2 (a) and (b) shows the I-V"));
    assert.ok(resWithFooter.cleanedText.includes("the good quality of these devices."));
    assert.ok(!resWithFooter.cleanedText.includes("Authorized licensed use limited to"));

    // Scenario B: Selecting ONLY the 16 body lines (no footer) must return unchanged
    const resBodyOnly = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1 },
            _selectionRanges: [{ pageIndex: 0, anchorOffset: 0, headOffset: footerStart }]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(resBodyOnly.changed, false);

    // Scenario C: Selection starting exactly AT "Fig. 1(c)." down to end + footer
    const fig1cLineStart = p1.chars.find((c) => c.rect[1] === 250).offset;
    const resStartAtFig1c = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1 },
            _selectionRanges: [{ pageIndex: 0, anchorOffset: fig1cLineStart, headOffset: p1.chars.length }]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(resStartAtFig1c.changed, true);
    assert.ok(resStartAtFig1c.cleanedText.includes("Fig. 1(c). A 4-um buffer layer"));
    assert.ok(resStartAtFig1c.cleanedText.includes("the good quality of these devices."));
    assert.ok(!resStartAtFig1c.cleanedText.includes("Authorized licensed use limited to"));
  });

  // ---------------------------------------------------------------------------
  // 17. Wrapped "Fig. 1." / "Table I." mid-sentence references and subfigure prose verbs
  // ---------------------------------------------------------------------------
  runTest("Wrapped Fig. 1. / Table I. mid-sentence references and subfigure verbs are preserved as body", () => {
    const p1 = buildPage(0, [
      { text: "The electrical behavior of the trench structure is illustrated in", y: 400, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "Fig. 1. The drain leakage increases monotonically with voltage.", y: 388, x: 50, fontSize: 9.5, charWidth: 4.5, paragraphBreakAfter: true },
      { text: "All device parameters and test biases are summarized in", y: 360, x: 50, fontSize: 9.5, charWidth: 4.5 },
      { text: "Table I. Meanwhile, the drift doping stays constant at 9e15.", y: 348, x: 50, fontSize: 9.5, charWidth: 4.5, paragraphBreakAfter: true },
      { text: "Fig. 2 (a) and (b) shows the measured I-V characteristics under bias.", y: 320, x: 50, fontSize: 9.5, charWidth: 4.5, paragraphBreakAfter: true },
      { text: "Authorized licensed use limited to: Example University. Restrictions apply.", y: 30, x: 50, fontSize: 7.0, fontName: "NimbusSanL-Regu" }
    ]);
    const res = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1 },
            _selectionRanges: [{ pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length }]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(res.changed, true);
    assert.ok(res.cleanedText.includes("illustrated in Fig. 1. The drain leakage increases"));
    assert.ok(res.cleanedText.includes("summarized in Table I. Meanwhile, the drift doping"));
    assert.ok(res.cleanedText.includes("Fig. 2 (a) and (b) shows the measured I-V"));
    assert.ok(!res.cleanedText.includes("Authorized licensed use limited to"));
  });

  // ---------------------------------------------------------------------------
  // 18. True same-size LaTeX "Figure 1:" and bold-prefix "Fig. 1." captions STILL filtered
  // ---------------------------------------------------------------------------
  runTest("True standalone Figure 1: and bold-prefix Fig. 1. captions are still filtered accurately", () => {
    const p1 = buildPage(0, [
      { text: "Device fabrication steps are introduced at the end of this section.", y: 500, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
      // Isolated LaTeX same-size caption separated by vertical gap
      { text: "Figure 1: Cross-sectional schematic of DUT 1 with buffer layer.", y: 380, x: 50, fontSize: 9.5, paragraphBreakAfter: true },
      // Normal body paragraph resuming below
      { text: "Next, we examine the blocking leakage curves under Ta irradiation.", y: 300, x: 50, fontSize: 9.5, paragraphBreakAfter: true }
    ]);
    // Bold-prefix caption: first 5 chars ("Fig.") bold, remaining text regular
    const boldPrefixLine = makeLineChars("Fig. 1. Schematic view of the double-trench MOSFET cell.", {
      pageIndex: 1,
      y: 620,
      x: 50,
      fontSize: 9.5,
      bold: false,
      paragraphBreakAfter: true
    });
    for (let i = 0; i < 6; i++) {
      boldPrefixLine[i].bold = true;
    }
    const p2 = {
      viewBox: [0, 0, 612, 792],
      chars: [
        ...boldPrefixLine,
        ...makeLineChars("Continuing body text explains why the drain current rises quickly.", {
          pageIndex: 1,
          y: 540,
          x: 50,
          fontSize: 9.5,
          startOffset: boldPrefixLine.length
        })
      ]
    };

    const res = Engine.cleanReaderSelection(
      {
        _internalReader: {
          _primaryView: {
            _pdfPages: { 0: p1, 1: p2 },
            _selectionRanges: [
              { pageIndex: 0, anchorOffset: 0, headOffset: p1.chars.length },
              { pageIndex: 1, anchorOffset: 0, headOffset: p2.chars.length }
            ]
          }
        }
      },
      { text: "raw" },
      {}
    );
    assert.strictEqual(res.changed, true);
    assert.ok(res.cleanedText.includes("Device fabrication steps"));
    assert.ok(res.cleanedText.includes("Next, we examine the blocking leakage curves"));
    assert.ok(res.cleanedText.includes("Continuing body text explains"));
    assert.ok(!res.cleanedText.includes("Figure 1: Cross-sectional schematic"));
    assert.ok(!res.cleanedText.includes("Fig. 1. Schematic view"));
  });

  console.log(`\nTotal passed: ${passed}/18`);
})();
