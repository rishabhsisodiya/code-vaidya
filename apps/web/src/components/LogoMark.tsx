/** The `< >` mark with a heartbeat where the slash would be. Colours follow --logo-bg / --logo-ink. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" style={{ fill: 'var(--logo-bg)' }} />
      <g
        fill="none"
        style={{ stroke: 'var(--logo-ink)' }}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 10.5 L4.5 16 L9 21.5" />
        <path d="M23 10.5 L27.5 16 L23 21.5" />
        <path d="M10.5 16 H13 L14.8 11.2 L17.4 21 L19.2 16 H21.5" />
      </g>
    </svg>
  );
}
