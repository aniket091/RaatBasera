"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmSignUp, resendSignUpCode, signIn, signInWithRedirect, signUp } from "aws-amplify/auth";
import { googleEnabled, useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";

type Mode = "signin" | "signup" | "confirm";

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/volunteer";
  const { user, refresh } = useAuth();
  const returning = params.has("code");
  const { t } = useT();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("l.error"));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    const saved = sessionStorage.getItem("rb:next");
    sessionStorage.removeItem("rb:next");
    router.replace(saved ?? next);
  }, [user, next, router]);

  const google = () => {
    sessionStorage.setItem("rb:next", next);
    run(() => signInWithRedirect({ provider: "Google" }));
  };

  const finish = async () => {
    await refresh();
    router.replace(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (mode === "signup") {
        await signUp({ username: email, password, options: { userAttributes: { email, name } } });
        setInfo(t("l.sent", { email }));
        setMode("confirm");
        return;
      }
      if (mode === "confirm") {
        await confirmSignUp({ username: email, confirmationCode: code.trim() });
      }
      const res = await signIn({ username: email, password });
      if (res.nextStep.signInStep === "CONFIRM_SIGN_UP") {
        await resendSignUpCode({ username: email });
        setInfo(t("l.resent", { email }));
        setMode("confirm");
        return;
      }
      await finish();
    });
  };

  return (
    <div className="mx-auto max-w-sm space-y-6 pt-10">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">
          {t(mode === "signup" ? "l.signup" : mode === "confirm" ? "l.confirm" : "l.signin")}
        </h1>
        <p className="mt-2 text-mute">
          {mode === "confirm" ? info : t("l.sub")}
        </p>
      </div>

      {returning && !error ? (
        <div className="card p-6 text-center text-mute">{t("l.returning")}</div>
      ) : (
      <>
      {googleEnabled && mode !== "confirm" && (
        <div className="space-y-4">
          <button onClick={google} disabled={busy} className="btn-ghost w-full gap-3">
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
              <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
              <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
              <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
            </svg>
            {t("l.google")}
          </button>
          <div className="flex items-center gap-3 text-xs text-mute">
            <span className="h-px flex-1 bg-line" />
            {t("l.or")}
            <span className="h-px flex-1 bg-line" />
          </div>
        </div>
      )}
      <form onSubmit={submit} className="card space-y-3 p-5">
        {mode === "signup" && (
          <input className="input" aria-label={t("l.name")} placeholder={t("l.name")} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
        )}
        {mode !== "confirm" && (
          <>
            <input className="input" type="email" aria-label={t("l.email")} placeholder={t("l.email")} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            <input
              className="input"
              type="password"
              aria-label={t("l.password")}
              placeholder={t("l.password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </>
        )}
        {mode === "confirm" && (
          <input
            className="input text-center text-2xl tracking-[0.5em]"
            inputMode="numeric"
            aria-label="6 digit code"
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            required
            autoComplete="one-time-code"
          />
        )}
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        <button disabled={busy} className="btn-ember w-full">
          {busy ? t("l.wait") : t(mode === "signup" ? "l.create" : mode === "confirm" ? "l.confirmBtn" : "l.signinBtn")}
        </button>
      </form>
      </>
      )}

      <p className="text-center text-sm text-mute">
        {mode === "signin" ? (
          <>
            {t("l.new")}{" "}
            <button onClick={() => setMode("signup")} className="font-medium text-ember hover:underline">{t("l.create")}</button>
          </>
        ) : (
          <>
            {t("l.have")}{" "}
            <button onClick={() => setMode("signin")} className="font-medium text-ember hover:underline">{t("l.signinBtn")}</button>
          </>
        )}
      </p>
    </div>
  );
}

export default function LoginPage() {
  const { t } = useT();
  return (
    <>
      <title>{`${t("title.login")} · Raat Basera`}</title>
      <Suspense>
        <Login />
      </Suspense>
    </>
  );
}
