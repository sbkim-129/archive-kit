import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import type { YouTubeEmbedConfig } from "../YouTubeEmbedWidget";
import { Field, TextInput } from "@/components/tool";

export function YouTubeEmbedConfigForm({ config, onChange }: WidgetConfigFormProps<YouTubeEmbedConfig>) {
  return (
    <Field>
      유튜브 주소
      <TextInput
        value={config.url ?? ""}
        onChange={(e) => onChange({ ...config, url: e.target.value })}
        placeholder="https://www.youtube.com/watch?v=..."
      />
    </Field>
  );
}
