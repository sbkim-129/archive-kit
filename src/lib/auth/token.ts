import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET 환경변수가 없거나 32자 미만입니다. 클라우드플레어 비밀값(SETUP-FOR-AI.md)을 확인해주세요.");
  }
  return secret;
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

function buildToken(role: string, exp: number): string {
  const payload = JSON.stringify({ role, exp });
  const payloadB64 = Buffer.from(payload).toString("base64url");
  return `${payloadB64}.${sign(payloadB64)}`;
}

function verifyToken(token: string, role: string): boolean {
  const [payloadB64, signature] = token.split(".");
  if (!payloadB64 || !signature) return false;

  const expected = sign(payloadB64);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    return payload.role === role && typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export async function createRoleSession(cookieName: string, role: string, ttlMs: number): Promise<void> {
  const token = buildToken(role, Date.now() + ttlMs);
  const store = await cookies();
  store.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ttlMs / 1000,
  });
}

export async function destroyRoleSession(cookieName: string): Promise<void> {
  const store = await cookies();
  store.delete(cookieName);
}

export async function hasRoleSession(cookieName: string, role: string): Promise<boolean> {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (!token) return false;
  try {
    return verifyToken(token, role);
  } catch (error) {
    // SESSION_SECRET 설정 문제로 서명을 못 만들면, 페이지를 깨뜨리는 대신 로그인 안 된 것으로 취급한다.
    console.error("세션 확인 실패", error);
    return false;
  }
}

export function checkPassword(candidate: string, expected: string | undefined, envName: string): boolean {
  const trimmedExpected = expected?.trim();
  if (!trimmedExpected) throw new Error(`${envName} 환경변수가 없습니다. 클라우드플레어 비밀값(SETUP-FOR-AI.md)을 확인해주세요.`);
  const a = Buffer.from(candidate.trim());
  const b = Buffer.from(trimmedExpected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
