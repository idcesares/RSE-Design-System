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

  window.SC_LEARNING = { MD, onContext, applyContext };
})();
