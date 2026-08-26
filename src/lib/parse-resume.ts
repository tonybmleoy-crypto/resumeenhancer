export class ResumeParseError extends Error {}

let pdfWorkerConfigured = false;

// pdfjs-dist normally resolves its worker via a runtime-computed dynamic
// import() call, which Turbopack/webpack can't bundle correctly (it needs a
// static string literal). Pre-loading the worker module onto
// globalThis.pdfjsWorker makes pdfjs use it directly instead of trying that
// dynamic import — this is pdfjs-dist's documented bundler workaround.
async function ensurePdfWorker() {
  if (pdfWorkerConfigured) return;
  const workerModule = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  (globalThis as unknown as { pdfjsWorker?: unknown }).pdfjsWorker = workerModule;
  pdfWorkerConfigured = true;
}

export async function extractResumeText(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    await ensurePdfWorker();
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return normalize(result.text);
    } finally {
      await parser.destroy();
    }
  }

  if (
    name.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return normalize(result.value);
  }

  throw new ResumeParseError("Неподдерживаемый формат файла. Загрузите PDF или DOCX.");
}

function normalize(text: string) {
  const cleaned = text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  if (cleaned.length < 30) {
    throw new ResumeParseError(
      "Не удалось извлечь текст из файла — возможно, это скан-картинка без текстового слоя."
    );
  }
  return cleaned;
}
