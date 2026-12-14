# Reproduce before changing a rule

Include a minimal HTML snippet, language tag, font family, Chromium version, width, expected result and actual finding. Remove customer text, private URLs and identifiers. Describe whether the typography convention is regional.

Add a failing case and a matching negative control in `tests.html`. Update the expected fixture count in `cli.mjs` and documentation when adding cases. Test all three widths with `npm test`. Prefer computed layout over guessing from string length. Keep examples self-contained. Do not bundle telemetry or remote code.
