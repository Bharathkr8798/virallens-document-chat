import { describe, expect, it } from "vitest";
import type { Citation } from "@virallens/shared";
import { validateCitations } from "../src/services/rag/ragService.js";

const allowed: Citation[] = [
  {
    chunkId: "c1",
    documentId: "d1",
    versionId: "v1",
    documentName: "Policy.pdf",
    pageNumber: 2,
    excerpt: "real excerpt",
  },
  {
    chunkId: "c2",
    documentId: "d1",
    versionId: "v1",
    documentName: "Policy.pdf",
    pageNumber: 3,
    excerpt: "other",
  },
];

describe("validateCitations", () => {
  it("drops invented chunk ids and keeps canonical metadata", () => {
    const proposed: Citation[] = [
      {
        chunkId: "c1",
        documentId: "hacked",
        versionId: "x",
        documentName: "Fake.pdf",
        pageNumber: 99,
        excerpt: "lies",
      },
      {
        chunkId: "invented",
        documentId: "d1",
        versionId: "v1",
        documentName: "Policy.pdf",
        pageNumber: 1,
        excerpt: "nope",
      },
    ];
    const result = validateCitations(proposed, allowed);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(allowed[0]);
  });

  it("falls back to retrieved citations when model proposes none", () => {
    const result = validateCitations(undefined, allowed);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].chunkId).toBe("c1");
  });
});
