import React, { useState } from "react";
import { AlertCircle, Eye, EyeOff, Lock, User } from "lucide-react";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAppStore } from "@/lib/store";

export function LoginPage() {
  const { login } = useAppStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const result = await login(username, password);
    setSubmitting(false);
    if (!result.ok) {
      setErrorMsg(result.error ?? "Invalid username or password.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cb-bg)] text-[var(--cb-text)] transition-colors duration-150">
      <header className="flex items-center justify-between px-4 py-4 sm:px-8">
        <span className="inline-flex rounded-xl bg-[var(--cb-logo-bg)] px-2.5 py-1">
          <img
            src="/casebreak-lockup.png"
            alt="CaseBreak AI"
            className="h-8 w-auto object-contain"
          />
        </span>
        <ThemeSwitcher />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-4">
        <Card className="w-full max-w-md overflow-hidden rounded-2xl">
          <div className="border-b border-[var(--cb-border)] bg-[var(--cb-logo-bg)] px-6 py-6 text-center">
            <img
              src="/casebreak-lockup.png"
              alt="CaseBreak AI"
              className="mx-auto h-12 w-auto object-contain"
            />
            <p className="mt-2 text-xs font-medium text-[#817C83]">
              Evidence Intelligence &amp; Investigation Support
            </p>
          </div>

          <CardContent className="space-y-5 p-6 sm:p-7">
            <div className="space-y-1 text-center">
              <h1 className="text-xl font-bold tracking-tight text-[var(--cb-primary)]">
                Sign in to CaseBreak AI
              </h1>
              <p className="text-sm text-[var(--cb-text-muted)]">
                Enter your demo credentials to access your investigation workspace.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[var(--cb-danger-solid)]/40 bg-[var(--cb-danger-bg)] px-3.5 py-3 text-xs text-[var(--cb-danger-fg)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="mb-1.5 block text-xs font-semibold text-[var(--cb-primary)]"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--cb-text-muted)]" />
                  <Input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="Enter username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold text-[var(--cb-primary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--cb-text-muted)]" />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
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
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-tint)] px-3.5 py-2.5 text-center text-[11px] text-[var(--cb-text-muted)]">
              Single-user demo access for evaluation only. Not intended as production authentication.
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
