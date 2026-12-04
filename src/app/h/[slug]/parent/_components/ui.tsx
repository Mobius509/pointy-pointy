// Shared visual primitives for the parent tabs, in the kid app 2.0 look
// (white cards, kid-title type), across Review, Tasks, Activity, Goal, Settings.

export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="px-1 text-[28px] font-medium leading-[30px] text-kid-text">
      {children}
    </h1>
  );
}

// A card that opens and closes (native <details>), with a title, an
// optional one-line summary and a chevron.
export function AccordionCard({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="group kid-card py-5" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="kid-title block">{title}</span>
          {summary && <span className="block truncate text-[14px] text-kid-text opacity-70">{summary}</span>}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          className="size-5 text-kid-text transition-transform group-open:rotate-180 flex-shrink-0"
        >
          <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="mt-5">{children}</div>
    </details>
  );
}

// A white card that shows a title and chips, and opens to edit (<details>).
// `add`: the "+ Add …" card at the end of a list.
export function EditCard({
  title,
  chips,
  muted = false,
  add = false,
  children,
}: {
  title: string;
  chips?: React.ReactNode;
  muted?: boolean;
  add?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      className={`group kid-card py-5 ${add ? "bg-white/60" : ""} ${muted ? "opacity-70" : ""}`}
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-[19px] font-medium leading-6 text-kid-text">{title}</span>
          {chips && <span className="mt-2 flex flex-wrap gap-2">{chips}</span>}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          className="mt-1 size-5 flex-shrink-0 text-kid-text transition-transform group-open:rotate-180"
        >
          <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="mt-5">{children}</div>
    </details>
  );
}
