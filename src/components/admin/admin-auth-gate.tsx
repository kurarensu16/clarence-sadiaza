"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import {
  LockSimple,
  ArrowLeft,
  TerminalWindow,
  ShieldCheck,
} from "@phosphor-icons/react";
import { api } from "../../../convex/_generated/api";
import { useConvexStatus } from "@/components/providers/convex-provider";
import { ADMIN_TERMINAL_SESSION_KEY } from "@/lib/portfolio-types";
import { Field, PrimaryButton, TextInput } from "./admin-primitives";

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const { isConfigured, isReady } = useConvexStatus();
  const router = useRouter();
  const [terminalAuthorized, setTerminalAuthorized] = useState<boolean | null>(
    null
  );

  useEffect(() => {
    const ok =
      window.sessionStorage.getItem(ADMIN_TERMINAL_SESSION_KEY) === "1";
    setTerminalAuthorized(ok);
  }, []);

  if (isConfigured && !isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--ide-chrome)] font-mono text-[12px] text-[var(--ide-fg-muted)]">
        Connecting...
      </div>
    );
  }

  if (!isConfigured) {
    if (terminalAuthorized === null) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--ide-chrome)] font-mono text-[12px] text-[var(--ide-fg-muted)]">
          Checking session...
        </div>
      );
    }

    if (!terminalAuthorized) {
      router.replace("/");
      return null;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--ide-chrome)] p-6">
        <div className="w-full max-w-lg border border-[var(--ide-border)] bg-[var(--ide-editor)] p-6">
          <div className="flex items-center gap-2 font-mono text-[12px] text-[var(--ide-amber)]">
            <TerminalWindow size={16} />
            <span>CONVEX BACKEND NOT LINKED</span>
          </div>
          <h1 className="mt-3 text-lg font-semibold text-[var(--ide-fg)]">
            Connect Convex to enable the Admin CMS
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--ide-fg-muted)]">
            Your Next.js frontend and Convex schema are ready. Run the command
            below in your project root to create or link your Convex deployment
            and populate <code className="font-mono text-[var(--ide-fg)]">.env.local</code>:
          </p>
          <pre className="mt-4 overflow-x-auto border border-[var(--ide-border)] bg-[var(--ide-chrome)] p-3 font-mono text-[12px] text-[var(--ide-green)]">
            npx convex dev
          </pre>
          <p className="mt-3 text-[12px] text-[var(--ide-fg-subtle)]">
            Once connected, reopen the terminal and run{" "}
            <code className="font-mono text-[var(--ide-fg)]">admin</code> to
            initialize your single-admin credentials.
          </p>
          <div className="mt-5 flex items-center justify-between border-t border-[var(--ide-border)] pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[var(--ide-fg-muted)] hover:text-[var(--ide-fg)]"
            >
              <ArrowLeft size={14} />
              Return to IDE Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ConvexAdminAuthGate terminalAuthorized={terminalAuthorized}>
      {children}
    </ConvexAdminAuthGate>
  );
}

function ConvexAdminAuthGate({
  children,
  terminalAuthorized,
}: {
  children: React.ReactNode;
  terminalAuthorized: boolean | null;
}) {
  const router = useRouter();
  const admin = useQuery(api.users.currentAdmin);
  const hasAdmin = useQuery(api.users.hasAdmin);

  useEffect(() => {
    if (
      terminalAuthorized === false &&
      admin === null
    ) {
      router.replace("/");
    }
  }, [terminalAuthorized, admin, router]);

  if (
    admin === undefined ||
    hasAdmin === undefined ||
    terminalAuthorized === null
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--ide-chrome)] font-mono text-[12px] text-[var(--ide-fg-muted)]">
        Verifying session...
      </div>
    );
  }

  if (admin) {
    return <>{children}</>;
  }

  if (!terminalAuthorized) {
    return null;
  }

  return <AdminLoginForm isFirstTimeSetup={!hasAdmin} />;
}

function AdminLoginForm({ isFirstTimeSetup }: { isFirstTimeSetup: boolean }) {
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(api.auth);
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword(api.auth);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pending = signingIn || signingUp;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError("Username and password are required.");
      return;
    }

    if (isFirstTimeSetup) {
      const res = await signUp({ username: cleanUser, password });
      if (res.status !== "complete") {
        setError(formatAuthError(res.userError));
      }
    } else {
      const res = await signIn({ username: cleanUser, password });
      if (res.status !== "complete") {
        setError(formatAuthError(res.userError));
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--ide-chrome)] p-4">
      <div className="w-full max-w-sm border border-[var(--ide-border)] bg-[var(--ide-editor)]">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-sidebar)] px-4 py-2.5">
          <div className="flex items-center gap-2 font-mono text-[12px] text-[var(--ide-fg)]">
            {isFirstTimeSetup ? (
              <ShieldCheck size={15} className="text-[var(--ide-green)]" />
            ) : (
              <LockSimple size={15} className="text-[var(--ide-accent)]" />
            )}
            <span>{isFirstTimeSetup ? "admin.init" : "admin.auth"}</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ide-fg-subtle)] hover:text-[var(--ide-fg)]"
          >
            <ArrowLeft size={12} />
            Portfolio
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
          <div>
            <h1 className="text-[15px] font-semibold text-[var(--ide-fg)]">
              {isFirstTimeSetup
                ? "Initialize Admin Account"
                : "Sign in to Portfolio CMS"}
            </h1>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--ide-fg-muted)]">
              {isFirstTimeSetup
                ? "Create your single admin account. Registration locks permanently after this account is created."
                : "Restricted to the portfolio owner."}
            </p>
          </div>

          <Field label="Username">
            <TextInput
              id="admin-username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="clarence"
              autoFocus
            />
          </Field>

          <Field
            label="Password"
            hint={isFirstTimeSetup ? "Min 8 chars" : undefined}
          >
            <TextInput
              id="admin-password"
              name="password"
              type="password"
              autoComplete={
                isFirstTimeSetup ? "new-password" : "current-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
            />
          </Field>

          {error && (
            <div className="border border-[var(--ide-red)] bg-[color-mix(in_srgb,var(--ide-red)_10%,transparent)] px-3 py-2 font-mono text-[11px] text-[var(--ide-red)]">
              {error}
            </div>
          )}

          <PrimaryButton type="submit" disabled={pending} className="h-9 w-full">
            {pending
              ? "Authenticating..."
              : isFirstTimeSetup
                ? "Create Admin Account"
                : "Sign In"}
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}

function formatAuthError(userError: { error: string; minimumLength?: number }) {
  switch (userError.error) {
    case "INVALID_CREDENTIALS":
    case "USER_NOT_FOUND":
      return "Invalid username or password.";
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${userError.minimumLength ?? 8} characters.`;
    case "PASSWORD_TOO_COMMON":
      return "Password is too common. Choose a stronger password.";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password cannot start or end with spaces.";
    case "RATE_LIMITED":
      return "Too many attempts. Please wait a moment and try again.";
    case "USERNAME_TAKEN":
      return "That username is already taken.";
    default:
      return `Authentication failed (${userError.error}).`;
  }
}
