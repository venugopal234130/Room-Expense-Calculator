const STORAGE_KEY = "otp_auth_access_token";

let accessToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

function readStoredToken(): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (typeof window === "undefined") return;
    if (token) {
      window.localStorage.setItem(STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function getAccessToken(): string | null {
  if (accessToken === null) {
    accessToken = readStoredToken();
  }
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
  writeStoredToken(token);
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized(): void {
  unauthorizedHandler?.();
}
