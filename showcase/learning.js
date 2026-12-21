/* Chapter 05 Material didático: the learning layer, live (docs/learning.md).
 * Every teaching piece here sits inside its own data-rse-segment context, so it keeps the one light
 * theme of the material when the page theme changes. The contexts come from SHOWCASE_DATA.learning,
 * generated from dist/learning.json: the page opens from disk and cannot fetch it. */
(() => {
  const D = window.SHOWCASE_DATA;
  const L = window.RSE && window.RSE.learning;
  if (!D || !D.learning || !L) return;
  const $ = (s, root = document) => root.querySelector(s);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Names of the layer's axes, and the cover lettering of each (same as starters/learning-material.html).
  const SEGMENTS = { em1: 'Ensino Médio, 1ª série', em2: 'Ensino Médio, 2ª série', em3: 'Ensino Médio, 3ª série', ei: 'Educação Infantil' };
  const AREAS = { lct: ['Linguagens', 'LINGUAGENS', '', 'E SUAS TECNOLOGIAS'], mat: ['Matemática', 'MATEMÁTICA', '', 'E SUAS TECNOLOGIAS'], cnt: ['Ciências da Natureza', 'CIÊNCIAS', 'DA NATUREZA', 'E SUAS TECNOLOGIAS'], chs: ['Ciências Humanas', 'CIÊNCIAS', 'HUMANAS', 'E SOCIAIS APLICADAS'] };
  const STAGES = { 'bebes': ['Bebês', 'BEBÊS', ''], 'bem-pequenas-1': ['Crianças bem pequenas I', 'CRIANÇAS BEM', 'PEQUENAS I'], 'bem-pequenas-2': ['Crianças bem pequenas II', 'CRIANÇAS BEM', 'PEQUENAS II'], 'pequenas-1': ['Crianças pequenas I', 'CRIANÇAS', 'PEQUENAS I'], 'pequenas-2': ['Crianças pequenas II', 'CRIANÇAS', 'PEQUENAS II'] };
  const SWATCHES = [['key', 'Chave'], ['segment', 'Segmento'], ['volume', 'Volume'], ['cream', 'Creme']];
  const CONTEXTS = D.learning.contexts;
  const unique = (list) => [...new Set(list)];

  // What the data offers for one segment: its keys (area or stage) and its volumes.
  const axisOf = (segment) => (segment === 'ei' ? 'stage' : 'area');
  const keysOf = (segment) => unique(CONTEXTS.filter((c) => c.segment === segment && c[axisOf(segment)]).map((c) => c[axisOf(segment)]));
  const volumesOf = (segment) => unique(CONTEXTS.filter((c) => c.segment === segment).map((c) => c.volume)).sort();
  const contextOf = ({ segment, key, volume }) => CONTEXTS.find((c) => c.segment === segment && c[axisOf(segment)] === key && c.volume === volume);

  /** The chosen context, shared with the parts gallery. */
  const MD = { segment: 'em1', key: 'chs', volume: 1 };
  const listeners = [];
  const onContext = (fn) => { listeners.push(fn); fn(MD); };
  /** Writes MD onto an element as the layer's context attributes. */
  const applyContext = (node) => {
    ['area', 'stage'].forEach((a) => node.removeAttribute(`data-rse-${a}`));
    node.setAttribute('data-rse-segment', MD.segment);
    node.setAttribute(`data-rse-${axisOf(MD.segment)}`, MD.key);
    node.setAttribute('data-rse-volume', String(MD.volume));
  };

  const CHEVRON = '<span class="rse-select__chevron" aria-hidden="true"><svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg></span>';
  const field = (id, label) => `<div class="rse-field"><label class="rse-field__label" for="${id}">${label}</label><span class="rse-select"><select class="rse-input" id="${id}"></select>${CHEVRON}</span></div>`;
  const fill = (select, entries, value) => {
    select.innerHTML = entries.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
    select.value = String(value);
  };

  /* ── Os contextos ─────────────────────────────────────────────────────── */
  const matrixMount = $('#mount-md-matrix');
  if (matrixMount) {
    matrixMount.innerHTML = `
      <div class="sc-md-matrix">
        <form class="sc-md-controls" aria-label="Contexto do material">
          ${field('md-segment', 'Segmento')}${field('md-key', 'Área')}${field('md-volume', 'Volume')}
          <p class="sc-md-soon">Ensino Fundamental e EJA ganham seus contextos com os livros, em 2027.</p>
        </form>
        <div class="sc-md-preview" data-md-preview>
          <div class="rse-learning-cover sc-md-cover" data-md-cover></div>
          <div class="sc-md-side">
            <p class="rse-learning-label" data-md-where></p>
            <div class="rse-learning-plate"><span class="rse-learning-cube" data-md-cube></span></div>
            <ul class="sc-md-swatches">${SWATCHES.map(([k, name]) => `<li data-md-swatch="${k}"><i></i><b>${name}</b><code></code></li>`).join('')}</ul>
          </div>
        </div>
      </div>`;
    const segment = $('#md-segment'), key = $('#md-key'), volume = $('#md-volume');
    const keyLabel = $('label[for="md-key"]');
    fill(segment, unique(CONTEXTS.map((c) => c.segment)).filter((s) => SEGMENTS[s]).sort((a, b) => Object.keys(SEGMENTS).indexOf(a) - Object.keys(SEGMENTS).indexOf(b)).map((s) => [s, SEGMENTS[s]]), MD.segment);

    const syncOptions = () => {
      const names = MD.segment === 'ei' ? STAGES : AREAS;
      const keys = keysOf(MD.segment);
      if (!keys.includes(MD.key)) MD.key = keys[0];
      const volumes = volumesOf(MD.segment);
      if (!volumes.includes(MD.volume)) MD.volume = volumes[0];
      keyLabel.textContent = MD.segment === 'ei' ? 'Etapa' : 'Área';
      fill(key, keys.map((k) => [k, names[k] ? names[k][0] : k]), MD.key);
      fill(volume, volumes.map((v) => [v, `Volume ${v}`]), MD.volume);
    };
    const render = () => {
      const preview = $('[data-md-preview]');
      applyContext(preview);
      const ei = MD.segment === 'ei';
      const [name, ...lines] = (ei ? STAGES : AREAS)[MD.key];
      const where = [SEGMENTS[MD.segment], name, `Volume ${MD.volume}`].join(' · ');
      $('[data-md-where]').textContent = where;
      $('[data-md-cover]').innerHTML = L.coverSvg({ segment: MD.segment, id: 'md-capa', volume: MD.volume, lines: MD.key === 'lct' || MD.key === 'mat' ? ['', lines[0], lines[2]] : lines, logoHref: '../assets/logos/wordmark-white.svg', label: `Capa: ${where}` });
      $('[data-md-cube]').innerHTML = L.cubeSvg({ segment: MD.segment, id: 'md-cubo' });
      const values = (contextOf(MD) || {}).values || {};
      SWATCHES.forEach(([k]) => {
        const item = $(`[data-md-swatch="${k}"]`);
        item.querySelector('i').style.background = values[k] || 'transparent';
        item.querySelector('code').textContent = values[k] || '';
      });
      listeners.forEach((fn) => fn(MD));
    };
    segment.addEventListener('change', () => { MD.segment = segment.value; syncOptions(); render(); });
    key.addEventListener('change', () => { MD.key = key.value; render(); });
    volume.addEventListener('change', () => { MD.volume = Number(volume.value); render(); });
    syncOptions();
    render();
  }

  /* ── As partes ────────────────────────────────────────────────────────── */
  // Lucide icons, as the starter draws them. Text is placeholder or the layer's own labels: content is FTD's.
  const svg = (inner) => `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const ICON = {
    info: svg('<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />'),
    right: svg('<circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />'),
    wrong: svg('<circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" />'),
    turn: svg('<path d="M5 12h14" /><path d="m12 5 7 7-7 7" />'),
    back: svg('<path d="m12 19-7-7 7-7" /><path d="M19 12H5" />'),
    draw: svg('<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />'),
    talk: svg('<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />'),
  };
  const option = (letter, result) => `<label class="rse-learning-option rse-choice rse-radio"${result ? ` data-result="${result}"` : ''}><input class="rse-control-input" type="radio" name="md-q1" value="${letter}"><span class="rse-choice__box rse-control-box" aria-hidden="true"></span><span class="rse-choice__label rse-learning-child"><b>${letter})</b> [Alternativa ${letter}]</span>${result ? `<span class="rse-learning-option__mark">${ICON[result]} ${result === 'right' ? 'Certa' : 'Errada'}</span>` : ''}</label>`;
  const card = (n) => `<button type="button" class="rse-learning-card" aria-pressed="false"><span class="rse-learning-card__turn"><span class="rse-learning-card__face" aria-hidden="false"><span class="rse-learning-label">Ficha ${n}</span><strong class="rse-learning-child">[Pergunta ou termo]</strong><span class="rse-learning-card__action">Virar ${ICON.turn}</span></span><span class="rse-learning-card__face rse-learning-card__face--back rse-learning-field" aria-hidden="true"><span class="rse-learning-card__inner"><span class="rse-learning-label">Verso</span><span class="rse-learning-child">[Resposta ou definição]</span><span class="rse-learning-card__action">Voltar ${ICON.back}</span></span></span></span></button>`;

  const partsMount = $('#mount-md-parts');
  if (partsMount) {
    partsMount.innerHTML = `
      <div class="sc-md-parts-bar"><button type="button" class="rse-button rse-button--secondary" data-md-teacher aria-pressed="false">Ver como professor</button></div>
      <article class="sc-md-parts" aria-label="Partes do material didático">
        <section class="sc-md-part sc-md-part--wide" aria-labelledby="md-p-titulo">
          <p class="rse-learning-label">[Componente] · Capítulo 2</p>
          <h3 class="rse-learning-title" id="md-p-titulo">[Título do capítulo]</h3>
          <span class="rse-learning-rule"></span>
          <p class="rse-learning-child">[Texto de abertura]</p>
          <p class="rse-learning-note"><strong>${ICON.info} Orientação ao professor</strong>[Texto da orientação]</p>
        </section>
        <section class="sc-md-part" aria-labelledby="md-p-secao">
          <h3 class="rse-learning-tag" id="md-p-secao"><span>[Seção]</span></h3>
          <div class="rse-learning-field sc-md-band"></div>
          <ul class="rse-learning-actions" data-md-only="ei" aria-label="O que fazer"><li><span class="rse-learning-hex">${ICON.draw}</span>Desenhar</li><li><span class="rse-learning-hex">${ICON.talk}</span>Falar</li></ul>
          <section class="rse-learning-box rse-learning-box--framed" data-md-only="em" aria-labelledby="md-p-box"><h4 class="rse-learning-tag" id="md-p-box"><span>Aprofunde</span></h4><p>[Texto do box]</p></section>
          <section class="rse-learning-box rse-learning-box--talk" data-md-only="ei"><span class="rse-learning-hex" aria-hidden="true">1</span><p class="rse-learning-child">[Pergunta para a roda de conversa]</p></section>
        </section>
        <section class="rse-learning-box sc-md-part" aria-labelledby="md-p-pratique">
          <h3 class="rse-learning-tag rse-learning-tag--key" id="md-p-pratique"><span>Pratique</span></h3>
          <div class="rse-learning-question">
            <div class="rse-learning-question__head"><span class="rse-learning-number" aria-hidden="true">1</span><p class="rse-learning-child" id="md-p-enunciado">[Enunciado da questão]</p></div>
            <fieldset class="rse-learning-options" aria-labelledby="md-p-enunciado">${option('a')}${option('b', 'wrong')}${option('c', 'right')}</fieldset>
            <p class="rse-learning-result" data-result="right">${ICON.right}<span><b>Resposta certa.</b> [Comentário]</span></p>
          </div>
        </section>
        <section class="sc-md-part" aria-labelledby="md-p-objeto">
          <div class="rse-learning-object">
            <div class="rse-learning-plate"><span class="rse-learning-cube" data-md-part-cube></span></div>
            <div class="rse-learning-object__text"><span class="rse-learning-label">Objeto digital</span><b id="md-p-objeto">[Título do objeto]</b></div>
            <button class="rse-button rse-button--secondary" type="button">Abrir objeto</button>
          </div>
          <h3 class="rse-learning-tag"><span>É hora de retomar</span></h3>
          <div class="sc-md-cards">${card(1)}${card(2)}</div>
        </section>
      </article>`;
    const article = $('.sc-md-parts', partsMount);
    const teacher = $('[data-md-teacher]', partsMount);
    teacher.addEventListener('click', () => {
      const on = teacher.getAttribute('aria-pressed') !== 'true';
      teacher.setAttribute('aria-pressed', String(on));
      if (on) article.setAttribute('data-rse-audience', 'teacher');
      else article.removeAttribute('data-rse-audience');
    });
    partsMount.querySelectorAll('.rse-learning-card').forEach((c) => c.addEventListener('click', () => {
      const back = c.getAttribute('aria-pressed') !== 'true';
      const [front, verso] = c.querySelectorAll('.rse-learning-card__face');
      c.setAttribute('aria-pressed', String(back));
      front.setAttribute('aria-hidden', String(back));
      verso.setAttribute('aria-hidden', String(!back));
    }));
    onContext(() => {
      applyContext(article);
      const ei = MD.segment === 'ei';
      partsMount.querySelectorAll('[data-md-only]').forEach((n) => { n.hidden = n.dataset.mdOnly !== (ei ? 'ei' : 'em'); });
      $('[data-md-part-cube]', partsMount).innerHTML = L.cubeSvg({ segment: MD.segment, id: 'md-objeto' });
    });
  }

  window.SC_LEARNING = { MD, onContext, applyContext };
})();
