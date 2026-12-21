# Generative UI & Parametric Learning Objects

This guide defines how AI agents, authoring tools, and educational platforms (such as Sab.IA or
CopilotKit / AG-UI host apps) generate interactive **learning objects** and custom interfaces for
the **Rede Sesc de Educação** without breaking the brand invariants.

## Three tiers of Generative UI

Choose the lowest tier that solves the pedagogical task well:

| Tier | Mechanism | Source of truth | Best for |
| --- | --- | --- | --- |
| **1 · Static Generative UI** | Agent selects existing DS components and fills typed props | `dist/components.json` | Dashboards, enrollment summaries, program cards, FAQs, data tables |
| **2 · Parametric / Declarative Generative UI** | Agent emits a structured JSON spec for a learning object; a DS renderer builds the interactive UI | [generative-ui.schema.json](generative-ui.schema.json) | Quizzes, flashcards, learning paths, concept maps, parametric simulators |
| **3 · Open-ended Generative UI** | Agent authors custom HTML/CSS/SVG/Canvas/WebGL inside a safe brand envelope | [creative-latitude.md](creative-latitude.md), [artifact-craft.md](artifact-craft.md), `starters/artifact.html` | Bespoke simulations, interactive stories, custom 3D labs |

## Brand parameters (shared across all tiers)

Every parametric object accepts a small set of brand parameters that map directly onto the design
system's tokens — keeping surfaces solid, accessible, and consistent without custom colour math:

- **`segment`**: `'infantil' | 'fundamental' | 'medio' | 'eja'` — sets editorial tone guidance and
  suggests a default palette family, the one print uses, which can be overridden.
- **`series`**, **`area`**, **`stage`**, **`volume`** (optional): place the object in a book. They map
  to the teaching context of [../learning.md](../learning.md), as below.
- **`hue`**: `'purple' | 'green' | 'blue' | 'pink' | 'orange' | 'yellow'` — selects the palette
  family (`--rse-color-tint-<hue>`, `--rse-color-tint-<hue>-ink`, `--rse-brand-<hue>`).
- **`motion`**: `'full' | 'reduced'` — maps to `data-rse-motion`; reduced mode disables travel and
  looping while keeping every interaction complete and readable.

| `segment` | `series` | Default `hue` | Teaching context |
| --- | --- | --- | --- |
| `infantil` | | `pink` | `data-rse-segment="ei"`, with `data-rse-stage` from `stage` |
| `medio` | 1, 2, 3 | `blue`, `purple`, `yellow` | `data-rse-segment="em1"`, `"em2"`, `"em3"`, with `data-rse-area` from `area` |
| `medio` | none | `blue` | None: plain RSE |
| `fundamental` | | `green` | None until 2027 |
| `eja` | | `orange` | None until 2027 |

`volume` becomes `data-rse-volume`. An explicit `hue` always wins over the default.

## Parametric learning-object kinds (Tier 2)

The schema in [generative-ui.schema.json](generative-ui.schema.json) defines five learning-object
archetypes designed for Rede Sesc de Educação:

1. **`quiz` — Quiz formativo:** Question stem, optional hint, 2–5 choices, and immediate formative
   feedback per option (explaining *why*, never just "Certo/Errado").
2. **`flashcards` — Baralho de estudo:** Front/back cards with keyboard flip, progress counter, and
   self-assessment (`Dominei` / `Rever depois`).
3. **`timeline` — Trilha de aprendizagem:** Ordered learning steps with status (`done`, `current`,
   `next`), objective, and interactive detail view.
4. **`concept-map` — Mapa conceitual:** Central concept + clickable nodes with explicit relations
   and explanations, accessible via keyboard buttons and live region.
5. **`simulator` — Simulador paramétrico:** Interactive range controls (`parameters`) that update a
   live palette-coloured SVG visualization and computed readout in real time.

## Integrating with CopilotKit Open Generative UI / AG-UI

Because the contract is pure JSON Schema + CSS tokens, it integrates with any agent framework
without coupling the design system to a vendor:

1. **Tool definition:** Register `render_learning_object` with [generative-ui.schema.json](generative-ui.schema.json) as its parameter schema.
2. **Host renderer:** Pass the validated JSON payload to the parametric renderer (see `showcase/creative.js` for the zero-dependency reference implementation) inside a container styled with `@idcesares/rse-design-system/styles.css`.
3. **Guardrails enforced automatically:**
   - Solid palette surfaces and paired `-ink` foregrounds (WCAG 2.2 AA ≥ 4.5:1 body, ≥ 3:1 UI).
   - Montserrat typography, pt-BR sentence case, no emoji, `Icon` glyphs only.
   - Full keyboard support, `aria-live` feedback, ≥ 44 px hit targets, and `data-rse-motion` support.
   - Placeholder/example data explicitly labelled when illustrative.

