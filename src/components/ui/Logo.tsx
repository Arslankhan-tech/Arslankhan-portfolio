interface LogoProps {
  className?: string;
  markOnly?: boolean;
}

/** AK monogram + wordmark. Purely decorative vector mark, no external assets. */
export function Logo({ className, markOnly = false }: LogoProps) {
  return (
    <span className={`logo ${className ?? ''}`}>
      <svg className="logo__mark" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#25283D" />
            <stop offset="1" stopColor="#0B0D19" />
          </linearGradient>
          <linearGradient id="logo-accent" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.5" stopColor="#C5CCDA" />
            <stop offset="1" stopColor="#A18AE4" />
          </linearGradient>
        </defs>
        <rect x="1.5" y="1.5" width="61" height="61" rx="17" fill="url(#logo-bg)" />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="17"
          fill="none"
          stroke="url(#logo-accent)"
          strokeWidth="1.5"
          strokeOpacity="0.75"
        />
        <path
          d="M14.5 45.5 L26.6 17 H31.6 L43.8 45.5 H37.2 L34.5 38.4 H23.9 L21.2 45.5 Z M25.9 33 H32.5 L29.2 24 Z"
          fill="url(#logo-accent)"
        />
        <circle cx="47.5" cy="17.5" r="4" fill="#E9EAF2" />
        <circle cx="47.5" cy="17.5" r="7.5" fill="none" stroke="#A18AE4" strokeOpacity="0.5" />
      </svg>
      {!markOnly && (
        <span className="logo__text">
          <span className="logo__name">ARSLAN</span>
          <span className="logo__sub">KHAN · TECH</span>
        </span>
      )}
    </span>
  );
}
