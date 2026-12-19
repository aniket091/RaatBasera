"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmSignUp, resendSignUpCode, signIn, signUp } from "aws-amplify/auth";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";

type Mode = "signin" | "signup" | "confirm";

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/volunteer";
  const { refresh } = useAuth();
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
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
