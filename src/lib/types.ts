/**
 * Shared data model for EasyCheck.
 *
 * The comparison engine only ever consumes these structures. Data sources
 * (file imports, manual paste, future providers) are responsible for producing
 * a ParsedDataset and nothing else, so a new source can be added without
 * touching the engine or the UI.
 */

export type DatasetKind = "followers" | "following";

export type DataSourceKind =
  | "json-export"
  | "html-export"
  | "manual"
  | "mixed"
  | "public-provider";

export type CompletenessStatus =
  | "complete"
  | "partial"
  | "incomplete"
  | "failed";

export type RelationshipStatus =
  | "mutual"
  | "not_following_back"
  | "not_followed_back";

/** A single normalised account, ready for display. */
export interface Account {
  /** Username as it appeared in the source, without a leading @. */
  username: string;
  /** Case-insensitive comparison key. */
  key: string;
}

export interface AccountResult extends Account {
  status: RelationshipStatus;
}

/** One imported or retrieved follower/following dataset. */
export interface ParsedDataset {
  kind: DatasetKind;
  /** Display usernames, deduplicated by comparison key. */
  usernames: string[];
  source: DataSourceKind;
  sourceLabel: string;
  /** ISO timestamp of import/retrieval. */
  retrievedAt: string;
  /** Records found in the source, before dedupe. */
  totalRecords: number;
  /** Records that did not contain a usable username. */
  invalidRecords: number;
  /** Records dropped because the username was already present. */
  duplicateRecords: number;
  warnings: string[];
}

/** Lightweight dataset metadata retained with a saved comparison. */
export interface DatasetMeta {
  kind: DatasetKind;
  source: DataSourceKind;
  sourceLabel: string;
  retrievedAt: string;
  totalRecords: number;
  invalidRecords: number;
  duplicateRecords: number;
  completeness: CompletenessStatus;
  warnings: string[];
}

export interface ComparisonStats {
  followers: number;
  following: number;
  mutual: number;
  notFollowingBack: number;
  notFollowedBack: number;
}

export interface ComparisonResult {
  id: string;
  /** Lowercase profile handle, or "" when the user did not supply one. */
  profile: string;
  /** Display handle, or "Your account". */
  displayProfile: string;
  createdAt: string;
  stats: ComparisonStats;
  /** Overall completeness of the comparison, not of a single list. */
  status: CompletenessStatus;
  datasets: {
    followers: DatasetMeta;
    following: DatasetMeta;
  };
  notFollowingBack: AccountResult[];
  mutual: AccountResult[];
  notFollowedBack: AccountResult[];
  warnings: string[];
}

/** Differences between two saved comparisons of the same profile. */
export interface SnapshotDiff {
  newlyFollowed: Account[];
  followedBack: Account[];
  stoppedFollowingYou: Account[];
  removedFromFollowing: Account[];
}

export interface ImportedFile {
  id: string;
  name: string;
  size: number;
  kind: DatasetKind | "unknown";
  /** How the kind was decided, for transparency in the UI. */
  detectedBy: "filename" | "content" | "manual" | "none";
  source: DataSourceKind;
  usernames: string[];
  totalRecords: number;
  invalidRecords: number;
  warnings: string[];
  error?: string;
}
