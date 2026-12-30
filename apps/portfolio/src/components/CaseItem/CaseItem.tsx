import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Tag, TagGroup, type TagProps } from '@studio/ui';
import { HighlightItem } from '../HighlightItem';

// The tint of an empty cover: the Home frame gives each case its own.
const COVER_TONES = {
  neutral: 'bg-neutral-subtlest',
  accent: 'bg-accent-subtlest',
  info: 'bg-info-subtlest',
};

const POINT_TEXT = { sm: 'body-sm-regular', md: 'body-md-regular' };

export interface CaseItemProps {
  /** Where the cover sits from lg. On phones and tablets it is always on top. */
  coverSide?: 'left' | 'right';
  coverTone?: keyof typeof COVER_TONES;
  /** The company or project, above the title. */
  caption?: string;
  headline: string;
  /** One or two sentences: the problem, who had it and why it mattered. */
  subtitle?: string;
  /** Short facts in equal columns, three at most, above the points: My role, Built for. */
  facts?: { label: string; value: string }[];
  /** Three at most, in this order: role, key decision, result. */
  points?: string[];
  /** The points' text size. */
  pointSize?: 'sm' | 'md';
  /** check for results and responsibilities, bullet for plain facts. */
  marker?: 'check' | 'bullet';
  tags?: Pick<TagProps, 'label' | 'variant'>[];
  /** One or two md buttons, the main one last. */
  actions?: ReactNode;
  /** A picture, cropped to the cover. Without it, the cover is an empty tile. */
  cover?: { src: string; alt: string };
}

/**
 * One project on the Home page (Figma: Local components, CaseItem). Two equal halves from lg, the
 * cover as tall as the text; one column below, with a 3:2 cover on top. The cover always comes
 * first in the HTML, so it is on top on phones; `coverSide` only moves it from lg.
 */
export function CaseItem({
  coverSide = 'left',
  coverTone = 'neutral',
  caption,
  headline,
  subtitle,
  facts = [],
  points = [],
  pointSize = 'sm',
  marker = 'check',
  tags = [],
  actions,
  cover,
}: CaseItemProps) {
  return (
    <article className="grid gap-4 lg:grid-cols-2 lg:gap-x-10">
      <div
        className={
          `relative aspect-3/2 overflow-hidden rounded-xl lg:aspect-auto ${COVER_TONES[coverTone]} ` +
          (coverSide === 'right' ? 'lg:order-last' : '')
        }
      >
        {cover && (
          // Out of the flow, so the picture never makes the row taller than the text.
          <img
            src={cover.src}
            alt={cover.alt}
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {caption && <p className="body-sm-semibold text-neutral-subtlest">{caption}</p>}
            <div className="flex flex-col gap-3">
              <h3 className="heading-xl-bold text-neutral-default">{headline}</h3>
              {subtitle && <p className="body-md-regular text-neutral-subtle">{subtitle}</p>}
            </div>
          </div>
          {(facts.length > 0 || points.length > 0) && (
            <div className="flex flex-col gap-3">
              {facts.length > 0 && (
                // role="list": Safari drops the list role when the markers are removed.
                <ul role="list" className="grid auto-cols-fr grid-flow-col gap-4">
                  {facts.map((fact) => (
                    <HighlightItem key={fact.label} {...fact} />
                  ))}
                </ul>
              )}
              {points.length > 0 && (
                <ul role="list" className="flex flex-col gap-3">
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
                      <span className={`${POINT_TEXT[pointSize]} text-neutral-default`}>
                        {point}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {tags.length > 0 && (
            <TagGroup aria-label={`${headline}: tags`}>
              {tags.map((tag, index) => (
                // The placeholders repeat a text, so the place is the id.
                <Tag key={index} id={index} {...tag} />
              ))}
            </TagGroup>
          )}
        </div>
        {actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
      </div>
    </article>
  );
}
