"use client";

import { CODE_DEFAULT_SIZE } from "@/lib/widgets/catalog";
import type { WidgetConfigFormProps } from "@/lib/widgets/types";
import { codeBaseSize } from "../CodeWidget";
import type { CodeConfig } from "../CodeWidget";
import { Button, Checkbox, Field, TextArea } from "@/components/tool";

export function CodeConfigForm({ config, onChange, itemSize }: WidgetConfigFormProps<CodeConfig>) {
  const base = codeBaseSize(config);
  const current = itemSize ? { w: Math.round(itemSize.w), h: Math.round(itemSize.h) } : null;
  const percent = base && current ? Math.round((current.w / base.w) * 100) : null;

  return (
    <div className="flex flex-col gap-3">
      <Field>
        HTML 코드
        <TextArea
          value={config.html}
          onChange={(e) => onChange({ ...config, html: e.target.value })}
          rows={10}
          placeholder="여기에 HTML을 붙여넣으세요"
          className="font-mono text-xs"
        />
      </Field>

      <div className="flex flex-col gap-2 rounded-lg border border-[var(--tool-hairline)] bg-[var(--tool-surface-2)] p-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--tool-ink-muted)]">
          <Checkbox
            checked={Boolean(config.scaleToFit)}
            onChange={(e) => {
              if (!e.target.checked) {
                onChange({ ...config, scaleToFit: false });
                return;
              }
              // 켜는 순간의 위젯 크기를 기준으로 삼는다 — 지금 모습 그대로에서 시작해 크기만 바꾸면 비율대로 커지고 작아진다.
              const size = current ?? {
                w: config.baseWidth ?? CODE_DEFAULT_SIZE.w,
                h: config.baseHeight ?? CODE_DEFAULT_SIZE.h,
              };
              onChange({ ...config, scaleToFit: true, baseWidth: size.w, baseHeight: size.h });
            }}
          />
          크기에 맞춰 내용도 같이 확대·축소
        </label>
        {base ? (
          <>
            <p className="text-xs leading-relaxed text-[var(--tool-ink-subtle)]">
              기준 {base.w}×{base.h}px로 그린 모습을 그림처럼 키우고 줄여요
              {percent !== null && percent !== 100 ? ` (지금 ${percent}%)` : ""}. 크기를 바꿀 때 비율이 자동으로
              유지돼요.
            </p>
            {current && (current.w !== base.w || current.h !== base.h) && (
              <Button onClick={() => onChange({ ...config, baseWidth: current.w, baseHeight: current.h })} size="sm">
                지금 크기를 새 기준으로(100%로 되돌리기)
              </Button>
            )}
          </>
        ) : (
          <p className="text-xs leading-relaxed text-[var(--tool-ink-subtle)]">
            켜면 지금 크기를 기준으로 삼아, 위젯을 늘리거나 줄일 때 글자·장식이 같은 비율로 커지고 작아져요.
          </p>
        )}
      </div>

      <p className="text-xs leading-relaxed text-[var(--tool-ink-subtle)]">
        스크립트는 완전히 막혀요. 이미지는 https로 시작하는 링크(예: 구글 드라이브 사진 링크)로 넣으면 보여요.
        웹폰트(구글 폰트 등)도 불러올 수 있어요.
      </p>
    </div>
  );
}
