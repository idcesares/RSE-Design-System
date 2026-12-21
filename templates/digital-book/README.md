# Livro digital (example of application)

**An example, not the final book.** This template shows what applying the design system to a digital
book recommends, after the chapter approved with FTD: cover, opening, lessons, Aprofunde and "É hora de
retomar" with study cards; a reading bar with progress and a side tab on a computer, a bar within reach
of the thumb on a phone; help to find the way in a long lesson; marks and answers that stay. FTD and the
Sab.IA team decide the book that ships. The area mark is the cube: FTD's area emblems are not in the
repo.

Every text is a `[placeholder]` and every picture an `<image-slot>` with a shot brief. FTD owns the
content: never write, cut or "improve" it to fit the layout.

Open `index.html` through a local server (the loader fetches files). The context follows the address
for the demo: `?segment=ei&stage=bebes&volume=2`, `?segment=em2&area=mat`, `&audience=teacher`.

## What to replace

| Element | What it is |
| --- | --- |
| `data-rse-segment`, `data-rse-area` or `data-rse-stage`, `data-rse-volume` on `#livro` | The book's context ([docs/learning.md](../../docs/learning.md)) |
| `data-book-name`, `data-book-label` on `#livro` | The chapter's title and short name ("Cap. 2"), shown in the reading bar and the side tab |
| `<section data-book-page data-title="…">` | One page. The first is the cover; `data-title` names it in the summary. `data-lesson` marks a lesson: it gets "Nesta aula" when it has headings, figures or boxes to list, and "Fim da aula" when it has questions or marks |
| `data-book-section="…"` | Names a page that is not a lesson (Abertura, Aprofunde) in the reading bar and the side tab |
| `[data-book-start]` in `[data-book-actions]` | "Começar a ler". The reader adds "Continuar a leitura" next to it |
| `[data-question="id"]` | A question: a `<fieldset>` of options, or a `<textarea>` |
| `[data-cards]` | A set of study cards (`.rse-learning-card`, `data-card="id"`) |
| `data-rse-teacher-only` | Teacher notes and answers. The answer of a question goes in `data-rse-answer` on its teacher note |

The book's parts are in `learning/book.css`, loaded by `ds-base.js`: `.rse-book-cover` (with
`__art`, `__text`, `__body`, `.rse-book-chapters`), `.rse-book-opening` (with `.rse-book-chip`,
`__figs`, `.rse-book-lead`), `.rse-book-corner` and `.rse-book-sheet` for a page, `.rse-book-head` for a
lesson title, `.rse-book-fignum` in a caption, `.rse-book-ribbon` (`--deep` for Aprofunde),
`.rse-book-recap` and `.rse-book-cards` with `.rse-book-term`. This folder's `book.css` keeps only this
example's own touches.

The inline script in `index.html` only fills the demo context and the cover; a real book writes them
in the HTML and keeps the call to `RSE.learning.initBook`.

## The reader and the platform

```js
const book = RSE.learning.initBook(document.getElementById('livro'), {
  id: 'chs-em1-v1-cap2',                 // names what is saved
  storage: { get(key), set(key, value) }, // default: localStorage; blocked storage saves nothing
  checkAnswer: (id, answer) => sabia.check(id, answer), // → { right, feedback } or null; none: no "Conferir"
  checkTimeout: 10000,                    // ms before a check counts as failed
});
```

`storage` is synchronous and keeps strings: `get` returns what `set` was given, or `null`. Call
`initBook` once per book: a second call on the same element throws.

It announces `rse-learning:page`, `rse-learning:answer`, `rse-learning:mark` and
`rse-learning:lesson-end` (once a lesson's end is reached, even with nothing to count) on the book
element. A check that fails or takes over 10 s keeps the answer
and asks the student to try again. The last page ends the chapter, after its own lesson end if it is a lesson:
questions answered in every lesson, marks, and "Responder agora" to the first open question.

## Student edition

The file the student receives must not contain teacher notes or answers. Hiding them is not enough:

```js
import { studentEdition } from '@idcesares/rse-design-system/learning/student-edition';
writeFileSync('aluno.html', studentEdition(readFileSync('professor.html', 'utf8')));
```

It throws when anything teacher-only would remain. In this template the demo "Conferir" lives in a
teacher-only script, so the student edition has no answers and no "Conferir" until the platform
passes `checkAnswer`.

## Not covered yet

Real phones (touch selection, pinch zoom) and a screen reader. Selecting text with the keyboard needs
the browser's caret browsing (F7).
