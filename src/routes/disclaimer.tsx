import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/disclaimer")({
  head: () => ({
    meta: [
      { title: "Disclaimer | N1LUX OSINT" },
      {
        name: "description",
        content:
          "Usage guidelines, data sources, and legal boundaries for N1LUX OSINT.",
      },
      { property: "og:title", content: "Disclaimer | N1LUX OSINT" },
      {
        property: "og:description",
        content: "Usage guidelines, data sources, and legal boundaries for N1LUX OSINT.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Disclaimer,
});

const SECTIONS = [
  {
    title: "Authorized and lawful use only",
    body: "Use N1LUX OSINT strictly for authorized verification, security research, or self-lookup purposes. Querying personal records to stalk, harass, dox, or defraud any individual is prohibited.",
  },
  {
    title: "Live endpoints vs. sandbox tools",
    body: "Tools marked LIVE send your query to connected backend services and return real JSON responses. Tools marked SANDBOX return local built-in sample records and make no external requests.",
  },
  {
    title: "History and device storage",
    body: "Recent search queries, tool usage counts, and favorites are stored locally in your browser and can be cleared anytime from the Dashboard. Profile details and coin balances are stored on your account.",
  },
  {
    title: "Accuracy and availability",
    body: "Upstream public and carrier endpoints may throttle, return partial fields, or go offline without notice. Always verify critical information against primary official records.",
  },
];

function Disclaimer() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 pb-24 sm:px-6 sm:pt-16 sm:pb-28">
      <div className="border-b border-glass-border pb-8">
        <p className="font-mono text-xs uppercase tracking-wider text-primary">Usage policy</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Disclaimer</h1>
        <p className="mt-4 text-sm text-muted-foreground sm:text-base">
          Operational scope and acceptable-use boundaries for N1LUX OSINT.
        </p>
      </div>

      <div className="mt-8 divide-y divide-glass-border rounded-2xl border border-glass-border bg-card">
        {SECTIONS.map((section, index) => (
          <section key={section.title} className="px-5 py-5 last:pb-0">
            <h2 className="flex items-center gap-2.5 text-base font-semibold">
              <span className="font-mono text-xs text-primary">0{index + 1}</span>
              {section.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>

      <Link
        to="/"
        className="mt-8 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Back to directory
      </Link>
    </div>
  );
}
