/** PAOLEMA mark: the P with the original blue asterisk and a crown tilted to the left.
 *  The P uses currentColor (white on navy); the asterisk and crown are the brand blue. Source: brand logo pack. */
export function LogoMark({ height = 44, className }: { height?: number; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="15.2 -14 66.3 106.5"
      height={height}
      width={(height * 66.3) / 106.5}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M28 86V16" stroke="currentColor" strokeWidth="13" strokeLinecap="round" fill="none"/>
      <path d="M28 16H52A23 23 0 0 1 52 62H28" stroke="currentColor" strokeWidth="13" strokeLinejoin="round" fill="none"/>
      <path d="M50.50 49.20L50.50 28.80" stroke="#2258F2" strokeWidth="4.2" strokeLinecap="round"/>
      <path d="M41.67 44.10L59.33 33.90" stroke="#2258F2" strokeWidth="4.2" strokeLinecap="round"/>
      <path d="M41.67 33.90L59.33 44.10" stroke="#2258F2" strokeWidth="4.2" strokeLinecap="round"/>
      <g transform="translate(36 7.4) rotate(-16)">
        <path d="M-13 0L-14.5 -14L-7 -7.2L0 -17.5L7 -7.2L14.5 -14L13 0Z" fill="#2258F2" stroke="#2258F2" strokeWidth="1.6" strokeLinejoin="round"/>
        <circle cx="-14.5" cy="-15.2" r="2.1" fill="#2258F2"/>
        <circle cx="0" cy="-18.9" r="2.1" fill="#2258F2"/>
        <circle cx="14.5" cy="-15.2" r="2.1" fill="#2258F2"/>
      </g>
    </svg>
  );
}
