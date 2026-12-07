import Link from "next/link";
import { AccountAvatar } from "@/components/account-avatar";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileIcon,
  HistoryIcon,
  ListIcon,
  ShieldIcon,
  SparkIcon,
  UploadIcon,
  UsersIcon,
  XIcon,
} from "@/components/icons";
import { ProfileChecker } from "@/components/profile-checker";

const FEATURES = [
  {
    icon: UsersIcon,
    title: "Exact set comparison",
    body: "Following minus followers. Real usernames, not follower-count estimates or guesses.",
  },
  {
    icon: AlertIcon,
    title: "Completeness, stated plainly",
    body: "Every result is labelled complete, partial, or incomplete. Missing data is never presented as a finding.",
  },
  {
    icon: HistoryIcon,
    title: "Snapshots over time",
    body: "Keep comparisons on your device and see who you followed, who followed back, and who left.",
  },
  {
    icon: DownloadIcon,
    title: "Take your results with you",
    body: "Export any category as CSV, TXT, or structured JSON. No lock-in, no watermark.",
  },
  {
    icon: ShieldIcon,
    title: "Private by default",
    body: "Files are parsed and compared in your browser. No upload, no password, no analytics.",
  },
  {
    icon: SparkIcon,
    title: "Installable everywhere",
    body: "A responsive PWA for desktop and mobile, with saved results available offline.",
  },
];

