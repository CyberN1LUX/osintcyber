import { createFileRoute, Link } from "@tanstack/react-router";
import { Command, Database, Radio, ShieldCheck, Star } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About | N1LUX OSINT" },
      {
        name: "description",
        content:
          "How N1LUX OSINT works: live intelligence endpoints alongside sandboxed lookup previews with coin accounting.",
      },
      { property: "og:title", content: "About | N1LUX OSINT" },
      {
        property: "og:description",
        content:
          "Live intelligence endpoints alongside sandboxed lookup previews in one structured directory.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const POINTS = [
  {
    icon: Radio,
    title: "Live & sandboxed endpoints",
    body: "Phone, Aadhaar, PM-JAY, ration, and family lookups query connected backend APIs; network, domain, vehicle, and social tools run local sample previews.",
  },
  {
    icon: Command,
    title: "Keyboard-first navigation",
    body: "Press Ctrl K anywhere to jump directly to a tool, re-run a recent lookup, or inspect your coin balance.",
  },
  {
    icon: Database,
    title: "Synced coins, local history",
    body: "Your profile, avatar, and single coin balance sync via Supabase, while favorites and recent queries stay stored locally in your browser.",
  },
  {
    icon: ShieldCheck,
    title: "Format verification first",
    body: "Every input is validated client-side before execution so malformed numbers or IDs never waste coins.",
  },
  {
    icon: Star,
    title: "Single-coin pricing",
    body: "New accounts start with 25 free coins plus a +5 daily claim. Failed live requests never deduct a coin.",
  },
];

function About() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-24">
      <div className="border-b border-glass-border pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-primary">System brief</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">About N1LUX OSINT</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          A focused intelligence directory combining live Indian phone, Aadhaar, PM-JAY, and ration
          lookups with sandboxed OSINT utilities under one account and coin ledger.
        </p>
      </div>

      <dl className="mt-8 divide-y divide-glass-border rounded-xl border border-glass-border bg-card">
        {POINTS.map((point) => (
          <div
            key={point.title}
            className="grid gap-3 px-5 py-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-start"
          >
            <dt className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-glass-border bg-background/60 text-primary">
                <point.icon className="size-4" aria-hidden />
              </span>
              {point.title}
            </dt>
            <dd className="text-sm leading-relaxed text-muted-foreground">{point.body}</dd>
          </div>
        ))}
      </dl>

      <div className="glass mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Review usage rules and endpoint scope before running queries.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/disclaimer"
            className="rounded-lg border border-glass-border bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          >
            Disclaimer
          </Link>
          <Link
            to="/"
            hash="tools"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Open directory
          </Link>
        </div>
      </div>
    </div>
  );
}
