(function (globalScope) {
  "use strict";

  const DEFAULT_PREFS = {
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

  const CATEGORY_LABELS = {
    header: "页眉",
    footer: "页脚/水印",
    caption: "图注/表题",
    figure_text: "图表内文字",
    table: "表格内容",
    footnote: "脚注/基金信息",
    custom: "自定义规则"
  };

  const DASH_RE = /^[-‐‑‒–—]$/;
  const CJK_END_RE = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]$/;
  const CJK_START_RE = /^[\u4e00-\u9fff]/;

  const STRONG_CAPTION_RE =
    /^(?:Figs?\.|Figure|Table|TABLE|Scheme|Algorithm|Plate|Chart|Box)\s*[S]?(?:\d+[a-zA-Z]?(?:[.\-]\d+)*|[IVXLC]+)\s*(?:\([a-zA-Z0-9–-]+\)\s*)?[.:–—-](?:\s|$)|^(?:TABLE|Table)\s+[IVXLC\d]+\s*$|^(?:图|表)\s*[S]?\d+(?:[.\-]\d+)*(?:\s*\([a-zA-Z0-9–-]+\))?\s*[：:.\-](?:\s|$)/i;

  const WEAK_CAPTION_RE =
    /^(?:Fig\.?|Figure|Table|TABLE|图|表)\s*[S]?(?:\d+(?:[.\-]\d+)*|[IVXLC]+)\b/i;

  const PROSE_VERB_AFTER_REF_RE =
    /^(?:Figs?\.?|Figure|Table|TABLE|图|表)\s*[S]?(?:\d+(?:[.\-]\d+)*|[IVXLC]+)(?:(?:\s*(?:and|&|–|-|to)\s*[S]?(?:\d+(?:[.\-]\d+)*|[IVXLC]+))|(?:\s*\([a-zA-Z0-9–-]+\)(?:\s*(?:,|and|&|–|-|to)\s*\([a-zA-Z0-9–-]+\))*))?\s*(?:shows|show|illustrates|illustrate|presents|present|depicts|depict|compares|compare|summarizes|summarize|lists|list|indicates|indicate|demonstrates|demonstrate|plots|plot|displays|display|gives|give|provides|provide|reports|report|reveals|reveal|confirms|confirm|represents|represent|highlights|highlight|is|are|was|were|can|may|will|has|have|in|and|or|to|of|with|that|which|所示|表明|显示|给出|给出了|列出|列出了|对比|反映|中|的|为|是)\b/i;

  const SUBFIG_PERIOD_REF_RE =
    /^(?:Figs?\.|Figure|Table|TABLE)\s*[S]?(?:\d+[a-zA-Z]?(?:[.\-]\d+)*|[IVXLC]+)\s*\([a-zA-Z0-9–-]+\)\.(?:\s|$)/i;

  const SENTENCE_END_RE = /[.?!。？！:：;；]["”’)\]]*$/;

  const FOOTER_STAMP_RE =
    /(?:Authorized licensed use limited to|Downloaded (?:on|from)\s+.+\s+(?:UTC|GMT|from\s+(?:IEEE|ScienceDirect|Springer|Wiley|ACM|JSTOR))|Restrictions apply\.?|©\s*\d{4}\s*(?:IEEE|Elsevier|Springer|Wiley|ACM|MDPI|IOP|The Author)|^\d{4}-\d{3}[\dX]\s*(?:©|\(c\)|\/)\s*(?:\$?\d+(?:\.\d+)?\s*)?(?:©\s*)?\d{4}|Copyright\s*©?\s*\d{4}|All rights reserved|including rights for text and data mining|training of artificial intelligence|Personal use is permitted|republication\/redistribution requires|See\s+https?:\/\/[^\s]*(?:ieee\.org|rights|permissions|copyright|creativecommons\.org)[^\s]*(?:\s+for\s+more\s+information\.?)?|^See\s+https?:\/\/\S+\s+for\s+more\s+information\.?$|Published by\s+(?:Elsevier|IOP|Springer|AIP|APS|IEEE|Wiley|Oxford|Cambridge)|This (?:is an open access article|article is licensed under|work is licensed under)|CC BY(?:-NC)?(?:-ND)?(?:-SA)?\s*\d\.\d|This content downloaded from|Request permissions from|Permission to make digital or hard copies|ISSN\s*\d{4}-\d{3}[\dX]|^https?:\/\/doi\.org\/10\.\d{4,9}\/\S+$|Digital Object Identifier\s+10\.|Preprint submitted to|Creative Commons Attribution|中国知网|CNKI|万方数据|维普资讯|版权所有)/i;

  const HEADER_PATTERN_RE =
    /(?:IEEE\s+TRANSACTIONS\s+ON|IEEE\s+ELECTRON\s+DEVICE|IEEE\s+ACCESS|JOURNAL\s+OF|PROC\.\s+IEEE|VOL\.\s*\d+,\s*NO\.\s*\d+|\bET\s+AL\.:|\bpp\.\s*\d+[–-]\d+\b)/i;

  const STANDALONE_PAGE_NUM_RE =
    /^(?:(?:page|p\.?)\s*)?\d{1,4}$|^[-–—]\s*\d{1,4}\s*[-–—]$|^\d{1,4}\s*\/\s*\d{1,4}$|^第\s*\d+\s*页$/i;

  const FOOTNOTE_START_RE =
    /^(?:Manuscript received|Received\s+\d{1,2}\s+\w+\s+\d{4}|Received\s+\w+\s+\d{1,2},\s+\d{4}|Accepted\s+\d|Published\s+(?:online\s+)?\d|Date of publication|Date of current version|This (?:work|research|study) was supported|Supported by|Funding:|Corresponding author|Electronic mail:|E-?mail:|The authors are with|Digital Object Identifier|DOI:\s*10\.|The review of this article was arranged by|Associate Editor|Recommended for publication by|Color versions of|[\*†‡§]\s*[A-Z\u4e00-\u9fff]|收稿日期|修回日期|网络首发|基金项目|作者简介|通信作者|通讯作者|中图分类号|文献标志码|文章编号)/i;

  const FOOTNOTE_CUE_RE =
    /\b(?:is|are)\s+with\s+the\b|\(e-?mail:\s*[^)]+@[^)]+\)|\(Corresponding authors?:|\bDigital Object Identifier\s+10\.\d{4,9}\/|\bThe review of this article was arranged by\b|\bunder Grant\s+[A-Z0-9-]+/i;

  const NUMBERED_FOOTNOTE_RE =
    /^(?:\d{1,2}|[¹²³⁴⁵⁶⁷⁸⁹])\s+[A-Z\u4e00-\u9fff]/;

  const SUBFIGURE_LABEL_RE =
    /^\([a-zA-Z0-9](?:\s*[–-]\s*[a-zA-Z0-9])?\)$/;

  function mergePrefs(prefs) {
    return Object.assign({}, DEFAULT_PREFS, prefs || {});
  }

  function median(values) {
    if (!values || !values.length) {
      return 0;
    }
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function unionRect(r1, r2) {
    if (!r1) {
      return r2 ? r2.slice() : [0, 0, 0, 0];
    }
    if (!r2) {
      return r1.slice();
    }
    return [
      Math.min(r1[0], r2[0]),
      Math.min(r1[1], r2[1]),
      Math.max(r1[2], r2[2]),
      Math.max(r1[3], r2[3])
    ];
  }

  function intersectRects(r1, r2) {
    if (!r1 || !r2) {
      return false;
    }
    return !(r2[0] > r1[2] || r2[2] < r1[0] || r2[1] > r1[3] || r2[3] < r1[1]);
  }

  function horizontalOverlapRatio(r1, r2) {
    const overlap = Math.max(0, Math.min(r1[2], r2[2]) - Math.max(r1[0], r2[0]));
    const minWidth = Math.max(1, Math.min(r1[2] - r1[0], r2[2] - r2[0]));
    return overlap / minWidth;
  }

  function normalizeFontFamily(fontName) {
    if (!fontName || typeof fontName !== "string") {
      return "unknown";
    }
    let name = fontName.replace(/^[A-Z]{6}\+/, "");
    name = name.replace(
      /(?:[-,](?:Bold|Italic|Oblique|Regular|Roman|Medium|Light|Semibold|Demi|Heavy|Black|Thin|Book|Condensed|Narrow|MT|PSMT|PS|Std|Pro|Regu|Ital|Med|Bd|It))+$/i,
      ""
    );
    name = name.replace(/(?:PSMT|MT|PS)$/i, "");
    return name.toLowerCase() || "unknown";
  }

  function normalizeMarginFingerprint(text) {
    return (text || "")
      .trim()
      .toLowerCase()
      .replace(/\d+/g, "#")
      .replace(/\s+/g, " ");
  }

  function compileCustomRegexes(raw) {
    if (!raw || typeof raw !== "string") {
      return [];
    }
    const list = [];
    for (const line of raw.split(/\r?\n/)) {
      const pattern = line.trim();
      if (!pattern) {
        continue;
      }
      try {
        list.push(new RegExp(pattern, "i"));
      } catch (_err) {
        // Ignore malformed user regexes safely.
      }
    }
    return list;
  }

  function buildTextAndMetaFromChars(chars) {
    const parts = [];
    let lastNonIgnorable = null;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (typeof ch.offset !== "number" && typeof ch._pageOffset !== "number") {
        ch._pageOffset = i;
      }
      if (!ch.ignorable) {
        if (ch.c === " ") {
          if (parts.length && parts[parts.length - 1] !== " ") {
            parts.push(" ");
          }
        } else {
          parts.push(ch.c);
          lastNonIgnorable = ch;
          if (ch.spaceAfter || ch.lineBreakAfter) {
            parts.push(" ");
          }
        }
      }
      if (!ch.ignorable && ch.paragraphBreakAfter && parts[parts.length - 1] !== " ") {
        parts.push(" ");
      }
    }
    const lastChar = chars[chars.length - 1];
    const endsWithIgnorableHyphen = Boolean(
      lastChar &&
        lastChar.ignorable &&
        lastChar.lineBreakAfter &&
        DASH_RE.test(lastChar.c)
    );
    return {
      text: parts.join("").trim(),
      endsWithIgnorableHyphen,
      lastVisibleChar: lastNonIgnorable ? lastNonIgnorable.c : ""
    };
  }

  function computeLineStats(chars, viewBox, sliceStart, sliceEnd, isPartialSlice) {
    const [vx1, vy1, vx2, vy2] = viewBox || [0, 0, 612, 792];
    const pageWidth = Math.max(1, vx2 - vx1);
    const pageHeight = Math.max(1, vy2 - vy1);

    let fullChars = chars;
    let sliceChars = chars;
    if (typeof sliceStart === "number" && typeof sliceEnd === "number") {
      sliceChars = chars.filter((c, idx) => {
        const off = typeof c.offset === "number" ? c.offset : (typeof c._pageOffset === "number" ? c._pageOffset : idx);
        return off >= sliceStart && off < sliceEnd;
      });
    }
    if (!sliceChars.length) {
      return null;
    }

    let rect = null;
    const fontSizes = [];
    const familyCounts = new Map();
    let boldCount = 0;
    let italicCount = 0;
    let diagonalCount = 0;
    let isolatedCount = 0;

    for (const c of sliceChars) {
      rect = unionRect(rect, c.rect);
      if (typeof c.fontSize === "number" && c.fontSize > 0) {
        fontSizes.push(c.fontSize);
      }
      const fam = normalizeFontFamily(c.fontName);
      familyCounts.set(fam, (familyCounts.get(fam) || 0) + 1);
      if (c.bold) boldCount++;
      if (c.italic) italicCount++;
      if (c.diagonal) diagonalCount++;
      if (c.isolated) isolatedCount++;
    }

    let fullRect = null;
    for (const c of fullChars) {
      fullRect = unionRect(fullRect, c.rect);
    }

    let domFamily = "unknown";
    let domCount = -1;
    for (const [fam, cnt] of familyCounts.entries()) {
      if (cnt > domCount) {
        domCount = cnt;
        domFamily = fam;
      }
    }

    const built = buildTextAndMetaFromChars(sliceChars);
    if (!built.text) {
      return null;
    }

    const yCenter = (rect[1] + rect[3]) / 2;
    const topFrac = (vy2 - yCenter) / pageHeight;
    const bottomFrac = (yCenter - vy1) / pageHeight;
    const widthFrac = (rect[2] - rect[0]) / pageWidth;
    const fullWidthFrac = (fullRect[2] - fullRect[0]) / pageWidth;
    const first = fullChars[0];
    const last = fullChars[fullChars.length - 1];

    return {
      text: built.text,
      endsWithIgnorableHyphen: built.endsWithIgnorableHyphen,
      rect,
      fullRect,
      topFrac,
      bottomFrac,
      widthFrac,
      fullWidthFrac,
      medianFontSize: median(fontSizes) || 10,
      fontFamily: domFamily,
      boldRatio: boldCount / sliceChars.length,
      italicRatio: italicCount / sliceChars.length,
      rotation: sliceChars[0].rotation || 0,
      diagonalRatio: diagonalCount / sliceChars.length,
      isolatedRatio: isolatedCount / sliceChars.length,
      charCount: sliceChars.length,
      startOffset: typeof first.offset === "number" ? first.offset : (typeof first._pageOffset === "number" ? first._pageOffset : 0),
      endOffset: (typeof last.offset === "number" ? last.offset : (typeof last._pageOffset === "number" ? last._pageOffset : chars.length - 1)) + 1,
      paragraphBreakAfter: Boolean(last.paragraphBreakAfter),
      isPartialSlice: Boolean(isPartialSlice && sliceChars.length < fullChars.length)
    };
  }

  function buildLinesFromChars(chars, viewBox) {
    if (!chars || !chars.length) {
      return [];
    }
    const groups = [];
    let current = [];

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (typeof ch.offset !== "number" && typeof ch._pageOffset !== "number") {
        ch._pageOffset = i;
      }
      if (current.length) {
        const prev = current[current.length - 1];
        const prevRot = prev.rotation || 0;
        const currRot = ch.rotation || 0;
        const fs = Math.max(prev.fontSize || 10, ch.fontSize || 10, 4);
        const prevY = (prev.rect[1] + prev.rect[3]) / 2;
        const currY = (ch.rect[1] + ch.rect[3]) / 2;
        const prevX = (prev.rect[0] + prev.rect[2]) / 2;
        const currX = (ch.rect[0] + ch.rect[2]) / 2;
        const rotChanged = Math.abs(prevRot - currRot) > 1;
        const bigJump =
          prevRot === 0 && currRot === 0
            ? Math.abs(currY - prevY) > 1.8 * fs
            : Math.abs(currX - prevX) > 1.8 * fs && Math.abs(currY - prevY) > 1.8 * fs;
        if (rotChanged || bigJump) {
          groups.push(current);
          current = [];
        }
      }
      current.push(ch);
      if (ch.lineBreakAfter) {
        groups.push(current);
        current = [];
      }
    }
    if (current.length) {
      groups.push(current);
    }

    const lines = [];
    for (const grp of groups) {
      const line = computeLineStats(grp, viewBox);
      if (line) {
        line._rawChars = grp;
        lines.push(line);
      }
    }
    return lines;
  }

  function buildPageProfile(pageData, neighborPages) {
    const viewBox = (pageData && pageData.viewBox) || [0, 0, 612, 792];
    const pageWidth = Math.max(1, viewBox[2] - viewBox[0]);
    const pageHeight = Math.max(1, viewBox[3] - viewBox[1]);
    const lines = buildLinesFromChars((pageData && pageData.chars) || [], viewBox);

    // Body font size: prefer core body band (0.12..0.80) so bottom footnotes never skew baseline
    let candidates = lines.filter(
      (l) =>
        l.rotation === 0 &&
        l.diagonalRatio < 0.3 &&
        l.topFrac > 0.12 &&
        l.topFrac < 0.80 &&
        l.charCount >= 18
    );
    if (!candidates.length) {
      candidates = lines.filter(
        (l) =>
          l.rotation === 0 &&
          l.diagonalRatio < 0.3 &&
          l.topFrac > 0.08 &&
          l.topFrac < 0.92 &&
          l.charCount >= 18
      );
    }
    if (!candidates.length) {
      candidates = lines.filter((l) => l.rotation === 0 && l.charCount >= 5);
    }
    if (!candidates.length) {
      candidates = lines;
    }

    const nonBoldCandidates = candidates.filter((l) => l.boldRatio < 0.5);
    const baselinePool = nonBoldCandidates.length ? nonBoldCandidates : candidates;

    const sizeWeights = new Map();
    for (const l of baselinePool) {
      const bin = Math.round(l.medianFontSize * 4) / 4;
      sizeWeights.set(bin, (sizeWeights.get(bin) || 0) + l.charCount);
    }
    let bodyFontSize = 10;
    let bestWeight = -1;
    for (const [bin, weight] of sizeWeights.entries()) {
      if (weight > bestWeight) {
        bestWeight = weight;
        bodyFontSize = bin;
      }
    }

    const famWeights = new Map();
    const bodySizedLines = [];
    for (const l of candidates) {
      if (Math.abs(l.medianFontSize - bodyFontSize) <= 0.6) {
        famWeights.set(l.fontFamily, (famWeights.get(l.fontFamily) || 0) + l.charCount);
        bodySizedLines.push(l);
      }
    }
    let bodyFontFamily = "unknown";
    let bestFamWeight = -1;
    for (const [fam, w] of famWeights.entries()) {
      if (w > bestFamWeight) {
        bestFamWeight = w;
        bodyFontFamily = fam;
      }
    }

    const widthFracs = bodySizedLines
      .filter((l) => l.charCount >= 20)
      .map((l) => l.widthFrac)
      .sort((a, b) => a - b);
    const bodyColWidthFrac = widthFracs.length
      ? widthFracs[Math.floor(widthFracs.length * 0.7)]
      : 0.45;
    const bodyColWidth = bodyColWidthFrac * pageWidth;

    const heights = bodySizedLines.map((l) => l.rect[3] - l.rect[1]).filter((h) => h > 0);
    const bodyLineHeight = median(heights) || bodyFontSize || 10;

    const gaps = [];
    for (let i = 1; i < bodySizedLines.length; i++) {
      const p = bodySizedLines[i - 1];
      const c = bodySizedLines[i];
      if (horizontalOverlapRatio(p.rect, c.rect) > 0.3) {
        const g = p.rect[1] - c.rect[3];
        if (g >= -2 && g < bodyLineHeight * 2.2) {
          gaps.push(Math.max(0, g));
        }
      }
    }
    const bodyLineSpacing = gaps.length ? median(gaps) : bodyLineHeight * 0.35;

    // Neighbor repeated header / footer fingerprints
    const topFingerprints = new Set();
    const bottomFingerprints = new Set();
    if (Array.isArray(neighborPages)) {
      for (const np of neighborPages) {
        if (!np || !np.chars) continue;
        const nViewBox = np.viewBox || viewBox;
        const nLines = buildLinesFromChars(np.chars, nViewBox);
        for (const nl of nLines) {
          const fp = normalizeMarginFingerprint(nl.text);
          if (fp.length < 3) continue;
          if (nl.topFrac < 0.11) topFingerprints.add(fp);
          if (nl.bottomFrac < 0.11) bottomFingerprints.add(fp);
        }
      }
    }

    return {
      viewBox,
      pageWidth,
      pageHeight,
      lines,
      bodyFontSize,
      bodyFontFamily,
      bodyColWidthFrac,
      bodyColWidth,
      bodyLineHeight,
      bodyLineSpacing,
      topFingerprints,
      bottomFingerprints
    };
  }

  function extractSelectedLines(reader, annotation) {
    const internal = reader && (reader._internalReader || reader);
    const view = internal && (internal._primaryView || internal._secondaryView);
    const pdfPages = view && view._pdfPages;
    if (!pdfPages) {
      return null;
    }

    let ranges = Array.isArray(view._selectionRanges)
      ? view._selectionRanges.filter((r) => r && !r.collapsed)
      : [];
    ranges = ranges.slice().sort((a, b) => a.pageIndex - b.pageIndex).slice(0, 2);

    const hasOffsets =
      ranges.length > 0 &&
      ranges.every(
        (r) =>
          typeof r.anchorOffset === "number" &&
          typeof r.headOffset === "number" &&
          pdfPages[r.pageIndex] &&
          Array.isArray(pdfPages[r.pageIndex].chars)
      );

    const selectedPages = [];
    if (hasOffsets) {
      for (const range of ranges) {
        const pageIndex = range.pageIndex;
        const pageData = pdfPages[pageIndex];
        const selStart = Math.min(range.anchorOffset, range.headOffset);
        const selEnd = Math.max(range.anchorOffset, range.headOffset);
        if (selEnd <= selStart) continue;

        const neighbors = [];
        for (const delta of [-2, -1, 1, 2]) {
          if (pdfPages[pageIndex + delta]) {
            neighbors.push(pdfPages[pageIndex + delta]);
          }
        }
        const profile = buildPageProfile(pageData, neighbors);
        const selectedLines = [];
        for (let li = 0; li < profile.lines.length; li++) {
          const line = profile.lines[li];
          const prevPageLine = li > 0 ? profile.lines[li - 1] : null;
          const chars = line._rawChars;
          const lineStart = line.startOffset;
          const lineEnd = line.endOffset;
          if (lineEnd <= selStart || lineStart >= selEnd) {
            continue;
          }
          const isPartial = selStart > lineStart || selEnd < lineEnd;
          if (!isPartial) {
            line._prevPageLine = prevPageLine;
            selectedLines.push(line);
          } else {
            const sliceChars = chars.filter((c, idx) => {
              const off =
                typeof c.offset === "number"
                  ? c.offset
                  : typeof c._pageOffset === "number"
                    ? c._pageOffset
                    : idx;
              return off >= selStart && off < selEnd;
            });
            const slicedLine = computeLineStats(
              chars,
              profile.viewBox,
              selStart,
              selEnd,
              true
            );
            if (slicedLine) {
              slicedLine._rawChars = sliceChars;
              slicedLine._prevPageLine = prevPageLine;
              selectedLines.push(slicedLine);
            }
          }
        }
        if (selectedLines.length) {
          selectedPages.push({ pageIndex, lines: selectedLines, profile });
        }
      }
    } else if (annotation && annotation.position && pdfPages[annotation.position.pageIndex]) {
      // Fallback: match annotation rects against _pdfPages chars
      const pagesToCheck = [
        { pageIndex: annotation.position.pageIndex, rects: annotation.position.rects || [] }
      ];
      if (
        Array.isArray(annotation.position.nextPageRects) &&
        annotation.position.nextPageRects.length
      ) {
        pagesToCheck.push({
          pageIndex: annotation.position.pageIndex + 1,
          rects: annotation.position.nextPageRects
        });
      }
      for (const item of pagesToCheck) {
        const pageData = pdfPages[item.pageIndex];
        if (!pageData || !Array.isArray(pageData.chars) || !item.rects.length) continue;
        const neighbors = [];
        for (const delta of [-2, -1, 1, 2]) {
          if (pdfPages[item.pageIndex + delta]) {
            neighbors.push(pdfPages[item.pageIndex + delta]);
          }
        }
        const profile = buildPageProfile(pageData, neighbors);
        const selectedLines = [];
        for (let li = 0; li < profile.lines.length; li++) {
          const line = profile.lines[li];
          const prevPageLine = li > 0 ? profile.lines[li - 1] : null;
          const chars = line._rawChars.filter((c) => {
            const cx = (c.rect[0] + c.rect[2]) / 2;
            const cy = (c.rect[1] + c.rect[3]) / 2;
            return item.rects.some(
              (r) => cx >= r[0] - 1 && cx <= r[2] + 1 && cy >= r[1] - 1 && cy <= r[3] + 1
            );
          });
          if (!chars.length) continue;
          const sliced = computeLineStats(
            chars,
            profile.viewBox,
            undefined,
            undefined,
            chars.length < line._rawChars.length
          );
          if (sliced) {
            if (chars.length === line._rawChars.length) {
              sliced.paragraphBreakAfter = line.paragraphBreakAfter;
            }
            sliced._rawChars = chars;
            sliced._prevPageLine = prevPageLine;
            selectedLines.push(sliced);
          }
        }
        if (selectedLines.length) {
          selectedPages.push({ pageIndex: item.pageIndex, lines: selectedLines, profile });
        }
      }
    } else {
      return null;
    }

    if (!selectedPages.length) {
      return null;
    }
    return {
      isCrossPage: selectedPages.length > 1,
      pages: selectedPages
    };
  }

  function joinLinePair(prevText, nextText, prevEndsWithIgnorableHyphen, repairHyphens) {
    if (!prevText) return nextText;
    if (!nextText) return prevText;

    if (repairHyphens) {
      if (prevEndsWithIgnorableHyphen && /^[A-Za-z]/.test(nextText)) {
        return prevText + nextText;
      }
      if (/([A-Za-z]{2,})[-‐‑]$/.test(prevText) && /^[a-z]/.test(nextText)) {
        return prevText.replace(/[-‐‑]$/, "") + nextText;
      }
    }

    if (CJK_END_RE.test(prevText) && CJK_START_RE.test(nextText)) {
      return prevText + nextText;
    }
    return prevText + " " + nextText;
  }

  function joinLinesArray(lines, repairHyphens) {
    let acc = "";
    let prevHyphen = false;
    for (const line of lines) {
      acc = joinLinePair(acc, line.text, prevHyphen, repairHyphens);
      prevHyphen = line.endsWithIgnorableHyphen;
    }
    return acc.trim();
  }

  function hasBoldCaptionPrefix(line) {
    if (!line || !Array.isArray(line._rawChars) || !line._rawChars.length) {
      return false;
    }
    let checked = 0;
    let bolded = 0;
    for (let i = 0; i < line._rawChars.length && checked < 6; i++) {
      const ch = line._rawChars[i];
      if (!ch || !ch.c || /\s/.test(ch.c)) continue;
      checked++;
      if (ch.bold) bolded++;
    }
    return checked >= 3 && bolded / checked >= 0.6;
  }

  function isMidParagraphContinuation(prev, curr, profile) {
    if (!prev || !curr) return false;
    if (
      prev.rotation !== 0 ||
      curr.rotation !== 0 ||
      prev.diagonalRatio > 0.3 ||
      curr.diagonalRatio > 0.3
    ) {
      return false;
    }
    if (
      Math.abs(curr.medianFontSize - prev.medianFontSize) >= 0.5 ||
      curr.fontFamily !== prev.fontFamily
    ) {
      return false;
    }
    if (horizontalOverlapRatio(prev.rect, curr.rect) <= 0.2) {
      return false;
    }
    if (Math.abs(curr.rect[0] - prev.rect[0]) > 0.08 * profile.pageWidth) {
      return false;
    }
    if (curr.rect[3] > prev.rect[1] + 0.6 * profile.bodyLineHeight) {
      return false;
    }
    const vGap = prev.rect[1] - curr.rect[3];
    const gapThreshold = Math.max(
      1.6 * profile.bodyLineSpacing,
      0.75 * profile.bodyLineHeight,
      4
    );
    if (vGap > gapThreshold) {
      return false;
    }

    const prevText = (prev.text || "").trim();
    const unfinishedSentence =
      !SENTENCE_END_RE.test(prevText) &&
      (!prev.paragraphBreakAfter || prev.widthFrac >= 0.7 * profile.bodyColWidthFrac);
    const sameBodyContinuum =
      !prev.paragraphBreakAfter &&
      Math.abs(curr.medianFontSize - profile.bodyFontSize) <= 0.5 &&
      curr.fontFamily === profile.bodyFontFamily &&
      curr.boldRatio < 0.25 &&
      !hasBoldCaptionPrefix(curr);

    return unfinishedSentence || sameBodyContinuum;
  }

  function isExplicitBlockStarter(line, profile, prevLine) {
    const t = line.text.trim();
    if (STRONG_CAPTION_RE.test(t)) {
      if (!(prevLine && isMidParagraphContinuation(prevLine, line, profile))) {
        return true;
      }
    }
    if (FOOTER_STAMP_RE.test(t) && line.bottomFrac < 0.2) return true;
    if (
      line.bottomFrac < 0.075 &&
      (line.medianFontSize <= profile.bodyFontSize - 0.75 ||
        line.fontFamily !== profile.bodyFontFamily)
    ) {
      return true;
    }
    if (
      FOOTNOTE_START_RE.test(t) &&
      line.bottomFrac < 0.48 &&
      (line.medianFontSize <= profile.bodyFontSize - 0.5 || line.bottomFrac < 0.25)
    ) {
      return true;
    }
    if (
      FOOTNOTE_CUE_RE.test(t) &&
      line.bottomFrac < 0.48 &&
      line.medianFontSize <= profile.bodyFontSize - 0.75
    ) {
      return true;
    }
    if (
      line.topFrac < 0.095 &&
      (line.isolatedRatio >= 0.5 ||
        STANDALONE_PAGE_NUM_RE.test(t) ||
        HEADER_PATTERN_RE.test(t) ||
        profile.topFingerprints.has(normalizeMarginFingerprint(t)))
    ) {
      return true;
    }
    if (
      line.bottomFrac < 0.1 &&
      (line.isolatedRatio >= 0.5 ||
        STANDALONE_PAGE_NUM_RE.test(t) ||
        profile.bottomFingerprints.has(normalizeMarginFingerprint(t)))
    ) {
      return true;
    }
    return false;
  }

  function shouldSplitLines(prev, curr, profile) {
    const midParaContinue = isMidParagraphContinuation(prev, curr, profile);
    if (prev.paragraphBreakAfter) {
      if (!(midParaContinue && STRONG_CAPTION_RE.test(curr.text.trim()))) {
        return true;
      }
    }
    if (Math.abs(prev.rotation - curr.rotation) > 1) return true;
    if ((prev.diagonalRatio > 0.3) !== (curr.diagonalRatio > 0.3)) return true;
    if (isExplicitBlockStarter(curr, profile, prev)) return true;

    if (prev.rotation === 0 && curr.rotation === 0) {
      // Moving upward significantly indicates jumping to the top of the next column
      if (curr.rect[3] > prev.rect[1] + 0.6 * profile.bodyLineHeight) {
        return true;
      }
      // Disjoint horizontal regions (e.g., side-by-side table columns or scattered figure labels)
      if (curr.rect[2] < prev.rect[0] - 8 || prev.rect[2] < curr.rect[0] - 8) {
        return true;
      }
      // Large left-edge jump (beyond normal first-line paragraph indent)
      const leftDiff = Math.abs(curr.rect[0] - prev.rect[0]);
      if (
        leftDiff > 0.18 * profile.pageWidth &&
        !curr.isPartialSlice &&
        !prev.isPartialSlice
      ) {
        return true;
      }
      // Vertical gap larger than typical inter-line spacing
      const vGap = prev.rect[1] - curr.rect[3];
      const gapThreshold = Math.max(
        1.6 * profile.bodyLineSpacing,
        0.75 * profile.bodyLineHeight,
        4
      );
      if (vGap > gapThreshold) {
        return true;
      }
    }

    if (Math.abs(curr.medianFontSize - prev.medianFontSize) >= 0.75) {
      return true;
    }
    if (
      curr.fontFamily !== prev.fontFamily &&
      (Math.abs(curr.medianFontSize - profile.bodyFontSize) > 0.4 ||
        Math.abs(prev.medianFontSize - profile.bodyFontSize) > 0.4 ||
        curr.widthFrac < 0.55 * profile.bodyColWidthFrac ||
        prev.widthFrac < 0.55 * profile.bodyColWidthFrac)
    ) {
      return true;
    }

    return false;
  }

  function buildBlockObject(lines, profile, pageIndex, repairHyphens) {
    let rect = null;
    let totalChars = 0;
    let weightedFontSize = 0;
    let isolatedSum = 0;
    let diagonalSum = 0;
    const famCounts = new Map();

    for (const l of lines) {
      rect = unionRect(rect, l.rect);
      totalChars += l.charCount;
      weightedFontSize += l.medianFontSize * l.charCount;
      isolatedSum += l.isolatedRatio * l.charCount;
      diagonalSum += l.diagonalRatio * l.charCount;
      famCounts.set(l.fontFamily, (famCounts.get(l.fontFamily) || 0) + l.charCount);
    }

    let domFamily = "unknown";
    let domCount = -1;
    for (const [fam, cnt] of famCounts.entries()) {
      if (cnt > domCount) {
        domCount = cnt;
        domFamily = fam;
      }
    }

    const text = joinLinesArray(lines, repairHyphens);
    const [, vy1, , vy2] = profile.viewBox;
    const pageHeight = profile.pageHeight;
    const yCenter = (rect[1] + rect[3]) / 2;
    const topFrac = (vy2 - yCenter) / pageHeight;
    const bottomFrac = (yCenter - vy1) / pageHeight;
    const widthFrac = (rect[2] - rect[0]) / profile.pageWidth;
    const medianFontSize = totalChars ? weightedFontSize / totalChars : profile.bodyFontSize;
    const endsWithIgnorableHyphen = Boolean(lines[lines.length - 1].endsWithIgnorableHyphen);

    return {
      pageIndex,
      lines,
      text,
      rect,
      topFrac,
      bottomFrac,
      widthFrac,
      medianFontSize,
      fontFamily: domFamily,
      rotation: lines[0].rotation || 0,
      diagonalRatio: totalChars ? diagonalSum / totalChars : 0,
      isolatedRatio: totalChars ? isolatedSum / totalChars : 0,
      endsWithIgnorableHyphen,
      hasPartialBodyEdge: lines.some(
        (l) =>
          l.isPartialSlice &&
          Math.abs(l.medianFontSize - profile.bodyFontSize) <= 0.75 &&
          l.fontFamily === profile.bodyFontFamily
      ),
      isBodyTypography:
        lines[0].rotation === 0 &&
        (totalChars ? diagonalSum / totalChars : 0) < 0.3 &&
        Math.abs(medianFontSize - profile.bodyFontSize) <= 0.75 &&
        domFamily === profile.bodyFontFamily,
      category: "body",
      reason: ""
    };
  }

  function groupLinesIntoBlocks(lines, profile, pageIndex, repairHyphens) {
    if (!lines.length) return [];
    const groups = [];
    let current = [lines[0]];
    for (let i = 1; i < lines.length; i++) {
      const prev = lines[i - 1];
      const curr = lines[i];
      if (shouldSplitLines(prev, curr, profile)) {
        groups.push(current);
        current = [curr];
      } else {
        current.push(curr);
      }
    }
    if (current.length) {
      groups.push(current);
    }
    return groups.map((g) => buildBlockObject(g, profile, pageIndex, repairHyphens));
  }

  function isNumericOrLabelDensityHigh(text) {
    const trimmed = text.trim();
    if (!trimmed) return true;
    const tokens = trimmed.split(/\s+/);
    const alphaWords = tokens.filter((t) => /^[A-Za-z\u4e00-\u9fff]{3,}$/.test(t.replace(/[.,:;()]/g, "")));
    const numericOrSymbolTokens = tokens.filter((t) =>
      /^[\d.+\-−–*/=×^%()\[\],<>≤≥]+$/.test(t) || /^\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?$/.test(t)
    );
    if (numericOrSymbolTokens.length / tokens.length >= 0.45) {
      return true;
    }
    if (trimmed.length < 28 && alphaWords.length <= 2 && !/[.?!。？！]$/.test(trimmed)) {
      return true;
    }
    return false;
  }

  function isProseSentenceBlock(block, profile) {
    const t = block.text.trim();
    if (block.rotation !== 0 || block.diagonalRatio > 0.3) return false;
    if (block.hasPartialBodyEdge) return true;
    const words = t.split(/\s+/).filter(Boolean);
    const hasCjkProse = (t.match(/[\u4e00-\u9fff]/g) || []).length >= 12;
    const hasLowercaseProse =
      words.length >= 6 &&
      words.filter((w) => /[a-z]{2,}/.test(w)).length >= Math.max(4, Math.floor(words.length * 0.45));
    if (
      block.isBodyTypography &&
      (hasLowercaseProse || hasCjkProse || (block.lines.length >= 2 && words.length >= 8))
    ) {
      return true;
    }
    // Single short trailing line with body font/family (e.g., end of a paragraph)
    if (
      block.isBodyTypography &&
      words.length >= 2 &&
      /[.?!。？！\]]$/.test(t) &&
      !isNumericOrLabelDensityHigh(t) &&
      block.widthFrac <= profile.bodyColWidthFrac * 1.15
    ) {
      return true;
    }
    return false;
  }

  function classifyPageBlocks(blocks, profile, prefs, customRegexes) {
    const colTol = 0.08 * profile.pageWidth;

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const t = b.text.trim();
      const firstLineText = b.lines[0].text.trim();

      // 1. Custom regex rules
      if (customRegexes.length && customRegexes.some((re) => re.test(t))) {
        b.category = "custom";
        b.reason = "匹配自定义正则";
        continue;
      }

      // 2. Page Headers
      if (prefs.filterHeaders && b.rotation === 0 && b.topFrac < 0.105) {
        const fp = normalizeMarginFingerprint(t);
        const isSmallOrDifferent =
          b.medianFontSize <= profile.bodyFontSize - 0.5 ||
          b.fontFamily !== profile.bodyFontFamily;
        const isAllCapsHeader =
          t.length >= 4 &&
          t.length <= 120 &&
          t === t.toUpperCase() &&
          /[A-Z]/.test(t) &&
          isSmallOrDifferent;
        const matchesNeighbor = profile.topFingerprints.has(fp);
        const isPageNum = STANDALONE_PAGE_NUM_RE.test(t);
        const matchesHeaderPattern = HEADER_PATTERN_RE.test(t) && b.lines.length <= 2;

        if (
          b.isolatedRatio >= 0.5 ||
          matchesNeighbor ||
          isPageNum ||
          matchesHeaderPattern ||
          (isAllCapsHeader && b.topFrac < 0.085 && b.lines.length <= 2)
        ) {
          b.category = "header";
          b.reason = matchesNeighbor
            ? "跨页重复页眉"
            : isPageNum
              ? "页眉独立页码"
              : "期刊/文档页眉";
          continue;
        }
      }

      // 3. Page Footers & Publisher Stamps
      if (prefs.filterFooters && b.rotation === 0) {
        const fp = normalizeMarginFingerprint(t);
        if (b.bottomFrac < 0.18 && FOOTER_STAMP_RE.test(t)) {
          b.category = "footer";
          b.reason = "出版商版权/下载水印";
          continue;
        }
        if (
          b.bottomFrac < 0.075 &&
          !b.hasPartialBodyEdge &&
          b.lines.length <= 3 &&
          (b.medianFontSize <= profile.bodyFontSize - 0.75 ||
            b.fontFamily !== profile.bodyFontFamily)
        ) {
          b.category = "footer";
          b.reason = "页脚底边距小字/异体文本";
          continue;
        }
        if (
          b.bottomFrac < 0.1 &&
          (b.isolatedRatio >= 0.5 ||
            profile.bottomFingerprints.has(fp) ||
            STANDALONE_PAGE_NUM_RE.test(t))
        ) {
          b.category = "footer";
          b.reason = STANDALONE_PAGE_NUM_RE.test(t) ? "页脚页码" : "页脚区域重复文本";
          continue;
        }
      }

      // 4. Captions (Fig. / Figure / Table / 图 / 表)
      if (prefs.filterCaptions && b.rotation === 0) {
        const strongCap = STRONG_CAPTION_RE.test(firstLineText) || STRONG_CAPTION_RE.test(t);
        const weakCap = WEAK_CAPTION_RE.test(firstLineText);
        const proseRef = PROSE_VERB_AFTER_REF_RE.test(t);
        const hasCaptionCue =
          b.medianFontSize <= profile.bodyFontSize - 0.35 ||
          b.fontFamily !== profile.bodyFontFamily ||
          b.lines[0].boldRatio >= 0.3 ||
          hasBoldCaptionPrefix(b.lines[0]) ||
          b.widthFrac > profile.bodyColWidthFrac * 1.15;
        const continuesPrevBody = Boolean(
          b.lines[0]._prevPageLine &&
            isMidParagraphContinuation(b.lines[0]._prevPageLine, b.lines[0], profile)
        );

        if (!continuesPrevBody && strongCap && !proseRef) {
          const isSameStyleInBodySubfigRef =
            !hasCaptionCue && SUBFIG_PERIOD_REF_RE.test(firstLineText);
          const isMultiSentenceProse =
            !hasCaptionCue &&
            (b.hasPartialBodyEdge || (b.lines.length >= 4 && /\[\d+\]/.test(t)));
          if (!isSameStyleInBodySubfigRef && !isMultiSentenceProse) {
            b.category = "caption";
            b.reason = "图表标题/图注";
            continue;
          }
        }
        if (!continuesPrevBody && weakCap && !proseRef && hasCaptionCue) {
          b.category = "caption";
          b.reason = "图表标题/图注";
          continue;
        }
      }

      // 5. Footnotes & Author/Funding Notes
      if (prefs.filterFootnotes && b.rotation === 0) {
        const isSmallBottom =
          b.bottomFrac < 0.48 && b.medianFontSize <= profile.bodyFontSize - 0.75;
        const isSameSizeBottom =
          b.bottomFrac < 0.22 && b.medianFontSize <= profile.bodyFontSize + 0.1;

        if (
          (isSmallBottom || isSameSizeBottom) &&
          (FOOTNOTE_START_RE.test(firstLineText) || FOOTNOTE_START_RE.test(t))
        ) {
          b.category = "footnote";
          b.reason = "页面底部脚注/基金信息";
          continue;
        }
        if (isSmallBottom && (FOOTNOTE_CUE_RE.test(firstLineText) || FOOTNOTE_CUE_RE.test(t))) {
          b.category = "footnote";
          b.reason = "页面底部作者/DOI脚注";
          continue;
        }
        if (
          isSmallBottom &&
          b.bottomFrac < 0.25 &&
          !b.hasPartialBodyEdge &&
          (NUMBERED_FOOTNOTE_RE.test(firstLineText) || NUMBERED_FOOTNOTE_RE.test(t))
        ) {
          b.category = "footnote";
          b.reason = "页面底部编号脚注";
          continue;
        }
      }

      // 6. Embedded Figure / Chart Text
      if (prefs.filterFigureText) {
        if (b.rotation !== 0 || b.diagonalRatio > 0.3) {
          b.category = "figure_text";
          b.reason = "旋转/坐标轴文字";
          continue;
        }
        if (SUBFIGURE_LABEL_RE.test(t) && b.widthFrac < 0.15) {
          b.category = "figure_text";
          b.reason = "子图序号标签";
          continue;
        }
        if (!b.hasPartialBodyEdge && !isProseSentenceBlock(b, profile)) {
          const smallerFont = b.medianFontSize <= profile.bodyFontSize - 0.85;
          const diffFont = b.fontFamily !== profile.bodyFontFamily;
          const shortSpan =
            b.widthFrac < Math.max(0.24, profile.bodyColWidthFrac * 0.65) &&
            t.length < 48;
          const labelLike = isNumericOrLabelDensityHigh(t);

          if ((smallerFont || diffFont) && (shortSpan || labelLike)) {
            b.category = "figure_text";
            b.reason = "图表内部标注/刻度文字";
            continue;
          }
        }
      }
    }

    // Second pass: IEEE TABLE I title & table body blocks immediately following a TABLE caption
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.category === "caption" && /^(?:TABLE|Table|表)\s*[S]?(?:\d+|[IVXLC]+)/i.test(b.text)) {
        let j = i + 1;
        // Optional ALL-CAPS or small-font table title block right below "TABLE I"
        if (j < blocks.length && blocks[j].category === "body") {
          const next = blocks[j];
          const vGap = b.rect[1] - next.rect[3];
          const sameCol = horizontalOverlapRatio(b.rect, next.rect) > 0.1 || b.widthFrac > 0.5;
          const isTableTitle =
            next.text === next.text.toUpperCase() ||
            next.medianFontSize <= profile.bodyFontSize - 0.4 ||
            next.fontFamily !== profile.bodyFontFamily;
          if (sameCol && vGap < 2.5 * profile.bodyLineHeight && isTableTitle && !isProseSentenceBlock(next, profile)) {
            if (prefs.filterCaptions) {
              next.category = "caption";
              next.reason = "表格标题";
            }
            j++;
          }
        }
        // Subsequent non-prose blocks before body text resumes belong to the table body
        if (prefs.filterTables) {
          while (j < blocks.length) {
            const cell = blocks[j];
            if (cell.category === "header" || cell.category === "footer" || cell.category === "caption") {
              break;
            }
            if (j > i + 1 && cell.rect[3] - blocks[j - 1].rect[1] > 5 * profile.bodyLineHeight) {
              break;
            }
            if (isProseSentenceBlock(cell, profile) && cell.isBodyTypography) {
              break;
            }
            const likelyTableCell =
              cell.medianFontSize <= profile.bodyFontSize - 0.35 ||
              cell.fontFamily !== profile.bodyFontFamily ||
              cell.widthFrac < profile.bodyColWidthFrac * 0.85 ||
              isNumericOrLabelDensityHigh(cell.text);
            if (!likelyTableCell) {
              break;
            }
            cell.category = "table";
            cell.reason = "表格单元内容";
            j++;
          }
        }
      }
    }

    // Footer-Band Propagation Pass: absorb sandwiched / adjacent footer blocks
    if (prefs.filterFooters) {
      let highestFooterTopY = -Infinity;
      for (const b of blocks) {
        if (b.category === "footer" && b.bottomFrac < 0.16) {
          if (b.rect[3] > highestFooterTopY) {
            highestFooterTopY = b.rect[3];
          }
        }
      }
      if (highestFooterTopY > -Infinity) {
        for (const b of blocks) {
          if (
            b.category === "body" &&
            !b.hasPartialBodyEdge &&
            b.bottomFrac < 0.16 &&
            b.rect[3] <= highestFooterTopY + 4
          ) {
            b.category = "footer";
            b.reason = "页脚区域附带/重叠文本";
          }
        }
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (
            b.category !== "body" ||
            b.hasPartialBodyEdge ||
            b.bottomFrac >= 0.12 ||
            !(
              b.medianFontSize <= profile.bodyFontSize - 0.5 ||
              b.fontFamily !== profile.bodyFontFamily
            )
          ) {
            continue;
          }
          const prev = i > 0 ? blocks[i - 1] : null;
          const next = i + 1 < blocks.length ? blocks[i + 1] : null;
          const maxGap = 1.8 * profile.bodyLineHeight;
          const nearPrev =
            prev &&
            prev.category === "footer" &&
            Math.max(0, prev.rect[1] - b.rect[3], b.rect[1] - prev.rect[3]) < maxGap;
          const nearNext =
            next &&
            next.category === "footer" &&
            Math.max(0, next.rect[1] - b.rect[3], b.rect[1] - next.rect[3]) < maxGap;
          if (nearPrev || nearNext) {
            b.category = "footer";
            b.reason = "页脚区域相邻续行";
          }
        }
      }
    }

    // Third pass: contiguous small-font footnotes below an identified footnote in the same column
    if (prefs.filterFootnotes) {
      for (let i = 1; i < blocks.length; i++) {
        if (
          blocks[i - 1].category === "footnote" &&
          blocks[i].category === "body" &&
          blocks[i].bottomFrac < 0.46 &&
          blocks[i].medianFontSize <= profile.bodyFontSize - 0.75 &&
          horizontalOverlapRatio(blocks[i - 1].rect, blocks[i].rect) > 0.15 &&
          blocks[i].rect[3] <= blocks[i - 1].rect[1] + 4
        ) {
          blocks[i].category = "footnote";
          blocks[i].reason = "页面底部脚注续行";
        }
      }
    }

    // Fourth pass: figure-zone sweep directly ABOVE "Fig./图" captions in the same column
    if (prefs.filterFigureText) {
      for (let i = 0; i < blocks.length; i++) {
        const cap = blocks[i];
        if (cap.category !== "caption") continue;
        if (!/^(?:Figs?\.|Figure|Scheme|Chart|图)/i.test(cap.text)) continue;

        for (let j = i - 1; j >= 0; j--) {
          const cand = blocks[j];
          if (cand.category === "header" || cand.category === "footer" || cand.category === "caption") {
            break;
          }
          // Check same column / caption horizontal band and above caption
          const sameBand =
            horizontalOverlapRatio(
              [cand.rect[0] - colTol, cand.rect[1], cand.rect[2] + colTol, cand.rect[3]],
              cap.rect
            ) > 0;
          const aboveCaption = cand.rect[1] >= cap.rect[3] - 4;
          const maxHeightAbove = 0.45 * profile.pageHeight;
          if (!sameBand || !aboveCaption || cand.rect[3] - cap.rect[3] > maxHeightAbove) {
            continue;
          }
          if (cand.category !== "body") continue;
          if (isProseSentenceBlock(cand, profile)) {
            // Reached genuine body paragraph above the figure
            break;
          }
          cand.category = "figure_text";
          cand.reason = "图注上方图表内嵌文字";
        }
      }
    }

    // Fifth pass: clusters of >= 3 short/small tabular blocks without surrounding prose
    if (prefs.filterTables) {
      let runStart = -1;
      for (let i = 0; i <= blocks.length; i++) {
        const b = blocks[i];
        const isTabCandidate =
          b &&
          b.category === "body" &&
          !b.hasPartialBodyEdge &&
          !isProseSentenceBlock(b, profile) &&
          (b.medianFontSize <= profile.bodyFontSize - 0.5 || b.fontFamily !== profile.bodyFontFamily) &&
          b.widthFrac < 0.45 * profile.bodyColWidthFrac;
        if (isTabCandidate) {
          if (runStart === -1) runStart = i;
        } else {
          if (runStart !== -1 && i - runStart >= 3) {
            for (let k = runStart; k < i; k++) {
              blocks[k].category = "table";
              blocks[k].reason = "独立表格单元簇";
            }
          }
          runStart = -1;
        }
      }
    }

    return blocks;
  }

  function joinSurvivingBodyBlocks(bodyBlocks, repairHyphens) {
    let acc = "";
    let prevHyphen = false;
    for (const blk of bodyBlocks) {
      acc = joinLinePair(acc, blk.text, prevHyphen, repairHyphens);
      prevHyphen = blk.endsWithIgnorableHyphen;
    }
    return acc.trim();
  }

  function cleanTextFallback(text, isCrossPage, prefs) {
    const p = mergePrefs(prefs);
    const original = (text || "").trim();
    if (!original || !p.enabled) {
      return { changed: false, originalText: original, cleanedText: original, removed: [] };
    }
    if (p.scope === "crossPageOnly" && !isCrossPage) {
      return { changed: false, originalText: original, cleanedText: original, removed: [] };
    }

    const customRegexes = compileCustomRegexes(p.customRegexes);
    const removed = [];
    let working = original;

    if (p.filterFooters) {
      const fallbackFooterPatterns = [
        /\b\d{4}-\d{3}[\dX]\s*©\s*\d{4}\s*IEEE\.[\s\S]*?(?:for more information\.|requires IEEE permission\.)/gi,
        /(?:Authorized licensed use limited to:[^.]*\.?(?:\s*Downloaded (?:on|from) [^.]*from IEEE Xplore\.?)?(?:\s*Restrictions apply\.?)?)/gi,
        /Personal use is permitted,?\s*but republication\/redistribution requires IEEE permission\.?/gi,
        /See\s+https?:\/\/[^\s]*(?:ieee\.org|rights|permissions|copyright|creativecommons\.org)[^\s]*(?:\s+for\s+more\s+information\.?)?/gi,
        /This content downloaded from [^.]*\.?(?:\s*All use subject to[^.]*\.?)?/gi
      ];
      for (const stampRe of fallbackFooterPatterns) {
        const stampMatch = working.match(stampRe);
        if (stampMatch) {
          for (const m of stampMatch) {
            if (m.trim()) {
              removed.push({ category: "footer", label: CATEGORY_LABELS.footer, text: m.trim() });
            }
          }
          working = working.replace(stampRe, " ");
        }
      }
    }

    if (customRegexes.length) {
      for (const re of customRegexes) {
        const globalRe = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
        const matches = working.match(globalRe);
        if (matches) {
          for (const m of matches) {
            if (m.trim()) {
              removed.push({ category: "custom", label: CATEGORY_LABELS.custom, text: m.trim() });
            }
          }
          working = working.replace(globalRe, " ");
        }
      }
    }

    if (p.repairHyphens) {
      working = working.replace(/([A-Za-z]{2,})[-‐‑]\s+([a-z]{2,})/g, "$1$2");
    }
    working = working.replace(/\s{2,}/g, " ").trim();

    if (!working || !removed.length || working === original) {
      return { changed: false, originalText: original, cleanedText: original, removed: [] };
    }
    return {
      changed: true,
      originalText: original,
      cleanedText: working,
      removed
    };
  }

  function cleanReaderSelection(reader, annotation, prefs) {
    const p = mergePrefs(prefs);
    const originalText = ((annotation && annotation.text) || "").trim();
    if (!originalText || !p.enabled) {
      return {
        changed: false,
        originalText,
        cleanedText: originalText,
        removed: [],
        mode: "disabled"
      };
    }

    const extracted = extractSelectedLines(reader, annotation);
    if (!extracted) {
      return cleanTextFallback(originalText, false, p);
    }

    if (p.scope === "crossPageOnly" && !extracted.isCrossPage) {
      return {
        changed: false,
        originalText,
        cleanedText: originalText,
        removed: [],
        mode: "skipped_single_page"
      };
    }

    const customRegexes = compileCustomRegexes(p.customRegexes);
    const allBlocks = [];
    for (const pageEntry of extracted.pages) {
      const pageBlocks = groupLinesIntoBlocks(
        pageEntry.lines,
        pageEntry.profile,
        pageEntry.pageIndex,
        p.repairHyphens
      );
      classifyPageBlocks(pageBlocks, pageEntry.profile, p, customRegexes);
      allBlocks.push(...pageBlocks);
    }

    const bodyBlocks = allBlocks.filter((b) => b.category === "body");
    const removedBlocks = allBlocks.filter((b) => b.category !== "body");

    // Safety guard: never wipe out a user's intentional selection of non-body text
    if (!bodyBlocks.length || !removedBlocks.length) {
      return {
        changed: false,
        originalText,
        cleanedText: originalText,
        removed: [],
        mode: !bodyBlocks.length ? "all_non_body_guarded" : "all_body"
      };
    }

    if (!extracted.isCrossPage && p.scope === "smart" && allBlocks.length <= 1) {
      return {
        changed: false,
        originalText,
        cleanedText: originalText,
        removed: [],
        mode: "single_block_guarded"
      };
    }

    const cleanedText = joinSurvivingBodyBlocks(bodyBlocks, p.repairHyphens);
    if (!cleanedText || cleanedText === originalText) {
      return {
        changed: false,
        originalText,
        cleanedText: originalText,
        removed: [],
        mode: "unchanged"
      };
    }

    const removed = removedBlocks.map((b) => ({
      category: b.category,
      label: CATEGORY_LABELS[b.category] || b.category,
      reason: b.reason,
      pageIndex: b.pageIndex,
      text: b.text
    }));

    return {
      changed: true,
      originalText,
      cleanedText,
      removed,
      isCrossPage: extracted.isCrossPage,
      mode: "layout"
    };
  }

  const CleanSelectionEngine = {
    DEFAULT_PREFS,
    CATEGORY_LABELS,
    mergePrefs,
    normalizeFontFamily,
    buildLinesFromChars,
    buildPageProfile,
    extractSelectedLines,
    groupLinesIntoBlocks,
    classifyPageBlocks,
    cleanTextFallback,
    cleanReaderSelection
  };

  if (globalScope) {
    globalScope.CleanSelectionEngine = CleanSelectionEngine;
  }
  if (typeof globalThis !== "undefined" && globalThis !== globalScope) {
    try {
      globalThis.CleanSelectionEngine = CleanSelectionEngine;
    } catch (_err) {
      // Ignore if globalThis is frozen in sandbox
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = CleanSelectionEngine;
  }
})(
  typeof _globalThis !== "undefined"
    ? _globalThis
    : this || (typeof globalThis !== "undefined" ? globalThis : {})
);
