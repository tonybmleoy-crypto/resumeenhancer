import * as cheerio from "cheerio";
import type { JobInputPayload } from "@/components/job-input";

export class JobParseError extends Error {}

const FETCH_TIMEOUT_MS = 15000;
const MAX_JOB_TEXT_LENGTH = 20000;
const MIN_JOB_TEXT_LENGTH = 60;

export async function extractJobText(job: JobInputPayload): Promise<string> {
  if (job.source === "text") {
    const trimmed = job.value.trim();
    if (trimmed.length < MIN_JOB_TEXT_LENGTH) {
      throw new JobParseError("Текст вакансии выглядит слишком коротким.");
    }
    return trimmed.slice(0, MAX_JOB_TEXT_LENGTH);
  }

  const url = new URL(job.value);
  const hhVacancyId = matchHhVacancyId(url);
  if (hhVacancyId) {
    return fetchHhVacancy(hhVacancyId);
  }
  return fetchGenericJobPage(url);
}

function matchHhVacancyId(url: URL): string | null {
  if (!/(^|\.)hh\.(ru|kz|by|uz|am|az|ge|kg|md|tj|tm|uz)$/i.test(url.hostname)) {
    return null;
  }
  const match = url.pathname.match(/\/vacancy\/(\d+)/);
  return match ? match[1] : null;
}

async function fetchHhVacancy(id: string): Promise<string> {
  const res = await fetchWithTimeout(`https://api.hh.ru/vacancies/${id}`, {
    headers: { "User-Agent": "resumeapp-personal-tool/1.0" },
  });
  if (!res.ok) {
    throw new JobParseError(`hh.ru API вернул ошибку ${res.status} — вакансия могла быть снята с публикации.`);
  }
  const data = await res.json();
  const parts = [
    data.name && `Должность: ${data.name}`,
    data.employer?.name && `Компания: ${data.employer.name}`,
    data.experience?.name && `Опыт: ${data.experience.name}`,
    data.employment?.name && `Занятость: ${data.employment.name}`,
    data.key_skills?.length &&
      `Ключевые навыки: ${data.key_skills.map((s: { name: string }) => s.name).join(", ")}`,
    data.description && `Описание:\n${stripHtml(data.description)}`,
  ].filter(Boolean);

  const text = parts.join("\n\n");
  if (text.trim().length < MIN_JOB_TEXT_LENGTH) {
    throw new JobParseError("Не удалось получить содержимое вакансии с hh.ru.");
  }
  return text.slice(0, MAX_JOB_TEXT_LENGTH);
}

async function fetchGenericJobPage(url: URL): Promise<string> {
  let res: Response;
  try {
    res = await fetchWithTimeout(url.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });
  } catch {
    throw new JobParseError(
      "Не удалось открыть страницу вакансии — сайт заблокировал автоматический доступ. Вставьте текст вакансии вручную."
    );
  }

  if (!res.ok) {
    throw new JobParseError(
      `Страница вернула ошибку ${res.status}. Вставьте текст вакансии вручную.`
    );
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  $("script, style, nav, footer, header, noscript, svg").remove();

  const text = $("body").text().replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim();

  if (text.length < MIN_JOB_TEXT_LENGTH) {
    throw new JobParseError(
      "На странице почти нет текста (вероятно, контент рендерится через JS). Вставьте текст вакансии вручную."
    );
  }

  return text.slice(0, MAX_JOB_TEXT_LENGTH);
}

function stripHtml(html: string): string {
  return cheerio.load(html)("body").text().replace(/[ \t]+/g, " ").trim();
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}
