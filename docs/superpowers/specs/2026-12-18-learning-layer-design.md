# Learning Layer — Design

**Date:** 2026-12-18
**Status:** Approved by Isaac on 2026-12-18 with two changes: one theme only, and our Infantil cube
**Target:** a minor release after 2.5.0, only when Isaac asks for it

## Intent and why

The Rede's teaching material is co-produced with the publisher FTD and has its own approved print
identity. The same material now needs digital books, learning objects, questionnaires, study cards,
decks, stories and pages. Today each would be styled by hand, and the RSE rules would reject or
"correct" its approved colours.

The learning layer lets any of those formats declare its context once and inherit the approved
identity, on top of RSE foundations, controls and accessibility:

```html
<article data-rse-segment="em3" data-rse-area="chs" data-rse-volume="1">
```

It was tried in two prototypes outside this repo (`IDCODES/rse-material-didatico/`): a proposal with
seven formats, and one full chapter. They are the visual reference. The background study is
`IDCODES/analise-ds-material-didatico.md`; section 10 holds the print rules and the colour table.

## Goals

1. One declaration dresses any teaching format for Educação Infantil and Ensino Médio.
2. The colours are the print guide's, approved by FTD. Where the FTD Figma file differs, print wins.
3. A digital book that is pleasant on a phone first, and works from 320 px up.
4. A page that does not load the layer is unaffected.
5. `npm run check` enforces the layer's rules, including its exceptions.

## Non-goals

- **Content.** Text, questions, maps, pictures, image descriptions and the answer key belong to FTD.
  No feature may require FTD to deliver more content than it already does.
- **Fundamental and EJA contexts.** Their material arrives in 2027.
- **How Sab.IA embeds the material.** The platform team decides frame, sizing, reading aloud and
  Libras. We do not duplicate those tools.
- **New React components.** Governance asks for evidence from two systems first.
- H5P, Genially, Canva and PowerPoint themes. They are a later piece of work, from the same tokens.

## Anti-goals

- FTD text, photos, illustrations, emblems or answer keys in this repository or its package.
- Indigo as the action colour, or any teaching colour, on an institutional page.
- Hiding the teacher's content with CSS and calling it a student version.

## Decisions already taken by Isaac

| Decision | Consequence |
| --- | --- |
| Teaching material always follows the agreed didactic colours | Written exception to the palette rule |
| Indigo is the action colour only in the teaching context | Purple stays primary everywhere else |
| Decks, stories and pages *about* the material may wear the identity | The context works on any element, not only on a book |
| Everything lives inside RSE, behind its own `/learning` entry | No second system, no separate package |
| The print guide is fully approved; lime is the volume 1 colour | Volume is an axis of the context |
| Teaching material has one theme, always | No dark or high-contrast version; the platform's own plugin provides contrast |
| The Infantil cube is the version we redrew | Third exception to the motif rule, replaced if FTD sends a vector |
| Digital colours derive from the print values | Coated FOGRA39 conversion, already done |

## Approaches considered

1. **CSS layer plus templates, in this package, behind its own entry (chosen).** Tokens and a small
   set of CSS parts are shared; what serves one format stays in that format's template. Works in
   static HTML, which is how the material ships. Cost: React users get classes, not typed components.
2. **Merge into the core (rejected by Isaac).** Simplest import, but every institutional site would
   load teaching colours and parts, and agents would see off-manual colours as general palette.
3. **Separate package (rejected by Isaac).** Cleanest isolation, but two systems to version and drift.

Within approach 1, React wrappers were left out of this version. They can wrap the same classes later.

## Architecture

```
templates/digital-book/     one format: reader, stops, thumb bar, notes, resume
learning/parts.css          shared parts: cover, tag, box, question, study card, object card
tokens/learning.css         context: segment, area, stage, volume, audience   (generated)
RSE core                    tokens, controls, themes, accessibility           (unchanged)
```

**Entry rule.** Useful to any Rede site: core. Useful to two or more teaching formats: the layer.
Useful to one format: its template.

### 1. Tokens

- **Source:** `tokens/src/learning/learning.tokens.json` (DTCG, under `rse.learning`) holds every
  literal colour, with `$extensions.rse.cmyk` and `source`. `tokens/src/learning/contexts.json` maps
  each context to slots, using aliases only.
