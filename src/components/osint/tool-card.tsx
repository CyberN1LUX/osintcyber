import { ArrowUpRight, Star } from "lucide-react";

import { getCategoryLabel, type Tool } from "@/lib/osint/tools";
import { cn } from "@/lib/utils";
import { useOsint } from "./osint-provider";

export function ToolCard({ tool }: { tool: Tool }) {
  const { prefs, toggleFavorite, openTool } = useOsint();
  const favorite = prefs.favorites.includes(tool.id);
  const isLive = tool.live === true;
  const Icon = tool.icon;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-2xl border border-glass-border bg-card p-5 transition-all",
        "hover:border-primary/40 hover:bg-card/90 hover:-translate-y-1 active:scale-[0.98]",
        isLive ? "border-primary/20" : "border-transparent",
      )}
    >
      <button
        type="button"
        onClick={() => toggleFavorite(tool.id)}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
        className="absolute right-4 top-4 z-10 inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Star className={cn("size-4", favorite && "fill-warning text-warning")} />
      </button>

      <button
        type="button"
        onClick={() => openTool(tool.id)}
        className="flex flex-1 cursor-pointer flex-col items-start rounded-xl text-start after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-hidden focus-visible:after:outline-2 focus-visible:after:outline-ring"
      >
        <div className="flex w-full items-center gap-3 pr-10">
          <span
            className={cn(
              "inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-glass-border bg-background/60",
              isLive ? "text-primary border-primary/30 bg-primary/5" : "text-muted-foreground",
            )}
          >
            <Icon className="size-4.5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold tracking-tight text-foreground">
              {tool.name}
            </h3>
            <span className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span
                aria-hidden
                className={cn(
                  "size-1.5 rounded-full",
                  isLive ? "bg-primary" : "bg-muted-foreground/50",
                )}
              />
              {isLive ? "Live API" : "Sandbox"}
            </span>
          </div>
        </div>

        <p className="mb-4 mt-3 text-sm leading-relaxed text-muted-foreground">{tool.description}</p>

        <span className="mt-auto flex w-full items-center justify-between gap-2 border-t border-glass-border/70 pt-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            {getCategoryLabel(tool.category)}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 text-xs font-medium transition-colors",
              isLive ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
            )}
          >
            Open
            <ArrowUpRight className="size-3.5" aria-hidden />
          </span>
        </span>
      </button>
    </article>
  );
}

export function ToolCardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-glass-border bg-card p-5" aria-hidden>
      <div className="flex items-center gap-3">
        <div className="skeleton size-10 rounded-xl" />
        <div className="flex-1 space-y-1.5">
          <div className="skeleton h-4 w-2/3 rounded" />
          <div className="skeleton h-2.5 w-20 rounded" />
        </div>
      </div>
      <div className="skeleton mt-4 h-3 w-full rounded" />
      <div className="skeleton mt-2 h-3 w-4/5 rounded" />
      <div className="skeleton mt-5 h-3 w-1/3 rounded" />
    </div>
  );
}
