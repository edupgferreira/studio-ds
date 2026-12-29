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
 * One job (Figma: ExperienceRow). From lg the company and the job title share a line; below, the
 * title sits under the company. Not a link.
 */
export function ExperienceRow({ company, initials, logo, jobTitle, from, to }: ExperienceRowProps) {
  return (
    <div className="flex items-center gap-3 py-3">
      <CompanyLogo initials={initials} src={logo} />
      <p className="flex min-w-0 flex-1 flex-col lg:flex-row lg:gap-2">
        <span className="body-md-semibold text-neutral-default">{company}</span>
        <span aria-hidden="true" className="hidden body-md-regular text-neutral-disabled lg:inline">
          /
        </span>
        <span className="body-sm-regular text-neutral-subtle lg:body-md-regular">{jobTitle}</span>
      </p>
      <p className="shrink-0 body-sm-regular text-neutral-subtle">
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
