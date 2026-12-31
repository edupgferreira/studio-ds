import { CompanyLogo } from '../CompanyLogo';

export interface ExperienceRowProps {
  company: string;
  initials: string;
  logo?: string;
  jobTitle: string;
  /** The first year, and the last when it is another one. */
  from: string;
  to?: string;
}

/**
 * One job (Figma: ExperienceRow). The company and the job title share a line, split by a "/" from
 * lg; a long title wraps under the company on a phone. Not a link.
 */
export function ExperienceRow({ company, initials, logo, jobTitle, from, to }: ExperienceRowProps) {
  return (
    <div className="flex items-center gap-2 py-2 lg:gap-3 lg:py-3">
      <CompanyLogo initials={initials} src={logo} />
      <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 lg:gap-x-2">
        <span className="body-sm-semibold text-neutral-default">{company}</span>
        <span aria-hidden="true" className="hidden body-sm-regular text-neutral-disabled lg:inline">
          /
        </span>
        <span className="body-sm-regular text-neutral-subtlest">{jobTitle}</span>
      </p>
      <p className="shrink-0 body-xs-regular text-neutral-subtle lg:body-sm-regular">
        <time dateTime={from}>{from}</time>
        {to && (
          <>
            {' – '}
            <time dateTime={to}>{to}</time>
          </>
        )}
      </p>
    </div>
  );
}
