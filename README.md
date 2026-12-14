# LayoutLint · Multilingual design QA

A translated heading can fit the box and still leave a single Hangul syllable stranded on the next line. A Hebrew label can display all its letters and still flow in the wrong direction. LayoutLint checks **rendered layouts** in Chromium and produces CSS selectors, review hints and a repair prompt for Codex or another coding assistant.

[Download a release](https://github.com/tbv99/layoutlint/releases) · [Browser checks](https://github.com/tbv99/layoutlint/actions) · [Contribute a reproduction](CONTRIBUTING.md)

![LayoutLint scanning the Korean sample](preview.jpg)

## Try it in under a minute

1. Extract the release ZIP and open `index.html` in Chrome. No install or API key needed.
2. Choose a language. **디자인 검사** scans the card. Click a finding to highlight it. **수정본 보기** switches to a corrected example; **원본 보기** restores it.
3. Use **Save JSON report** to compare findings at the same viewport or copy the prompt to your preferred coding assistant. Review CSS IDs before sharing. The model step is manual.
4. Open `tests.html` for 32 local regression cases. Reload after resizing. Use fonts covering the example scripts.

## What is checked?

| Language | Example signal | Implementation |
|---|---|---|
| Korean | Isolated final syllable | Compare rendered character positions |
| English | Last word alone | Detect a new final line in short headings and paragraphs |
| Japanese, Chinese | Punctuation on a restricted line edge | Compare opening or closing marks with neighboring glyphs |
| Arabic, Hebrew | LTR layout on RTL-first text | Compare initial strong letter and computed direction |
| German | Overflowing compound | Long letter sequence and measured horizontal overflow |
| French | Missing nonbreaking spacing | France-style reminder before `; ! ?` |
| Hindi | Risk of clipping vowel marks | Tight line-height with hidden vertical overflow |
| Thai | Word split across lines | Compare dictionary segments from `Intl.Segmenter` with rendered positions |

Use correct HTML `lang` tags, e.g. `<p lang="ar" dir="auto">مرحبا</p>`. Hangul detection also works without a tag. Most language checks inspect single text nodes up to 500 UTF-16 units. These are heuristics, not translation checking or complete typographic rules. Regional variations and intentional line breaks require review.

General checks: solid-background contrast including translucent ink, small click targets, horizontal and vertical clipping, viewport overflow and inconsistent sibling alignment. Not an accessibility certification. Images, compositing, transforms and intentional truncation can affect results.

## Chrome extension · Manifest V3

Open `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select the extracted folder containing `manifest.json`. Click the extension on a normal website. It requests `activeTab` and `scripting` only. Restricted pages may show N/A. No account, tracking or remote model calls.

## CLI · trusted local HTML only

Node 20+ and Chromium are required for automation, not the offline demo. Run from the project directory:

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
node cli.mjs index.html 1280 > report.json
node cli.mjs ./your-page.html 390 --fail
```

The CLI runs page scripts in a temporary profile and blocks ordinary HTTP(S) requests. Use self-contained, trusted pages only; this is **not** a sandbox for untrusted code. Exit 1 for findings with `--fail`, 2 for reported page errors. The bundled sample intentionally contains issues. CI exercises 390, 768 and 1280px, worker startup, the demo and CLI output. See [workflow](.github/workflows/checks.yml).

For browser integrations, load `culori.min.js` followed by `qa.js`, then call `layoutLint(document.body, {panel:false})` to receive `{type, detail, selector}` records without injecting the panel. Scans up to 5,000 light-DOM descendants; returns the first 100 findings. No iframes or shadow trees. Re-run after viewport changes.

## Status and license

Early-stage project. Fixture results demonstrate specific behaviors, not adoption or production readiness. [Change history](CHANGELOG.md). MIT; includes unmodified [Culori 4.0.2](https://github.com/Evercoder/culori), copyright Dan Burzo, under [its MIT license](LICENSE-culori).
