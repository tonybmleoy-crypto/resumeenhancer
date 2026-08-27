# Resume Enhancer

Загружаешь резюме → вставляешь ссылку на вакансию (или текст) → получаешь честный разбор
соответствия и пересобранную под вакансию версию резюме, с экспортом в PDF.

Работает с твоим собственным API-ключом (Google Gemini, OpenAI или Anthropic Claude) —
ключ хранится только в браузере и никуда, кроме выбранного провайдера, не отправляется.

## Скачать готовую версию (без установки)

Не нужен ни Node.js, ни `npm install` — возьми со страницы [Releases](../../releases):

- **Windows** — `ResumeApp-portable.zip`, распакуй и запусти `Start.bat`
- **macOS** (Apple Silicon и Intel) — `ResumeApp-portable-mac.tar.gz`, распакуй и запусти
  `Start.command` (при первом запуске macOS спросит подтверждение — это нормально для
  любого скачанного скрипта без платной подписи Apple, детали в README.txt внутри архива)

Через пару секунд откроется браузер с приложением.

## Разработка

```bash
npm install
npm run dev
```

Открой [http://localhost:3000](http://localhost:3000).

## Технологии

- Next.js (App Router) + TypeScript + Tailwind
- `motion` для анимаций интерфейса
- `pdf-parse` / `mammoth` для чтения PDF/DOCX резюме
- `cheerio` для чтения вакансий по ссылке (со спец-обработкой hh.ru через их открытое API)
- `@react-pdf/renderer` для генерации PDF резюме, шрифт PT Sans (SIL OFL) для кириллицы

## Пересборка портативной версии

Windows:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\package-portable.ps1
```

macOS-сборка (можно собрать и с Windows, через Git Bash — реально протестировать её можно
только на настоящем Mac):

```bash
bash scripts/package-portable-mac.sh
```

Оба скрипта собирают продакшн-бандл, докопируют зависимости, которые Next не трассирует
(`pdf-parse`, `mammoth`, `cheerio`, `@napi-rs/canvas`, для мака ещё и нативные бинарники
`sharp`/`@napi-rs/canvas` под arm64+x64), подложат портативный Node.js и упакуют всё в
`dist\ResumeApp-portable.zip` / `dist/ResumeApp-portable-mac.tar.gz`.
