import type { CompletenessStatus } from "@/lib/types";

const CONFIG: Record<
  CompletenessStatus,
  { label: string; className: string; description: string }
> = {
  complete: {
    label: "Complete",
    className: "bg-accent-soft text-accent-ink",
    description: "Both datasets were imported in full and parsed without errors.",
  },
  partial: {
    label: "Partial",
    className: "bg-warning-soft text-warning",
    description:
      "Some records could not be read. Results exclude them, so treat the list as incomplete.",
  },
  incomplete: {
    label: "Incomplete",
    className: "bg-danger-soft text-danger",
    description:
      "One or both datasets are missing or empty. Results are not a complete comparison.",
  },
  failed: {
    label: "Failed",
    className: "bg-danger-soft text-danger",
    description: "The data could not be processed into a usable dataset.",
  },
};

export function CompletenessBadge({
  status,
  withDescription = false,
}: {
  status: CompletenessStatus;
  withDescription?: boolean;
}) {
  const config = CONFIG[status];
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className={`badge ${config.className}`} title={config.description}>
        {config.label}
      </span>
      {withDescription ? (
        <span className="text-xs text-muted">{config.description}</span>
      ) : null}
    </span>
  );
}
