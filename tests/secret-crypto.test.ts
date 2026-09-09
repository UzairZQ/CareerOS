import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { decryptSecret, encryptSecret, maskSecret } = await import("@/lib/server/secret-crypto");

describe("secret crypto", () => {
  beforeEach(() => {
    vi.stubEnv("AI_KEY_ENCRYPTION_SECRET", "test-only-encryption-secret");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("round-trips a provider key", () => {
    const payload = encryptSecret("sk-test-1234567890");
    expect(payload.split(".")).toHaveLength(3);
    expect(decryptSecret(payload)).toBe("sk-test-1234567890");
  });

  it("uses a fresh IV for each encryption", () => {
    expect(encryptSecret("same value")).not.toBe(encryptSecret("same value"));
  });

  it("refuses a payload whose ciphertext was changed", () => {
    const [iv, tag, data] = encryptSecret("sk-test-1234567890").split(".");
    const flipped = Buffer.from(data, "base64url");
    flipped[0] ^= 1;
    expect(() => decryptSecret([iv, tag, flipped.toString("base64url")].join("."))).toThrow();
  });

  it("refuses a truncated auth tag", () => {
    const [iv, tag, data] = encryptSecret("sk-test-1234567890").split(".");
    const shortTag = Buffer.from(tag, "base64url").subarray(0, 4).toString("base64url");
    expect(() => decryptSecret([iv, shortTag, data].join("."))).toThrow();
  });

  it("refuses malformed payloads", () => {
    expect(() => decryptSecret("not-a-payload")).toThrow("Invalid encrypted secret payload.");
    expect(() => decryptSecret("a.b")).toThrow("Invalid encrypted secret payload.");
  });

  it("does not fall back to the service-role key in production", () => {
    vi.stubEnv("AI_KEY_ENCRYPTION_SECRET", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-test-value");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => encryptSecret("value")).toThrow("Missing AI_KEY_ENCRYPTION_SECRET.");
  });
});

describe("maskSecret", () => {
  it("hides short keys entirely and shows the ends of long keys", () => {
    expect(maskSecret("short")).toBe("••••");
    expect(maskSecret("  sk-test-1234567890  ")).toBe("sk-t••••7890");
  });
});
