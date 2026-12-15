# Third-party notices

## shadcn/ui

The stock and derived component files in `registry/glassyui-shadcn/`, their
generated `public/r/glassy-ui-*.json` payloads, the CLI-written files under
`fixtures/shadcn-theme-consumer/`, the theme values in `palettes.json`, the
stock markup in `src/components/docs/palette-preview-stock.tsx`, the neutral
palette in `src/lib/shadcn-palette.ts` and the stylesheet generated from them,
`public/guides/shadcn-theme/palette-preview.css`, are covered by the following
notice. The copied drop-in installation carries this notice in
`registry/glassyui/glassy-engine.tsx`.

MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Template fonts

The site serves Instrument Sans and Instrument Serif from `src/fonts/` for the
free templates' previews. They are under the SIL Open Font License 1.1, whose
text and copyright notices are in `src/fonts/OFL.txt`. Installed templates
include no font files.

Fraunces and Literata, for the Fieldnotes preview, are under the same licence;
their notices are in `src/fonts/OFL-fraunces-literata.txt`. Cormorant Garamond
and Karla, for the Still preview, are too; their notices are in
`src/fonts/OFL-cormorant-garamond.txt` and `src/fonts/OFL-karla.txt`.

## Vendored lint rules

The anti-slop and ESLint Stylistic notices and provenance remain beside their
code in `tools/oxlint/anti-slop/`.

## Package dependencies

Dependencies keep their own licenses. The site keynote uses Remotion 4.0.529
under Remotion's license; the root MIT license does not relicense that package.
Remotion is not part of the copied component registries.
