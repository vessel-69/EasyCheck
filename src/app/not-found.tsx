import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist. Your local history is unaffected.",
};

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight">This page doesn&apos;t exist.</h1>
      <p className="mt-3 text-sm text-muted">
        The link may be old, or the page may have moved. Your local history is unaffected.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="btn-primary">
          Back home
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
        <Link href="/check" className="btn-secondary">
          Start a check
        </Link>
      </div>
    </div>
  );
}
