/* ─────────────────────────────────────────────────────────────────────────────
   creative.js — chapter 06 of the showcase: Generative UI & Parametric Learning Objects.

   Zero-dependency reference renderer for the Open Generative UI Tier 2 JSON schema
   (docs/composition/generative-ui.schema.json). Renders five rich interactive learning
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

  /* ── Parametric SVG diagrams (palette tokens only, solid geometry) ───────── */
  function diagramSvg(kind) {
    if (kind === 'bridge') {
      return sv('svg', { viewBox: '0 0 220 76', 'aria-hidden': 'true', class: 'cr-oa-svg' },
        sv('circle', { cx: 46, cy: 38, r: 22, fill: 'var(--oa-tint)', stroke: 'var(--oa-accent)', 'stroke-width': 2.5 }),
        sv('circle', { cx: 174, cy: 38, r: 22, fill: 'var(--oa-accent)' }),
        sv('path', { d: 'M72 38 C98 12, 122 12, 148 38', fill: 'none', stroke: 'var(--oa-ink)', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }),
        sv('circle', { cx: 110, cy: 19, r: 5, fill: 'var(--oa-ink)' }),
        sv('text', { x: 46, y: 42, 'text-anchor': 'middle', fill: 'var(--oa-ink)', 'font-size': 11, 'font-weight': 700 }, 'A'),
        sv('text', { x: 174, y: 42, 'text-anchor': 'middle', fill: 'var(--rse-brand-ink)', 'font-size': 11, 'font-weight': 700 }, 'B'));
    }
    if (kind === 'parts') {
      return sv('svg', { viewBox: '0 0 220 76', 'aria-hidden': 'true', class: 'cr-oa-svg' },
        sv('rect', { x: 26, y: 14, width: 168, height: 48, rx: 12, fill: 'var(--oa-tint)', stroke: 'var(--oa-ink)', 'stroke-width': 1.5, 'stroke-opacity': 0.35 }),
        sv('rect', { x: 34, y: 22, width: 46, height: 32, rx: 8, fill: 'var(--oa-accent)' }),
        sv('rect', { x: 88, y: 22, width: 44, height: 32, rx: 8, fill: 'var(--rse-color-surface-card)', stroke: 'var(--oa-ink)', 'stroke-width': 1.5, 'stroke-opacity': 0.3 }),
        sv('rect', { x: 140, y: 22, width: 46, height: 32, rx: 8, fill: 'var(--rse-color-surface-card)', stroke: 'var(--oa-ink)', 'stroke-width': 1.5, 'stroke-opacity': 0.3 }),
        sv('path', { d: 'M57 10 L57 20', stroke: 'var(--oa-ink)', 'stroke-width': 2 }));
    }
    if (kind === 'scale') {
      return sv('svg', { viewBox: '0 0 220 76', 'aria-hidden': 'true', class: 'cr-oa-svg' },
        sv('rect', { x: 28, y: 44, width: 22, height: 22, rx: 6, fill: 'var(--oa-tint)', stroke: 'var(--oa-ink)', 'stroke-width': 1.5 }),
        sv('rect', { x: 64, y: 30, width: 32, height: 36, rx: 8, fill: 'var(--oa-accent-light)' }),
        sv('rect', { x: 112, y: 10, width: 80, height: 56, rx: 12, fill: 'var(--oa-accent)' }),
        sv('path', { d: 'M42 36 L104 16', stroke: 'var(--oa-ink)', 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
    }
    if (kind === 'condensation') {
      return sv('svg', { viewBox: '0 0 320 84', role: 'img', 'aria-label': 'Esquema: vapor no ar encontra a superfície fria e forma gotículas líquidas', class: 'cr-oa-svg cr-oa-svg--wide' },
        sv('rect', { x: 16, y: 14, width: 88, height: 56, rx: 12, fill: 'var(--oa-tint)' }),
        sv('text', { x: 60, y: 39, 'text-anchor': 'middle', fill: 'var(--oa-ink)', 'font-size': 11, 'font-weight': 700 }, 'Vapor no ar'),
        sv('text', { x: 60, y: 55, 'text-anchor': 'middle', fill: 'var(--oa-ink)', 'font-size': 10 }, 'mais quente'),
        sv('path', { d: 'M112 42 L144 42', stroke: 'var(--oa-ink)', 'stroke-width': 2.5 }),
        sv('polygon', { points: '144,37 154,42 144,47', fill: 'var(--oa-ink)' }),
        sv('rect', { x: 160, y: 14, width: 144, height: 56, rx: 12, fill: 'var(--oa-accent)' }),
        sv('circle', { cx: 184, cy: 36, r: 6, fill: 'var(--rse-brand-white)' }),
        sv('circle', { cx: 196, cy: 52, r: 4.5, fill: 'var(--rse-brand-white)' }),
        sv('text', { x: 244, y: 39, 'text-anchor': 'middle', fill: 'var(--rse-brand-ink)', 'font-size': 11, 'font-weight': 800 }, 'Superfície fria'),
        sv('text', { x: 244, y: 55, 'text-anchor': 'middle', fill: 'var(--rse-brand-ink)', 'font-size': 10 }, 'gotículas líquidas'));
    }
    if (kind === 'states') {
      return sv('svg', { viewBox: '0 0 320 84', role: 'img', 'aria-label': 'Esquema: sólido, líquido e gasoso conforme ganho de energia térmica', class: 'cr-oa-svg cr-oa-svg--wide' },
        sv('rect', { x: 14, y: 18, width: 82, height: 48, rx: 10, fill: 'var(--oa-tint)', stroke: 'var(--oa-ink)', 'stroke-width': 1.5 }),
        sv('text', { x: 55, y: 46, 'text-anchor': 'middle', fill: 'var(--oa-ink)', 'font-size': 11, 'font-weight': 700 }, 'Sólido'),
        sv('path', { d: 'M100 42 L114 42', stroke: 'var(--oa-ink)', 'stroke-width': 2 }),
        sv('rect', { x: 118, y: 18, width: 84, height: 48, rx: 10, fill: 'var(--oa-accent-light)' }),
        sv('text', { x: 160, y: 46, 'text-anchor': 'middle', fill: 'var(--rse-brand-ink)', 'font-size': 11, 'font-weight': 800 }, 'Líquido'),
        sv('path', { d: 'M206 42 L220 42', stroke: 'var(--oa-ink)', 'stroke-width': 2 }),
        sv('rect', { x: 224, y: 18, width: 82, height: 48, rx: 10, fill: 'var(--oa-accent)' }),
        sv('text', { x: 265, y: 46, 'text-anchor': 'middle', fill: 'var(--rse-brand-ink)', 'font-size': 11, 'font-weight': 800 }, 'Gasoso'));
    }
    return sv('svg', { viewBox: '0 0 220 76', 'aria-hidden': 'true', class: 'cr-oa-svg' },
      sv('circle', { cx: 110, cy: 38, r: 24, fill: 'none', stroke: 'var(--oa-accent)', 'stroke-width': 4, 'stroke-dasharray': '28 8' }),
      sv('circle', { cx: 110, cy: 38, r: 8, fill: 'var(--oa-ink)' }));
  }

  /* ── Parametric Learning Object Studio (Open Generative UI Tier 2) ───────── */
  const studioMount = $('#cr-studio');
  if (studioMount) {
    const SEGMENTS = [
      { id: 'infantil', label: 'Infantil', defaultHue: 'pink', tone: 'Linguagem sensível e acolhedora' },
      { id: 'fundamental', label: 'Fundamental', defaultHue: 'green', tone: 'Equilíbrio entre proximidade e clareza' },
      { id: 'medio', label: 'Médio', defaultHue: 'blue', tone: 'Direta e objetiva: escolhas e futuro' },
      { id: 'eja', label: 'EJA', defaultHue: 'orange', tone: 'Respeitosa, prática e sem infantilizar' },
    ];
    // Médio follows the print colour of its series; without one, the first.
    const SERIES_HUE = { 1: 'blue', 2: 'purple', 3: 'yellow' };
    const segmentHue = (spec) => (spec.segment === 'medio' && SERIES_HUE[spec.series])
      || (SEGMENTS.find((x) => x.id === spec.segment) || SEGMENTS[1]).defaultHue;
    const HUES = [
      ['purple', 'Roxo'], ['green', 'Verde'], ['blue', 'Azul'],
      ['pink', 'Rosa'], ['orange', 'Laranja'], ['yellow', 'Amarelo'],
    ];
    const KINDS = [
      ['flashcards', 'Flashcards'],
      ['quiz', 'Quiz formativo'],
      ['timeline', 'Trilha'],
      ['concept-map', 'Mapa conceitual'],
      ['simulator', 'Simulador'],
    ];

    const PRESETS = {
      flashcards: {
        kind: 'flashcards',
        eyebrow: 'Linguagens · exemplo',
        title: 'Figuras de linguagem no cotidiano',
        segment: 'medio',
        hue: 'blue',
        motion: 'full',
        cards: [
          {
            tag: 'Comparação implícita',
            difficulty: 'Básico',
            visual: 'bridge',
            front: 'Metáfora',
            back: 'Aproxima dois universos diferentes transferindo significado sem usar conectivos como "como" ou "tal qual".',
            example: '"A sala de aula virou uma oficina de ideias durante a feira de ciências."',
            memoryCue: 'Se você conseguir inserir "parece" mentalmente e fizer sentido, é metáfora.',
          },
          {
            tag: 'Parte pelo todo',
            difficulty: 'Intermediário',
            visual: 'parts',
            front: 'Metonímia',
            back: 'Substitui uma palavra por outra com a qual mantém relação direta de proximidade (autor pela obra, continente pelo conteúdo).',
            example: '"Lemos Conceição Evaristo neste bimestre e debatemos o conto em roda."',
            memoryCue: 'Pense em uma peça representando o conjunto inteiro.',
          },
          {
            tag: 'Ênfase expressiva',
            difficulty: 'Básico',
            visual: 'scale',
            front: 'Hipérbole',
            back: 'Exagera intencionalmente uma ideia ou sensação para dar força expressiva à fala ou ao texto.',
            example: '"Revisei esse experimento mil vezes antes de apresentar para a turma."',
            memoryCue: 'Exagero proposital que ninguém interpreta ao pé da letra.',
          },
        ],
      },
      quiz: {
        kind: 'quiz',
        eyebrow: 'Ciências · exemplo',
        title: 'Mudanças de estado físico no dia a dia',
        segment: 'fundamental',
        hue: 'green',
        motion: 'full',
        questions: [
          {
            skill: 'Transformações físicas · condensação',
            visual: 'condensation',
            question: 'Ao retirar uma garrafa gelada da geladeira, pequenas gotas aparecem do lado de fora. Qual processo explica esse fenômeno?',
            hint: 'A garrafa está fechada: a água que aparece no vidro já estava no ambiente em forma invisível.',
            keyConcept: 'Condensação ocorre quando o vapor perde calor ao tocar uma superfície fria e vira líquido.',
            options: [
              { label: 'Evaporação da água de dentro da garrafa', correct: false, feedback: 'A água líquida não atravessa o vidro fechado. Observe o vapor presente no ar ao redor.' },
              { label: 'Condensação do vapor de água presente no ar', correct: true, feedback: 'Correto! O vapor de água do ar encosta na parede fria, perde calor e passa para o estado líquido.' },
              { label: 'Fusão do gelo na parede externa', correct: false, feedback: 'Fusão é a passagem do sólido para o líquido, e não havia camada de gelo externa antes.' },
              { label: 'Solidificação imediata do oxigênio', correct: false, feedback: 'O oxigênio não forma água líquida nessa temperatura; o fenômeno envolve o vapor de água.' },
            ],
          },
          {
            skill: 'Energia térmica · estados da matéria',
            visual: 'states',
            question: 'Quando uma poça de água desaparece em uma tarde ensolarada, o que aconteceu com a energia das moléculas de água?',
            hint: 'Compare a temperatura da tarde com a da manhã: a água ganhou ou perdeu calor?',
            keyConcept: 'Na evaporação, a água líquida absorve energia térmica do ambiente e passa lentamente a vapor.',
            options: [
              { label: 'Perderam calor e passaram do líquido para o sólido', correct: false, feedback: 'Perder calor levaria ao resfriamento ou congelamento, não ao desaparecimento da poça.' },
              { label: 'Absorveram calor do ambiente e passaram para o estado gasoso', correct: true, feedback: 'Exato! Com mais energia térmica, as moléculas da superfície vencem a atração e evaporam.' },
              { label: 'Deixaram de existir com a luz do sol', correct: false, feedback: 'A matéria não desaparece — ela muda de estado físico e continua no ar como vapor.' },
            ],
          },
        ],
      },
      timeline: {
        kind: 'timeline',
        eyebrow: 'Projeto de vida · exemplo',
        title: 'Trilha de pesquisa em grupo',
        segment: 'eja',
        hue: 'orange',
        motion: 'full',
        steps: [
          {
            title: 'Pergunta norteadora',
            duration: '20 min',
            status: 'done',
            summary: 'Definir um problema real da comunidade para investigar em equipe.',
            objective: 'Formular uma pergunta clara, verificável e relevante para o território.',
            checklist: ['Listar 3 desafios observados no bairro', 'Escolher 1 recorte viável para o bimestre', 'Validar a pergunta com o docente'],
          },
          {
            title: 'Levantamento em campo',
            duration: '40 min',
            status: 'current',
            summary: 'Entrevistar moradores e registrar dados em tabela padronizada.',
            objective: 'Coletar evidências reais sem depender de suposições.',
            checklist: ['Preparar roteiro com 5 perguntas abertas', 'Registrar ao menos 8 respostas anônimas', 'Organizar respostas em categorias'],
          },
          {
            title: 'Síntese e visualização',
            duration: '30 min',
            status: 'next',
            summary: 'Transformar dados brutos em gráficos limpos e conclusões objetivas.',
            objective: 'Comunicar padrões encontrados com clareza visual.',
            checklist: ['Calcular percentuais principais', 'Montar painel resumo com 3 achados'],
          },
          {
            title: 'Apresentação aberta',
            duration: '25 min',
            status: 'next',
            summary: 'Compartilhar propostas concretas com a turma e a unidade.',
            objective: 'Defender ideias com base em dados e escuta ativa.',
            checklist: ['Ensaiar fala de 5 minutos', 'Abrir espaço para perguntas da turma'],
          },
        ],
      },
      'concept-map': {
        kind: 'concept-map',
        eyebrow: 'Educação financeira · exemplo',
        title: 'Como organizar um orçamento mensal',
        segment: 'medio',
        series: 3,
        hue: 'yellow',
        motion: 'full',
        center: 'Orçamento mensal',
        nodes: [
          { label: 'Entradas', relation: 'alimenta', detail: 'Tudo o que entra no mês: salário, bolsa, trabalhos eventuais. É o teto real antes de planejar qualquer gasto.', example: 'Somar o valor líquido recebido no mês, descontando impostos.' },
          { label: 'Despesas fixas', relation: 'compromete', detail: 'Compromissos recorrentes que precisam ser pagos todo mês com previsibilidade.', example: 'Aluguel, transporte diário, internet e alimentação básica.' },
          { label: 'Reserva', relation: 'protege', detail: 'Parcela separada antes dos gastos variáveis para cobrir imprevistos e metas de médio prazo.', example: 'Guardar 10% das entradas no início do mês, não só o que sobrar.' },
          { label: 'Escolhas variáveis', relation: 'equilibra', detail: 'Lazer e compras pontuais ajustados conscientemente ao saldo disponível.', example: 'Definir um teto semanal para passeios e delivery.' },
        ],
      },
      simulator: {
        kind: 'simulator',
        eyebrow: 'Matemática · exemplo',
        title: 'Laboratório de frações e equivalência',
        segment: 'fundamental',
        hue: 'green',
        motion: 'full',
        description: 'Explore ao mesmo tempo a barra de fração, o setor circular e a reta numérica. Ajuste os controles para ver frações equivalentes em tempo real.',
        parameters: [
          { id: 'num', label: 'Partes selecionadas (numerador)', min: 0, max: 12, step: 1, value: 3, unit: '' },
          { id: 'den', label: 'Total de partes (denominador)', min: 1, max: 12, step: 1, value: 8, unit: '' },
          { id: 'mult', label: 'Fator de equivalência', min: 1, max: 4, step: 1, value: 2, unit: '×' },
        ],
      },
    };

    const clone = (v) => JSON.parse(JSON.stringify(v));
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

    let spec = clone(PRESETS.flashcards);

    const stage = el('div', { class: 'cr-oa-stage', id: 'cr-stage', 'data-rse-motion': 'full' });
    const preview = el('div', { class: 'cr-oa-preview' });
    const jsonInput = el('textarea', { class: 'cr-json-editor', spellcheck: 'false', 'aria-label': 'Especificação JSON do objeto de aprendizagem' });
    const jsonStatus = el('p', { class: 'cr-json-status', 'aria-live': 'polite' });

    const hueVars = (hue) => {
      const safe = HUES.some(([id]) => id === hue) ? hue : 'purple';
      return `--oa-tint:var(--rse-color-tint-${safe});--oa-ink:var(--rse-color-tint-${safe}-ink);--oa-accent:var(--rse-brand-${safe});--oa-accent-light:var(--rse-brand-${safe}-light);--oa-accent-dark:var(--rse-brand-${safe}-dark)`;
    };

    /* ── 1. Rich 3D Flashcards ─────────────────────────────────────────────── */
    function renderFlashcards(s) {
      const allCards = Array.isArray(s.cards) && s.cards.length ? s.cards : [{ front: 'Conceito', back: 'Explicação' }];
      let queue = allCards.map((_, i) => i);
      let pos = 0;
      let flipped = false;
      const results = new Map(); // index -> 'mastered' | 'review'

      const body = el('div', { class: 'cr-oa-body' });
      const topRow = el('div', { class: 'cr-oa-fc-top' });
      const counter = el('span', { class: 'cr-oa-meta', 'aria-live': 'polite' });
      const segs = el('div', { class: 'cr-oa-segs', 'aria-hidden': 'true' });
      topRow.append(counter, segs);

      const flipBtn = el('button', { type: 'button', class: 'cr-oa-flip', 'aria-pressed': 'false' });
      const flipInner = el('span', { class: 'cr-oa-flip__inner' });
      const faceFront = el('span', { class: 'cr-oa-flip__face cr-oa-flip__front' });
      const faceBack = el('span', { class: 'cr-oa-flip__face cr-oa-flip__back' });
      flipInner.append(faceFront, faceBack);
      flipBtn.append(flipInner);

      const summary = el('div', { class: 'cr-oa-summary', hidden: true });
      const controls = el('div', { class: 'cr-oa-fc-actions' });

      const paint = () => {
        segs.replaceChildren(...allCards.map((_, i) => {
          const st = results.get(i);
          const isCur = pos < queue.length && queue[pos] === i;
          return el('span', { class: 'cr-oa-seg' + (st ? ' is-' + st : '') + (isCur ? ' is-current' : '') });
        }));

        if (pos >= queue.length) {
          const masteredCount = [...results.values()].filter((v) => v === 'mastered').length;
          const pending = allCards.map((_, i) => i).filter((i) => results.get(i) !== 'mastered');
          const pct = Math.round((masteredCount / allCards.length) * 100);
          counter.textContent = `Sessão concluída · ${pct}% dominado`;
          flipBtn.hidden = true;
          summary.hidden = false;
          summary.replaceChildren(
            el('div', { class: 'cr-oa-summary__score' }, el('strong', { text: `${pct}%` }), el('span', { text: `${masteredCount} de ${allCards.length} cartões dominados` })),
            el('p', { text: pending.length ? `Você marcou ${pending.length} cartão(ões) para revisar. Refaça apenas os pendentes ou reinicie o baralho.` : 'Excelente! Todos os cartões desta rodada foram dominados.' })
          );
          const restartAll = el('button', { type: 'button', class: 'cr-button', text: 'Reiniciar baralho' });
          restartAll.addEventListener('click', () => { results.clear(); queue = allCards.map((_, i) => i); pos = 0; flipped = false; flipBtn.hidden = false; summary.hidden = true; paint(); });
          const btns = [restartAll];
          if (pending.length) {
            const retry = el('button', { type: 'button', class: 'cr-button cr-button--solid', text: `Revisar pendentes (${pending.length})` });
            retry.addEventListener('click', () => { queue = pending; pos = 0; flipped = false; flipBtn.hidden = false; summary.hidden = true; paint(); });
            btns.unshift(retry);
          }
          controls.replaceChildren(...btns);
          return;
        }

        const c = allCards[queue[pos]];
        counter.textContent = `Cartão ${pos + 1} de ${queue.length}`;
        flipBtn.hidden = false;
        summary.hidden = true;
        flipBtn.setAttribute('aria-pressed', String(flipped));

        faceFront.replaceChildren(
          el('span', { class: 'cr-oa-flip__head' },
            el('span', { class: 'cr-oa-badge', text: c.tag || 'Conceito' }),
            c.difficulty ? el('span', { class: 'cr-oa-diff', text: c.difficulty }) : null),
          el('span', { class: 'cr-oa-flip__visual' }, diagramSvg(c.visual || 'bridge')),
          el('strong', { class: 'cr-oa-flip__term', text: c.front }),
          el('span', { class: 'cr-oa-flip__cue', text: 'Clique ou pressione Espaço para virar' })
        );

        faceBack.replaceChildren(
          el('span', { class: 'cr-oa-flip__head' },
            el('span', { class: 'cr-oa-badge', text: `${c.front} · definição` })),
          el('span', { class: 'cr-oa-flip__def', text: c.back }),
          c.example ? el('span', { class: 'cr-oa-flip__box' }, el('b', { text: 'Na prática: ' }), c.example) : null,
          c.memoryCue ? el('span', { class: 'cr-oa-flip__memo', text: `Dica de memória: ${c.memoryCue}` }) : null
        );

        const reviewBtn = el('button', { type: 'button', class: 'cr-button', text: '1 · Rever depois' });
        const okBtn = el('button', { type: 'button', class: 'cr-button cr-button--solid', text: '2 · Dominei' });
        reviewBtn.addEventListener('click', () => { results.set(queue[pos], 'review'); pos++; flipped = false; paint(); });
        okBtn.addEventListener('click', () => { results.set(queue[pos], 'mastered'); pos++; flipped = false; paint(); });
        controls.replaceChildren(reviewBtn, okBtn);
      };

      flipBtn.addEventListener('click', () => { flipped = !flipped; flipBtn.setAttribute('aria-pressed', String(flipped)); });
      body.addEventListener('keydown', (e) => {
        if (pos >= queue.length) return;
        if (e.key === '1') { results.set(queue[pos], 'review'); pos++; flipped = false; paint(); }
        else if (e.key === '2') { results.set(queue[pos], 'mastered'); pos++; flipped = false; paint(); }
      });

      body.append(topRow, flipBtn, summary, controls);
      paint();
      return body;
    }

    /* ── 2. Multi-question Formative Quiz ──────────────────────────────────── */
    function renderQuiz(s) {
      const qs = Array.isArray(s.questions) && s.questions.length
        ? s.questions
        : [{ question: s.question || '', hint: s.hint, options: s.options || [] }];
      let qIdx = 0;
      let score = 0;
      let answered = false;

      const body = el('div', { class: 'cr-oa-body' });

      const paint = () => {
        body.replaceChildren();
        if (qIdx >= qs.length) {
          const pct = Math.round((score / qs.length) * 100);
          const restart = el('button', { type: 'button', class: 'cr-button cr-button--solid', text: 'Refazer diagnóstico' });
          restart.addEventListener('click', () => { qIdx = 0; score = 0; answered = false; paint(); });
          body.append(
            el('div', { class: 'cr-oa-summary' },
              el('div', { class: 'cr-oa-summary__score' }, el('strong', { text: `${score}/${qs.length}` }), el('span', { text: `${pct}% de acertos` })),
              el('p', { text: score === qs.length ? 'Domínio completo dos conceitos avaliados.' : 'Revise os conceitos-chave destacados nas questões e tente novamente.' })),
            el('div', { class: 'cr-row' }, restart)
          );
          return;
        }

        const q = qs[qIdx];
        let hintOpen = false;
        answered = false;

        const top = el('div', { class: 'cr-oa-fc-top' },
          el('span', { class: 'cr-oa-meta', text: `Questão ${qIdx + 1} de ${qs.length}` }),
          q.skill ? el('span', { class: 'cr-oa-badge', text: q.skill }) : null);
        body.append(top);

        if (q.visual) body.append(el('div', { class: 'cr-oa-diagram' }, diagramSvg(q.visual)));
        body.append(el('p', { class: 'cr-oa-question', text: q.question || '' }));

        if (q.hint) {
          const hintBox = el('p', { class: 'cr-oa-hint', hidden: true, text: q.hint });
          const hintBtn = el('button', { type: 'button', class: 'cr-oa-link', 'aria-expanded': 'false', text: 'Preciso de uma dica' });
          hintBtn.addEventListener('click', () => {
            hintOpen = !hintOpen;
            hintBox.hidden = !hintOpen;
            hintBtn.setAttribute('aria-expanded', String(hintOpen));
            hintBtn.textContent = hintOpen ? 'Ocultar dica' : 'Preciso de uma dica';
          });
          body.append(hintBtn, hintBox);
        }

        const feedback = el('div', { class: 'cr-oa-feedback', 'aria-live': 'polite' });
        const nextRow = el('div', { class: 'cr-row' });
        const opts = Array.isArray(q.options) ? q.options : [];
        const buttons = opts.map((opt, idx) => {
          const btn = el('button', { type: 'button', class: 'cr-oa-opt', 'aria-pressed': 'false' },
            el('span', { class: 'cr-oa-opt__key', text: String.fromCharCode(65 + idx) }),
            el('span', { text: opt.label || '' }));
          btn.addEventListener('click', () => {
            if (!answered && opt.correct) score++;
            answered = true;
            buttons.forEach((b, i) => {
              b.setAttribute('aria-pressed', String(i === idx));
              b.classList.toggle('is-correct', i === idx && !!opts[i].correct);
              b.classList.toggle('is-wrong', i === idx && !opts[i].correct);
            });
            feedback.className = 'cr-oa-feedback ' + (opt.correct ? 'is-ok' : 'is-warn');
            feedback.replaceChildren(
              el('b', { text: opt.correct ? 'Resposta certa' : 'Quase lá — revise o conceito' }),
              el('p', { text: opt.feedback || '' }),
              q.keyConcept ? el('p', { class: 'cr-oa-keyconcept', text: `Conceito-chave: ${q.keyConcept}` }) : null
            );
            const nextBtn = el('button', { type: 'button', class: 'cr-button cr-button--solid', text: qIdx + 1 < qs.length ? 'Próxima questão' : 'Ver resultado' });
            nextBtn.addEventListener('click', () => { qIdx++; paint(); });
            nextRow.replaceChildren(nextBtn);
          });
          return btn;
        });

        body.append(el('div', { class: 'cr-oa-opts', role: 'group', 'aria-label': 'Alternativas' }, buttons), feedback, nextRow);
      };

      paint();
      return body;
    }

    /* ── 3. Interactive Learning Path (Timeline + Deliverable Checklist) ───── */
    function renderTimeline(s) {
      const steps = (Array.isArray(s.steps) ? s.steps : []).map((st) => ({
        ...st,
        doneChecks: new Set(),
      }));
      let active = Math.max(0, steps.findIndex((st) => st.status === 'current'));
      const STATUS_PT = { done: 'Concluída', current: 'Em andamento', next: 'Próxima' };

      const body = el('div', { class: 'cr-oa-body' });
      const progTop = el('div', { class: 'cr-oa-fc-top' });
      const progText = el('span', { class: 'cr-oa-meta', 'aria-live': 'polite' });
      const rail = el('div', { class: 'cr-oa-rail' });
      const bar = el('div', { class: 'cr-oa-bar' });
      rail.append(bar);
      progTop.append(progText);

      const list = el('div', { class: 'cr-oa-steps', role: 'group', 'aria-label': 'Etapas da trilha' });
      const detail = el('div', { class: 'cr-oa-detail', 'aria-live': 'polite' });

      const paint = () => {
        const doneCount = steps.filter((st) => st.status === 'done').length;
        const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
        progText.textContent = `Progresso da trilha: ${doneCount} de ${steps.length} etapas (${pct}%)`;
        bar.style.width = `${pct}%`;

        list.replaceChildren(...steps.map((st, i) => {
          const b = el('button', { type: 'button', class: 'cr-oa-step' + (st.status === 'done' ? ' is-done' : ''), 'aria-pressed': String(i === active) },
            el('span', { class: 'cr-oa-step__num', text: st.status === 'done' ? '✓' : String(i + 1) }),
            el('span', { class: 'cr-oa-step__meta' },
              el('b', { text: st.title || '' }),
              el('span', { class: 'cr-oa-step__sub', text: [STATUS_PT[st.status] || 'Etapa', st.duration].filter(Boolean).join(' · ') })));
          b.addEventListener('click', () => { active = i; paint(); });
          return b;
        }));

        const st = steps[active];
        if (!st) return;
        const toggleDone = el('button', {
          type: 'button',
          class: 'cr-button ' + (st.status === 'done' ? '' : 'cr-button--solid'),
          text: st.status === 'done' ? 'Reabrir etapa' : 'Marcar etapa como concluída',
        });
        toggleDone.addEventListener('click', () => {
          st.status = st.status === 'done' ? 'current' : 'done';
          if (st.status === 'done' && active + 1 < steps.length && steps[active + 1].status === 'next') {
            steps[active + 1].status = 'current';
          }
          paint();
        });

        const checks = Array.isArray(st.checklist) && st.checklist.length
          ? el('div', { class: 'cr-oa-checklist' },
              el('span', { class: 'cr-control-label', text: 'Entregas desta etapa' }),
              ...st.checklist.map((item, ci) => {
                const cb = el('input', { type: 'checkbox', checked: st.doneChecks.has(ci) });
                cb.addEventListener('change', () => { if (cb.checked) st.doneChecks.add(ci); else st.doneChecks.delete(ci); });
                return el('label', { class: 'cr-oa-check' }, cb, el('span', { text: item }));
              }))
          : null;

        detail.replaceChildren(
          el('div', { class: 'cr-oa-fc-top' },
            el('b', { text: `${active + 1}. ${st.title || ''}` }),
            st.duration ? el('span', { class: 'cr-oa-badge', text: st.duration }) : null),
          el('p', { text: st.summary || '' }),
          st.objective ? el('p', { class: 'cr-oa-objective', text: `Objetivo: ${st.objective}` }) : null,
          checks,
          el('div', { class: 'cr-row' }, toggleDone)
        );
      };

      body.append(progTop, rail, list, detail);
      paint();
      return body;
    }

    /* ── 4. Interactive Radial SVG Concept Map ─────────────────────────────── */
    function renderConceptMap(s) {
      const nodes = Array.isArray(s.nodes) ? s.nodes : [];
      let active = 0;
      const body = el('div', { class: 'cr-oa-body' });
      const graphWrap = el('div', { class: 'cr-oa-graph' });
      const navBtns = el('div', { class: 'cr-pills', role: 'group', 'aria-label': 'Selecionar conceito no mapa' });
      const detail = el('div', { class: 'cr-oa-detail', 'aria-live': 'polite' });

      const paint = () => {
        const cx = 340; const cy = 150; const rx = 248; const ry = 112;
        const hubW = 156; const hubH = 46; const nodeW = 144; const nodeH = 40;
        const coords = nodes.map((_, i) => {
          const a = (-Math.PI / 2) + (i * 2 * Math.PI) / Math.max(1, nodes.length);
          return [Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry)];
        });

        const lines = [];
        const badges = [];
        nodes.forEach((nd, i) => {
          const [nx, ny] = coords[i];
          const isAct = i === active;
          const dx = nx - cx; const dy = ny - cy;
          // Edge midpoint between the hub border and the node border so pills sit cleanly in the open gap.
          const tHub = Math.min(dx ? (hubW / 2) / Math.abs(dx) : Infinity, dy ? (hubH / 2) / Math.abs(dy) : Infinity);
          const tNode = Math.min(dx ? (nodeW / 2) / Math.abs(dx) : Infinity, dy ? (nodeH / 2) / Math.abs(dy) : Infinity);
          const tMid = (tHub + (1 - tNode)) / 2;
          const mx = Math.round(cx + dx * tMid);
          const my = Math.round(cy + dy * tMid);
          const relText = nd.relation || 'liga';
          const pillW = Math.max(66, relText.length * 6.8 + 18);

          lines.push(sv('line', {
            x1: cx, y1: cy, x2: nx, y2: ny,
            stroke: isAct ? 'var(--oa-ink)' : 'var(--rse-color-border-strong)',
            'stroke-width': isAct ? 3 : 1.5,
            'stroke-dasharray': isAct ? null : '4 4',
          }));
          badges.push(sv('g', null,
            sv('rect', { x: Math.round(mx - pillW / 2), y: my - 11, width: Math.round(pillW), height: 22, rx: 11, fill: isAct ? 'var(--oa-tint)' : 'var(--rse-color-surface-card)', stroke: isAct ? 'var(--oa-ink)' : 'var(--rse-color-border-subtle)', 'stroke-width': 1.2 }),
            sv('text', { x: mx, y: my + 4, 'text-anchor': 'middle', fill: isAct ? 'var(--oa-ink)' : 'var(--rse-color-text-muted)', 'font-size': 10.5, 'font-weight': 700 }, relText)));
        });

        const nodeEls = nodes.map((nd, i) => {
          const [nx, ny] = coords[i];
          const isAct = i === active;
          const g = sv('g', { class: 'cr-oa-svg-node', tabindex: 0, role: 'button', 'aria-label': `${nd.label}: ${nd.relation} ${s.center || ''}`, 'aria-pressed': String(isAct) },
            sv('rect', {
              x: nx - nodeW / 2, y: ny - nodeH / 2, width: nodeW, height: nodeH, rx: 12,
              fill: isAct ? 'var(--oa-accent)' : 'var(--rse-color-surface-card)',
              stroke: isAct ? 'var(--oa-ink)' : 'var(--rse-color-border-strong)', 'stroke-width': isAct ? 2.5 : 1.5,
            }),
            sv('text', { x: nx, y: ny + 4, 'text-anchor': 'middle', fill: isAct ? 'var(--rse-brand-ink)' : 'var(--rse-color-text-heading)', 'font-size': 11.5, 'font-weight': 700 }, nd.label));
          g.addEventListener('click', () => { active = i; paint(); });
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); active = i; paint(); } });
          return g;
        });

        const hub = sv('g', null,
          sv('rect', { x: cx - hubW / 2, y: cy - hubH / 2, width: hubW, height: hubH, rx: 23, fill: 'var(--oa-tint)', stroke: 'var(--oa-ink)', 'stroke-width': 2.5 }),
          sv('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', fill: 'var(--oa-ink)', 'font-size': 12.5, 'font-weight': 800 }, s.center || s.title));

        graphWrap.replaceChildren(sv('svg', { viewBox: '0 0 680 300', role: 'img', 'aria-label': `Mapa conceitual centrado em ${s.center || s.title}` }, lines, hub, nodeEls, badges));

        navBtns.replaceChildren(...nodes.map((nd, i) => {
          const b = el('button', { type: 'button', class: 'cr-pill', 'aria-pressed': String(i === active), text: nd.label });
          b.addEventListener('click', () => { active = i; paint(); });
          return b;
        }));

        const nd = nodes[active];
        if (!nd) return;
        detail.replaceChildren(
          el('div', { class: 'cr-oa-fc-top' },
            el('b', { text: nd.label }),
            el('span', { class: 'cr-oa-badge', text: `${nd.relation} ${s.center || 'o tema'}` })),
          el('p', { text: nd.detail || '' }),
          nd.example ? el('p', { class: 'cr-oa-objective', text: `Na prática: ${nd.example}` }) : null
        );
      };

      body.append(graphWrap, navBtns, detail);
      paint();
      return body;
    }

    /* ── 5. Multi-view Parametric Simulator (Bar + Pie + Number Line) ──────── */
    function renderSimulator(s) {
      const params = (Array.isArray(s.parameters) ? s.parameters : []).map((p) => ({ ...p }));
      const body = el('div', { class: 'cr-oa-body' });
      if (s.description) body.append(el('p', { class: 'cr-oa-question', text: s.description }));
      const vizGrid = el('div', { class: 'cr-oa-sim-viz' });
      const readout = el('div', { class: 'cr-oa-readout', 'aria-live': 'polite' });
      const insight = el('p', { class: 'cr-oa-hint' });
      const sliders = el('div', { class: 'cr-oa-sliders' });

      const polar = (cx, cy, r, deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
      };

      const paint = () => {
        const den = Math.max(1, Math.round((params[1] || { value: 8 }).value));
        const num = Math.max(0, Math.min(den, Math.round((params[0] || { value: 3 }).value)));
        const mult = Math.max(1, Math.round((params[2] || { value: 2 }).value));
        const g = gcd(num, den);
        const pct = Math.round((num / den) * 100);
        const dec = (num / den).toFixed(2).replace('.', ',');

        readout.replaceChildren(
          el('div', { class: 'cr-oa-kpi' }, el('strong', { text: `${num}/${den}` }), el('span', { text: 'Fração' })),
          el('div', { class: 'cr-oa-kpi' }, el('strong', { text: `${num / g}/${den / g}` }), el('span', { text: 'Simplificada' })),
          el('div', { class: 'cr-oa-kpi' }, el('strong', { text: `${num * mult}/${den * mult}` }), el('span', { text: `Equiv. (${mult}×)` })),
          el('div', { class: 'cr-oa-kpi' }, el('strong', { text: `${pct}%` }), el('span', { text: `Decimal ${dec}` }))
        );

        // Bar + Number line SVG
        const w = 360; const gap = 5;
        const cellW = (w - gap * (den - 1)) / den;
        const barRects = Array.from({ length: den }, (_, i) => sv('rect', {
          x: (i * (cellW + gap)).toFixed(2), y: 6, width: Math.max(4, cellW).toFixed(2), height: 46, rx: 8,
          fill: i < num ? 'var(--oa-accent)' : 'var(--rse-color-surface-sunken)',
          stroke: 'var(--oa-ink)', 'stroke-width': i < num ? 0 : 1.2, 'stroke-opacity': i < num ? 0 : 0.35,
        }));
        const markerX = (14 + (w - 28) * (num / den)).toFixed(2);
        const lineSvg = sv('svg', { viewBox: `0 0 ${w} 102`, role: 'img', 'aria-label': `Barra com ${num} de ${den} partes e reta numérica em ${dec}` },
          barRects,
          sv('line', { x1: 14, y1: 78, x2: w - 14, y2: 78, stroke: 'var(--rse-color-border-strong)', 'stroke-width': 2.5, 'stroke-linecap': 'round' }),
          sv('line', { x1: 14, y1: 78, x2: markerX, y2: 78, stroke: 'var(--oa-ink)', 'stroke-width': 4, 'stroke-linecap': 'round' }),
          sv('circle', { cx: markerX, cy: 78, r: 7, fill: 'var(--oa-accent)', stroke: 'var(--oa-ink)', 'stroke-width': 2 }),
          sv('text', { x: 14, y: 97, fill: 'var(--rse-color-text-muted)', 'font-size': 10, 'font-weight': 700 }, '0'),
          sv('text', { x: w / 2, y: 97, 'text-anchor': 'middle', fill: 'var(--rse-color-text-muted)', 'font-size': 10, 'font-weight': 700 }, '0,5'),
          sv('text', { x: w - 14, y: 97, 'text-anchor': 'end', fill: 'var(--rse-color-text-muted)', 'font-size': 10, 'font-weight': 700 }, '1'));

        // Circular pie SVG
        const cx = 56; const cy = 56; const r = 46;
        const slices = [];
        for (let i = 0; i < den; i++) {
          const a0 = (i * 360) / den;
          const a1 = ((i + 1) * 360) / den;
          const fill = i < num ? 'var(--oa-accent)' : 'var(--rse-color-surface-sunken)';
          if (den === 1) {
            slices.push(sv('circle', { cx, cy, r, fill, stroke: 'var(--rse-color-surface-card)', 'stroke-width': 2 }));
          } else {
            const [x0, y0] = polar(cx, cy, r, a0);
            const [x1, y1] = polar(cx, cy, r, a1);
            const large = (a1 - a0) > 180 ? 1 : 0;
            slices.push(sv('path', {
              d: `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`,
              fill, stroke: 'var(--rse-color-surface-card)', 'stroke-width': 2,
            }));
          }
        }
        const pieSvg = sv('svg', { viewBox: '0 0 112 112', role: 'img', 'aria-label': `Setor circular representando ${pct}%` }, slices);

        vizGrid.replaceChildren(el('div', { class: 'cr-oa-sim-bar' }, lineSvg), el('div', { class: 'cr-oa-sim-pie' }, pieSvg));
        insight.textContent = num === 0
          ? 'Nenhuma parte selecionada (0%): o numerador está em zero.'
          : num === den
            ? `Fração inteira (${num}/${den} = 1): todas as partes completam o todo (100%).`
            : `${num}/${den} equivale a ${num * mult}/${den * mult} (multiplicando numerador e denominador por ${mult}) e ocupa ${pct}% do inteiro.`;
      };

      params.forEach((p, idx) => {
        const valSpan = el('strong', { text: `${p.value}${p.unit || ''}` });
        const input = el('input', { type: 'range', min: p.min, max: p.max, step: p.step || 1, value: p.value });
        input.addEventListener('input', () => {
          p.value = Number(input.value);
          valSpan.textContent = `${p.value}${p.unit || ''}`;
          if (spec.parameters && spec.parameters[idx]) spec.parameters[idx].value = p.value;
          syncJson();
          paint();
        });
        sliders.append(el('label', { class: 'cr-oa-slider' },
          el('span', { class: 'cr-oa-slider__head' }, el('span', { text: p.label }), valSpan),
          input));
      });
      body.append(vizGrid, readout, insight, sliders);
      paint();
      return body;
    }

    function renderObject() {
      const seg = SEGMENTS.find((x) => x.id === spec.segment) || SEGMENTS[1];
      const hue = spec.hue || segmentHue(spec);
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
        // The teaching context belongs to the segment it was written for.
        if (s.id !== 'medio') { delete spec.series; delete spec.area; }
        if (s.id !== 'infantil') delete spec.stage;
        delete spec.volume;
        spec.hue = segmentHue(spec);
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
      spec = clone(PRESETS[spec.kind] || PRESETS.flashcards);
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
