import { ABOUT } from '../../content/about';

// The "About" frame in Figma (node 79:12391). The text and, from lg, the picture share the row.
export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="flex flex-col gap-6">
      <h2 id="about-title" className="display-sm-semibold">
        About
      </h2>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:gap-x-10">
        <div className="flex flex-col gap-4">
          {ABOUT.map((paragraph, index) => (
            // The placeholders repeat a text, so the place is the key.
            <p key={index} className="body-md-regular text-neutral-subtle">
              {paragraph}
            </p>
          ))}
        </div>
        {/* An empty tile until there is a picture: as tall as the text from lg, 3:2 below. */}
        <div
          aria-hidden="true"
          className="aspect-3/2 rounded-xl bg-warning-subtlest lg:aspect-auto"
        />
      </div>
    </section>
  );
}
