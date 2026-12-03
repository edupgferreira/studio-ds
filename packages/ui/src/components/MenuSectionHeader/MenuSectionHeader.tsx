import { Header } from 'react-aria-components';

export interface MenuSectionHeaderProps {
  /** The group's name. It also names the group for screen readers. */
  label: string;
}

// 32px tall (size-lg), 12px bold, 12px side padding, in every Menu size.
export function MenuSectionHeader({ label }: MenuSectionHeaderProps) {
  return (
    <Header className="flex h-8 items-center px-3 body-xs-bold text-neutral-subtlest">
      {label}
    </Header>
  );
}
