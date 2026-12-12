import { describe, expect, it } from "vitest";
import { PRESET_STYLE_DEFAULTS } from "@/config/preset-styles";
import { mergeThemes } from "./merge-theme";

describe("mergeThemes — 테마 물려받기 규칙(DEV-SPEC 5장)", () => {
  it("아무것도 안 정하면 미니멀 프리셋 값", () => {
    const merged = mergeThemes({});
    expect(merged.preset).toBe("minimal");
    expect(merged.colors).toEqual(PRESET_STYLE_DEFAULTS.minimal.colors ?? {});
  });

  it("고른 프리셋 위에 직접 고친 항목만 덮어쓴다", () => {
    const merged = mergeThemes({ preset: "kraft", colors: { accent: "#123456" } });
    expect(merged.preset).toBe("kraft");
    expect(merged.colors?.accent).toBe("#123456");
    expect(merged.colors?.background).toBe(PRESET_STYLE_DEFAULTS.kraft.colors?.background);
  });

  it("홈·페어는 부모 없이 부르면 서로 독립(다른 페이지 값을 안 받는다)", () => {
    const pair = mergeThemes({ colors: { ink: "#000001" } });
    expect(pair.colors?.ink).toBe("#000001");
    expect(mergeThemes({}).colors?.ink).not.toBe("#000001");
  });

  it("글은 프리셋을 안 고르면 페어 테마를 따른다", () => {
    const pair = { preset: "kraft" as const, colors: { accent: "#aa0000" }, radius: 9 };
    const post = mergeThemes({ colors: { ink: "#111111" } }, pair);
    expect(post.preset).toBe("kraft");
    expect(post.colors?.accent).toBe("#aa0000");
    expect(post.colors?.ink).toBe("#111111");
    expect(post.radius).toBe(9);
  });

  it("글에서 프리셋을 직접 고르면 페어 테마는 안 따른다", () => {
    const pair = { preset: "kraft" as const, colors: { accent: "#aa0000" } };
    const post = mergeThemes({ preset: "pixel" }, pair);
    expect(post.preset).toBe("pixel");
    expect(post.colors?.accent).toBe(PRESET_STYLE_DEFAULTS.pixel.colors?.accent);
  });

  it("커스텀 CSS는 페어 것 뒤에 글 것을 덧붙인다", () => {
    const post = mergeThemes({ customCss: ".b{}" }, { customCss: ".a{}" });
    expect(post.customCss).toBe(".a{}\n\n.b{}");
  });

  it("링크 미리보기(og)·파티클은 페어에서 물려받지 않는다", () => {
    const pair = {
      og: { title: "페어" },
      particles: { mouse: { enabled: true, kind: "snow" as const } },
    };
    const post = mergeThemes({}, pair);
    expect(post.og).toBeUndefined();
    expect(post.particles).toBeUndefined();
  });
});
