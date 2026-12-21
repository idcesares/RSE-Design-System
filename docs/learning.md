# Teaching material — the learning layer

The look of the Rede's teaching material: digital books, learning objects (OED), questionnaires, study
cards, decks, stories and pages that belong to a book. It carries the print identity approved with
FTD, and switches on only inside a context. The rest of the system does not change.

**Use it** when the piece belongs to a book or a lesson. **Do not use it** for institutional pages,
campaigns or enrollment: those keep the standard look.

Who does what: FTD owns the content. Sab.IA owns contrast settings, text size and embedding. This
layer owns form. Never write, cut or "improve" lesson content to fit a layout.

## Load it

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="dist/learning.css">
```

In that order. Through npm: `@idcesares/rse-design-system/learning.css`. `styles.css` does not import it.
Start from [starters/learning-material.html](../starters/learning-material.html), which shows every
part and takes its context from the address (`?segment=ei&stage=bebes&volume=2`). To show the layer to
someone, chapter 05 of the showcase ([showcase/index.html#material-didatico](../showcase/index.html#material-didatico)) runs it live.

## Declare the context

Once, on the element that wraps the material. Every RSE component inside it follows.

```html
<main data-rse-segment="em1" data-rse-area="lct" data-rse-volume="1">…</main>
```

| Attribute | Values | Sets |
| --- | --- | --- |
| `data-rse-segment` (required) | `ei`, `em1`, `em2`, `em3` | The layer itself, and the segment or series colour |
| `data-rse-area` (EM only) | `lct`, `mat`, `cnt`, `chs` | The key colour: subject area |
| `data-rse-stage` (EI only) | `bebes`, `bem-pequenas-1`, `bem-pequenas-2`, `pequenas-1`, `pequenas-2` | The key colour: age stage |
| `data-rse-volume` | EM `1` to `4`, EI `1` and `2`. Default `1` | The volume colour |
| `data-rse-audience` | `teacher` | Shows `.rse-learning-note` |

All of them go on the same element, and contexts do not nest: put an Infantil piece and a Médio piece side
by side, never one inside the other. Without an area or a stage the key is indigo. Fundamental and EJA
have no context until their books exist (2027): use plain RSE.

Inside a context the action colour is indigo, the material paints its own white page and there is **one theme**:
`data-rse-theme` has no effect. Do not add a dark or high-contrast version. The platform does that.

## Colours

Read the slots, never a literal: `--rse-learning-key` (decoration and large shapes),
`--rse-learning-key-text` (text), `--rse-learning-key-plate` (tint), `--rse-learning-on-key` (large
text on the key), `--rse-learning-segment` with `-light` and `-dark`, `--rse-learning-volume`
(decoration only), `--rse-learning-common` (indigo), `--rse-learning-cream`, `--rse-learning-teacher`,
`--rse-learning-right`, `--rse-learning-wrong`, `--rse-learning-blend`.

Outside a browser, `dist/learning.json` lists the 72 contexts resolved to hex, and the CMYK of
the colours that have one in print.

## Parts

| Part | Markup |
| --- | --- |
| Label | `<p class="rse-learning-label">Objeto digital</p>` |
| Title, with the volume rule | `<h1 class="rse-learning-title">…</h1><span class="rse-learning-rule"></span>` |
| Section tag | `<h2 class="rse-learning-tag"><span>Pratique</span></h2>`, or `rse-learning-tag--key` for the area colour |
| Text a child reads (EI) | `<p class="rse-learning-child">…</p>`: capitals, a literacy criterion. Type the text normally |
| Field | `<div class="rse-learning-field">…</div>`: cube mesh. Text goes on a solid panel inside |
| Cover | `<div class="rse-learning-cover">` + `coverSvg(…)` + `</div>` |
| Cube, on a plate | `<div class="rse-learning-plate"><span class="rse-learning-cube">` + `cubeSvg(…)` + `</span></div>` |
| Hexagon | `<span class="rse-learning-hex">1</span>` |
| Actions | `<ul class="rse-learning-actions"><li><span class="rse-learning-hex">icon</span>Desenhar</li></ul>` |
| Box | `<section class="rse-learning-box">`, plus `rse-learning-box--framed` or `rse-learning-box--talk` |
| Teacher note | `<p class="rse-learning-note"><strong>Orientação</strong>…</p>` |
| Object card | `rse-learning-object` with `rse-learning-object__text` and an RSE button |
| Question | `rse-learning-question`, `rse-learning-question__head`, `rse-learning-number`, `rse-learning-options` (a `<fieldset>`), `rse-learning-option` as the `className` of an RSE `Radio` or `Checkbox` |
| Illustrated option (EI) | `rse-learning-option__pic` as the first child of the option. Static markup only: the React `Radio` has no place for it |
| Answer | `data-result="right"` or `"wrong"` on the option, with `rse-learning-option__mark` (icon and word) as its last child, and `rse-learning-result` with an icon and words. In React, pass `data-result` to the `Radio` and put the mark in its `label`. Colour alone is not enough |
| Study card | Below |

Copy questions and cards from the starter: it has the complete markup. The study card needs a few lines
of script, which the page provides:

```html
<button type="button" class="rse-learning-card" aria-pressed="false">
  <span class="rse-learning-card__turn">
    <span class="rse-learning-card__face" aria-hidden="false">Pergunta <span class="rse-learning-card__action">Virar</span></span>
    <span class="rse-learning-card__face rse-learning-card__face--back rse-learning-field" aria-hidden="true">
      <span class="rse-learning-card__inner">Resposta <span class="rse-learning-card__action">Voltar</span></span>
    </span>
  </span>
