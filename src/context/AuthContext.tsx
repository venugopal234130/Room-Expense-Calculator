import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router";
import { ApiError } from "../services/api.ts";
import { getProfile } from "../services/profileService.ts";
import {
  getAccessToken,
  setAccessToken,
  setUnauthorizedHandler,
} from "../services/tokenStore.ts";
import type { AuthResponse, PendingPhone } from "../types/auth.types.ts";
import type { ProfileStatus, UserProfile } from "../types/profile.types.ts";
import { decodeJwtClaims } from "../utils/jwt.ts";

const SESSION_EXPIRED = "Your session has expired. Sign in again to continue.";

type AuthContextValue = {
  accessToken: string | null;
  tokenType: string;
  authenticated: boolean;
  phoneNumber: string | null;
  pendingPhone: PendingPhone | null;
  profile: UserProfile | null;
  profileStatus: ProfileStatus;
  profileError: string | null;
  notice: string | null;
  setPendingPhone: (phone: PendingPhone) => void;
  completeLogin: (result: AuthResponse, phoneNumber: string, redirectTo?: string) => void;
  refreshProfile: () => Promise<void>;
  logout: () => void;
  dismissNotice: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const handlingUnauthorized = useRef(false);
  const [accessToken, setToken] = useState<string | null>(() => getAccessToken());
  const [tokenType, setTokenType] = useState("Bearer");
  const [phoneNumber, setPhoneNumber] = useState<string | null>(() => {
    const token = getAccessToken();
    return token ? (decodeJwtClaims(token)?.sub ?? null) : null;
  });
  const [pendingPhone, setPendingPhoneState] = useState<PendingPhone | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>("idle");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const endSession = useCallback((nextNotice?: string) => {
    setAccessToken(null);
    setToken(null);
    setTokenType("Bearer");
    setPhoneNumber(null);
    setPendingPhoneState(null);
    setProfile(null);
    setProfileStatus("idle");
    setProfileError(null);
    if (nextNotice) setNotice(nextNotice);
  }, []);

  const expireSession = useCallback(() => {
    if (handlingUnauthorized.current) return;
    handlingUnauthorized.current = true;
    endSession(SESSION_EXPIRED);
    navigate("/login", { replace: true });
  }, [endSession, navigate]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      expireSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [expireSession]);

  useEffect(() => {
    if (!accessToken) return;
    const claims = decodeJwtClaims(accessToken);
    if (!claims?.exp) return;
    const delay = claims.exp * 1000 - Date.now();
    if (delay <= 0) {
      expireSession();
      return;
    }
    const timeoutId = window.setTimeout(() => expireSession(), delay);
    return () => window.clearTimeout(timeoutId);
  }, [accessToken, expireSession]);

  const setPendingPhone = useCallback((phone: PendingPhone) => {
    setPendingPhoneState(phone);
  }, []);

  const completeLogin = useCallback(
    (result: AuthResponse, nextPhoneNumber: string, redirectTo = "/dashboard") => {
      handlingUnauthorized.current = false;
      setAccessToken(result.accessToken);
      setToken(result.accessToken);
      setTokenType(result.tokenType || "Bearer");
      setPhoneNumber(nextPhoneNumber);
      setPendingPhoneState(null);
      setProfile(null);
      setProfileStatus("idle");
      setProfileError(null);
      setNotice(null);
      navigate(redirectTo, { replace: true });
    },
    [navigate],
  );

  const refreshProfile = useCallback(async () => {
    const tokenAtStart = getAccessToken();
    setProfileStatus("loading");
    setProfileError(null);
    try {
      const nextProfile = await getProfile();
      if (getAccessToken() !== tokenAtStart) return;
      setProfile(nextProfile);
      setPhoneNumber(nextProfile.phoneNumber);
      setProfileStatus("ready");
    } catch (error) {
      if (getAccessToken() !== tokenAtStart) return;
      if (error instanceof ApiError && error.kind === "unauthorized") {
        setProfileStatus("idle");
        return;
      }
      const message =
        error instanceof ApiError
          ? error.message
          : "We could not load your profile. Please try again.";
      setProfile(null);
      setProfileError(message);
      setProfileStatus("error");
    }
  }, []);

  const logout = useCallback(() => {
    handlingUnauthorized.current = false;
    endSession("You have been signed out.");
    navigate("/login", { replace: true });
  }, [endSession, navigate]);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      accessToken,
      tokenType,
      authenticated: Boolean(accessToken),
      phoneNumber,
      pendingPhone,
      profile,
      profileStatus,
      profileError,
      notice,
      setPendingPhone,
      completeLogin,
      refreshProfile,
      logout,
      dismissNotice,
    }),
    [
      accessToken,
      tokenType,
      phoneNumber,
      pendingPhone,
      profile,
      profileStatus,
      profileError,
      notice,
      setPendingPhone,
      completeLogin,
      refreshProfile,
      logout,
      dismissNotice,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
