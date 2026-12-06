import { describe, expect, it } from "vitest";
import { hasEmailOtpAuthentication, normalizeEmailOtp, normalizeLoginEmail } from "../src/email-otp";

describe("email-only OTP authentication", () => {
  it("normalizes addresses without accepting invalid or oversized input", () => {
    expect(normalizeLoginEmail("  USER@example.nl ")).toBe("user@example.nl");
    for (const value of ["", "user", "user@localhost", "a b@example.nl", "a".repeat(321) + "@example.nl"]) {
      expect(normalizeLoginEmail(value)).toBeNull();
    }
  });
  it("preserves leading zeroes and accepts only six digits", () => {
    expect(normalizeEmailOtp("012345")).toBe("012345");
    expect(normalizeEmailOtp("012 345")).toBe("012345");
    for (const value of ["", "12345", "1234567", "abcdef", "12.345", "١٢٣٤٥٦"]) {
      expect(normalizeEmailOtp(value)).toBeNull();
    }
  });
  it("keeps OTP refresh and stronger MFA without admitting password or link sessions", () => {
    expect(hasEmailOtpAuthentication([{ method: "otp" }])).toBe(true);
    expect(hasEmailOtpAuthentication([{ method: "otp" }, { method: "totp" }, { method: "token_refresh" }])).toBe(true);
    for (const methods of [null, [], [{ method: "password" }], [{ method: "totp" }],
      [{ method: "otp" }, { method: "password" }], [{ method: "magiclink" }], [{ method: "recovery" }]]) {
      expect(hasEmailOtpAuthentication(methods)).toBe(false);
    }
  });
});