</button>
```

```js
document.querySelectorAll('.rse-learning-card').forEach((card) => card.addEventListener('click', () => {
  const back = card.getAttribute('aria-pressed') !== 'true';
  const [front, verso] = card.querySelectorAll('.rse-learning-card__face');
  card.setAttribute('aria-pressed', back);
  front.setAttribute('aria-hidden', back);
  verso.setAttribute('aria-hidden', !back);
}));
```

**Student edition.** Without `data-rse-audience="teacher"` the notes are hidden, but they are still in
the file. Hiding is not protection: the student file must be generated without teacher notes and answers.

## Digital book

[templates/digital-book/](../templates/digital-book/README.md) is an example of applying the layer to a
book, not the final book, laid out after the chapter approved with FTD: cover, opening, lessons,
Aprofunde, "É hora de retomar"; reading bar, side tab, summary drawer, "Continuar a leitura", "Nesta
aula", end of lesson and of chapter, marks, notes, figures in full screen, questions and study cards. The reader is `learning/book.js`
(`RSE.learning.initBook` in a static page) with `learning/book.css`; it talks to the platform through
`storage` and `checkAnswer`. Teacher material carries `data-rse-teacher-only` and
`learning/student-edition.mjs` removes it from the student file.

## Cube and cover

`learning/artwork.js` draws both as SVG text. They take their colours from the context around them.

```js
import { cubeSvg, coverSvg } from '@idcesares/rse-design-system/learning/artwork';

cubeSvg({ segment: 'em1', id: 'cubo-1' });
coverSvg({ segment: 'em1', id: 'capa', volume: 1, lines: ['CIÊNCIAS', 'HUMANAS', 'E SOCIAIS APLICADAS'],
  logoHref: 'assets/logos/wordmark-white.svg', label: 'Capa: Ciências Humanas, 1ª série, volume 1' });
```

In a static page, load `dist/learning.js` and use `RSE.learning.cubeSvg` and `RSE.learning.coverSvg`.

- `id` must be unique in the page: it names the gradients.
- `label` is required: it is what a screen reader says.
- `lines` is the subject (EM, up to three) or the age stage (EI, two).
- `teacher: true` adds the "Livro do professor" mark. Leave it out of the student edition.
- The cover is an image. Say the subject and the volume in text too: some of its small lettering follows
  print and misses the contrast floor.

The EM cube is the official `bar` construction. The EI cube and mesh are ours, derived from the print
guide, until FTD sends the vector ([known gaps](https://github.com/idcesares/RSE-Design-System/blob/main/docs/known-gaps.md)).

## Change it

Colours live in `tokens/src/learning/`, parts in `learning/parts.css`, cube shapes in
`scripts/lib/learning-artwork.mjs`. Then `npm run sync && npm run check && npm run test:learning`.
A part that puts text on a new surface adds its pair to `PAIRS` in `scripts/lib/learning.mjs`.
