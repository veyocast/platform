export const emailOtpLength = 6;
export const emailOtpResendSeconds = 60;

export function normalizeLoginEmail(value: string) {
  const email = value.trim().toLowerCase();
  return email.length <= 320 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : null;
}

export function normalizeEmailOtp(value: string) {
  const token = value.replace(/\s/g, "");
  return /^[0-9]{6}$/.test(token) ? token : null;
}

export function hasEmailOtpAuthentication(methods: unknown) {
  return Array.isArray(methods) && methods.some(method => method?.method === "otp") &&
    methods.every(method => method && ["otp", "totp", "token_refresh"].includes(method.method));
}
