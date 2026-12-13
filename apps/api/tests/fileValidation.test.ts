import { describe, expect, it } from "vitest";
import { validateUpload } from "../src/services/documents/fileValidation.js";

describe("validateUpload", () => {
  it("accepts a PDF signature", async () => {
    const buffer = Buffer.from("%PDF-1.4 mock content for validation tests");
    const result = await validateUpload({
      originalname: "doc.pdf",
      mimetype: "application/pdf",
      size: buffer.length,
      buffer,
    });
    expect(result.mimeType).toBe("application/pdf");
  });

  it("rejects unsupported extensions", async () => {
    const buffer = Buffer.from("hello");
    await expect(
      validateUpload({
        originalname: "x.exe",
        mimetype: "application/octet-stream",
        size: buffer.length,
        buffer,
      }),
    ).rejects.toMatchObject({ code: "UNSUPPORTED_TYPE" });
  });

  it("accepts txt without binary magic", async () => {
    const buffer = Buffer.from("plain text policy content");
    const result = await validateUpload({
      originalname: "notes.txt",
      mimetype: "text/plain",
      size: buffer.length,
      buffer,
    });
    expect(result.mimeType).toBe("text/plain");
  });
});
