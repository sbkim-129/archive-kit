import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * 테스트 설정(리팩토링 R1). 화면 없이 도는 순수 함수(lib/ 아래)만 테스트한다.
 * 실행: npm test
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