## Possibility kits: one optional pattern

Tiers 1–3 generate one object or one interface. A **possibility kit** is one more option, for
generating a whole piece (a deck, a report, a campaign set) from the content an agent is given. It
is a template read as a space of possibilities, not as a document to fill in: the kit ships the
archetypes it supports, the rules that combine them, and one complete worked example. The agent
decides which possibilities the content needs; most generated pieces use a fraction of the kit,
and the same content can become several formats.

**Kits accelerate; they do not limit.** The only hard limits in this system are the
[non-negotiables](../non-negotiables.md). A website, a single HTML page, an interactive artifact
or a dashboard does not need a kit: use the templates, the starters, Tiers 1–3 or design from
scratch ([creative-latitude](creative-latitude.md)). Where a kit exists and fits, use it; where it
fits partly, take what helps and invent the rest; where it does not fit, ignore it.

The first kit is [templates/network-deck/](../../templates/network-deck/README.md), for decks: 31
archetypes for presentations inside the Rede, with chapter colour, official patterns, motifs, DS
components at slide scale and entrance motion, plus a written grammar. It is an example of the
shape, not the shape every deck must take.
A kit is a denser vocabulary than the calm editorial canvases of [archetypes.md](archetypes.md):
inside a kit, its README rules replace that file's "fails when" lines (the kit's cover carries a
meta line, its dividers a lead and a topic list). The kit is Tier 1 work: existing archetypes and
components filled with content. A JSON contract for decks, like the learning-object schema, does
not exist yet.

### What a kit contains

| Part | In the reference kit | Why the agent needs it |
| --- | --- | --- |
| Archetype catalog | Every `<section>` carries `data-archetype` and speaker notes saying when to use it | Pick by job, not by look |
| Weights | Each archetype is breath, medium or dense | Sequence for rhythm |
| Positional colour | Chapter order decides the hue; track, tag, agenda and closing follow | Colour is computed, never chosen per slide |
| Brand budget | One motif per slide; official patterns on dividers and proof; generated patterns only where the piece sums itself up, disclosed | Keeps brand presence strong and legal |
| Density limits | Words, items and steps per archetype | Split instead of shrinking type |
| Motion budget | Entrance only, replayed on activation, nothing loops | Motion that serves reading and survives reduced motion |
| Placeholders | Brackets for every unknown; `example` props on components | Nothing invented about Sesc |
| Verification | `npm run check`, `npm run test:pages -- --only=templates --themes=all`, then stepping through every slide (`goTo`) in light, dark and contrast | The agent proves the result, not just produces it |

### Generating from content with a kit

One workable sequence, not a required one:

1. **Read the content and name the job.** Inform, propose, report, convince, celebrate. The job
   picks the skeleton (for a deck: abertura, chapters, encerramento).
2. **Pick the format** from [formats.json](formats.json). One message may need several: a
   16:9 deck for the meeting, an A4 one-pager to leave behind, a 4:5 social card for the announcement.
3. **Map each piece of content to an archetype by its shape.** A single figure is `proof-number`;
   a comparison is `before-after` or `data-table`; a sequence is `journey` or `process`; a place
   distribution is `network-map`; people are `testimonial` or `next-steps`. Content with no matching
   archetype gets a new one, built inside the invariants ([creative-latitude](creative-latitude.md))
   and added to the kit's catalog.
4. **Sequence by weight**, then assign colour by position.
5. **Fill, then cut.** Respect density limits; anything over becomes a new slide or goes to the
   speaker notes. Unknown facts stay as bracketed placeholders.
6. **Verify and disclose.** Run the kit's checks, look at every canvas in every theme, and list
   placeholders, derived hues and generated artwork in the hand-off.

### Beyond the deck

The grammar is not specific to slides. Chapters, positional colour, weights and the brand budget
can carry to an A4 report (chapter = section, divider = section opener), a social carousel (one
archetype per card, the closing row of cubes as the last card) or a poster (one archetype at
poster scale). Someone who wants a kit for another format can borrow the parts table above, start its CSS from the
format's fractions in [formats.json](formats.json) (the reference kit tunes its own short-side
fractions for density, and keeps its 0.085 margin outside the format's 0.05 safe area), and ship
its own worked example and README grammar.
