import test from "node:test";
import assert from "node:assert/strict";

import { buildDataset, createManualFile, importFile } from "../src/lib/parsers/index.ts";
import { detectKind } from "../src/lib/parsers/detect.ts";
import { parseHtmlExport } from "../src/lib/parsers/html.ts";
import { parseJsonExport } from "../src/lib/parsers/json.ts";
import type { ImportedFile } from "../src/lib/types.ts";

function file(name: string, text: string) {
  return {
    name,
    size: text.length,
    text: async () => text,
  };
}

test("parses the Instagram followers JSON shape", () => {
  const json = JSON.stringify([
    {
      title: "",
      media_list_data: [],
      string_list_data: [
        { href: "https://www.instagram.com/alice", value: "alice", timestamp: 1 },
      ],
    },
    {
      title: "",
      media_list_data: [],
      string_list_data: [
        { href: "https://www.instagram.com/Bob", value: "Bob", timestamp: 2 },
      ],
    },
  ]);

  const outcome = parseJsonExport(json);
  assert.deepEqual(outcome.usernames, ["alice", "Bob"]);
  assert.equal(outcome.totalRecords, 2);
  assert.equal(outcome.kindHint, "followers");
});

test("parses the Instagram following JSON shape", () => {
  const json = JSON.stringify({
    relationships_following: [
      { string_list_data: [{ href: "https://www.instagram.com/carol", value: "carol" }] },
    ],
  });

  const outcome = parseJsonExport(json);
  assert.deepEqual(outcome.usernames, ["carol"]);
  assert.equal(outcome.kindHint, "following");
});

test("parses a plain array of usernames in JSON", () => {
  const outcome = parseJsonExport(JSON.stringify(["alice", "@bob", "carol"]));
  assert.deepEqual(outcome.usernames, ["alice", "bob", "carol"]);
  assert.equal(outcome.kindHint, "followers");
});

test("JSON parser reports unreadable files and empty exports", () => {
  assert.throws(() => parseJsonExport("{not json"), /not valid JSON/);
  assert.throws(() => parseJsonExport("{}"), /No follower or following records/);
});

test("parses Instagram HTML exports", () => {
  const html = `<!doctype html><html><head><title>Followers</title></head><body>
    <a href="https://www.instagram.com/alice/" target="_blank">alice</a>
    <a href='https://www.instagram.com/_u/bob'>bob</a>
    <a href="https://www.instagram.com/explore/">explore</a>
  </body></html>`;

  const outcome = parseHtmlExport(html);
  assert.deepEqual(outcome.usernames, ["alice", "bob"]);
  assert.equal(outcome.totalRecords, 3);
  assert.equal(outcome.invalidRecords, 1);
  assert.equal(outcome.kindHint, "followers");
});

test("HTML parser detects a following export title", () => {
  const html = `<html><head><title>Following</title></head><body>
    <a href="https://www.instagram.com/carol">carol</a></body></html>`;
  const outcome = parseHtmlExport(html);
  assert.equal(outcome.kindHint, "following");
});

test("HTML parser rejects files without profile links", () => {
  assert.throws(() => parseHtmlExport("<html><body>nothing</body></html>"), /No Instagram profile links/);
});

test("manual lists accept commas, newlines and URLs", () => {
  const manual = createManualFile(
    "followers",
    "alice, @bob\nhttps://instagram.com/carol\nbad/handle",
  );
  assert.deepEqual(manual.usernames, ["alice", "bob", "carol"]);
  assert.equal(manual.invalidRecords, 1);
  assert.equal(manual.kind, "followers");
});

