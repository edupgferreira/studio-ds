import './foundations.css';
import './doc.generated.css';
import type { ReactNode } from 'react';
import { Logo } from '../components/Logo';

// The pieces the Foundations pages share. Docs only: not exported from @studio/ui.

export function Page({
  group,
  title,
  intro,
  children,
}: {
  group: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-base text-neutral-default min-h-screen">
      <div className="max-w-page mx-auto flex flex-col gap-12 px-4 py-8 md:px-8">
        <header className="flex flex-col gap-4">
          <p className="flex items-center gap-2 body-sm-regular text-neutral-subtle">
            <Logo size="md" />
            Studio Foundations
          </p>
          <h1 className="display-md-semibold">
            <span className="text-neutral-subtle">{group}</span> / {title}
          </h1>
          <p className="body-md-regular text-neutral-subtle max-w-page">{intro}</p>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="heading-xl-semibold">{title}</h2>
        {subtitle ? (
          <p className="body-md-regular text-neutral-subtle max-w-page">{subtitle}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function SubSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="heading-lg-semibold text-neutral-subtle">{title}</h3>
      {children}
    </div>
  );
}

/** A token or class name. */
export function Code({ children }: { children: ReactNode }) {
  return <code className="code-xs-regular">{children}</code>;
}

/** A Light or Dark panel that shows its theme whatever the toolbar says. */
export function ThemePanel({ theme, children }: { theme: 'light' | 'dark'; children: ReactNode }) {
  return (
    <div
      data-theme={theme}
      className="bg-base text-neutral-default border-neutral-subtle rounded-lg border-1 p-6"
    >
      {children}
    </div>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="body-sm-regular w-full text-left">
        <thead>
          <tr className="border-neutral-subtle border-b">
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className="body-xs-semibold text-neutral-subtle px-2 py-2 align-bottom"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <tr className="border-neutral-subtle border-b align-top">{children}</tr>;
}

export function Cell({ children, wrap = false }: { children: ReactNode; wrap?: boolean }) {
  return (
    <td className={wrap ? 'max-w-md px-2 py-3' : 'px-2 py-3 whitespace-nowrap'}>{children}</td>
  );
}
