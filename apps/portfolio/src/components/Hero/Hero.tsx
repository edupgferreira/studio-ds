import { MapPin, Pencil, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

// The "Hero Banner" frame of Portfolio v1 in Figma (node 17:1470).
export function Hero() {
  return (
    <div className="flex max-w-lg flex-col gap-12 py-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            {/* A placeholder for the photo, as in Figma. */}
            <span aria-hidden className="bg-neutral-default size-10 rounded-full" />
            <p className="body-md-regular">Hello, I’m Eduardo</p>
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
      <ul className="flex flex-wrap gap-x-12 gap-y-6">
        {/* Figma sets this item 447px wide, which no token gives. 5/8 of the banner is 450px. */}
        <Highlight icon={Pencil} title="Recent experience" className="w-full md:w-5/8">
          Product Designer @ RD Station · TOTVS
        </Highlight>
        <Highlight icon={MapPin} title="Location">
          Fortaleza, Brazil · UTC−3
        </Highlight>
      </ul>
    </div>
  );
}

function Highlight({
  icon: Icon,
  title,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <li className={className ? `flex flex-col gap-3 ${className}` : 'flex flex-col gap-3'}>
      <Icon aria-hidden strokeWidth={2} className="icon-highlight-default size-5" />
      <div className="flex flex-col gap-1">
        <h2 className="body-sm-semibold">{title}</h2>
        <p className="body-sm-regular text-neutral-subtle">{children}</p>
      </div>
    </li>
  );
}
