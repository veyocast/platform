import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({
  values: new Map<string, string>(),
  send: vi.fn(),
  login: vi.fn(),
  create: vi.fn(),
  mode: "live"
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({
  get: (name: string) => fixture.values.has(name) ? { value: fixture.values.get(name) } : undefined,
  has: (name: string) => fixture.values.has(name),
  set: (name: string, value: string) => fixture.values.set(name, value),
  delete: (name: string) => fixture.values.delete(name)
}) }));
vi.mock("../../lib/supabase/config", () => ({ getControlRuntimeMode: () => fixture.mode }));
vi.mock("../../lib/supabase/server", () => ({ createControlSupabaseClient: fixture.create }));
vi.mock("./login-flow", () => ({ sendControlLoginCode: fixture.send, runControlLogin: fixture.login }));

import { authenticateEmailCode, signIn } from "./actions";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}
const initial = { step: "email" as const };

beforeEach(() => {
  fixture.values.clear();
  fixture.mode = "live";
  fixture.create.mockReset().mockResolvedValue({});
  fixture.send.mockReset().mockResolvedValue(true);
  fixture.login.mockReset().mockResolvedValue({ kind: "success", path: "/dashboard" });
});
afterEach(() => vi.useRealTimers());

describe("email code server actions", () => {
  it("does not trust previous browser state and binds verification to the requested email", async () => {
    const state = await authenticateEmailCode(initial, form({ intent: "request", email: " USER@EXAMPLE.NL " }));
    expect(state).toMatchObject({ step: "code", email: "user@example.nl" });
    await expect(authenticateEmailCode({ ...state, email: "other@example.nl" }, form({ intent: "verify", attemptId: state.attemptId!, email: "other@example.nl", token: "012345" }))).rejects.toMatchObject({ digest: "NEXT_REDIRECT;replace;/dashboard;307;" });
    expect(fixture.login).toHaveBeenCalledWith(expect.anything(), { email: "user@example.nl", token: "012345" }, expect.anything());
    expect(fixture.values.has("veyocast-email-code")).toBe(false);
  });

  it.each(["12345", "1234567", "abcdef", "12.345", "１２３４５６"])("rejects malformed code %s without contacting Auth", async token => {
    const state = await authenticateEmailCode(initial, form({ email: "user@example.nl" }));
    expect(await authenticateEmailCode(state, form({ intent: "verify", attemptId: state.attemptId!, token }))).toMatchObject({ step: "code", error: expect.stringContaining("6 cijfers") });
    expect(fixture.login).not.toHaveBeenCalled();
  });

  it("rejects stale forms, expired challenges and replacement-tab attempts", async () => {
    vi.useFakeTimers();
    const state = await authenticateEmailCode(initial, form({ email: "user@example.nl" }));
    const verify = form({ intent: "verify", attemptId: state.attemptId!, token: "012345" });
    expect(await authenticateEmailCode(state, form({ intent: "verify", attemptId: "stale", token: "012345" }))).toMatchObject({ step: "email", error: expect.any(String) });
    await authenticateEmailCode(state, form({ intent: "change" }));
    expect(await authenticateEmailCode(state, verify)).toMatchObject({ step: "email", error: expect.any(String) });
    const replacement = await authenticateEmailCode(initial, form({ email: "user@example.nl" }));
    vi.advanceTimersByTime(600_001);
    expect(await authenticateEmailCode(replacement, form({ intent: "verify", attemptId: replacement.attemptId!, token: "012345" }))).toMatchObject({ step: "email", error: expect.any(String) });
    expect(fixture.login).not.toHaveBeenCalled();
  });

  it("enforces resend cooldown server-side and rotates the attempt after a confirmed resend", async () => {
    vi.useFakeTimers();
    const state = await authenticateEmailCode(initial, form({ email: "user@example.nl" }));
    const resend = form({ intent: "resend", attemptId: state.attemptId! });
    expect(await authenticateEmailCode(state, resend)).toMatchObject({ error: expect.any(String) });
    expect(fixture.send).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_001);
    const next = await authenticateEmailCode(state, resend);
    expect(next.attemptId).not.toBe(state.attemptId);
    expect(fixture.send).toHaveBeenCalledTimes(2);
  });

  it.each(["invalid_credentials", "unavailable"])("retains the challenge on %s and does not redirect", async kind => {
    const state = await authenticateEmailCode(initial, form({ email: "user@example.nl" }));
    fixture.login.mockResolvedValue({ kind });
    expect(await authenticateEmailCode(state, form({ intent: "verify", attemptId: state.attemptId!, token: "012345" }))).toMatchObject({ ...state, error: expect.any(String) });
    expect(fixture.values.has("veyocast-email-code")).toBe(true);
  });

  it("shows request failures without claiming a code was sent", async () => {
    fixture.send.mockResolvedValue(false);
    expect(await authenticateEmailCode(initial, form({ email: "user@example.nl" }))).toMatchObject({ step: "email", email: "user@example.nl", error: expect.any(String) });
    expect(fixture.values.size).toBe(0);
  });

  it("fails closed for unavailable configuration and old password actions", async () => {
    fixture.mode = "unavailable";
    expect(await authenticateEmailCode(initial, form({ email: "user@example.nl", password: "obsolete" }))).toMatchObject({ error: expect.any(String) });
    expect(fixture.send).not.toHaveBeenCalled();
    await expect(signIn()).rejects.toMatchObject({ digest: "NEXT_REDIRECT;replace;/login;307;" });
  });

  it("resumes only the existing invitation context after OTP verification", async () => {
    const state = await authenticateEmailCode(initial, form({ email: "user@example.nl" }));
    fixture.values.set("veyocast-account-invitation", "platform");
    await expect(authenticateEmailCode(state, form({ intent: "verify", attemptId: state.attemptId!, token: "012345" }))).rejects.toMatchObject({ digest: "NEXT_REDIRECT;replace;/accept-invite?type=account;307;" });
  });
});
