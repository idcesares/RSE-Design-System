import React from 'react';
const cx = (...c) => c.filter(Boolean).join(' ');
export const Stat = React.forwardRef(function Stat({ value, label, description, meta, icon, accent = 'primary', variant = 'plain', align = 'left', size = 'md', className, ...rest }, ref) {
  return React.createElement('div', {
    ref, className: cx('rse-stat', 'rse-stat--' + accent, 'rse-stat--' + size, variant !== 'plain' && 'rse-stat--' + variant, align === 'center' && 'rse-stat--center', className), ...rest
  },
    icon ? React.createElement('span', { className: 'rse-stat__icon', 'aria-hidden': 'true' }, icon) : null,
    React.createElement('span', { className: 'rse-stat__value' }, value),
    React.createElement('span', { className: 'rse-stat__label' }, label),
    meta ? React.createElement('span', { className: 'rse-stat__meta' }, meta) : null,
    description ? React.createElement('p', { className: 'rse-stat__description' }, description) : null
  );
});
