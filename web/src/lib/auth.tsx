"use client";

import { Amplify } from "aws-amplify";
import { fetchAuthSession, signOut as amplifySignOut } from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import "aws-amplify/auth/enable-oauth-listener";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";

const AUTH_DOMAIN = process.env.NEXT_PUBLIC_AUTH_DOMAIN;
const origin = typeof window === "undefined" ? "http://localhost:3203" : window.location.origin;

export const googleEnabled = Boolean(AUTH_DOMAIN);

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: process.env.NEXT_PUBLIC_USER_POOL_ID ?? "",
      userPoolClientId: process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID ?? "",
      loginWith: {
        email: true,
        ...(AUTH_DOMAIN && {
          oauth: {
            domain: AUTH_DOMAIN,
            scopes: ["openid", "email", "profile", "aws.cognito.signin.user.admin"],
            redirectSignIn: [`${origin}/login/`],
            redirectSignOut: [`${origin}/`],
            responseType: "code" as const,
            providers: ["Google" as const],
          },
        }),
      },
    },
  },
});

export type User = { sub: string; name: string; email: string; shelterId?: string };

type Auth = { user?: User | null; refresh: (force?: boolean) => Promise<void>; signOut: () => Promise<void> };

const AuthContext = createContext<Auth>({ refresh: async () => {}, signOut: async () => {} });

const readUser = async (forceRefresh = false): Promise<User | null> => {
  try {
    const { tokens } = await fetchAuthSession({ forceRefresh });
    const p = tokens?.idToken?.payload;
    if (!p) return null;
    return {
      sub: String(p.sub),
      name: String(p.name ?? p.email),
      email: String(p.email),
      shelterId: p["custom:shelterId"] ? String(p["custom:shelterId"]) : undefined,
    };
  } catch {
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>();

  const refresh = useCallback(async (force = false) => setUser(await readUser(force)), []);

  useEffect(() => {
    refresh();
    return Hub.listen("auth", () => refresh());
  }, [refresh]);

  const signOut = useCallback(async () => {
    await amplifySignOut();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, refresh, signOut }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const authed = async <T,>(path: string, init: RequestInit = {}) => {
  const { tokens } = await fetchAuthSession();
  const token = tokens?.idToken?.toString();
  if (!token) throw new Error("Please sign in again");
  return api<T>(path, { ...init, token });
};
