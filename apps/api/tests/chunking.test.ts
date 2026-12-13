import { describe, expect, it } from "vitest";
import { chunkPages } from "../src/services/documents/chunking.js";

describe("chunkPages", () => {
  it("preserves page numbers", () => {
    const chunks = chunkPages([
      { pageNumber: 1, text: "Alpha section about refunds." },
      { pageNumber: 2, text: "Beta section about warranties." },
    ]);
    expect(chunks).toHaveLength(2);
    expect(chunks[0].pageNumber).toBe(1);
    expect(chunks[1].pageNumber).toBe(2);
  });

  it("splits long pages", () => {
    const long = "word ".repeat(800);
    const chunks = chunkPages([{ pageNumber: 5, text: long }]);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.pageNumber === 5)).toBe(true);
  });
});
