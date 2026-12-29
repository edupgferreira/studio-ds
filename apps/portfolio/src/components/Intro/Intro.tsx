import type { ReactNode } from 'react';

// Temporary: the frame's empty room for testing scroll.
const space = <div aria-hidden="true" className="scroll-space" />;

// The "Experience" and "About" frames in Figma (nodes 79:12384 and 79:12391): a section title and a
// short text.
export function Intro({
  id,
  title,
  children,
  spaceBefore,
  spaceAfter,
}: {
  id: string;
  title: string;
  children: ReactNode;
  spaceBefore?: boolean;
  spaceAfter?: boolean;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-6">
      <h2 id={`${id}-title`} className="display-sm-semibold">
        {title}
      </h2>
      {spaceBefore && space}
      <p className="body-md-regular text-neutral-subtle">{children}</p>
      {spaceAfter && space}
    </section>
  );
}
