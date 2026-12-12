/** 로그인 실패 제한: 15분 안에 5번 틀리면, 가장 오래된 실패가 15분 지날 때까지 막는다. */
export const LOGIN_LIMIT = {
  windowMs: 15 * 60_000,
  maxFailures: 5,
  message: "비밀번호를 여러 번 틀려서 잠시 막혔어요. 15분쯤 뒤에 다시 시도해 주세요.",
} as const;
