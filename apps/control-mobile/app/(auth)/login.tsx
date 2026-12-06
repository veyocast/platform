import {
  AppShell,
  AppText,
  Button,
  InlineAlert,
  ScreenScrollView,
  SurfaceCard,
  TextField,
  mobileSpacing
} from "@veyocast/mobile-design-system";
import { Redirect } from "expo-router";
import { KeyRound, LogIn, Mail } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { emailOtpResendSeconds, normalizeEmailOtp, normalizeLoginEmail } from "@veyocast/auth/email-otp";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

import { useAuth } from "../../src/auth/auth-provider";
import { BrandMark } from "../../src/components/brand-mark";

export default function LoginScreen() {
  const { signIn, requestCode, session, sessionError } = useAuth();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const submitting = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.ceil((resendAt - now) / 1000));

  async function submit(resend = false) {
    if (submitting.current) return;
    if (!normalizeLoginEmail(email) || (codeSent && !resend && !normalizeEmailOtp(token))) {
      setError("Vul een geldig e-mailadres en een code van precies 6 cijfers in.");
      return;
    }
    submitting.current = true;
    setLoading(true);
    setError(null);
    try {
      if (!codeSent || resend) {
        if (resendAt > Date.now()) return;
        await requestCode(email);
        setCodeSent(true);
        setToken("");
        setResendAt(Date.now() + emailOtpResendSeconds * 1000);
      } else {
        await signIn(email, token);
      }
    } catch {
      setError(
        "De code kon niet worden aangevraagd of gecontroleerd. Controleer je code en verbinding of vraag na even wachten een nieuwe code aan."
      );
    } finally {
      setLoading(false);
      submitting.current = false;
    }
  }

  if (session) return <Redirect href="/(auth)/mfa" />;
  return (
    <AppShell>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScreenScrollView contentContainerStyle={styles.content}>
          <View style={styles.brand}>
            <BrandMark />
            <View style={styles.brandCopy}>
              <AppText variant="display">VeyoCast Control</AppText>
              <AppText muted>
                Beheer schermen, content en publicaties vanaf je telefoon.
              </AppText>
            </View>
          </View>
          <SurfaceCard style={styles.form}>
            <View style={styles.intro}>
              <AppText accessibilityRole="header" variant="section">
                Welkom terug
              </AppText>
              <AppText muted>
                Gebruik een eenmalige e-mailcode van 6 cijfers. Je hebt geen wachtwoord nodig.
              </AppText>
            </View>
            {sessionError || error ? (
              <InlineAlert
                description="Je gegevens zijn niet gewijzigd."
                title={sessionError ?? error ?? "Inloggen is niet gelukt."}
                tone="critical"
              />
            ) : null}
            <TextField
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              label="E-mailadres"
              leading={<Mail color="#6C6861" size={20} />}
              onChangeText={setEmail}
              returnKeyType="next"
              value={email}
              editable={!codeSent && !loading}
            />
            {codeSent ? <>
            <AppText muted>Als dit adres toegang heeft, is een code verstuurd. Controleer ook je spammap.</AppText>
            <TextField
              autoCapitalize="none"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              keyboardType="number-pad"
              maxLength={6}
              label="E-mailcode van 6 cijfers"
              leading={<KeyRound color="#6C6861" size={20} />}
              onChangeText={setToken}
              onSubmitEditing={() => void submit()}
              returnKeyType="done"
              editable={!loading}
              value={token}
            /></> : null}
            <Button
              icon={<LogIn color="#0A0A0A" size={20} />}
              loading={loading}
              onPress={() => void submit()}
            >
              {codeSent ? "Inloggen met code" : "Inlogcode ontvangen"}
            </Button>
            {codeSent ? <>
            <Button disabled={loading || remaining > 0} onPress={() => void submit(true)} variant="ghost">
              {remaining > 0 ? `Nieuwe code aanvragen (${remaining} s)` : "Nieuwe code aanvragen"}
            </Button>
            <Button
              disabled={loading}
              onPress={() => { setCodeSent(false); setToken(""); setError(null); }}
              variant="ghost"
            >
              Ander e-mailadres gebruiken
            </Button></> : null}
          </SurfaceCard>
        </ScreenScrollView>
      </KeyboardAvoidingView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  brand: {
    alignItems: "center",
    gap: mobileSpacing.default
  },
  brandCopy: {
    alignItems: "center",
    gap: mobileSpacing.compact
  },
  content: {
    alignSelf: "center",
    justifyContent: "center",
    maxWidth: 520,
    minHeight: "100%",
    width: "100%"
  },
  flex: { flex: 1 },
  form: {
    gap: mobileSpacing.default
  },
  intro: {
    gap: mobileSpacing.micro
  }
});
