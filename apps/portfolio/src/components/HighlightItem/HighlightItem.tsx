import type { IconComponent } from '@studio/ui';

export interface HighlightItemProps {
  /** A lucide-react icon. Decorative: the label carries the meaning. Without it, only the text. */
  icon?: IconComponent;
  /** Names the fact: “Location”. */
  label: string;
  /** The fact itself. */
  value: string;
}

/**
 * One key fact, in the hero or in a case (Figma: Local components, HighlightItem). Put it inside a
 * list.
 */
export function HighlightItem({ icon: Icon, label, value }: HighlightItemProps) {
  return (
    <li className="flex flex-col gap-3">
      {Icon && <Icon aria-hidden className="size-5 icon-highlight-default" />}
      <div className="flex flex-col">
        <span className={`text-neutral-subtlest ${Icon ? 'body-sm-bold' : 'body-sm-semibold'}`}>
          {label}
        </span>
        <span className="body-md-regular text-neutral-default">{value}</span>
      </div>
    </li>
  );
}
