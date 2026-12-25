import type { ReactNode } from 'react';

// The "Intro" frames in Figma (nodes 79:12384 and 79:12391): a section title and a short text.
export function Intro({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-4">
      <h2 id={`${id}-title`} className="display-sm-semibold">
        {title}
      </h2>
      <p className="body-md-regular text-neutral-subtle">{children}</p>
    </section>
  );
}
