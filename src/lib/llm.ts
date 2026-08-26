export type LlmProvider = "gemini" | "openai" | "anthropic";

export const LLM_PROVIDERS: { id: LlmProvider; label: string; keyHint: string; keyUrl: string }[] = [
  {
    id: "gemini",
    label: "Google Gemini",
    keyHint: "Бесплатный ключ на aistudio.google.com",
    keyUrl: "https://aistudio.google.com/apikey",
  },
  {
    id: "openai",
    label: "OpenAI (GPT)",
    keyHint: "Платный ключ на platform.openai.com",
    keyUrl: "https://platform.openai.com/api-keys",
  },
  {
    id: "anthropic",
    label: "Anthropic (Claude)",
    keyHint: "Платный ключ на console.anthropic.com",
    keyUrl: "https://console.anthropic.com/settings/keys",
  },
];

export class LlmError extends Error {}

function isProvider(value: string): value is LlmProvider {
  return value === "gemini" || value === "openai" || value === "anthropic";
}

export function parseProvider(value: unknown): LlmProvider {
  if (typeof value === "string" && isProvider(value)) return value;
  throw new LlmError("Некорректный провайдер LLM.");
}

// Builds a compact example JSON object from our schema definitions, so
// providers without native structured-output support (OpenAI JSON mode,
// Anthropic) have a concrete shape to imitate in the prompt.
function schemaToExample(schema: unknown): unknown {
  if (!schema || typeof schema !== "object") return null;
  const s = schema as Record<string, unknown>;
  if (s.type === "object" && s.properties && typeof s.properties === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(s.properties as Record<string, unknown>)) {
      out[key] = schemaToExample(value);
    }
    return out;
  }
  if (s.type === "array") {
    return [schemaToExample(s.items)];
  }
  if (s.type === "integer" || s.type === "number") return 0;
  return "string";
}

function extractJsonBlock(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) return text.slice(start, end + 1);
  return text.trim();
}

export async function generateJson<T>(params: {
  provider: LlmProvider;
  apiKey: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const { provider, apiKey, prompt, schema } = params;
  if (!apiKey) {
    throw new LlmError("API-ключ не задан — добавь его в настройках приложения.");
  }

  switch (provider) {
    case "gemini":
      return generateWithGemini<T>(apiKey, prompt, schema);
    case "openai":
      return generateWithOpenAI<T>(apiKey, prompt, schema);
    case "anthropic":
      return generateWithAnthropic<T>(apiKey, prompt, schema);
  }
}

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

async function generateWithGemini<T>(
  apiKey: string,
  prompt: string,
  schema: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new LlmError(`Gemini вернул ошибку ${res.status}: ${body}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new LlmError("Gemini не вернул текст ответа.");

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new LlmError("Не удалось разобрать JSON-ответ от Gemini.");
  }
}

async function generateWithOpenAI<T>(
  apiKey: string,
  prompt: string,
  schema: Record<string, unknown>
): Promise<T> {
  const example = JSON.stringify(schemaToExample(schema), null, 2);
  const fullPrompt = `${prompt}\n\nОтветь СТРОГО валидным JSON, без markdown и комментариев, в точности такой формы (ключи и структура обязательны, значения — твои):\n${example}`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: fullPrompt }],
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new LlmError(`OpenAI вернул ошибку ${res.status}: ${body}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new LlmError("OpenAI не вернул текст ответа.");

  try {
    return JSON.parse(extractJsonBlock(text)) as T;
  } catch {
    throw new LlmError("Не удалось разобрать JSON-ответ от OpenAI.");
  }
}

async function generateWithAnthropic<T>(
  apiKey: string,
  prompt: string,
  schema: Record<string, unknown>
): Promise<T> {
  const example = JSON.stringify(schemaToExample(schema), null, 2);
  const fullPrompt = `${prompt}\n\nОтветь СТРОГО валидным JSON, без markdown и комментариев, в точности такой формы (ключи и структура обязательны, значения — твои):\n${example}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 4096,
      messages: [{ role: "user", content: fullPrompt }],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new LlmError(`Claude вернул ошибку ${res.status}: ${body}`);
  }

  const data = await res.json();
  const text = data?.content?.[0]?.text;
  if (!text) throw new LlmError("Claude не вернул текст ответа.");

  try {
    return JSON.parse(extractJsonBlock(text)) as T;
  } catch {
    throw new LlmError("Не удалось разобрать JSON-ответ от Claude.");
  }
}
