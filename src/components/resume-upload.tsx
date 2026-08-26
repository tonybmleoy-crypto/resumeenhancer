"use client";

import { useCallback, useRef, useState } from "react";
import { motion, MotionConfig } from "motion/react";

const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const ACCEPTED_EXTENSIONS = [".pdf", ".docx"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

function isAcceptedFile(file: File) {
  const hasValidType = ACCEPTED_TYPES.includes(file.type);
  const hasValidExtension = ACCEPTED_EXTENSIONS.some((ext) =>
    file.name.toLowerCase().endsWith(ext)
  );
  return (hasValidType || hasValidExtension) && file.size <= MAX_SIZE_BYTES;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export function ResumeUpload({
  onFileSelected,
}: {
  onFileSelected: (file: File) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      const candidate = fileList?.[0];
      if (!candidate) return;
      if (!isAcceptedFile(candidate)) {
        setError(
          candidate.size > MAX_SIZE_BYTES
            ? "Файл больше 10 МБ — сожмите или сохраните покомпактнее."
            : "Поддерживаются только PDF и DOCX."
        );
        return;
      }
      setError(null);
      setFile(candidate);
      onFileSelected(candidate);
    },
    [onFileSelected]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full max-w-xl rounded-3xl border border-black/[0.06] bg-white/70 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.2)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/60">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-neutral-900 dark:text-neutral-50">
          Резюме
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
          Загрузите свой текущий файл резюме — PDF или DOCX. Мы разберём его
          на опыт, навыки и образование.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        {!file ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors duration-150 ${
              isDragging
                ? "border-blue-500 bg-blue-500/5"
                : "border-black/10 hover:border-black/20 dark:border-white/15 dark:hover:border-white/25"
            }`}
          >
            <motion.div
              animate={{ y: isDragging ? -2 : 0, scale: isDragging ? 1.05 : 1 }}
              transition={{ type: "spring", bounce: 0, duration: 0.3 }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.06] text-neutral-500 dark:bg-white/[0.08] dark:text-neutral-400"
              aria-hidden
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 16V4M12 4l-4 4M12 4l4 4" />
                <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
              </svg>
            </motion.div>
            <p className="text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
              Перетащите файл сюда или нажмите
            </p>
            <p className="text-[12px] text-neutral-400">PDF, DOCX — до 10 МБ</p>
          </button>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-black/[0.08] bg-white px-4 py-3 dark:border-white/10 dark:bg-neutral-950"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2v6h6" />
                  <path d="M6 2h8l6 6v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-neutral-900 dark:text-neutral-50">
                  {file.name}
                </p>
                <p className="text-[12px] text-neutral-400">
                  {formatSize(file.size)}
                </p>
              </div>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", bounce: 0, duration: 0.15 }}
              onClick={() => {
                setFile(null);
                setError(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              className="shrink-0 rounded-full p-1.5 text-neutral-400 hover:bg-black/5 hover:text-neutral-700 dark:hover:bg-white/10 dark:hover:text-neutral-200"
              aria-label="Убрать файл"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </motion.button>
          </motion.div>
        )}

        {error && (
          <p className="mt-2 text-[12px] text-amber-600 dark:text-amber-400">
            {error}
          </p>
        )}
      </div>
    </MotionConfig>
  );
}
