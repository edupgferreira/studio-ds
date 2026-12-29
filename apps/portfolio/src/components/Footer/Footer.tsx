import { Divider, Instagram, Linkedin, Logo, Tooltip, TooltipTrigger } from '@studio/ui';
import { Check, Copy } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-aria-components';
import { EMAIL, INSTAGRAM, LINKEDIN } from '../../content/contact';
import { FooterLink } from '../FooterLink';

const SOCIALS = [
  { name: 'LinkedIn', href: LINKEDIN, Icon: Linkedin },
  { name: 'Instagram', href: INSTAGRAM, Icon: Instagram },
];

// A link that looks like a tertiary md IconButton: IconButton can't be a link.
const social =
  'relative inline-flex size-10 touch-target cursor-pointer items-center justify-center ' +
  'rounded-md icon-neutral-subtle outline-none hover-fade data-hovered:bg-neutral-base-hover ' +
  'data-pressed:bg-neutral-base-hover data-focus-visible:focus-ring-edge';

function Column({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <nav aria-labelledby={id} className="flex flex-col items-start gap-2 lg:col-span-3 lg:gap-3">
      <h2 id={id} className="body-sm-semibold text-neutral-default">
        {title}
      </h2>
      {children}
    </nav>
  );
}

// Copies the address, then shows a check and a "Copied" Tooltip for 2 seconds.
function Email() {
  const [isCopied, setCopied] = useState(false);
  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [isCopied]);
  return (
    <>
      <TooltipTrigger isOpen={isCopied}>
        <FooterLink
          label={EMAIL}
          icon={isCopied ? Check : Copy}
          // Nothing is claimed when the browser refuses the clipboard.
          onPress={() =>
            void navigator.clipboard?.writeText(EMAIL).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        />
        <Tooltip label="Copied" />
      </TooltipTrigger>
      <span role="status" className="sr-only">
        {isCopied ? 'Copied' : ''}
      </span>
    </>
  );
}

/** The end of every page (Figma: Footer). Full width, lined up with the bar and the content. */
export function Footer() {
  return (
    <footer id="contact" className="bg-base">
      <div className="max-w-page mx-auto flex flex-col gap-10 px-4 pb-16 md:px-8">
        <Divider decorative />
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6">
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="flex items-center gap-3">
              {/* Decorative: the name is written next to it. */}
              <span aria-hidden="true" className="inline-flex">
                <Logo size="lg" />
              </span>
              <p className="heading-lg-semibold text-neutral-default">Eduardo Ferreira</p>
            </div>
            <p className="max-w-md body-md-regular text-neutral-subtlest">
              Product Designer with 7+ years’ experience in fintech and conversational products,
              from startups to large-scale SaaS.
            </p>
          </div>
          <Column id="footer-explore" title="Explore">
            <ul role="list" className="flex flex-col items-start">
              {['Work', 'Experience', 'About'].map((label) => (
                <li key={label} className="flex">
                  <FooterLink label={label} href={`#${label.toLowerCase()}`} />
                </li>
              ))}
              {/* Like the NavBar's Resume Button, it has nothing to open yet. */}
              <li className="flex">
                <FooterLink label="Resume" />
              </li>
            </ul>
          </Column>
          <Column id="footer-contact" title="Contact">
            <div className="flex flex-col items-start">
              <Email />
              {/* Pulled left, so the icons line up with the text. */}
              <ul role="list" className="-ml-2 flex gap-2 py-1">
                {SOCIALS.map(({ name, href, Icon }) => (
                  <li key={name} className="flex">
                    <TooltipTrigger>
                      <Link
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${name}, opens in a new tab`}
                        className={social}
                      >
                        <Icon className="size-5" />
                      </Link>
                      <Tooltip label={name} />
                    </TooltipTrigger>
                  </li>
                ))}
              </ul>
            </div>
          </Column>
        </div>
        <p className="body-xs-regular text-neutral-subtle">© {__BUILD_YEAR__} Eduardo Ferreira</p>
      </div>
    </footer>
  );
}
