import type { ReactNode } from 'react';

/** Контурные знаки главной и кабинетов. Смысл всегда повторён текстом рядом. Классы — для scenes.ts. */
const PATHS = {
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 6.5V12l3.5 2" />
    </>
  ),
  layers: (
    <>
      <path d="m12 2.5 9.5 5-9.5 5-9.5-5z" />
      <path className="layer" d="m2.5 12 9.5 5 9.5-5" />
      <path className="layer" d="m2.5 16.5 9.5 5 9.5-5" />
    </>
  ),
  shield: <path d="M12 2.2 20.5 5v6.5c0 5-3.5 8.5-8.5 10.3-5-1.8-8.5-5.3-8.5-10.3V5zM8.3 12l2.7 2.7 4.8-5" />,
  mail: (
    <>
      <path d="M2.5 5h19v14h-19z" />
      <path className="flap" d="m3 5.7 9 7.3 9-7.3" />
    </>
  ),
  form: (
    <>
      <path d="M4 2.5h12l4 4v15H4zM15.5 2.5V7H20" />
      <path className="line" d="M8 11h8" />
      <path className="line" d="M8 14h8" />
      <path className="line" d="M8 17h5" />
    </>
  ),
  stethoscope: (
    <>
      <path d="M7.5 3H5v6a5 5 0 0 0 10 0V3h-2.5" />
      <path className="tube" d="M10 14v2.5a5 5 0 0 0 10 0V13" />
      <circle className="bell" cx="20" cy="11" r="2" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="7.5" r="4.5" />
      <path d="M3.5 21c0-4.5 3.5-6.5 8.5-6.5s8.5 2 8.5 6.5z" />
    </>
  ),
  pill: (
    <path d="M4.2 19.8a5 5 0 0 1 0-7l8.6-8.6a5 5 0 0 1 7 7l-8.6 8.6a5 5 0 0 1-7 0zM8.5 8.5l7 7" />
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19M12 2.5c5 5.5 5 13.5 0 19-5-5.5-5-13.5 0-19z" />
    </>
  ),
  link: (
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4L12 18.4" />
  ),
  phone: <path d="M7 2.5h10v19H7zM11 18.5h2" />,
  lock: (
    <>
      <path d="M5 10.5h14v11H5zM12 15v2.5" />
      <path className="shackle" d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="16.5" r="4.5" />
      <path d="M10.8 13.2 20.5 3.5M16 8l3.5 3.5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  calendar: <path d="M3.5 5h17v15.5h-17zM3.5 10h17M8 2.5v4.5M16 2.5v4.5" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  close: <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />,
  logout: <path d="M14 4H4.5v16H14M10 12h11m-4.5-4.5L21 12l-4.5 4.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  qr: <path d="M3.5 3.5h6v6h-6zM14.5 3.5h6v6h-6zM3.5 14.5h6v6h-6zM14.5 14.5h2v2M20.5 14.5v6h-6" />,
  refresh: <path d="M20 12a8 8 0 1 1-2.5-5.800L20 8.5M20 3.5v5h-5" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m15.5 15.5 5.5 5.5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
