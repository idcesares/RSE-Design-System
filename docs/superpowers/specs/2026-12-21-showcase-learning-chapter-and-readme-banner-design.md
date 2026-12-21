# Showcase: material didático chapter, and a README banner of the Rede

Date: 2026-12-21. Decided with Isaac in conversation.

## Intent

The showcase is the visual place where people see what the design system does. Today it barely
mentions the learning layer (teaching material): the digital book sits among the templates in 04
Aplicações and the segment colours show in the Estúdio paramétrico. Isaac wants the learning layer to
carry real weight there, because it shows the whole set, from the institutional page to the book a
student reads, and so the impact of the system.

The GitHub README opens with text only. Isaac wants a banner that shows the structure of the Rede, to
give the repository a more organic, alive first impression.

Success: someone who opens the showcase or the repository understands, without reading docs, that the
system reaches the Rede's teaching material, not only UI components.

## Goals

1. A new showcase chapter, **05 Material didático**, right after 04 Aplicações. Uso becomes 06,
   Criatividade 07 (nav, chapter numbers, comments).
2. The showcase cover and opening mention the teaching material; the cover figures gain one figure
   for it.
3. A README banner of the Rede, light and dark, at the top of `readme.md`.

## Non-goals

- No change to the learning layer itself (tokens, parts, artwork, book reader).
- No change to the other chapters beyond renumbering and the cover.
- No new pages: the chapter lives in `showcase/index.html`.
- The Estúdio paramétrico in 07 Criatividade stays as it is.

## Anti-goals (a failure even if it works)

- Any written lesson content: FTD owns content. Every text inside a teaching piece is a
  `[placeholder]` or the generic labels the layer and the book template already use ("Pratique",
  "Aprofunde", "É hora de retomar", "Objeto digital").
- A dark or high-contrast teaching piece. Inside the chapter, every teaching piece stays light when the
  page theme switches (the layer already ignores `data-rse-theme` inside a context; the chapter must
  not fight that). The surrounding chapter chrome (band, headings, captions) follows the page theme.
- Teaching colours "corrected" to the RSE palette, or the learning tokens leaking outside a
  `data-rse-segment` context (`check-ds` 8g/8h and `test:learning` guard this).
- Fundamental or EJA teaching contexts: they do not exist until 2027. The chapter shows Infantil and
  Médio only, and says in one line that Fundamental and EJA come with their books.
- Invented Sesc figures in the banner or the chapter (number of units, schools, students, states).

## Constraints

- Showcase opens offline from the repo and through `test:pages` (axe, 3 themes, no overflow at 360 px).
- Static page: load `dist/learning.css` after `styles.css`, and `dist/learning.js` for
  `RSE.learning.cubeSvg` / `coverSvg`. `id`s passed to the artwork must be unique in the page.
