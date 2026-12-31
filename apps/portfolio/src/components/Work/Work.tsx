import { Button } from '@studio/ui';
import { ArrowRight } from 'lucide-react';
import { CASES } from '../../content/cases';
import { CaseItem } from '../CaseItem';

// The "Work" frame in Figma (node 28:5066).
export function Work() {
  return (
    <section
      id="work"
      aria-labelledby="work-title"
      // 40px of room above the heading when a link scrolls here, as Contact has. The negative
      // margin takes it back, so the layout doesn’t change.
      className="-mt-10 flex scroll-mt-14 flex-col gap-6 pt-10 lg:scroll-mt-16"
    >
      <h2 id="work-title" className="display-sm-semibold">
        Work
      </h2>
      <div className="flex flex-col gap-12">
        {CASES.map((item) => (
          <CaseItem
            key={item.headline}
            {...item}
            // The button does nothing yet: Button can't be a link.
            actions={<Button label="View case study" variant="subtle" iconAfter={ArrowRight} />}
          />
        ))}
      </div>
    </section>
  );
}
