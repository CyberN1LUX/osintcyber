import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { CoinIcon } from "@/components/ui/coin-icon";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  DAILY_BONUS_COINS,
  LOOKUP_COIN_COST,
  SIGNUP_BONUS_COINS,
} from "@/lib/auth/account";
import {
  fetchStates,
  runLiveLookup,
  type StateOption,
} from "@/lib/osint/live-tools";
import type { LookupResult } from "@/lib/osint/mock-data";
import type { Tool } from "@/lib/osint/tools";
import { validateInput } from "@/lib/osint/validators";
import { useOsint } from "./osint-provider";
import { ResultCard, ResultSkeleton } from "./result-card";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message !== "" ? error.message : fallback;
}

function useLookupGate() {
  const { consumeRate, recordSearch, unlimited } = useOsint();
  const { user, coins, dailyBonusAvailable, spendCoin, claimDailyBonus } = useAuth();
  const [claiming, setClaiming] = useState(false);

  const claim = async () => {
    if (claiming) return;
    setClaiming(true);
    try {
      const result = await claimDailyBonus();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (result.claimed) {
        toast.success(`+${DAILY_BONUS_COINS} daily bonus coins added!`);
      } else {
        toast.info("Daily bonus already claimed today.");
      }
    } finally {
      setClaiming(false);
    }
  };

  /** Called only after the API returned data, so failed lookups do not cost a coin. */
  const charge = async (): Promise<string | null> => {
    if (unlimited) return null;
    const rate = consumeRate();
    if (!rate.allowed) return `Rate limit reached. Try again in ${rate.retryInSec}s.`;
    const spent = await spendCoin();
    return spent.ok ? null : spent.error;
  };

  return {
    user,
    coins,
    dailyBonusAvailable,
    claiming,
    claim,
    charge,
    recordSearch,
    unlimited,
  };
}

type LookupProps = {
  tool: Tool;
  initialQuery: string;
  onClose: () => void;
};

function GateNotice({
  user,
  coins,
  dailyBonusAvailable,
  claiming,
  unlimited,
  onClaim,
  onLogin,
}: {
  user: ReturnType<typeof useAuth>["user"];
  coins: number;
  dailyBonusAvailable: boolean;
  claiming: boolean;
  unlimited: boolean;
  onClaim: () => void;
  onLogin: () => void;
}) {
  if (unlimited) {
    return (
      <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          N1LUX Unlimited Access
        </span>
      </div>
    );
  }
  if (user === null) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onLogin}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-medium tabular-nums text-primary transition-colors hover:bg-primary/20"
        >
          <CoinIcon className="w-4 text-[10px]" />
          Sign in · {SIGNUP_BONUS_COINS} free coins
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-glass-border bg-secondary px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-foreground">
        <CoinIcon className="w-4 text-[10px]" />
        {coins} coins · {LOOKUP_COIN_COST}/lookup
      </span>
      {coins < LOOKUP_COIN_COST && dailyBonusAvailable && (
        <Button type="button" size="sm" disabled={claiming} onClick={onClaim} className="h-7 rounded-md bg-primary text-primary-foreground hover:bg-primary/90">
          Claim +{DAILY_BONUS_COINS}
        </Button>
      )}
    </div>
  );
}

/** Live lookup for connected JSON APIs. */
export function LiveToolLookup({ tool, initialQuery, onClose }: LookupProps) {
  const navigate = useNavigate();
  const gate = useLookupGate();
  const [input, setInput] = useState(initialQuery);
  const [state, setState] = useState("JHARKHAND");
  const [states, setStates] = useState<StateOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);

  useEffect(() => {
    if (tool.needsState !== true) return;
    let cancelled = false;
    void fetchStates()
      .then((options) => {
        if (!cancelled) setStates(options);
      })
      .catch(() => {
        if (!cancelled) setStates([]);
      });
    return () => {
      cancelled = true;
    };
  }, [tool.needsState]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;

    if (gate.user === null && !gate.unlimited) {
      setError(`Sign in to run a lookup (${SIGNUP_BONUS_COINS} free coins on sign up).`);
      return;
    }
    const checked = validateInput(tool.id, input);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }

    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const live = await runLiveLookup(tool.id, checked.value, { state });
      const chargeError = await gate.charge();
      if (chargeError !== null) {
        setError(chargeError);
        toast.error(chargeError);
        return;
      }
      setResult(live);
      gate.recordSearch(tool.id, checked.value);
    } catch (caught) {
      const message = errorMessage(caught, "The live lookup failed.");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const inputId = `live-${tool.id}`;
  const Icon = tool.icon;

  return (
    <>
      <DialogHeader className="text-left">
        <div className="flex items-center gap-3 pr-8">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-glass-border bg-secondary text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <DialogTitle className="truncate">{tool.name}</DialogTitle>
              <span className="inline-flex items-center gap-1.5 rounded border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                Live API
              </span>
            </div>
            <DialogDescription className="mt-1">{tool.description}</DialogDescription>
          </div>
        </div>
      </DialogHeader>
      <GateNotice
        user={gate.user}
        coins={gate.coins}
        dailyBonusAvailable={gate.dailyBonusAvailable}
        claiming={gate.claiming}
        unlimited={gate.unlimited}
        onClaim={() => void gate.claim()}
        onLogin={() => {
          onClose();
          void navigate({ to: "/login" });
        }}
      />
      <form onSubmit={submit} noValidate className="grid gap-2">
        <label htmlFor={inputId} className="text-sm font-medium">
          {tool.inputLabel}
        </label>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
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

        {tool.needsState === true && (
          <div className="mt-1 grid gap-1">
            <label htmlFor={`${inputId}-state`} className="text-xs font-medium text-muted-foreground">
              State
            </label>
            <select
              id={`${inputId}-state`}
              value={state}
              onChange={(event) => setState(event.target.value)}
              className="h-9 rounded-lg border border-glass-border bg-secondary px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {states.length === 0 && <option value={state}>{state}</option>}
              {states.map((option) => (
                <option key={option.code} value={option.state}>
                  {option.state}
                </option>
              ))}
            </select>
          </div>
        )}

        {error !== null ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </form>

      <div aria-live="polite">
        {loading && <ResultSkeleton />}
        {!loading && result !== null && <ResultCard key={result.generatedAt} result={result} />}
        {!loading && result === null && null}
      </div>
    </>
  );
}

