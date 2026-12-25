import { Button, Tag, TagGroup } from '@studio/ui';

// The "Work" frame in Figma (node 28:5066). Titles, labels and images are placeholders from the
// frame: replace them before the site goes public.
const CASES = [
  { id: '01', client: 'RD Station Conversas' },
  { id: '02', client: 'RD Station · TOTVS' },
  { id: '03', client: 'FortBrasil' },
];

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="flex flex-col gap-10">
      <h2 id="work-title" className="display-sm-semibold">
        Work
      </h2>
      {CASES.map(({ id, client }, index) => (
        <article key={id} aria-labelledby={`case-${id}-title`} className="case">
          {/* The image to come. Every second row has it on the right from lg. */}
          <div
            aria-hidden="true"
            className={`case-media bg-neutral-subtlest rounded-xl ${index % 2 ? 'case-media-end' : ''}`}
          />
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <p className="body-sm-semibold text-neutral-subtle">{client}</p>
                <div className="flex flex-col gap-3">
                  <h3 id={`case-${id}-title`} className="heading-xl-semibold">
                    Case {id}:
                  </h3>
                  <p className="body-md-regular text-neutral-subtle">
                    Product Designer with 7 years’ experience across SaaS platforms and startups, in
                    sectors such as Conversational AI, Fintech and CRM.
                  </p>
                </div>
              </div>
              <TagGroup aria-label={`Case ${id} categories`}>
                <Tag id="first" label="Label" />
                <Tag id="second" label="Label" />
              </TagGroup>
            </div>
            <div className="flex flex-wrap justify-end gap-3">
              <Button label="Label" />
              <Button label="Label" variant="subtle" />
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
