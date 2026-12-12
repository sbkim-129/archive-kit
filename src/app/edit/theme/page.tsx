import { readSiteIndex } from "@/lib/site-index";
import { readLayoutDocument } from "@/lib/decor";
import { requireAdminPage } from "@/lib/auth/guard";
import { buildThemeSources } from "@/lib/layout/theme-sources";
import { ThemeEditor, type ScopeTab } from "@/components/editor/ThemeEditorScreen";

export default async function HomeThemeEditPage() {
  await requireAdminPage();

  const [homeLayout, index] = await Promise.all([readLayoutDocument("home", ""), readSiteIndex()]);
  const themeSources = buildThemeSources(index, { scope: "home", targetId: "" });

  const scopeTabs: ScopeTab[] = [{ label: "홈", active: true }];

  return (
    <ThemeEditor
      scope="home"
      targetId=""
      scopeTabs={scopeTabs}
      fullDoc={homeLayout}
      saveName="홈"
      themeSources={themeSources}
      introText={
        <>
          여기서 정한 값은 <strong className="text-[var(--tool-ink)]">홈 화면에만</strong> 적용돼요. 페어는 홈과 따로
          테마를 가져요(따로 정하지 않으면 미니멀 기본값). 글은 프리셋을 따로 고르지 않으면 자기가 속한 페어의 테마를 따라가요.
        </>
      }
      backHref="/edit"
    />
  );
}
