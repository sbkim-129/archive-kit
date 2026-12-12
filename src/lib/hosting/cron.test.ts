import { afterEach, describe, expect, it, vi } from "vitest";
import { isScheduledRequest } from "./cron";

const req = (auth?: string) => new Request("https://x/api/cron/sync", { headers: auth ? { authorization: auth } : {} });

afterEach(() => vi.unstubAllEnvs());

describe("예약 실행 요청 확인", () => {
  it("CRON_SECRET과 같은 Bearer 머리글만 통과", () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect(isScheduledRequest(req("Bearer s3cret"))).toBe(true);
    expect(isScheduledRequest(req("Bearer nope"))).toBe(false);
    expect(isScheduledRequest(req())).toBe(false);
  });

  it("CRON_SECRET이 비어 있으면 아무것도 통과시키지 않는다", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(isScheduledRequest(req("Bearer "))).toBe(false);
    expect(isScheduledRequest(req())).toBe(false);
  });
});
