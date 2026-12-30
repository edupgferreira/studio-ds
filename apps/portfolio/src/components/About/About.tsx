import { ABOUT } from '../../content/about';

// The "About" frame in Figma (node 79:12391). From lg, the text takes seven of twelve columns and
// the picture five.
export function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="flex scroll-mt-14 lg:scroll-mt-16 flex-col gap-6 py-6 lg:grid lg:grid-cols-12"
    >
      <div className="flex flex-col gap-6 lg:col-span-7">
        <div className="flex flex-col gap-1">
          <p className="body-sm-semibold text-neutral-subtlest">About me</p>
          <h2 id="about-title" className="display-sm-semibold">
            My unique approach
          </h2>
        </div>
        <div className="flex flex-col gap-4">
          {ABOUT.map((paragraph, index) => (
            // The placeholders repeat a text, so the place is the key.
            <p key={index} className="body-md-regular text-neutral-subtle">
              {paragraph}
            </p>
          ))}
        </div>
      </div>
      {/* An empty tile until there is a picture: as tall as the text from lg, 3:2 below. */}
      <div
        aria-hidden="true"
        className="aspect-3/2 rounded-xl bg-warning-subtlest lg:col-span-5 lg:aspect-auto"
      />
    </section>
  );
}
