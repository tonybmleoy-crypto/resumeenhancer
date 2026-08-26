# Resume Enhancer

Загружаешь резюме → вставляешь ссылку на вакансию (или текст) → получаешь честный разбор
соответствия и пересобранную под вакансию версию резюме, с экспортом в PDF.

Работает с твоим собственным API-ключом (Google Gemini, OpenAI или Anthropic Claude) —
ключ хранится только в браузере и никуда, кроме выбранного провайдера, не отправляется.

## Скачать готовую версию (без установки)

Не нужен ни Node.js, ни `npm install`. Возьми последний `ResumeApp-portable.zip` со
страницы [Releases](../../releases), распакуй и запусти `Start.bat` — через пару секунд
откроется браузер с приложением.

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

```powershell
powershell -ExecutionPolicy Bypass -File scripts\package-portable.ps1
```

Соберёт продакшн-бандл, докопирует зависимости, которые Next не трассирует
(`pdf-parse`, `mammoth`, `cheerio`, `@napi-rs/canvas`), подложит портативный `node.exe`
и упакует всё в `dist\ResumeApp-portable.zip`.
