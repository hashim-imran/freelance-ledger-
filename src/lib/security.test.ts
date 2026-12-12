import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  resetRateLimitsForTest,
  verifyPassword,
} from "./security";

describe("security primitives", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("hashes passwords with unique salts and verifies correctly", () => {
    const hashA = hashPassword("StrongPass@2026");
    const hashB = hashPassword("StrongPass@2026");

    expect(hashA).not.toBe(hashB);
    expect(hashA.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("StrongPass@2026", hashA)).toBe(true);
    expect(verifyPassword("WrongPassword", hashA)).toBe(false);
    expect(verifyPassword("StrongPass@2026", "malformed-hash")).toBe(false);
  });

  it("generates high-entropy session tokens with deterministic SHA-256 hashes", () => {
    const { raw, hash } = generateSessionToken();
    expect(raw.length).toBeGreaterThanOrEqual(32);
    expect(hash).toBe(hashSessionToken(raw));
    expect(hash).not.toBe(raw);
  });

  it("enforces sliding-window rate limits per key", () => {
    const key = "login:127.0.0.1:test@example.com";
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);

    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(blocked.remaining).toBe(0);
  });
});
