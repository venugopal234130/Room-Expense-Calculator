import { describe, expect, it } from "vitest";
import { makeJwt } from "../test/jwtFixture.ts";
import { decodeJwtClaims, formatSessionRemaining } from "./jwt.ts";

describe("JWT session claims", () => {
  it("reads subject and expiration without trusting the signature", () => {
    const token = makeJwt({
      sub: "+919876543210",
      iat: 1_700_000_000,
      exp: 1_700_003_600,
    });
    expect(decodeJwtClaims(token)).toEqual({
      sub: "+919876543210",
      iat: 1_700_000_000,
      exp: 1_700_003_600,
    });
  });

  it("returns null for a malformed token", () => {
    expect(decodeJwtClaims("not-a-jwt")).toBeNull();
    expect(decodeJwtClaims("a.!!!.c")).toBeNull();
  });

  it("formats the remaining session time", () => {
    expect(formatSessionRemaining(90_000)).toBe("1m 30s");
    expect(formatSessionRemaining(3_700_000)).toBe("1h 1m");
  });
});
