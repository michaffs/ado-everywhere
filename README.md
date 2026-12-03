# Ado everywhere

A userscript that puts the Ado colour scheme on every website: background `#070a12`, text `#ebeef5`, selection `#00698c`, accent (controls, focus, scrollbar) `#087da3`.

## Install

1. Install [Violentmonkey](https://violentmonkey.github.io/) in Firefox.
2. Open [ado-everywhere.user.js](https://raw.githubusercontent.com/michaffs/ado-everywhere/dev/ado-everywhere.user.js) and confirm the install.

Violentmonkey then updates the script on its own from this repository (branch `dev`).

## How it works (since 2.0.0)

The script bundles the [Dark Reader](https://darkreader.org/) library and runs its dynamic mode with the Ado colours.
Dark Reader reads the style sheets of a page and rewrites every colour: backgrounds move towards `#070a12`, text
towards `#ebeef5`, borders and accents are adjusted. Nothing is inverted, so photos, logos, video and emoji keep
their real colours. Pages that are already dark are mapped to the same background.

- Style sheets from other origins that the page itself may not read are fetched through `GM_xmlhttpRequest`.
- The library is vendored and wrapped so that pages with an AMD loader (`define`) cannot capture it.
- YouTube is excluded.

Versions up to 1.3.3 inverted light pages with CSS filters and blend layers instead. That approach dulled strong
colours in images and needed many special cases; the last such version is tagged `v1.3.3`.

## Per-site overrides

Add host names to the `OFF` list at the top of `src/ado.js` to leave a site untouched.

## Reporting a page that looks wrong

Press `Ctrl+Alt+Shift+A` on the page. The script copies a short report to the clipboard (version, whether the theme
is active, style sheets it could not read, colours of the elements at twenty sample points; no page text). Paste it
into the bug report.

## Conflicts with other dark-mode styles

User styles that put an SVG filter on images or the root element (for example older Stylus styles) fight with the
script. The script detects such filters, switches them off on the page and shows a short note asking to disable the
style. Do not run the Dark Reader extension next to this script.

## Known limits

- Content drawn on a canvas and pictures of text stay as they are.
- A page can opt out of Dark Reader with `<meta name="darkreader-lock">`; such pages are left untouched.
- Very large pages take a moment until all style sheets are rewritten.

## Development

- `src/ado.js` is the script, `vendor/darkreader-4.9.135.js` the unmodified library (MIT, see
  `vendor/LICENSE-darkreader`). `python build.py` writes `ado-everywhere.user.js`; commit the built file, it is what
  Violentmonkey downloads.
- Work happens on `dev`. Bump `@version` and `VERSION` with every change, otherwise Violentmonkey will not pick it up.
