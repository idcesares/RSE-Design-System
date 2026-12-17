/* ─────────────────────────────────────────────────────────────────────────────
   creative.js — chapter 06 of the showcase: Generative UI & Parametric Learning Objects.

   Zero-dependency reference renderer for the Open Generative UI Tier 2 JSON schema
   (docs/composition/generative-ui.schema.json). Renders five interactive learning
   objects parametrically from brand tokens (segment, hue, motion) plus an editable
   JSON spec panel, alongside the three open-ended exemplars.
   ───────────────────────────────────────────────────────────────────────────── */
(() => {
  'use strict';

  const D = window.SHOWCASE_DATA;
  if (!D) return;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const el = (tag, props, ...kids) => {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, '');
      else if (v !== false && v != null) node.setAttribute(k, v);
    });
    kids.flat().forEach((c) => c != null && node.append(c));
    return node;
  };
  const NSV = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs, ...kids) => {
    const n = document.createElementNS(NSV, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (v != null) n.setAttribute(k, String(v)); });
    kids.flat().forEach((c) => c != null && n.append(c));
    return n;
  };

  /* ── Rules readout from brand.json ───────────────────────────────────────── */
  const rules = $('#cr-rules');
  if (rules && D.rules && D.rules.creativeLatitude) {
    rules.textContent = JSON.stringify({ creativeLatitude: D.rules.creativeLatitude }, null, 2);
  }

  /* ── Parametric Learning Object Studio (Open Generative UI Tier 2) ───────── */
  const studioMount = $('#cr-studio');
  if (studioMount) {
    const SEGMENTS = [
      { id: 'infantil', label: 'Infantil', defaultHue: 'green', tone: 'Linguagem sensível e acolhedora' },
      { id: 'fundamental', label: 'Fundamental', defaultHue: 'blue', tone: 'Equilíbrio entre proximidade e clareza' },
      { id: 'medio', label: 'Médio', defaultHue: 'orange', tone: 'Direta e objetiva: escolhas e futuro' },
      { id: 'eja', label: 'EJA', defaultHue: 'purple', tone: 'Respeitosa, prática e sem infantilizar' },
    ];
    const HUES = [
      ['purple', 'Roxo'], ['green', 'Verde'], ['blue', 'Azul'],
      ['pink', 'Rosa'], ['orange', 'Laranja'], ['yellow', 'Amarelo'],
    ];
    const KINDS = [
      ['quiz', 'Quiz formativo'],
      ['flashcards', 'Flashcards'],
      ['timeline', 'Trilha'],
      ['concept-map', 'Mapa conceitual'],
      ['simulator', 'Simulador'],
    ];

    const PRESETS = {
      quiz: {
        kind: 'quiz',
        eyebrow: 'Ciências · exemplo',
        title: 'Por que a água forma gotículas no vidro frio?',
        segment: 'fundamental',
        hue: 'blue',
        motion: 'full',
        question: 'Ao retirar uma garrafa gelada da geladeira, pequenas gotas aparecem do lado de fora. Qual processo explica esse fenômeno?',
        hint: 'Observe de onde vem a água: a garrafa está fechada, então o vapor já estava no ar ao redor.',
        options: [
          { label: 'Evaporação da água de dentro da garrafa', correct: false, feedback: 'A garrafa está fechada: a água líquida não atravessa o vidro. Pense no vapor presente no ar.' },
          { label: 'Condensação do vapor de água presente no ar', correct: true, feedback: 'Correto. Ao encostar na superfície fria, o vapor de água do ar perde calor e passa para o estado líquido.' },
          { label: 'Fusão do gelo na parede externa', correct: false, feedback: 'Fusão é a passagem do sólido para o líquido. Aqui não havia gelo do lado de fora antes.' },
          { label: 'Solidificação imediata do oxigênio', correct: false, feedback: 'O oxigênio não forma água líquida nessa temperatura. O fenômeno envolve o vapor de água do ambiente.' },
        ],
      },
      flashcards: {
        kind: 'flashcards',
        eyebrow: 'Linguagens · exemplo',
        title: 'Figuras de linguagem no cotidiano',
        segment: 'medio',
        hue: 'orange',
        motion: 'full',
        cards: [
          { tag: 'Comparação implícita', front: 'Metáfora', back: 'Transfere sentido entre dois termos sem usar "como". Ex.: "A sala virou uma oficina de ideias."' },
          { tag: 'Substituição por relação', front: 'Metonímia', back: 'Usa a parte pelo todo ou o autor pela obra. Ex.: "Lemos Machado de Assis neste bimestre."' },
          { tag: 'Exagero intencional', front: 'Hipérbole', back: 'Intensifica uma ideia para dar ênfase expressiva. Ex.: "Já revisei este caderno mil vezes."' },
        ],
      },
      timeline: {
        kind: 'timeline',
        eyebrow: 'Projeto de vida · exemplo',
        title: 'Trilha de pesquisa em grupo',
        segment: 'eja',
        hue: 'purple',
        motion: 'full',
        steps: [
          { title: '1. Pergunta norteadora', status: 'done', summary: 'Definir um problema real da comunidade para investigar.', objective: 'Formular uma pergunta clara, verificável e relevante.' },
          { title: '2. Levantamento em campo', status: 'current', summary: 'Entrevistar moradores e registrar dados em tabela simples.', objective: 'Coletar evidências reais sem depender de suposições.' },
          { title: '3. Síntese e visualização', status: 'next', summary: 'Organizar achados em gráficos e pontos-chave.', objective: 'Transformar dados brutos em argumento legível.' },
          { title: '4. Apresentação aberta', status: 'next', summary: 'Compartilhar propostas com a turma e a unidade.', objective: 'Comunicar conclusões com clareza e escuta ativa.' },
        ],
      },
      'concept-map': {
        kind: 'concept-map',
        eyebrow: 'Educação financeira · exemplo',
        title: 'Como organizar um orçamento mensal',
        segment: 'medio',
        hue: 'green',
        motion: 'full',
        center: 'Orçamento mensal',
        nodes: [
          { label: 'Entradas', relation: 'alimenta', detail: 'Tudo o que entra no mês: salário, bolsa, trabalhos eventuais. Base real antes de planejar gastos.' },
          { label: 'Despesas fixas', relation: 'compromete', detail: 'Compromissos recorrentes como moradia, transporte e alimentação essencial.' },
          { label: 'Reserva', relation: 'protege', detail: 'Parcela separada para imprevistos e metas de médio prazo, antes dos gastos variáveis.' },
          { label: 'Escolhas variáveis', relation: 'equilibra', detail: 'Lazer e compras pontuais ajustados ao que sobra depois das prioridades.' },
        ],
      },
      simulator: {
        kind: 'simulator',
        eyebrow: 'Matemática · exemplo',
        title: 'Explorador de frações e proporção',
        segment: 'fundamental',
        hue: 'purple',
        motion: 'full',
        description: 'Ajuste numerador e denominador para ver a fração, sua forma simplificada e o percentual na barra visual.',
        parameters: [
          { id: 'num', label: 'Partes selecionadas (numerador)', min: 0, max: 12, step: 1, value: 3, unit: '' },
          { id: 'den', label: 'Total de partes (denominador)', min: 1, max: 12, step: 1, value: 8, unit: '' },
        ],
      },
    };

    const clone = (v) => JSON.parse(JSON.stringify(v));
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

    let spec = clone(PRESETS.quiz);

    const stage = el('div', { class: 'cr-oa-stage', id: 'cr-stage', 'data-rse-motion': 'full' });
    const preview = el('div', { class: 'cr-oa-preview' });
    const jsonInput = el('textarea', { class: 'cr-json-editor', spellcheck: 'false', 'aria-label': 'Especificação JSON do objeto de aprendizagem' });
    const jsonStatus = el('p', { class: 'cr-json-status', 'aria-live': 'polite' });

    const hueVars = (hue) => {
      const safe = HUES.some(([id]) => id === hue) ? hue : 'purple';
      return `--oa-tint:var(--rse-color-tint-${safe});--oa-ink:var(--rse-color-tint-${safe}-ink);--oa-accent:var(--rse-brand-${safe});--oa-accent-dark:var(--rse-brand-${safe}-dark)`;
    };

    /* ── Renderers for each Tier 2 learning object kind ────────────────────── */
    function renderQuiz(s) {
      let chosen = -1;
      let hintOpen = false;
      const body = el('div', { class: 'cr-oa-body' });
      const feedback = el('div', { class: 'cr-oa-feedback', 'aria-live': 'polite' });
      const hintBox = el('p', { class: 'cr-oa-hint', hidden: true, text: s.hint || '' });
      const opts = Array.isArray(s.options) ? s.options : [];
      const buttons = opts.map((opt, idx) => {
        const btn = el('button', { type: 'button', class: 'cr-oa-opt', 'aria-pressed': 'false' },
          el('span', { class: 'cr-oa-opt__key', text: String.fromCharCode(65 + idx) }),
          el('span', { text: opt.label || '' }));
        btn.addEventListener('click', () => {
          chosen = idx;
          buttons.forEach((b, i) => {
            b.setAttribute('aria-pressed', String(i === chosen));
            b.classList.toggle('is-correct', i === chosen && !!opts[i].correct);
            b.classList.toggle('is-wrong', i === chosen && !opts[i].correct);
          });
          feedback.className = 'cr-oa-feedback ' + (opt.correct ? 'is-ok' : 'is-warn');
          feedback.replaceChildren(
            el('b', { text: opt.correct ? 'Resposta certa' : 'Quase lá — revise o conceito' }),
            el('p', { text: opt.feedback || '' })
          );
        });
        return btn;
      });
      body.append(el('p', { class: 'cr-oa-question', text: s.question || '' }));
      if (s.hint) {
        const hintBtn = el('button', { type: 'button', class: 'cr-oa-link', 'aria-expanded': 'false', text: 'Mostrar dica' });
        hintBtn.addEventListener('click', () => {
          hintOpen = !hintOpen;
          hintBox.hidden = !hintOpen;
          hintBtn.setAttribute('aria-expanded', String(hintOpen));
          hintBtn.textContent = hintOpen ? 'Ocultar dica' : 'Mostrar dica';
        });
        body.append(hintBtn, hintBox);
      }
      body.append(el('div', { class: 'cr-oa-opts', role: 'group', 'aria-label': 'Alternativas' }, buttons), feedback);
      return body;
    }

    function renderFlashcards(s) {
      const cards = Array.isArray(s.cards) && s.cards.length ? s.cards : [{ front: 'Conceito', back: 'Explicação' }];
      let index = 0;
      let flipped = false;
      let mastered = 0;
      const body = el('div', { class: 'cr-oa-body' });
      const status = el('div', { class: 'cr-oa-meta', 'aria-live': 'polite' });
      const rail = el('div', { class: 'cr-oa-rail' });
      const bar = el('div', { class: 'cr-oa-bar' });
      rail.append(bar);
      const cardBtn = el('button', { type: 'button', class: 'cr-oa-flashcard', 'aria-pressed': 'false' });
      const controls = el('div', { class: 'cr-row' });

      const paint = () => {
        const done = index >= cards.length;
        bar.style.width = `${Math.round((Math.min(index, cards.length) / cards.length) * 100)}%`;
        if (done) {
          status.textContent = `Baralho concluído: ${mastered} de ${cards.length} dominados.`;
          cardBtn.hidden = true;
          const restart = el('button', { type: 'button', class: 'cr-button cr-button--solid', text: 'Estudar novamente' });
          restart.addEventListener('click', () => { index = 0; flipped = false; mastered = 0; cardBtn.hidden = false; paint(); });
          controls.replaceChildren(restart);
          return;
        }
        const c = cards[index];
        status.textContent = `Cartão ${index + 1} de ${cards.length} · ${mastered} dominado(s)`;
        cardBtn.setAttribute('aria-pressed', String(flipped));
        cardBtn.classList.toggle('is-flipped', flipped);
        cardBtn.replaceChildren(
          el('span', { class: 'cr-oa-badge', text: flipped ? 'Verso · explicação' : (c.tag || 'Frente · conceito') }),
          el('strong', { class: 'cr-oa-flashcard__text', text: flipped ? c.back : c.front }),
          el('span', { class: 'cr-oa-flashcard__cue', text: flipped ? 'Clique para voltar à frente' : 'Clique ou pressione Enter para virar' })
        );
        const reviewBtn = el('button', { type: 'button', class: 'cr-button', text: 'Rever depois' });
        const okBtn = el('button', { type: 'button', class: 'cr-button cr-button--solid', text: 'Dominei' });
        reviewBtn.addEventListener('click', () => { index++; flipped = false; paint(); });
        okBtn.addEventListener('click', () => { mastered++; index++; flipped = false; paint(); });
        controls.replaceChildren(reviewBtn, okBtn);
      };
      cardBtn.addEventListener('click', () => { flipped = !flipped; paint(); });
      body.append(status, rail, cardBtn, controls);
      paint();
      return body;
    }

    function renderTimeline(s) {
      const steps = Array.isArray(s.steps) && s.steps.length ? s.steps : [];
      let active = Math.max(0, steps.findIndex((st) => st.status === 'current'));
      const STATUS_PT = { done: 'Concluída', current: 'Em andamento', next: 'Próxima' };
      const body = el('div', { class: 'cr-oa-body' });
      const detail = el('div', { class: 'cr-oa-detail', 'aria-live': 'polite' });
      const list = el('div', { class: 'cr-oa-steps', role: 'group', 'aria-label': 'Etapas da trilha' });
      const btns = steps.map((st, i) => {
        const b = el('button', { type: 'button', class: 'cr-oa-step', 'aria-pressed': String(i === active) },
          el('span', { class: 'cr-oa-badge', text: STATUS_PT[st.status] || 'Etapa' }),
          el('b', { text: st.title || '' }));
        b.addEventListener('click', () => { active = i; paint(); });
        return b;
      });
      list.append(...btns);
      const paint = () => {
        btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)));
        const st = steps[active];
        if (!st) return;
        detail.replaceChildren(
          el('b', { text: st.title || '' }),
          el('p', { text: st.summary || '' }),
          st.objective ? el('p', { class: 'cr-oa-objective', text: `Objetivo: ${st.objective}` }) : null
        );
      };
      body.append(list, detail);
      paint();
      return body;
    }

    function renderConceptMap(s) {
      const nodes = Array.isArray(s.nodes) ? s.nodes : [];
      let active = 0;
      const body = el('div', { class: 'cr-oa-body' });
      const detail = el('div', { class: 'cr-oa-detail', 'aria-live': 'polite' });
      const center = el('div', { class: 'cr-oa-center', text: s.center || s.title });
      const grid = el('div', { class: 'cr-oa-nodes', role: 'group', 'aria-label': 'Conceitos relacionados' });
      const btns = nodes.map((nd, i) => {
        const b = el('button', { type: 'button', class: 'cr-oa-node', 'aria-pressed': String(i === active) },
          el('span', { class: 'cr-oa-node__rel', text: nd.relation || 'liga-se a' }),
          el('b', { text: nd.label || '' }));
        b.addEventListener('click', () => { active = i; paint(); });
        return b;
      });
      grid.append(...btns);
      const paint = () => {
        btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)));
        const nd = nodes[active];
        if (!nd) return;
        detail.replaceChildren(
          el('b', { text: `${nd.label} (${nd.relation} ${s.center || 'o tema'})` }),
          el('p', { text: nd.detail || '' })
        );
      };
      body.append(center, grid, detail);
      paint();
      return body;
    }

    function renderSimulator(s) {
      const params = (Array.isArray(s.parameters) ? s.parameters : []).map((p) => ({ ...p }));
      const body = el('div', { class: 'cr-oa-body' });
      if (s.description) body.append(el('p', { class: 'cr-oa-question', text: s.description }));
      const readout = el('div', { class: 'cr-oa-readout', 'aria-live': 'polite' });
      const viz = el('div', { class: 'cr-oa-viz' });
      const sliders = el('div', { class: 'cr-oa-sliders' });

      const paint = () => {
        const numP = params[0] || { value: 3, max: 12 };
        const denP = params[1] || { value: 8, max: 12 };
        const den = Math.max(1, Math.round(denP.value));
        const num = Math.max(0, Math.min(den, Math.round(numP.value)));
        const g = gcd(num, den);
        const pct = Math.round((num / den) * 100);
        readout.replaceChildren(
          el('div', { class: 'cr-oa-kpi' }, el('strong', { text: `${num}/${den}` }), el('span', { text: 'Fração' })),
          el('div', { class: 'cr-oa-kpi' }, el('strong', { text: `${num / g}/${den / g}` }), el('span', { text: 'Simplificada' })),
          el('div', { class: 'cr-oa-kpi' }, el('strong', { text: `${pct}%` }), el('span', { text: 'Proporção' }))
        );
        const w = 480;
        const gap = 6;
        const cellW = (w - gap * (den - 1)) / den;
        const rects = Array.from({ length: den }, (_, i) => sv('rect', {
          x: (i * (cellW + gap)).toFixed(2), y: 8, width: Math.max(4, cellW).toFixed(2), height: 64, rx: 10,
          fill: i < num ? 'var(--oa-accent)' : 'var(--rse-color-surface-sunken)',
          stroke: 'var(--oa-ink)', 'stroke-width': i < num ? 0 : 1.5, 'stroke-opacity': i < num ? 0 : 0.35,
        }));
        viz.replaceChildren(sv('svg', { viewBox: `0 0 ${w} 80`, role: 'img', 'aria-label': `Barra dividida em ${den} partes iguais, com ${num} selecionadas (${pct}%)` }, rects));
      };

      params.forEach((p, idx) => {
        const valSpan = el('strong', { text: `${p.value}${p.unit || ''}` });
        const input = el('input', { type: 'range', min: p.min, max: p.max, step: p.step || 1, value: p.value });
        input.addEventListener('input', () => {
          p.value = Number(input.value);
          valSpan.textContent = `${p.value}${p.unit || ''}`;
          spec.parameters[idx].value = p.value;
          syncJson();
          paint();
        });
        sliders.append(el('label', { class: 'cr-oa-slider' },
          el('span', { class: 'cr-oa-slider__head' }, el('span', { text: p.label }), valSpan),
          input));
      });
      body.append(viz, readout, sliders);
      paint();
      return body;
    }

    function renderObject() {
      const seg = SEGMENTS.find((x) => x.id === spec.segment) || SEGMENTS[1];
      const hue = spec.hue || seg.defaultHue;
      stage.setAttribute('data-rse-motion', spec.motion === 'reduced' ? 'reduced' : 'full');

      const header = el('header', { class: 'cr-oa-head' },
        el('div', { class: 'cr-oa-tags' },
          el('span', { class: 'cr-oa-eyebrow', text: spec.eyebrow || 'Objeto de aprendizagem' }),
          el('span', { class: 'cr-oa-seg-pill', text: `${seg.label} · ${seg.tone}` })),
        el('h3', { class: 'cr-oa-title', text: spec.title || 'Objeto sem título' }));

      let content;
      if (spec.kind === 'quiz') content = renderQuiz(spec);
      else if (spec.kind === 'flashcards') content = renderFlashcards(spec);
      else if (spec.kind === 'timeline') content = renderTimeline(spec);
      else if (spec.kind === 'concept-map') content = renderConceptMap(spec);
      else if (spec.kind === 'simulator') content = renderSimulator(spec);
      else content = el('p', { class: 'cr-tech', text: `Tipo desconhecido: ${spec.kind}` });

      const card = el('article', { class: 'cr-oa-card', style: hueVars(hue) }, header, content);
      preview.replaceChildren(card);
    }

    function syncJson() {
      jsonInput.value = JSON.stringify(spec, null, 2);
      jsonStatus.textContent = 'JSON válido — edite qualquer campo para regenerar o objeto ao vivo.';
      jsonStatus.classList.remove('is-error');
    }

    /* ── Studio Controls ─────────────────────────────────────────────────────── */
    const kindBtns = KINDS.map(([id, label]) => {
      const b = el('button', { type: 'button', class: 'cr-pill', 'aria-pressed': String(spec.kind === id), text: label });
      b.addEventListener('click', () => {
        const currentMotion = spec.motion;
        spec = clone(PRESETS[id]);
        spec.motion = currentMotion;
        syncControls(); syncJson(); renderObject();
      });
      return [id, b];
    });

    const segBtns = SEGMENTS.map((s) => {
      const b = el('button', { type: 'button', class: 'cr-pill', 'aria-pressed': String(spec.segment === s.id), text: s.label });
      b.addEventListener('click', () => {
        spec.segment = s.id;
        spec.hue = s.defaultHue;
        syncControls(); syncJson(); renderObject();
      });
      return [s.id, b];
    });

    const hueBtns = HUES.map(([id, label]) => {
      const b = el('button', { type: 'button', class: 'cr-pill', 'aria-pressed': String(spec.hue === id) },
        el('span', { class: 'cr-dot', style: `background:var(--rse-brand-${id})` }), label);
      b.addEventListener('click', () => {
        spec.hue = id;
        syncControls(); syncJson(); renderObject();
      });
      return [id, b];
    });

    const motionBtns = [['full', 'Completo'], ['reduced', 'Reduzido']].map(([id, label]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(spec.motion === id), text: label });
      b.addEventListener('click', () => {
        spec.motion = id;
        syncControls(); syncJson(); renderObject();
      });
      return [id, b];
    });

    function syncControls() {
      kindBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', String(spec.kind === id)));
      segBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', String(spec.segment === id)));
      hueBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', String(spec.hue === id)));
      motionBtns.forEach(([id, b]) => b.setAttribute('aria-pressed', String((spec.motion || 'full') === id)));
    }

    jsonInput.addEventListener('input', () => {
      try {
        const parsed = JSON.parse(jsonInput.value);
        if (!parsed || typeof parsed !== 'object' || !parsed.kind) throw new Error('Informe "kind" e "title".');
        spec = parsed;
        jsonStatus.textContent = 'JSON válido — objeto atualizado.';
        jsonStatus.classList.remove('is-error');
        syncControls();
        renderObject();
      } catch (err) {
        jsonStatus.textContent = `JSON incompleto ou inválido: ${err.message}`;
        jsonStatus.classList.add('is-error');
      }
    });

    const copyBtn = el('button', { type: 'button', class: 'cr-button cr-button--solid', text: 'Copiar JSON' });
    copyBtn.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(jsonInput.value);
      copyBtn.textContent = 'Copiado';
      setTimeout(() => { copyBtn.textContent = 'Copiar JSON'; }, 1400);
    });
    const resetBtn = el('button', { type: 'button', class: 'cr-button', text: 'Restaurar exemplo' });
    resetBtn.addEventListener('click', () => {
      spec = clone(PRESETS[spec.kind] || PRESETS.quiz);
      syncControls(); syncJson(); renderObject();
    });

    const controlsBar = el('div', { class: 'sc-panel cr-studio-controls' },
      el('div', { class: 'cr-control-group' },
        el('span', { class: 'cr-control-label', text: 'Objeto de aprendizagem' }),
        el('div', { class: 'cr-pills', role: 'group', 'aria-label': 'Tipo de objeto de aprendizagem' }, kindBtns.map(([, b]) => b))),
      el('div', { class: 'cr-control-row' },
        el('div', { class: 'cr-control-group' },
          el('span', { class: 'cr-control-label', text: 'Segmento' }),
          el('div', { class: 'cr-pills', role: 'group', 'aria-label': 'Segmento educacional' }, segBtns.map(([, b]) => b))),
        el('div', { class: 'cr-control-group' },
          el('span', { class: 'cr-control-label', text: 'Família de cor' }),
          el('div', { class: 'cr-pills', role: 'group', 'aria-label': 'Família de cor' }, hueBtns.map(([, b]) => b))),
        el('div', { class: 'cr-control-group' },
          el('span', { class: 'cr-control-label', text: 'Movimento' }),
          el('div', { class: 'cr-seg', role: 'group', 'aria-label': 'Preferência de movimento' }, motionBtns.map(([, b]) => b)))));

    const jsonPanel = el('div', { class: 'sc-panel cr-json-panel' },
      el('div', { class: 'cr-json-head' },
        el('b', { text: 'Especificação JSON (Open Generative UI)' }),
        el('div', { class: 'cr-row' }, resetBtn, copyBtn)),
      jsonInput,
      jsonStatus);

    stage.append(preview, jsonPanel);
    studioMount.append(controlsBar, stage);
    syncControls();
    syncJson();
    renderObject();
  }

  /* ── Whole pieces: the three creative exemplars, running ─────────────────── */
  const piecesMount = $('#cr-pieces');
  if (piecesMount) {
    const PIECES = [
      ['Apresentação de resultados', '../docs/composition/creative-exemplars/results-pitch.html', 'Apresentação de exemplo com painel, gráfico que se desenha e transições entre slides. Setas navegam.', false],
      ['Cartões de estudo', '../docs/composition/creative-exemplars/flashcards.html', 'Baralho de vocabulário: vire, arraste ou use as teclas 1 e 2.', true],
      ['Mapa em órbita', '../docs/composition/creative-exemplars/org-orbit.html', 'A organização como órbita: escolha um ponto e veja o caminho até o centro.', false],
    ];
    const iframe = el('iframe', { title: PIECES[0][0], loading: 'lazy' });
    const frame = el('div', { class: 'cr-frame' }, iframe);
    const open = el('a', { class: 'cr-open', target: '_blank', rel: 'noopener', text: 'Abrir em tela cheia' });
    const caption = el('p', { class: 'cr-tech' });
    const tabs = PIECES.map(([label, src, text, tall]) => {
      const b = el('button', { type: 'button', class: 'cr-button', 'aria-pressed': 'false', text: label });
      b.addEventListener('click', () => {
        tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
        iframe.title = label; iframe.src = src; open.href = src; caption.textContent = text;
        frame.classList.toggle('cr-frame--tall', tall);
      });
      return b;
    });
    piecesMount.append(el('div', { class: 'cr-tabs', role: 'group', 'aria-label': 'Peça' }, tabs, open), frame, caption);
    tabs[0].click();
  }
})();
