import type { CategoryIcon } from "~/lib/types";

type Name =
  | CategoryIcon
  | "search"
  | "arrow"
  | "shield"
  | "person"
  | "plus-box"
  | "clock"
  | "menu"
  | "close"
  | "check"
  | "external"
  | "mail"
  | "whatsapp"
  | "link"
  | "heart"
  | "news"
  | "alert";

const PATHS: Record<Name, React.ReactNode> = {
  diagnostic: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M7 11h2l1.5-3 3 6 1.5-3h2M9 21h6M12 17v4" />
    </>
  ),
  hospital: (
    <>
      <path d="M3 7v12M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-8v6" />
      <circle cx="6.5" cy="11" r="2" />
    </>
  ),
  laboratory: <path d="M6 21h12M9 18h6M10 3l4 2-3 7-4-2zM12 12a5 5 0 0 1 4 6" />,
  consumables: (
    <>
      <rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)" />
      <path d="M10 10l4 4" />
    </>
  ),
  clinical: (
    <>
      <path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2" />
      <circle cx="18" cy="12" r="2" />
    </>
  ),
  personal: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M4 12h4l2-3 3 6 2-3h5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  shield: (
    <>
      <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  "plus-box": (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12h8M12 8v8" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12 5 5 9-10" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M3.5 20.5l1.4-4.1A8.5 8.5 0 1 1 8 19.3z" />
      <path d="M9.2 8.3c-.4.9-.1 2.4 1 3.7s2.6 2 3.6 1.7l.7-1.2-1.6-.9-.7.6c-.7-.3-1.4-1-1.7-1.7l.6-.7-.8-1.6z" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10ZM9.5 11.5h1.5l1-2 1.5 4 1-2h1" />,
  news: (
    <>
      <path d="M5 5h12v14H6a2 2 0 0 1-2-2V8M17 9h3v8a2 2 0 0 1-2 2" />
      <path d="M8 9h6M8 12h6M8 15h4" />
    </>
  ),
  alert: (
    <>
      <path d="M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9.5v4.5M12 17.5h.01" />
    </>
  ),
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
};

export function Icon({
  name,
  size = 20,
  strokeWidth = 2,
  className,
}: {
  name: Name;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
