import type { WidgetRenderProps } from "@/lib/widgets/types";

export interface DividerConfig {
  style?: "solid" | "dashed" | "dotted";
  /** 안 고르면 테마 선 색(--pa-line)을 따라간다. */
  color?: string;
  thickness?: number;
}

export function DividerRender({ config }: WidgetRenderProps<DividerConfig>) {
  return (
    <div className="flex h-full w-full items-center px-1">
      <div
        className="w-full"
        style={{
          borderTopWidth: config.thickness ?? 1,
          borderTopStyle: config.style ?? "solid",
          borderTopColor: config.color || "var(--pa-line)",
        }}
      />
    </div>
  );
}
