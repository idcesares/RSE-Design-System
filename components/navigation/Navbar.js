'use client';
import React from 'react';
import { Icon } from '../core/Icon.js';
const cx = (...c) => c.filter(Boolean).join(' ');
// Renders the CSS contract in Navbar.css. Responsive mobile toggle collapses links below md (834px).
export const Navbar = React.forwardRef(function Navbar({ logoSrc, logoDarkSrc, logoAlt, logoHref, links = [], activeHref, ctaLabel, ctaHref, onCtaClick, menuLabel = 'Abrir menu', closeMenuLabel = 'Fechar menu', className, ...rest }, ref) {
  const [open, setOpen] = React.useState(false);
  const toggleRef = React.useRef(null);
  const navId = 'rse-nav-' + React.useId().replace(/:/g, '');
  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        if (toggleRef.current) toggleRef.current.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  const logos = logoSrc ? [
    React.createElement('img', { key: 'l', className: cx('rse-navbar__logo', logoDarkSrc && 'rse-navbar__logo--light'), src: logoSrc, alt: logoAlt || '' }),
    logoDarkSrc ? React.createElement('img', { key: 'd', className: 'rse-navbar__logo rse-navbar__logo--dark', src: logoDarkSrc, alt: logoAlt || '' }) : null,
  ] : null;
  const brand = logos
    ? (logoHref ? React.createElement('a', { className: 'rse-navbar__brand', href: logoHref, 'aria-label': logoAlt || 'Página inicial' }, logos) : React.createElement('div', { className: 'rse-navbar__brand' }, logos))
    : null;
  return React.createElement('header', { ref, className: cx('rse-navbar', open && 'rse-navbar--open', className), ...rest },
    React.createElement('div', { className: 'rse-navbar__inner' },
      brand,
      links.length ? React.createElement('nav', { id: navId, className: 'rse-navbar__links', 'aria-label': 'Principal' },
        links.map((l, i) => React.createElement('a', {
          key: i, className: 'rse-navbar__link', href: l.href || '#',
          'aria-current': activeHref && l.href === activeHref ? 'page' : undefined,
          onClick: () => setOpen(false),
        }, l.label))
      ) : null,
      (ctaLabel || links.length) ? React.createElement('div', { className: 'rse-navbar__actions' },
        ctaLabel ? React.createElement('a', { className: 'rse-navbar__cta', href: ctaHref || '#', onClick: onCtaClick }, ctaLabel) : null,
        links.length ? React.createElement('button', {
          ref: toggleRef, type: 'button', className: 'rse-navbar__toggle',
          'aria-expanded': open ? 'true' : 'false', 'aria-controls': navId,
          'aria-label': open ? closeMenuLabel : menuLabel,
          onClick: () => setOpen((v) => !v),
        }, React.createElement(Icon, { name: open ? 'x' : 'menu', size: 22 })) : null
      ) : null
    )
  );
});
