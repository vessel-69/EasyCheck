import type { ParsedDataset } from "./types";

/**
 * Sample data for trying the interface without an export.
 * Clearly labelled as sample data in the UI.
 */

const DEMO_FOLLOWERS = [
  "alice.makes",
  "bob.travels",
  "charlie.codes",
  "diana.creates",
  "emma.writes",
  "franklin.photo",
  "grace.notes",
  "hugo.builds",
  "iris.paints",
  "jack.runs",
  "kira.reads",
  "leo.cooks",
  "mia.designs",
  "nina.gardens",
  "omar.music",
  "priya.films",
  "quinn.cycles",
  "rosa.sings",
  "sam.skates",
  "tara.teaches",
  "umar.hikes",
  "vera.climbs",
  "will.codes",
  "yara.draws",
];

const DEMO_FOLLOWING = [
  "alice.makes",
  "bob.travels",
  "charlie.codes",
  "diana.creates",
  "emma.writes",
  "franklin.photo",
  "grace.notes",
  "hugo.builds",
  "iris.paints",
  "jack.runs",
  "kira.reads",
  "leo.cooks",
  "mia.designs",
  "nina.gardens",
  "omar.music",
  "priya.films",
  "quinn.cycles",
  "rosa.sings",
  "sam.skates",
  "tara.teaches",
  "alex.ventures",
  "bella.beats",
  "carlos.grill",
  "dev.delivers",
  "elena.styles",
  "felix.flies",
  "gia.grows",
  "harry.hoops",
  "ines.ink",
  "jon.jogs",
];

function dataset(kind: "followers" | "following", usernames: string[]): ParsedDataset {
  return {
    kind,
    usernames,
    source: "manual",
    sourceLabel: "Sample data",
    retrievedAt: new Date().toISOString(),
    totalRecords: usernames.length,
    invalidRecords: 0,
    duplicateRecords: 0,
    warnings: [],
  };
}

export function createDemoDatasets(): {
  followers: ParsedDataset;
  following: ParsedDataset;
} {
  return {
    followers: dataset("followers", [...DEMO_FOLLOWERS]),
    following: dataset("following", [...DEMO_FOLLOWING]),
  };
}
