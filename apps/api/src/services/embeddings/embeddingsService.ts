import { EMBEDDING_DIMENSIONS } from "@virallens/shared";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";
import crypto from "node:crypto";

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  if (env.aiProvider === "mock" || !env.openaiApiKey) {
    return texts.map((t) => mockEmbedding(t));
  }

  const response = await fetch(`${env.openaiBaseUrl}/embeddings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.openaiApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: env.embeddingModel,
      input: texts,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new AppError(
      502,
      "EMBEDDING_FAILED",
      `Embedding provider error: ${response.status} ${body.slice(0, 200)}`,
    );
  }

  const json = (await response.json()) as {
    data: Array<{ embedding: number[]; index: number }>;
  };
  return json.data
    .sort((a, b) => a.index - b.index)
    .map((d) => d.embedding);
}

export async function embedQuery(text: string): Promise<number[]> {
  const [embedding] = await embedTexts([text]);
  return embedding;
}

/** Deterministic pseudo-embedding for tests / offline demo */
function mockEmbedding(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  const tokens = text.toLowerCase().split(/\W+/).filter(Boolean);
  for (const token of tokens) {
    const hash = crypto.createHash("sha256").update(token).digest();
    for (let i = 0; i < EMBEDDING_DIMENSIONS; i++) {
      vec[i] += ((hash[i % hash.length] / 255) * 2 - 1) / Math.sqrt(tokens.length || 1);
    }
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}
