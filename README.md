# CSV Dialect Contrast

[Türkçe](README.tr.md)

A small offline workbench for inspecting two interpretations of the same text. This fictional sample opens by default.

```text
id,name;label
1,A;B
```

Both tables have two fields in each record. Comma yields `["id", "name;label"]` and `["1", "A;B"]`. Semicolon yields `["id,name", "label"]` and `["1,A", "B"]`. At [2, 3) the comma separates fields only in A. Width alone cannot settle the choice.

## Screenshots

![At 1280 px, the comma and semicolon tables appear side by side with the first split highlighted.](screenshots/contrast-1280.png)

<details>
<summary>Narrow layout (360 px)</summary>

![At 360 px, the same two tables stack below the fictional sample.](screenshots/contrast-360.png)

</details>

## Use

Keep index.html, style.css, parser.js and ui.js together. Open index.html directly via `file://` in a modern browser. Paste plain text or use **Open file**. Choose comma, semicolon, tab or pipe independently for A and B. Changes run immediately. Use Tab to reach controls and scrollable tables, arrow keys to change a selection and Escape to close the guide. **Load example** replaces the source and keeps your choices.

No server, dependencies, external requests, telemetry or application storage. Use fictional samples. Clipboard history, browser session recovery and extensions are outside the app's control. Values stay text, including HTML and formulas. No header or type inference, ranking, sorting, formula evaluation, export or guarantee of correctness.

## Reading the evidence

- Lines and records start at 1. Each table compares widths with its own first record. A warning marks deviations. Italic *empty* denotes an empty string. Short records receive no padding.
- Raw [start, end) offsets count UTF-16 code units from zero, after any file BOM. The end is excluded. Record ranges include quotes and internal line breaks and exclude the terminating line break. A supplementary character takes two units.
- The first difference is the earliest delimiter position used as a field boundary by only one successful parse. The excerpt shows up to 12 code points on either side on that physical line. ⇥ marks a highlighted tab. Record numbers are local to each interpretation. A quoted field may cross lines.
- An invalid interpretation shows an error instead of a partial table. Comparison requires two successful parses. A rejected source leaves the previous text visible and hides both tables until you edit or reload.

## Supported subset and limits

Compared with informational RFC 4180 §2, this tool also accepts LF, three alternative separators and Unicode. It treats the first record as data, preserves spaces and flags variable widths. It accepts a trailing delimiter as an empty final field. Empty input gives zero records. A blank line gives one empty field. A final newline adds no further record.

Double quotes must enclose an entire field. Inside, double a quote to escape it. Embedded separators and LF or CRLF are data. No backslash escapes, comments or quote repair. Stray quotes, characters after closing quotes, unclosed quotes, bare CR, DEL and C0 controls other than tab, LF and paired CR fail.

- Maximum 32,768 UTF-8 bytes including any file BOM. Invalid UTF-8 fails. Files preserve CRLF and LF until edited. Pasted text is checked as received, then normalized to LF. Editing uses LF throughout. File byte counts can therefore change on edit.
- Maximum 200 physical lines including lines inside quotes. A terminal line ending does not start another line for this limit.
- Maximum 64 fields per record and 2,000 cells per interpretation, counting empty fields. No truncation.

Only the first UTF-8 file BOM is stripped. Pasted U+FEFF remains text. On edit, offsets are recomputed against the LF editor text without the removed file BOM. Field and cell limit errors use [i, i) for the start of the first excess field. Tables are hidden while reading. An edit or another import supersedes any pending result.

## Verification

Run `node parser.test.js` for ten groups covering ambiguity, quoting, CRLF, doubled quotes, empty records and fields, invalid syntax, Unicode, widths, raw spans and limits. Optional `python differential.py` requires Node and Python 3. It compares field values with `csv.reader` on 100 seeded valid cases per delimiter. The writer emits CRLF. Reader options explicitly specify the delimiter, double quotes, doubling, `QUOTE_MINIMAL`, `strict=True`, `escapechar=None` and `skipinitialspace=False`. This comparison excludes malformed inputs, blank physical records and offsets.

Checked on Windows with Node 26.13.1, Python 3.14.7 and headless Chrome 159. [Second QA results](QA.md) cover automated file assignment, synthetic paste, delayed reads, 360 and 1280 CSS pixels, keyboard and page requests. System traffic, native picker and clipboard workflows, other browsers, real mobile devices and screen readers remain unverified.

## Prior art and credits

This workbench shows the two tables selected by the reader and their first differing field boundary. No independent accuracy or performance comparison was made.

- [Tool.io Delimiter Sniffer](https://tool.io/csv/delimiter-sniffer-comma-semicolon-tab) compares candidate statistics and flags ambiguity according to its [tool directory](https://tool.io/csv).
- [Dataollo](https://dataollo.com/csv-delimiter-detector) reportedly considers candidate consistency and common conventions, per the project research notes. This claim was not independently verified.
- [Python csv.Sniffer](https://docs.python.org/3/library/csv.html#csv.Sniffer) uses a heuristic to return one Dialect subclass from `sniff()`.
- [RFC 4180 §2](https://www.rfc-editor.org/info/rfc4180/#section-2)
- [DuckDB CSV Sniffer](https://duckdb.org/2023/10/27/csv-sniffer)
- [cmdrvl/shape](https://github.com/cmdrvl/shape)
- [CSV Content Visualizer](https://github.com/andresromeroarcas/CSV-Content-Visualizer)

These are references. No code was copied and no uniqueness is claimed.

Idea, research and direction by Skydive. Implementation and tests with assistance from Codex.
