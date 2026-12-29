import { Button } from '@studio/ui';
import { CASES } from '../../content/cases';
import { CaseItem } from '../CaseItem';

// The "Work" frame in Figma (node 28:5066).
export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="flex flex-col gap-6">
      <h2 id="work-title" className="display-sm-semibold">
        Work
      </h2>
      <div className="flex flex-col gap-12">
        {CASES.map((item) => (
          <CaseItem
            key={item.headline}
            {...item}
            // The buttons do nothing yet: Button can't be a link.
            actions={
              <>
                <Button label="Label" variant="subtle" />
                <Button label="Label" />
              </>
            }
          />
        ))}
      </div>
    </section>
  );
}
