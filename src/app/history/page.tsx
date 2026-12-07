import type { Metadata } from "next";
import { HistoryClient } from "@/components/history-client";

export const metadata: Metadata = {
  title: "History",
  description:
    "Review saved follower comparisons stored locally in this browser, and see what changed between snapshots.",
};

export default function HistoryPage() {
  return <HistoryClient />;
}
