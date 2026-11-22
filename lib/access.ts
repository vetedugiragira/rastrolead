import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "rastrolead_session";
export const SESSION_DURATION = 60 * 60 * 24 * 7;

export type AccessConfiguration =
  | { mode: "demo" }
  | { mode: "invalid" }
  | { mode: "protected"; password: string; signingKey: Buffer };

export function getAccessConfiguration(): AccessConfiguration {
  const password = process.env.RASTROLEAD_ACCESS_PASSWORD;
  const secret = process.env.RASTROLEAD_SESSION_SECRET;

  if (!password && !secret) return { mode: "demo" };
  if (!password || !secret || secret.length < 32) return { mode: "invalid" };

  return {
    mode: "protected",
    password,
    signingKey: createHmac("sha256", secret).update(password).digest(),
  };
}

export function matchesPassword(input: string, password: string) {
  const expected = createHash("sha256").update(password).digest();
  const actual = createHash("sha256").update(input).digest();
  return timingSafeEqual(actual, expected);
}

export function createSession(signingKey: Buffer) {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const nonce = randomBytes(16).toString("base64url");
  const payload = `${expiresAt}.${nonce}`;
  const signature = createHmac("sha256", signingKey).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function hasValidSession(token: string | undefined, signingKey: Buffer) {
  if (!token || !/^\d{10}\.[\w-]{22}\.[\w-]{43}$/.test(token)) return false;

  const [expiration, nonce, signature] = token.split(".");
  if (Number(expiration) <= Math.floor(Date.now() / 1000)) return false;

  const expected = createHmac("sha256", signingKey)
    .update(`${expiration}.${nonce}`)
    .digest("base64url");

  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
