import Link from "next/link";

// The top of a screen: optional back link, the title, and anything on the right.
export function PageHeader({ title, back, aside }: { title: string; back?: string; aside?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-1 pb-4 pt-6">
      {back && (
        <Link href={back} className="-ml-1 inline-flex min-h-ds-tap items-center self-start px-1 text-ds-md font-medium text-ds-text">
          ‹ Back
        </Link>
      )}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-ds-2xl font-bold text-ds-text">{title}</h1>
        {aside}
      </div>
    </header>
  );
}
