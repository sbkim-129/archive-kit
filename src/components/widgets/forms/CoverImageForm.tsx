import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { LinkField, PairSelectField } from "./fields";
import { ImageDisplayFields } from "./ImageFields";
import type { CoverImageConfig } from "../CoverImageWidget";
import { Hint } from "@/components/tool";

export function CoverImageConfigForm({ config, data, onChange }: WidgetConfigFormProps<CoverImageConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <Hint>
        비우면 이 위젯이 놓인 페어 또는 글의 노션 페이지 커버를 그대로 보여줘요. 안 보이게 하려면 이 위젯을 지우면 돼요.
      </Hint>
      <PairSelectField
        pairs={data.pairs}
        value={config.pairId ?? ""}
        emptyLabel="이 페이지의 커버 따름"
        onChange={(pairId) => onChange({ ...config, pairId: pairId || undefined, postId: undefined })}
      />
      <ImageDisplayFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <LinkField value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
    </div>
  );
}
