// The "About" frame in Figma (node 79:12391).
export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="flex flex-col gap-6">
      <h2 id="about-title" className="display-sm-semibold">
        About
      </h2>
      {/* Temporary: the frame's empty room for testing scroll. */}
      <div aria-hidden="true" className="scroll-space rounded-xl border-1 border-neutral-subtle" />
      <p className="body-md-regular text-neutral-subtle">
        Brief description of myself to colleagues and potential workers.
      </p>
    </section>
  );
}
