export type TailorResult = {
  contact: {
    name: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    links: string[];
  };
  matchScore: number;
  summary: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  experience: Array<{
    title: string;
    company: string;
    period: string;
    bullets: string[];
  }>;
  education: Array<{
    degree: string;
    institution: string;
    period: string;
  }>;
  certificates: Array<{
    name: string;
    issuer: string;
  }>;
  languages: Array<{
    name: string;
    level: string;
  }>;
  skills: string[];
  notes: string[];
};

export const TAILOR_RESULT_SCHEMA = {
  type: "object",
  properties: {
    contact: {
      type: "object",
      description: "Контактные данные кандидата — только то, что реально есть в резюме. Пустая строка / пустой массив, если чего-то нет.",
      properties: {
        name: { type: "string" },
        headline: {
          type: "string",
          description: "Профессиональный заголовок/должность под именем, если он указан в резюме (например 'Продуктовый дизайнер')",
        },
        email: { type: "string" },
        phone: { type: "string" },
        location: { type: "string" },
        links: {
          type: "array",
          items: { type: "string" },
          description: "Ссылки из резюме: LinkedIn, GitHub, портфолио и т.п.",
        },
      },
      required: ["name", "headline", "email", "phone", "location", "links"],
    },
    matchScore: {
      type: "integer",
      description: "Оценка соответствия резюме вакансии от 0 до 100",
    },
    summary: {
      type: "string",
      description: "Короткое профессиональное summary (2-3 предложения), переписанное под вакансию",
    },
    matchedKeywords: {
      type: "array",
      items: { type: "string" },
      description: "Ключевые слова из вакансии, которые уже подтверждаются опытом в резюме",
    },
    missingKeywords: {
      type: "array",
      items: { type: "string" },
      description: "Ключевые слова из вакансии, которых нет в резюме — кандидату стоит проверить, есть ли такой опыт",
    },
    experience: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          company: { type: "string" },
          period: { type: "string" },
          bullets: {
            type: "array",
            items: { type: "string" },
            description: "Переформулированные буллеты опыта — только на основе фактов из исходного резюме, под лексику вакансии",
          },
        },
        required: ["title", "company", "period", "bullets"],
      },
    },
    education: {
      type: "array",
      items: {
        type: "object",
        properties: {
          degree: { type: "string" },
          institution: { type: "string" },
          period: { type: "string" },
        },
        required: ["degree", "institution", "period"],
      },
      description: "Образование строго из исходного резюме, без изменений",
    },
    certificates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          issuer: { type: "string" },
        },
        required: ["name", "issuer"],
      },
      description: "Сертификаты и курсы строго из исходного резюме, без изменений. Пустой массив, если их нет.",
    },
    languages: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          level: { type: "string" },
        },
        required: ["name", "level"],
      },
      description: "Языки и уровень владения строго из исходного резюме. Пустой массив, если их нет.",
    },
    skills: {
      type: "array",
      items: { type: "string" },
      description: "Список навыков из резюме, упорядоченный по релевантности вакансии",
    },
    notes: {
      type: "array",
      items: { type: "string" },
      description: "Честные заметки: что стоит уточнить или добавить вручную, противоречия, риски для ATS",
    },
  },
  required: [
    "contact",
    "matchScore",
    "summary",
    "matchedKeywords",
    "missingKeywords",
    "experience",
    "education",
    "certificates",
    "languages",
    "skills",
    "notes",
  ],
} as const;
