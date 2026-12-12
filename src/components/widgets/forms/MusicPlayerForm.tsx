"use client";

import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { WidgetChromeFields } from "./fields";
import { MusicPlaylistFields } from "./MusicPlaylistFields";
import type { MusicPlayerConfig } from "../MusicPlayerWidget";

export function MusicPlayerConfigForm({ config, onChange }: WidgetConfigFormProps<MusicPlayerConfig>) {
  return (
    <div className="flex flex-col gap-3">
      <MusicPlaylistFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} />
      <WidgetChromeFields value={config} onChange={(patch) => onChange({ ...config, ...patch })} fields={["background"]} />
    </div>
  );
}
