import React from 'react';
export interface NavbarLink { label: string; href?: string; }
export interface NavbarProps extends React.HTMLAttributes<HTMLElement> {
  /** Logo image URL */
  logoSrc?: string;
  /** White lockup for dark surfaces. Optional; CSS follows the nearest explicit theme or auto mode */
  logoDarkSrc?: string;
  /** Alt text for the logo */
  logoAlt?: string;
  /** Optional home URL wrapping the logo */
  logoHref?: string;
  /** Text links; collapse into a mobile toggle menu below 834px */
  links?: NavbarLink[];
  /** The link whose href matches gets aria-current="page" and an active indicator */
  activeHref?: string;
  /** Call-to-action label; omit for no button */
  ctaLabel?: string;
  ctaHref?: string;
  onCtaClick?: () => void;
  /** Accessible label for opening the mobile menu (default 'Abrir menu') */
  menuLabel?: string;
  /** Accessible label for closing the mobile menu (default 'Fechar menu') */
  closeMenuLabel?: string;
}
/** Sticky site header: logo, text links, one call to action and an accessible mobile menu below 834px. */
export const Navbar: React.ForwardRefExoticComponent<NavbarProps & React.RefAttributes<HTMLElement>>;
