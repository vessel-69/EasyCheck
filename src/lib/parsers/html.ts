import { pluralize } from "../format";
import { parseUsername } from "../username";
import {
  emptyOutcome,
  ParseError,
  stripBom,
  type ParseOutcome,
} from "./shared";

/**
 * Parse an Instagram HTML export (followers_1.html / following.html).
 *
 * The export is a static page of profile links:
 *   <a href="https://www.instagram.com/alice/" target="_blank">alice</a>
 *
 * Anchors are read with a small scanner rather than the DOM so this parser
 * runs identically in the browser, in tests, and on the server.
 */

const ANCHOR_PATTERN = /<a\b[^>]*?href\s*=\s*("([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi;
const TITLE_PATTERN = /<title[^>]*>([\s\S]*?)<\/title>/i;

function textContent(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseHtmlExport(text: string): ParseOutcome {
  const source = stripBom(text);
  const outcome = emptyOutcome();
  outcome.structure = "object";

  const title = TITLE_PATTERN.exec(source)?.[1];
  if (title) {
    const clean = textContent(title).toLowerCase();
    if (/\bfollowing\b/.test(clean) && !/followers/.test(clean)) {
      outcome.kindHint = "following";
    } else if (/followers?/.test(clean)) {
      outcome.kindHint = "followers";
    }
  }

  ANCHOR_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = ANCHOR_PATTERN.exec(source)) !== null) {
    const href = match[2] ?? match[3] ?? "";
    const label = textContent(match[4] ?? "");

    if (!/instagram\.com/i.test(href)) continue;

    outcome.totalRecords += 1;

    let parsed = parseUsername(href);
    if (!parsed && label) parsed = parseUsername(label);

    if (!parsed) {
      outcome.invalidRecords += 1;
      continue;
    }

    outcome.usernames.push(parsed.display);
  }

  if (outcome.totalRecords === 0) {
    throw new ParseError(
      "No Instagram profile links were found in this HTML file. Open the followers_and_following folder of your export and choose followers_1.html or following.html.",
    );
  }

  if (outcome.invalidRecords > 0) {
    outcome.warnings.push(
      `${pluralize(outcome.invalidRecords, "link")} in this file did not point to a valid profile.`,
    );
  }

  return outcome;
}
