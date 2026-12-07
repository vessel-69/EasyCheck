import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckClient } from "@/components/check-client";

export const metadata: Metadata = {
  title: "Check followers",
  description:
    "Import your Instagram followers and following export and compare them locally. Find accounts that don't follow you back.",
};

export default function CheckPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6">
          <div className="h-4 w-24 animate-pulse rounded bg-surface-2" />
          <div className="mt-4 h-12 w-2/3 animate-pulse rounded bg-surface-2" />
          <div className="mt-8 h-40 animate-pulse rounded-2xl bg-surface-2" />
        </div>
      }
    >
      <CheckClient />
    </Suspense>
  );
}
