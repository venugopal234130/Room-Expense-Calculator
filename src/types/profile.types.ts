export type UserRole = "ADMIN" | "USER";

export type UserProfile = {
  id?: string;
  phoneNumber: string;
  message: string;
  role?: UserRole;
};

export type ProfileStatus = "idle" | "loading" | "ready" | "error";