- Contexts do not nest; side-by-side pieces each carry their own `data-rse-segment`.
- pt-BR copy, sentence case, no em dash (Isaac's rule), no emoji.
- The README banner must render on GitHub: an `<img>` cannot load web fonts, so a banner with text is
  a raster image.
- No new dependency. Playwright is already used, optionally, by the browser tests.

## Approaches considered

**Showcase.**
1. *New chapter 05 Material didático* (chosen): gives the layer the weight Isaac asked for, uses the
   real layer live, keeps one showcase.
2. A subsection inside 04 Aplicações: less work, still reads as an appendix.
3. A separate page `showcase/material-didatico.html`: isolates the one-theme rule, splits the showcase.

**Banner.**
- A. *PNG captured from an HTML page in the repo* (chosen): faithful Montserrat and official artwork,
  reproducible with one command, raster (2x).
- B. SVG with text outlined: vector, but needs a new tool or hand-drawn text, costly to edit.
- C. SVG without text (signature and cubes only): loses the structure of the Rede.

## The chapter, as Isaac will see it

Band: like the other chapters (`sc-chapter`, number, title, lede, toc), in indigo `#4c549e` with
white text, the teaching action colour (the six RSE hues are taken by the other chapters). Motif: the
EM bar cube from `RSE.learning.cubeSvg`, or the official `bar` motif if the band art needs the
existing `data-motif` mechanism (builder's call). Lede, in substance: "A mesma marca, da escola ao
livro: a linha gráfica impressa aprovada com a FTD, levada para o livro digital, os objetos de
aprendizagem e os cards de estudo."

Sections, in order:

1. **Uma linha gráfica, do impresso à tela.** What the layer is and when it switches on (inside a
   context only), with the who-does-what line: FTD writes the content, the Sab.IA platform handles
   contrast, text size and embedding, the system gives the form. One short line that the teaching
   material has one light theme, so this chapter stays light when the page changes theme.
2. **Os contextos.** An interactive matrix: pick segment (Educação Infantil; Ensino Médio 1ª, 2ª, 3ª
   série), then area (EM: Linguagens, Matemática, Ciências da Natureza, Ciências Humanas) or stage (EI:
   the five stages), then volume. A live preview redraws the cover (`coverSvg`) and the cube
   (`cubeSvg`) and shows the resolved slots (key, segment, volume, cream) as swatches with names, read
   from the computed style of the preview element, not hard-coded. The cover `lines` use the area or
   stage name (these are labels of the layer, not content). One line notes Fundamental and EJA come in
   2027. Default selection: `em1`, area `chs`, volume 1 (the digital book's context). The options and
   their bounds come from `dist/learning.json` (`contexts`: 72 entries of segment, area or stage, and
   volume), never a hand-written list. *(Claude's call.)*
3. **As partes.** A gallery of the parts on one context (EM by default, follows the matrix choice):
   label, title with volume rule, section tags, a box, an object card, a question with a right and a
   wrong answer marked, two study cards that flip, a teacher note behind a "Ver como professor" toggle
   (`data-rse-audience="teacher"`). Markup copied from `starters/learning-material.html`.
4. **O livro digital.** The digital book running in a frame with the phone, tablet and desktop
   switch (a second instance of the `Artefact` component from 04 Modelos prontos, reused, not
   copied; its iframe title and any ids stay unique) *(Claude's call)*, a few lines on what the reader does, and
   the link to the template. The book card stays in 04 Modelos prontos too (the manifest drives it).

Cover of the showcase: the lede mentions "o material didático" among what the system reaches, and the
figures row gains "contextos didáticos" with the count from `dist/learning.json` (72), passed through
`showcase-data.js` by `scripts/build-showcase.mjs` (generated, never hand-edited). The meta description
mentions the teaching material.

## The README banner, as Isaac will see it

A wide image (about 1280×400 at 2x) at the top of `readme.md`, before the title text, in a `<picture>`
with a dark variant chosen by `prefers-color-scheme`, `alt` describing it.

Content, all from the brand manual, no figures: the signature (official wordmark SVG), the slogan
"Aprender para a vida acontecer", and the Rede as a connected structure: the four segments (Educação
Infantil, Ensino Fundamental, Ensino Médio, EJA), each a cube in its hue (Infantil pink, Fundamental
green, Médio blue, EJA orange, the print line's colours), linked to the Plataforma Sesc Sab.IA and the
material didático autoral. Light: cream page. Dark: indigo or deep purple field with white text.

Calls made after the builder check (Claude's, not discussed with Isaac):
- The banner is an institutional Rede piece, so it uses the RSE palette (`--rse-brand-<hue>` tokens),
  not the learning tokens. Segment hues follow the mapping the Estúdio paramétrico already uses
  (`showcase/creative.js`, `SEGMENTS`): Infantil pink, Fundamental green, Médio blue, EJA orange. No
  learning-layer colour appears in the banner, so the "do not correct teaching colours" rule is not
  touched and Fundamental and EJA need no teaching context.
- One signature only: the official wordmark (`assets/logos/wordmark-purple.svg` on cream,
  `wordmark-white.svg` on the dark field). Sab.IA and the material are text labels, no second logo:
  "Plataforma Sesc Sab.IA" and "Material didático autoral", the manual's own names (brand manual
  p.46-47).
- Dark field: `--rse-brand-indigo` (`#4c549e`) with white text and the white wordmark; the build
  checks white on it meets 4.5:1.

Source: `assets/readme/banner.html` (tokens, official logos and motifs, Montserrat from
`assets/fonts/`), captured by `scripts/build-readme-banner.mjs` to `assets/readme/banner-light.png` and
`banner-dark.png`. The script uses `scripts/lib/browser.mjs` (pass a resolved root path: on Windows a
forward-slash root makes the server answer 404). It is a manual build step, not part of `sync` or
`check` (Playwright is optional). `package.json` gets `"build:banner"`.

## Docs to touch

`readme.md` (banner), `CHANGELOG.md` (Unreleased), `docs/learning.md` (one line: the showcase chapter),
`AGENTS.md` or `docs/repo-map.md` only if they list showcase chapters or assets folders.

## Left to the builder

- Band art mechanism for the new chapter, exact copy within the substance above, layout of the matrix
  and the parts gallery, swatch styling.
- Whether the chapter code goes in `showcase.js` or a new `showcase/learning.js` (a new file is fine
  if `showcase.js` grows hard to read).
- Banner composition details (positions, sizes, line style of the links between segments).

## Done when

- `npm run check`, `npm run test:learning`, `npm run test:pages -- --only=showcase` pass.
- The chapter's teaching pieces stay light in dark and contrast page themes; the chapter chrome
  follows the theme; keyboard path through matrix, parts and book frame works; no overflow at 360 px.
- The banner renders on GitHub in light and dark (checked on the pushed README or a local preview).