test("detection prefers filenames, then content", () => {
  assert.deepEqual(
    detectKind("following.json", {
      usernames: [],
      totalRecords: 0,
      invalidRecords: 0,
      warnings: [],
      kindHint: null,
      structure: "unknown",
    }),
    { kind: "following", detectedBy: "filename" },
  );
  assert.deepEqual(
    detectKind("followers_2.html", {
      usernames: ["a"],
      totalRecords: 1,
      invalidRecords: 0,
      warnings: [],
      kindHint: "followers",
      structure: "object",
    }),
    { kind: "followers", detectedBy: "filename" },
  );
  assert.deepEqual(
    detectKind("export.json", {
      usernames: ["a"],
      totalRecords: 1,
      invalidRecords: 0,
      warnings: [],
      kindHint: "following",
      structure: "object",
    }),
    { kind: "following", detectedBy: "content" },
  );
  assert.deepEqual(
    detectKind("unknown.bin", {
      usernames: [],
      totalRecords: 0,
      invalidRecords: 0,
      warnings: [],
      kindHint: null,
      structure: "unknown",
    }),
    { kind: "unknown", detectedBy: "none" },
  );
});

test("importFile parses and labels a JSON file", async () => {
  const text = JSON.stringify({
    relationships_following: [
      { string_list_data: [{ value: "alice" }] },
      { string_list_data: [{ value: "bob" }] },
    ],
  });
  const imported = await importFile(file("following.json", text));
  assert.equal(imported.kind, "following");
  assert.equal(imported.detectedBy, "filename");
  assert.equal(imported.source, "json-export");
  assert.deepEqual(imported.usernames, ["alice", "bob"]);
  assert.equal(imported.error, undefined);
});

test("importFile returns an error instead of throwing on bad input", async () => {
  const imported = await importFile(file("followers_1.json", "{oops"));
  assert.ok(imported.error?.includes("not valid JSON"));
  assert.equal(imported.kind, "unknown");
});

test("importFile tells the user to unzip an archive", async () => {
  const imported = await importFile(file("instagram-export.zip", "PK\u0003\u0004"));
  assert.ok(imported.error?.includes("Unzip it first"));
  assert.equal(imported.kind, "unknown");
});

test("paged exports merge into one deduplicated dataset", () => {
  const files: ImportedFile[] = [
    {
      id: "1",
      name: "followers_1.json",
      size: 1,
      kind: "followers",
      detectedBy: "filename",
      source: "json-export",
      usernames: ["alice", "bob"],
      totalRecords: 2,
      invalidRecords: 0,
      warnings: [],
    },
    {
      id: "2",
      name: "followers_2.json",
      size: 1,
      kind: "followers",
      detectedBy: "filename",
      source: "json-export",
      usernames: ["Alice", "carol"],
      totalRecords: 2,
      invalidRecords: 0,
      warnings: [],
    },
    {
      id: "3",
      name: "following.json",
      size: 1,
      kind: "following",
      detectedBy: "filename",
      source: "json-export",
      usernames: ["alice"],
      totalRecords: 1,
      invalidRecords: 0,
      warnings: [],
    },
  ];

  const followers = buildDataset("followers", files, "2026-01-01T00:00:00.000Z");
  assert.deepEqual(followers.usernames, ["alice", "bob", "carol"]);
  assert.equal(followers.duplicateRecords, 1);
  assert.equal(followers.totalRecords, 4);
  assert.equal(followers.source, "json-export");
  assert.ok(followers.sourceLabel.includes("followers_1.json"));
});

test("buildDataset ignores files assigned to the other side and errored files", () => {
  const files: ImportedFile[] = [
    {
      id: "1",
      name: "following.json",
      size: 1,
      kind: "following",
      detectedBy: "filename",
      source: "json-export",
      usernames: ["alice"],
      totalRecords: 1,
      invalidRecords: 0,
      warnings: [],
    },
    {
      id: "2",
      name: "broken.json",
      size: 1,
      kind: "followers",
      detectedBy: "filename",
      source: "json-export",
      usernames: [],
      totalRecords: 0,
      invalidRecords: 0,
      warnings: [],
      error: "broken",
    },
  ];

  const followers = buildDataset("followers", files);
  assert.deepEqual(followers.usernames, []);
  assert.equal(followers.totalRecords, 0);
});