- **Why a subfolder:** `build-tokens.mjs` reads only the top of `tokens/src` and writes everything to
  `:root`. The subfolder keeps teaching colours out of `tokens.css`, `brand.json` and the adapters.
- **Builder:** `scripts/build-learning.mjs`, with `--check`, joins `sync` and `check`. It writes
  `tokens/learning.css` (so `check-ds` sees the definitions), `dist/learning.css` (tokens and parts
  in one file) and `dist/learning.json` (resolved values per context, for H5P and other tools).
- **Names:** the prototype's `--rl-*` and `.rl-*` become `--rse-learning-*` and `.rse-learning-*`.
  Attributes keep their names. No alias for the old names: nothing released uses them.
- **Reuse:** series, indigo and the Infantil pink are aliases of `--rse-brand-*`, which already match.

### 2. Context contract

| Attribute | Values | Meaning |
| --- | --- | --- |
| `data-rse-segment` | `ei`, `em1`, `em2`, `em3` | Who it is for. Activates the layer. |
| `data-rse-area` | `lct`, `mat`, `cnt`, `chs` | Subject area, EM only |
| `data-rse-stage` | `bebes`, `bem-pequenas-1`, `bem-pequenas-2`, `pequenas-1`, `pequenas-2` | Age stage, EI only |
| `data-rse-volume` | EI 1–2, EM 1–4 | Volume colour. Default 1. |
| `data-rse-audience` | `teacher` | Teacher edition |

These attributes go on the same element. Area and stage fill the same slot ("key"), so every part
serves both segments. Without either, the key is indigo.

| Slot | Role |
| --- | --- |
| `segment-light`, `segment`, `segment-dark` | Series or segment family |
| `key`, `key-text`, `key-plate`, `on-key` | Area or stage: field, small text, plate, text over the field |
| `volume` | Volume colour. Decorative; never holds white text, never informs alone |
| `common`, `cream`, `teacher` | Indigo, box background, teacher magenta |
| `blend`, `mesh`, `mesh-line` | Series-to-volume gradient and cube mesh (EM); flat volume colour (EI) |
| `right`, `wrong` | Answer feedback, always with icon and word |

The context restates the **whole themed set** of RSE roles and component tokens, as
`build-tokens.mjs` does for each theme, with the didactic values where they differ. Restating only
the changed roles would leave purple buttons in a nested context, and dark-theme button text on
indigo (about 2.6:1) inside a dark page.

The didactic greys, indigo shades and feedback colours are not RSE brand values. They enter the same
source file as the area colours and fall under the same exception.

### 3. One theme

Teaching material has a single theme, the approved light identity, and will not get others. Sab.IA's
plugin provides contrast. The context declares `color-scheme: light` and keeps its look whatever
`data-rse-theme` the page, an ancestor or the element itself carries, so it is never half themed.
This is a permanent exception to the definition of done, written with the rules in section 6. Browser
forced-colors mode is left alone: the layer does not override it.

### 4. Shared parts (`learning/parts.css`)

Cover, cube, field, section tag, label, rule, plate, box (cream, framed, talk), question and option,
answer result, study card, object card, teacher note, number hexagon. Their looks come from the
prototype's `learning.css`. They reuse RSE `Button` and `Radio` classes rather than restyle them.

- Colours do not change; their use does. Four uses in the prototype miss the contrast floors and are
  corrected: the option border takes `border-strong` (it is 1.5:1 today); the large question number
  takes `key-text` (2.7:1 today in two EI stages); the teacher note always sits on white (magenta is
  4.0:1 on cream); the green of a result never sits directly on cream.
- Parts sit in `@layer rse.components`, like the core, so a host style still wins.
- A study card is one `<button>` with two faces; the hidden face is `aria-hidden`.
- The cover is an image: it follows print even where white is low in contrast, so the volume and
  subject must also appear as text beside it.
- The EM cube is the official `bar` construction. The EI cube (with a niche) and
  its dotted mesh are our own redrawing, approved by Isaac while no vector exists. They are generated
  from one function, marked "derived", and used only in EI, so an FTD vector can replace them in one
  place.
- The area emblems and the EI action icons wait for FTD files or permission. Lucide icons serve
  meanwhile.

