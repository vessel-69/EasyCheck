import test from "node:test";
import assert from "node:assert/strict";

import { compareDatasets } from "../src/lib/engine.ts";
import { diffSnapshots } from "../src/lib/diff.ts";
import type { ParsedDataset } from "../src/lib/types.ts";

function dataset(kind: "followers" | "following", usernames: string[]): ParsedDataset {
  return {
    kind,
    usernames,
    source: "manual",
    sourceLabel: "test",
    retrievedAt: "2026-01-01T00:00:00.000Z",
    totalRecords: usernames.length,
    invalidRecords: 0,
    duplicateRecords: 0,
    warnings: [],
  };
}

function snapshot(
  id: string,
  followers: string[],
  following: string[],
  createdAt: string,
) {
  return compareDatasets({
    followers: dataset("followers", followers),
    following: dataset("following", following),
    profile: "example",
    id,
    now: new Date(createdAt),
  });
}

test("diff detects follows, follow-backs, unfollows and removals", () => {
  const previous = snapshot(
    "prev",
    ["alice", "bob", "carol"],
    ["alice", "bob", "dave", "erin"],
    "2026-01-01T00:00:00.000Z",
  );
  const current = snapshot(
    "curr",
    ["alice", "carol", "frank", "dave"],
    ["alice", "bob", "carol", "frank", "gina", "dave"],
    "2026-02-01T00:00:00.000Z",
  );

  const diff = diffSnapshots(previous, current);
  assert.deepEqual(diff.newlyFollowed.map((a) => a.username), ["carol", "frank", "gina"]);
  assert.deepEqual(diff.removedFromFollowing.map((a) => a.username), ["erin"]);
  assert.deepEqual(diff.followedBack.map((a) => a.username), ["dave"]);
  assert.deepEqual(diff.stoppedFollowingYou.map((a) => a.username), ["bob"]);
});

test("diff between different profiles is empty rather than misleading", () => {
  const first = snapshot("a", ["alice"], ["bob"], "2026-01-01T00:00:00.000Z");
  const second = compareDatasets({
    followers: dataset("followers", ["alice"]),
    following: dataset("following", ["bob"]),
    profile: "other",
    id: "b",
    now: new Date("2026-02-01T00:00:00.000Z"),
  });

  const diff = diffSnapshots(first, second);
  assert.deepEqual(diff.newlyFollowed, []);
  assert.deepEqual(diff.followedBack, []);
  assert.deepEqual(diff.stoppedFollowingYou, []);
  assert.deepEqual(diff.removedFromFollowing, []);
});
