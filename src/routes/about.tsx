import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Command,
  Database,
  Radio,
  ShieldCheck,
  Star,
} from "lucide-react";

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
    <div className="mx-auto max-w-4xl px-4 pt-12 pb-24 sm:px-6 sm:pt-16 sm:pb-28">
      <div className="border-b border-glass-border pb-8">
        <p className="font-mono text-xs uppercase tracking-wider text-primary">System brief</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">About N1LUX OSINT</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          A focused intelligence directory combining live Indian phone, Aadhaar, PM-JAY, and ration
          lookups with sandboxed OSINT utilities under one account and coin ledger.
        </p>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {POINTS.map((point) => (
          <div key={point.title} className="rounded-2xl border border-glass-border bg-card p-5">
            <div className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-glass-border bg-background/60 text-primary mb-3">
              <point.icon className="size-4" aria-hidden />
            </div>
            <h3 className="text-sm font-semibold tracking-tight text-foreground">{point.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{point.body}</p>
          </div>
        ))}
      </div>

      <div className="glass-strong mt-8 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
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
