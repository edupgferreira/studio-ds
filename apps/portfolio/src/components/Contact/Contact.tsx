import { Send } from 'lucide-react';
import { Link } from 'react-aria-components';
import { LINKEDIN } from '../../content/contact';

// A link that looks like a primary lg Button: Button can't be a link.
const button =
  'inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 ' +
  'bg-neutral-strong body-md-semibold text-neutral-inverse outline-none hover-fade ' +
  'data-hovered:bg-neutral-strong-hover data-pressed:bg-neutral-strong-hover ' +
  'data-focus-visible:focus-ring-outside';

/** The last section of the Home page (Figma: Contact): one message and one button, centred. */
export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="flex scroll-mt-14 flex-col items-center gap-8 py-10 text-center lg:scroll-mt-16"
    >
      <div className="flex max-w-lg flex-col items-center gap-4">
        <div className="flex flex-col gap-2">
          <p className="body-sm-semibold text-neutral-subtlest">Contact</p>
          <h2 id="contact-title" className="display-md-semibold">
            Let’s make something people trust
          </h2>
        </div>
        <p className="max-w-md body-md-regular text-neutral-subtle">
          I’m always glad to talk about product design, Fintech and Conversational AI, or a role on
          your team. Write to me in English or Portuguese.
        </p>
      </div>
      {/* The visible text comes first in the name, so speaking it still works. */}
      <Link
        href={LINKEDIN}
        target="_blank"
        rel="noreferrer"
        aria-label="Get in touch on LinkedIn, opens in a new tab"
        className={button}
      >
        Get in touch
        <Send aria-hidden className="size-4" />
      </Link>
    </section>
  );
}
