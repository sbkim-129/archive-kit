import { requireAdminPage } from "@/lib/auth/guard";
import { readIndexCached } from "@/lib/storage/index-cache";
import { SyncDashboard } from "./SyncDashboard";

export default async function AdminSyncPage() {
  await requireAdminPage();

  const index = await readIndexCached();
  return <SyncDashboard index={index} />;
}
