import { NextResponse } from "next/server";
import { renderResumePdf } from "@/lib/resume-pdf";
import type { TailorResult } from "@/lib/tailor-result";

export const runtime = "nodejs";

function isTailorResult(value: unknown): value is TailorResult {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.contact === "object" &&
    v.contact !== null &&
    Array.isArray(v.experience) &&
    Array.isArray(v.skills) &&
    Array.isArray(v.education)
  );
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректное тело запроса." }, { status: 400 });
  }

  if (!isTailorResult(body)) {
    return NextResponse.json({ error: "Некорректные данные résumé." }, { status: 400 });
  }

  try {
    const pdfBuffer = await renderResumePdf(body);
    const rawName = (body.contact.name || "resume").trim().replace(/\s+/g, "_").slice(0, 60);
    // Content-Disposition's plain `filename` must be Latin1/ASCII — non-ASCII
    // names (e.g. Cyrillic) need the RFC 5987 `filename*` form instead.
    const asciiFallback = rawName.replace(/[^\x20-\x7E]/g, "") || "resume";
    const utf8Name = encodeURIComponent(rawName || "resume");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${asciiFallback}.pdf"; filename*=UTF-8''${utf8Name}.pdf`,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Не удалось сгенерировать PDF." }, { status: 500 });
  }
}