### 5. Digital book template (`templates/digital-book/`)

**An example of application, not the final book.** The template shows what applying the system to a
digital book recommends; FTD and the Sab.IA team decide the book that ships. It says so in its own
README and in `docs/learning.md`. (Isaac, 2026-12-20.)

A reader with bracketed placeholder content and `image-slot`, never the FTD chapter. The e-book
prototype Isaac shared is the model for structure and behaviour; the code is rewritten for this repo
(`rse-learning-` names, tokens, no prototype classes), and no FTD content comes with it.

| Need | Behaviour |
| --- | --- |
| Start | Cover with "Começar a ler" always on the first screen, portrait or landscape |
| Navigate | Phone and tablet: fixed bottom bar with Anterior, Sumário, Anotações, Próxima. Desktop: top bar and side list |
| Long lessons | "Nesta aula": stops read from the page's own headings, figures and boxes, with reading time at 200 words a minute |
| Figures | Tap opens full screen; pinch, buttons and keys zoom; a wide figure opens enlarged on a portrait phone |
| Questions | Full-width options on phones; "Conferir" only where the platform allows it (below) |
| Highlights | Importante, Dúvida, Revisar; mouse, touch and keyboard selection; survive a reload |
| Notes | "Minhas anotações" gathers the student's highlights and written answers, each linking to its place |
| End of lesson | Counts of questions answered and passages marked, and a link to the first one missing |
| Resume | The cover offers "Continuar a leitura" at the last position |
| Study cards | "Já sei" and "Rever", with a filter for those still missing |

Everything above is derived from existing markup or from the student's own actions. If a derived list
is empty, its interface is not shown.

**Platform boundary.** The reader saves through one small adapter and announces what happened:

```js
initBook(root, { storage, checkAnswer });
// storage:     { get(key), set(key, value) }            default: localStorage, per book id
// checkAnswer: (questionId, answer) => Promise<result>  default: none, so "Conferir" is not shown
// events:      rse-learning:page, rse-learning:answer, rse-learning:mark, rse-learning:lesson-end
```

If storage is blocked, reading still works and nothing is saved. If `checkAnswer` fails, the answer
is kept and the student sees a retry message. Sab.IA can connect later without changes to the book.

**Teacher edition.** The markers below are added by our own conversion of the FTD files, never
requested from FTD. Teacher notes and answers are separate nodes marked `data-rse-teacher-only`.
A small helper, `learning/student-edition.mjs`, removes them from the HTML and fails if any remain,
including answers inside scripts or attributes marked with `data-rse-answer`. CSS hiding is only a
second barrier.

### 6. Rules and exceptions

Each applies only inside `[data-rse-segment]` and is written in `docs/non-negotiables.md`, summarised
in `AGENTS.md`:

| Rule | Exception | Enforced by |
| --- | --- | --- |
| 1, palette | Area, stage, volume, cream, teacher and feedback colours outside the manual | Literals allowed only in `learning.tokens.json`; `build-learning` rejects them elsewhere |
| Primary colour | Indigo action | `build-learning`: every selector needs a segment attribute or a `.rse-learning-` class |
| Gradients in components | Series-to-volume blend on tags, fields, card backs, cover and opening, EM only | Only through the `blend` slot |
| 3, uppercase | Section tags (EM and EI); all student text in EI, a literacy criterion | `check-ds`: `text-transform` in the layer only on the label, tag and EI child-text classes |
| 10, motif | On covers and openings, EM only: gradient on the `bar` cube and the line pattern, and a cube above 25 % of the area, as in print | Geometry read from the official files at build time; review |
| 10, motif | The EI cube and mesh, derived by us | Generated only by `build-learning`; recorded in `docs/known-gaps.md` |
| Themes | One theme; no dark or high-contrast version | A browser test renders the context under every `data-rse-theme` and compares |

The package ships `RULES.md` and `brand.json`, not `AGENTS.md`, so the exceptions are also stated in
those two (`brand.json` through `build-brand.mjs`).

Checks that change:

- `check-ds` breakpoint scan (8d) also reads `learning/`. The prototype's 1100 and 700 px queries move
  to the scale, `lg` 1120 and `sm` 640; the layout between the old and new widths changes slightly.
