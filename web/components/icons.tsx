// Íconos de trazo propios (24x24, stroke 1.7) para mantener un lenguaje visual único.
type P = React.SVGProps<SVGSVGElement>;
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const IconHome = (p: P) => (<svg {...base} {...p}><path d="M4 11.5 12 5l8 6.5" /><path d="M6 10v9h12v-9" /><path d="M10 19v-5h4v5" /></svg>);
export const IconChart = (p: P) => (<svg {...base} {...p}><path d="M4 19h16" /><path d="M7 15V9" /><path d="M7 7v1" /><path d="M12 16V6" /><path d="M17 14v-4" /><path d="M17 8V7" /></svg>);
export const IconWallet = (p: P) => (<svg {...base} {...p}><rect x="3.5" y="6" width="17" height="13" rx="2.5" /><path d="M3.5 10h17" /><path d="M16 14.5h1.5" /><path d="M6 6V5.5A1.5 1.5 0 0 1 7.5 4h9A1.5 1.5 0 0 1 18 5.5V6" /></svg>);
export const IconCompare = (p: P) => (<svg {...base} {...p}><path d="M7 4v16" /><path d="M17 4v16" /><path d="m4 8 3-3 3 3" /><path d="m14 16 3 3 3-3" /></svg>);
export const IconNews = (p: P) => (<svg {...base} {...p}><path d="M5 5h11v14H6a1 1 0 0 1-1-1z" /><path d="M16 9h3v9a1 1 0 0 1-1 1h-2" /><path d="M8 9h5" /><path d="M8 12.5h5" /><path d="M8 16h3" /></svg>);
export const IconSpark = (p: P) => (<svg {...base} {...p}><path d="M12 3.5 13.8 9l5.7 1.5-5.7 1.6L12 18l-1.8-5.9-5.7-1.6L10.2 9z" /><path d="M18.5 16.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6z" /></svg>);
export const IconInfo = (p: P) => (<svg {...base} {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5" /><path d="M12 8h.01" /></svg>);
export const IconPlus = (p: P) => (<svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>);
export const IconTrash = (p: P) => (<svg {...base} {...p}><path d="M5 7h14" /><path d="M9 7V5h6v2" /><path d="M7 7l1 12h8l1-12" /></svg>);
export const IconStar = ({ filled, ...p }: P & { filled?: boolean }) => (<svg {...base} {...p} fill={filled ? "currentColor" : "none"}><path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" /></svg>);
export const IconSend = (p: P) => (<svg {...base} {...p}><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></svg>);
export const IconSearch = (p: P) => (<svg {...base} {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>);
export const IconSliders = (p: P) => (<svg {...base} {...p}><path d="M5 7h9M18 7h1M5 17h3M12 17h7" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>);
export const IconArrowUp = (p: P) => (<svg {...base} {...p} strokeWidth={2}><path d="M12 18V6M7 11l5-5 5 5" /></svg>);
export const IconArrowDown = (p: P) => (<svg {...base} {...p} strokeWidth={2}><path d="M12 6v12M7 13l5 5 5-5" /></svg>);
// Herramientas de dibujo
export const IconCursor = (p: P) => (<svg {...base} {...p}><path d="m6 4 12 7-5.5 1.5L10 18z" /></svg>);
export const IconTrend = (p: P) => (<svg {...base} {...p}><path d="M5 18 19 6" /><circle cx="5" cy="18" r="1.6" /><circle cx="19" cy="6" r="1.6" /></svg>);
export const IconHLine = (p: P) => (<svg {...base} {...p}><path d="M3 12h18" /><circle cx="12" cy="12" r="1.6" /></svg>);
export const IconRay = (p: P) => (<svg {...base} {...p}><path d="M5 17 21 7" strokeDasharray="0" /><circle cx="5" cy="17" r="1.6" /></svg>);
export const IconRect = (p: P) => (<svg {...base} {...p}><rect x="4.5" y="6.5" width="15" height="11" rx="1" /></svg>);
export const IconFib = (p: P) => (<svg {...base} {...p}><path d="M4 5h16M4 9.5h16M4 13h16M4 19h16" /></svg>);
export const IconMeasure = (p: P) => (<svg {...base} {...p}><path d="M5 19 19 5" /><path d="M5 14v5h5" /><path d="M14 5h5v5" /></svg>);
export const IconText = (p: P) => (<svg {...base} {...p}><path d="M6 6h12M12 6v13" /></svg>);
export const IconBell = (p: P) => (<svg {...base} {...p}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>);

export function Logo({ className }: { className?: string }) {
  // Símbolo "Rendimiento": un signo % cuya barra es una cotización que sube con un retroceso.
  // Es el corte para tamaños chicos (trazo y puntos más gruesos). Color: var(--brand).
  return (
    <svg viewBox="16 26 224 216" className={className} aria-hidden="true" fill="currentColor">
      <path d="M55.14 210.14 127.14 138.14 98.86 109.86 26.86 181.86Z M98.86 138.14 130.86 170.14 159.14 141.86 127.14 109.86Z M159.14 170.14 219.14 110.14 190.86 81.86 130.86 141.86Z" />
      <circle cx="41" cy="196" r="20" />
      <circle cx="113" cy="124" r="20" />
      <circle cx="145" cy="156" r="20" />
      <circle cx="205" cy="96" r="20" />
      <circle cx="61" cy="52" r="30" />
      <circle cx="201" cy="200" r="34" />
    </svg>
  );
}
// Cobro
export const IconLock = (p: P) => (<svg {...base} {...p}><rect x="5" y="10.5" width="14" height="9.5" rx="2.2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /><path d="M12 14.5v2" /></svg>);
export const IconCrown = (p: P) => (<svg {...base} {...p}><path d="M4.5 17.5 3.5 8l4.8 3.6L12 5.5l3.7 6.1L20.5 8l-1 9.5z" /><path d="M5 20h14" /></svg>);
export const IconCheck = (p: P) => (<svg {...base} {...p}><path d="m5 12.5 4.2 4.2L19 7" /></svg>);
