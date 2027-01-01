import { unstable_cache } from "next/cache";
import { db } from "./db";
import { SETTINGS_TAG } from "./config";

export type AppSettings = {
  announcement: string;
  orderingEnabled: boolean;
  upiId: string;
};

async function loadSettings(): Promise<AppSettings> {
  const rows = await db.setting.findMany({ select: { key: true, value: true } });
  const values = new Map(rows.map((row) => [row.key, row.value]));
  return {
    announcement: values.get("announcement") ?? "",
    orderingEnabled: (values.get("ordering_enabled") ?? "true") === "true",
    upiId: values.get("upi_id") ?? "",
  };
}

export const getSettings = unstable_cache(loadSettings, ["app-settings:v1"], {
  tags: [SETTINGS_TAG],
  revalidate: 300,
});
