import { describe, expect, test, afterEach } from "bun:test";
import {
  detectImageKind,
  isUploadName,
  mimeForUploadName,
  publicBaseUrl,
} from "../../src/lib/uploads";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0,
]);

describe("detectImageKind", () => {
  test("detects jpeg, png and webp by magic bytes", () => {
    expect(detectImageKind(JPEG)).toEqual({ ext: "jpg", mime: "image/jpeg" });
    expect(detectImageKind(PNG)).toEqual({ ext: "png", mime: "image/png" });
    expect(detectImageKind(WEBP)).toEqual({ ext: "webp", mime: "image/webp" });
  });

  test("rejects other content regardless of extension hints", () => {
    expect(detectImageKind(new Uint8Array([]))).toBeNull();
    expect(detectImageKind(new TextEncoder().encode("<svg></svg>"))).toBeNull();
    expect(detectImageKind(new TextEncoder().encode("<html>hi</html>"))).toBeNull();
    // RIFF container that is not WEBP (e.g. WAV)
    const wav = new Uint8Array(WEBP);
    wav[8] = 0x57;
    wav[9] = 0x41;
    wav[10] = 0x56;
    wav[11] = 0x45;
    expect(detectImageKind(wav)).toBeNull();
  });
});

describe("upload names", () => {
  const valid = "123e4567-e89b-12d3-a456-426614174000";

  test("accepts generated UUID names with allowed extensions", () => {
    expect(isUploadName(`${valid}.jpg`)).toBe(true);
    expect(isUploadName(`${valid}.png`)).toBe(true);
    expect(isUploadName(`${valid}.webp`)).toBe(true);
    expect(mimeForUploadName(`${valid}.png`)).toBe("image/png");
    expect(mimeForUploadName(`${valid}.webp`)).toBe("image/webp");
    expect(mimeForUploadName(`${valid}.jpg`)).toBe("image/jpeg");
  });

  test("rejects traversal, arbitrary names and extensions", () => {
    expect(isUploadName("../secret.jpg")).toBe(false);
    expect(isUploadName(`${valid}.gif`)).toBe(false);
    expect(isUploadName(`${valid}.svg`)).toBe(false);
    expect(isUploadName(`${valid.toUpperCase()}.jpg`)).toBe(false);
    expect(isUploadName("anything.jpg")).toBe(false);
    expect(mimeForUploadName("../../etc/passwd")).toBeNull();
  });
});

describe("publicBaseUrl", () => {
  const req = (url: string, headers: Record<string, string> = {}) => ({
    headers: new Headers(headers),
    nextUrl: new URL(url),
  });

  afterEach(() => {
    delete process.env.PUBLIC_BASE_URL;
  });

  test("prefers PUBLIC_BASE_URL without trailing slash", () => {
    process.env.PUBLIC_BASE_URL = "https://sellbye.example.com/";
    expect(publicBaseUrl(req("http://localhost:3000/api/uploads") as never)).toBe(
      "https://sellbye.example.com",
    );
  });

  test("honours reverse proxy headers", () => {
    expect(
      publicBaseUrl(
        req("http://localhost:3000/api/uploads", {
          "x-forwarded-proto": "https",
          "x-forwarded-host": "sellbye.example.com",
        }) as never,
      ),
    ).toBe("https://sellbye.example.com");
  });

  test("falls back to the request origin", () => {
    expect(publicBaseUrl(req("http://10.0.2.2:3000/api/uploads") as never)).toBe(
      "http://10.0.2.2:3000",
    );
  });
});
