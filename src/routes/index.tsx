import { createFileRoute } from "@tanstack/react-router";
import { SearchX, Star } from "lucide-react";
import { z } from "zod";

import { useOsint } from "@/components/osint/osint-provider";
import { ToolCard, ToolCardSkeleton } from "@/components/osint/tool-card";
import { Button } from "@/components/ui/button";
import { CATEGORIES, filterTools, TOOLS } from "@/lib/osint/tools";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  cat: z.string().optional(),
});

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "N1LUX OSINT — Intelligence Lookup Directory" },
      {
        name: "description",
        content:
          "Search live phone, Aadhaar, PM-JAY, ration and family lookup endpoints alongside network, domain, vehicle and handle sandboxes.",
      },
      { property: "og:title", content: "N1LUX OSINT — Intelligence Lookup Directory" },
      {
        property: "og:description",
        content:
          "Live phone, Aadhaar, PM-JAY, ration and family APIs alongside sandboxed OSINT utilities.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TABS = [{ id: "all", label: "All" }, { id: "favorites", label: "Favorites" }, ...CATEGORIES];

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { hydrated, prefs } = useOsint();

  const category = TABS.some((tab) => tab.id === search.cat) ? (search.cat ?? "all") : "all";
  const waitingForFavorites = category === "favorites" && !hydrated;
  const tools = filterTools("", category, prefs.favorites);
  const liveTools = tools.filter((tool) => tool.live === true);
  const sandboxTools = tools.filter((tool) => tool.live !== true);

  const selectCategory = (id: string) => {
    void navigate({
      to: ".",
      search: (prev: { cat?: string | undefined }) => ({
        ...prev,
        cat: id === "all" ? undefined : id,
      }),
      replace: true,
      resetScroll: false,
    });
  };

  const clearFilters = () => {
    void navigate({ to: ".", search: {}, replace: true, resetScroll: false });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-24">
      <section id="categories" className="scroll-mt-24 pt-6" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="sr-only">
          Categories
        </h2>
        <div className="-mx-4 overflow-x-auto border-b border-glass-border px-4 pb-3 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-1.5 sm:w-auto sm:flex-wrap">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectCategory(tab.id)}
                aria-pressed={category === tab.id}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  category === tab.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-transparent bg-transparent text-muted-foreground hover:border-glass-border hover:bg-card hover:text-foreground",
                )}
              >
                {tab.id === "favorites" && <Star className="size-3.5" aria-hidden />}
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="tools" className="scroll-mt-24 pt-6" aria-labelledby="tools-heading">
        <div className="flex items-baseline justify-between gap-4">
          <h1 id="tools-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            Directory
          </h1>
          <p className="font-mono text-xs tabular-nums text-muted-foreground" role="status">
            {waitingForFavorites ? "Loading..." : `${tools.length}/${TOOLS.length} tools`}
          </p>
        </div>

        {waitingForFavorites ? (
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {["a", "b", "c", "d", "e", "f"].map((key) => (
              <ToolCardSkeleton key={key} />
            ))}
          </div>
        ) : tools.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-glass-border bg-card px-6 py-14 text-center">
            <SearchX className="size-6 text-muted-foreground" aria-hidden />
            <p className="text-sm font-medium">
              {category === "favorites" ? "No favorites yet" : "No tools in this category"}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {category === "favorites"
                ? "Star any tool card to pin it here."
                : "Select another category from the bar above."}
            </p>
            <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>
              Show all tools
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {liveTools.length > 0 && (
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-foreground">
                    <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                    Live endpoints
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {liveTools.length}
                  </span>
                </div>
                <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {liveTools.map((tool) => (
                    <li key={tool.id}>
                      <ToolCard tool={tool} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {sandboxTools.length > 0 && (
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-muted-foreground/50" aria-hidden />
                    Sandbox previews
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {sandboxTools.length}
                  </span>
                </div>
                <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {sandboxTools.map((tool) => (
                    <li key={tool.id}>
                      <ToolCard tool={tool} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
