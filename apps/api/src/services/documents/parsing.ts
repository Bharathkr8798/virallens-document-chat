import mammoth from "mammoth";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import pdfParse from "pdf-parse";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ExtractionResult {
  pages: ExtractedPage[];
  fullText: string;
}

export async function extractDocument(
  buffer: Buffer,
  mimeType: string,
): Promise<ExtractionResult> {
  if (mimeType === "application/pdf") {
    return extractPdf(buffer);
  }
  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return extractDocx(buffer);
  }
  return extractTxt(buffer);
}

async function extractPdf(buffer: Buffer): Promise<ExtractionResult> {
  const pages: ExtractedPage[] = [];
  let page = 0;
  const pdf = pdfParse as unknown as (
    data: Buffer,
    options?: { pagerender?: (pageData: { getTextContent: () => Promise<{ items: Array<{ str?: string }> }> }) => Promise<string> },
  ) => Promise<{ text: string; numpages: number }>;

  await pdf(buffer, {
    pagerender: async (pageData) => {
      page += 1;
      const content = await pageData.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str ?? "" : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      pages.push({ pageNumber: page, text });
      return text;
    },
  });

  if (pages.length === 0) {
    const fallback = await pdf(buffer);
    const text = (fallback.text || "").trim();
    return {
      pages: text ? [{ pageNumber: 1, text }] : [],
      fullText: text,
    };
  }

  return {
    pages,
    fullText: pages.map((p) => p.text).join("\n\n"),
  };
}

async function extractDocx(buffer: Buffer): Promise<ExtractionResult> {
  const result = await mammoth.extractRawText({ buffer });
  const text = (result.value || "").replace(/\r\n/g, "\n").trim();
  // DOCX has no reliable page map in mammoth; treat as single logical page
  return {
    pages: text ? [{ pageNumber: 1, text }] : [],
    fullText: text,
  };
}

function extractTxt(buffer: Buffer): ExtractionResult {
  const text = buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
  return {
    pages: text ? [{ pageNumber: 1, text }] : [],
    fullText: text,
  };
}
