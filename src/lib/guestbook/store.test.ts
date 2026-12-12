import { describe, expect, it } from "vitest";
import { sanitizeGuestbookInput } from "./store";

describe("방명록 입력 다듬기", () => {
  it("앞뒤 공백을 지우고 이름 20자·글 300자로 자른다", () => {
    expect(sanitizeGuestbookInput("  깜고  ", "  안녕  ")).toEqual({ name: "깜고", message: "안녕" });
    const long = sanitizeGuestbookInput("가".repeat(30), "나".repeat(400));
    expect(long?.name).toHaveLength(20);
    expect(long?.message).toHaveLength(300);
  });

  it("비었거나 글자가 아니면 null", () => {
    expect(sanitizeGuestbookInput("", "안녕")).toBeNull();
    expect(sanitizeGuestbookInput("깜고", "   ")).toBeNull();
    expect(sanitizeGuestbookInput(1, "안녕")).toBeNull();
    expect(sanitizeGuestbookInput("깜고", undefined)).toBeNull();
  });
});
