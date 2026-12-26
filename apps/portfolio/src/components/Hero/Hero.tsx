import { Avatar } from '@studio/ui';
import { MapPin, Pencil, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import photo from '../../assets/eduardo-ferreira.jpg';

// The "Hero" frame of Portfolio v1 in Figma (node 17:1470).
export function Hero() {
  return (
    <div className="flex max-w-lg flex-col gap-12 py-10">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            {/* Decorative: the name is written next to it. */}
            <Avatar name="Eduardo Ferreira" src={photo} decorative />
            <p className="body-md-regular text-neutral-subtlest">Hello, I’m Eduardo</p>
          </div>
          <h1 className="display-md-semibold">
            I design <span className="text-highlight-default">impactful</span> products focused on
            value and attention to detail
          </h1>
        </div>
        <p className="body-md-regular text-neutral-subtle">
          Product Designer with 7 years’ experience across SaaS platforms and startups, in sectors
          such as Conversational AI, Fintech and CRM.
        </p>
      </div>
      <ul className="flex flex-wrap gap-x-16 gap-y-6">
        <Highlight icon={Pencil} title="Recent experience">
          Product Designer @ RD Station · TOTVS
        </Highlight>
        <Highlight icon={MapPin} title="Location">
          Fortaleza, Brazil · Remote
        </Highlight>
      </ul>
    </div>
  );
}

function Highlight({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3">
      <Icon aria-hidden strokeWidth={2} className="icon-highlight-default size-5" />
      <div className="flex flex-col">
        <h2 className="body-md-semibold">{title}</h2>
        <p className="body-md-regular text-neutral-subtle">{children}</p>
      </div>
    </li>
  );
}
