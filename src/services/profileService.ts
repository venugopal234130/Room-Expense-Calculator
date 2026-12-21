import type { UserProfile } from "../types/profile.types.ts";
import { api } from "./api.ts";

export async function getProfile(): Promise<UserProfile> {
  const { data } = await api.get<UserProfile>("/api/me");
  return data;
}
