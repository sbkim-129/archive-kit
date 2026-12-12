"use client";

import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { type ViewPresetFilter } from "@/lib/widgets/view-preset";
import { IMAGE_TEMPLATES, VIEW_TEMPLATE_LIST } from "../view-templates";
import { WidgetChromeFields } from "./fields";
import { ViewFilterFields } from "./ViewFilterFields";
import { scopedPairId } from "../PostListWidget";
import type { PostListTemplate, PostListConfig } from "../PostListWidget";
import { Field, Select, TextInput } from "@/components/tool";

export function PostListConfigForm({ config, data, onChange }: WidgetConfigFormProps<PostListConfig>) {
  const set = (patch: Partial<PostListConfig>) => onChange({ ...config, ...patch });
  const filter: ViewPresetFilter = config.filter ?? { sortOrder: "desc" };
  const templateId = config.template ?? "kindTabs";
  const pairId = scopedPairId(config, data.currentPairId);
  const onPairPage = Boolean(data.currentPairId);

  return (
    <div className="flex flex-col gap-5">
      <Field>
        어떤 글
        <Select
          value={config.pairScope ?? ""}
          // 범위를 바꾸면 예전 범위에서 고른 글 체크는 의미가 없어서 비운다(새 범위의 글이 자동으로 다 들어옴).
          onChange={(e) => set({ pairScope: e.target.value || undefined, filter: { sortOrder: filter.sortOrder } })}
        >
          <option value="">{onPairPage ? "이 페이지의 페어" : "모든 글"}</option>
          {onPairPage && <option value="all">모든 페어의 글</option>}
          {data.pairs.map((p) => (
            <option key={p.id} value={p.id}>
              페어 · {p.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field>
        모양
        <Select value={templateId} onChange={(e) => set({ template: e.target.value as PostListTemplate })}>
          <option value="kindTabs">기본 · 종류 탭 목록</option>
          {VIEW_TEMPLATE_LIST.map((t) => (
            <option key={t.id} value={t.id}>
              {t.group} · {t.label}
            </option>
          ))}
        </Select>
        {templateId === "kindTabs" && (
          <span className="text-xs text-[var(--tool-ink-subtle)]">
            방문자가 위쪽 탭을 눌러 종류별로 걸러 볼 수 있어요.
          </span>
        )}
      </Field>

      {templateId !== "kindTabs" && IMAGE_TEMPLATES.includes(templateId) && (
        <Field>
          이미지 맞춤 방식
          <Select
            value={config.imageFit ?? "cover"}
            onChange={(e) => set({ imageFit: e.target.value as "cover" | "contain" })}
          >
            <option value="cover">꽉 채우기</option>
            <option value="contain">전체 보이기</option>
          </Select>
        </Field>
      )}
      {templateId === "list" && (
        <Field>
          촘촘함
          <Select
            value={config.listDensity ?? "compact"}
            onChange={(e) => set({ listDensity: e.target.value as "compact" | "comfortable" })}
          >
            <option value="compact">촘촘하게(날짜·제목)</option>
            <option value="comfortable">넉넉하게(요약까지)</option>
          </Select>
        </Field>
      )}
      {templateId === "gallery" && (
        <Field>
          갤러리 배치
          <Select
            value={config.galleryLayout ?? "grid"}
            onChange={(e) => set({ galleryLayout: e.target.value as "grid" | "scroll" })}
          >
            <option value="grid">격자로 채우기</option>
            <option value="scroll">가로로 한 줄 스크롤</option>
          </Select>
        </Field>
      )}

      <Field>
        최대 개수
        <TextInput
          type="number"
          min={1}
          value={config.limit ?? ""}
          onChange={(e) => set({ limit: e.target.value ? Number(e.target.value) : undefined })}
          placeholder="전부"
        />
        <span className="text-xs text-[var(--tool-ink-subtle)]">예: 5로 두면 정렬 순서대로 앞의 5개만 보여요.</span>
      </Field>

      <ViewFilterFields
        filter={filter}
        pairs={data.pairs}
        posts={pairId ? data.posts.filter((p) => p.pairId === pairId) : data.posts}
        showPairFilter={!pairId}
        onChange={(patch) => set({ filter: { ...filter, ...patch } })}
      />

      <Field>
        맨 위 제목(선택)
        <TextInput
          value={config.title ?? ""}
          onChange={(e) => set({ title: e.target.value || undefined })}
          placeholder="예: 최근 기록"
        />
      </Field>
      <WidgetChromeFields value={config} onChange={(patch) => set(patch)} fields={["background"]} />
    </div>
  );
}
