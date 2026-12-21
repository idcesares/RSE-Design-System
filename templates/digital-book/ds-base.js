// Copy this folder, then point this one base line at the design-system root.
(() => {
  const base = '../..';
  const local = new URL('.', document.currentScript.src);
  const root = new URL(base + '/', local);
  if (window.RSE_TEMPLATE_BOOTSTRAP) return;
  window.RSE_TEMPLATE_BASE = root.href;
  const icon = document.createElement('link');
  icon.rel = 'icon'; icon.href = new URL('assets/favicon.png', root).href;
  document.head.appendChild(icon);
  // The system, then the teaching layer, then the reader. The order matters.
  for (const sheet of ['styles.css', 'dist/learning.css', 'learning/book.css']) {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = new URL(sheet, root).href;
    document.head.appendChild(css);
  }
  const load = (url) => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url; script.onload = resolve;
    script.onerror = () => reject(new Error('Template dependency failed: ' + url));
    document.head.appendChild(script);
  });
  window.RSE_TEMPLATE_BOOTSTRAP = (async () => {
    await load(new URL('motion.js', root).href);
    window.RSE.motion.init();
    await load(new URL('image-slot.js', root).href);
    await load(new URL('dist/learning.js', root).href);
  })().catch((error) => {
    console.error(error);
    const report = () => {
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = 'Não foi possível abrir o livro. Confira a linha base em ds-base.js e mantenha os arquivos da pasta juntos.';
      document.body.prepend(message);
    };
    if (document.body) report(); else document.addEventListener('DOMContentLoaded', report, { once: true });
  });
})();
