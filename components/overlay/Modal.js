'use client';
import React from 'react';
import { Icon } from '../core/Icon.js';
const cx = (...c) => c.filter(Boolean).join(' ');
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
// Panels of the open dialogs. The one painted on top (last in the document) answers the keyboard;
// the page scrolls again when none is left.
const openDialogs = [];
const isOnTop = (node) => openDialogs.every(other => other === node || !(node.compareDocumentPosition(other) & 4 /* FOLLOWING */));
let pageOverflow = '';
export const Modal = React.forwardRef(function Modal({ open, onClose, title, children, footer, size = 'md', className, onClick, ...rest }, forwardedRef) {
  const panel = React.useRef(null);
  const close = React.useRef(onClose);
  close.current = onClose;
  const titleId = 'rse-modal-' + React.useId().replace(/:/g, '');
  React.useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const node = panel.current;
    const focusable = () => Array.from(node.querySelectorAll(FOCUSABLE)).filter(el => el.getClientRects().length && !el.closest('[inert]'));
    const onKey = (event) => {
      if (!isOnTop(node)) return;
      if (event.key === 'Escape') { event.stopPropagation(); if (close.current) close.current(); return; }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) { event.preventDefault(); node.focus(); return; }
      const edge = event.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || !node.contains(document.activeElement) || document.activeElement === node) {
        event.preventDefault(); (event.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    if (!openDialogs.length) { pageOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    openDialogs.push(node);
    if (isOnTop(node)) (focusable()[0] || node).focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      openDialogs.splice(openDialogs.indexOf(node), 1);
      if (!openDialogs.length) document.body.style.overflow = pageOverflow;
      if (previous && previous.isConnected && previous.focus) previous.focus();
    };
  }, [open]);
  if (!open) return null;
  return React.createElement('div', { className: 'rse-modal-backdrop', onClick: (event) => { if (event.target === event.currentTarget && onClose) onClose(); } },
    React.createElement('div', {
      ref: (node) => { panel.current = node; if (typeof forwardedRef === 'function') forwardedRef(node); else if (forwardedRef) forwardedRef.current = node; },
      className: cx('rse-modal', 'rse-modal--' + size, className), role: 'dialog', 'aria-modal': 'true',
      'aria-labelledby': title ? titleId : undefined, 'aria-label': title ? undefined : 'Diálogo', tabIndex: -1,
      ...rest, onClick: (event) => { event.stopPropagation(); if (onClick) onClick(event); }
    }, title || onClose ? React.createElement('div', { className: 'rse-modal__header' },
      title ? React.createElement('h3', { className: 'rse-modal__title', id: titleId }, title) : null,
      onClose ? React.createElement('button', { className: 'rse-modal__close', type: 'button', onClick: onClose, 'aria-label': 'Fechar' }, React.createElement(Icon, { name: 'x', size: 16 })) : null) : null,
      React.createElement('div', { className: 'rse-modal__body' }, children),
      footer ? React.createElement('div', { className: 'rse-modal__footer' }, footer) : null));
});
