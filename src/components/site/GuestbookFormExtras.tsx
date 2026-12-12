import type { RefObject } from "react";

/**
 * 방명록 입력 폼에 같이 붙는 것들 — 메뉴바 방명록과 방명록 위젯이 같이 쓴다.
 * - 함정 칸: 사람 눈에는 안 보이는 칸. 자동 글쓰기 프로그램은 칸을 다 채우는 경우가 많아서, 여기에 뭔가 들어오면
 *   서버가 저장하지 않고 조용히 넘긴다(api/guestbook).
 * - 안내 문구: 남긴 글이 공개된다는 것과 지우는 방법.
 */
export function GuestbookHoneypot({ inputRef }: { inputRef: RefObject<HTMLInputElement | null> }) {
  return (
    <input
      ref={inputRef}
      name="website"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden
      className="pointer-events-none absolute -left-[9999px] h-px w-px opacity-0"
    />
  );
}

export function GuestbookNotice() {
  return (
    <p className="m-0 text-[10px] leading-snug" style={{ color: "var(--pa-ink-faint)" }}>
      남긴 글은 누구나 볼 수 있어요. 지우고 싶으면 사이트 주인에게 말해 주세요.
    </p>
  );
}
