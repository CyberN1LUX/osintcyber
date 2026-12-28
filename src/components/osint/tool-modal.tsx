import { useNavigate } from "@tanstack/react-router";
import { Gift, LogIn, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { CoinIcon } from "@/components/ui/coin-icon";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DAILY_BONUS_COINS, LOOKUP_COIN_COST, SIGNUP_BONUS_COINS } from "@/lib/auth/account";
import { isLiveTool } from "@/lib/osint/live-tools";
import { buildMockResult, type MockResult } from "@/lib/osint/mock-data";
import { getTool, type Tool } from "@/lib/osint/tools";
import { validateInput } from "@/lib/osint/validators";
import { LiveToolLookup } from "./live-tool-lookup";
import { useOsint } from "./osint-provider";
import { ResultCard, ResultSkeleton } from "./result-card";

const MOCK_DELAY_MS = 900;

const SHAKE: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(-8px)" },
  { transform: "translateX(8px)" },
  { transform: "translateX(-6px)" },
  { transform: "translateX(6px)" },
  { transform: "translateX(0)" },
];

function ToolLookup({
  tool,
  initialQuery,
  onClose,
}: {
  tool: Tool;
  initialQuery: string;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { consumeRate, recordSearch, unlimited } = useOsint();
  const { user, coins, dailyBonusAvailable, spendCoin, claimDailyBonus } = useAuth();
  const [input, setInput] = useState(initialQuery);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [result, setResult] = useState<MockResult | null>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const Icon = tool.icon;

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const reject = (message: string) => {
    setError(message);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fieldRef.current?.animate(SHAKE, { duration: 380, easing: "ease-in-out" });
    }
  };

  const goToLogin = () => {
    onClose();
    void navigate({ to: "/login" });
  };

  const handleClaimBonus = async () => {
    if (claiming) return;
    setClaiming(true);
    try {
      const res = await claimDailyBonus();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (res.claimed) {
        setError(null);
        toast.success(`+${DAILY_BONUS_COINS} daily bonus coins added!`);
      } else {
        toast.info("Daily bonus already claimed today.");
      }
    } finally {
      setClaiming(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;

    if (user === null && !unlimited) {
      const message = `Sign in to run a lookup (${SIGNUP_BONUS_COINS} free coins on sign up).`;
      reject(message);
      return;
    }

    const checked = validateInput(tool.id, input);
    if (!checked.ok) {
      reject(checked.error);
      return;
    }

    if (!unlimited) {
      if (coins < LOOKUP_COIN_COST) {
        const message = dailyBonusAvailable
          ? `You have 0 coins left. Claim your +${DAILY_BONUS_COINS} daily bonus to continue.`
          : "You have 0 coins left. Come back tomorrow for your +5 daily bonus.";
        reject(message);
        toast.error(message);
        return;
      }

      const rate = consumeRate();
      if (!rate.allowed) {
        const message = `Rate limit reached. Try again in ${rate.retryInSec}s.`;
        reject(message);
        toast.error(message);
        return;
      }
    }

    setError(null);
    setResult(null);
    setLoading(true);

    if (!unlimited) {
      const spent = await spendCoin();
      if (!spent.ok) {
        setLoading(false);
        reject(spent.error);
        toast.error(spent.error);
        return;
      }
    }

    timer.current = window.setTimeout(() => {
      setResult(buildMockResult(tool.id, checked.value, new Date().toISOString()));
      setLoading(false);
      recordSearch(tool.id, checked.value);
    }, MOCK_DELAY_MS);
  };

  const inputId = `lookup-${tool.id}`;

  return (
    <>
      <DialogHeader className="text-left">
        <div className="flex items-center gap-3 pr-8">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-glass-border bg-secondary text-muted-foreground">
            <Icon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <DialogTitle className="truncate">{tool.name}</DialogTitle>
              <span className="inline-flex items-center gap-1 rounded border border-glass-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Sandbox
              </span>
            </div>
            <DialogDescription className="mt-1">{tool.description}</DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="flex flex-wrap items-center gap-2">
        {unlimited ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 font-mono text-xs font-medium text-primary">
            N1LUX Unlimited Access
          </span>
        ) : user !== null ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-glass-border bg-secondary px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-foreground">
            <CoinIcon className="w-4 text-[10px]" />
            {coins} coins · {LOOKUP_COIN_COST}/lookup
          </span>
        ) : (
          <button
            type="button"
            onClick={goToLogin}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-medium tabular-nums text-primary transition-colors hover:bg-primary/20"
          >
            <CoinIcon className="w-4 text-[10px]" />
            Sign in · {SIGNUP_BONUS_COINS} free coins
          </button>
        )}
      </div>

      <form onSubmit={submit} noValidate className="grid gap-2">
        <label htmlFor={inputId} className="text-sm font-medium">
          {tool.inputLabel}
        </label>
        <div ref={fieldRef} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input
            id={inputId}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              if (error !== null) setError(null);
            }}
            placeholder={tool.placeholder}
            inputMode={tool.inputMode}
            autoComplete="off"
            autoFocus
            aria-invalid={error !== null}
            aria-describedby={error !== null ? `${inputId}-error` : undefined}
            className="h-10 rounded-lg bg-secondary font-mono text-sm aria-invalid:border-destructive"
          />
          <Button
            type="submit"
            disabled={loading}
            className="h-10 rounded-lg bg-primary px-4 text-primary-foreground hover:bg-primary/90"
          >
            <Search aria-hidden />
            {loading ? "Searching" : "Search"}
          </Button>
        </div>
        {error !== null ? (
          <p id={`${inputId}-error`} role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}

        {user === null && !unlimited && (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-glass-border bg-secondary px-3.5 py-2.5 text-xs">
            <span className="text-muted-foreground">
              Sign in required to spend 1 coin per lookup.
            </span>
            <Button
              type="button"
              size="sm"
              onClick={goToLogin}
              className="h-8 rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <LogIn aria-hidden />
              Sign in
            </Button>
          </div>
        )}

        {!unlimited && user !== null && coins < LOOKUP_COIN_COST && dailyBonusAvailable && (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3.5 py-2.5 text-xs">
            <span className="text-foreground">Out of coins. Daily bonus ready to claim.</span>
            <Button
              type="button"
              size="sm"
              disabled={claiming}
              onClick={handleClaimBonus}
              className="h-8 rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Gift aria-hidden />
              {claiming ? "Claiming..." : `Claim +${DAILY_BONUS_COINS}`}
            </Button>
          </div>
        )}
      </form>

      <div aria-live="polite">
        {loading && <ResultSkeleton />}
        {!loading && result !== null && <ResultCard key={result.generatedAt} result={result} />}
        {!loading && result === null && null}
      </div>
    </>
  );
}

