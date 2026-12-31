import { Divider } from '@studio/ui';
import { JOBS } from '../../content/experience';
import { ExperienceRow } from '../ExperienceRow';

// The "Experience" frame in Figma (node 79:12384).
export function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      // 40px of room above the heading when a link scrolls here. From lg the frame has it
      // already; below, the negative margin takes it back.
      className="-mt-10 flex scroll-mt-14 flex-col gap-6 pt-10 lg:mt-0 lg:scroll-mt-16 lg:pb-10"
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
    </section>
  );
}