- A new check: every `rse-learning-*` class used in templates and docs is defined in the layer. The
  present class contract (8c) reads only React components, so it would not see them.
- A new check: `--rse-learning-*` is used only in `learning/`, the teaching templates and the teaching
  docs. Without it, `tokens/learning.css` makes the names valid on any page.

### 7. Contrast

`audit` measures only the light, dark and contrast themes, so it cannot see contexts. `build-learning
--check` measures every valid combination (60 EM and 12 EI, counting no area or no stage):

- `key-text` on white and on cream, at least 4.5;
- `on-key` over `key` at least 3, used only for large text; white over `key-text` at least 4.5;
- body and muted text, buttons, links and teacher note on the surfaces they use, at least 4.5;
- question number and other text in the key colour, against the floor for its size;
- focus ring, control borders and feedback marks, at least 3.

### 8. Studio and JSON contract

The studio in `showcase/creative.js` gives segments colours that contradict the print matrix. New
default hues: Infantil pink, Fundamental green, EJA orange, Médio by series (1 blue, 2 purple,
3 yellow; blue when no series is given).

`generative-ui.schema.json` keeps its `segment` values and gains four optional fields, so existing
payloads stay valid: `series`, `area`, `stage` and `volume`, with the values of the context contract.
Mapping: `infantil` → `ei`; `medio` with series *n* → `em`*n*; `medio` without a series keeps plain
RSE. An explicit `hue` still wins, so the studio's own presets are moved to the matrix. `fundamental` and `eja` change hue only; they
have no layer context until 2027. `generative-ui.md` is updated with the same table.

### 9. Shipping

- `package.json`: `exports` gains `./learning.css`, `./learning.json` and `./student-edition`; `files` gains `learning`.
- `pack-static.mjs`: `dist/learning.css` and `dist/learning.json` join the static kit.
- `styles.css` does not import the layer. Pages load `styles.css`, then `dist/learning.css`. The
  template loads it through its `ds-base.js`, because `audit` counts the raw colours of any stylesheet
  a template links directly; its reader script joins the runtime files `audit` already skips.
- The static kit also carries `templates/digital-book/`.
- `docs/learning.md` documents the context, the parts and when to use them. `AGENTS.md`,
  `docs/repo-map.md` and `docs/known-gaps.md` point to it.

## Delivery

Three changes, each reviewable and releasable alone, in this order:

| # | Change | Done when |
| --- | --- | --- |
| 1 | **Foundation:** tokens, builder, parts, exceptions, checks, studio colours, docs | `npm run check` passes; an institutional page renders the same as before |
| 2 | **Digital book:** template, reader, student edition | Acceptance list below |
| 3 | **Other formats:** questionnaire, study cards, object opening, deck, story | One placeholder example per format, tested in EI and EM |

The implementation plan covers change 1 first. Changes 2 and 3 get their own plans.

## Acceptance

- Generated files that exist today stay byte-identical in change 1, except the
  manifest, showcase and docs outputs, and the rules text in `brand.json`. No existing token or
  component output changes.
- `test:pages` covers the new template: no console errors, no axe violations, no overflow at 360 px.
- `test:pages` runs only at 1280 and 360 px, so a separate browser check covers the book at 320, 390, 768, 1120 and 1440 px and at 844 × 390 landscape, in EI and EM.
- Keyboard: every reader action works without a mouse, and dialogs return focus.
- The reader passes the prototype's interaction list: resume, stops, highlight, notes, study cards,
  zoom, summary and end of lesson.
- A test proves the student edition contains no teacher node and no answer.
- Isaac reviews the template as an example of application. Rebuilding the FTD chapter on it is
  optional and happens outside this repo.

Before release, on real phones (Android and iPhone): touch selection, pinch zoom and one screen
reader. Simulation did not cover these.

## Left to the builder

File layout inside `learning/`, internal function names, the shape of `contexts.json`, and the
storage keys. None changes what people see or the contracts above.

## Waiting on others

- **FTD:** EI cube (to replace ours) and action icons in vector; permission to reuse graphics and emblems; web licence
  for Filson and Cabrito (Montserrat until then); one acronym each for CHS/CHT and LCT/LGG.
- **Sab.IA team:** where progress and answers are stored, and who checks answers.
