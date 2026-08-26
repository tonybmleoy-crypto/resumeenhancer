"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LLM_PROVIDERS, type LlmProvider } from "@/lib/llm";

const STORAGE_KEY = "resumeapp:llm-config";

export type LlmConfig = { provider: LlmProvider; apiKey: string };

export function loadLlmConfig(): LlmConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LlmConfig>;
    if (parsed && typeof parsed.apiKey === "string" && typeof parsed.provider === "string") {
      return parsed as LlmConfig;
    }
  } catch {
    // ignore malformed storage
  }
  return null;
}

function saveLlmConfig(config: LlmConfig) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function ApiKeySettings({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (config: LlmConfig) => void;
}) {
  const [provider, setProvider] = useState<LlmProvider>("gemini");
  const [apiKey, setApiKey] = useState("");

  useEffect(() => {
    if (!open) return;
    const existing = loadLlmConfig();
    if (existing) {
      // Prefill the form from storage each time the modal opens.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProvider(existing.provider);
      setApiKey(existing.apiKey);
    }
  }, [open]);

  const activeProvider = LLM_PROVIDERS.find((p) => p.id === provider) ?? LLM_PROVIDERS[0];

  function handleSave() {
    const trimmed = apiKey.trim();
    if (!trimmed) return;
    const config: LlmConfig = { provider, apiKey: trimmed };
    saveLlmConfig(config);
    onSaved(config);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", bounce: 0, duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-black/[0.06] bg-white p-6 shadow-xl dark:border-white/[0.08] dark:bg-neutral-900"
          >
            <h2 className="text-[15px] font-semibold text-neutral-900 dark:text-neutral-50">
              Настройки API
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              Ключ хранится только в этом браузере и уходит напрямую в API выбранного
              провайдера — мы его нигде не сохраняем.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-black/[0.05] p-1 dark:bg-white/[0.06]">
              {LLM_PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProvider(p.id)}
                  className={`rounded-lg py-1.5 text-[11.5px] font-medium transition-colors duration-150 ${
                    provider === p.id
                      ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-neutral-50"
                      : "text-neutral-500 dark:text-neutral-400"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <label
              htmlFor="api-key"
              className="mt-4 block text-[12px] font-medium text-neutral-700 dark:text-neutral-300"
            >
              API-ключ
            </label>
            <input
              id="api-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Вставь ключ сюда"
              className="mt-1.5 w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-[14px] text-neutral-900 outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-neutral-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-50"
            />
            <a
              href={activeProvider.keyUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-block text-[12px] text-blue-600 hover:underline dark:text-blue-400"
            >
              {activeProvider.keyHint} →
            </a>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-black/10 py-2.5 text-[14px] font-medium text-neutral-600 dark:border-white/10 dark:text-neutral-300"
              >
                Отмена
              </button>
              <motion.button
                type="button"
                aria-disabled={!apiKey.trim()}
                whileTap={apiKey.trim() ? { scale: 0.97 } : undefined}
                transition={{ type: "spring", bounce: 0, duration: 0.15 }}
                onClick={handleSave}
                className="flex-1 rounded-xl bg-neutral-900 py-2.5 text-[14px] font-medium text-white aria-disabled:cursor-not-allowed aria-disabled:opacity-40 dark:bg-white dark:text-neutral-900"
              >
                Сохранить
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
