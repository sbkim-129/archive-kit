import { requireAdminPage } from "@/lib/auth/guard";
import { readSiteSettings } from "@/lib/decor";
import { SiteSettingsManager } from "./SiteSettingsManager";

export default async function SiteSettingsPage() {
  await requireAdminPage();

  const settings = await readSiteSettings();
  return <SiteSettingsManager initialSettings={settings} />;
}
