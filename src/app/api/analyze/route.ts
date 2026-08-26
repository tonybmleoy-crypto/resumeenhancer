import { NextResponse } from "next/server";
import { extractResumeText, ResumeParseError } from "@/lib/parse-resume";
import { extractJobText, JobParseError } from "@/lib/parse-job";
import { generateJson, LlmError, parseProvider } from "@/lib/llm";
import { TAILOR_RESULT_SCHEMA, type TailorResult } from "@/lib/tailor-result";
import type { JobInputPayload } from "@/components/job-input";

export const runtime = "nodejs";

function buildPrompt(resumeText: string, jobText: string) {
  return `Ты помогаешь кандидату адаптировать резюме под конкретную вакансию, чтобы оно проходило ATS-фильтры и точнее соответствовало требованиям.

СТРОГИЕ ПРАВИЛА:
- Используй только факты, реально присутствующие в исходном резюме. Ничего не выдумывай: не добавляй компании, должности, навыки, образование, сертификаты, языки или цифры, которых нет в тексте.
- Контакты (contact), образование (education), сертификаты (certificates) и языки (languages) перенеси из резюме как есть, без переформулирования. Если какого-то поля или раздела нет в резюме — оставь пустую строку или пустой массив, не выдумывай.
- Переформулируй существующий опыт лексикой и ключевыми словами из вакансии, где это честно применимо.
- Если в вакансии есть требования, для которых в резюме нет подтверждения — перечисли их в missingKeywords и notes, не пытайся их скрыть или подделать.
- Отвечай на том же языке, на котором написано резюме.

ИСХОДНОЕ РЕЗЮМЕ:
"""
${resumeText}
"""

ТЕКСТ ВАКАНСИИ:
"""
${jobText}
"""`;
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const resumeFile = form.get("resume");
    const jobSource = form.get("jobSource");
    const jobValue = form.get("jobValue");
    const providerRaw = form.get("provider");
    const apiKeyRaw = form.get("apiKey");

    if (!(resumeFile instanceof File)) {
      return NextResponse.json({ error: "Файл резюме не передан." }, { status: 400 });
    }
    if (jobSource !== "link" && jobSource !== "text") {
      return NextResponse.json({ error: "Некорректный источник вакансии." }, { status: 400 });
    }
    if (typeof jobValue !== "string" || !jobValue.trim()) {
      return NextResponse.json({ error: "Не передано содержимое вакансии." }, { status: 400 });
    }

    const provider = parseProvider(providerRaw);
    // Only Gemini falls back to a server-side default key (for local/owner
    // convenience); every other provider requires the client's own key.
    const apiKey =
      typeof apiKeyRaw === "string" && apiKeyRaw
        ? apiKeyRaw
        : provider === "gemini"
          ? process.env.GEMINI_API_KEY ?? ""
          : "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "Добавь свой API-ключ в настройках приложения." },
        { status: 400 }
      );
    }

    const job: JobInputPayload = { source: jobSource, value: jobValue };

    const [resumeText, jobText] = await Promise.all([
      extractResumeText(resumeFile),
      extractJobText(job),
    ]);

    const result = await generateJson<TailorResult>({
      provider,
      apiKey,
      prompt: buildPrompt(resumeText, jobText),
      schema: TAILOR_RESULT_SCHEMA,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ResumeParseError || err instanceof JobParseError || err instanceof LlmError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error(err);
    return NextResponse.json({ error: "Что-то пошло не так на сервере." }, { status: 500 });
  }
}
