import type { IconComponent } from '@studio/ui';
import { Button, Link } from 'react-aria-components';

// 40px below lg, so links are easy to tap, and 32px from lg. The ring sits space-1 outside the
// text on each side (-mx-1 px-1). Hover darkens the label and draws a 2px line under it, as on a
// NavBarItem.
const look =
  'relative -mx-1 inline-flex h-10 cursor-pointer items-center gap-2 rounded-sm px-1 outline-none ' +
  'body-sm-regular text-neutral-subtle hover-fade data-hovered:text-neutral-default lg:text-neutral-default ' +
  'data-focus-visible:focus-ring-edge after:pointer-events-none after:absolute after:inset-x-1 ' +
  'after:bottom-1 after:opacity-0 after:indicator-bar after:indicator-bar-hover after:hover-fade ' +
  'data-hovered:after:opacity-100 lg:h-8';

type FooterLinkProps = {
  label: string;
  /** A 16px icon after the label. */
  icon?: IconComponent;
} & ({ href: string; onPress?: never } | { href?: never; onPress?: () => void });

/** One link in the Footer (Figma: FooterLink): a link with `href`, otherwise a button. */
export function FooterLink({ label, icon: Icon, href, onPress }: FooterLinkProps) {
  const content = (
    <>
      {label}
      {Icon && <Icon aria-hidden className="size-4 icon-neutral-subtle" />}
    </>
  );
  return href ? (
    <Link href={href} className={look}>
      {content}
    </Link>
  ) : (
    <Button onPress={onPress} className={look}>
      {content}
    </Button>
  );
}
