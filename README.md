# LayoutLint · AI Design QA

Find a Korean heading with one syllable stranded on its last line, a row shifted by 7px, or a clipped label. Click a finding to locate it, then copy a CSS repair brief into your coding assistant. No API key, build step, or remote inference.

![LayoutLint showing five findings on a Korean UI](preview.jpg)

## Try it offline

Download and extract the source. Open `index.html` in Chrome. Press **디자인 검사** (scan), then **수정본 보기** (show fixes). The demo checks only the sample card. Results vary with font metrics and viewport.

## Inspect your own page

1. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**.
2. Select the directory containing `manifest.json`. Open a normal website and click the extension icon. Restricted pages may show N/A.
3. Click any result to highlight it. Copy the repair prompt, review selectors for sensitive identifiers before sharing, and rerun after changes. If clipboard access fails, copy from the selected text box.

## What gets checked

- A single trailing Hangul syllable in simple headings and paragraphs, using rendered text ranges.
- Left-edge offsets of 2–12px from a majority of stacked siblings of the same tag.
- Solid text and background contrast below 4.5:1 or 3:1 for large type.
- Interactive elements smaller than 24px in either dimension.
- Hidden horizontal text overflow and right-edge viewport overflow.

These are review hints, not compliance tests. Intentional ellipses, spacing exceptions, transforms, overlays and compositing can affect results. Only the first 5,000 light DOM descendants in the main document are examined; up to 100 findings are displayed. The extension uses activeTab and scripting on click. It does not send page content anywhere. The AI step is manual.

## Smoke test / contributions

At 1160px in Chrome with Korean fonts, expect five findings on the sample and none after switching to the fixed card. For the sixth check, add a 110vw wide, 10px tall div inside the fixed card and rescan. Report false positives with a minimal HTML example, viewport, browser and expected behavior. Do not include private page data.

## License

MIT. Includes the unmodified browser bundle from [Culori](https://github.com/Evercoder/culori) 4.0.2, copyright Dan Burzo, for CSS color parsing and WCAG contrast. See [its MIT license](LICENSE-culori). No affiliation implied.
