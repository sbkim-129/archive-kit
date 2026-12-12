import { deleteGuestbookRow, insertGuestbookRow, listGuestbookRows } from "@/lib/storage/guestbook-store";
import type { GuestbookEntry } from "./types";

export type { GuestbookEntry };

/**
 * 방명록 규칙(입력 다듬기·새 글 만들기). 저장은 lib/storage/guestbook-store.ts(Supabase guestbook 표)가 한다.
 */

const NAME_MAX = 20;
const MESSAGE_MAX = 300;

export async function readGuestbook(): Promise<GuestbookEntry[]> {
  return listGuestbookRows();
}

/** 방문자 입력을 다듬고 길이를 제한한다. 빈 값이면 null. */
export function sanitizeGuestbookInput(name: unknown, message: unknown): { name: string; message: string } | null {
  const cleanName = typeof name === "string" ? name.trim().slice(0, NAME_MAX) : "";
  const cleanMessage = typeof message === "string" ? message.trim().slice(0, MESSAGE_MAX) : "";
  if (!cleanName || !cleanMessage) return null;
  return { name: cleanName, message: cleanMessage };
}

export async function addGuestbookEntry(name: string, message: string): Promise<GuestbookEntry> {
  const entry: GuestbookEntry = {
    id: crypto.randomUUID(),
    name,
    message,
    createdAt: new Date().toISOString(),
  };
  await insertGuestbookRow(entry);
  return entry;
}

export async function removeGuestbookEntry(id: string): Promise<void> {
  await deleteGuestbookRow(id);
}
