clean-selection-pref-title = Clean Selection
clean-selection-pref-general = General Settings
clean-selection-pref-enabled =
    .label = Enable selection cleaning before translation popup receives text
clean-selection-pref-scope-label =
    .value = Active Scope:
clean-selection-pref-scope-smart =
    .label = Smart mode (cross-page + multi-block/cross-column same-page selections)
clean-selection-pref-scope-crosspage =
    .label = Cross-page only (activate only when selection spans >1 page)

clean-selection-pref-filters-title = Elements to Strip
clean-selection-pref-filter-headers =
    .label = Strip running page headers and standalone header page numbers
clean-selection-pref-filter-footers =
    .label = Strip page footers and publisher copyright/download stamps (e.g., IEEE Xplore)
clean-selection-pref-filter-captions =
    .label = Strip figure and table captions (Fig. / Figure / Table / 图 / 表)
clean-selection-pref-filter-figure-text =
    .label = Strip embedded figure labels, rotated axis titles, tick numbers, and (a)/(b) tags
clean-selection-pref-filter-tables =
    .label = Strip tabular body blocks following table captions
clean-selection-pref-filter-footnotes =
    .label = Strip bottom footnotes, manuscript dates, and funding/author notes

clean-selection-pref-behavior-title = Text Joining & UI
clean-selection-pref-repair-hyphens =
    .label = Repair hyphenated words split across lines or pages (e.g., postir- + radiation)
clean-selection-pref-show-badge =
    .label = Show inline filter status badge in selection popup (with Details and Translate Raw toggle)
clean-selection-pref-clean-native =
    .label = Also clean Zotero native highlight/note annotation text (off by default)
clean-selection-pref-debug =
    .label = Enable debug logging in Zotero Debug Output

clean-selection-pref-custom-title = Custom Exclusion Regexes
clean-selection-pref-custom-desc = One regular expression per line (case-insensitive; invalid lines are safely ignored):
clean-selection-pref-custom-input =
    .placeholder = Example: ^Preprint submitted to
clean-selection-pref-reset =
    .label = Restore Defaults

clean-selection-menu-toggle =
    .label = { $enabled ->
        [true] Clean Selection (ON)
       *[false] Clean Selection (Paused)
    }
