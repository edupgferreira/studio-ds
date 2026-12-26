import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Tag, TagGroup } from '@studio/ui';

export interface CaseItemProps {
  /** Where the cover sits from lg. On phones and tablets it is always on top. */
  coverSide?: 'left' | 'right';
  /** The company or project, above the title. */
  caption?: string;
  headline: string;
  /** One or two sentences: the problem, who had it and why it mattered. */
  subtitle?: string;
  /** Three at most, in this order: role, key decision, result. */
  points?: string[];
  /** check for results and responsibilities, bullet for plain facts. */
  marker?: 'check' | 'bullet';
  tags?: string[];
  /** One or two md buttons, the main one last. */
  actions?: ReactNode;
  /** A 3:2 picture. Without it, the cover is an empty tile. */
  cover?: { src: string; alt: string };
}

/**
 * One project on the Home page (Figma: Local components, CaseItem). Two equal halves of the page
 * grid from lg, one column below. The cover always comes first in the HTML, so it is on top on
 * phones; `coverSide` only moves it from lg.
 */
export function CaseItem({
  coverSide = 'left',
  caption,
  headline,
  subtitle,
  points = [],
  marker = 'check',
  tags = [],
  actions,
  cover,
}: CaseItemProps) {
  return (
    <article className="grid items-start gap-6 lg:grid-cols-2">
      <div
        className={
          'aspect-3/2 overflow-hidden rounded-xl bg-neutral-subtlest ' +
          (coverSide === 'right' ? 'lg:order-last' : '')
        }
      >
        {cover && (
          <img src={cover.src} alt={cover.alt} loading="lazy" className="size-full object-cover" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            {caption && <p className="body-sm-semibold text-neutral-subtle">{caption}</p>}
            <div className="flex flex-col gap-3">
              <h3 className="heading-xl-semibold text-neutral-default">{headline}</h3>
              {subtitle && <p className="body-md-regular text-neutral-subtle">{subtitle}</p>}
            </div>
          </div>
          {points.length > 0 && (
            // role="list": Safari drops the list role when the markers are removed.
            <ul role="list" className="flex flex-col gap-2">
              {points.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="flex size-5 shrink-0 items-center justify-center"
                  >
                    {marker === 'check' ? (
                      <Check className="size-5 icon-highlight-default" />
                    ) : (
                      <span className="size-1 rounded-full bg-current icon-neutral-subtle" />
                    )}
                  </span>
                  <span className="body-sm-regular text-neutral-default">{point}</span>
                </li>
              ))}
            </ul>
          )}
          {tags.length > 0 && (
            <TagGroup aria-label={`${headline}: tags`}>
              {tags.map((tag) => (
                <Tag key={tag} id={tag} label={tag} />
              ))}
            </TagGroup>
          )}
        </div>
        {actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
      </div>
    </article>
  );
}
