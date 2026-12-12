"use client";

import { useEffect, useState } from "react";

/**
 * 스킨 코드가 잘못돼서 화면이 망가져도 되돌릴 수 있는 비상구. 주소 끝에 ?noskin을 붙이면 스킨을 끄고 보여준다.
 * ?noskin=preview는 스킨 편집 화면의 미리보기용 — 안내 표시 없이 끄기만 한다(편집 중인 코드를 따로 넣는다).
 */
export function SkinSafeMode() {
  const [mode, setMode] = useState<"on" | "off" | "preview">("on");

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("noskin");
    if (value === null) return;
    document.querySelectorAll<HTMLStyleElement>("style[data-pa-skin]").forEach((style) => {
      style.disabled = true;
    });
    // 주소를 보고 한 번만 정하는 값이라 effect 안에서 바로 바꾼다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(value === "preview" ? "preview" : "off");
  }, []);

  if (mode !== "off") return null;
  return (
    <div
      className="fixed bottom-3 left-1/2 z-[2000] -translate-x-1/2 rounded-full px-3.5 py-1.5 text-xs shadow-lg"
      style={{ backgroundColor: "#1a1a18", color: "#fff", fontFamily: "system-ui, sans-serif" }}
    >
      스킨 코드를 끈 상태로 보는 중이에요
    </div>
  );
}
