type LogoProps = {
  tone?: "light" | "dark";
};

export function Logo({ tone = "dark" }: LogoProps) {
  const ink = tone === "light" ? "#F4F1EA" : "#10211E";
  const mark = tone === "light" ? "#10211E" : "#F4F1EA";
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill={ink} />
        <path
          d="M8 21.2V10.8h3.15c2.4 0 3.95 1.28 3.95 3.28 0 1.4-.74 2.42-1.94 2.92l3.05 4.2h-2.4l-2.74-2.78H10.15v2.78H8Zm2.15-4.45h1.08c1.18 0 1.9-.6 1.9-1.5s-.72-1.48-1.9-1.48h-1.08v2.98ZM17.35 21.2V10.8H23v1.72h-3.5v1.9h3.2v1.68h-3.2v2.15H23.1v1.75h-5.75Z"
          fill={mark}
        />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight" style={{ color: ink }}>
        RoomRentExpense Calculator
      </span>
    </span>
  );
}
