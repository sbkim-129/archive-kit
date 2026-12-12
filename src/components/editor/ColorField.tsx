"use client";

import { TextInput } from "@/components/tool";

export function ColorField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string | undefined;
  placeholder: string;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-sm text-[var(--tool-ink-muted)]">{label}</span>
      <input
        type="color"
        value={value ?? placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-7 shrink-0 cursor-pointer rounded border border-[var(--tool-hairline-strong,#34343a)] bg-transparent p-0"
      />
      <TextInput
        type="text"
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="flex-grow px-3 font-mono text-[13px]"
      />
    </div>
  );
}
