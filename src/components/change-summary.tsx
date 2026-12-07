import { AccountAvatar } from "@/components/account-avatar";
import { ArrowRightIcon, ChevronDownIcon, InfoIcon } from "@/components/icons";
import { formatDate, formatNumber } from "@/lib/format";
import type { Account, SnapshotDiff } from "@/lib/types";

const GROUPS = [
  {
    key: "newlyFollowed" as const,
    label: "Newly followed",
    description: "Accounts in your following list that were not there at the previous check.",
    tone: "text-ink",
  },
  {
    key: "followedBack" as const,
    label: "Followed back",
    description: "Accounts that now follow you after not following back previously.",
    tone: "text-accent-ink",
  },
  {
    key: "stoppedFollowingYou" as const,
    label: "Stopped following you",
    description: "Accounts that were mutual at the previous check but not at this one.",
    tone: "text-danger",
  },
  {
    key: "removedFromFollowing" as const,
    label: "Removed from following",
    description: "Accounts no longer in your following list since the previous check.",
    tone: "text-muted",
  },
];

function AccountList({ accounts }: { accounts: Account[] }) {
  const preview = accounts.slice(0, 40);
  return (
    <div className="mt-3">
      <ul className="grid gap-1 sm:grid-cols-2">
        {preview.map((account) => (
          <li key={account.key} className="flex items-center gap-2 text-sm">
            <AccountAvatar username={account.username} size="sm" />
            <a
              href={`https://www.instagram.com/${encodeURIComponent(account.username)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate hover:text-accent-ink"
            >
              {account.username}
            </a>
          </li>
        ))}
      </ul>
      {accounts.length > preview.length ? (
        <p className="mt-2 text-xs text-muted">
          +{formatNumber(accounts.length - preview.length)} more
        </p>
      ) : null}
    </div>
  );
}

export function ChangeSummary({
  diff,
  previousDate,
  currentDate,
}: {
  diff: SnapshotDiff;
  previousDate: string;
  currentDate: string;
}) {
  const total =
    diff.newlyFollowed.length +
    diff.followedBack.length +
    diff.stoppedFollowingYou.length +
    diff.removedFromFollowing.length;

  return (
    <section aria-labelledby="changes-heading" className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="eyebrow">Between snapshots</p>
          <h2 id="changes-heading" className="mt-1 font-display text-2xl tracking-tight">
            What changed
          </h2>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          {formatDate(previousDate)}
          <ArrowRightIcon className="h-3 w-3" />
          {formatDate(currentDate)}
        </p>
      </div>

      {total === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
          No relationship changes were observed between these two snapshots.
        </p>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {GROUPS.map((group) => {
            const accounts = diff[group.key];
            return (
              <details
                key={group.key}
                className="group rounded-xl border border-line bg-surface-2/30 p-3.5 open:bg-surface"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                  <span className="text-sm font-medium">{group.label}</span>
                  <span className="flex items-center gap-2">
                    <span className={`text-sm font-semibold tabular-nums ${group.tone}`}>
                      {formatNumber(accounts.length)}
                    </span>
                    <ChevronDownIcon className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
                  </span>
                </summary>
                <p className="mt-2 text-xs text-muted">{group.description}</p>
                {accounts.length > 0 ? (
                  <AccountList accounts={accounts} />
                ) : (
                  <p className="mt-3 text-xs text-muted">No accounts in this group.</p>
                )}
              </details>
            );
          })}
        </div>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs text-muted">
        <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          These are observed differences between two imports, not proof of when or why a
          relationship changed. A missed or partial export can look like a change.
        </span>
      </p>
    </section>
  );
}
