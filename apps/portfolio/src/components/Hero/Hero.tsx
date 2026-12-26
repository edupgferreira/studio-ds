import { Avatar } from '@studio/ui';
import { MapPin, Pencil } from 'lucide-react';
import photo from '../../assets/eduardo-ferreira.jpg';
import { HighlightItem } from '../HighlightItem';

// The "Hero" frame of Portfolio v1 in Figma (node 17:1470).
export function Hero() {
  return (
    <div className="flex max-w-lg flex-col gap-12 py-10">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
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
      <ul role="list" className="flex flex-wrap gap-x-16 gap-y-6">
        <HighlightItem
          icon={Pencil}
          headline="Recent experience"
          subtitle="Product Designer @ RD Station · TOTVS"
        />
        <HighlightItem icon={MapPin} headline="Location" subtitle="Fortaleza, Brazil · Remote" />
      </ul>
    </div>
  );
}
