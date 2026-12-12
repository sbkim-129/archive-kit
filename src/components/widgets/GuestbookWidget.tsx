"use client";

import { useEffect, useRef, useState } from "react";
import type { WidgetRenderProps } from "@/lib/widgets/types";
import type { GuestbookEntry } from "@/lib/guestbook/types";
import { GuestbookHoneypot, GuestbookNotice } from "@/components/site/GuestbookFormExtras";
import { WidgetLabel, widgetCardClassName, widgetCardStyle, type WidgetChromeConfig } from "./shared";
import { CoverImg, type WidgetImageConfig } from "./image-display";

export interface GuestbookConfig extends WidgetImageConfig, WidgetChromeConfig {
  /** 위젯 안에 몇 개까지 보여줄지. 비우면 전체. */
  limit?: number;
}

function fmt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export function GuestbookRender({ config, data }: WidgetRenderProps<GuestbookConfig>) {
  const [entries, setEntries] = useState<GuestbookEntry[] | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/guestbook")
      .then((res) => res.json())
      .then((body) => setEntries(body.entries ?? []))
      .catch(() => setEntries([]));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/guestbook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, message, website: honeypotRef.current?.value ?? "" }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "남기지 못했어요.");
      return;
    }
    const body = await res.json();
    setEntries((prev) => [body.entry, ...(prev ?? [])]);
    setName("");
    setMessage("");
  }

  async function handleDelete(id: string) {
    await fetch(`/api/guestbook?id=${id}`, { method: "DELETE" });
    setEntries((prev) => (prev ?? []).filter((e) => e.id !== id));
  }

  const shown = config.limit ? (entries ?? []).slice(0, config.limit) : (entries ?? []);

  return (
    <div
      className={widgetCardClassName("flex h-full w-full flex-col gap-3 overflow-hidden border p-3.5", config)}
      style={widgetCardStyle(config)}
    >
      <CoverImg path={config.imagePath ?? null} config={config} className="h-14 w-full shrink-0 rounded-sm" />
      <WidgetLabel config={config}>방명록</WidgetLabel>

      <form onSubmit={handleSubmit} className="relative flex flex-col gap-1.5">
        <GuestbookHoneypot inputRef={honeypotRef} />
        <div className="flex gap-1.5">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름"
            maxLength={20}
            className="h-7 w-16 rounded-sm border px-1.5 text-[11px]"
            style={{ borderColor: "var(--pa-line)", color: "var(--pa-ink)" }}
          />
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="한마디 남기기"
            maxLength={300}
            className="h-7 min-w-0 flex-grow rounded-sm border px-1.5 text-[11px]"
            style={{ borderColor: "var(--pa-line)", color: "var(--pa-ink)" }}
          />
          <button
            type="submit"
            disabled={submitting || !name || !message}
            className="h-7 rounded-sm px-2 text-[11px] disabled:opacity-50"
            style={{ backgroundColor: "var(--pa-accent-filled)", color: "var(--pa-button-ink, #fff)" }}
          >
            남기기
          </button>
        </div>
        {error && <p className="text-[10px] text-red-500">{error}</p>}
        <GuestbookNotice />
      </form>

      <div className="no-scrollbar flex flex-grow flex-col gap-2 overflow-y-auto">
        {entries === null && (
          <p className="text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
            불러오는 중...
          </p>
        )}
        {entries !== null && shown.length === 0 && (
          <p className="text-[11px]" style={{ color: "var(--pa-ink-faint)" }}>
            아직 방명록이 없어요.
          </p>
        )}
        {shown.map((entry) => (
          <div key={entry.id} className="border-b pb-1.5 text-[11px]" style={{ borderColor: "var(--pa-line)" }}>
            <div className="flex items-baseline gap-1.5">
              <span style={{ color: "var(--pa-ink)" }}>{entry.name}</span>
              <span style={{ color: "var(--pa-ink-faint)" }}>{fmt(entry.createdAt)}</span>
              {data.admin && (
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  className="ml-auto text-[10px] hover:text-red-500"
                  style={{ color: "var(--pa-ink-faint)" }}
                >
                  삭제
                </button>
              )}
            </div>
            <div style={{ color: "var(--pa-ink-muted)" }}>{entry.message}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
