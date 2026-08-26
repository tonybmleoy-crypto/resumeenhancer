"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ResumeUpload } from "@/components/resume-upload";
import { JobInput, type JobInputPayload } from "@/components/job-input";
import { ApiKeySettings, loadLlmConfig, type LlmConfig } from "@/components/api-key-settings";
import { LLM_PROVIDERS } from "@/lib/llm";
import type { TailorResult } from "@/lib/tailor-result";

type Step = "resume" | "job" | "result";

export default function Home() {
  const [step, setStep] = useState<Step>("resume");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<TailorResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [llmConfig, setLlmConfig] = useState<LlmConfig | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    // Must run after mount, not during initial render: localStorage isn't
    // available during SSR, and reading it synchronously would make the
    // server- and client-rendered markup diverge (hydration mismatch).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLlmConfig(loadLlmConfig());
  }, []);

  const steps: { id: Step; label: string }[] = [
    { id: "resume", label: "Резюме" },
    { id: "job", label: "Вакансия" },
    { id: "result", label: "Результат" },
  ];
  const stepIndex = steps.findIndex((s) => s.id === step);
  const activeProviderLabel = llmConfig
    ? LLM_PROVIDERS.find((p) => p.id === llmConfig.provider)?.label
    : null;

  async function handleJobSubmit(payload: JobInputPayload) {
    if (!resumeFile) return;
    if (!llmConfig) {
      setSettingsOpen(true);
      setAnalyzeError("Сначала добавь свой API-ключ в настройках.");
      return;
    }
    setAnalyzeError(null);
    setAnalyzing(true);
    try {
      const form = new FormData();
      form.set("resume", resumeFile);
      form.set("jobSource", payload.source);
      form.set("jobValue", payload.value);
      form.set("provider", llmConfig.provider);
      form.set("apiKey", llmConfig.apiKey);

      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error ?? "Не удалось проанализировать вакансию.");
      }
      setAnalysis(data as TailorResult);
      setStep("result");
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Неизвестная ошибка.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center gap-8 bg-neutral-50 px-4 py-16 dark:bg-neutral-950">
      <button
        type="button"
        onClick={() => setSettingsOpen(true)}
        className="fixed right-4 top-4 flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/80 px-3 py-1.5 text-[12px] font-medium text-neutral-600 backdrop-blur-md transition-colors hover:bg-white dark:border-white/10 dark:bg-neutral-900/80 dark:text-neutral-300 dark:hover:bg-neutral-900"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            llmConfig ? "bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-600"
          }`}
        />
        {activeProviderLabel ?? "Добавить API-ключ"}
      </button>

      <ApiKeySettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={(config) => {
          setLlmConfig(config);
          setAnalyzeError(null);
        }}
      />

      <ol className="flex items-center gap-2">
        {steps.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2">
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium transition-colors duration-200 ${
                i <= stepIndex
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "bg-black/[0.06] text-neutral-400 dark:bg-white/[0.08]"
              }`}
            >
              {i + 1}
            </div>
            <span
              className={`text-[13px] transition-colors duration-200 ${
                i <= stepIndex
                  ? "text-neutral-800 dark:text-neutral-100"
                  : "text-neutral-400"
              }`}
            >
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <span className="mx-1 h-px w-8 bg-black/10 dark:bg-white/10" />
            )}
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        {step === "resume" && (
          <motion.div
            key="resume"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="flex w-full flex-col items-center gap-5"
          >
            <ResumeUpload onFileSelected={(file) => setResumeFile(file)} />
            <motion.button
              type="button"
              aria-disabled={!resumeFile}
              whileTap={resumeFile ? { scale: 0.97 } : undefined}
              transition={{ type: "spring", bounce: 0, duration: 0.15 }}
              onClick={() => {
                if (!resumeFile) return;
                setStep("job");
              }}
              className="w-full max-w-xl rounded-xl bg-neutral-900 py-3 text-[15px] font-medium text-white aria-disabled:cursor-not-allowed aria-disabled:opacity-40 dark:bg-white dark:text-neutral-900"
            >
              Далее
            </motion.button>
          </motion.div>
        )}

        {step === "job" && (
          <motion.div
            key="job"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="flex w-full flex-col items-center gap-3"
          >
            <JobInput onSubmit={handleJobSubmit} pending={analyzing} />
            {analyzeError && (
              <p className="w-full max-w-xl text-[13px] text-red-600 dark:text-red-400">
                {analyzeError}
              </p>
            )}
            <button
              type="button"
              onClick={() => setStep("resume")}
              disabled={analyzing}
              className="text-[13px] text-neutral-500 hover:text-neutral-800 disabled:opacity-40 dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              ← Назад к резюме
            </button>
          </motion.div>
        )}

        {step === "result" && analysis && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="flex w-full max-w-xl flex-col gap-4"
          >
            <ResultView result={analysis} />
            <button
              type="button"
              onClick={() => setStep("job")}
              className="self-start text-[13px] text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              ← Назад к вакансии
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResultView({ result }: { result: TailorResult }) {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function handleExportPdf() {
    setExportError(null);
    setExporting(true);
    try {
      const res = await fetch("/api/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Не удалось сгенерировать PDF.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(result.contact.name || "resume").trim().replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Неизвестная ошибка.");
    } finally {
      setExporting(false);
    }
  }

  const contactLine = [
    result.contact.location,
    result.contact.phone,
    result.contact.email,
    ...result.contact.links,
  ]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <div className="flex flex-col gap-4">
      {(result.contact.name || contactLine) && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h2 className="text-[16px] font-semibold text-neutral-900 dark:text-neutral-50">
            {result.contact.name || "Резюме"}
          </h2>
          {result.contact.headline && (
            <p className="text-[13px] text-neutral-600 dark:text-neutral-300">
              {result.contact.headline}
            </p>
          )}
          {contactLine && (
            <p className="mt-1 text-[12px] text-neutral-400">{contactLine}</p>
          )}
        </div>
      )}

      <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-neutral-900 dark:text-neutral-50">
            Соответствие вакансии
          </h2>
          <span className="text-[20px] font-semibold tabular-nums text-neutral-900 dark:text-neutral-50">
            {result.matchScore}%
          </span>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-300">
          {result.summary}
        </p>
        <motion.button
          type="button"
          aria-disabled={exporting}
          whileTap={!exporting ? { scale: 0.97 } : undefined}
          transition={{ type: "spring", bounce: 0, duration: 0.15 }}
          onClick={() => {
            if (exporting) return;
            handleExportPdf();
          }}
          className="mt-4 w-full rounded-xl bg-neutral-900 py-2.5 text-[14px] font-medium text-white aria-disabled:cursor-not-allowed aria-disabled:opacity-60 dark:bg-white dark:text-neutral-900"
        >
          {exporting ? "Готовим PDF…" : "Скачать PDF"}
        </motion.button>
        {exportError && (
          <p className="mt-2 text-[12px] text-red-600 dark:text-red-400">{exportError}</p>
        )}
      </div>

      {result.missingKeywords.length > 0 && (
        <div className="rounded-3xl border border-amber-500/20 bg-amber-500/5 p-6">
          <h3 className="text-[13px] font-semibold text-amber-700 dark:text-amber-400">
            Возможно, стоит уточнить
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {result.missingKeywords.map((kw) => (
              <span
                key={kw}
                className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[12px] text-amber-700 dark:text-amber-300"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {result.matchedKeywords.length > 0 && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
            Совпадающие ключевые слова
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {result.matchedKeywords.map((kw) => (
              <span
                key={kw}
                className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[12px] text-emerald-700 dark:text-emerald-400"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {result.experience.length > 0 && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
            Пересобранный опыт
          </h3>
          <div className="mt-3 flex flex-col gap-4">
            {result.experience.map((exp, i) => (
              <div key={i}>
                <p className="text-[14px] font-medium text-neutral-900 dark:text-neutral-50">
                  {exp.title} · {exp.company}
                </p>
                <p className="text-[12px] text-neutral-400">{exp.period}</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {exp.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.skills.length > 0 && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
            Навыки
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {result.skills.map((s) => (
              <span
                key={s}
                className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[12px] text-neutral-700 dark:bg-white/[0.08] dark:text-neutral-300"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {result.education.length > 0 && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
            Образование
          </h3>
          <div className="mt-2 flex flex-col gap-2">
            {result.education.map((edu, i) => (
              <div key={i}>
                <p className="text-[13px] font-medium text-neutral-900 dark:text-neutral-50">
                  {edu.degree}
                </p>
                <p className="text-[12px] text-neutral-400">
                  {[edu.institution, edu.period].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.certificates.length > 0 && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
            Сертификаты
          </h3>
          <div className="mt-2 flex flex-col gap-1.5">
            {result.certificates.map((cert, i) => (
              <div key={i}>
                <p className="text-[13px] font-medium text-neutral-900 dark:text-neutral-50">
                  {cert.name}
                </p>
                {cert.issuer && (
                  <p className="text-[12px] text-neutral-400">{cert.issuer}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {result.languages.length > 0 && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
            Языки
          </h3>
          <p className="mt-2 text-[13px] text-neutral-600 dark:text-neutral-300">
            {result.languages
              .map((lang) => [lang.name, lang.level].filter(Boolean).join(" — "))
              .join("  ·  ")}
          </p>
        </div>
      )}

      {result.notes.length > 0 && (
        <div className="rounded-3xl border border-black/[0.06] bg-white/70 p-6 backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
          <h3 className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
            Заметки
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            {result.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
