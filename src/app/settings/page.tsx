import type { Metadata } from "next";
import { SettingsClient } from "@/components/settings-client";

export const metadata: Metadata = {
  title: "Settings & data",
  description:
    "Manage EasyCheck preferences, export or delete local comparison history, and review the privacy model.",
};

export default function SettingsPage() {
  return <SettingsClient />;
}
