import { Avatar } from '@studio/ui';
import { Briefcase, MapPin } from 'lucide-react';
import photo from '../../assets/eduardo-ferreira.jpg';
import { HighlightItem } from '../HighlightItem';

// The "Hero" frame of Portfolio v1 in Figma (node 17:1470).
export function Hero() {
  return (
    <div className="flex max-w-lg flex-col gap-12 lg:pt-16 lg:pb-10">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            {/* Decorative: the name is written next to it. */}
            <Avatar name="Eduardo Ferreira" src={photo} decorative />
            <p className="body-md-regular text-neutral-default">Hello, I’m Eduardo</p>
          </div>
          <h1 className="display-lg-semibold">
            I design <span className="text-highlight-default">Fintech and Conversational</span>{' '}
            products people find easy to trust
          </h1>
        </div>
        <p className="body-lg-regular text-neutral-subtle">
          <strong className="body-lg-semibold">7+ years’</strong> experience in{' '}
          <strong className="body-lg-semibold">large scale SaaS</strong> and{' '}
          <strong className="body-lg-semibold">startups</strong>. I take products from discovery to
          launch with data-oriented decisions and attention to detail.
        </p>
      </div>
      <ul role="list" className="flex flex-wrap gap-x-16 gap-y-6">
        <HighlightItem icon={Briefcase} label="Recent experience" value="@ RD Station · TOTVS" />
        <HighlightItem icon={MapPin} label="Location" value="Fortaleza, Brazil · Remote" />
      </ul>
    </div>
  );
}
