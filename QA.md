# Second local QA pass

Windows, Node 26.13.1, Python 3.14.7, headless Chrome 159.0.8154.113.
All inputs were synthetic. Run `node parser.test.js` and `python differential.py` from the project folder. The browser observations below came from a separate automation session using a temporary Chrome profile and a local debugging pipe. The two commands do not run the browser checks.

## Parser and differential checks

- 10/10 Node test groups passed. Regression tests include zero-length spans at a field limit, a whole emoji after a closing quote, quoted lines and UTF-16 ranges.
- 400/400 generated valid cases matched Python for field values only. Each of comma, semicolon, tab and pipe had 100 cases. See differential.py for explicit reader settings. No malformed input, recovery, encoding, source range or limit equivalence is inferred.

## Chrome checks

The following cases passed using the file input with local files assigned by automation, except where another method is indicated. Use comma A and semicolon B. Escape sequences below describe actual characters.

| Case | Observation |
| --- | --- |
| Default fixture | Both tables had two fields per record. First difference [2, 3). |
| UTF-8 BOM followed by `"🧭\r\nX"\r\nZ,A;B` | 19 bytes, 14 UTF-16 units after BOM removal. Both tables showed [0, 7) and [9, 14). The first field retained CRLF. Line 3 split at [10, 11). |
| Append one ASCII exclamation mark in the editor | Two CRLF pairs became LF, byte count became 15, second range [7, 13), split [8, 9). |
| Two initial BOMs / synthetic paste starting with U+FEFF | File retained one U+FEFF. Paste retained its leading U+FEFF. |
| Bare CR in a file, malformed bytes C3 28, oversized file, 201 lines | Rejected. Previous source remained, both tables were hidden even after a selector change. Bare CR also failed in synthetic paste. |
| 8,192 compass emoji, or BOM plus 8,191 compass emoji and one ASCII letter | Both 32,768-byte files passed. Adding one ASCII byte to each failed. One compass takes two UTF-16 units and four UTF-8 bytes. |
| 200 CRLF pairs | 200 one-field records. Adding a nonempty line failed. |
| 63 commas | 64 empty fields. One more comma suppressed A only. |
| 100 lines of 19 commas each, each terminated by LF | 2,000 cells. Another one-field record suppressed A only. |
| Synthetic paste of 32,769 ASCII bytes | Previous text remained and both tables disappeared. Empty clipboard text left the selection's content intact. |
| Deliberately delayed File.arrayBuffer promises | Pending state hid old tables. Late success after edit, late failure after valid file and late success after rejected file left the newest state intact. Controlled ordering only, no timing stress test. |
| HTML-like image and SVG tags with event attributes, formula-like text | No image or SVG elements appeared in the results. Image markup and formula stayed literal. |
| Keyboard | Tab reached the guide, source actions, editor, both selectors and scrolling regions. Enter opened the guide, Escape returned to navigation, arrows changed both selections. Focus-visible states were checked. |
| Viewports | 360 × 900 and 1280 × 900 CSS pixels, no horizontal page overflow on the default fixture. Tables can scroll internally. |
| Page requests | Chrome page events showed only index.html, style.css, parser.js and ui.js over file URLs. No page runtime exception was observed. |

## Outside this pass

The native Windows picker could not be verified because desktop control of Chrome was not approved. File input assignment does not test that dialog. Clipboard events were synthetic. No system traffic monitoring, other browser engines, physical phones, screen reader tests or comprehensive security audit. The README screenshots were captured separately using the fictional default sample.
