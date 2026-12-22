export type JwtClaims = {
  sub?: string;
  userId?: string;
  role?: string;
  iat?: number;
  exp?: number;
};

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
  return atob(padded);
}

export function decodeJwtClaims(token: string): JwtClaims | null {
  const parts = token.split(".");
  if (parts.length < 2 || !parts[1]) return null;
  try {
    const parsed: unknown = JSON.parse(decodeBase64Url(parts[1]));
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    const claims: JwtClaims = {
      sub: typeof record.sub === "string" ? record.sub : undefined,
      userId: typeof record.userId === "string" ? record.userId : undefined,
      iat: typeof record.iat === "number" ? record.iat : undefined,
      exp: typeof record.exp === "number" ? record.exp : undefined,
    };
    if (typeof record.role === "string") {
      claims.role = record.role;
    }
    return claims;
  } catch {
    return null;
  }
}

export function formatSessionRemaining(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
}

export function formatTimestamp(epochSeconds: number): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(epochSeconds * 1000));
}
