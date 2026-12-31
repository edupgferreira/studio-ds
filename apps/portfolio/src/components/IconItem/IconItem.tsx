import type { IconComponent } from '@studio/ui';

export interface IconItemProps {
  /** Decorative: the label says what the chapter is. */
  icon: IconComponent;
  label: string;
  description: string;
}

/** One chapter in About, led by an icon (Figma: IconItem). The same at every width. */
export function IconItem({ icon: Icon, label, description }: IconItemProps) {
  return (
    <li className="flex items-start gap-4">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-md bg-highlight-subtlest"
      >
        <Icon className="size-5 icon-highlight-default" />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="body-md-semibold text-neutral-default">{label}</h3>
        <p className="body-md-regular text-neutral-subtle">{description}</p>
      </div>
    </li>
  );
}
