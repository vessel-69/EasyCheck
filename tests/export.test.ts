import test from "node:test";
import assert from "node:assert/strict";

import { compareDatasets } from "../src/lib/engine.ts";
import {
  exportFilename,
  toCsv,
  toJson,
  toTxt,
  accountsForScope,
} from "../src/lib/export.ts";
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

const result = compareDatasets({
  followers: dataset("followers", ["alice", "bob", "charlie"]),
  following: dataset("following", ["alice", "bob", "dave"]),
  profile: "example",
  id: "fixed",
  now: new Date("2026-03-04T12:00:00.000Z"),
});

test("scopes select the right accounts", () => {
  assert.deepEqual(
    accountsForScope(result, "notFollowingBack").map((a) => a.username),
    ["dave"],
  );
  assert.deepEqual(
    accountsForScope(result, "mutual").map((a) => a.username),
    ["alice", "bob"],
  );
  assert.deepEqual(
    accountsForScope(result, "notFollowedBack").map((a) => a.username),
    ["charlie"],
  );
  assert.equal(accountsForScope(result, "all").length, 4);
});

test("CSV export is spreadsheet-friendly", () => {
  const csv = toCsv(result, "notFollowingBack");
  assert.ok(csv.startsWith("\uFEFF"));
  const lines = csv.split("\r\n");
  assert.equal(lines[0], "\uFEFFusername,relationship,profile_url");
  assert.equal(lines[1], "dave,Doesn't follow back,https://www.instagram.com/dave");
  assert.equal(lines[2], "");
});

test("TXT export is a plain username list", () => {
  assert.equal(toTxt(result, "mutual"), "alice\nbob\n");
});

test("JSON export is structured and parseable", () => {
  const parsed = JSON.parse(toJson(result, "notFollowingBack"));
  assert.equal(parsed.app, "EasyCheck");
  assert.equal(parsed.scope, "notFollowingBack");
  assert.equal(parsed.comparison.profile, "example");
  assert.equal(parsed.accounts.length, 1);
  assert.equal(parsed.accounts[0].username, "dave");
  assert.equal(parsed.accounts[0].relationship, "not_following_back");
  assert.equal(parsed.accounts[0].profileUrl, "https://www.instagram.com/dave");
});

test("export filenames are safe and descriptive", () => {
  assert.equal(
    exportFilename(result, "notFollowingBack", "csv"),
    "easycheck_example_notFollowingBack_2026-03-04.csv",
  );
});
