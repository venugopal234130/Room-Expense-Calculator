type LogoProps = {
  tone?: "light" | "dark";
  showTagline?: boolean;
};

export function Logo({ tone = "dark", showTagline = false }: LogoProps) {
  const isLight = tone === "light";
  const textColor = isLight ? "#F6F4EF" : "#0B1F1C";
  const subColor = isLight ? "rgba(204, 251, 241, 0.72)" : "rgba(11, 31, 28, 0.56)";
  const gradientId = isLight ? "fw-logo-light" : "fw-logo-dark";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_6px_14px_rgba(13,122,111,0.28)]"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLight ? "#14b8a6" : "#0f766e"} />
            <stop offset="100%" stopColor={isLight ? "#0f766e" : "#09211d"} />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10.5" fill={`url(#${gradientId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="9.75"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
        />
        <path
          d="M9.5 15.6L18 9.2L26.5 15.6"
          stroke="#F6F4EF"
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="11" y="15.8" width="14" height="10.8" rx="2.8" stroke="#F6F4EF" strokeWidth="2.05" />
        <path
          d="M19.5 21.2H25"
          stroke={isLight ? "#CCFBF1" : "#5EEAD4"}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="20.6" cy="21.2" r="1.2" fill={isLight ? "#CCFBF1" : "#5EEAD4"} />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[16px] font-bold tracking-[-0.025em]" style={{ color: textColor }}>
          Flat<span className={isLight ? "text-teal-300" : "text-harbor"}>Wallet</span>
        </span>
        {showTagline ? (
          <span className="mt-1 text-[10px] font-medium tracking-[0.04em]" style={{ color: subColor }}>
            Shared living, simplified
          </span>
        ) : null}
      </span>
    </span>
  );
}
