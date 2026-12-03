# Ado everywhere

A userscript that puts the Ado colour scheme on every website: background `#070a12`, text `#ebeef5`, accent `#00698c`.

## Install

1. Install [Violentmonkey](https://violentmonkey.github.io/) in Firefox.
2. Open [ado-everywhere.user.js](https://raw.githubusercontent.com/michaffs/ado-everywhere/dev/ado-everywhere.user.js) and confirm the install.

Violentmonkey then updates the script on its own from this repository (branch `dev`).

## How it works

- Samples nine points of the page to decide whether the page is light or dark. Floating layers (cookie banners,
  sticky bars), translucent scrims and background images are ignored.
- Light pages: the root gets `invert(1) hue-rotate(180deg)`, two fixed blend layers (`screen`, `multiply`) compress
  the range so white becomes exactly `#070a12`. Images, videos, large dark areas, elements with a background image
  and multi-colour inline SVGs are flipped back so they keep their original look.
- Dark pages: the root is not inverted. Two blend layers (`color-burn`, `screen`) move the measured page background
  to exactly `#070a12`. Only large light areas are inverted, so white boxes do not glare.
- No SVG filters: Firefox does not apply `filter: url(...)` on the root element.
- YouTube is excluded.

## Per-site overrides

Edit the lists at the top of the script: `OFF`, `FORCE_LIGHT`, `FORCE_DARK` (host names).

## Reporting a page that looks wrong

Press `Ctrl+Alt+Shift+A` on the page. The script copies a short report to the clipboard (version, detected mode,
background colours and filters of the elements at twenty sample points; no page text). Paste it into the bug report.

## Conflicts with other dark-mode styles

User styles that put an SVG filter on images or the root element (for example older Stylus styles) fight with the
script: images turn negative and bars turn white. The script detects such filters, switches them off on the page
and shows a short note asking to disable the style.

## Known limits

- Emoji drawn as text and single-colour logos are recoloured on light pages.
- Content inside shadow DOM cannot be marked.
- Fullscreen video and browser dialogs sit above the blend layers.
- Pages that paint their background as an image may be classified wrongly; add them to a list above.

## Development

Work happens on `dev`. Bump `@version` with every change, otherwise Violentmonkey will not pick it up.
