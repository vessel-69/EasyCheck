import type { Account, AccountResult, ComparisonResult, SnapshotDiff } from "./types";

/** Accounts the profile follows, from a stored comparison. */
export function followingOf(result: ComparisonResult): AccountResult[] {
  return [...result.mutual, ...result.notFollowingBack];
}

/** Accounts following the profile, from a stored comparison. */
export function followersOf(result: ComparisonResult): AccountResult[] {
  return [...result.mutual, ...result.notFollowedBack];
}

function toMap(accounts: AccountResult[]): Map<string, AccountResult> {
  const map = new Map<string, AccountResult>();
  for (const account of accounts) {
    if (!map.has(account.key)) map.set(account.key, account);
  }
  return map;
}

function sorted(accounts: Iterable<Account>): Account[] {
  return [...accounts]
    .map(({ key, username }) => ({ key, username }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * Compare two snapshots of the same profile.
 *
 * These are observed changes between two imports, not proof of when or why a
 * relationship changed. The UI labels them accordingly.
 */
export function diffSnapshots(
  previous: ComparisonResult,
  current: ComparisonResult,
): SnapshotDiff {
  if (previous.profile !== current.profile) {
    return {
      newlyFollowed: [],
      followedBack: [],
      stoppedFollowingYou: [],
      removedFromFollowing: [],
    };
  }

  const prevFollowing = toMap(followingOf(previous));
  const currFollowing = toMap(followingOf(current));

  const prevNotFollowingBack = toMap(previous.notFollowingBack);
  const prevMutual = toMap(previous.mutual);
  const currMutual = toMap(current.mutual);
  const currNotFollowingBack = toMap(current.notFollowingBack);

  const newlyFollowed = [...currFollowing.values()].filter(
    (account) => !prevFollowing.has(account.key),
  );

  const removedFromFollowing = [...prevFollowing.values()].filter(
    (account) => !currFollowing.has(account.key),
  );

  const followedBack = [...currMutual.values()].filter(
    (account) =>
      prevNotFollowingBack.has(account.key) && !prevMutual.has(account.key),
  );

  const stoppedFollowingYou = [...currNotFollowingBack.values()].filter(
    (account) => prevMutual.has(account.key),
  );

  return {
    newlyFollowed: sorted(newlyFollowed),
    followedBack: sorted(followedBack),
    stoppedFollowingYou: sorted(stoppedFollowingYou),
    removedFromFollowing: sorted(removedFromFollowing),
  };
}
