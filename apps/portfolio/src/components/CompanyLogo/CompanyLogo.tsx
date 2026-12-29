/**
 * A company's mark (Figma: CompanyLogo): a rounded square, as for every brand. Until there is a
 * logo it shows two initials. Decorative: the company's name is written next to it.
 */
export function CompanyLogo({ initials, src }: { initials: string; src?: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-xs bg-neutral-subtle body-xs-semibold text-neutral-subtle"
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials}
    </span>
  );
}
