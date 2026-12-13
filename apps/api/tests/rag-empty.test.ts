import { describe, expect, it } from "vitest";
import { generateAnswerStream } from "../src/services/rag/ragService.js";

describe("generateAnswerStream empty retrieval", () => {
  it("returns insufficient evidence without inventing content", async () => {
    let out = "";
    for await (const token of generateAnswerStream({
      question: "What is the warranty?",
      chunks: [],
    })) {
      out += token;
    }
    expect(out.toLowerCase()).toContain("sufficient evidence");
  });
});
