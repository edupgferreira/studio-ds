import { Button, Divider } from '@studio/ui';
import { ExternalLink } from 'lucide-react';
import { JOBS } from '../../content/experience';
import { ExperienceRow } from '../ExperienceRow';

// The "Experience" frame in Figma (node 79:12384).
export function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="flex scroll-mt-14 lg:scroll-mt-16 flex-col gap-6"
    >
      <h2 id="experience-title" className="display-sm-semibold">
        Experience
      </h2>
      {/* role="list": Safari drops the list role when the markers are removed. */}
      <ul role="list" className="flex flex-col">
        {JOBS.map((job, index) => (
          <li key={job.company}>
            {/* Between rows, not after the last one. */}
            {index > 0 && <Divider decorative />}
            <ExperienceRow {...job} />
          </li>
        ))}
      </ul>
      {/* Like the other Resume buttons, it has nothing to open yet. */}
      <div className="flex justify-center">
        <Button label="View resume" variant="highlight" iconAfter={ExternalLink} />
      </div>
    </section>
  );
}
