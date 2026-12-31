import { JOBS } from '../../content/experience';
import { ExperienceRow } from '../ExperienceRow';

// The Divider's own line (sm), in Border/Neutral/Disabled.
const line = 'flex h-1 items-center before:w-full before:border-t before:border-neutral-disabled';

// The "Experience" frame in Figma (node 79:12384).
export function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="flex scroll-mt-14 flex-col gap-6 lg:scroll-mt-16 lg:py-10"
    >
      <h2 id="experience-title" className="display-sm-semibold">
        Experience
      </h2>
      {/* role="list": Safari drops the list role when the markers are removed. */}
      <ul role="list" className="flex flex-col">
        {JOBS.map((job, index) => (
          <li key={job.company}>
            {/* Between rows, not after the last one. */}
            {/* Fainter than the Divider component, which the frame overrides here. */}
            {index > 0 && <div aria-hidden="true" className={line} />}
            <ExperienceRow {...job} />
          </li>
        ))}
      </ul>
    </section>
  );
}