const FAQ = [
  {
    question: "Is EasyCheck affiliated with Instagram or Meta?",
    answer:
      "No. EasyCheck is an independent tool. It uses the data export Instagram provides to you, under your control.",
  },
  {
    question: "Do I have to give EasyCheck my Instagram password?",
    answer:
      "Never. EasyCheck has no password form, no session-cookie collection, and no login automation. You download your own export from Instagram and import the files.",
  },
  {
    question: "Why can't I just paste a public profile link and get the full list?",
    answer:
      "Meta's official Instagram APIs expose follower and following counts, not the complete username lists, and Instagram restricts unauthorized automated collection. Rather than fake a result, EasyCheck explains the limit and uses your own export, the reliable and compliant source.",
  },
  {
    question: "Which files do I need from the export?",
    answer:
      "From the followers_and_following folder: followers_1.json (plus followers_2.json and so on if your export is paged) and following.json. HTML versions work too. EasyCheck detects each file automatically and merges pages.",
  },
  {
    question: "Does EasyCheck unfollow anyone?",
    answer:
      "No. It only reads and compares. Every action on Instagram is yours to take manually.",
  },
  {
    question: "How accurate is the comparison?",
    answer:
      "Set comparison is exact when both datasets are complete: case-insensitive, de-duplicated, and deterministic. If a record can't be read, the result is marked partial and the unreadable count is shown.",
  },
  {
    question: "Where is my history stored?",
    answer:
      "In this browser's IndexedDB, on this device. You can delete one comparison or everything from Settings. Clearing browser data may also remove it.",
  },
  {
    question: "Does it work for private accounts?",
    answer:
      "Yes, for your own account. Your official data export includes your followers and following, so the comparison works without making the account public.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.08fr_0.92fr] lg:pb-24">
          <div className="animate-fade-up">
            <p className="chip">
              <ShieldIcon className="h-3.5 w-3.5 text-accent-ink" />
              Local-first · No Instagram login
            </p>

            <h1 className="mt-5 font-display text-[44px] leading-[0.98] tracking-tight sm:text-6xl lg:text-[68px]">
              Know who{" "}
              <em className="italic text-accent-ink">follows you back.</em>
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
              EasyCheck compares the followers and following lists from your own
              Instagram export and shows exactly who doesn&apos;t follow back. Simple,
              accurate, and processed entirely on your device.
            </p>

            <ProfileChecker />

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon className="h-3.5 w-3.5 text-accent-ink" /> 100% on-device
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon className="h-3.5 w-3.5 text-accent-ink" /> No password
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon className="h-3.5 w-3.5 text-accent-ink" /> Free core tool
              </span>
            </div>

            <p className="mt-6 text-sm text-muted">
              Already have your export?{" "}
              <Link href="/check" className="font-medium text-accent-ink underline underline-offset-4">
                Analyze my account
              </Link>
            </p>
          </div>

          <div className="animate-fade-up lg:justify-self-end" style={{ animationDelay: "120ms" }}>
            <div aria-hidden="true" className="relative mx-auto w-full max-w-sm lg:max-w-[400px]">
              <div className="absolute -inset-8 rounded-[3rem] bg-accent/10 blur-3xl" />
              <div className="card relative -rotate-1 p-5 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.4)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <AccountAvatar username="yourhandle" size="sm" />
                    <div>
                      <p className="text-sm font-semibold">@yourhandle</p>
                      <p className="text-[11px] text-muted">Checked just now</p>
                    </div>
                  </div>
                  <span className="badge bg-accent-soft text-accent-ink">Complete</span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-surface-2/70 p-2.5">
                    <p className="text-[10px] uppercase tracking-wide text-muted">Followers</p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">1,250</p>
                  </div>
                  <div className="rounded-xl bg-surface-2/70 p-2.5">
                    <p className="text-[10px] uppercase tracking-wide text-muted">Following</p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">850</p>
                  </div>
                  <div className="rounded-xl border border-accent/25 bg-accent-soft p-2.5">
                    <p className="text-[10px] uppercase tracking-wide text-accent-ink">No follow back</p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums text-accent-ink">120</p>
                  </div>
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Doesn&apos;t follow back
                  </p>
                  <ul className="mt-2 space-y-2">
                    {["alex.ventures", "bella.beats", "carlos.grill"].map((username) => (
                      <li key={username} className="flex items-center gap-2.5">
                        <AccountAvatar username={username} size="sm" />
                        <span className="truncate text-sm">{username}</span>
                        <span className="badge ml-auto bg-warning-soft text-warning">
                          No follow back
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-2 text-[11px] text-muted">
                  <ShieldIcon className="h-3 w-3" />
                  Compared locally · nothing uploaded
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="section-title mt-2">Three steps, no account.</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            The only thing you need is your own Instagram data export. EasyCheck does the
            rest in your browser.
          </p>
        </div>

        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: DownloadIcon,
              title: "Download your export",
              body: "Accounts Center, then Your information and permissions, then Download your information. Choose Followers and following, in JSON or HTML.",
            },
            {
              icon: UploadIcon,
              title: "Add both files",
              body: "Drop followers_1.json and following.json. EasyCheck detects each side, merges paged files, and removes duplicates.",
            },
            {
              icon: ListIcon,
              title: "Read the result",
              body: "Search, sort, copy, and export. Save the snapshot locally if you want to compare again later.",
            },
          ].map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="card p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-xs text-muted">0{index + 1}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="border-y border-line bg-surface/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="eyebrow">What you get</p>
            <h2 className="section-title mt-2">Everything for the comparison. Nothing extra.</h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="accuracy" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="eyebrow">Honest by design</p>
            <h2 className="section-title mt-2">An honest tool, by necessity.</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Instagram&apos;s official APIs return follower and following{" "}
              <em>counts</em>, not the complete username lists. Unauthorized scraping is
              restricted. So EasyCheck does not pretend that pasting a public profile URL
              is enough.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Instead, it uses the data Instagram already lets you download, and it tells
              you exactly what it could and couldn&apos;t read.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs">
              <a
                href="https://developers.facebook.com/docs/instagram-platform/"
                target="_blank"
                rel="noopener noreferrer"
                className="link inline-flex items-center gap-1 text-muted"
              >
                Instagram Platform docs
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
              <a
                href="https://developers.facebook.com/docs/graph-api/reference/ig-user/"
                target="_blank"
                rel="noopener noreferrer"
                className="link inline-flex items-center gap-1 text-muted"
              >
                IG User reference
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-accent-ink">
                <CheckIcon className="h-4 w-4" /> What it does
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {[
                  "Compares two imported lists exactly",
                  "Parses official JSON and HTML exports",
                  "Merges paged follower files",
                  "Keeps history on your device",
                  "Shows changes between snapshots",
                  "Exports CSV, TXT, and JSON",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-ink" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-muted">
                <XIcon className="h-4 w-4" /> What it won&apos;t do
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {[
                  "Guess who is missing from partial data",
                  "Call an incomplete list complete",
                  "Collect your Instagram password",
                  "Scrape public profiles",
                  "Unfollow anyone automatically",
                  "Read someone else's private account",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <XIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-line bg-surface-2/50 p-4 text-sm text-muted">
          <FileIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <p>
            The comparison engine is independent of the data source. If a reliable,
            compliant public-profile provider becomes available, it can feed the same
            engine without a rewrite or changes to the accuracy rules.
          </p>
        </div>
      </section>

      <section id="privacy" className="scroll-mt-24 border-y border-line bg-surface/40">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Privacy</p>
            <h2 className="section-title mt-2">Your lists stay yours.</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Your follower export can reveal a lot about you. EasyCheck keeps the whole
              pipeline on your device: reading, parsing, normalising, comparing, and
              saving history.
            </p>
            <Link href="/settings" className="btn-secondary mt-5">
              Manage your data
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              "Files never leave your browser",
              "No Instagram password or cookies",
              "No analytics or ad trackers",
              "History stored in IndexedDB",
              "Delete one check or all data",
              "Export your history as JSON",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3.5 text-sm">
                <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="mx-auto w-full max-w-3xl scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="text-center">
          <p className="eyebrow">FAQ</p>
          <h2 className="section-title mt-2">Questions, answered plainly.</h2>
        </div>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {FAQ.map((item) => (
            <details key={item.question} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                {item.question}
                <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 pr-6 text-sm leading-relaxed text-muted">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-8 text-center sm:p-12">
          <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative">
            <p className="eyebrow">Ready when you are</p>
            <h2 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">
              Compare. See the list. Keep it private.
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
              No sign-up, no upload, no password. Just your export and a clear answer.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/check" className="btn-primary">
                Start a check
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/history" className="btn-secondary">
                View history
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
