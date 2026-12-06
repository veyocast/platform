export type EmailCodeState = {
  step: "email" | "code";
  email?: string;
  attemptId?: string;
  resendAt?: number;
  error?: string;
};

export const initialEmailCodeState: EmailCodeState = { step: "email" };
