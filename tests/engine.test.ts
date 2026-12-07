import test from "node:test";
import assert from "node:assert/strict";

import { compareDatasets, datasetCompleteness } from "../src/lib/engine.ts";
import type { ParsedDataset } from "../src/lib/types.ts";
import { normalizeUsername, parseProfileInput } from "../src/lib/username.ts";

function dataset(
  kind: "followers" | "following",
  usernames: string[],
  overrides: Partial<ParsedDataset> = {},
): ParsedDataset {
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
    ...overrides,
  };
}

test("usernames normalise case, @ prefixes and profile URLs", () => {
  assert.equal(normalizeUsername("Alice.Makes"), "alice.makes");
  assert.equal(normalizeUsername("@Alice.Makes"), "alice.makes");
  assert.equal(normalizeUsername("https://www.instagram.com/Alice.Makes/"), "alice.makes");
  assert.equal(normalizeUsername("instagram.com/alice?hl=en"), "alice");
  assert.equal(normalizeUsername("https://www.instagram.com/_u/alice"), "alice");
  assert.equal(normalizeUsername("  alice  "), "alice");
});

test("invalid, reserved and malformed handles are rejected", () => {
  assert.equal(normalizeUsername(""), null);
  assert.equal(normalizeUsername("not a username"), null);
  assert.equal(normalizeUsername("alice/bob"), null);
  assert.equal(normalizeUsername("https://www.instagram.com/explore/"), null);
  assert.equal(normalizeUsername("https://example.com/alice"), null);
  assert.equal(normalizeUsername(".alice"), null);
  assert.equal(normalizeUsername("alice."), null);
  assert.equal(normalizeUsername("a".repeat(31)), null);
  assert.equal(normalizeUsername("a".repeat(30)), "a".repeat(30));
});

test("profile input accepts URLs and bare handles but rejects other hosts", () => {
  assert.equal(parseProfileInput("https://instagram.com/Example_User/"), "example_user");
  assert.equal(parseProfileInput("@Example_User"), "example_user");
  assert.equal(parseProfileInput("https://youtube.com/@example"), null);
  assert.equal(parseProfileInput(""), null);
});

test("comparison matches the PRD example", () => {
  const result = compareDatasets({
    followers: dataset("followers", ["alice", "bob", "charlie", "david"]),
    following: dataset("following", ["alice", "bob", "emma", "frank", "david"]),
    profile: "https://instagram.com/example",
    now: new Date("2026-02-03T10:00:00.000Z"),
    id: "fixed",
  });

  assert.deepEqual(result.stats, {
    followers: 4,
    following: 5,
    mutual: 3,
    notFollowingBack: 2,
    notFollowedBack: 1,
  });
  assert.deepEqual(
    result.notFollowingBack.map((account) => account.username),
    ["emma", "frank"],
  );
  assert.deepEqual(
    result.notFollowedBack.map((account) => account.username),
    ["charlie"],
  );
  assert.deepEqual(
    result.mutual.map((account) => account.username),
    ["alice", "bob", "david"],
  );
  assert.equal(result.profile, "example");
  assert.equal(result.displayProfile, "example");
  assert.equal(result.status, "complete");
  assert.equal(result.createdAt, "2026-02-03T10:00:00.000Z");
});

test("comparison is case-insensitive and preserves first display spelling", () => {
  const result = compareDatasets({
    followers: dataset("followers", ["Alice", "BOB"]),
    following: dataset("following", ["alice", "bob", "ChArlie"]),
    id: "x",
    now: new Date("2026-01-01T00:00:00.000Z"),
  });

  assert.equal(result.stats.mutual, 2);
  assert.equal(result.stats.notFollowingBack, 1);
  assert.deepEqual(result.mutual.map((account) => account.username), ["alice", "bob"]);
  assert.deepEqual(
    result.notFollowingBack.map((account) => account.username),
    ["ChArlie"],
  );
});

test("duplicates and unusable records never inflate the sets", () => {
  const result = compareDatasets({
    followers: dataset("followers", ["alice", "alice", "ALICE", "not a handle"]),
    following: dataset("following", ["alice", "bob", "bob"]),
    id: "x",
    now: new Date("2026-01-01T00:00:00.000Z"),
  });

  assert.equal(result.stats.followers, 1);
  assert.equal(result.stats.following, 2);
  assert.equal(result.stats.mutual, 1);
  assert.equal(result.stats.notFollowingBack, 1);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.some((warning) => warning.includes("no usable username")));
});

test("identical inputs produce identical output", () => {
  const input = {
    followers: dataset("followers", ["zed", "alice", "bob"]),
    following: dataset("following", ["bob", "carol", "alice"]),
    id: "fixed",
    now: new Date("2026-01-01T00:00:00.000Z"),
  };
  const first = compareDatasets(input);
  const second = compareDatasets(input);
  assert.deepEqual(first, second);
});

test("results are sorted by lowercase username", () => {
  const result = compareDatasets({
    followers: dataset("followers", []),
    following: dataset("following", ["zed", "Alice", "bob", "carol"]),
    id: "x",
    now: new Date("2026-01-01T00:00:00.000Z"),
  });
  assert.deepEqual(
    result.notFollowingBack.map((account) => account.key),
    ["alice", "bob", "carol", "zed"],
  );
});

test("empty datasets are incomplete, never silently complete", () => {
  const result = compareDatasets({
    followers: dataset("followers", []),
    following: dataset("following", ["alice"]),
    id: "x",
    now: new Date("2026-01-01T00:00:00.000Z"),
  });
  assert.equal(result.status, "incomplete");
  assert.equal(result.stats.notFollowingBack, 1);
  assert.ok(result.warnings.some((warning) => warning.includes("followers list is empty")));
});

test("a dataset whose records were all unusable is failed", () => {
  const broken = dataset("followers", [], { totalRecords: 5, invalidRecords: 5 });
  assert.equal(datasetCompleteness(broken), "failed");
});

test("the engine rejects mismatched dataset labels", () => {
  assert.throws(
    () =>
      compareDatasets({
        followers: dataset("following", ["alice"]),
        following: dataset("following", ["alice"]),
      }),
    /not labelled as followers/,
  );
});

test("large datasets are compared without loss", () => {
  const followers = Array.from({ length: 20_000 }, (_, index) => `user_${index}`);
  const following = Array.from({ length: 20_000 }, (_, index) => `user_${index + 5_000}`);
  const result = compareDatasets({
    followers: dataset("followers", followers),
    following: dataset("following", following),
    id: "large",
    now: new Date("2026-01-01T00:00:00.000Z"),
  });

  assert.equal(result.stats.followers, 20_000);
  assert.equal(result.stats.following, 20_000);
  assert.equal(result.stats.mutual, 15_000);
  assert.equal(result.stats.notFollowingBack, 5_000);
  assert.equal(result.stats.notFollowedBack, 5_000);
});
