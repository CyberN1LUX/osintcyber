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
        "group relative flex h-full flex-col rounded-xl border border-glass-border bg-card p-4 transition-colors",
        isLive ? "hover:border-primary/50" : "hover:border-foreground/20",
      )}
    >
      <button
        type="button"
        onClick={() => toggleFavorite(tool.id)}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
        className="absolute right-3 top-3 z-10 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Star className={cn("size-3.5", favorite && "fill-warning text-warning")} />
      </button>

      <button
        type="button"
        onClick={() => openTool(tool.id)}
        className="flex flex-1 cursor-pointer flex-col items-start rounded-lg text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-hidden focus-visible:after:outline-2 focus-visible:after:outline-ring"
      >
        <div className="flex w-full items-center gap-3 pr-9">
          <span
            className={cn(
              "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-glass-border bg-background/70",
              isLive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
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
            <ArrowUpRight
              className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </span>
        </span>
      </button>
    </article>
  );
}

export function ToolCardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-xl border border-glass-border bg-card p-4" aria-hidden>
      <div className="flex items-center gap-3">
        <div className="skeleton-shimmer size-9 rounded-lg" />
        <div className="flex-1 space-y-1.5">
          <div className="skeleton-shimmer h-3.5 w-2/3 rounded" />
          <div className="skeleton-shimmer h-2.5 w-16 rounded" />
        </div>
      </div>
      <div className="skeleton-shimmer mt-4 h-3 w-full rounded" />
      <div className="skeleton-shimmer mt-2 h-3 w-4/5 rounded" />
      <div className="skeleton-shimmer mt-5 h-3 w-1/3 rounded" />
    </div>
  );
}
