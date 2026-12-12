import { notFound } from "next/navigation";
import { readSiteIndex } from "@/lib/site-index";
import { requireAdminPage } from "@/lib/auth/guard";
import { resolvePairId } from "@/lib/notion/id";
import { readLayoutDocument } from "@/lib/decor";
import { buildThemeSources } from "@/lib/layout/theme-sources";
import { ThemeEditor, type ScopeTab } from "@/components/editor/ThemeEditorScreen";

export default async function PairThemeEditPage({ params }: { params: Promise<{ pairId: string }> }) {
  await requireAdminPage();

  const { pairId: rawPairId } = await params;
  const index = await readSiteIndex();
  const pairId = index ? resolvePairId(index, rawPairId) : null;
  const pair = pairId ? index?.pairs[pairId] : null;
  if (!pairId || !pair) notFound();

  const pairLayout = await readLayoutDocument("pair", pairId);
  const themeSources = buildThemeSources(index, { scope: "pair", targetId: pairId });

  const scopeTabs: ScopeTab[] = [{ label: "홈", href: "/edit/theme" }, { label: `페어: ${pair.name}`, active: true }];

  return (
    <ThemeEditor
      scope="pair"
      targetId={pairId}
      scopeTabs={scopeTabs}
      fullDoc={pairLayout}
      saveName={`페어 - ${pair.name}`}
      themeSources={themeSources}
      introText={
        <>
          여기서 정한 값은 <strong className="text-[var(--tool-ink)]">이 페어에만</strong> 적용돼요. 홈과는 따로예요. 이 페어에 속한
          글은 프리셋을 따로 고르지 않으면 이 페어의 테마를 따라가요.
        </>
      }
      backHref={`/pairs/${pairId}/edit`}
    />
  );
}
