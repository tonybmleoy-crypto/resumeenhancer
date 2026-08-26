"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";

type JobSource = "link" | "text";

const MODES: { id: JobSource; label: string }[] = [
  { id: "link", label: "Ссылка" },
  { id: "text", label: "Текст вакансии" },
];

const MIN_TEXT_LENGTH = 40;

function isLikelyUrl(value: string) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export type JobInputPayload = { source: JobSource; value: string };

export function JobInput({
  onSubmit,
  pending = false,
}: {
  onSubmit: (payload: JobInputPayload) => void;
  pending?: boolean;
}) {
  const [mode, setMode] = useState<JobSource>("link");
  const [link, setLink] = useState("");
  const [text, setText] = useState("");
  const pillId = useId();

  const value = mode === "link" ? link : text;
  const isValid =
    mode === "link" ? isLikelyUrl(link.trim()) : text.trim().length >= MIN_TEXT_LENGTH;

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full max-w-xl rounded-3xl border border-black/[0.06] bg-white/70 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.2)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-neutral-900 dark:text-neutral-50">
          Вакансия
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
          Вставьте ссылку на вакансию — откроем и прочитаем сами. Не открылась
          страница? Вставьте текст вручную.
        </p>

        <div
          role="tablist"
          aria-label="Источник вакансии"
          className="relative mt-4 grid grid-cols-2 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.06]"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className="relative z-10 rounded-full px-3 py-1.5 text-[13px] font-medium"
            >
              {mode === m.id && (
                <motion.span
                  layoutId={`${pillId}-pill`}
                  className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm dark:bg-neutral-700"
                  transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                />
              )}
              <span
                className={
                  mode === m.id
                    ? "text-neutral-900 dark:text-neutral-50"
                    : "text-neutral-500 dark:text-neutral-400"
                }
              >
                {m.label}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 min-h-[136px]">
          <AnimatePresence mode="wait" initial={false}>
            {mode === "link" ? (
              <motion.div
                key="link"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              >
                <label htmlFor="job-link" className="sr-only">
                  Ссылка на вакансию
                </label>
                <input
                  id="job-link"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="https://hh.ru/vacancy/..."
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-[15px] text-neutral-900 outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-neutral-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-50"
                />
                {link.length > 0 && !isValid && (
                  <p className="mt-2 text-[12px] text-amber-600 dark:text-amber-400">
                    Похоже, это не ссылка — проверьте адрес.
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="text"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              >
                <label htmlFor="job-text" className="sr-only">
                  Текст вакансии
                </label>
                <textarea
                  id="job-text"
                  rows={5}
                  placeholder="Вставьте текст описания вакансии целиком — требования, обязанности, всё как есть."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full resize-none rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-[15px] leading-relaxed text-neutral-900 outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-neutral-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-50"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          aria-disabled={!isValid || pending}
          onClick={() => {
            if (!isValid || pending) return;
            onSubmit({ source: mode, value: value.trim() });
          }}
          whileTap={isValid && !pending ? { scale: 0.97 } : undefined}
          transition={{ type: "spring", bounce: 0, duration: 0.15 }}
          className="mt-5 w-full rounded-xl bg-neutral-900 py-3 text-[15px] font-medium text-white aria-disabled:cursor-not-allowed aria-disabled:opacity-40 dark:bg-white dark:text-neutral-900"
        >
          {pending ? "Читаем вакансию…" : "Проанализировать вакансию"}
        </motion.button>
      </div>
    </MotionConfig>
  );
}
