import { CHAPTERS, INTRO } from '../../content/about';
import { IconItem } from '../IconItem';

// The "About" frame in Figma (node 79:12391). From lg, the text takes seven of twelve columns and
// the picture five.
export function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="-mt-10 flex scroll-mt-14 flex-col gap-6 pt-10 lg:scroll-mt-16 lg:grid lg:grid-cols-12"
    >
      <div className="flex flex-col gap-6 lg:col-span-7">
        <div>
          <p className="body-sm-semibold text-neutral-subtlest">About me</p>
          <h2 id="about-title" className="display-sm-semibold">
            My unique approach
          </h2>
        </div>
        <p className="body-md-regular text-neutral-subtle">{INTRO}</p>
        {/* role="list": Safari drops the list role when the markers are removed. */}
        <ul role="list" className="flex flex-col gap-6">
          {CHAPTERS.map((chapter) => (
            <IconItem key={chapter.label} {...chapter} />
          ))}
        </ul>
      </div>
      {/* An empty tile until there is a picture: as tall as the text from lg, 3:2 below. */}
      <div
        aria-hidden="true"
        className="aspect-3/2 rounded-xl bg-warning-subtlest lg:col-span-5 lg:aspect-auto"
      />
    </section>
  );
}
