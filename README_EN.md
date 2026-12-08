# Clean Selection for Zotero

[![Version](https://img.shields.io/badge/version-v1.0.3-blue.svg)](https://github.com/chen123-aa/zotero-clean-selection/releases/latest)
[![Zotero](https://img.shields.io/badge/Zotero-7.0%20--%2011.*-red.svg)](https://www.zotero.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![CI](https://github.com/chen123-aa/zotero-clean-selection/actions/workflows/ci.yml/badge.svg)](https://github.com/chen123-aa/zotero-clean-selection/actions/workflows/ci.yml)

[中文 README](./README.md) | [中文详细使用手册](./docs/USER_GUIDE.md) | [Changelog](./CHANGELOG.md) | [Download Latest (.xpi)](https://github.com/chen123-aa/zotero-clean-selection/releases/latest)

A lightweight **Zotero 7–11** plugin (`Clean Selection`) that automatically strips non-body clutter—running headers, publisher footers/watermarks, figure/table captions, embedded chart labels, table rows, and footnotes—from cross-page or multi-column PDF selections before sending clean prose to translation plugins such as **Translate for Zotero** (`zotero-pdf-translate`).

---

## Key Features

1. **Layout-Aware Non-Body Filtering** (powered by PDF.js font size, font family, bounding-box coordinates, text rotation, and cross-page repetition signals):
   - **Running Headers & Page Numbers**: journal headers (e.g., `IEEE TRANSACTIONS ON ELECTRON DEVICES...`), author running heads, repeated page headers, standalone page numbers.
   - **Footers & Publisher Stamps**: IEEE 4-line copyright notices, overlapping `See https://www.ieee.org/publications/rights/...` links, download watermarks, Elsevier/Springer/Wiley/IOP/CC BY/CNKI stamps.
   - **Figure & Table Captions**: `Fig. X.`, `Figure X:`, `TABLE I` + uppercase titles, and Chinese captions (`图 1`, `表 1`).
   - **Embedded Chart Text**: rotated axis titles, tick numbers, legend entries, and subfigure markers `(a)`, `(b)`.
   - **Tabular Body Blocks**: table cell rows immediately beneath `TABLE` / `表` headers.
   - **Bottom Footnotes & Author/Funding Notes**: `Manuscript received...`, author affiliations, `(e-mail: ...)`, grant lines, and DOI blocks.
2. **Prose Safety Guards**:
   - Distinguishes genuine captions from wrapped mid-paragraph citations such as `...presented in Fig. 1(c). A 4-μm...` or `Fig. 2 (a) and (b) shows...`, preventing false truncation.
   - If you intentionally select **only** a caption or header (nothing left after filtering), the plugin automatically preserves the raw selection untouched.
3. **Hyphenated Word Repair**:
   - Rejoins words split across lines or page breaks (e.g., `postir-` + `radiation` → `postirradiation`).
4. **Non-Intrusive Integration & Inline Badge**:
   - Works alongside `Translate for Zotero` without modifying its source code.
   - Leaves native Zotero highlight/note annotation text untouched by default (configurable in Preferences).
   - Appends a compact status badge at the bottom of the selection popup (`Filtered N items`) with **`[Details]`** and **`[Translate Raw]` / `[Use Cleaned]`** one-click toggles.

---

## Installation

1. Download the latest `zotero-clean-selection-*.xpi` from the [Releases page](https://github.com/chen123-aa/zotero-clean-selection/releases/latest).
2. In Zotero, open **Tools → Plugins** (or **Add-ons**).
3. Click the gear icon → **Install Add-on From File...** and select the downloaded `.xpi`.
4. Works immediately upon installation (compatible with Zotero **7.0 – 11.\***; tested on Zotero 10.0.10).

---

## Configuration

- **Quick Toggle**: **Tools → Clean Selection (ON / Paused)** in Zotero's main menu bar.
- **Preferences**: **Settings → Clean Selection** allows configuring:
  - **Active Scope**: `Smart mode` (default) or `Cross-page only`.
  - Per-category filter toggles (Headers, Footers, Captions, Figure Text, Tables, Footnotes, Hyphen Repair, Popup Badge, Clean Native Annotations, Debug Logging).
  - **Custom Exclusion Regexes** (one case-insensitive regex per line).

---

## Development & Testing

```sh
# Syntax check
node --check bootstrap.js chrome/content/scripts/filter-engine.js chrome/content/scripts/reader-hook.js chrome/content/preferences.js tests/filter-engine.test.js

# Run all 18 automated tests
node tests/filter-engine.test.js

# Build .xpi archive
sh build.sh
```

## License

Released under the [MIT License](./LICENSE).
