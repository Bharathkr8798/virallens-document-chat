import { CHUNK_OVERLAP_CHARS, CHUNK_TARGET_CHARS } from "@virallens/shared";
import type { ExtractedPage } from "./parsing.js";

export interface TextChunk {
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
}

export function chunkPages(pages: ExtractedPage[]): TextChunk[] {
  const chunks: TextChunk[] = [];
  let index = 0;

  for (const page of pages) {
    const text = page.text.trim();
    if (!text) continue;

    if (text.length <= CHUNK_TARGET_CHARS) {
      chunks.push({
        chunkIndex: index++,
        content: text,
        pageNumber: page.pageNumber,
      });
      continue;
    }

    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + CHUNK_TARGET_CHARS, text.length);
      if (end < text.length) {
        const slice = text.slice(start, end);
        const lastBreak = Math.max(
          slice.lastIndexOf("\n"),
          slice.lastIndexOf(". "),
          slice.lastIndexOf(" "),
        );
        if (lastBreak > CHUNK_TARGET_CHARS * 0.4) {
          end = start + lastBreak + 1;
        }
      }
      const content = text.slice(start, end).trim();
      if (content) {
        chunks.push({
          chunkIndex: index++,
          content,
          pageNumber: page.pageNumber,
        });
      }
      if (end >= text.length) break;
      start = Math.max(0, end - CHUNK_OVERLAP_CHARS);
    }
  }

  return chunks;
}
