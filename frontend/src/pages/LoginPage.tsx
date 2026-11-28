import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/lib/store";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const ENV_GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { login, registerAccount, loginWithGoogle } = useAppStore();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [googleClientId, setGoogleClientId] = useState(ENV_GOOGLE_CLIENT_ID);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (googleClientId) return;
    void apiFetch<{ google_client_id?: string }>("/auth/config").then((cfg) => {
      if (cfg?.google_client_id) setGoogleClientId(cfg.google_client_id);
    });
  }, [googleClientId]);

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    const render = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !googleBtnRef.current) return false;
      gsi.initialize({
        client_id: googleClientId,
        callback: async (resp) => {
          if (!resp.credential) return;
          setErrorMsg(null);
          setSubmitting(true);
          const result = await loginWithGoogle(resp.credential);
          setSubmitting(false);
          if (!result.ok) setErrorMsg(result.error ?? "Google sign-in failed.");
        },
      });
      googleBtnRef.current.innerHTML = "";
      gsi.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width: "360",
        text: "continue_with",
        shape: "rectangular",
      });
      return true;
    };

    if (!render()) {
      const timer = window.setInterval(() => {
        if (render()) window.clearInterval(timer);
      }, 250);
      return () => window.clearInterval(timer);
    }
  }, [googleClientId, loginWithGoogle]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const result =
      mode === "signup"
        ? await registerAccount(fullName, identifier, password)
        : await login(identifier, password);
    setSubmitting(false);
    if (!result.ok) {
      setErrorMsg(result.error ?? "Authentication failed.");
    }
  };

  const handleQuickDemo = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    const result = await login("Dr.Mishra", "@1234");
    setSubmitting(false);
    if (!result.ok) setErrorMsg(result.error ?? "Demo login failed.");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cb-bg)] text-[var(--cb-text)] transition-colors duration-150">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex rounded-lg bg-[var(--cb-logo-bg)] p-1">
            <img
              src="/casebreak-icon.png"
              alt="CaseBreak AI"
              className="h-7 w-7 rounded-md object-cover"
            />
          </span>
          <div>
            <div className="text-sm font-bold tracking-tight text-[var(--cb-primary)]">
              CaseBreak AI
            </div>
            <div className="text-[11px] leading-none text-[var(--cb-text-muted)]">
              Investigation Platform
            </div>
          </div>
        </div>
        <ThemeSwitcher />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-2">
        <Card className="w-full max-w-[420px] rounded-2xl border border-[var(--cb-border)] shadow-lg">
          <CardContent className="space-y-5 p-6 sm:p-8">
            <div className="space-y-1">
              <h1 className="text-xl font-bold tracking-tight text-[var(--cb-primary)]">
                {mode === "signin" ? "Sign in to your workspace" : "Create investigator account"}
              </h1>
              <p className="flex items-center gap-1.5 text-xs text-[var(--cb-text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#147D76]" />
                Single active device session per account
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setErrorMsg(null);
                }}
                className={`rounded-lg py-2 transition-colors ${
                  mode === "signin"
                    ? "bg-[var(--cb-primary)] text-[var(--cb-primary-fg)] shadow-sm"
                    : "text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMsg(null);
                }}
                className={`rounded-lg py-2 transition-colors ${
                  mode === "signup"
                    ? "bg-[var(--cb-primary)] text-[var(--cb-primary-fg)] shadow-sm"
                    : "text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]"
                }`}
              >
                Create Account
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[var(--cb-danger-solid)]/40 bg-[var(--cb-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--cb-danger-fg)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {googleClientId ? (
              <div ref={googleBtnRef} className="flex min-h-[42px] justify-center" />
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const cfg = await apiFetch<{ google_client_id?: string }>("/auth/config");
                  if (cfg?.google_client_id) {
                    setGoogleClientId(cfg.google_client_id);
                    setErrorMsg("Google Sign-In loaded — click the Google button above.");
                    return;
                  }
                  setErrorMsg(
                    "Set VITE_GOOGLE_CLIENT_ID in frontend/.env.local (and GOOGLE_CLIENT_ID in .env) to enable live Google Sign-In."
                  );
                }}
                className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-[#DADCE0] bg-white px-4 text-sm font-medium text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#F8F9FA]"
              >
                <GoogleMark />
                <span>Continue with Google</span>
              </button>
            )}

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-[var(--cb-border)]" />
              <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[var(--cb-text-muted)]">
                or with email
              </span>
              <div className="flex-grow border-t border-[var(--cb-border)]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="login-fullname"
                    className="mb-1 block text-xs font-semibold text-[var(--cb-primary)]"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--cb-text-muted)]" />
                    <Input
                      id="login-fullname"
                      type="text"
                      required
                      placeholder="Dr. A. Mishra"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="login-username"
                  className="mb-1 block text-xs font-semibold text-[var(--cb-primary)]"
                >
                  {mode === "signup" ? "Email Address" : "Email or Demo Username"}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--cb-text-muted)]" />
                  <Input
                    id="login-username"
                    type={mode === "signup" ? "email" : "text"}
                    required
                    autoComplete="username"
                    placeholder={mode === "signup" ? "investigator@agency.org" : "Email or Dr.Mishra"}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1 block text-xs font-semibold text-[var(--cb-primary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--cb-text-muted)]" />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "signup" ? 8 : 1}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-2 rounded-lg p-1 text-[var(--cb-text-muted)] transition-colors hover:bg-[var(--cb-accent-bg)] hover:text-[var(--cb-primary)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                {submitting
                  ? "Please wait..."
                  : mode === "signup"
                    ? "Create Account"
                    : "Sign In"}
              </Button>
            </form>

            <div className="border-t border-[var(--cb-border)] pt-3 text-center">
              <button
                type="button"
                disabled={submitting}
                onClick={handleQuickDemo}
                className="text-xs font-medium text-[var(--cb-primary)] hover:underline disabled:opacity-50"
              >
                Quick Demo Access (Dr.Mishra)
              </button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
