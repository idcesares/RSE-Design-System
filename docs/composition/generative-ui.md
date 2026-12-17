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
  suggests a default palette family (`green`, `blue`, `orange`, `purple`), which can be overridden.
- **`hue`**: `'purple' | 'green' | 'blue' | 'pink' | 'orange' | 'yellow'` — selects the palette
  family (`--rse-color-tint-<hue>`, `--rse-color-tint-<hue>-ink`, `--rse-brand-<hue>`).
- **`motion`**: `'full' | 'reduced'` — maps to `data-rse-motion`; reduced mode disables travel and
  looping while keeping every interaction complete and readable.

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
