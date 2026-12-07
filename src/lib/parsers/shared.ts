import type { DatasetKind } from "../types";

/** Raw output of a single-file parser, before dedupe and dataset assembly. */
export interface ParseOutcome {
  /** Display usernames that passed normalisation. */
  usernames: string[];
  /** Records encountered in the source. */
  totalRecords: number;
  /** Records that did not contain a usable username. */
  invalidRecords: number;
  warnings: string[];
  /** Kind implied by the file's own structure (not its name). */
  kindHint: DatasetKind | null;
  /** Shape of the parsed document, used as a last-resort kind heuristic. */
  structure: "array" | "object" | "unknown";
}

export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ParseError";
  }
}

export function emptyOutcome(): ParseOutcome {
  return {
    usernames: [],
    totalRecords: 0,
    invalidRecords: 0,
    warnings: [],
    kindHint: null,
    structure: "unknown",
  };
}

export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function fileNameOnly(name: string): string {
  return name.split(/[\\/]/).pop() ?? name;
}