/** The lookup dialog. Rendered once in the root layout; any page can open a tool. */
export function ToolModal() {
  const { launch, closeTool, unlimited, activateAccessKey, deactivateAccessKey } = useOsint();
  const [accessKey, setAccessKey] = useState("");
  const [keyError, setKeyError] = useState<string | null>(null);
  const tool = launch === null ? undefined : getTool(launch.toolId);

  const unlock = (event: FormEvent) => {
    event.preventDefault();
    if (!activateAccessKey(accessKey)) {
      setKeyError("Invalid access key.");
      return;
    }
    setKeyError(null);
    setAccessKey("");
    toast.success("N1LUX unlimited access activated.");
  };

  return (
    <Dialog
      open={tool !== undefined}
      onOpenChange={(open) => {
        if (!open) closeTool();
      }}
    >
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {tool !== undefined && launch !== null && (
          <>
            {unlimited ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3 py-1.5 text-xs text-primary">
                <span>N1LUX Unlimited Access active (no coins, no rate limit)</span>
                <button
                  type="button"
                  onClick={deactivateAccessKey}
                  className="cursor-pointer underline underline-offset-2"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form
                onSubmit={unlock}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-glass-border bg-secondary px-3 py-1.5 text-xs"
              >
                <label htmlFor="owner-access-key" className="text-muted-foreground">
                  Access key
                </label>
                <input
                  id="owner-access-key"
                  value={accessKey}
                  onChange={(event) => {
                    setAccessKey(event.target.value);
                    setKeyError(null);
                  }}
                  placeholder="N1LUX"
                  autoComplete="off"
                  className="h-7 min-w-24 flex-1 rounded border border-glass-border bg-background px-2 font-mono uppercase"
                />
                <Button type="submit" size="sm" className="h-7 px-2.5 text-xs">
                  Unlock
                </Button>
                {keyError !== null && <span className="w-full text-destructive">{keyError}</span>}
              </form>
            )}
            {isLiveTool(tool.id) ? (
              <LiveToolLookup
                key={`${tool.id}-${launch.nonce}`}
                tool={tool}
                initialQuery={launch.query}
                onClose={closeTool}
              />
            ) : (
              <ToolLookup
                key={`${tool.id}-${launch.nonce}`}
                tool={tool}
                initialQuery={launch.query}
                onClose={closeTool}
              />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
