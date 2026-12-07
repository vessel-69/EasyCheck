/**
 * Vendors the Lucide icon set from its CDN into src/components/icons.tsx.
 *
 * We fetch the official SVGs from jsDelivr once and inline them as React
 * components, so the app ships the icons locally. That keeps the offline PWA
 * working and avoids third-party requests at runtime, which the privacy copy
 * promises. Lucide is ISC licensed.
 *
 * Run with: npm run icons:lucide
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CDN = "https://cdn.jsdelivr.net/npm/lucide-static@latest/icons";

/** Export name -> Lucide icon name. */
const ICONS = {
  SunIcon: "sun",
  MoonIcon: "moon",
  MonitorIcon: "monitor",
  UploadIcon: "upload",
  SearchIcon: "search",
  DownloadIcon: "download",
  CopyIcon: "copy",
  CheckIcon: "check",
  ExternalLinkIcon: "external-link",
  TrashIcon: "trash-2",
  HistoryIcon: "history",
  ShieldIcon: "shield-check",
  ArrowRightIcon: "arrow-right",
  XIcon: "x",
  ChevronDownIcon: "chevron-down",
  InfoIcon: "info",
  AlertIcon: "triangle-alert",
  SparkIcon: "sparkles",
  MenuIcon: "menu",
  InstagramIcon: "instagram",
  ListIcon: "list",
  UsersIcon: "users",
};

/** FileIcon renders one of three file glyphs. */
const FILE_ICONS = {
  json: "file-json",
  html: "file-code",
  text: "file-text",
};

function toCamel(match, first, second) {
  return `${first}${second[0].toUpperCase()}${second.slice(1)}=`;
}

function toJsxAttrs(attrs) {
  return attrs
    .replace(/\s+/g, " ")
    .replace(/([a-z]+)-([a-z]+)=/g, toCamel)
    .trim();
}

function elementsFromSvg(source, name) {
  const body = source
    .replace(/<!--[\s\S]*?-->/g, "")
    .match(/<svg[^>]*>([\s\S]*?)<\/svg>/)?.[1];
  if (!body) throw new Error(`Could not parse ${name}`);
  const elements = [];
  const pattern = /<(circle|ellipse|line|path|polygon|polyline|rect)\b([^>]*?)\/>/g;
  let match;
  while ((match = pattern.exec(body))) {
    const attrs = toJsxAttrs(match[2]);
    elements.push(`      <${match[1]}${attrs ? ` ${attrs}` : ""} />`);
  }
  if (elements.length === 0) throw new Error(`No shapes found in ${name}`);
  return elements.join("\n");
}

function component(exportName, name, markup) {
  return `export function ${exportName}(props: IconProps) {
  return (
    <svg {...base(props)}>
${markup}
    </svg>
  );
}`;
}

const responses = await Promise.all(
  [...new Set([...Object.values(ICONS), ...Object.values(FILE_ICONS)])].map(
    async (name) => {
      const response = await fetch(`${CDN}/${name}.svg`);
      if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
      return [name, elementsFromSvg(await response.text(), name)];
    },
  ),
);
const markup = Object.fromEntries(responses);

const blocks = Object.entries(ICONS).map(([exportName, name]) =>
  component(exportName, name, markup[name]),
);

const fileMarkup = (name) =>
  markup[name]
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");

const fileBlocks = `export function FileIcon({
  type = "json",
  ...props
}: IconProps & { type?: "json" | "html" | "text" }) {
  if (type === "html") {
    return (
      <svg {...base(props)}>
${fileMarkup(FILE_ICONS.html)}
      </svg>
    );
  }
  if (type === "text") {
    return (
      <svg {...base(props)}>
${fileMarkup(FILE_ICONS.text)}
      </svg>
    );
  }
  return (
    <svg {...base(props)}>
${fileMarkup(FILE_ICONS.json)}
    </svg>
  );
}`;

const output = `import type { SVGProps } from "react";

/**
 * Icon set vendored from Lucide (https://lucide.dev, ISC licence) and stored
 * locally so the app makes no third-party icon requests at runtime.
 * Regenerate with: npm run icons:lucide
 */

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path
        d="M9.5 16.5l4.2 4.2L22.8 11"
        fill="none"
        stroke="var(--accent-contrast)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

${fileBlocks}

${blocks.join("\n\n")}
`;

writeFileSync(join(root, "src", "components", "icons.tsx"), output);
console.log(`Vendored ${Object.keys(ICONS).length + 3} icons into src/components/icons.tsx`);
