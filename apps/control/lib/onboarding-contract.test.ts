import { describe, expect, it } from "vitest";

import {
  normalizeOnboardingSlug,
  parseOnboardingSourceKeys,
  validateRegistrationInput
} from "./onboarding-contract";

describe("Vector onboarding contract", () => {
  it("creates a deterministic safe tenant slug", () => {
    expect(
      normalizeOnboardingSlug(
        "  Duindorp SV & Vrienden! ",
        "12345678-1111-4111-8111-111111111111"
      )
    ).toBe("duindorp-sv-vrienden-12345678");
  });

  it("only keeps supported source keys once", () => {
    expect(
      parseOnboardingSourceKeys(["sportlink", "youtube", "rss", "sportlink"])
    ).toEqual(["rss", "sportlink"]);
  });

  it("accepts passwordless registration only with explicit acceptance", () => {
    expect(
      validateRegistrationInput({
        accepted: true,
        displayName: "Nora Beheerder",
        email: " NORA@EXAMPLE.NL "
      })
    ).toEqual({
      displayName: "Nora Beheerder",
      email: "nora@example.nl"
    });
    expect(
      validateRegistrationInput({
        accepted: false,
        displayName: "Nora",
        email: "nora@example.nl"
      })
    ).toBeNull();
  });
});
