"use client";

import { Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { LogoMark } from "@/components/osint/brand";
import { Button } from "@/components/ui/button";
import { CoinIcon } from "@/components/ui/coin-icon";
import { Input } from "@/components/ui/input";
import { SIGNUP_BONUS_COINS } from "@/lib/auth/account";
import { cn } from "@/lib/utils";

/** Subtle radial vignette over the shared app backdrop for auth views. */
export function AuthDotBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,color-mix(in_oklab,var(--background)_45%,transparent)_100%)]" />
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.03 21.17 7.19 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.02A11.97 11.97 0 0 0 0 12c0 1.94.46 3.77 1.02 5.18l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.19 0 3.03 2.83 1.02 6.82l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-4 shrink-0" aria-hidden>
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.699-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.379.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.577.688.48C19.138 20.161 22 16.416 22 12c0-5.523-4.477-10-10-10Z" />
    </svg>
  );
}

export type AuthMode = "signin" | "signup" | "forgot";

export type ModernLoginSignupProps = {
  mode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  name?: string;
  onNameChange?: (value: string) => void;
  email?: string;
  onEmailChange?: (value: string) => void;
  password?: string;
  onPasswordChange?: (value: string) => void;
  confirmPassword?: string;
  onConfirmPasswordChange?: (value: string) => void;
  onSubmit?: (event: FormEvent) => void;
  onGoogle?: () => void;
  onGitHub?: () => void;
  submitting?: boolean;
  oauthBusy?: "google" | "github" | null;
  error?: string | null;
  info?: string | null;
  footer?: ReactNode;
};

export function ModernLoginSignup({
  mode: controlledMode,
  onModeChange,
  name: controlledName,
  onNameChange,
  email: controlledEmail,
  onEmailChange,
  password: controlledPassword,
  onPasswordChange,
  confirmPassword: controlledConfirmPassword,
  onConfirmPasswordChange,
  onSubmit,
  onGoogle,
  onGitHub,
  submitting = false,
  oauthBusy = null,
  error = null,
  info = null,
  footer,
}: ModernLoginSignupProps) {
  const [internalMode, setInternalMode] = useState<AuthMode>("signin");
  const [internalName, setInternalName] = useState("");
  const [internalEmail, setInternalEmail] = useState("");
  const [internalPassword, setInternalPassword] = useState("");
  const [internalConfirmPassword, setInternalConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const mode = controlledMode ?? internalMode;
  const setMode = (next: AuthMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };

  const name = controlledName ?? internalName;
  const setName = onNameChange ?? setInternalName;
  const email = controlledEmail ?? internalEmail;
  const setEmail = onEmailChange ?? setInternalEmail;
  const password = controlledPassword ?? internalPassword;
  const setPassword = onPasswordChange ?? setInternalPassword;
  const confirmPassword = controlledConfirmPassword ?? internalConfirmPassword;
  const setConfirmPassword = onConfirmPasswordChange ?? setInternalConfirmPassword;

  const handleFormSubmit = (event: FormEvent) => {
    if (onSubmit !== undefined) {
      onSubmit(event);
      return;
    }
    event.preventDefault();
  };

  return (
    <div className="relative flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-10 sm:px-6">
      <AuthDotBackdrop />

      <div className="glass-strong relative z-10 w-full max-w-md p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <LogoMark className="size-10" />
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-medium tabular-nums text-primary">
            <CoinIcon className="w-4 text-[10px]" />
            {SIGNUP_BONUS_COINS} free coins on sign up
          </span>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {mode === "signup"
              ? "Create your account"
              : mode === "forgot"
                ? "Reset your password"
                : "Sign in to N1LUX OSINT"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {mode === "signup"
              ? "1 coin per lookup · +5 free daily bonus coins."
              : mode === "forgot"
                ? "We'll email you a secure link to choose a new password."
                : "Access your profile, coin balance, and daily bonus."}
          </p>
        </div>

        {mode !== "forgot" && (
          <div
            className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-glass-border bg-secondary p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => setMode("signin")}
              className={cn(
                "cursor-pointer rounded-md py-1.5 text-sm font-medium transition-colors",
                mode === "signin"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => setMode("signup")}
              className={cn(
                "cursor-pointer rounded-md py-1.5 text-sm font-medium transition-colors",
                mode === "signup"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Sign up
            </button>
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          noValidate
          className={cn("grid gap-3.5", mode === "forgot" ? "mt-6" : "mt-5")}
        >
          {mode === "signup" && (
            <div className="grid gap-1.5">
              <label htmlFor="auth-name" className="text-sm font-medium text-foreground">
                Name
              </label>
              <Input
                id="auth-name"
                type="text"
                autoComplete="name"
                maxLength={60}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your display name"
                className="h-10 rounded-lg bg-secondary"
                required
              />
            </div>
          )}

          <div className="grid gap-1.5">
            <label htmlFor="auth-email" className="text-sm font-medium text-foreground">
              Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-10 rounded-lg bg-secondary pl-9"
                required
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="auth-password" className="text-sm font-medium text-foreground">
                  Password
                </label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="cursor-pointer text-xs text-primary underline-offset-4 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                  className="h-10 rounded-lg bg-secondary pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === "signup" && (
            <div className="grid gap-1.5">
              <label htmlFor="auth-confirm-password" className="text-sm font-medium text-foreground">
                Confirm password
              </label>
              <Input
                id="auth-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter password"
                className="h-10 rounded-lg bg-secondary"
                required
              />
            </div>
          )}

          {error !== null && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </p>
          )}

          {info !== null && (
            <p
              role="status"
              className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-xs text-foreground"
            >
              {info}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting || oauthBusy !== null}
            className="h-10 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <KeyRound aria-hidden />
            {submitting
              ? "Please wait..."
              : mode === "signup"
                ? `Create account (+${SIGNUP_BONUS_COINS} coins)`
                : mode === "forgot"
                  ? "Send reset link"
                  : "Sign in"}
          </Button>
        </form>

        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-glass-border" />
              <span>or</span>
              <span className="h-px flex-1 bg-glass-border" />
            </div>

            <div className="grid gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={oauthBusy !== null || submitting}
                onClick={onGoogle}
                className="h-10 w-full rounded-lg border-glass-border bg-secondary text-foreground hover:bg-accent"
              >
                <GoogleMark />
                {oauthBusy === "google"
                  ? "Connecting to Google..."
                  : mode === "signup"
                    ? "Sign up with Google"
                    : "Continue with Google"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={oauthBusy !== null || submitting}
                onClick={onGitHub}
                className="h-10 w-full rounded-lg border-glass-border bg-secondary text-foreground hover:bg-accent"
              >
                <GitHubMark />
                {oauthBusy === "github"
                  ? "Connecting to GitHub..."
                  : mode === "signup"
                    ? "Sign up with GitHub"
                    : "Continue with GitHub"}
              </Button>
            </div>
          </>
        )}

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => setMode("signin")}
            className="mt-4 block w-full cursor-pointer text-center text-xs text-muted-foreground hover:text-foreground"
          >
            Back to sign in
          </button>
        )}

        {footer !== undefined && <div className="mt-5">{footer}</div>}
      </div>
    </div>
  );
}

export default ModernLoginSignup;
