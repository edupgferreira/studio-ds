import { Avatar, Instagram, Linkedin, Tooltip, TooltipTrigger } from '@studio/ui';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-aria-components';
import photo from '../../assets/eduardo-ferreira.jpg';
import { EMAIL, INSTAGRAM, LINKEDIN } from '../../content/contact';
import { FooterLink } from '../FooterLink';

const SOCIALS = [
  { name: 'LinkedIn', href: LINKEDIN, Icon: Linkedin },
  { name: 'Instagram', href: INSTAGRAM, Icon: Instagram },
];

// A link that looks like a subtle, circle md IconButton: IconButton can't be a link.
const social =
  'relative inline-flex size-10 touch-target cursor-pointer items-center justify-center ' +
  'rounded-full bg-neutral-subtle icon-neutral-subtle outline-none hover-fade ' +
  'data-hovered:bg-neutral-subtle-hover data-pressed:bg-neutral-subtle-hover ' +
  'data-focus-visible:focus-ring-edge';

const column = 'flex flex-col items-start gap-2 lg:col-span-3 lg:gap-3';
const heading = 'body-sm-semibold text-neutral-default';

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
    <footer id="contact" className="scroll-mt-14 lg:scroll-mt-16 bg-alt pb-10">
      <div className="max-w-page mx-auto flex flex-col gap-10 px-4 py-10 md:px-8 lg:py-12">
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6">
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="flex items-center gap-3">
              {/* Decorative: the name is written next to it. */}
              <Avatar size="lg" name="Eduardo Ferreira" src={photo} decorative />
              <div>
                <p className="body-md-bold text-neutral-default">Eduardo Ferreira</p>
                <p className="body-sm-regular text-neutral-subtle">Product Designer</p>
              </div>
            </div>
            <p className="max-w-md body-md-regular text-neutral-subtlest">
              7+ years’ experience in fintech and conversational products, from startups to
              large-scale SaaS.
            </p>
          </div>
          <nav aria-labelledby="footer-explore" className={column}>
            <h2 id="footer-explore" className={heading}>
              Explore
            </h2>
            <ul role="list" className="flex flex-col items-start">
              {['Work', 'Experience', 'About'].map((label) => (
                <li key={label} className="flex">
                  <FooterLink label={label} href={`#${label.toLowerCase()}`} />
                </li>
              ))}
              {/* Like the NavBar's Resume Button, it has nothing to open yet. */}
              <li className="flex">
                <FooterLink label="Resume" icon={ExternalLink} />
              </li>
            </ul>
          </nav>
          <div className={column}>
            <h2 id="footer-contact" className={heading}>
              Contact
            </h2>
            <ul role="list" aria-labelledby="footer-contact" className="flex flex-col items-start">
              <li className="flex">
                <Email />
              </li>
              {/* Pulled left, so the icons line up with the text. */}
              <li>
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
              </li>
            </ul>
          </div>
        </div>
        <p className="body-xs-regular text-neutral-subtle">© {__BUILD_YEAR__} Eduardo Ferreira</p>
      </div>
    </footer>
  );
}
