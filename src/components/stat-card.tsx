import { formatNumber } from "@/lib/format";

export function StatCard({
  label,
  value,
  hint,
  delta,
  tone = "default",
}: {
  label: string;
  value: number;
  hint?: string;
  delta?: number | null;
  tone?: "default" | "accent";
}) {
  const accent = tone === "accent";
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 ${
        accent ? "border-accent/30 bg-accent-soft" : "border-line bg-surface"
      }`}
    >
      <p
        className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${
          accent ? "text-accent-ink" : "text-muted"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-2 text-2xl font-semibold tabular-nums sm:text-[28px] ${
          accent ? "text-accent-ink" : "text-ink"
        }`}
      >
        {formatNumber(value)}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {hint ? <span className="text-muted">{hint}</span> : null}
        {typeof delta === "number" && delta !== 0 ? (
          <span className={delta > 0 ? "text-accent-ink" : "text-muted"}>
            {delta > 0 ? "+" : ""}
            {formatNumber(delta)} since last check
          </span>
        ) : null}
      </div>
    </div>
  );
}
