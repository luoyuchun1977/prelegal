# Prelegal frontend

A Next.js app with a placeholder login screen at `/` and the Mutual NDA creator at `/platform/`: fill in
the form, check the live preview, download a PDF. Everything runs in the browser and nothing entered is
stored or sent anywhere.

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run lint
npm run build   # static site in out/
```

In the Docker container, the backend serves the static site.

## How it works

- `src/app/platform/page.tsx` reads the Standard Terms from `../templates/Mutual-NDA.md` at build time, so the
  whole repository must be checked out to build.
- `src/lib/nda/buildDocument.ts` combines the form fields and terms into one document model. The cover
  page wording lives here and follows `../templates/Mutual-NDA-coverpage.md`.
- `src/components/NdaPreview.tsx` and `src/lib/nda/renderPdf.tsx` each render that model.

The PDF font covers Latin, Greek and Cyrillic. Text in other scripts, such as Chinese, can't be
downloaded yet; the app names the unsupported characters instead of dropping them.
