import { describe, it, expect, vi } from "vitest";
import { HttpClient, assertSecureBaseUrl } from "../../src/http.js";
import { DosyaError } from "../../src/errors.js";

// Security report 2026-12-08: an http:// baseUrl sent the API key as a bearer
// token in cleartext. Same rule as dosya-java's DosyaClientOptions.baseUrl.
describe("baseUrl must be HTTPS", () => {
  it("accepts https and loopback http", () => {
    for (const base of [
      "https://api.dosya.dev",
      "https://staging.dosya.dev/",
      "http://localhost:4322",
      "http://127.0.0.1:8788",
      "http://[::1]:4322",
    ]) {
      expect(() => assertSecureBaseUrl(base)).not.toThrow();
    }
  });

  it("rejects plain http to any other host", () => {
    for (const base of ["http://api.dosya.dev", "http://192.168.1.10:4322", "http://example.com"]) {
      expect(() => assertSecureBaseUrl(base)).toThrow(/must use HTTPS/);
    }
  });

  it("is not fooled by hosts that only start like loopback", () => {
    for (const base of ["http://localhost.evil.com", "http://127.0.0.1.evil.com", "http://127.0.0.1@evil.com"]) {
      expect(() => assertSecureBaseUrl(base)).toThrow(DosyaError);
    }
  });

  it("rejects other schemes and garbage", () => {
    for (const base of ["ftp://api.dosya.dev", "api.dosya.dev", "not a url"]) {
      expect(() => assertSecureBaseUrl(base)).toThrow(DosyaError);
    }
  });

  it("the client refuses an http base before any request can carry the key", () => {
    const fetchFn = vi.fn() as unknown as typeof fetch;
    expect(() => new HttpClient({ apiKey: "dos_test", baseUrl: "http://example.com", fetch: fetchFn })).toThrow(DosyaError);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(() => new HttpClient({ apiKey: "dos_test" })).not.toThrow();
  });
});
