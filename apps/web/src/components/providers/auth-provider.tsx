"use client";

import * as React from "react";
import useSWR, { useSWRConfig } from "swr";
import { ApiError, UNAUTHORIZED_EVENT } from "@/lib/api";
import * as authApi from "@/lib/auth";
import type { User } from "@/lib/types";

type Status = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthContextValue {
  user: User | null;
  status: Status;
  error: ApiError | null;
  signIn: (input: { email: string; password: string }) => Promise<User>;
  signUp: (input: { email: string; password: string; name: string }) => Promise<User>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { mutate: globalMutate } = useSWRConfig();
  const { data, error, isLoading, mutate } = useSWR<User, ApiError>(authApi.ME_KEY, authApi.fetchMe, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
    revalidateIfStale: false,
  });

  const clearCaches = React.useCallback(async () => {
    // Drop every cached resource (documents, chats…) so another user never sees stale data.
    await globalMutate(() => true, undefined, { revalidate: false });
  }, [globalMutate]);

  React.useEffect(() => {
    const onUnauthorized = () => {
      void mutate(undefined, { revalidate: false });
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [mutate]);

  const value = React.useMemo<AuthContextValue>(() => {
    let status: Status;
    if (data) status = "authenticated";
    else if (isLoading) status = "loading";
    else if (error && error.status !== 401 && error.status !== 403) status = "error";
    else status = "unauthenticated";

    return {
      user: data ?? null,
      status,
      error: error ?? null,
      async signIn(input) {
        await clearCaches();
        const user = await authApi.login(input);
        await mutate(user, { revalidate: false });
        return user;
      },
      async signUp(input) {
        await clearCaches();
        const user = await authApi.signup(input);
        await mutate(user, { revalidate: false });
        return user;
      },
      async signOut() {
        try {
          await authApi.logout();
        } finally {
          await clearCaches();
          await mutate(undefined, { revalidate: false });
        }
      },
      async refresh() {
        await mutate();
      },
      setUser(user) {
        void mutate(user, { revalidate: false });
      },
    };
  }, [data, error, isLoading, mutate, clearCaches]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
