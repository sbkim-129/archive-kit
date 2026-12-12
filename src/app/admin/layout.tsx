import { ToolRoot } from "@/components/tool";

/**
 * 도구 UI(관리자)는 테마와 무관하게 DESIGN.md의 다크 시스템으로 고정한다. (DEV-SPEC 6장)
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <ToolRoot className="min-h-screen">{children}</ToolRoot>;
}
