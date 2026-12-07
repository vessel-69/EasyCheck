import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, ShieldIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Offline",
  description: "EasyCheck is offline. Saved results remain available on this device.",
};

export default function OfflinePage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
        <ShieldIcon className="h-6 w-6" />
      </span>
      <h1 className="mt-5 font-display text-4xl tracking-tight">You&apos;re offline.</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        The EasyCheck shell is cached, but this page needs a connection the first time.
        Your saved comparisons stay on this device and will be here when you reconnect.
      </p>
      <Link href="/history" className="btn-primary mt-6">
        Open local history
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </div>
  );
}
