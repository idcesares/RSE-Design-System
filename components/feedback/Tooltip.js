'use client';
import React from 'react';
const cx = (...c) => c.filter(Boolean).join(' ');
export const Tooltip = React.forwardRef(function Tooltip({ label, children, className, onFocus, onBlur, onPointerEnter, onPointerLeave, ...rest }, ref) {
  const [active, setActive] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const id = 'rse-tip-' + React.useId().replace(/:/g, '');
  React.useEffect(() => {
    if (!active || dismissed) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setDismissed(true); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, dismissed]);
  const trigger = React.isValidElement(children) ? React.cloneElement(children, {
    'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' ')
  }) : children;
  return React.createElement('span', {
    ref, className: cx('rse-tooltip', className), 'data-dismissed': dismissed ? '' : undefined, ...rest,
    onFocus: (event) => { setActive(true); setDismissed(false); if (onFocus) onFocus(event); },
    onBlur: (event) => { if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) { setActive(false); setDismissed(false); } if (onBlur) onBlur(event); },
    onPointerEnter: (event) => { setActive(true); setDismissed(false); if (onPointerEnter) onPointerEnter(event); },
    onPointerLeave: (event) => { if (!event.currentTarget.contains(document.activeElement)) { setActive(false); setDismissed(false); } if (onPointerLeave) onPointerLeave(event); }
  }, trigger, React.createElement('span', { className: 'rse-tooltip__bubble', id, role: 'tooltip' }, label));
});
