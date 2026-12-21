import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { setAccessToken, setUnauthorizedHandler } from "../services/tokenStore.ts";

afterEach(() => {
  cleanup();
  setAccessToken(null);
  setUnauthorizedHandler(null);
});
