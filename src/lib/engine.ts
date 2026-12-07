import { pluralize } from "./format";
import type {
  AccountResult,
  ComparisonResult,
  ComparisonStats,
  CompletenessStatus,
  ParsedDataset,
} from "./types";
import { parseProfileInput, parseUsername } from "./username";

export interface ComparisonInput {
  followers: ParsedDataset;
  following: ParsedDataset;
  /** Optional handle or profile URL for the analysed account. */
  profile?: string | null;
  /** Injectable clock/id keep the engine deterministic in tests. */
  now?: Date;
  id?: string;
}

export class ComparisonError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ComparisonError";
  }
}

const STATUS_RANK: Record<CompletenessStatus, number> = {
  complete: 0,
  partial: 1,
  incomplete: 2,
  failed: 3,
};

export function worstStatus(
  ...statuses: CompletenessStatus[]
): CompletenessStatus {
  return statuses.reduce<CompletenessStatus>(
    (worst, status) => (STATUS_RANK[status] > STATUS_RANK[worst] ? status : worst),
    "complete",
  );
}

/** Completeness of a single dataset, independent of the other list. */
export function datasetCompleteness(dataset: ParsedDataset): CompletenessStatus {
  if (dataset.usernames.length === 0) {
    return dataset.totalRecords === 0 ? "incomplete" : "failed";
  }
  if (dataset.invalidRecords > 0) return "partial";
  return "complete";
}

interface IndexedAccounts {
  /** key -> display username (first occurrence wins). */
  display: Map<string, string>;
  invalid: number;
}

/**
 * Index a dataset by comparison key. Usernames that fail normalisation are
 * counted as invalid rather than silently dropped: they are what makes a
 * dataset "partial".
 */
function indexDataset(dataset: ParsedDataset): IndexedAccounts {
  const display = new Map<string, string>();
  let invalid = 0;

  for (const raw of dataset.usernames) {
    const parsed = parseUsername(raw);
    if (!parsed) {
      invalid += 1;
      continue;
    }
    if (!display.has(parsed.key)) display.set(parsed.key, parsed.display);
  }

  return { display, invalid };
}

function toResults(
  keys: Iterable<string>,
  display: Map<string, string>,
  status: AccountResult["status"],
): AccountResult[] {
  return [...keys]
    .map((key) => ({
      key,
      username: display.get(key) ?? key,
      status,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `cmp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Compare a followers dataset with a following dataset.
 *
 *   not following back = following - followers
 *   mutual             = following ∩ followers
 *   not followed back  = followers - following
 *
 * The result is fully determined by the two datasets (plus profile/id/clock),
 * and every list is sorted by lowercase username so identical inputs always
 * produce identical output.
 */
export function compareDatasets(input: ComparisonInput): ComparisonResult {
  const { followers, following } = input;

  if (followers.kind !== "followers") {
    throw new ComparisonError("The followers dataset is not labelled as followers.");
  }
  if (following.kind !== "following") {
    throw new ComparisonError("The following dataset is not labelled as following.");
  }

  const followerIndex = indexDataset(followers);
  const followingIndex = indexDataset(following);

  const followerKeys = new Set(followerIndex.display.keys());
  const followingKeys = new Set(followingIndex.display.keys());

  const mutualKeys: string[] = [];
  const notFollowingBackKeys: string[] = [];
  for (const key of followingKeys) {
    if (followerKeys.has(key)) mutualKeys.push(key);
    else notFollowingBackKeys.push(key);
  }

  const notFollowedBackKeys: string[] = [];
  for (const key of followerKeys) {
    if (!followingKeys.has(key)) notFollowedBackKeys.push(key);
  }

  const notFollowingBack = toResults(
    notFollowingBackKeys,
    followingIndex.display,
    "not_following_back",
  );
  const mutual = toResults(mutualKeys, followingIndex.display, "mutual");
  const notFollowedBack = toResults(
    notFollowedBackKeys,
    followerIndex.display,
    "not_followed_back",
  );

  const stats: ComparisonStats = {
    followers: followerKeys.size,
    following: followingKeys.size,
    mutual: mutual.length,
    notFollowingBack: notFollowingBack.length,
    notFollowedBack: notFollowedBack.length,
  };

  const followerStatus = worstStatus(
    datasetCompleteness(followers),
    followerIndex.invalid > 0 ? "partial" : "complete",
  );
  const followingStatus = worstStatus(
    datasetCompleteness(following),
    followingIndex.invalid > 0 ? "partial" : "complete",
  );

  const warnings = [...followers.warnings, ...following.warnings];

  if (followers.usernames.length === 0) {
    warnings.push(
      "The followers list is empty. Results cannot be considered complete.",
    );
  }
  if (following.usernames.length === 0) {
    warnings.push(
      "The following list is empty. Results cannot be considered complete.",
    );
  }
  if (followerIndex.invalid > 0) {
    warnings.push(
      `${pluralize(followerIndex.invalid, "follower record")} had no usable username and ${
        followerIndex.invalid === 1 ? "was" : "were"
      } excluded.`,
    );
  }
  if (followingIndex.invalid > 0) {
    warnings.push(
      `${pluralize(followingIndex.invalid, "following record")} had no usable username and ${
        followingIndex.invalid === 1 ? "was" : "were"
      } excluded.`,
    );
  }

  const status = worstStatus(followerStatus, followingStatus);
  const profile = input.profile ? parseProfileInput(input.profile) ?? "" : "";

  return {
    id: input.id ?? makeId(),
    profile,
    displayProfile: profile || "Your account",
    createdAt: (input.now ?? new Date()).toISOString(),
    stats,
    status,
    datasets: {
      followers: {
        kind: "followers",
        source: followers.source,
        sourceLabel: followers.sourceLabel,
        retrievedAt: followers.retrievedAt,
        totalRecords: followers.totalRecords,
        invalidRecords: followers.invalidRecords + followerIndex.invalid,
        duplicateRecords: followers.duplicateRecords,
        completeness: followerStatus,
        warnings: followers.warnings,
      },
      following: {
        kind: "following",
        source: following.source,
        sourceLabel: following.sourceLabel,
        retrievedAt: following.retrievedAt,
        totalRecords: following.totalRecords,
        invalidRecords: following.invalidRecords + followingIndex.invalid,
        duplicateRecords: following.duplicateRecords,
        completeness: followingStatus,
        warnings: following.warnings,
      },
    },
    notFollowingBack,
    mutual,
    notFollowedBack,
    warnings,
  };
}
