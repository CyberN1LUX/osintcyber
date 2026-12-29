import { Copy, Download, Share2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { downloadJson } from "@/lib/osint/export";
import { resultToText, type LookupResult } from "@/lib/osint/mock-data";

const CHARS_PER_TICK = 3;
const TICK_MS = 22;

export function ResultSkeleton() {
  return (
    <div className="rounded-2xl border border-glass-border bg-background/60 p-5" role="status" aria-label="Loading result">
      <div className="skeleton h-4 w-1/3 rounded" />
      <div className="mt-4 grid gap-3">
        {[70, 55, 80, 45, 62].map((width) => (
          <div key={width} className="flex items-center justify-between gap-6">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton h-3 rounded" style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Key-value result with centered photo, typing effect, copy and JSON download. */
export function ResultCard({ result }: { result: LookupResult }) {
  const total = useMemo(
    () => result.fields.reduce((sum, field) => sum + field.value.length, 0),
    [result],
  );
  // Where each value starts in the one long typed sequence.
  const starts = useMemo(
    () =>
      result.fields.map((_, index) =>
        result.fields.slice(0, index).reduce((sum, field) => sum + field.value.length, 0),
      ),
    [result],
  );
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(total);
      return;
    }
    const id = window.setInterval(() => {
      setTyped((current) => {
        const next = Math.min(total, current + CHARS_PER_TICK);
        if (next >= total) window.clearInterval(id);
        return next;
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [total]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(resultToText(result));
      toast.success("Result copied to clipboard");
    } catch {
      toast.error("Copy was blocked by the browser");
    }
  };

  const download = () => {
    downloadJson(result, `n1lux-osint-${result.toolId}.json`);
    toast.success("JSON file downloaded");
  };

  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const share = async () => {
    setSharing(true);
    try {
      const res = await fetch("/api/share/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ result, ttlSeconds: 3600 }),
      });
      const json = await res.json();
      if (!res.ok || json.ok !== true) {
        toast.error("Could not create share link.");
        return;
      }
      const url =
        typeof json === "object" && json !== null && typeof json.url === "string"
          ? json.url
          : "";
      if (url === "") {
        toast.error("Could not create share link.");
        return;
      }
      setShareUrl(url);
      await navigator.clipboard.writeText(url);
      toast.success("Share link copied (expires in 1 hour)");
    } catch {
      toast.error("Could not create share link.");
    } finally {
      setSharing(false);
    }
  };

  const rows = result.fields.map((field, index) => {
    const start = starts[index] ?? 0;
    const end = start + field.value.length;
    const shown = Math.max(0, Math.min(field.value.length, typed - start));
    return { ...field, shown, typing: typed >= start && typed < end };
  });

  const photos = result.photos ?? [];

  return (
    <div>
      <div className="rounded-2xl border border-glass-border bg-background/65 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-glass-border/80 pb-3">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
            {result.tool} record
          </h3>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {result.fields.length} fields
          </span>
        </div>

        {photos.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {photos.map((photo, index) => (
              <img
                key={`${result.generatedAt}-${index}`}
                src={photo}
                alt={photos.length > 1 ? `Photo ${index + 1}` : "Profile photo"}
                className={
                  photos.length === 1
                    ? "block max-h-64 w-auto max-w-full rounded-xl border border-glass-border object-contain shadow-soft"
                    : "block max-h-48 w-auto max-w-full rounded-xl border border-glass-border object-contain shadow-soft"
                }
              />
            ))}
          </div>
        )}

        <dl className="mt-3 divide-y divide-glass-border/70">
          {rows.map((row, index) => (
            <div
              key={`${row.label}-${index}`}
              className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-2 text-sm"
            >
              <dt className="text-xs text-muted-foreground">{row.label}</dt>
              <dd
                aria-label={row.value}
                className="min-w-0 break-words text-right font-mono text-xs font-medium tabular-nums text-foreground"
              >
                <span className={row.typing ? "typing-caret" : undefined}>
                  {row.value.slice(0, row.shown)}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={copy}>
          <Copy aria-hidden /> Copy
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={download}>
          <Download aria-hidden /> Download JSON
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={sharing}
          onClick={share}
        >
          {sharing ? "Creating..." : (
            <>
              <Share2 aria-hidden /> Share link
            </>
          )}
        </Button>
        {shareUrl !== null && (
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={shareUrl}
              className="flex-1 h-9 rounded-lg border border-glass-border bg-secondary px-3 text-xs font-mono text-foreground"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShareUrl(null)}
              className="h-9 rounded-lg p-1.5"
            >
              <X className="size-4" aria-hidden />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
