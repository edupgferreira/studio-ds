import type { IconComponent } from '@studio/ui';

export interface HighlightItemProps {
  /** A lucide-react icon. Decorative: the headline carries the meaning. */
  icon: IconComponent;
  /** Names the fact: “Location”. */
  headline: string;
  /** The fact itself, in one line. */
  subtitle: string;
}

/** One key fact in the hero (Figma: Local components, HighlightItem). Put it inside a list. */
export function HighlightItem({ icon: Icon, headline, subtitle }: HighlightItemProps) {
  return (
    <li className="flex flex-col gap-3">
      <Icon aria-hidden className="size-5 icon-highlight-default" />
      <div className="flex flex-col">
        <span className="body-md-semibold text-neutral-default">{headline}</span>
        <span className="body-md-regular text-neutral-subtle">{subtitle}</span>
      </div>
    </li>
  );
}
